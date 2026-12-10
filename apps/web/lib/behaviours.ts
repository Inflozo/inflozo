/* ─────────────────────────────────────────── Story 5.15 — the canvas's road to `core` (FR-D20, DW-136).
 *
 * ONE DECISION, AND IT IS `core`'s. Whether a mount runs is `core`'s editing rule over the registry's `editSafe`
 * (R-21, research §7) — R-174 kept every value, so `header-scroll`, `reveal`, `tabs` and `accordion` hold still too —
 * and nothing here keeps a second list. `core` hands back the mounts it held still; the editor's PAUSED chips read
 * exactly that list, narrowed by the registry's `movesByItself` (R-175).
 *
 * THE EDITOR RUNS `core` ITSELF, from its own bundle, against the canvas window. The canvas document carries no
 * script and no nonce, and the policy refuses `eval`, so nothing can run INSIDE it; `core` reaches every platform
 * object through the `win` it is handed (`core.js:3-4`), so calling it from here compiles nothing in the canvas.
 * That this raises no violation is a hypothesis the deployed walk's step 91 executes (standing rule 1).
 *
 * Pure apart from calling `core`, so `node --test` reaches it (`behaviours.test.ts`). */

import { MODULES, parseModuleDeclaration, type ModuleRow } from '@inflozo/library'
import { core, type ModuleContext, type ModuleFn } from '@inflozo/library/core'
import { accordion } from '@inflozo/library/modules/accordion'
import { headerScroll } from '@inflozo/library/modules/header-scroll'
import { modeToggle } from '@inflozo/library/modules/mode-toggle'
import { navDrawer } from '@inflozo/library/modules/nav-drawer'

/** ponytail: FR-G7(2) — a feature module is written by its first category story, and a design may declare one before it
 *  exists (A22's `member-form`), so a mount with no file runs this no-op: Preview then draws its JavaScript branch exactly
 *  as `/pilots`, the picker's cards and the render matrix do, and `core` has no unknown name to report. It goes row by row,
 *  the day each file lands — `behaviours.test.ts` is red until the canvas imports it into `FILES`. */
const noFileYet: ModuleFn = () => {}

/** STORY 9.1a — THE VISITOR'S DARK MODE SWITCH, AS THE CANVAS RUNS IT. The theme's `mode-toggle` saves a visitor's choice in
 *  the browser and sets `data-mode` on the page's `<html>` — on the canvas that `<html>` is the EDITOR's (it sets `data-mode` for
 *  Light and Dark, `lib/pilots.ts`), and the canvas is a same-origin frame, so the theme's module would change the mode the
 *  editor previews behind its back and write `site-mode` into the app's own storage. So the canvas draws the switch exactly as
 *  the module does — the button, `aria-pressed` following the mode in force — and a press changes nothing: the editor's mode
 *  stays the editor's (its own Light · Dark control), and nothing is saved on the app's origin. `canvasStandIns` names it. */
export const canvasModeToggle: ModuleFn = (el, ctx) => {
  const html = el.ownerDocument.documentElement
  const show = () => el.setAttribute('aria-pressed', html.getAttribute('data-mode') === 'dark' ? 'true' : 'false')
  show()
  const watch = new (el.ownerDocument.defaultView as Window & typeof globalThis).MutationObserver(show)
  watch.observe(html, { attributes: true, attributeFilter: ['data-mode'] })
  ctx.signal.addEventListener('abort', () => watch.disconnect())
  el.addEventListener('click', (e) => { e.preventDefault(); e.stopImmediatePropagation() }, { capture: true, signal: ctx.signal })
}

/** The modules the canvas runs a stand-in for, by name, each with its reason above — never a silent one (`behaviours.test.ts`). */
export const canvasStandIns: Readonly<Record<string, ModuleFn>> = { 'mode-toggle': canvasModeToggle }

/** The module files this build carries, by registry name. Story 9.1a — A1's four; the theme's `modeToggle` is imported so the
 *  test can hold the stand-in beside it, and runs on the canvas only through `canvasStandIns`. */
