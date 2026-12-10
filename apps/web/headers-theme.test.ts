import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { JSDOM } from 'jsdom'
import { defaultContent, renderTheme } from '@inflozo/section-runtime'
import { pilot, pilotIds } from './lib/pilots.ts'

/* STORY 9.1a — A1's LOGO ON THE THEME'S SIDE, EXECUTED: every A1 design's header, emitted by `renderTheme` and RUN on
   Handlebars (the theme compiler's own, Ghost 6's pin) with `@site` handed as Ghost hands it, so "no logo set: Ghost's
   @site.logo, then the wordmark as text, never a broken image" is the theme's behaviour and not only the canvas's
   (`tools/keyboard/headers.spec.mjs` draws the canvas's in Chromium). The emitted text is the one `agreement.test.ts`
   holds node for node to the canvas. Here, not in the compiler's package: a core package's test reads nothing off disk.

   Ghost's own helpers the header names are not this test's subject, so each stands in as the least it does: `{{#is}}` and any
   other block draw their body (the home arm, Ghost's `is` on `/`), an inline helper prints nothing. `if`, `unless` and
   `@site.*` are Handlebars' own, which is the point. The control is the same header with Ghost's logo set. */

/** the least of Handlebars' surface this reads — the package is the theme compiler's dependency, reached through its door */
type Hbs = { create(): { registerHelper(name: string, fn: (this: unknown, ...args: unknown[]) => unknown): void; compile(t: string): (ctx: unknown, o: { data: unknown }) => string } }
const Handlebars = createRequire(new URL('../../packages/theme-compiler/package.json', import.meta.url))('handlebars') as Hbs
type Doc = ParentNode

function run(id: string, site: Record<string, unknown>): Doc {
  const entry = pilot(id)
  const template = renderTheme(new JSDOM('<body></body>').window.document as never, entry.html, {
    content: defaultContent(entry.contentSchema), schema: entry.contentSchema, controlSchema: entry.controlSchema, universals: entry.universals,
    ...(entry.navigation === undefined ? {} : { navigation: entry.navigation }),
  }).template
  const hb = Handlebars.create()
  hb.registerHelper('helperMissing', function (this: unknown, ...args: unknown[]) {
    const options = args.at(-1) as { fn?: (context: unknown) => string }
    return typeof options.fn === 'function' ? options.fn(this) : ''
  })
  const html = hb.compile(template)({}, { data: { site: { title: 'Orbit Weekly', url: 'https://site.example', ...site } } })
  return new JSDOM(`<body>${html}</body>`).window.document as unknown as Doc
}

test('9.1a Logo, the theme executed: no logo anywhere draws the wordmark as text and no <img>; Ghost\'s logo set, its picture (the control)', () => {
  const ids = pilotIds().filter((id) => id.startsWith('a1/'))
  assert.ok(ids.length > 0, 'the control: A1 holds designs')
  for (const id of ids) {
    const brand = (d: Doc) => {
      const b = d.querySelector(`.${id.replace('/', '-')}__brand`)
      assert.ok(b, `${id}: the header draws its brand`)
      return { imgs: [...b.querySelectorAll('img')].map((i) => i.getAttribute('src')), words: b.textContent?.trim() }
    }
    const set = brand(run(id, { logo: 'https://site.example/content/images/logo.png' }))
    assert.deepEqual(set.imgs, ['https://site.example/content/images/logo.png'], `${id} — the control: Ghost's logo is the picture`)
    const none = brand(run(id, { logo: null }))
    assert.deepEqual(none.imgs, [], `${id} — no logo anywhere: no <img> at all, so none can be broken`)
    assert.equal(none.words, 'Orbit Weekly', `${id} — and the wordmark as text`)
  }
})
