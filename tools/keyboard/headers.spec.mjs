// Story 9.1a — A1'S HEADERS IN CHROMIUM, every row of the spec's I/O matrix and the "No script" and "Accessibility" criteria
// that need a browser: each design (`a1/…`, read off the library, never listed) RENDERED BY THE CANVAS EMITTER — which
// `agreement.test.ts` holds node for node to the theme's — into the canvas document `/canvas` serves (its tokens, faces and
// the designs' stylesheets), served from a routed address so storage works, in the keyboard gate (`pnpm keyboard`) and so in
// CI's `check` job, never inside `pnpm check` (Vercel's build reruns that with no browser).
//
// "NO SCRIPT" IS A REAL `javaScriptEnabled: false` CONTEXT, every time, and every such test carries the page's own inline
// script as its control: had it run, `data-ran` would be on <html>, and the result is void. Nothing a no-script row asserts is
// an input set by `page.evaluate`: the page is read, and moved only by the keyboard. Where scripts run, they are the theme's
// own `main.js`, built by `bundle()` from `packages/library/modules/` exactly as the compiler builds it.
//
// Every check has a control that goes red when the behaviour is removed — the design's stylesheet withheld, the other
// value of the same control, or the page with scripts on — and the control is asserted first. Stores no count.

import { createRequire } from 'node:module'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { expect, test } from '@playwright/test'

const REPO = fileURLToPath(new URL('../..', import.meta.url))
const CASES = await import(new URL('../matrix/cases.mjs', import.meta.url).href)
const MOD = await import(new URL('../../packages/library/src/modules.ts', import.meta.url).href)
const { iconDrawing } = await import(new URL('../../packages/library/src/icons.ts', import.meta.url).href)
const { JSDOM } = createRequire(`${REPO}packages/section-runtime/package.json`)('jsdom')

/** every A1 design the library holds */
const DESIGNS = CASES.pilotIds().filter((id) => id.startsWith('a1/'))
/** a design's root class, as its stylesheet keys it: `a1/13` → `.a1-13` */
const root = (id) => `.${id.replace('/', '-')}`
/** Ghost navigation of n items, each its own page */
const NAV = (n) => ['Home', 'Essays', 'Field Notes', 'Interviews', 'Reviews', 'Archive', 'About'].slice(0, n).map((label, i) => ({ label, url: i === 0 ? '/' : `/${label.toLowerCase().replace(/ /g, '-')}/` }))

/** The design drawn by the canvas emitter, as the editor and the render matrix draw it, with the row's own changes */
function render(id, o = {}) {
  const e = CASES.pilot(id)
  const base = CASES.renderInput(e, CASES.fixtureRows(e)[0], iconDrawing)
  const input = {
    ...base,
    navigation: e.navigation,
    member: o.member ?? base.member,
    controls: { ...base.controls, ...(o.controls ?? {}) },
    content: { ...base.content, ...(o.content ?? {}) },
    ghost: { ...base.ghost, '@site': { ...base.ghost['@site'], ...(o.site ?? {}) } },
    site: { ...base.site, ...(o.nav === undefined ? {} : { navigation: o.nav }), ...(o.currentUrl === undefined ? {} : { currentUrl: o.currentUrl }) },
  }
  return CASES.renderCanvas(new JSDOM('<body></body>').window.document, e.html, input)
}

