import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync } from 'node:fs'
import { MODULES, moduleFunctionName } from '@inflozo/library'
import { CANVAS_MODULES, THEME_MODE_TOGGLE, canvasModeToggle, canvasStandIns, movesByItself, startBehaviours } from './lib/behaviours.ts'
import { JSDOM } from 'jsdom'
import type { ModuleContext } from '@inflozo/library/core'

/* STORY 5.15 — the canvas's road to `core` (DW-136), asserted where `node --test` reaches it. `core` itself is
   `packages/library/modules/core.test.mjs`'s, on the same code path; the wiring on the real editor is the keyboard
   journey's (`pnpm keyboard`) and the deployed walk's step 91. Nothing below is a count: every list is the
   registry's or the directory's (standing rule 4). */

test('CANVAS_MODULES holds every registry row, in registry order, as core takes it', () => {
  assert.deepEqual(CANVAS_MODULES.map(([name]) => name), MODULES.map((m) => m.name))
  for (const [name, fn, row] of CANVAS_MODULES) {
    assert.equal(typeof fn, 'function', `${name} has a function`)
    assert.equal(row, MODULES.find((m) => m.name === name), `${name} carries its own registry row`)
  }
})

test('R-175 and DW-226: movesByItself reads the declaration through the grammar, answers from the registry — and only where the part runs at this width', () => {
  assert.equal(movesByItself('marquee', 1440), true)
  // a width is part of the declaration, not of the name: the part runs BELOW it — core's own `(width < Npx)` — and at or
  // above it never moves, so it carries no chip there (DW-226: at HEAD this read true at every width)
  assert.equal(movesByItself('header-scroll:768', 390), true)
  assert.equal(movesByItself('header-scroll:768', 767), true)
  assert.equal(movesByItself('header-scroll:768', 768), false, 'at the width itself the query is false')
  assert.equal(movesByItself('header-scroll:768', 1440), false)
  // parts that wait for a press or a submit never carry the chip — the pilots' two, and a carousel's arrows
  for (const waits of ['nav-drawer', 'member-form', 'carousel']) assert.equal(movesByItself(waits, 390), false, waits)
  for (const bad of ['Marquee', 'marquee:0', 'no-such-module', 'core', '']) assert.equal(movesByItself(bad, 390), false, bad)
  // Story 9.1a — `stillWhen`: a Static header's header-scroll never moves on the site; Shrink and Sticky do (the control)
  const set = (onScroll: string) => ({ getAttribute: (a: string) => (a === 'data-on-scroll' ? onScroll : null) })
  assert.equal(movesByItself('header-scroll', 1440, set('static')), false)
  for (const moves of ['shrink', 'sticky']) assert.equal(movesByItself('header-scroll', 1440, set(moves)), true, moves)
  assert.equal(movesByItself('marquee', 1440, set('static')), true, 'stillWhen is the row\'s own, never another module\'s')
})

/* THE DAY A MODULE FILE LANDS, THIS IS RED UNTIL THE CANVAS RUNS IT. The list is the directory — every `.js` file
   `bundle()` can carry, which is every one but `core.js` (tools/stress/build.js reads the same) — and a row whose
   function is not the file's own is the no-op stand-in `lib/behaviours.ts` carries for FR-G7(2). */
test('every module file in packages/library/modules/ is imported into the canvas, never left to the stand-in', () => {
  // by this file, not by the cwd: `node --test` from the repo root must still reach the directory (review)
  const files = readdirSync(new URL('../../packages/library/modules', import.meta.url)).filter((f) => /^[a-z][a-z0-9-]*\.js$/.test(f) && f !== 'core.js')
  for (const file of files) {
    const name = file.slice(0, -'.js'.length)
    const fn = CANVAS_MODULES.find(([n]) => n === name)?.[1]
    // Story 9.1a: a named stand-in, with its reason in lib/behaviours.ts, is the one other thing the canvas may run
    if (Object.hasOwn(canvasStandIns, name)) assert.equal(fn, canvasStandIns[name], `${name} runs its named stand-in on the canvas`)
    else assert.equal(fn?.name, moduleFunctionName(name), `${file} exists and the canvas does not run it — import it into lib/behaviours.ts's FILES`)
  }
})

/* STORY 9.1a — the visitor's Dark mode switch on the canvas: a press changes neither the mode the editor set on the canvas's
   <html> nor anything in the app origin's storage, while the button still shows the mode in force. The control: the theme's
   own module, on the same page, does both — so the check can fail. */
test('9.1a: the canvas\'s Dark mode switch shows the editor\'s mode and a press changes nothing — the theme\'s module, the control, would', () => {
  const page = (dark: boolean) => {
    // the app types jsdom narrowly (`server/deploy/jsdom.d.ts`); a page with an origin needs its options argument
    const Page = JSDOM as unknown as new (html: string, options: { url: string }) => { window: unknown }
    const dom = new Page(`<!doctype html><html data-mode="${dark ? 'dark' : 'light'}"><body><button type="button" aria-pressed="false">moon</button></body></html>`, { url: 'https://app.example/canvas' })
    const win = dom.window as unknown as Window & typeof globalThis
    win.matchMedia = ((q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {} })) as unknown as typeof win.matchMedia
    const controller = new win.AbortController()
    const ctx = { signal: controller.signal, t: () => '', observe: () => {}, reducedMotion: false } as unknown as ModuleContext
    return { win, button: win.document.querySelector('button') as HTMLButtonElement, ctx, stop: () => controller.abort() }
  }
  const canvas = page(false)
  canvasModeToggle(canvas.button, canvas.ctx)
  assert.equal(canvas.button.getAttribute('aria-pressed'), 'false')
  canvas.button.click()
  assert.equal(canvas.win.document.documentElement.getAttribute('data-mode'), 'light', 'the editor\'s mode stays the editor\'s')
  assert.equal(canvas.win.localStorage.length, 0, 'nothing is saved on the app\'s origin')
  // the editor switching the canvas to Dark is shown at once
  canvas.win.document.documentElement.setAttribute('data-mode', 'dark')
  return new Promise<void>((done) => setTimeout(() => {
    assert.equal(canvas.button.getAttribute('aria-pressed'), 'true')
    canvas.stop()
    // the control: the theme's own module on the same page flips the mode and saves the choice
    const theme = page(false)
    THEME_MODE_TOGGLE(theme.button, theme.ctx)
    theme.button.click()
    assert.equal(theme.win.document.documentElement.getAttribute('data-mode'), 'dark')
    assert.equal(theme.win.localStorage.getItem('site-mode'), 'dark')
    theme.stop()
    done()
  }, 0))
})