const FILES: Partial<Record<string, ModuleFn>> = {
  'nav-drawer': navDrawer,
  'header-scroll': headerScroll,
  accordion,
  'mode-toggle': canvasStandIns['mode-toggle'] ?? modeToggle,
}
/** the theme's own `mode-toggle`, for the check that the canvas's stand-in differs from it where it must */
export const THEME_MODE_TOGGLE: ModuleFn = modeToggle

/** Every registry row, in registry order, as `core` takes it: `[name, fn, row]`, `fn` the module's own function.
 *  EVERY row, because `core` reports a malformed or unknown declaration before its editing rule (`core.js:34-43`). */
export const CANVAS_MODULES: readonly (readonly [string, ModuleFn, ModuleRow])[] =
  MODULES.map((row) => [row.name, FILES[row.name] ?? noFileYet, row] as const)

/** A module's own throw, named: `core` hands `report` whatever a module threw, which need not say whose it is. Both
 *  roads a module's code takes are covered — the mount call, and every `observe` callback it registers (`core.js`
 *  reports a callback's throw as it is, so the callback is wrapped here before `core` sees it). A malformed or unknown
 *  declaration is `core`'s own sentence and already names itself. */
const named = (name: string, fn: ModuleFn): ModuleFn => (el, ctx) => {
  const observe: ModuleContext['observe'] = (target, callback, options) =>
    ctx.observe(target, (entry) => {
      try {
        callback(entry)
      } catch (error) {
        throw new Error(`the ${name} behaviour threw as the page scrolled`, { cause: error })
      }
    }, options)
  try {
    // `reducedMotion` is a getter on `core`'s ctx, read live: a spread would freeze it, so the wrapper is layered over
    fn(el, Object.create(ctx, { observe: { value: observe } }))
  } catch (error) {
    throw new Error(`the ${name} behaviour threw as it mounted, so its section stays at rest`, { cause: error })
  }
}

/** THE ONE CALL OF `core` IN THE APP. While designing (`editing`), every mount that is not edit-safe is held still, at
 *  rest in its no-JavaScript state, and handed back in `paused`; in Preview everything runs. Every error goes to
 *  `report` — the editor's, which logs and never says — and nothing is thrown from a timer. `modules` is the canvas's
 *  unless a probe hands its own, as `bundle`'s `rows` are (`behaviours.test.ts`'s throwing module). */
export const startBehaviours = (win: Window, editing: boolean, report: (error: unknown) => void, modules = CANVAS_MODULES) =>
  core(win, modules.map(([name, fn, row]) => [name, named(name, fn), row] as const), { editing, report })

/** R-175's filter over a mount's `data-module`: does the part it declares move BY ITSELF — on a timer or as the page
 *  scrolls, with nothing pressed? Read through the grammar, so `header-scroll:768` is `header-scroll`; a malformed
 *  or unknown declaration moves nothing.
 *
 *  DW-226 (Story 5.24e): AND DOES IT MOVE AT ALL AT THIS WIDTH. A declared width is the width BELOW which the part runs —
 *  `core`'s own `(width < Npx)` — so at or above it the part never moves on the site, and a chip there claimed a pause
 *  of nothing. `width` is the canvas's own CSS width, which is the device's: the iframe is drawn at the device's width
 *  and fitted by a transform. Required, so no caller can forget it.
 *
 *  Story 9.1a: AND IS IT SET TO MOVE. A row's `stillWhen` names the section root's attribute values under which the part
 *  holds still on the site too — a Static header's `header-scroll` — so a chip there would claim a pause of nothing. */
export function movesByItself(declaration: string, width: number, root?: Pick<Element, 'getAttribute'>): boolean {
  const parsed = parseModuleDeclaration(declaration)
  if (typeof parsed === 'string' || (parsed.below !== undefined && width >= parsed.below)) return false
  const row = MODULES.find((m) => m.name === parsed.name)
  return row?.movesByItself === true && !Object.entries(row.stillWhen ?? {}).some(([attr, value]) => root?.getAttribute(attr) === value)
}