/** the theme's own `main.js` for these designs: `bundle()` over every module their markup declares */
const MAIN_JS = (() => {
  const names = [...new Set(DESIGNS.flatMap((id) => [...CASES.pilot(id).html.matchAll(/data-module="([a-z][a-z0-9-]*)/g)].map((m) => m[1])))]
  const sources = Object.fromEntries(['core', ...names].map((n) => [n, readFileSync(`${REPO}packages/library/modules/${n}.js`, 'utf8')]))
  return MOD.bundle(names, sources)
})()

/** The canvas document with the section in it and `<main id="site-main">` after it, as `default.hbs` orders them. `styled`
 *  false withholds the designs' stylesheet (a control); `script` appends `main.js`; `head` goes before `</head>`. The inline
 *  `data-ran` script is the no-script control. */
function documentOf(id, markup, { styled = true, script = false, head = '', mode = null, first = '', bodyClass = null } = {}) {
  let html = CASES.pilotsCanvasDocument(id).replace(' data-mode="light"', mode === null ? '' : ` data-mode="${mode}"`)
  // the owner's pinned colour scheme, as the theme's `default.hbs` writes it on <body> (R-239)
  if (bodyClass !== null) html = html.replace('</head><body>', `</head><body class="${bodyClass}">`)
  if (!styled) html = html.replace(/<style data-order="3-pilots">[\s\S]*?<\/style>/, '<style data-order="3-pilots"></style>')
  // the section straight in <body>, as `default.hbs` places a site section — never in a wrapper, which would end its stickiness
  return html.replace('</head>', `${head}</head>`).replace('<div id="canvas"></div>',
    `${first}<script>document.documentElement.setAttribute('data-ran', '')</script>${markup}` +
    '<main id="site-main"><p><a id="main-first" href="#main-first">The first link in main</a></p><div style="height:3000px"></div></main>' +
    (script ? `<script>${MAIN_JS}</script>` : ''))
}

const AT = 'https://headers.example/'
/** A page of its own, at a routed address (so `localStorage` works), the sample's pictures answered from the library */
async function open(browser, html, { js = false, width = 1440, height = 900, colorScheme = 'light', reducedMotion = 'no-preference', init } = {}) {
  const context = await browser.newContext({ javaScriptEnabled: js, viewport: { width, height }, colorScheme, reducedMotion })
  await context.route(`${CASES.ORIGIN}/**`, (route) => {
    const name = /\/images\/([a-z0-9-]+)\.svg$/.exec(new URL(route.request().url()).pathname)?.[1]
    const svg = name === undefined ? null : CASES.pilotImage(name)
    return svg === null ? route.fulfill({ status: 404 }) : route.fulfill({ status: 200, contentType: 'image/svg+xml', body: svg })
  })
  await context.route(`${AT}**`, (route) => route.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: html }))
  if (init) await context.addInitScript(init)
  const page = await context.newPage()
  await page.goto(AT, { waitUntil: 'load' })
  const ran = await page.evaluate(() => document.documentElement.hasAttribute('data-ran'))
  if (ran !== js) throw new Error(`the page's own script ${ran ? 'ran' : 'did not run'} with javaScriptEnabled ${js}, so this run is not a result`)
  return page
}
const shut = (page) => page.context().close()

// ─── More ─────────────────────────────────────────────────────────────────────────────────────────────────────────────

test('9.1a More: seven Ghost items at Nav items before More 4 — four in the bar and three in More; four items or fewer — no More. Pure CSS, scripts off', async ({ browser }) => {
  for (const id of DESIGNS) {
    const p = root(id)
    const read = async (n, styled = true) => {
      const page = await open(browser, documentOf(id, render(id, { nav: NAV(n), controls: { 'nav-before-more': '4' } }), { styled }))
      const shown = (sel) => page.evaluate((sel) => [...document.querySelectorAll(sel)].filter((e) => e.getClientRects().length > 0).length, sel)
      const out = { bar: await shown(`${p}__items > ul > li`), more: await shown(`${p}__more`) === 1, inMore: null }
      if (out.more) {
        await page.locator(`${p}__more > summary`).focus()
        await page.keyboard.press('Enter')
        out.inMore = await shown(`${p}__panel > ul > li`)
      }
      await shut(page)
      return out
    }
    expect((await read(7, false)).bar, `${id} — the control: with the design's stylesheet withheld, all seven sit in the bar`).toBe(7)
    expect(await read(7), `${id} — seven items at 4`).toEqual({ bar: 4, more: true, inMore: 3 })
    expect(await read(4), `${id} — four items at 4: no More`).toEqual({ bar: 4, more: false, inMore: null })
    expect((await read(3)).more, `${id} — three items: no More`).toBe(false)
  }
})

// ─── Empty nav ─────────────────────────────────────────────────────────────────────────────────────────────────────────

test('9.1a Empty nav: Rail keeps its logo and actions at full height with the hairline; Centre Nav loses its centre column, the logo left and the actions right', async ({ browser }) => {
  for (const id of DESIGNS) {
    const p = root(id)
    const read = async (n) => {
      const page = await open(browser, documentOf(id, render(id, { nav: NAV(n) })))
      const out = await page.evaluate((p) => {
        const box = (s) => { const e = document.querySelector(s); const r = e?.getBoundingClientRect(); return r && r.width > 0 ? { left: r.left, right: r.right, width: r.width, height: r.height } : null }
        const bar = document.querySelector(`${p}__bar`)
        const cs = getComputedStyle(bar)
        const rootCs = getComputedStyle(document.querySelector(p))
        return {
          bar: box(`${p}__bar`), brand: box(`${p}__brand`), actions: box(`${p}__actions`), nav: box(`${p}__nav`),
          inner: { left: bar.getBoundingClientRect().left + parseFloat(cs.paddingLeft), right: bar.getBoundingClientRect().right - parseFloat(cs.paddingRight) },
          hairline: `${rootCs.borderBottomWidth} ${rootCs.borderBottomStyle}`, view: innerWidth,
        }
      }, p)
      await shut(page)
      return out
    }
    const full = await read(5)
    const empty = await read(0)
    expect(full.nav?.width ?? 0, `${id} — the control: with Ghost's five items the nav takes room`).toBeGreaterThan(0)
    expect(full.hairline, `${id} — the control: the hairline under the bar`).toBe('1px solid')
    expect(empty.brand !== null && empty.actions !== null, `${id} — the logo and the actions stay`).toBe(true)
    expect(empty.bar.height, `${id} — at full height`).toBe(full.bar.height)
    expect(empty.hairline, `${id} — the hairline kept`).toBe(full.hairline)
    expect(empty.nav, `${id} — an empty menu takes no room`).toBeNull()
    expect(Math.abs(empty.brand.left - empty.inner.left), `${id} — the logo at the left`).toBeLessThanOrEqual(1)
    expect(Math.abs(empty.actions.right - empty.inner.right), `${id} — the actions at the right`).toBeLessThanOrEqual(1)
    if (id === 'a1/13') {
      // Centre Nav's own: with a menu, it sits on the page's centre (True centre) — the column the empty nav removes
      expect(Math.abs((full.nav.left + full.nav.right) / 2 - full.view / 2), 'the control: Centre Nav\'s menu is on the page\'s centre').toBeLessThanOrEqual(2)
    }
  }
})

// ─── Actions ───────────────────────────────────────────────────────────────────────────────────────────────────────────

test('9.1a Actions: Ghost\'s self-signup off — Sign in and Subscribe do not render, and a free member\'s Account still does (a1/1\'s fix)', async ({ browser }) => {
  for (const id of DESIGNS) {
    const p = root(id)
    const read = async (member, allow) => {
      const page = await open(browser, documentOf(id, render(id, { member, site: { allow_self_signup: allow } })))
      const out = await page.evaluate((p) => [...document.querySelectorAll(`${p}__actions a`)].filter((a) => a.getClientRects().length > 0).map((a) => a.textContent.trim()), p)
      await shut(page)
      return out
    }
    expect(await read('anonymous', true), `${id} — the control: signed out with self-signup on, Sign in and Subscribe`).toEqual(['Sign in', 'Subscribe'])
    expect(await read('anonymous', false), `${id} — self-signup off: neither`).toEqual([])
    expect(await read('free', false), `${id} — and a free member's Account still renders`).toContain('Account')
  }
})

// ─── Logo ──────────────────────────────────────────────────────────────────────────────────────────────────────────────

test('9.1a Logo: none set — Ghost\'s @site.logo, then the wordmark as text, never a broken image', async ({ browser }) => {
  for (const id of DESIGNS) {
    const p = root(id)
    const read = async (site) => {
      const page = await open(browser, documentOf(id, render(id, { site })))
      const out = await page.evaluate((p) => {
        const brand = document.querySelector(`${p}__brand`)
        const imgs = [...brand.querySelectorAll('img')].filter((i) => i.getClientRects().length > 0)
        const words = [...brand.querySelectorAll(`${p}__wordmark`)].filter((w) => w.getClientRects().length > 0).map((w) => w.textContent.trim())
        return { imgs: imgs.length, broken: imgs.filter((i) => !i.complete || i.naturalWidth === 0).length, words }
      }, p)
      await shut(page)
      return out
    }
    const own = await read({})
    expect(own, `${id} — the control: Orbit Weekly's own logo, drawn, as the picture`).toEqual({ imgs: 1, broken: 0, words: [] })
    expect(await read({ logo: null }), `${id} — no logo anywhere: the wordmark as text, and no image at all`).toEqual({ imgs: 0, broken: 0, words: ['Orbit Weekly'] })
  }
})

// ─── Search ────────────────────────────────────────────────────────────────────────────────────────────────────────────

test('9.1a Search: Icon, Button and Bar each carry data-ghost-search; Off leaves no gap in the actions', async ({ browser }) => {
  for (const id of DESIGNS) {
    const p = root(id)
    const read = async (value) => {
      const page = await open(browser, documentOf(id, render(id, { controls: { search: value } })))
      const out = await page.evaluate((p) => {
        const actions = document.querySelector(`${p}__actions`)
        // the boxes the row lays out: a `display: contents` wrapper (the asks') stands for its children
        const parts = (el) => [...el.children].flatMap((c) => (getComputedStyle(c).display === 'contents' ? parts(c) : [c]))
        const kids = parts(actions).filter((c) => c.getClientRects().length > 0).map((c) => ({ c, r: c.getBoundingClientRect() }))
        const gap = parseFloat(getComputedStyle(actions).columnGap) || 0
        const box = actions.getBoundingClientRect()
        // the parts sit packed: each the gap from the one before, and the run flush with one edge of the actions
        const spacing = kids.slice(1).map((k, i) => Math.round(k.r.left - kids[i].r.right - gap))
        const edge = Math.round(Math.min(kids[0].r.left - box.left, box.right - kids.at(-1).r.right))
        return {
          triggers: [...document.querySelectorAll(`${p} [data-ghost-search]`)].filter((e) => e.getClientRects().length > 0).length,
          first: kids[0]?.c.hasAttribute('data-ghost-search') ?? false,
          spacing: spacing.every((d) => d === 0), edge,
        }
      }, p)
      await shut(page)
      return out
    }
    for (const value of ['icon', 'button', 'bar']) {
      const r = await read(value)
      expect(r.triggers, `${id} — Search ${value}: one trigger, Ghost's own`).toBe(1)
      expect(r.first, `${id} — the control for Off: at ${value} the trigger leads the actions`).toBe(true)
      expect([r.spacing, r.edge], `${id} — Search ${value}: the parts packed`).toEqual([true, 0])
    }
    expect(await read('off'), `${id} — Search Off: no trigger, and the parts still packed — no gap where it was`).toEqual({ triggers: 0, first: false, spacing: true, edge: 0 })
  }
})

// ─── Dark switch ───────────────────────────────────────────────────────────────────────────────────────────────────────

test('9.1a Dark switch: On, the 38 px button named "Dark mode" carries aria-pressed, and the drawer\'s row follows it; Off, no switch at all', async ({ browser }) => {
  for (const id of DESIGNS) {
    const p = root(id)
    const off = await open(browser, documentOf(id, render(id, { controls: { 'dark-toggle': 'off' } }), { script: true }), { js: true })
    expect(await off.locator(`${p}__mode`).evaluateAll((els) => els.filter((e) => e.getClientRects().length > 0).length), `${id} — the control: Off draws no switch`).toBe(0)
    await shut(off)
    const page = await open(browser, documentOf(id, render(id, { controls: { 'dark-toggle': 'on' } }), { script: true }), { js: true })
    const button = page.locator(`${p}__actions`).getByRole('button', { name: 'Dark mode', exact: true })
    await expect(button, `${id} — On: one button, named "Dark mode"`).toHaveCount(1)
    const size = await button.evaluate((b) => { const r = b.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)] })
    expect(size, `${id} — 38 px`).toEqual([38, 38])
    const row = page.locator(`${p}__mode--row`)
    await expect(button).toHaveAttribute('aria-pressed', 'false')
    await expect(row, `${id} — the control: the drawer's row starts as the button does`).toHaveAttribute('aria-pressed', 'false')
    await button.focus()
    await page.keyboard.press('Enter')
    await expect(button, `${id} — a press sets it`).toHaveAttribute('aria-pressed', 'true')
    await expect(row, `${id} — and the drawer's row follows`).toHaveAttribute('aria-pressed', 'true')
    await shut(page)
    // R-239 (review): a page whose owner pinned the scheme draws NO switch — not in the bar, not in the open drawer — though the
    // control is On and scripts run; the unpinned page, the same in every other way, is the control
    const switches = async (bodyClass) => {
      const out = {}
      for (const width of [1440, 390]) {
        const pg = await open(browser, documentOf(id, render(id, { controls: { 'dark-toggle': 'on' } }), { script: true, bodyClass }), { js: true, width })
        if (width === 390) {
          await pg.locator(`${p}__menu`).focus()
          await pg.keyboard.press('Enter')
          await expect(pg.locator(`${p}__menu`)).toHaveAttribute('aria-expanded', 'true')
        }
        // at 1440 the bar's button; at 390, in the open drawer, its row
        out[width] = await pg.locator(width === 390 ? `${p}__mode--row` : `${p}__actions ${p}__mode`).evaluateAll((els) => els.filter((e) => e.getClientRects().length > 0).map((e) => (e.className.includes('--row') ? 'row' : 'bar')))
        await shut(pg)
      }
      return out
    }
    expect(await switches(null), `${id} — the control: unpinned, the bar's switch at 1440 and the drawer's row at 390`).toEqual({ 1440: ['bar'], 390: ['row'] })
    for (const pin of ['scheme-light', 'scheme-dark']) expect(await switches(pin), `${id} — ${pin} on <body>: no switch drawn anywhere`).toEqual({ 1440: [], 390: [] })
  }
})

test('9.1a Dark switch (R-342): the head script applies a saved choice before the body is parsed — its absence the control', async ({ browser }) => {
  const id = DESIGNS[0]
  const probe = '<script>window.__atBody = document.documentElement.getAttribute("data-mode")</script>'
  const read = async (head, saved) => {
    const html = documentOf(id, render(id, { controls: { 'dark-toggle': 'on' } }), { head, first: probe })
    const page = await open(browser, html, { js: true, init: saved ? `try { localStorage.setItem('site-mode', '${saved}') } catch {}` : undefined })
    const at = await page.evaluate(() => window.__atBody)
    await shut(page)
    return at
  }
  const HEAD = `<script>${MOD.MODE_HEAD_SCRIPT}</script>`
  expect(await read('', 'dark'), 'the control: without the head script, nothing is set before the body').toBeNull()
  expect(await read(HEAD, null), 'the control: with nothing saved, nothing is set').toBeNull()
  expect(await read(HEAD, 'dark'), 'a saved Dark is on <html> before the first element of the body is parsed').toBe('dark')
  expect(await read(HEAD, 'sepia'), 'an unknown saved word is no choice').toBeNull()
})

test('9.1a Dark switch, scripts off: the device\'s prefers-color-scheme drives Auto, and no switch is drawn', async ({ browser }) => {
  for (const id of DESIGNS) {
    const p = root(id)
    const read = async (colorScheme, mode = null) => {
      const page = await open(browser, documentOf(id, render(id, { controls: { 'dark-toggle': 'on' } }), { mode }), { colorScheme })
      const out = await page.evaluate((p) => ({
        bg: getComputedStyle(document.querySelector(p)).backgroundColor,
        switches: [...document.querySelectorAll(`${p}__mode`)].filter((e) => e.getClientRects().length > 0).length,
      }), p)
      await shut(page)
      return out
    }
    const [light, dark, setLight, setDark] = [await read('light'), await read('dark'), await read('dark', 'light'), await read('light', 'dark')]
    expect(dark.bg, `${id} — the control: the two modes draw the bar differently`).not.toBe(light.bg)
    expect(dark.bg, `${id} — a dark device, nothing chosen: the dark bar, as a page set Dark draws it`).toBe(setDark.bg)
    expect(light.bg, `${id} — a light device: the light bar`).toBe(setLight.bg)
    expect([light.switches, dark.switches], `${id} — no switch with scripts off`).toEqual([0, 0])
  }
})

// ─── Scroll ────────────────────────────────────────────────────────────────────────────────────────────────────────────

test('9.1a Scroll: scripts off, the resting bar, still sticky; reduced motion, the shrink at once (R-347) — the scripted shrink past 80 px the control', async ({ browser }) => {
  for (const id of DESIGNS) {
    const p = root(id)
    const read = async (js, reducedMotion = 'no-preference') => {
      const page = await open(browser, documentOf(id, render(id, { controls: { 'on-scroll': 'shrink' } }), { script: js }), { js, reducedMotion })
      const rest = await page.locator(`${p}__bar`).evaluate((b) => b.getBoundingClientRect().height)
      const logoAt = () => page.locator(`${p}__brand img`).first().evaluate((i) => Math.round(i.getBoundingClientRect().height))
      const logoRest = await logoAt()
      await page.locator('body').focus().catch(() => {})
      for (let n = 0; n < 3; n++) await page.keyboard.press('PageDown')
      await page.waitForTimeout(400)
      const out = await page.evaluate((p) => {
        const r = document.querySelector(p)
        return { y: scrollY > 80, top: Math.round(r.getBoundingClientRect().top), position: getComputedStyle(r).position, scrolled: r.className.includes('--scrolled'), height: document.querySelector(`${p}__bar`).getBoundingClientRect().height, transition: getComputedStyle(document.querySelector(`${p}__bar`)).transitionDuration }
      }, p)
      const logo = [logoRest, await logoAt()]
      await shut(page)
      return { rest, logo, ...out }
    }
    const moved = await read(true)
    expect(moved.y && moved.scrolled && moved.height < moved.rest, `${id} — the control: with scripts on, past 80 px the bar shrinks (${moved.rest} → ${moved.height})`).toBe(true)
    // the logo with it, as the lockup's mark goes 26 → 22 (A1 spec §1): 44 → 37
    expect(moved.logo, `${id} — the logo shrinks with the bar`).toEqual([44, 37])
    const off = await read(false)
    expect(off.y, `${id} — the page did scroll past 80 px`).toBe(true)
    expect({ position: off.position, top: off.top, scrolled: off.scrolled, height: off.height }, `${id} — scripts off: stuck at the top, the resting bar`).toEqual({ position: 'sticky', top: 0, scrolled: false, height: off.rest })
    const reduced = await read(true, 'reduce')
    // R-347: under reduced motion the state still changes — instantly, with nothing transitioning (A1 spec §0 Motion)
    expect({ position: reduced.position, top: reduced.top, transition: reduced.transition, scrolled: reduced.scrolled, height: reduced.height }, `${id} — reduced motion: still sticky, shrunk at once, nothing transitions (R-347)`).toEqual({ position: 'sticky', top: 0, transition: '0s', scrolled: true, height: moved.height })
  }
})

// ─── Phone ─────────────────────────────────────────────────────────────────────────────────────────────────────────────

test('9.1a Phone: at 390 Subscribe stays in the bar, in ctaLabelShort\'s words when set; scripts off, the items stack under the wordmark with no menu button', async ({ browser }) => {
  for (const id of DESIGNS) {
    const p = root(id)
    const cta = async (content, width) => {
      const page = await open(browser, documentOf(id, render(id, { content }), { script: true }), { js: true, width })
      const out = await page.evaluate((p) => {
        const c = document.querySelector(`${p}__cta`)
        const nav = document.querySelector(`${p}__nav`)
        return { shown: c.getClientRects().length > 0, words: c.innerText.trim(), inNav: nav.contains(c), menu: document.querySelector(`${p}__menu`).getClientRects().length > 0 }
      }, p)
      await shut(page)
      return out
    }
    expect(await cta({ ctaLabelShort: 'Join' }, 1440), `${id} — the control: at 1440 the full words, and no menu button`).toEqual({ shown: true, words: 'Subscribe', inNav: false, menu: false })
    expect(await cta({}, 390), `${id} — at 390, no short label: Subscribe in the bar beside the menu button`).toEqual({ shown: true, words: 'Subscribe', inNav: false, menu: true })
    expect(await cta({ ctaLabelShort: 'Join' }, 390), `${id} — at 390 with a short label: its words`).toEqual({ shown: true, words: 'Join', inNav: false, menu: true })
    const page = await open(browser, documentOf(id, render(id, {})), { width: 390 })
    const plain = await page.evaluate((p) => {
      const shown = (s) => { const e = document.querySelector(s); return e !== null && e.getClientRects().length > 0 }
      return { menu: shown(`${p}__menu`), nav: shown(`${p}__nav`), stacked: document.querySelector(`${p}__nav`).getBoundingClientRect().top >= document.querySelector(`${p}__brand`).getBoundingClientRect().bottom - 1 }
    }, p)
    await shut(page)
    expect(plain, `${id} — scripts off at 390: the items listed under the wordmark, and no menu button`).toEqual({ menu: false, nav: true, stacked: true })
    // EVERY ITEM IS LISTED ON A PHONE (review): seven of Ghost's items with the fold at 4 — scripts off, all seven stacked; scripts
    // on, all seven in the open drawer; More in neither, so nothing is listed twice. At 1440 the fold is the control. Fit to width
    // On too: its own fold measures the bar, which a phone's stacked list is not
    for (const fit of ['off', 'on']) {
      const listed = async (js, width) => {
        const pg = await open(browser, documentOf(id, render(id, { nav: NAV(7), controls: { 'nav-before-more': '4', 'fit-to-width': fit } }), { script: js }), { js, width })
        if (js && width === 390) {
          await pg.locator(`${p}__menu`).focus()
          await pg.keyboard.press('Enter')
          await expect(pg.locator(`${p}__menu`)).toHaveAttribute('aria-expanded', 'true')
        }
        const out = await pg.evaluate((p) => ({
          items: [...document.querySelectorAll(`${p}__items > ul > li`)].filter((e) => e.getClientRects().length > 0).length,
          more: document.querySelector(`${p}__more`).getClientRects().length > 0,
        }), p)
        await shut(pg)
        return out
      }
      if (fit === 'off') expect(await listed(false, 1440), `${id} — the control: at 1440, four in the bar and More`).toEqual({ items: 4, more: true })
      expect(await listed(false, 390), `${id} — Fit to width ${fit}, scripts off at 390: all seven stacked, no More`).toEqual({ items: 7, more: false })
      expect(await listed(true, 390), `${id} — Fit to width ${fit}, scripts on at 390: all seven in the open drawer, no More`).toEqual({ items: 7, more: false })
    }
  }
})

// ─── The drawer, as the 390 frames draw it ─────────────────────────────────────────────────────────────────────────────

test('9.1a The phone bar and drawer are the frames\' (A1-1 and A1-13 at 390): closed, the logo, Subscribe and the menu button named "Open menu"; open, a close button named "Close menu", the items in the heading face, "Search {site}" after them, and Sign in and Subscribe as full-width buttons at the foot, in the Tab round; scripts off, nothing moves', async ({ browser }) => {
  // each frame's own drawer type: A1-1 draws its items at 24 px, A1-13 at 22 (A1 spec §0's Drawer: 22–26)
  const SIZE = { 'a1/1': '24px', 'a1/13': '22px' }
  for (const id of DESIGNS) {
    const p = root(id)
    const phone = async (o = {}, { js = true, reducedMotion } = {}) => open(browser, documentOf(id, render(id, o), { script: js }), { js, width: 390, height: 844, reducedMotion })
    const visible = (pg, sel) => pg.locator(sel).evaluateAll((els) => els.filter((e) => e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden').map((e) => e.className.split(' ')[0].replace(/^.*__/, '')))
    // closed
    const page = await phone({ content: { ctaLabelShort: 'Join' } })
    const menu = page.getByRole('button', { name: 'Open menu', exact: true })
    await expect(menu, `${id} — closed, the menu button is named "Open menu"`).toHaveCount(1)
    expect(await visible(page, `${p}__actions > *, ${p}__actions ${p}__ask > *`), `${id} — closed, the bar holds Subscribe alone (A1-13: "Join"); Search and Sign in wait in the drawer`).toEqual(['cta'])
    await menu.focus()
    await page.keyboard.press('Enter')
    const close = page.getByRole('button', { name: 'Close menu', exact: true })
    await expect(close, `${id} — open, the same button is named "Close menu"`).toHaveAttribute('aria-expanded', 'true')
    const open_ = await page.evaluate(([p]) => {
      const box = (e) => e.getBoundingClientRect()
      const items = [...document.querySelectorAll(`${p}__items > ul > li > a, ${p}__items > ul > li > details > summary`)].filter((e) => e.getClientRects().length > 0)
      const row = document.querySelector(`${p}__search--row`)
      const foot = [...document.querySelectorAll(`${p}__actions a`)].filter((e) => e.getClientRects().length > 0)
      const bar = document.querySelector(`${p}__bar`)
      const cs = getComputedStyle(items[0])
      const probe = document.querySelector(p).appendChild(document.createElement('i'))
      probe.style.fontFamily = 'var(--font-heading)'
      const heading = getComputedStyle(probe).fontFamily
      probe.remove()
      const lines = [...document.querySelectorAll(`${p}__menu-bar`)].map((b) => getComputedStyle(b).transform)
      return {
        type: { family: cs.fontFamily === heading, weight: cs.fontWeight, size: cs.fontSize },
        row: row.getClientRects().length > 0 ? { words: row.innerText.trim(), afterItems: box(row).top >= box(items.at(-1)).bottom - 1 } : null,
        foot: foot.map((a) => ({ words: a.innerText.trim(), full: box(a).width >= innerWidth - 2 * parseFloat(getComputedStyle(bar).paddingLeft || '0') - 48, below: box(a).top >= box(items.at(-1)).bottom, inView: box(a).bottom <= innerHeight })),
        cross: lines.every((t) => t !== 'none'),
        animation: getComputedStyle(document.querySelector(`${p}__nav`)).animationName,
      }
    }, [p])
    expect(open_.type, `${id} — the drawer's items in the heading face, bold, at its frame's size`).toEqual({ family: true, weight: '700', size: SIZE[id] })
    expect(open_.row, `${id} — "Search {site}" after the items (A1-13's 390 frame)`).toEqual({ words: 'Search Orbit Weekly', afterItems: true })
    expect(open_.foot.map((f) => f.words), `${id} — Sign in and Subscribe at the drawer's foot, Subscribe in its full words`).toEqual(['Sign in', 'Subscribe'])
    expect(open_.foot.every((f) => f.full && f.below && f.inView), `${id} — full-width buttons below the items, in view (${JSON.stringify(open_.foot)})`).toBe(true)
    expect(open_.cross, `${id} — the button's two lines cross into its close glyph`).toBe(true)
    expect(open_.animation, `${id} — the drawer arrives by a translate (A1 spec §0 Motion)`).not.toBe('none')
    // the Tab round reaches the foot and comes back to the button
    const seen = []
    for (let n = 0; n < 30 && !seen.includes('menu'); n++) {
      await page.keyboard.press('Tab')
      seen.push(await page.evaluate((p) => document.activeElement?.className.split(' ')[0].replace(/^.*__/, '') ?? '', p))
    }
    expect(seen.slice(-3), `${id} — Tab goes round the items, the search row, Sign in, Subscribe and back to the button (${seen.join(' ')})`).toEqual(['signin', 'cta', 'menu'])
    await shut(page)
    // a free member: Account at the foot (the same slot)
    const free = await phone({ member: 'free' })
    await free.locator(`${p}__menu`).focus()
    await free.keyboard.press('Enter')
    expect(await free.locator(`${p}__actions a`).evaluateAll((els) => els.filter((e) => e.getClientRects().length > 0).map((e) => e.innerText.trim())), `${id} — a free member's Account at the foot`).toContain('Account')
    await shut(free)
    // reduced motion: the same states, nothing moving
    const still = await phone({}, { reducedMotion: 'reduce' })
    await still.locator(`${p}__menu`).focus()
    await still.keyboard.press('Enter')
    expect(await still.locator(`${p}__nav`).evaluate((n) => getComputedStyle(n).animationName), `${id} — reduced motion: no translate`).toBe('none')
    await shut(still)
    // scripts off: the bar keeps Sign in, no menu button, one Sign in on the page
    const plain = await phone({}, { js: false })
    expect(await visible(plain, `${p}__actions > *, ${p}__actions ${p}__ask > *`), `${id} — scripts off: Search, Sign in and Subscribe stay in the bar`).toEqual(['search', 'signin', 'cta'])
    expect(await plain.locator('[data-portal="signin"]').evaluateAll((els) => els.filter((e) => e.getClientRects().length > 0).length), `${id} — scripts off: one Sign in`).toBe(1)
    await shut(plain)
  }
})

// ─── Home ──────────────────────────────────────────────────────────────────────────────────────────────────────────────

test('9.1a Home: the skip link is first in focus order and lands on #site-main — Tab without it the control; the wordmark the <h1> on Home alone', async ({ browser }) => {
  for (const id of DESIGNS) {
    const p = root(id)
    const page = await open(browser, documentOf(id, render(id, {})))
    await page.keyboard.press('Tab')
    expect(await page.evaluate((p) => document.activeElement?.matches(`${p}__skip`) ?? false, p), `${id} — the first Tab reaches the skip link`).toBe(true)
    await page.keyboard.press('Tab')
    expect(await page.evaluate(() => document.activeElement?.id), `${id} — the control: the next Tab stays in the header`).not.toBe('main-first')
    await shut(page)
    const skip = await open(browser, documentOf(id, render(id, {})))
    await skip.keyboard.press('Tab')
    await skip.keyboard.press('Enter')
    expect(new URL(skip.url()).hash, `${id} — the skip link goes to #site-main`).toBe('#site-main')
    await skip.keyboard.press('Tab')
    expect(await skip.evaluate(() => document.activeElement?.id), `${id} — and the next Tab is main's first link`).toBe('main-first')
    await shut(skip)
    const brands = async (currentUrl) => {
      const pg = await open(browser, documentOf(id, render(id, { currentUrl })))
      const out = await pg.evaluate((p) => ({ h1: document.querySelectorAll(`h1${p}__brand`).length, link: document.querySelectorAll(`a${p}__brand`).length }), p)
      await shut(pg)
      return out
    }
    expect(await brands('/'), `${id} — Home: the wordmark is the page's <h1>`).toEqual({ h1: 1, link: 0 })
    expect(await brands('/about/'), `${id} — any other page: a link, never a heading`).toEqual({ h1: 0, link: 1 })
  }
})

// ─── The "No script" criterion ─────────────────────────────────────────────────────────────────────────────────────────

test('9.1a No script: every drop-down and More opens as a <details> from the keyboard; the Search trigger and Portal\'s asks render and do nothing', async ({ browser }) => {
  for (const id of DESIGNS) {
    const p = root(id)
    // Essays (in the bar) and About (in More) each hold a child, so both kinds of drop-down are there with More
    const content = { children: [{ parent: '/essays/', label: 'Long reads', url: '/long-reads/' }, { parent: '/about/', label: 'Team', url: '/team/' }] }
    const page = await open(browser, documentOf(id, render(id, { nav: NAV(7), content, controls: { 'nav-before-more': '4' } })))
    const more = page.locator(`${p}__more`)
    expect(await page.locator(`${p} details:not(${p}__more)`).count(), `${id} — the control: the drop-downs are <details>`).toBeGreaterThanOrEqual(2)
    await more.locator('> summary').focus()
    await page.keyboard.press('Enter')
    expect(await more.evaluate((d) => d.open), `${id} — More opens from the keyboard`).toBe(true)
    const visible = page.locator(`${p} details:not(${p}__more) > summary`)
    const toggled = []
    for (let i = 0; i < (await visible.count()); i++) {
      const s = visible.nth(i)
      if ((await s.evaluate((e) => e.getClientRects().length)) === 0) continue   // a copy the fold hides (the bar's, or More's)
      await s.focus()
      await page.keyboard.press('Enter')
      toggled.push([await s.innerText(), await s.evaluate((e) => e.parentElement.open)])
    }
    expect(toggled, `${id} — every drop-down on screen opens from the keyboard: Essays in the bar, About in More`).toEqual([['Essays', true], ['About', true]])
    // the caret is drawn, never a character (review): a drop-down's name is its words alone — the caret is there to see
    const caret = await page.locator(`${p}__items summary`).first().evaluate((s) => { const a = getComputedStyle(s, '::after'); return { content: a.content, drawn: parseFloat(a.width) > 0 && a.backgroundColor !== 'rgba(0, 0, 0, 0)' } })
    expect(caret, `${id} — the caret: drawn, with no text to read`).toEqual({ content: '""', drawn: true })
    await expect(page.locator(`${p}__items summary`).first(), `${id} — so the summary's name is its words`).toHaveAccessibleName('Essays')
    const before = page.url()
    const search = page.locator(`${p}__actions [data-ghost-search]`)
    await expect(search, `${id} — the Search trigger renders`).toBeVisible()
    await search.focus()
    await page.keyboard.press('Enter')
    expect(page.url(), `${id} — and does nothing`).toBe(before)
    const asks = page.locator(`${p}__actions a[data-portal]`)
    expect(await asks.count(), `${id} — Portal's asks render`).toBe(2)
    for (let i = 0; i < 2; i++) {
      await asks.nth(i).focus()
      await page.keyboard.press('Enter')
      expect(new URL(page.url()).pathname, `${id} — and go nowhere`).toBe(new URL(before).pathname)
    }
    await shut(page)
  }
})

// ─── The "Accessibility" criterion ─────────────────────────────────────────────────────────────────────────────────────

test('9.1a Accessibility: one <header> and one labelled <nav> per design, the drawer open included; every stop\'s focus ring a 2 px accent at 2 px', async ({ browser }) => {
  for (const id of DESIGNS) {
    const p = root(id)
    const count = (page) => page.evaluate((p) => ({ headers: document.querySelectorAll('header').length, navs: document.querySelectorAll(`${p} nav[aria-label]`).length, unlabelled: document.querySelectorAll(`${p} nav:not([aria-label])`).length }), p)
    const desk = await open(browser, documentOf(id, render(id, {})))
    expect(await count(desk), `${id} — at 1440`).toEqual({ headers: 1, navs: 1, unlabelled: 0 })
    // every stop in the header, from the keyboard: the ring is the accent, 2 px solid, 2 px off — the resting look its control
    const accent = await desk.evaluate(() => { const i = document.body.appendChild(document.createElement('i')); i.style.color = 'var(--accent)'; const c = getComputedStyle(i).color; i.remove(); return c })
    const resting = await desk.locator(`${p}__brand`).evaluate((b) => getComputedStyle(b).outlineStyle)
    expect(resting, `${id} — the control: unfocused, no ring`).toBe('none')
    const rings = []
    for (let n = 0; n < 40; n++) {
      await desk.keyboard.press('Tab')
      const r = await desk.evaluate((p) => {
        const a = document.activeElement
        if (!a?.closest(p)) return null
        const cs = getComputedStyle(a)
        return { name: a.className || a.tagName, style: cs.outlineStyle, width: cs.outlineWidth, offset: cs.outlineOffset, color: cs.outlineColor }
      }, p)
      if (r === null) break
      rings.push(r)
    }
    expect(rings.length, `${id} — the control: the header has stops`).toBeGreaterThan(3)
    expect(rings.filter((r) => !(r.style === 'solid' && r.width === '2px' && r.offset === '2px' && r.color === accent)), `${id} — every stop's ring (accent ${accent})`).toEqual([])
    await shut(desk)
    const phone = await open(browser, documentOf(id, render(id, {}), { script: true }), { js: true, width: 390 })
    const menu = phone.locator(`${p}__menu`)
    await menu.focus()
    await phone.keyboard.press('Enter')
    await expect(menu, `${id} — the control: the drawer is open`).toHaveAttribute('aria-expanded', 'true')
    expect(await count(phone), `${id} — the drawer open at 390`).toEqual({ headers: 1, navs: 1, unlabelled: 0 })
    await shut(phone)
  }
})

// ─── The bar holds together ────────────────────────────────────────────────────────────────────────────────────────────

/** The bar as a visitor sees it, and what is wrong with it: two of its parts meeting — the logo, the nav (its items and More,
 *  where they sit in the bar), each action, the menu button — or a part off the row the others share. The nav in the drawer or
 *  stacked below the bar with scripts off is not in the bar's row, so it is not read there. */
const barFaults = (page, p) => page.evaluate((p) => {
  const shown = (e) => e !== null && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden'
  const bar = document.querySelector(`${p}__bar`)
  const parts = []
  const brand = [...bar.querySelectorAll(`:scope > ${p}__brand`)].find(shown)
  if (brand) parts.push(['logo', brand.getBoundingClientRect()])
  const nav = bar.querySelector(`${p}__nav`)
  if (shown(nav) && getComputedStyle(nav).position !== 'fixed') {
    const boxes = [...nav.querySelectorAll(`${p}__items > ul > li, ${p}__more`)].filter(shown).map((e) => e.getBoundingClientRect())
    if (boxes.length > 0 && boxes.every((b) => b.top < bar.getBoundingClientRect().bottom)) {
      parts.push(['nav', { left: Math.min(...boxes.map((b) => b.left)), right: Math.max(...boxes.map((b) => b.right)), top: Math.min(...boxes.map((b) => b.top)), bottom: Math.max(...boxes.map((b) => b.bottom)) }])
    }
  }
  const flat = (el) => [...el.children].flatMap((c) => (getComputedStyle(c).display === 'contents' ? flat(c) : [c]))
  for (const a of flat(bar.querySelector(`${p}__actions`)).filter(shown)) parts.push([a.className.split(' ')[0].replace(/^.*__/, ''), a.getBoundingClientRect()])
  const menu = bar.querySelector(`${p}__menu`)
  if (shown(menu)) parts.push(['menu', menu.getBoundingClientRect()])
  const faults = []
  for (let i = 0; i < parts.length; i++) for (let j = i + 1; j < parts.length; j++) {
    const [[a, r], [b, s]] = [parts[i], parts[j]]
    if (Math.min(r.right, s.right) - Math.max(r.left, s.left) > 0.5 && Math.min(r.bottom, s.bottom) - Math.max(r.top, s.top) > 0.5) faults.push(`${a} meets ${b}`)
  }
  if (Math.max(...parts.map(([, r]) => r.top)) >= Math.min(...parts.map(([, r]) => r.bottom))) faults.push(`not one row: ${parts.map(([n, r]) => `${n} ${Math.round(r.top)}–${Math.round(r.bottom)}`).join(', ')}`)
  return { parts: parts.map(([n]) => n), faults }
}, p)

test('9.1a The bar holds together: at 1440, 834 and 390, on the matrix\'s seed and on the frame\'s four items, no two of logo, nav, each action and the menu button meet, and they share one row — a planted overlap and a planted wrap the controls', async ({ browser }) => {
  const FRAME_NAV = [{ label: 'Essays', url: '/' }, { label: 'Sections', url: '/sections/' }, { label: 'Interviews', url: '/interviews/' }, { label: 'Archive', url: '/archive/' }]
  const FRAME_CHILDREN = { children: [{ parent: '/sections/', label: 'Field Notes', url: '/field-notes/' }, { parent: '/sections/', label: 'Reviews', url: '/reviews/' }] }
  for (const id of DESIGNS) {
    const p = root(id)
    for (const [content, o] of [['the seed', {}], ['the frame\'s four', { nav: FRAME_NAV, content: FRAME_CHILDREN }]]) {
      for (const width of [1440, 834, 390]) {
        const page = await open(browser, documentOf(id, render(id, o), { script: true }), { js: true, width })
        const read = await barFaults(page, p)
        expect(read.parts.length, `${id} · ${content} · ${width} — the control: the bar has its parts (${read.parts.join(', ')})`).toBeGreaterThanOrEqual(width === 390 ? 3 : 4)
        expect(read.faults, `${id} · ${content} · ${width}: ${read.parts.join(', ')}`).toEqual([])
        if (width === 390 && content === 'the seed') {
          // the logo SCALES with the brand (review): at 360 a Subscribe in its longest words leaves the brand less than the
          // logo's 150 px, and the logo gives way rather than meeting it
          const narrow = await open(browser, documentOf(id, render(id, { content: { ctaLabel: 'Subscribe for free' } }), { script: true }), { js: true, width: 360 })
          const squeezed = await barFaults(narrow, p)
          const sizes = await narrow.evaluate((p) => ({ logo: Math.round(document.querySelector(`${p}__brand img`)?.getBoundingClientRect().width ?? 0), brand: Math.round(document.querySelector(`${p}__brand`).getBoundingClientRect().width) }), p)
          await shut(narrow)
          expect(sizes.brand, `${id} · 360 — the control: the brand is narrower than the logo's 150 px cap (${JSON.stringify(sizes)})`).toBeLessThan(150)
          expect(squeezed.faults, `${id} · 360 with "Subscribe for free": ${squeezed.parts.join(', ')} (${JSON.stringify(sizes)})`).toEqual([])
          expect(sizes.logo, `${id} · 360 — the logo picture stays inside the brand, never past it into Subscribe`).toBeLessThanOrEqual(sizes.brand)
        }
        if (width !== 1440 && content === 'the seed') {
          // THE CONTROLS: the same reader sees an overlap and a wrap that are planted
          await page.addStyleTag({ content: `${p}__actions { margin-inline-start: -30rem !important }` })
          expect((await barFaults(page, p)).faults.some((f) => f.includes('meets')), `${id} · ${width} — the control: a planted overlap is seen`).toBe(true)
          await page.addStyleTag({ content: `${p}__actions { margin-inline-start: 0 !important } ${p}__bar { flex-wrap: wrap !important } ${p}__menu, ${p}__actions { flex-basis: 100% !important }` })
          expect((await barFaults(page, p)).faults.some((f) => f.startsWith('not one row')), `${id} · ${width} — the control: a planted wrap is seen`).toBe(true)
        }
        await shut(page)
      }
    }
  }
})

test('9.1a Search on a phone: scripts off, Icon is the 44 px target with a 20 px glyph in the bar and Bar the labelled row of the stacked list; scripts on, every form is the drawer\'s "Search {site}" row (A1-13\'s 390 frame) and the closed bar has no trigger; Off, none', async ({ browser }) => {
  for (const id of DESIGNS) {
    const p = root(id)
    const read = async (search, js) => {
      const page = await open(browser, documentOf(id, render(id, { controls: { search } }), { script: js }), { js, width: 390 })
      const inBar = page.locator(`${p}__actions [data-ghost-search]`)
      const bar = (await inBar.isVisible()) ? await inBar.evaluate((b) => { const r = b.getBoundingClientRect(); const g = b.querySelector('svg').getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height), Math.round(g.width)] }) : null
      if (js) {
        const menu = page.locator(`${p}__menu`)
        await menu.focus()
        await page.keyboard.press('Enter')
        await expect(menu).toHaveAttribute('aria-expanded', 'true')
      }
      const row = await page.evaluate((p) => {
        const r = document.querySelector(`${p}__nav [data-ghost-search]`)
        return r !== null && r.getClientRects().length > 0 ? [r.textContent.trim(), Math.round(r.getBoundingClientRect().height)] : null
      }, p)
      await shut(page)
      return { bar, row }
    }
    expect(await read('icon', false), `${id} — the control: scripts off, Icon is the 44 px trigger with its 20 px glyph in the bar, and no row`).toEqual({ bar: [44, 44, 20], row: null })
    expect(await read('bar', false), `${id} — scripts off, Bar: the labelled row, no trigger in the bar`).toEqual({ bar: null, row: ['Search Orbit Weekly', 44] })
    for (const search of ['icon', 'button', 'bar']) expect(await read(search, true), `${id} — scripts on, ${search}: the drawer's row, a 44 px target, and nothing in the closed bar`).toEqual({ bar: null, row: ['Search Orbit Weekly', 44] })
    expect(await read('off', true), `${id} — Off: no trigger anywhere`).toEqual({ bar: null, row: null })
  }
})