/* The one call of `core`, against a window that is only what `core` reaches for (`core.js:3-4`): R-174's rule that
   every mount the table marks "no" holds still at rest, and Preview's that everything runs. */
function page(declared: readonly string[]) {
  const els = declared.map((d) => {
    const classes = new Set<string>()
    // Story 9.1a: `nav-drawer` is a real file now, and it reads its own parts first — a mount with none (this one) does nothing
    return { id: d, classes, getAttribute: () => d, querySelector: () => null, ownerDocument: { defaultView: {} }, classList: { add: (c: string) => classes.add(c), remove: (c: string) => classes.delete(c) } }
  })
  const win = {
    AbortController,
    setTimeout,
    matchMedia: () => ({ matches: false, addEventListener: () => {} }),
    IntersectionObserver: class { observe() {} unobserve() {} disconnect() {} },
    document: { querySelectorAll: () => els },
  } as unknown as Window
  return { win, els }
}

test('while designing the pilots\' parts are held still at rest and handed back; in Preview every one runs', () => {
  const told: unknown[] = []
  const designing = page(['nav-drawer', 'member-form', 'marquee'])
  const held = startBehaviours(designing.win, true, (e) => told.push(e))
  assert.deepEqual(held.paused, designing.els, 'every mount that is not edit-safe, in document order')
  assert.ok(designing.els.every((el) => !el.classes.has('js-enabled')), 'at rest is the no-JavaScript branch')
  assert.equal(told.length, 0, 'every name the pilots declare is a row the canvas carries')
  held.stop()

  const previewing = page(['nav-drawer', 'member-form', 'Bad!'])
  const live = startBehaviours(previewing.win, false, (e) => told.push(e))
  assert.deepEqual(live.paused, [])
  assert.ok(previewing.els.slice(0, 2).every((el) => el.classes.has('js-enabled')), 'Preview draws the JavaScript branch')
  assert.equal(told.length, 1, 'a malformed declaration is reported to the editor, never thrown from a timer')
  live.stop()
  assert.ok(previewing.els.every((el) => !el.classes.has('js-enabled')), 'stop() puts every mount back at rest')
})

/* The matrix's "A module throws" row, through the same call: `core` hands on whatever a module threw, so the editor's
   `report` is given it NAMED — logged, never said — and the mount stays at rest. No module file exists yet, so the
   throwing module is the probe's own, handed in the way `bundle`'s probe rows are. */
test('a module that throws as it mounts reaches report named, its own error as the cause, and its mount stays at rest', () => {
  const told: unknown[] = []
  const thrown = new Error('the probe threw')
  const { win, els } = page(['probe', 'runs'])
  const probe = (name: string, fn: () => void) => [name, fn, { name, editSafe: true, animates: false, movesByItself: false }] as const
  const live = startBehaviours(win, false, (e) => told.push(e), [probe('probe', () => { throw thrown }), probe('runs', () => {})])
  assert.equal(told.length, 1, 'reported at once, never thrown from a timer')
  assert.ok(told[0] instanceof Error && /the probe behaviour threw as it mounted/.test(told[0].message), 'the module is named')
  assert.equal((told[0] as Error).cause, thrown, 'and its own error rides along untouched')
  assert.ok(!els[0]?.classes.has('js-enabled'), 'the mount that threw stays at rest')
  assert.ok(els[1]?.classes.has('js-enabled'), 'and the next one still mounts')
  live.stop()
})

/* The other road a module's code takes: an `observe` callback, which `core` reports as thrown. It is named here too,
   and the ctx a module is handed still reads `core`'s live `reducedMotion` through the wrapper (review). */
test('an observe callback that throws reaches report named, and the wrapped ctx still reads core\'s own values', () => {
  const told: unknown[] = []
  const thrown = new Error('the callback threw')
  const observers: ((entries: unknown[]) => void)[] = []
  const { win, els } = page(['probe'])
  ;(win as unknown as { IntersectionObserver: unknown }).IntersectionObserver = class {
    constructor(cb: (entries: unknown[]) => void) { observers.push(cb) }
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  let seen: unknown
  const probe = (name: string, fn: (el: Element, ctx: ModuleContext) => void) => [name, fn, { name, editSafe: true, animates: false, movesByItself: false }] as const
  const live = startBehaviours(win, false, (e) => told.push(e), [probe('probe', (el, ctx) => {
    seen = ctx.reducedMotion
    ctx.observe(el, () => { throw thrown })
  })])
  assert.equal(seen, false, 'the wrapped ctx reads core\'s reducedMotion getter')
  observers[0]?.([{ target: els[0] }])
  assert.equal(told.length, 1)
  assert.ok(told[0] instanceof Error && /the probe behaviour threw as the page scrolled/.test(told[0].message), 'the module is named')
  assert.equal((told[0] as Error).cause, thrown)
  live.stop()
})
