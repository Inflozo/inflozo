// Story 7.33 — THE BASELINE FLOOR OVER A COMPILED THEME, one spelling for its two readers: `tools/check-baseline.mjs`, which
// runs on import and holds it over the pilots in `pnpm check`, and `tools/check-library-themes.mjs`, which holds it over every
// design's synthetic theme. Moved out of `check-baseline` unchanged (Stories 4.8, 7.5, 7.8, 7.11, 7.13):
//   · the markup against the pin (DW-137) — `MARKUP_KEYS`, `judgeMarkup`;
//   · the emitted CSS through the root stylelint config — `lint`, `emitted`, `lintSheets`;
//   · NFR-2's JS size, a warning and never a failure (DW-140) — `NFR2_WORDS`, `sizeLimit`, `measured`, `sizeRow`.
//
// Import it with the repository root as the working directory (both readers `chdir` first): stylelint's config and the pin's
// readers look there.

import { execFileSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { gzipSync } from 'node:zlib'
import stylelint from 'stylelint'
import { ownCardsCss } from '../packages/library/src/cards.ts'
import { isTier2Key, widelyOnPin } from '../stylelint.config.mjs'

const REPO = join(dirname(fileURLToPath(import.meta.url)), '..')
const require = createRequire(import.meta.url)
const webFeatures = require('web-features/data.json')
const fail = (msg) => {
  throw new Error(msg)
}

// ── the size (NFR-2, DW-140) ──────────────────────────────────────────────────────────────────────────────────
// NFR-2's JS budget, in the one unit that cannot be misread (DW-140): `size-limit`'s own default is brotli, and its
// `kB` is 1,024 bytes, so "40 KB" named neither the base nor the metric. The config file is how `gzip: true` reaches it —
// its CLI takes no metric flag — and `@size-limit/file` gzips at level 9.
const NFR2_BYTES = 40960
export const NFR2_WORDS = `${NFR2_BYTES.toLocaleString('en-US')} bytes, gzip level 9`
/** size-limit over one config entry — its files' sizes summed, as `@size-limit/file` does — at `limit`. */
export const sizeLimit = (limit, config) => {
  let out
  try {
    out = execFileSync(join(REPO, 'node_modules/.bin/size-limit'), ['--json', '--limit', limit, '--config', config], { cwd: REPO, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })
  } catch (e) {
    out = e.stdout || e.message // size-limit exits 1 over its limit; NFR-2 wants a warning, so the JSON decides
  }
  let parsed
  try {
    parsed = JSON.parse(out)
  } catch {
    fail(`size-limit did not run: ${String(out).slice(0, 400)}`)
  }
  if (!Array.isArray(parsed) || parsed.length !== 1 || typeof parsed[0].size !== 'number') fail(`size-limit printed no one-entry result: ${out}`)
  return parsed[0]
}
/** One size-limit config entry over `files` (name → text), written to `at`, a directory made here; `{ config, files }`. */
export const measured = (at, files) => {
  mkdirSync(at)
  for (const [name, text] of Object.entries(files)) writeFileSync(join(at, name), text)
  const config = join(at, 'size-limit.json')
  writeFileSync(config, JSON.stringify([{ path: Object.keys(files), gzip: true }]))
  return { config, files }
}
/** One size row: size-limit's sum held equal to zlib's level-9 gzip of each file, summed. Under the budget the size is
 *  the row's note; past it, `warning` is NFR-2's WARNING line — never a failure. */
export const sizeRow = ({ config, files }, what, limit = `${NFR2_BYTES} B`) => {
  const r = sizeLimit(limit, config)
  const zlib = Object.values(files).reduce((n, text) => n + gzipSync(Buffer.from(text), { level: 9 }).length, 0)
  if (r.size !== zlib) fail(`size-limit measured ${r.size} B and zlib's gzip at level 9, summed over ${Object.keys(files).join(' and ')}, is ${zlib} B — the gate is not measuring NFR-2's metric`)
  const said = `${what} is ${r.size} B gzipped`
  return { said, warning: r.passed === false ? `WARNING NFR-2: ${said}, over the ${limit === `${NFR2_BYTES} B` ? NFR2_WORDS : limit} budget — a warning, not a failure (no customer can act on it)` : null }
}

// ── the markup against the pin (Story 7.8, DW-137) ───────────────────────────────────────────────────────────────
// parse5 is the gate's own parser, declared by packages/theme-compiler; it is ESM, so it is resolved there and imported
const { parse } = await import(createRequire(join(REPO, 'packages/theme-compiler/package.json')).resolve('parse5'))
export const MARKUP_KEYS = new Map() // every html.* and svg.* element or attribute key → Widely on the pin
for (const f of Object.values(webFeatures.features)) {
  if (f.kind !== 'feature') continue
  for (const [key, s] of Object.entries(f.status?.by_compat_key ?? {})) if (/^(html|svg)\.(elements|global_attributes)\./.test(key)) MARKUP_KEYS.set(key, widelyOnPin(s))
}
const NS = { 'http://www.w3.org/1999/xhtml': 'html', 'http://www.w3.org/2000/svg': 'svg' }
/** Every element and attribute in `text` with its key, undefined where web-features maps none. A mustache reads `x`, so one
 *  inside a start tag (`href="{{asset "x"}}"`, `{{#if}}checked{{/if}}`) never breaks the attributes around it.
 *  ponytail: an attribute's VALUE is not judged (`rel="dns-prefetch"`, `html.elements.link.rel.dns-prefetch`) — the ceiling
 *  beside the keys web-features does not map; a value check is the next step if a design reaches for one. */
const markup = (text) => {
  const out = []
  const walk = (node) => {
    const ns = NS[node.namespaceURI]
    if (ns !== undefined && node.tagName !== undefined) {
      const el = `${ns}.elements.${node.tagName}`
      out.push({ name: `<${node.tagName}>`, key: MARKUP_KEYS.has(el) ? el : undefined })
      for (const { name } of node.attrs) out.push({ name, key: [`${el}.${name}`, `${ns}.global_attributes.${name}`].find((k) => MARKUP_KEYS.has(k)) })
    }
    for (const child of node.childNodes ?? []) walk(child)
    if (node.content !== undefined) walk(node.content) // a <template>'s
  }
  walk(parse(text.replace(/\{\{!--[\s\S]*?--\}\}|\{\{\{?[\s\S]*?\}?\}\}/g, 'x')))
  return out
}
/** `sources` (where → text) against the pin: each key below Widely that no Tier-2 entry names is refused; a named key is
 *  that element's attribute, so on any other element it is another key and refused. */
export const judgeMarkup = (sources) => {
  const refused = []
  const tier2 = new Map() // key → where
  const unmapped = new Set()
  for (const [where, text] of Object.entries(sources)) {
    for (const { name, key } of markup(text)) {
      if (key === undefined) unmapped.add(name)
      else if (MARKUP_KEYS.get(key)) continue
      else if (isTier2Key(key)) tier2.set(key, [...new Set([...(tier2.get(key) ?? []), where])])
      else refused.push(`${where}: ${key}`)
    }
  }
  return { refused, tier2, unmapped }
}

// ── the emitted CSS (Story 7.8) ──────────────────────────────────────────────────────────────────────────────
const PROBE = join(REPO, 'packages/library/fixtures/baseline-probe.css') // never written: a filename for config lookup
export const lint = async (code) => (await stylelint.lint({ code, codeFilename: PROBE })).results[0].warnings
/** The compiled theme's stylesheets as a browser reads them: screen.css, cards.css when the theme has one, and every
 *  template `<style>` body with `{{asset "…"}}` read as `/assets/…`. Story 7.11: `default.hbs`'s settings `<style>`
 *  guards each custom property in `{{#if}}` (`{{else if}}`), which Ghost resolves before a browser reads the sheet — so
 *  every branch is read as present and every other mustache as `x`, the worst case: every declaration at once. */
export const emitted = (files) => {
  const out = {}
  if (typeof files['assets/css/screen.css'] === 'string') out['assets/css/screen.css'] = files['assets/css/screen.css']
  // Story 7.13: Inflozo's half of cards.css — the widths and this theme's card settings — never Ghost's copy
  if (typeof files['assets/css/cards.css'] === 'string') out['assets/css/cards.css (its own rules)'] = ownCardsCss(files['assets/css/cards.css'])
  for (const [p, text] of Object.entries(files)) {
    if (!p.endsWith('.hbs') || typeof text !== 'string') continue
    for (const [i, [, body]] of [...text.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)].entries()) {
      out[`${p} <style> ${i + 1}`] = body.replace(/\{\{\s*asset\s+"([^"]+)"\s*\}\}/g, '/assets/$1').replace(/\{\{(?:#if|else|\/if)\b[^}]*\}\}/g, '').replace(/\{\{[^}]*\}\}/g, 'x')
    }
  }
  return out
}
/** Every warning the root config gives `sheets`, as `where:line rule`. */
export const lintSheets = async (sheets) => (await Promise.all(Object.entries(sheets).map(async ([where, code]) => (await lint(code)).map((w) => `${where}:${w.line} ${w.rule}: ${w.text}`)))).flat()
