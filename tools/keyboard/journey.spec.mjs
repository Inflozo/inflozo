// Story 5.9 — THE KEYBOARD JOURNEY (NFR-6(d), R-146), over the harness mount of the real editor.
//
//   bash tools/keyboard/run-keyboard-gate.sh          — or `pnpm keyboard`, and CI runs the same script as its own
//                                                        step in the `check` job, which `deploy` needs (R-116), so a
//                                                        red journey publishes nothing. Never inside `pnpm check`
//                                                        itself: `vercel build` runs that a second time, browserless.
//
// IT DRIVES WITH THE KEYBOARD AND NOTHING ELSE. NFR-6(d) says "run with no pointer events": the context has no touch
// (`playwright.config.mjs`) and the first test below reads THIS FILE and fails if a mouse or tap API appears in it, so
// the claim is checked rather than remembered. `focus()` is allowed and used only to enter a region whose tab path
// another test has already proved — it moves focus the way a script does, not the way a pointer does.
//
// ONE STATED EXCEPTION: EVENTS SYNTHESIZED IN THE PAGE, NEVER THE POINTER DEVICE (Story 5.15). R-175's PAUSED chip is
// drawn on a POINTED section, and a keyboard cannot point, so those stops SYNTHESIZE the canvas document's own
// `pointerover` — the event the editor listens for — to read what the chip looks like and where it sits; Story 5.23a's
// hover-through-a-paint stop and 5.21's strip point the same way. THREE PRESSES are synthesized the same way, each for a
// claim no key can reach: Preview's click and ground press, which must select nothing; 5.23a's press that starts an
// inline session the keyed paint must then redraw; and DW-182's (Story 5.24d), which starts a session on the fixture
// ring's heading to type past its limit and to lose the window — the same press (`startHeading`) DW-241's inline arm
// starts its field with (Story 5.24e). None reaches a task a keyboard could not: the canvas
// has no keyboard path into inline editing (FR-D1), and every selection here is walked from the keyboard alone.
//
// WHAT IT CANNOT PROVE is the deployed walk's, which R-82 requires of every story anyway: the read, the session, the
// sync route and the CSP. A harness proves the wiring and never the stack — `tools/probe/run-verify-editor.cjs` runs
// the same journey on the deployed editor with a real session, from step 71.
//
// Every expectation below is the spec's I/O matrix, row for row.

import { readdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { devices, expect, test } from '@playwright/test'
import diePips from '../probe/die-pips.cjs'

/* KEYBOARD ONLY BELOW */

const HARNESS = '/app/harness/editor'

/** Nothing is counted here (standing rule 4): the rows, the devices and the card's keys all come from the page. */
const described = () =>
  ((d) => {
    if (!d) return 'nothing'
    const label = d.getAttribute('aria-label')
    return `${d.tagName}${d.id ? `#${d.id}` : ''}${label ? `[${label}]` : ''}`
  })(document.activeElement)

const focused = (page) => page.evaluate(described)

/** The editor, painted: the canvas document has drawn its sections and Layers has its rows. */
async function open(page) {
  await page.goto(HARNESS)
  const canvas = page.frameLocator('iframe[title$="canvas"]')
  await expect(canvas.locator('#canvas > *').first()).toBeVisible()
  await expect(page.locator('[data-layer-row]').first()).toBeVisible()
  // focus starts on the body, so the FIRST Tab is really the first Tab
  await page.locator('body').focus()
  return canvas
}

/** The canvas document's mode attribute — Story 5.6's one signal, and what `.` has to move. */
const modeOf = (page) => page.frameLocator('iframe[title$="canvas"]').locator('html').getAttribute('data-mode')

/** Which device the track says is showing, read off S4a's own radio group. */
const deviceOf = (page) => page.locator('#editor-device [role="radio"][aria-checked="true"]').getAttribute('aria-label')

const said = (page) => page.locator('#editor-said').innerText()

/** R-210 (Story 5.23b): a section operation paints the canvas at once and the panels a frame later, so a check that reads a
 *  panel in the instant after one first lets the panels settle — two frames and a moment more — and checks nothing
 *  different; a check that expects the panel to CHANGE polls for it. The 5.23b render-count stops wait for the renders
 *  themselves instead (`rendersSettle`, DW-292): a fixed moment let a late tile be counted as the gesture's. */
const panelsSettle = (page) =>
  page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(done, 150)))))

/** EVERY SERVER ACTION'S ANSWER, WHOLE, READ IN THE PAGE AS THE APP READS IT — call it before the page opens (DW-429, 2026-12-08).
 *  Never `requestfinished`, and never the network event's own `text()`: Next reads an answer through a stream reader, and Chromium
 *  reports some of those as `net::ERR_ABORTED` once every byte is in, with no body left to read. Executed with a plain `fetch` and
 *  reader, no Next at all: about half of them, each answer whole, where `text()` had none. On Next 16.3.1 `next dev`'s timing hid it. */
async function onActionAnswer(page, answered) {
  await page.exposeFunction('harnessAnswered', answered)
  await page.addInitScript(() => {
    const plain = window.fetch
    window.fetch = async (input, init) => {
      const response = await plain(input, init)
      if (init?.headers?.['next-action']) response.clone().text().then((text) => window.harnessAnswered(text), () => {})
      return response
    }
  })
}

/** The tab stops a region holds, COUNTED OFF THE PAGE: every element Tab would land on that is drawn. A closed
 *  popover's rows are `display:none`, a roving radio group's unchecked radios are `tabindex="-1"`, a hidden pill is
 *  `visibility: hidden`, and Tab passes all three by, so this does too. Nothing here is a number written down. */
const stopsIn = (page, selector) =>
  page.locator(selector).evaluate((root) =>
    [...root.querySelectorAll('a[href], button, input, select, textarea, [tabindex]')]
      .filter((el) => el.tabIndex >= 0 && !el.disabled && el.checkVisibility({ visibilityProperty: true })).length)

/** Story 5.14 — the visitor View as names: its ONE visible value, never a word held in the slot for its width. */
const viewAsOf = (page) => page.locator('#editor-view-as [data-current]').innerText()

/** R-169 — the menu's rows that carry the coral not-viewed dot, by visitor. Read from the DOM whether or not the menu is
 *  open: a closed popover's rows are still in the document, only not drawn. */
const dotted = (page) =>
  page.locator('#editor-view-as-menu [data-visitor]').evaluateAll((rows) =>
    rows.filter((r) => r.querySelector('[data-not-viewed]')).map((r) => r.dataset.visitor))

/** The Layers rows, by their `{doc}:{instanceId}` key — a site-wide row is the one whose doc is `site`. */
async function rows(page) {
  const keys = await page.locator('[data-layer-row]').evaluateAll((els) => els.map((e) => e.dataset.layerRow))
  return { all: keys, site: keys.filter((k) => k.startsWith('site:')), page: keys.filter((k) => !k.startsWith('site:')) }
}

/** The selection, as the editor shows it: the row takes S4's coral tint and the Controls panel becomes the
 *  SECTION's rather than the page's — the sidebar is "the second way to do everything" (FR-D1). */
const chosen = (page, key) =>
  Promise.all([
    expect(page.locator(`[data-layer-row="${key}"]`)).toHaveClass(/bg-coral-tint/),
    expect(page.locator('#editor-controls')).toHaveAttribute('aria-label', 'Section settings'),
  ])

/* THE CANVAS HAS NO KEYBOARD PATH INTO INLINE EDITING, and that is the design rather than a gap: a press on a text
   prop is what starts it (Story 5.3), and the keyboard's way into a text prop is THE PANEL — "the second way to do
   everything" (FR-D1, `EXPERIENCE.md:456`). The editing stamps are lifted out of the DOM in the same task they are
   painted (`takeStamps`), so there is nothing in the canvas document to find them by either.

   So the two conditions are reached where each really lives. UX-DR11's subject is a `contenteditable` IN THE CANVAS
   DOCUMENT holding the caret, which is made here directly — the guard is `holdsCaret` over whatever holds the caret,
   and it cannot tell one contenteditable from another. Everything that needs a live EDITING SESSION — the Esc
   ladder's first rung, ⌥F10, the mark toolbar — is driven through the panel's rich Text Area, which runs the very
   same controller (`lib/inline.ts`). The canvas's own session is walked with a real caret on the deployed editor. */
async function caretIntoCanvas(page) {
  await page.frameLocator('iframe[title$="canvas"]').locator('#canvas').evaluate((root) => {
    const el = [...root.querySelectorAll('*')].find((e) => e.children.length === 0 && (e.textContent ?? '').trim())
    if (!el) throw new Error('the canvas painted no words to put a caret in')
    el.setAttribute('contenteditable', 'true')
    el.focus()
    const range = el.ownerDocument.createRange()
    range.selectNodeContents(el)
    range.collapse(false)
    const sel = el.ownerDocument.getSelection()
    sel.removeAllRanges()
    sel.addRange(range)
  })
}

/** Every collapsed group in the panel, opened from the keyboard — a control row is otherwise unreachable. */
async function openEveryGroup(page) {
  for (let guard = 0; guard < 12; guard++) {
    const collapsed = page.locator('#editor-controls button[aria-expanded="false"]')
    if ((await collapsed.count()) === 0) return
    const id = await collapsed.first().evaluate((el) => el.id)
    const group = page.locator(`#editor-controls button[id="${id}"]`)
    await group.focus()
    await page.keyboard.press('Enter')
    await expect(group).toHaveAttribute('aria-expanded', 'true')
  }
}

/** The panel's first collapsed group, opened from the keyboard — every field in the panel lives inside one. */
async function openGroup(page) {
  // pinned by id BEFORE it is opened: `.first()` re-resolves, and once this group is expanded the same locator would
  // point at the NEXT collapsed one and read "false" for ever
  const id = await page.locator('#editor-controls button[aria-expanded="false"]').first().evaluate((el) => el.id)
  const group = page.locator(`#editor-controls button[id="${id}"]`)
  await group.focus()
  await page.keyboard.press('Enter')
  await expect(group).toHaveAttribute('aria-expanded', 'true')
}

/** Select a section with the keyboard alone: focus its Layers row and press Enter (Story 5.4's row key). */
async function select(page, key) {
  await page.locator(`[data-layer-row="${key}"]`).focus()
  await page.keyboard.press('Enter')
  await chosen(page, key)
}

// ── the control: this file really is keyboard-only ──────────────────────────────────────────────────────────────

test('the journey uses no pointer at all', () => {
  const source = readFileSync(fileURLToPath(import.meta.url), 'utf8')
  // EVERYTHING BELOW THE SENTINEL, HELPERS INCLUDED — a pointer hidden in a helper would be a pointer all the same.
  // The names below carry no leading dot, so the list this test reads is never what it finds.
  // `indexOf`, never `lastIndexOf`: the needle is on this line too, and the last one starts the scan BELOW the helpers
  const body = source.slice(source.indexOf('KEYBOARD ONLY BELOW'))
  for (const name of ['click(', 'dblclick(', 'tap(', 'hover(', 'mouse.', 'dragTo(']) {
    expect(body, `NFR-6(d): the keyboard journey must use no pointer — found .${name}`).not.toContain(`.${name}`)
  }
})

// ── the first Tab, D8c's skip link, and the canvas as ONE stop ──────────────────────────────────────────────────

test('D8c: the skip link is the first stop, is drawn only while focused, and skips PAST the canvas', async ({ page }) => {
  await open(page)
  const skip = page.locator('[data-skip-canvas]')
  // at rest it is not drawn: `sr-only` gives it a 1px clip, so its box is the tell
  const resting = await skip.boundingBox()
  expect(resting.width).toBeLessThan(4)

  await page.keyboard.press('Tab')
  expect(await focused(page)).toBe('BUTTON')
  await expect(skip).toBeFocused()
  await expect(skip).toHaveText('Skip the canvas')
  const shown = await skip.boundingBox()
  expect(shown.height).toBe(30)
  expect(shown.width).toBeGreaterThan(80)
  // the frame's ring AND its shadow together, the corrected 2px coral (A7 item 7)
  const shadow = await skip.evaluate((el) => getComputedStyle(el).boxShadow)
  expect(shadow).toContain('rgb(194, 56, 31)')

  // the second Tab takes it away again
  await page.keyboard.press('Tab')
  expect((await skip.boundingBox()).width).toBeLessThan(4)

  // pressed, it lands on the Controls sidebar's first control — PAST the canvas, not at it
  await skip.focus()
  await page.keyboard.press('Enter')
  expect(await focused(page)).toBe('BUTTON[Collapse controls]')
})

test('UX-DR9: the canvas is ONE tab stop between Layers and Controls, and no link inside the site is a stop', async ({ page }) => {
  await open(page)
  await expect(page.locator('iframe[title$="canvas"]')).toHaveAttribute('tabindex', '-1')
  const stops = []
  // AS MANY PRESSES AS THERE ARE STOPS UP TO THE CONTROLS SIDEBAR'S TOGGLE, COUNTED OFF THE PAGE (standing rule 4):
  // the header's own focusable controls, Layers' (every row's two among them), the canvas container with anything
  // drawn inside it, and the Controls sidebar's. It was `rows * 2 + 14` until Story 5.14 — a hand count of the header
  // that the next control in the bar (View as) made one short. Exact, so the walk can never wrap round to the canvas.
  const budget = (await stopsIn(page, 'header')) + (await stopsIn(page, '#editor-layers')) +
    1 + (await stopsIn(page, 'section[aria-label="Canvas"]')) + (await stopsIn(page, '#editor-controls'))
  for (let n = 0; n < budget; n++) {
    await page.keyboard.press('Tab')
    stops.push(await page.evaluate(() => {
      const d = document.activeElement
      if (!d) return 'nothing'
      if (d.tagName === 'IFRAME') return 'INSIDE THE CANVAS'
      const label = d.getAttribute('aria-label')
      return `${d.tagName}${d.id ? `#${d.id}` : ''}${label ? `[${label}]` : ''}`
    }))
  }
  expect(stops, 'the embedded document must be out of sequential navigation').not.toContain('INSIDE THE CANVAS')
  const canvas = stops.indexOf('SECTION[Canvas]')
  expect(canvas, 'the canvas container is a stop of its own').toBeGreaterThan(-1)
  expect(stops.filter((s) => s === 'SECTION[Canvas]')).toHaveLength(1)
  expect(stops.indexOf('BUTTON[Collapse layers]'), 'Layers comes first').toBeLessThan(canvas)
  expect(stops.indexOf('BUTTON[Collapse controls]'), 'the Controls sidebar comes after').toBeGreaterThan(canvas)
})

// ── the eight live keys ─────────────────────────────────────────────────────────────────────────────────────────

test('L folds and unfolds Layers, and focus follows the button that replaced the one pressed', async ({ page }) => {
  await open(page)
  await page.locator('#editor-canvas-anchor, section[aria-label="Canvas"]').first().focus()
  await page.keyboard.press('l')
  await expect(page.locator('#editor-layers')).toBeHidden()
  expect(await focused(page)).toBe('BUTTON[Show layers]')
  await page.keyboard.press('l')
  await expect(page.locator('#editor-layers')).toBeVisible()
  expect(await focused(page)).toBe('BUTTON[Collapse layers]')
})

test('5.22 · at full width the folded Layers rail is D8\'s rail: a row selects and reveals its section into the DOCKED Controls, no overlay, and + opens the picker', async ({ page }) => {
  await open(page)
  await page.locator('#editor-canvas-anchor, section[aria-label="Canvas"]').first().focus()
  await page.keyboard.press('l')
  await expect(page.locator('#editor-layers')).toBeHidden()
  const rows = page.locator('[data-rail-row]')
  expect(await rows.count(), 'a row per section').toBeGreaterThan(1)
  await rows.nth(1).focus()
  await page.keyboard.press('Enter')
  await expect(rows.nth(1)).toHaveAttribute('aria-current', 'true')
  await expect(page.locator('#editor-controls')).toBeVisible()
  await expect(page.locator('#editor-controls')).toHaveAttribute('aria-label', 'Section settings')
  await expect(page.locator('[data-scrim]'), 'docked, not an overlay').toHaveCount(0)
  expect(await page.locator('section[aria-label="Canvas"]').evaluate((s) => s.closest('[inert]') !== null), 'the page is live').toBe(false)
  await page.locator('[data-rail-add]').focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('dialog[open][aria-label="Add a section"]')).toBeVisible()
  await page.keyboard.press('Escape')
})

test('. flips the canvas between light and dark, and says which is showing', async ({ page }) => {
  await open(page)
  expect(await modeOf(page)).toBe('light')
  await page.locator('section[aria-label="Canvas"]').focus()
  await page.keyboard.press('.')
  expect(await modeOf(page)).toBe('dark')
  expect(await said(page)).toMatch(/dark/i)
  await page.keyboard.press('.')
  expect(await modeOf(page)).toBe('light')
})

test('1 2 3 change the device, and each announces the device now showing', async ({ page }) => {
  await open(page)
  const track = page.locator('#editor-device [role="radio"]')
  const labels = await track.evaluateAll((els) => els.map((e) => e.getAttribute('aria-label')))
  await page.locator('section[aria-label="Canvas"]').focus()
  // every device on the track, in the track's own order — never a list written here
  for (const [n, label] of labels.entries()) {
    await page.keyboard.press(String(n + 1))
    expect(await deviceOf(page), `${n + 1} is ${label}`).toBe(label)
  }
  // and back to the first, so a second press of an earlier key is not swallowed
  await page.keyboard.press('1')
  expect(await deviceOf(page)).toBe(labels[0])
  expect(await said(page)).toContain(labels[0])
})

test('⌘D duplicates the SELECTION, and a site-wide section has no Duplicate at all (FR-D5)', async ({ page }) => {
  await open(page)
  const before = (await rows(page)).all.length
  const { page: own, site } = await rows(page)

  // nothing selected: nothing happens and nothing is announced
  await page.locator('section[aria-label="Canvas"]').focus()
  await page.keyboard.press('ControlOrMeta+d')
  await panelsSettle(page)
  expect((await rows(page)).all).toHaveLength(before)
  expect(await said(page)).toBe('')

  await select(page, own[0])
  await page.keyboard.press('ControlOrMeta+d')
  // R-210: Layers follows the canvas a frame later — the check waits for it, and checks nothing different
  await expect.poll(async () => (await rows(page)).all).toHaveLength(before + 1)
  expect(await said(page)).toMatch(/duplicated/)

  // DW-205 (Story 5.24e): the SAME sentence again is heard again — a new node in the polite region. Setting a region's
  // words to what they already were changes nothing a screen reader can hear, which is how the second ⌘D was silent
  await page.evaluate(() => {
    window.__saidNodes = 0
    new MutationObserver((records) => {
      for (const r of records) window.__saidNodes += r.addedNodes.length
    }).observe(document.getElementById('editor-said'), { childList: true, subtree: true, characterData: true })
  })
  const first = await said(page)
  await page.locator('section[aria-label="Canvas"]').focus()
  await page.keyboard.press('ControlOrMeta+d')
  await expect.poll(async () => (await rows(page)).all).toHaveLength(before + 2)
  expect(await said(page), 'the control: the second ⌘D says exactly what the first did').toBe(first)
  // ONE new node — the sentence's own — and no more: a repeat is one announcement, never a burst
  await expect.poll(() => page.evaluate(() => window.__saidNodes), { message: 'and the region gained a node, so it is announced' }).toBe(1)
  await page.waitForTimeout(300)
  expect(await page.evaluate(() => window.__saidNodes), 'exactly one').toBe(1)

  // a site-wide section is ONE shared instance: its key does nothing, exactly as its row carries no Duplicate
  await select(page, site[0])
  const held = (await rows(page)).all.length
  await page.keyboard.press('ControlOrMeta+d')
  await panelsSettle(page)
  expect((await rows(page)).all).toHaveLength(held)
})

test('Del removes the selection, and a site-wide one asks first with focus on Cancel (R-115)', async ({ page }) => {
  await open(page)
  const { page: own, site } = await rows(page)

  await page.locator('section[aria-label="Canvas"]').focus()
  const before = (await rows(page)).all.length
  await page.keyboard.press('Delete')
  await panelsSettle(page)
  expect((await rows(page)).all, 'nothing selected, nothing removed').toHaveLength(before)

  await select(page, own[0])
  await page.keyboard.press('Delete')
  // R-210: Layers follows the canvas a frame later — each check waits for it, and checks nothing different
  await expect.poll(async () => (await rows(page)).all).toHaveLength(before - 1)
  expect(await said(page)).toMatch(/removed/)
  // ⌘Z puts it back exactly, which is Story 5.8's promise and this key's control
  await page.keyboard.press('ControlOrMeta+z')
  await expect.poll(async () => (await rows(page)).all).toHaveLength(before)
  // AC3: ⇧⌘Z is found passing on the same walk — it takes the section away again, and ⌘Z brings it back
  await page.keyboard.press('ControlOrMeta+Shift+z')
  await expect.poll(async () => (await rows(page)).all).toHaveLength(before - 1)
  await page.keyboard.press('ControlOrMeta+z')
  await expect.poll(async () => (await rows(page)).all).toHaveLength(before)

  await select(page, site[0])
  await page.keyboard.press('Delete')
  const confirm = page.locator('dialog[aria-labelledby="editor-sitewide-title"]')
  await expect(confirm).toBeVisible()
  await expect(page.locator('dialog[open] [data-cancel]')).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(confirm).toBeHidden()
  await panelsSettle(page)
  expect((await rows(page)).all, 'Cancel leaves the doc untouched').toHaveLength(before)

  // Story 7.3's review: the confirm's Delete section lands through the ONE removal landing, so it says "{layer} removed"
  // like the direct delete — before 7.3 it said nothing, and no step pressed it. The sheet is the Kit's (DW-343).
  // the live region still holds the direct delete's sentence (never emptied by hand: it is React's node, and the editor
  // crashed when a run did), so the sentence must CHANGE — the site section's own name — and end in "removed"
  const direct = await said(page)
  await page.keyboard.press('Delete')
  await expect(confirm).toBeVisible()
  expect(await confirm.evaluate((d) => [getComputedStyle(d).paddingTop, Math.round(d.getBoundingClientRect().width)])).toEqual(['26px', 460])
  await page.keyboard.press('Tab')
  await page.keyboard.press('Enter')
  await expect(confirm).toBeHidden()
  await expect.poll(async () => (await rows(page)).all).toHaveLength(before - 1)
  await expect.poll(async () => { const s = await said(page); return s !== direct && / removed$/.test(s) }, "the confirm's Delete says what the direct delete says").toBe(true)
  await page.keyboard.press('ControlOrMeta+z')
  await expect.poll(async () => (await rows(page)).all).toHaveLength(before)
})

// ── WCAG 2.1.4, and it is the single most important stop on this walk ───────────────────────────────────────────

test('UX-DR11: typing "dark" into a headline on the canvas changes nothing but the headline', async ({ page }) => {
  await open(page)
  const { page: own } = await rows(page)
  await select(page, own[0])
  const device = await deviceOf(page)

  await caretIntoCanvas(page)
  await page.keyboard.type('dark')
  expect(await modeOf(page), 'the canvas must not flip while the word "dark" is typed').toBe('light')
  expect(await deviceOf(page), 'and the device must not change').toBe(device)

  await page.keyboard.type('123.?l')
  expect(await modeOf(page)).toBe('light')
  expect(await deviceOf(page)).toBe(device)
  expect(await page.locator('#editor-layers').isVisible(), 'L must not fold Layers while typing').toBe(true)
})

test('UX-DR11: the same keys typed into a PANEL field are characters and nothing else', async ({ page }) => {
  await open(page)
  const { page: own } = await rows(page)
  await select(page, own[0])
  await openGroup(page)
  const field = page.locator('#editor-controls input[type="text"]:visible').first()
  await field.focus()
  await expect(field, 'a field nothing focused would prove nothing').toBeFocused()
  const was = await field.inputValue()
  await page.keyboard.type('.1l')
  expect(await modeOf(page)).toBe('light')
  await expect(field).toHaveValue(`${was}.1l`)
})

test('a key pressed with a menu open belongs to the menu', async ({ page }) => {
  await open(page)
  const { all } = await rows(page)
  const more = page.locator(`[data-layer-row="${all[0]}"] button[aria-label^="More for"]`)
  await more.focus()
  await page.keyboard.press('Enter')
  await expect(page.locator(':popover-open')).toBeVisible()
  await page.keyboard.press('.')
  expect(await modeOf(page), 'the menu owns the key while it is up').toBe('light')
  await page.keyboard.press('Escape')
  await expect(page.locator(':popover-open')).toHaveCount(0)
})

// ── the Esc ladder, three rungs ─────────────────────────────────────────────────────────────────────────────────

test('§7.3(1): Esc steps outward one rung per press, and each says where it landed', async ({ page }) => {
  await open(page)
  const { page: own } = await rows(page)
  await select(page, own[0])

  // RUNG 1 — the caret in a text prop: editing ends and the section STAYS selected (Story 5.3, already built). Driven
  // through the panel's rich Text Area, which is the keyboard's way into a text prop and runs the same controller.
  await openGroup(page)
  const rich = page.locator('#editor-controls [contenteditable="true"]').first()
  await rich.focus()
  await page.keyboard.type('x')
  await page.keyboard.press('Escape')
  await chosen(page, own[0])

  // and the same key with the caret in the CANVAS document leaves the selection alone too
  await caretIntoCanvas(page)
  await page.keyboard.press('Escape')
  await chosen(page, own[0])

  // RUNG 2 — a selection, not editing: deselected, and focus RESTS on the canvas container
  await page.locator('section[aria-label="Canvas"]').focus()
  await page.keyboard.press('Escape')
  await expect(page.locator(`[data-layer-row="${own[0]}"]`)).not.toHaveClass(/bg-coral-tint/)
  await expect(page.locator('#editor-controls')).toHaveAttribute('aria-label', 'Page settings')
  expect(await focused(page)).toBe('SECTION[Canvas]')
  expect(await said(page)).toMatch(/Nothing selected/i)

  // RUNG 3 — the container, nothing selected: focus leaves the canvas for the chrome
  await page.keyboard.press('Escape')
  expect(await focused(page)).toBe('BUTTON[Collapse controls]')
  expect(await said(page)).toMatch(/Focus left/i)

  // and from the chrome there is nothing left to step out of
  await page.keyboard.press('Escape')
  expect(await focused(page)).toBe('BUTTON[Collapse controls]')
})

// ── Story 6.2 — S4a's Style Pack card and S7a's roster, looking only ──────────────────────────────────────────────────

test('6.2 · Tab reaches Change on the rest panel, Enter opens the presets with the current one named, and Back and Esc return to Change', async ({ page }) => {
  await open(page)
  // the presets as the library holds them — read off its data, never a list or a count written here (standing rule 4)
  const presets = JSON.parse(readFileSync(fileURLToPath(new URL('../../packages/library/packs/packs.json', import.meta.url)), 'utf8')).presets
  const panel = page.locator('#editor-controls')
  await expect(panel).toHaveAttribute('aria-label', 'Page settings')
  await expect(panel.locator('[data-style-pack-card]')).toContainText(presets[0].name)
  await expect(panel.getByText('Nothing selected')).toBeVisible()

  // the panel's first stop is its fold; the next is Change
  await page.locator('#editor-controls [aria-label="Collapse controls"]').focus()
  await page.keyboard.press('Tab')
  const change = page.locator('#style-pack-change')
  await expect(change).toBeFocused()
  await page.keyboard.press('Enter')

  // S7a: the back button takes the focus, the head reads Style Pack, and every preset is a cell in §D.d's order
  await expect(page.locator('#style-pack-back')).toBeFocused()
  await expect(page.locator('#editor-panel-name')).toHaveText('Style Pack')
  const cells = panel.locator('[data-style-pack-roster] [data-style-pack]')
  await expect(cells).toHaveCount(presets.length)
  expect(await cells.evaluateAll((els) => els.map((e) => e.dataset.stylePack))).toEqual(presets.map((p) => p.id))
  // the current one — the harness's project is a fresh one, Paper — is named "Current", and no other is
  const named = cells.filter({ hasText: 'Current' })
  await expect(named).toHaveCount(1)
  await expect(named).toHaveAttribute('data-style-pack', 'paper')
  // Story 6.3: the cells switch, and the list is ONE tab stop — the pack in force (the design ring's pattern). Story 6.4:
  // the LISTBOX is — its Edit pack doors, "+ New pack" and the rows are stops of their own, after it
  expect(await stopsIn(page, '[data-style-pack-roster] [role="listbox"]')).toBe(1)

  // the back button returns, focus on Change
  await page.locator('#style-pack-back').focus()
  await page.keyboard.press('Enter')
  await expect(change).toBeFocused()
  await expect(panel.locator('[data-style-pack-roster]')).toHaveCount(0)
  await expect(page.locator('#editor-panel-name')).toHaveText('Page')

  // and so does Esc, from anywhere in the list — and the ladder takes nothing from that press
  await page.keyboard.press('Enter')
  await expect(page.locator('#style-pack-back')).toBeFocused()
  await expect(panel).toHaveAttribute('aria-label', 'Style Pack')
  await page.keyboard.press('Escape')
  await expect(change).toBeFocused()
  await expect(panel.locator('[data-style-pack-card]')).toBeVisible()
  // from OUTSIDE the panel too (review): focus soon leaves the list — the Layers list here
  await page.keyboard.press('Enter')
  await expect(page.locator('#style-pack-back')).toBeFocused()
  await page.locator('[data-layer-row]').first().focus()
  await page.keyboard.press('Escape')
  await expect(change).toBeFocused()
  await expect(panel.locator('[data-style-pack-roster]')).toHaveCount(0)

  // reading along (R-192): the list is a view, so Change still opens it while another window holds the lock
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-lock': 'reader' })
  await open(page)
  await expect(page.locator('#editor-add-section'), 'the control: this window really is reading along').toBeDisabled()
  await expect(change).toBeEnabled()
  await change.focus()
  await page.keyboard.press('Enter')
  await expect(cells).toHaveCount(presets.length)
  // Story 6.3 (R-192): and every cell is greyed and unclickable — the list is a view, choosing is an edit
  // (a fieldset's `disabled` reaches each cell — `:disabled`, and out of the Tab order — never its own `disabled` property)
  for (const cell of await cells.all()) await expect(cell).toBeDisabled()
})

// ── Story 6.3 — the pack-switcher moment (S7b, FR-E2, FR-D9, UX-DR12, UX-DR15) ───────────────────────────────────────────

const PACK = await import(new URL('../../apps/web/lib/pack-switch.ts', import.meta.url).href)
const REMIX = await import(new URL('../../apps/web/lib/remix.ts', import.meta.url).href)
/** the presets as the library holds them, in §D.d's order — read off its data, never a list or a count written here */
const PRESETS = () => JSON.parse(readFileSync(fileURLToPath(new URL('../../packages/library/packs/packs.json', import.meta.url)), 'utf8')).presets
const presetOf = (id) => PRESETS().find((p) => p.id === id)

/** the pack the canvas WEARS, as the frame says once a switch has landed, and the token its `<html>` resolves */
const wears = (page) => page.locator('iframe[title$="canvas"]').getAttribute('data-pack')
const bgPage = (page) =>
  page.frameLocator('iframe[title$="canvas"]').locator('html').evaluate((html) => getComputedStyle(html).getPropertyValue('--bg-page').trim().toUpperCase())

/** EVERY VIEW TRANSITION THE CANVAS DOCUMENT RUNS, recorded as it becomes ready: each animation the browser runs on its
 *  pseudo-elements, by pseudo-element and duration. A wrapper installed on the canvas document itself, where the editor
 *  calls it, so the transition is the browser's own — or `skipped` where a later press superseded it. */
const recordTransitions = (page) =>
  page.frameLocator('iframe[title$="canvas"]').locator('html').evaluate((html) => {
    const doc = html.ownerDocument
    const win = doc.defaultView
    const real = doc.startViewTransition.bind(doc)
    win.__transitions = []
    doc.startViewTransition = (update) => {
      const t = real(update)
      const seen = { animations: null, finished: false }
      win.__transitions.push(seen)
      t.ready.then(
        () => {
          seen.animations = doc.getAnimations().filter((a) => /view-transition/.test(a.effect?.pseudoElement ?? '')).map((a) => ({ pseudo: a.effect.pseudoElement, duration: a.effect.getTiming().duration }))
        },
        () => {
          seen.animations = 'skipped'
        },
      )
      t.finished.then(() => {
        seen.finished = true
      })
      return t
    }
  })
const transitions = (page) => page.frameLocator('iframe[title$="canvas"]').locator('html').evaluate((html) => html.ownerDocument.defaultView.__transitions)

/** The list opened from Change, and focus walked by Tab onto its ONE stop — the pack in force */
async function intoList(page) {
  await page.locator('#style-pack-change').focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('#style-pack-back')).toBeFocused()
  for (let n = 0; n < 3; n++) {
    if (await page.evaluate(() => document.activeElement?.getAttribute('aria-selected') === 'true')) return
    await page.keyboard.press('Tab')
  }
  expect(await page.evaluate(() => document.activeElement?.closest('[data-style-pack-roster]') !== null), 'Tab never reached the list').toBe(true)
}
const option = (page, id) => page.locator(`#editor-controls [data-style-pack="${id}"]`)
const undoArrow = (page) => page.locator('#editor-undo')

test('6.3 · the list from the keyboard: the arrows move focus and switch nothing, Enter crossfades the canvas in 300 ms behind S7b\'s pill and says the pack; ⌘Z and ⇧⌘Z', async ({ page }) => {
  await open(page)
  const [paper, target] = [PRESETS()[0], PRESETS()[3]]
  expect(await wears(page), 'the harness opens on Paper').toBe(paper.id)
  expect(await bgPage(page)).toBe(paper.light.background.toUpperCase())
  await intoList(page)
  await expect(option(page, paper.id)).toBeFocused()
  // ↓ is one row down the three columns: focus moves, nothing is chosen, nothing is journaled (an arrow is never an edit)
  await page.keyboard.press('ArrowDown')
  await expect(option(page, target.id)).toBeFocused()
  await expect(option(page, paper.id)).toHaveAttribute('aria-selected', 'true')
  await expect(undoArrow(page), 'the control: no edit was made by an arrow').toHaveAttribute('aria-disabled', 'true')
  expect(await wears(page)).toBe(paper.id)

  await recordTransitions(page)
  await page.keyboard.press('Enter')
  // S7b: from the press the pill names the pack being tried on, and the panel already shows it Current, ringed
  await expect(page.locator('[data-pack-pill]')).toHaveText(PACK.PACK_WORDS.trying(target.name))
  await expect(page.locator('[data-pack-pill]')).toHaveAttribute('aria-hidden', 'true')
  await expect(page.locator('[data-style-pack-current]')).toContainText(target.name)
  await expect(option(page, target.id)).toHaveAttribute('aria-selected', 'true')
  await expect(option(page, target.id).filter({ hasText: 'Current' })).toHaveCount(1)
  // …and once landed the canvas wears it, the pill has gone and `#editor-said` says which pack is on (UX-DR12)
  await expect(page.locator('iframe[title$="canvas"]')).toHaveAttribute('data-pack', target.id)
  await expect(page.locator('#editor-said')).toHaveText(PACK.PACK_WORDS.said(target.name))
  await expect(page.locator('[data-pack-pill]')).toHaveCount(0)
  expect(await bgPage(page), "the canvas's own token is the pack's").toBe(target.light.background.toUpperCase())
  // ONE view transition of the canvas document itself, every animation on its three pseudo-elements 300 ms (FR-E2)
  const [run, ...more] = await transitions(page)
  expect(more, 'one press, one transition').toEqual([])
  expect(run.finished).toBe(true)
  expect(new Set(run.animations.map((a) => a.pseudo)), 'the old picture fades under the new across the whole canvas').toEqual(
    new Set(['::view-transition-group(root)', '::view-transition-old(root)', '::view-transition-new(root)']),
  )
  for (const a of run.animations) expect(a.duration, a.pseudo).toBe(300)
  // the switch keys its rules on the canvas's <html> for the switch alone: at rest the document carries nothing
  expect(await page.frameLocator('iframe[title$="canvas"]').locator('html').getAttribute('data-inflozo-switching')).toBe(null)
  // the list's one stop followed the pack in force
  expect(await stopsIn(page, '[data-style-pack-roster] [role="listbox"]')).toBe(1)
  await expect(option(page, target.id)).toHaveAttribute('tabindex', '0')

  // the pack in force pressed again: nothing — no entry, no pill, no word
  const before = await transitions(page)
  await page.keyboard.press('Enter')
  await panelsSettle(page)
  expect(await transitions(page)).toEqual(before)
  // ONE edit: one ⌘Z takes it back to Paper, crossfaded and said; ⇧⌘Z brings it forward the same way
  await page.keyboard.press('ControlOrMeta+z')
  await expect(page.locator('iframe[title$="canvas"]')).toHaveAttribute('data-pack', paper.id)
  await expect(page.locator('#editor-said')).toHaveText(PACK.PACK_WORDS.said(paper.name))
  await expect(page.locator('[data-style-pack-current]')).toContainText(paper.name)
  await expect(undoArrow(page), 'one switch was one edit').toHaveAttribute('aria-disabled', 'true')
  expect(await bgPage(page)).toBe(paper.light.background.toUpperCase())
  await page.keyboard.press('ControlOrMeta+Shift+z')
  await expect(page.locator('iframe[title$="canvas"]')).toHaveAttribute('data-pack', target.id)
  await expect(page.locator('#editor-said')).toHaveText(PACK.PACK_WORDS.said(target.name))
  expect((await transitions(page)).length, 'the undo and the redo crossfade too').toBe(3)
})

test('6.3 · two quick presses: the canvas lands on the second, never on the first after it, and says only the second', async ({ page }) => {
  await open(page)
  const [, first, , second] = PRESETS()
  await intoList(page)
  await recordTransitions(page)
  // → and Enter, then → → and Enter, before the first has landed
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('Enter')
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('ArrowRight')
  await expect(option(page, second.id)).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.locator('#editor-said')).toHaveText(PACK.PACK_WORDS.said(second.name))
  await expect(page.locator('iframe[title$="canvas"]')).toHaveAttribute('data-pack', second.id)
  await expect(page.locator('[data-pack-pill]')).toHaveCount(0)
  await panelsSettle(page)
  expect(await wears(page)).toBe(second.id)
  expect(await bgPage(page)).toBe(second.light.background.toUpperCase())
  expect(await page.locator('#editor-said').innerText(), 'one announcement, the second\'s').toBe(PACK.PACK_WORDS.said(second.name))
  // two edits: two ⌘Z, the first back to the first pack
  await page.keyboard.press('ControlOrMeta+z')
  await expect(page.locator('iframe[title$="canvas"]')).toHaveAttribute('data-pack', first.id)
})

test('6.3 · prefers-reduced-motion: the same switch, instant — no animation runs — and the same announcement (UX-DR15)', async ({ page }) => {
  await open(page)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  expect(await page.frameLocator('iframe[title$="canvas"]').locator('html').evaluate((h) => h.ownerDocument.defaultView.matchMedia('(prefers-reduced-motion: reduce)').matches), 'the control: the canvas document is asked for less motion').toBe(true)
  const target = PRESETS()[1]
  await intoList(page)
  await recordTransitions(page)
  await page.keyboard.press('ArrowRight')
  await expect(option(page, target.id)).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.locator('#editor-said')).toHaveText(PACK.PACK_WORDS.said(target.name))
  expect(await bgPage(page)).toBe(target.light.background.toUpperCase())
  const [run] = await transitions(page)
  expect(run.animations, 'the canvas sheet\'s degrade: the three pseudo-elements run no animation').toEqual([])
})

test('6.3 · a switch is kept on this device with the docs: a reload opens in it, silently, and ⌘Z still undoes it (§AD1.1)', async ({ page }) => {
  const PROJECT = '00000000-0000-4000-8000-000000000009'
  await open(page)
  const [paper, , , target] = PRESETS()
  await intoList(page)
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Enter')
  await expect(page.locator('#editor-said')).toHaveText(PACK.PACK_WORDS.said(target.name))
  // the device's record holds the pack beside the docs (the harness has no database, so it is owed and never sent)
  const heldPack = () => page.evaluate((id) => new Promise((resolve) => {
    const req = indexedDB.open('inflozo-doc-harness')
    req.onerror = () => resolve(null)
    req.onsuccess = () => {
      const get = req.result.transaction('meta', 'readonly').objectStore('meta').get(id)
      get.onsuccess = () => { req.result.close(); resolve(get.result?.preset ?? null) }
      get.onerror = () => { req.result.close(); resolve(null) }
    }
  }), PROJECT)
  await expect.poll(heldPack, 'the switch is written to the device').toBe(target.id)
  await page.reload()
  await expect(page.frameLocator('iframe[title$="canvas"]').locator('#canvas > *').first()).toBeVisible()
  // asked for in the server's pack (Paper's address), and corrected to the device's at once — a correction says nothing
  expect(await page.locator('iframe[title$="canvas"]').getAttribute('src')).not.toContain('pack=')
  await expect(page.locator('iframe[title$="canvas"]')).toHaveAttribute('data-pack', target.id)
  expect(await bgPage(page)).toBe(target.light.background.toUpperCase())
  await expect(page.locator('[data-style-pack-card]')).toContainText(target.name)
  expect(await page.locator('#editor-said').innerText(), 'a hydrate\'s correction is silent').not.toContain(PACK.PACK_WORDS.name)
  await expect(page.locator('[data-pack-pill]')).toHaveCount(0)
  // the journal came back with it: one ⌘Z is the switch
  await page.locator('section[aria-label="Canvas"]').focus()
  await page.keyboard.press('ControlOrMeta+z')
  await expect(page.locator('iframe[title$="canvas"]')).toHaveAttribute('data-pack', paper.id)
  await expect(page.locator('#editor-said')).toHaveText(PACK.PACK_WORDS.said(paper.name))
})

test('6.3 · a browser without View Transitions gets the same switch, instant, and the same announcement — never a removed affordance', async ({ page }) => {
  await open(page)
  const target = PRESETS()[1]
  // the API taken away on the canvas document, where the editor asks for it
  await page.frameLocator('iframe[title$="canvas"]').locator('html').evaluate((html) => {
    html.ownerDocument.startViewTransition = undefined
  })
  await intoList(page)
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('Enter')
  await expect(page.locator('iframe[title$="canvas"]')).toHaveAttribute('data-pack', target.id)
  await expect(page.locator('#editor-said')).toHaveText(PACK.PACK_WORDS.said(target.name))
  expect(await bgPage(page)).toBe(target.light.background.toUpperCase())
  await expect(page.locator('[data-pack-pill]')).toHaveCount(0)
})

test('6.3 · a project stored in Mono opens in Mono (DW-325): the card, the list, the canvas, the swatches and a Section Picker card', async ({ page }) => {
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-pack': 'mono' })
  await open(page)
  const mono = presetOf('mono')
  await expect(page.locator('[data-style-pack-card]')).toContainText(mono.name)
  // the canvas document was ASKED FOR in Mono (Paper's address never carries a pack), and wears it
  expect(await page.locator('iframe[title$="canvas"]').getAttribute('src')).toContain('pack=mono')
  await expect(page.locator('iframe[title$="canvas"]')).toHaveAttribute('data-pack', 'mono')
  expect(await bgPage(page)).toBe(mono.light.background.toUpperCase())
  await intoList(page)
  await expect(option(page, 'mono')).toHaveAttribute('aria-selected', 'true')
  await expect(option(page, 'mono')).toBeFocused()
  await page.keyboard.press('Escape')
  // the Background role's dots are Mono's: each the canvas's own token for its role
  await select(page, (await rows(page)).page[0])
  await openEveryGroup(page)
  const dots = await page.evaluate((tokens) => {
    const doc = document.querySelector('iframe[title$="canvas"]').contentDocument
    const probe = document.createElement('span')
    document.body.append(probe)
    const norm = (c) => {
      probe.style.color = ''
      probe.style.color = c.trim()
      return getComputedStyle(probe).color
    }
    const group = [...document.querySelectorAll('#editor-controls [role="radiogroup"]')]
      .find((g) => /Background/.test(document.getElementById(g.getAttribute('aria-labelledby'))?.textContent ?? ''))
    const out = [...(group?.querySelectorAll('[role="radio"][data-role]') ?? [])]
      .filter((b) => tokens[b.dataset.role] !== undefined)
      .map((b) => ({ role: b.dataset.role, dot: norm(getComputedStyle(b.querySelector('span')).backgroundColor), canvas: norm(getComputedStyle(doc.documentElement).getPropertyValue(tokens[b.dataset.role])) }))
    probe.remove()
    return out
  }, REVIEW.ROLE_TOKENS)
  expect(dots.length, 'the control: the role offers coloured dots').toBeGreaterThan(1)
  for (const d of dots) expect(d.dot, d.role).toBe(d.canvas)
  // review, 2026-10-04 — the design ring's tiles wear Mono too (they had no check: `pack` taken off the picker stayed green)
  await selectRinged(page)
  await expect(page.locator('#editor-design iframe').first()).toHaveAttribute('src', /pack=mono/)
  // a Section Picker card wears Mono too: its frame is asked for in Mono and resolves Mono's token
  await page.locator('section[aria-label="Canvas"]').focus()
  await page.keyboard.press('ControlOrMeta+k')
  const card = page.locator('dialog[open] iframe').first()
  await expect(card).toHaveAttribute('src', /pack=mono/)
  // null-safe (review, 2026-10-04): a card's frame has no document for a moment, and a throw inside `poll` is not retried
  await expect.poll(() => card.evaluate((f) => { const root = f.contentDocument?.documentElement; return root ? getComputedStyle(root).getPropertyValue('--bg-page').trim().toUpperCase() : '' })).toBe(mono.light.background.toUpperCase())
})

test('6.3 · Remix\'s Re-roll what (B8): Style Pack re-rolls the pack in one ⌘Z, Both re-rolls the designs and the pack in one ⌘Z', async ({ page }) => {
  await open(page)
  await selectRinged(page)
  const design = await designName(page).innerText()
  await page.locator('section[aria-label="Canvas"]').focus()
  await page.keyboard.press('Shift+R')
  await expect(remixDialog(page)).toBeVisible()
  // B8's group: Style Pack · Designs · Both, opening on Designs where a ring moves, with no "Re-roll where" (R-161)
  const choices = remixDialog(page).locator('[data-remix-what] input[type="radio"]')
  expect(await choices.evaluateAll((els) => els.map((e) => e.value))).toEqual(REMIX.REMIX_CHOICES.map((c) => c.value))
  await expect(remixDialog(page).locator('[data-remix-what] legend')).toHaveText(REMIX.REROLL_WHAT)
  await expect(remixDialog(page).locator('[data-remix-choice]')).toHaveText(REMIX.REMIX_CHOICES.map((c) => c.label))
  await expect(remixDialog(page).locator('input[value="designs"]')).toBeChecked()
  await expect(remixDialog(page)).not.toContainText(/Every page|header and footer|Re-roll where/i)
  // the group is one stop before the buttons: Shift+Tab from Cancel reaches the checked card, ← chooses Style Pack
  await page.keyboard.press('Shift+Tab')
  await expect(remixDialog(page).locator('input[value="designs"]')).toBeFocused()
  await page.keyboard.press('ArrowLeft')
  await expect(remixDialog(page).locator('input[value="pack"]')).toBeChecked()
  await expect(page.locator('#editor-remix-body'), 'the sentence follows the choice').toHaveText(REMIX.remixPackAsk)
  await page.keyboard.press('Tab')
  await page.keyboard.press('Tab')
  await expect(page.locator('[data-remix-go]')).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.locator('#editor-said')).toHaveText(/^Remixed the Style Pack — .+\.$/)
  const pack = await wears(page)
  expect(pack, 'a different pack').not.toBe(PRESETS()[0].id)
  expect(await page.locator('#editor-said').innerText()).toBe(REMIX.remixPackSaid(presetOf(pack).name))
  await expect(designName(page), 'every section keeps its design').toHaveText(design)
  await page.locator('section[aria-label="Canvas"]').focus()
  await page.keyboard.press('ControlOrMeta+z')
  await expect(page.locator('iframe[title$="canvas"]')).toHaveAttribute('data-pack', PRESETS()[0].id)
  await expect(undoArrow(page), 'one re-roll, one ⌘Z').toHaveAttribute('aria-disabled', 'true')

  // BOTH — the designs and the pack in ONE transaction: one press, one ⌘Z puts both back
  await page.keyboard.press('Shift+R')
  await expect(remixDialog(page).locator('input[value="designs"]')).toBeChecked()
  await page.keyboard.press('Shift+Tab')
  await page.keyboard.press('ArrowRight')
  await expect(remixDialog(page).locator('input[value="both"]')).toBeChecked()
  await expect(page.locator('#editor-remix-body')).toHaveText(/^Re-rolls the Style Pack, and [1-9]\d* sections? on Home to a different design in its own category\. Your text, images and settings stay\.$/)
  await page.keyboard.press('Tab')
  await page.keyboard.press('Tab')
  await page.keyboard.press('Enter')
  await expect(page.locator('#editor-said')).toHaveText(/^Remixed the Style Pack — .+ — and [1-9]\d* sections? on Home\.$/)
  await expect(designName(page)).not.toHaveText(design)
  expect(await wears(page)).not.toBe(PRESETS()[0].id)
  await page.locator('section[aria-label="Canvas"]').focus()
  await page.keyboard.press('ControlOrMeta+z')
  await expect(page.locator('iframe[title$="canvas"]')).toHaveAttribute('data-pack', PRESETS()[0].id)
  await expect(designName(page), 'one ⌘Z restores both').toHaveText(design)
  await expect(undoArrow(page), 'Both was one edit').toHaveAttribute('aria-disabled', 'true')
  await page.keyboard.press('ControlOrMeta+Shift+z')
  await expect(designName(page), 'and one ⇧⌘Z takes both forward').not.toHaveText(design)
  // polled (review, 2026-10-04): the docs repaint in the redo's own task, the pack is worn inside the view transition's
  // update a frame later — read at once it was still Paper on CI (run 37178794057)
  await expect.poll(() => wears(page)).not.toBe(PRESETS()[0].id)
})

test('6.3 · Remix where no ring moves (the Post canvas): Re-roll what opens on Style Pack, Designs and Both greyed with the reason, Remix live, one ⌘Z', async ({ page }) => {
  await page.goto(`${HARNESS}/post`)
  await expect(page.locator('iframe[title$="canvas"]')).toHaveAttribute('data-painted', 'post')
  const paper = PRESETS()[0]
  expect(await wears(page)).toBe(paper.id)
  await page.locator('section[aria-label="Canvas"]').focus()
  await page.keyboard.press('Shift+R')
  await expect(remixDialog(page)).toBeVisible()
  await expect(remixDialog(page).locator('input[value="pack"]'), 'nothing here has a second design, so the pack is chosen').toBeChecked()
  for (const value of ['designs', 'both']) {
    await expect(remixDialog(page).locator(`input[value="${value}"]`)).toBeDisabled()
    await expect(remixDialog(page).locator(`[data-remix-choice="${value}"]`)).toHaveAttribute('aria-disabled', 'true')
  }
  // greyed WITH the reason (UX-DR3), and the group is described by it
  await expect(remixDialog(page).locator('#editor-remix-what-reason')).toHaveText(REMIX.NO_RING_MOVES)
  await expect(remixDialog(page).locator('[data-remix-what]')).toHaveAttribute('aria-describedby', 'editor-remix-what-reason')
  await expect(page.locator('#editor-remix-body')).toHaveText(REMIX.remixPackAsk)
  // Remix is live: the confirm opens on Cancel, and Tab reaches it
  await expect(page.locator('dialog[open] [data-cancel]')).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(page.locator('[data-remix-go]')).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.locator('#editor-said')).toHaveText(/^Remixed the Style Pack — .+\.$/)
  const pack = await wears(page)
  expect(pack, 'a different pack').not.toBe(paper.id)
  expect(await page.locator('#editor-said').innerText()).toBe(REMIX.remixPackSaid(presetOf(pack).name))
  await page.locator('section[aria-label="Canvas"]').focus()
  await page.keyboard.press('ControlOrMeta+z')
  await expect(page.locator('iframe[title$="canvas"]')).toHaveAttribute('data-pack', paper.id)
  await expect(undoArrow(page), 'one re-roll, one ⌘Z').toHaveAttribute('aria-disabled', 'true')
})

/** A FACE THAT TAKES `ms` TO ARRIVE: every `?font=` request held that long (routing also turns the HTTP cache off, so no
 *  face can skip it), and the canvas document's view transitions timed — when each was asked for, when its picture was
 *  ready to animate, whether the new pack's families were in at that moment (`document.fonts.check` over the families the
 *  `1b-faces` rules declare, latin text) and whether S7b's pill was still up. */
async function holdFaces(page, ms) {
  await page.route((url) => url.searchParams.has('font'), async (route) => {
    await new Promise((done) => setTimeout(done, ms))
    await route.continue()
  })
}
const facesIn = (doc) =>
  [...new Set([...(doc.querySelector('style[data-order="1b-faces"]')?.textContent ?? '').matchAll(/font-family:\s*'([^']+)'/g)].map((m) => m[1]))]
    .every((family) => doc.fonts.check(`16px '${family}'`, 'Ag'))
const timeTransitions = (page) =>
  page.frameLocator('iframe[title$="canvas"]').locator('html').evaluate((html, facesInSource) => {
    const doc = html.ownerDocument
    const win = doc.defaultView
    const facesIn = new Function(`return (${facesInSource})`)()
    const real = doc.startViewTransition.bind(doc)
    win.__timed = []
    doc.startViewTransition = (update) => {
      const seen = { asked: win.performance.now(), ready: null, faces: null, pill: null }
      win.__timed.push(seen)
      const t = real(update)
      t.ready.then(
        () => {
          seen.ready = win.performance.now()
          seen.faces = facesIn(doc)
          seen.pill = win.parent.document.querySelector('[data-pack-pill]') !== null
        },
        () => {
          seen.ready = 'skipped'
        },
      )
      return t
    }
  }, facesIn.toString())
const timed = (page) => page.frameLocator('iframe[title$="canvas"]').locator('html').evaluate((html) => html.ownerDocument.defaultView.__timed)

test('6.3 · a pack this browser has never drawn: the canvas holds its picture while the faces load, the pill up, then crossfades in them', async ({ page }) => {
  await open(page)
  const target = PRESETS()[1]
  const HOLD = 500
  expect(HOLD, 'the control: this hold is inside the wait').toBeLessThan(PACK.FACES_WAIT_MS)
  await holdFaces(page, HOLD)
  await intoList(page)
  await timeTransitions(page)
  await page.keyboard.press('ArrowRight')
  await expect(option(page, target.id)).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.locator('[data-pack-pill]')).toHaveText(PACK.PACK_WORDS.trying(target.name))
  await expect(page.locator('#editor-said')).toHaveText(PACK.PACK_WORDS.said(target.name))
  const [run, ...more] = await timed(page)
  expect(more, 'one press, one transition').toEqual([])
  expect(run.ready - run.asked, 'the old picture was held while the faces loaded').toBeGreaterThanOrEqual(HOLD - 50)
  expect(run.faces, 'the crossfade began in the new pack\'s faces').toBe(true)
  expect(run.pill, 'S7b\'s pill stood the whole wait').toBe(true)
  expect(await bgPage(page)).toBe(target.light.background.toUpperCase())
})

test('6.3 · faces slower than FACES_WAIT_MS: the crossfade goes on without them and a late face swaps in on arrival', async ({ page }) => {
  await open(page)
  const target = PRESETS()[1]
  const HOLD = PACK.FACES_WAIT_MS * 3
  await holdFaces(page, HOLD)
  await intoList(page)
  await timeTransitions(page)
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('Enter')
  await expect(page.locator('#editor-said')).toHaveText(PACK.PACK_WORDS.said(target.name))
  const [run] = await timed(page)
  expect(run.ready - run.asked, 'it waited FACES_WAIT_MS').toBeGreaterThanOrEqual(PACK.FACES_WAIT_MS - 50)
  expect(run.ready - run.asked, 'and went on long before the faces came').toBeLessThan(HOLD - PACK.FACES_WAIT_MS / 2)
  expect(run.faces, 'the control: the faces were NOT in when it went on').toBe(false)
  await expect(page.locator('[data-pack-pill]')).toHaveCount(0)
  expect(await bgPage(page)).toBe(target.light.background.toUpperCase())
  // `font-display: swap`: the late face arrives and is drawn, with no second switch
  await expect
    .poll(() => page.frameLocator('iframe[title$="canvas"]').locator('html').evaluate((html, src) => new Function(`return (${src})`)()(html.ownerDocument), facesIn.toString()), { timeout: HOLD * 2 })
    .toBe(true)
  expect((await timed(page)).length, 'one transition, no second').toBe(1)
})

// ── Story 6.4 — editing a pack (FR-E3; S7a's pencils and rows, S7c, S7d; R-236, R-237) ────────────────────────────────────

const EDIT = await import(new URL('../../apps/web/lib/pack-edit.ts', import.meta.url).href)
const TOKENS = await import(new URL('../../packages/section-runtime/src/tokens.ts', import.meta.url).href)
/** the one word list (R-170): every sentence and name below is the app's own */
const W = EDIT.PACK_EDIT_WORDS
/** the font pool as built — its pairings and their families, read off its data, never written here */
const POOL = () => JSON.parse(readFileSync(fileURLToPath(new URL('../../packages/library/fonts/pool.json', import.meta.url)), 'utf8'))
/** a preset's authored record, as `packs.json` holds it without its id — what Edit pack opens on */
const recordOf = (id) => {
  const { id: _id, ...record } = presetOf(id)
  return record
}
/** the canvas document's own value for one token */
const tokenOf = (page, name) =>
  page.frameLocator('iframe[title$="canvas"]').locator('html').evaluate((html, n) => getComputedStyle(html).getPropertyValue(n).trim(), name)
const packEditor = (page) => page.locator('dialog[data-pack-editor][open]')
const swatchOf = (page, mode, role) => page.locator(`[data-swatch="${mode}-${role}"]`)
const pickerOf = (page) => page.locator('#pack-picker')
const door = (page, id) => page.locator(`[data-edit-pack="${id}"]`)
/** Tab, one stop at a time, until `locator` holds focus — within as many stops as the page has (counted off it) */
async function tabOnto(page, locator, back = false) {
  const budget = (await stopsIn(page, 'body')) + 2
  for (let n = 0; n < budget && !(await locator.evaluate((el) => el === document.activeElement)); n++) await page.keyboard.press(back ? 'Shift+Tab' : 'Tab')
  await expect(locator).toBeFocused()
}
/** Edit pack, opened from a pack's own door — reached by Tab from the list, never by a pointer */
async function intoEdit(page, id) {
  await intoList(page)
  await tabOnto(page, door(page, id))
  await page.keyboard.press('Enter')
  await expect(packEditor(page)).toBeVisible()
}
/** a colour typed into the picker of one swatch, applied with Enter, the picker closed with Esc. The Tab path into the
 *  swatches and the picker is the first 6.4 stop's; this enters it with `focus()`. */
async function typeHex(page, mode, role, hex) {
  await swatchOf(page, mode, role).focus()
  await page.keyboard.press('Enter')
  await expect(pickerOf(page)).toBeVisible()
  await expect(page.locator('#pack-picker-hex')).toBeFocused()
  await page.keyboard.press('ControlOrMeta+a')
  await page.keyboard.type(hex)
  await page.keyboard.press('Enter')
  await page.keyboard.press('Escape')
  await expect(pickerOf(page)).toBeHidden()
  await expect(swatchOf(page, mode, role)).toBeFocused()
}
const savePack = async (page) => {
  await page.locator('[data-save-pack]').focus()
  await page.keyboard.press('Enter')
}
/** the device's own record of the harness project, read once the editor has opened its database (IndexedDB is per origin,
 *  and the harness names its own): the own-pack map stored beside the docs, and how many transactions the journal holds */
const held = (page) =>
  page.evaluate((id) => new Promise((resolve, reject) => {
    const req = indexedDB.open('inflozo-doc-harness')
    req.onerror = () => reject(req.error)
    req.onsuccess = () => {
      const db = req.result
      const tx = db.transaction(['meta', 'journal'], 'readonly')
      const meta = tx.objectStore('meta').get(id)
      const entries = tx.objectStore('journal').index('byProject').count(id)
      tx.oncomplete = () => { db.close(); resolve({ packs: meta.result?.packs ?? {}, cards: meta.result?.cards ?? null, entries: entries.result }) }
      tx.onerror = () => { db.close(); reject(tx.error) }
    }
  }), '00000000-0000-4000-8000-000000000009')
/** a cell's or the Current card's accent dot, as drawn */
const accentDot = (root) => root.locator('span[aria-hidden] > span').nth(1).evaluate((s) => getComputedStyle(s).backgroundColor)

test('6.4 · Tab from the list reaches the pack\'s pencil; Edit pack opens on the first swatch; a swatch opens the picker, the hex field moves it, the square and the hue strip take the arrows; Esc closes the picker, then the dialog, focus back on the pencil', async ({ page }) => {
  await open(page)
  const paper = recordOf('paper')
  await intoList(page)
  await expect(option(page, 'paper')).toBeFocused()
  // the first stop after the list is the doors', the pack in force's own first — outside the listbox (an option holds none)
  await page.keyboard.press('Tab')
  await expect(door(page, 'paper')).toBeFocused()
  await expect(door(page, 'paper')).toHaveAccessibleName(W.edit(paper.name))
  expect(await page.locator('[data-style-pack-roster] [role="listbox"] :is(button:not([role="option"]), [data-edit-pack], #style-pack-new)').count(), 'no door inside the listbox').toBe(0)
  await page.keyboard.press('Enter')
  await expect(packEditor(page)).toBeVisible()
  await expect(page.locator('#pack-editor-title')).toHaveText(W.editTitle)
  await expect(page.locator('#pack-editor-subtitle')).toHaveText(W.editSubtitle)
  await expect(page.locator('#pack-name')).toHaveValue(paper.name)
  // focus starts on the first swatch, and the seven colours per mode are the one list's, Base first (R-237)
  await expect(swatchOf(page, 'light', 'background')).toBeFocused()
  await expect(swatchOf(page, 'light', 'background')).toHaveAccessibleName(W.swatch(W.roles.background, W.modes.light, paper.light.background, false))
  for (const mode of ['light', 'dark']) {
    const names = await packEditor(page).locator(`[data-swatch^="${mode}-"]`).evaluateAll((els) => els.map((e) => e.getAttribute('aria-label').split(',')[0]))
    expect(names, mode).toEqual(Object.values(W.roles))
  }
  // Tab walks the swatches in order — Base, Surface, Text, Muted, Border, then Accent
  for (let n = 0; n < Object.keys(W.roles).indexOf('accent'); n++) await page.keyboard.press('Tab')
  await expect(swatchOf(page, 'light', 'accent')).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(pickerOf(page)).toBeVisible()
  const hex = page.locator('#pack-picker-hex')
  await expect(hex, 'the hex field is the exact path, and focus starts there').toBeFocused()
  await expect(hex).toHaveAccessibleName(W.hexField(W.roles.accent, W.modes.light))
  await expect(swatchOf(page, 'light', 'accent')).toHaveAttribute('aria-expanded', 'true')
  await page.keyboard.press('ControlOrMeta+a')
  await page.keyboard.type('#1E6BFF')
  await expect(swatchOf(page, 'light', 'accent')).toHaveAccessibleName(W.swatch(W.roles.accent, W.modes.light, '#1E6BFF', false))
  // a colour that is not one is refused in words, and the swatch keeps its last valid colour
  await page.keyboard.press('ControlOrMeta+a')
  await page.keyboard.type('blue')
  await page.keyboard.press('Enter')
  await expect(page.locator('#pack-picker-hex-error')).toHaveText(W.notColour)
  await expect(swatchOf(page, 'light', 'accent')).toHaveAccessibleName(W.swatch(W.roles.accent, W.modes.light, '#1E6BFF', false))
  await page.keyboard.press('ControlOrMeta+a')
  await page.keyboard.type('#1af')
  // on the way to six digits, three are not a choice yet (the review): the swatch waits for Enter
  await expect(hex).toHaveValue('#1af')
  await expect(swatchOf(page, 'light', 'accent'), 'a half-typed colour is not applied').toHaveAccessibleName(W.swatch(W.roles.accent, W.modes.light, '#1E6BFF', false))
  await page.keyboard.press('Enter')
  await expect(hex, 'three digits are expanded').toHaveValue('#11AAFF')
  await expect(page.locator('#pack-picker-hex-error')).toHaveCount(0)
  // the hue strip and the square, a Shift+Tab and two back: 1 a press, 10 with ⇧
  await page.keyboard.press('Shift+Tab')
  const hue = page.locator('[data-picker-hue]')
  await expect(hue).toBeFocused()
  await expect(hue).toHaveAccessibleName(W.hue(W.roles.accent, W.modes.light))
  const h0 = Number(await hue.getAttribute('aria-valuenow'))
  await page.keyboard.press('ArrowRight')
  await expect(hue).toHaveAttribute('aria-valuenow', String(h0 + 1))
  await page.keyboard.press('Shift+ArrowRight')
  await expect(hue).toHaveAttribute('aria-valuenow', String(h0 + 11))
  await page.keyboard.press('Shift+Tab')
  const square = page.locator('[data-picker-square]')
  await expect(square).toBeFocused()
  await expect(square).toHaveAccessibleName(W.square(W.roles.accent, W.modes.light))
  const s0 = Number(await square.getAttribute('aria-valuenow'))
  await page.keyboard.press('ArrowLeft')
  await expect(square).toHaveAttribute('aria-valuenow', String(s0 - 1))
  const v0 = await square.getAttribute('aria-valuetext')
  await page.keyboard.press('ArrowDown')
  await expect(square).not.toHaveAttribute('aria-valuetext', v0)
  // the swatch and the field followed every move
  await expect(swatchOf(page, 'light', 'accent')).not.toHaveAccessibleName(/#11AAFF/)
  expect(await hex.inputValue()).toBe((await swatchOf(page, 'light', 'accent').getAttribute('aria-label')).split(', ')[2])
  // the first Esc closes the picker, focus back on its swatch; the second closes the dialog, focus back on the pencil
  await page.keyboard.press('Escape')
  await expect(pickerOf(page)).toBeHidden()
  await expect(packEditor(page)).toBeVisible()
  await expect(swatchOf(page, 'light', 'accent')).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(packEditor(page)).toHaveCount(0)
  await expect(door(page, 'paper')).toBeFocused()
  // discarded: nothing journaled, and the canvas untouched
  await expect(undoArrow(page)).toHaveAttribute('aria-disabled', 'true')
  expect(await tokenOf(page, '--accent')).toBe(paper.light.accent)
})

test('6.4 · Save pack is ONE edit: the canvas\'s --accent restyles in place with no pill, "Changed Paper." once landed, the cell follows; ⌘Z and ⇧⌘Z follow; an unchanged draft saves nothing', async ({ page }) => {
  await open(page)
  const paper = recordOf('paper')
  await intoEdit(page, 'paper')
  await typeHex(page, 'light', 'accent', '#1E6BFF')
  await timeTransitions(page)
  await savePack(page)
  await expect(page.locator('#editor-said')).toHaveText(W.changed(paper.name))
  await expect(packEditor(page)).toHaveCount(0)
  await expect(door(page, 'paper')).toBeFocused()
  expect(await tokenOf(page, '--accent')).toBe('#1E6BFF')
  // IN PLACE: the same document at Paper's address, ONE crossfade — and S7b's pill, a switch's alone, never stood
  expect(await wears(page)).toBe('paper')
  expect(await page.locator('iframe[title$="canvas"]').getAttribute('src')).not.toContain('pack=')
  const [run, ...more] = await timed(page)
  expect(more, 'one edit, one restyle').toEqual([])
  expect(run.pill, 'an edit is no switch: no "Trying on…"').toBe(false)
  // Paper's cell and the Current card wear its own accent now
  expect(await accentDot(option(page, 'paper'))).toBe('rgb(30, 107, 255)')
  expect(await accentDot(page.locator('[data-style-pack-current]'))).toBe('rgb(30, 107, 255)')
  // one edit: ⌘Z puts Paper's own accent back and says the pack (the look in force changed); ⇧⌘Z blue again
  await page.keyboard.press('ControlOrMeta+z')
  await expect(page.locator('#editor-said')).toHaveText(PACK.PACK_WORDS.said(paper.name))
  await expect.poll(() => tokenOf(page, '--accent')).toBe(paper.light.accent)
  await expect(undoArrow(page), 'a Save pack is one edit').toHaveAttribute('aria-disabled', 'true')
  await page.keyboard.press('ControlOrMeta+Shift+z')
  await expect.poll(() => tokenOf(page, '--accent')).toBe('#1E6BFF')
  // saved again with nothing changed: it closes and makes no entry — the one ⌘Z is still the Save's, and the last
  await page.keyboard.press('Enter')
  await expect(packEditor(page)).toBeVisible()
  await savePack(page)
  await expect(packEditor(page)).toHaveCount(0)
  await page.keyboard.press('ControlOrMeta+z')
  await expect.poll(() => tokenOf(page, '--accent'), 'the ⌘Z is still the Save\'s').toBe(paper.light.accent)
  await expect(undoArrow(page), 'the unchanged save made no entry').toHaveAttribute('aria-disabled', 'true')
})

test('6.4 · the warning: Text #DDDDDD raises it in words with each failing swatch marked, it is said once per change of pairs — never per move — and Save pack still saves', async ({ page }) => {
  await open(page)
  const paper = recordOf('paper')
  const hard = { ...paper, light: { ...paper.light, text: '#DDDDDD' } }
  await intoEdit(page, 'paper')
  await expect(page.locator('[data-pack-warning]'), 'the control: Paper reads').toHaveCount(0)
  await typeHex(page, 'light', 'text', '#DDDDDD')
  const words = W.warning(EDIT.hardToRead(hard))
  await expect(page.locator('[data-pack-warning]')).toHaveText(words)
  // in words, and a glyph and "hard to read" on the swatch — never colour alone (UX-DR8)
  await expect(swatchOf(page, 'light', 'text')).toHaveAccessibleName(W.swatch(W.roles.text, W.modes.light, '#DDDDDD', true))
  await expect(swatchOf(page, 'light', 'text').locator('[data-hard]')).toHaveCount(1)
  await expect(swatchOf(page, 'light', 'background').locator('[data-hard]')).toHaveCount(0)
  await expect(page.locator('[data-pack-warning-said]')).toHaveText(words)
  // LIVE, NOT CHATTY: ten moves through the square keep the same pairs failing — the banner follows each, the line says
  // nothing new (a polite region would otherwise read a ratio per move)
  await swatchOf(page, 'light', 'text').focus()
  await page.keyboard.press('Enter')
  await expect(pickerOf(page)).toBeVisible()
  // the picker places focus on its hex field a moment after it shows (`typeHex` waits for the same); a Shift+Tab sent
  // before that started from the swatch and missed the square (1 run in 5 at Story 6.5's Dev — a race in this test)
  await expect(page.locator('#pack-picker-hex')).toBeFocused()
  await page.keyboard.press('Shift+Tab')
  await page.keyboard.press('Shift+Tab')
  await expect(page.locator('[data-picker-square]')).toBeFocused()
  await page.locator('[data-pack-warning-said]').evaluate((el) => {
    window.__said = 0
    new MutationObserver(() => (window.__said += 1)).observe(el, { childList: true, characterData: true, subtree: true })
  })
  const banner = await page.locator('[data-pack-warning]').innerText()
  for (let n = 0; n < 10; n++) await page.keyboard.press('ArrowDown')
  await expect(page.locator('[data-pack-warning]'), 'the banner follows the draft').not.toHaveText(banner)
  await expect(page.locator('[data-pack-warning]')).toContainText(W.pair(EDIT.hardToRead(hard)[0]).split(',')[0])
  expect(await page.evaluate(() => window.__said), 'said nothing while the same pairs failed').toBe(0)
  await page.keyboard.press('Escape')
  // Save pack stays live and saves: a warning, never a block
  await savePack(page)
  await expect(page.locator('#editor-said')).toHaveText(W.changed(paper.name))
  await expect(packEditor(page)).toHaveCount(0)
  expect(EDIT.hardToRead({ ...paper, light: { ...paper.light, text: await tokenOf(page, '--text-body') } }).length, 'what was saved is the hard-to-read text').toBeGreaterThan(0)
})

test('6.4 · an own pack\'s edit is kept on this device with the docs: a reload opens in it, silently, and ⌘Z still undoes it (§AD1.1)', async ({ page }) => {
  await open(page)
  const paper = recordOf('paper')
  await intoEdit(page, 'paper')
  await typeHex(page, 'light', 'accent', '#1E6BFF')
  await savePack(page)
  await expect(page.locator('#editor-said')).toHaveText(W.changed(paper.name))
  // the device's record holds the whole map beside the docs (the harness has no database, so it is owed and never sent)
  await expect.poll(async () => (await held(page)).packs.paper?.light?.accent, 'the edit is written to the device').toBe('#1E6BFF')
  await page.reload()
  await expect(page.frameLocator('iframe[title$="canvas"]').locator('#canvas > *').first()).toBeVisible()
  // asked for at Paper's address, and corrected to the device's own Paper at once — a correction says nothing
  await expect.poll(() => tokenOf(page, '--accent')).toBe('#1E6BFF')
  expect(await page.locator('#editor-said').innerText(), 'a hydrate\'s correction is silent').not.toContain(W.changed(paper.name))
  await expect(page.locator('[data-pack-pill]')).toHaveCount(0)
  // the journal came back with it: one ⌘Z is the edit
  await page.locator('section[aria-label="Canvas"]').focus()
  await page.keyboard.press('ControlOrMeta+z')
  await expect.poll(() => tokenOf(page, '--accent')).toBe(paper.light.accent)
  await expect(page.locator('#editor-said')).toHaveText(PACK.PACK_WORDS.said(paper.name))
})

/** + New pack, named and saved from the keyboard (the New pack stop holds every step of it) */
async function makePack(page, name, listOpen = false) {
  if (!listOpen) await intoList(page)
  await tabOnto(page, page.locator('#style-pack-new'))
  await page.keyboard.press('Enter')
  await expect(page.locator('#pack-name')).toBeFocused()
  await page.keyboard.type(name)
  await typeHex(page, 'light', 'background', '#FFF4EA')
  // Enter in Pack name is Save pack (the review), as in the Layers Rename dialog
  await page.locator('#pack-name').focus()
  await page.keyboard.press('Enter')
  await expect(packEditor(page)).toBeHidden()
  await expect(page.locator('#editor-said')).toHaveText(PACK.PACK_WORDS.said(name))
}

test('6.4 · the save\'s body (the review): a Save pack then ⌘S sends the whole own-pack map and no preset; a New pack then ⌘S sends its record AND its switch in one body', async ({ page }) => {
  await open(page)
  // the sync route, answered here as the write landing — every body written down (the harness has no database)
  const sent = []
  await page.route('**/sync', (route) => {
    sent.push(route.request().postDataJSON())
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ applied: true, revision: sent.length }) })
  })
  const save = async () => {
    await page.locator('section[aria-label="Canvas"]').focus()
    await page.keyboard.press('ControlOrMeta+s')
  }
  await intoEdit(page, 'paper')
  await typeHex(page, 'light', 'accent', '#1E6BFF')
  await savePack(page)
  await expect(page.locator('#editor-said')).toHaveText(W.changed(recordOf('paper').name))
  await save()
  await expect.poll(() => sent.at(-1)?.packs?.paper?.light?.accent, 'the edited record goes up').toBe('#1E6BFF')
  expect(Object.keys(sent.at(-1).packs), 'the whole map, and only the project\'s own').toEqual(['paper'])
  expect(sent.at(-1).docs, 'no doc changed').toEqual({})
  expect('preset' in sent.at(-1), 'an edit is no switch').toBe(false)
  const before = sent.length
  // the list is still open from the edit above
  await makePack(page, 'Studio Warm', true)
  await save()
  await expect.poll(() => sent.length, 'the New pack is sent').toBeGreaterThan(before)
  const body = sent.at(-1)
  expect(body.preset, 'the switch').toBe('custom-1')
  expect(body.packs['custom-1']?.name, 'and its record, in the same body').toBe('Studio Warm')
  expect(body.packs.paper?.light?.accent, 'beside the edit already saved: the map is whole').toBe('#1E6BFF')
  expect(body.base, 'on the revision the first save answered').toBe(before)
})

test('6.4 · this device\'s copy is read as untrusted (the review, AD-36): a New pack not yet sent survives F5 as the pack in force, a record planted beside it that names no pool pairing or carries CSS is dropped, and ⌘Z still removes the pack', async ({ page }) => {
  await open(page)
  await makePack(page, 'Studio Warm')
  await expect.poll(async () => (await held(page)).packs['custom-1']?.name, 'the pack is written to the device').toBe('Studio Warm')
  // planted by hand, as a browser can be made to hold them
  await page.evaluate((id) => new Promise((resolve, reject) => {
    const req = indexedDB.open('inflozo-doc-harness')
    req.onerror = () => reject(req.error)
    req.onsuccess = () => {
      const db = req.result
      const tx = db.transaction('meta', 'readwrite')
      const store = tx.objectStore('meta')
      const got = store.get(id)
      got.onsuccess = () => {
        const own = got.result.packs['custom-1']
        store.put({ ...got.result, packs: {
          ...got.result.packs,
          'custom-2': { ...own, name: 'No such pairing', pairing: 'D999' },
          'custom-3': { ...own, name: 'Hostile', light: { ...own.light, accent: '#fff;}body{display:none' } },
        } })
      }
      tx.oncomplete = () => { db.close(); resolve() }
      tx.onerror = () => { db.close(); reject(tx.error) }
    }
  }), '00000000-0000-4000-8000-000000000009')
  expect(Object.keys((await held(page)).packs), 'the control: the device holds all three').toEqual(['custom-1', 'custom-2', 'custom-3'])
  const errors = []
  page.on('pageerror', (e) => errors.push(String(e)))
  await page.reload()
  await expect(page.frameLocator('iframe[title$="canvas"]').locator('#canvas > *').first()).toBeVisible()
  // the pack made here is still in force, though the server never heard of it
  await expect(page.locator('iframe[title$="canvas"]')).toHaveAttribute('data-pack', 'custom-1')
  await expect.poll(() => bgPage(page)).toBe('#FFF4EA')
  await intoList(page)
  const ids = await page.locator('#editor-controls [data-style-pack]').evaluateAll((els) => els.map((e) => e.dataset.stylePack))
  expect(ids, 'the planted records are no packs').toEqual([...PRESETS().map((p) => p.id), 'custom-1'])
  expect(errors, 'and the editor opened without an error').toEqual([])
  // the journal came back with it: one ⌘Z removes the pack and puts Paper back
  await page.locator('section[aria-label="Canvas"]').focus()
  await page.keyboard.press('ControlOrMeta+z')
  await expect(page.locator('iframe[title$="canvas"]')).toHaveAttribute('data-pack', 'paper')
  await expect(option(page, 'custom-1')).toHaveCount(0)
})

test('6.4 · + New pack: it starts from the look in force; with no name it refuses; named, it joins the roster after the presets, ringed, and wears the canvas — ONE transaction, one ⌘Z removes it', async ({ page }) => {
  await open(page)
  const paper = recordOf('paper')
  await intoList(page)
  const create = page.locator('#style-pack-new')
  await tabOnto(page, create)
  await expect(create).toHaveAccessibleName(W.newPack)
  await page.keyboard.press('Enter')
  await expect(page.locator('#pack-editor-title')).toHaveText(W.newTitle)
  await expect(page.locator('#pack-editor-subtitle')).toHaveText(W.newSubtitle)
  const name = page.locator('#pack-name')
  await expect(name).toBeFocused()
  await expect(name).toHaveValue('')
  await expect(name).toHaveAttribute('placeholder', W.placeholder)
  await expect(swatchOf(page, 'light', 'accent'), 'the look in force').toHaveAccessibleName(W.swatch(W.roles.accent, W.modes.light, paper.light.accent, false))
  await expect(page.getByRole('button', { name: W.reset }), 'a pack the project makes has no defaults to reset to').toHaveCount(0)
  // no name, or only spaces: refused in the field's own words, focus back on it, nothing saved
  for (const typed of ['', '   ']) {
    await name.focus()
    await page.keyboard.press('ControlOrMeta+a')
    if (typed) await page.keyboard.type(typed)
    await savePack(page)
    await expect(page.locator('#pack-name-error')).toHaveText(W.nameNeeded)
    await expect(name).toBeFocused()
    await expect(packEditor(page)).toBeVisible()
  }
  await expect(undoArrow(page)).toHaveAttribute('aria-disabled', 'true')
  await page.keyboard.press('ControlOrMeta+a')
  await page.keyboard.type('Studio Warm')
  await expect(page.locator('#pack-name-error'), 'typing clears the refusal').toHaveCount(0)
  await typeHex(page, 'light', 'background', '#FFF4EA')
  await savePack(page)
  await expect(page.locator('#editor-said')).toHaveText(PACK.PACK_WORDS.said('Studio Warm'))
  await expect(page.locator('iframe[title$="canvas"]')).toHaveAttribute('data-pack', 'custom-1')
  expect(await bgPage(page)).toBe('#FFF4EA')
  // after the twelve, by number, ringed and Current
  const ids = await page.locator('#editor-controls [data-style-pack]').evaluateAll((els) => els.map((e) => e.dataset.stylePack))
  expect(ids).toEqual([...PRESETS().map((p) => p.id), 'custom-1'])
  await expect(option(page, 'custom-1')).toHaveAttribute('aria-selected', 'true')
  await expect(page.locator('[data-style-pack-current]')).toContainText('Studio Warm')
  await expect(door(page, 'custom-1')).toHaveAccessibleName(W.edit('Studio Warm'))
  // its own door is the dashed name: it opens Edit pack with focus on Pack name, where renaming happens
  await door(page, 'custom-1').focus()
  await page.keyboard.press('Enter')
  await expect(name).toBeFocused()
  await expect(name).toHaveValue('Studio Warm')
  await page.keyboard.press('Escape')
  // ONE transaction: one ⌘Z removes the pack AND puts Paper back
  await page.keyboard.press('ControlOrMeta+z')
  await expect(page.locator('iframe[title$="canvas"]')).toHaveAttribute('data-pack', 'paper')
  await expect(page.locator('#editor-said')).toHaveText(PACK.PACK_WORDS.said(paper.name))
  await expect(option(page, 'custom-1')).toHaveCount(0)
  await expect(undoArrow(page), 'the New pack was one edit').toHaveAttribute('aria-disabled', 'true')
  expect(await bgPage(page)).toBe(paper.light.background.toUpperCase())
})

test('6.4 · the rows are Appendix C\'s words; Site width → Wide moves --site-width in one edit; the pairing menu lists the pool and moves --font-heading once its faces are in', async ({ page }) => {
  await open(page)
  await intoList(page)
  // the titles and steps, in order — the one word list's (and `pack-edit.test.ts` holds that list to Appendix C)
  const groups = await page.locator('[data-style-pack-rows] [role="radiogroup"]').evaluateAll((gs) =>
    gs.map((g) => ({ title: document.getElementById(g.getAttribute('aria-labelledby')).textContent, steps: [...g.querySelectorAll('[role="radio"]')].map((r) => r.textContent) })))
  expect(groups).toEqual(W.rows.map((r) => ({ title: r.title, steps: Object.values(r.steps) })))
  await expect(page.locator('#style-pack-heading-font')).toContainText(W.headingFont)
  await expect(page.locator('#style-pack-body-font')).toContainText(W.bodyFont)
  await expect(page.locator('#style-pack-pill-label')).toHaveText(W.pillRadius)
  // Site width: its one stop is the step in force; → selects the next, one edit
  const width = W.rows.find((r) => r.key === 'width')
  await tabOnto(page, page.locator('#style-pack-width [role="radio"][aria-checked="true"]'))
  await expect(page.locator('#style-pack-width [aria-checked="true"]')).toHaveText(width.steps.normal)
  await page.keyboard.press('ArrowRight')
  await expect(page.locator('#style-pack-width [aria-checked="true"]')).toHaveText(width.steps.wide)
  await expect(page.locator('#editor-said')).toHaveText(W.row(width.title, width.steps.wide))
  await expect.poll(() => tokenOf(page, '--site-width')).toBe(TOKENS.SCALES.width.wide)
  await page.keyboard.press('ControlOrMeta+z')
  await expect.poll(() => tokenOf(page, '--site-width'), 'one press, one edit').toBe(TOKENS.SCALES.width.normal)
  await expect(undoArrow(page)).toHaveAttribute('aria-disabled', 'true')

  // the pairing menu, from Heading font: every pool pairing, "Ag" in its heading face, the one in force checked
  const pool = POOL()
  await tabOnto(page, page.locator('#style-pack-heading-font'), true)
  await page.keyboard.press('Enter')
  const menu = page.locator('#style-pack-pairings')
  await expect(menu).toBeVisible()
  await expect(menu.locator('ul')).toHaveAccessibleName(W.pairings)
  await expect(menu.locator('li')).toHaveCount(pool.pairings.length)
  await expect(menu.locator('[aria-current="true"]')).toBeFocused()
  await expect(menu.locator('[aria-current="true"]')).toContainText(pool.pairings.find((p) => p.id === presetOf('paper').pairing).heading.family)
  const lora = pool.pairings.find((p) => p.heading.family === 'Lora')
  const wanted = menu.locator('button').filter({ hasText: lora.heading.family })
  for (let n = 0; n < pool.pairings.length && !(await wanted.evaluate((el) => el === document.activeElement)); n++) await page.keyboard.press('ArrowDown')
  await expect(wanted).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.locator('#editor-said')).toHaveText(W.pairing(lora.heading.family, lora.body.family))
  // once landed the canvas wears the pairing, its heading face is in, and both rows name it
  expect(await tokenOf(page, '--font-heading')).toBe(`'${lora.heading.family}', ${pool.families[lora.heading.family].fallback}`)
  await expect.poll(() => page.frameLocator('iframe[title$="canvas"]').locator('html').evaluate((html, f) => html.ownerDocument.fonts.check(`16px '${f}'`, 'Ag'), lora.heading.family)).toBe(true)
  await expect(page.locator('#style-pack-heading-font')).toContainText(lora.heading.family)
  await expect(page.locator('#style-pack-body-font')).toContainText(lora.body.family)
  await expect(page.locator('#style-pack-heading-font')).toBeFocused()
})

test('6.4 · a project stored in a pack it made opens in it: the card, the list and the canvas (Paper\'s address, its own block before the first paint), and a Section Picker card wears it', async ({ page }) => {
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-pack': 'custom-1' })
  await open(page)
  const ocean = presetOf('ocean').light
  await expect(page.locator('[data-style-pack-card]')).toContainText('Harness Pack')
  expect(await page.locator('iframe[title$="canvas"]').getAttribute('src'), 'asked for at Paper\'s address').not.toContain('pack=')
  await expect(page.locator('iframe[title$="canvas"]')).toHaveAttribute('data-pack', 'custom-1')
  expect(await tokenOf(page, '--accent')).toBe(ocean.accent)
  await intoList(page)
  await expect(option(page, 'custom-1')).toHaveAttribute('aria-selected', 'true')
  await expect(option(page, 'custom-1')).toBeFocused()
  await page.keyboard.press('Escape')
  // a Section Picker card is asked for at Paper's address and wears the pack's own tokens
  await page.locator('section[aria-label="Canvas"]').focus()
  await page.keyboard.press('ControlOrMeta+k')
  const card = page.locator('dialog[open] iframe').first()
  await expect(card).not.toHaveAttribute('src', /pack=/)
  const cardToken = (name) => card.evaluate((f, n) => { const root = f.contentDocument?.documentElement; return root ? getComputedStyle(root).getPropertyValue(n).trim().toUpperCase() : '' }, name)
  await expect.poll(() => cardToken('--accent'), 'the control: the card is not Paper').toBe(ocean.accent.toUpperCase())
  await expect.poll(() => cardToken('--bg-page')).toBe(recordOf('paper').light.background.toUpperCase())
})

test('6.4 · reading along (R-192): every pencil, the custom name, "+ New pack", both font rows and every row are disabled, and nothing opens', async ({ page }) => {
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-lock': 'reader', 'x-inflozo-harness-pack': 'custom-1' })
  await open(page)
  await expect(page.locator('#editor-add-section'), 'the control: this window really is reading along').toBeDisabled()
  await page.locator('#style-pack-change').focus()
  await page.keyboard.press('Enter')
  const doors = page.locator('[data-edit-pack]')
  expect(await doors.count()).toBe(PRESETS().length + 1)
  for (const d of await doors.all()) await expect(d).toBeDisabled()
  await expect(page.locator('#style-pack-new')).toBeDisabled()
  await expect(page.locator('#style-pack-heading-font')).toBeDisabled()
  await expect(page.locator('#style-pack-body-font')).toBeDisabled()
  for (const r of await page.locator('[data-style-pack-rows] [role="radio"], #style-pack-pill button').all()) await expect(r).toBeDisabled()
  // and none of them is a stop: Tab passes the whole block by (`:disabled`, which a fieldset's disabling is — never the
  // element's own `disabled`, which stays false inside one)
  expect(await page.locator('[data-style-pack-roster]').evaluate((root) =>
    [...root.querySelectorAll('a[href], button, input, [tabindex]')].filter((el) => el.tabIndex >= 0 && !el.matches(':disabled') && el.checkVisibility()).length)).toBe(0)
  await expect(packEditor(page)).toHaveCount(0)
})

test('6.4 · prefers-reduced-motion: an edit restyles instantly — no animation runs — and says the same', async ({ page }) => {
  await open(page)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await intoList(page)
  await recordTransitions(page)
  const radius = W.rows.find((r) => r.key === 'radius')
  await tabOnto(page, page.locator('#style-pack-radius [role="radio"][aria-checked="true"]'))
  await page.keyboard.press('ArrowRight')
  await expect(page.locator('#editor-said')).toHaveText(W.row(radius.title, radius.steps.round))
  await expect.poll(() => tokenOf(page, '--radius-card')).toBe(TOKENS.SCALES.radius.round)
  const [run] = await transitions(page)
  expect(run.animations, 'the canvas sheet\'s degrade: nothing animates').toEqual([])
})

test('6.4 · Edit another pack: Tangerine\'s pencil while Paper is in force — stored, its cell\'s dots take the colour, the canvas neither changes nor restyles, "Changed Tangerine.", and one ⌘Z', async ({ page }) => {
  await open(page)
  const [paper, tangerine] = [recordOf('paper'), recordOf('tangerine')]
  await intoList(page)
  const was = await accentDot(option(page, 'tangerine'))
  await tabOnto(page, door(page, 'tangerine'))
  await page.keyboard.press('Enter')
  await expect(packEditor(page)).toBeVisible()
  await expect(page.locator('#pack-name')).toHaveValue(tangerine.name)
  await typeHex(page, 'light', 'accent', '#1E6BFF')
  await recordTransitions(page)
  await savePack(page)
  await expect(page.locator('#editor-said')).toHaveText(W.changed(tangerine.name))
  await expect(packEditor(page)).toHaveCount(0)
  await expect(door(page, 'tangerine')).toBeFocused()
  await expect.poll(async () => (await held(page)).packs.tangerine?.light?.accent, 'packs.tangerine is stored').toBe('#1E6BFF')
  await expect.poll(() => accentDot(option(page, 'tangerine')), 'its cell\'s dots take the colour').toBe('rgb(30, 107, 255)')
  // the pack in force is still Paper: the canvas keeps Paper's accent, and no restyle ran
  expect(await wears(page)).toBe('paper')
  expect(await tokenOf(page, '--accent')).toBe(paper.light.accent)
  await panelsSettle(page)
  expect(await transitions(page), 'no restyle, no transition').toEqual([])
  // one edit: one ⌘Z gives Tangerine its own colour back, and leaves nothing to undo
  await page.keyboard.press('ControlOrMeta+z')
  await expect.poll(() => accentDot(option(page, 'tangerine'))).toBe(was)
  await expect(undoArrow(page), 'a Save pack is one edit').toHaveAttribute('aria-disabled', 'true')
  expect(await transitions(page), 'its undo restyles nothing either').toEqual([])
})

test('6.4 · Discard: Cancel and ✕, each after a colour changed in the draft, journal nothing and leave the canvas as it was, focus back on the pencil; a New pack cancelled gives focus back to "+ New pack"', async ({ page }) => {
  await open(page)
  const paper = recordOf('paper')
  await intoList(page)
  await tabOnto(page, door(page, 'paper'))
  for (const [what, way] of [[W.cancel, (d) => d.locator('[data-cancel]')], ['✕', (d) => d.getByRole('button', { name: W.close })]]) {
    await expect(door(page, 'paper')).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(packEditor(page)).toBeVisible()
    await typeHex(page, 'light', 'accent', '#1E6BFF')
    await expect(swatchOf(page, 'light', 'accent'), `${what}: the control — the draft changed`).toHaveAccessibleName(W.swatch(W.roles.accent, W.modes.light, '#1E6BFF', false))
    await way(packEditor(page)).focus()
    await page.keyboard.press('Enter')
    await expect(packEditor(page), `${what} closes it`).toHaveCount(0)
    await expect(door(page, 'paper'), `${what}: focus back on the pencil`).toBeFocused()
    await expect(undoArrow(page), `${what}: nothing journaled`).toHaveAttribute('aria-disabled', 'true')
    expect(await tokenOf(page, '--accent'), `${what}: the canvas untouched`).toBe(paper.light.accent)
  }
  expect((await held(page)).entries, 'the journal holds nothing').toBe(0)
  // reopened, the draft starts from the pack again: the thrown-away colour is gone
  await page.keyboard.press('Enter')
  await expect(swatchOf(page, 'light', 'accent')).toHaveAccessibleName(W.swatch(W.roles.accent, W.modes.light, paper.light.accent, false))
  await page.keyboard.press('Escape')
  await expect(packEditor(page)).toHaveCount(0)
  // a New pack cancelled: no pack, no entry, focus back on "+ New pack"
  const create = page.locator('#style-pack-new')
  await tabOnto(page, create)
  await page.keyboard.press('Enter')
  await expect(page.locator('#pack-editor-title')).toHaveText(W.newTitle)
  await page.keyboard.type('Studio Warm')
  await packEditor(page).locator('[data-cancel]').focus()
  await page.keyboard.press('Enter')
  await expect(packEditor(page)).toHaveCount(0)
  await expect(create).toBeFocused()
  await expect(option(page, 'custom-1')).toHaveCount(0)
  await expect(undoArrow(page)).toHaveAttribute('aria-disabled', 'true')
})

test('6.4 · Reset to defaults: Paper edited and saved, reopened — Reset puts the library\'s whole record in the draft, name included; Save pack drops packs.paper, the canvas goes back to the library\'s accent, "Changed Paper.", and it is one edit', async ({ page }) => {
  await open(page)
  const paper = recordOf('paper')
  await intoEdit(page, 'paper')
  const name = page.locator('#pack-name')
  await name.focus()
  await page.keyboard.press('ControlOrMeta+a')
  await page.keyboard.type('Paper Blue')
  await typeHex(page, 'light', 'accent', '#1E6BFF')
  await savePack(page)
  await expect(page.locator('#editor-said')).toHaveText(W.changed('Paper Blue'))
  await expect.poll(async () => (await held(page)).packs.paper?.name, 'the control: Paper holds an own record').toBe('Paper Blue')
  // reopened on the own record
  await expect(door(page, 'paper')).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(name).toHaveValue('Paper Blue')
  await packEditor(page).getByRole('button', { name: W.reset }).focus()
  await page.keyboard.press('Enter')
  // the draft is the library's record, all of it: the name and every colour of both modes
  await expect(name).toHaveValue(paper.name)
  for (const mode of ['light', 'dark']) {
    for (const role of Object.keys(W.roles)) {
      await expect(swatchOf(page, mode, role)).toHaveAccessibleName(W.swatch(W.roles[role], W.modes[mode], paper[mode][role], false))
    }
  }
  expect(await tokenOf(page, '--accent'), 'the draft alone: the canvas waits for Save pack').toBe('#1E6BFF')
  await savePack(page)
  await expect(page.locator('#editor-said')).toHaveText(W.changed(paper.name))
  await expect.poll(() => tokenOf(page, '--accent')).toBe(paper.light.accent)
  await expect.poll(async () => 'paper' in (await held(page)).packs, 'packs.paper is removed').toBe(false)
  await expect(door(page, 'paper')).toHaveAccessibleName(W.edit(paper.name))
  // one edit: ⌘Z brings the edited Paper back, name and colour
  await page.keyboard.press('ControlOrMeta+z')
  await expect.poll(() => tokenOf(page, '--accent')).toBe('#1E6BFF')
  await expect.poll(async () => (await held(page)).packs.paper?.name).toBe('Paper Blue')
})

test('6.4 · Paste: refused, focus lands on the hex field with "Press ⌘V…"; allowed, the clipboard\'s #2F4A3E fills the field and the swatch follows', async ({ page, context }) => {
  await open(page)
  await intoEdit(page, 'paper')
  await swatchOf(page, 'light', 'accent').focus()
  await page.keyboard.press('Enter')
  const hex = page.locator('#pack-picker-hex')
  await expect(hex).toBeFocused()
  const paste = pickerOf(page).getByRole('button', { name: W.paste })
  // REFUSED: this context holds no clipboard permission, so the browser answers `readText` with NotAllowedError
  expect(await page.evaluate(async () => (await navigator.permissions.query({ name: 'clipboard-read' })).state), 'the control: not granted').not.toBe('granted')
  await page.keyboard.press('Tab')
  await expect(paste).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(hex, 'refused: the field takes a ⌘V instead').toBeFocused()
  await expect(page.locator('#pack-picker-hex-hint')).toHaveText(W.pasteFallback)
  // ALLOWED: the clipboard holds a colour, and Paste takes it
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.evaluate(() => navigator.clipboard.writeText('#2F4A3E'))
  await page.keyboard.press('Tab')
  await expect(paste).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(hex).toHaveValue('#2F4A3E')
  await expect(swatchOf(page, 'light', 'accent')).toHaveAccessibleName(W.swatch(W.roles.accent, W.modes.light, '#2F4A3E', false))
  await expect(page.locator('#pack-picker-hex-hint')).toHaveCount(0)
})

test('6.4 · From your site: no linked site, no row; a linked site\'s stored accent is offered, and Enter on it makes it the draft\'s colour', async ({ page }) => {
  await open(page)
  await intoEdit(page, 'paper')
  await swatchOf(page, 'light', 'accent').focus()
  await page.keyboard.press('Enter')
  await expect(pickerOf(page)).toBeVisible()
  await expect(pickerOf(page).locator('[data-from-site]'), 'no linked site: no row').toHaveCount(0)
  await expect(pickerOf(page)).not.toContainText(W.fromSite)
  // a linked site — the harness's, whose stored accent is the fixture's own
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-site': 'members-off' })
  await open(page)
  const accent = EDIT.hexOf(LIB.orbitWeekly.site().accent_color)
  expect(accent, 'the control: the linked site has an accent').not.toBe(null)
  // Border, because the fixture's accent IS Paper's (a press there would change nothing), and no AA pair reads Border
  expect(accent, 'and it is not the colour already there').not.toBe(recordOf('paper').light.border)
  await intoEdit(page, 'paper')
  await swatchOf(page, 'light', 'border').focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('#pack-picker-hex')).toBeFocused()
  const dot = pickerOf(page).locator('[data-from-site]')
  await expect(dot).toHaveAccessibleName(`${W.fromSite}, ${accent}`)
  await page.keyboard.press('Shift+Tab')
  await expect(dot).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.locator('#pack-picker-hex')).toHaveValue(accent)
  await expect(swatchOf(page, 'light', 'border')).toHaveAccessibleName(W.swatch(W.roles.border, W.modes.light, accent, false))
})

test('6.4 · a pairing whose faces are slower than FACES_WAIT_MS: the words and --font-heading land after the wait, without them, and the late face swaps in on arrival with no second restyle', async ({ page }) => {
  await open(page)
  const pool = POOL()
  const lora = pool.pairings.find((p) => p.heading.family === 'Lora')
  const HOLD = PACK.FACES_WAIT_MS * 3
  await intoList(page)
  await holdFaces(page, HOLD)
  await timeTransitions(page)
  await tabOnto(page, page.locator('#style-pack-heading-font'))
  await page.keyboard.press('Enter')
  const menu = page.locator('#style-pack-pairings')
  await expect(menu.locator('[aria-current="true"]')).toBeFocused()
  const wanted = menu.locator('button').filter({ hasText: lora.heading.family })
  for (let n = 0; n < pool.pairings.length && !(await wanted.evaluate((el) => el === document.activeElement)); n++) await page.keyboard.press('ArrowDown')
  await expect(wanted).toBeFocused()
  const pressed = Date.now()
  await page.keyboard.press('Enter')
  await expect(page.locator('#editor-said')).toHaveText(W.pairing(lora.heading.family, lora.body.family), { timeout: HOLD })
  expect(Date.now() - pressed, 'the words waited FACES_WAIT_MS').toBeGreaterThanOrEqual(PACK.FACES_WAIT_MS - 50)
  const [run, ...more] = await timed(page)
  expect(more, 'one edit, one restyle').toEqual([])
  expect(run.ready - run.asked, 'it waited FACES_WAIT_MS').toBeGreaterThanOrEqual(PACK.FACES_WAIT_MS - 50)
  expect(run.ready - run.asked, 'and went on long before the faces came').toBeLessThan(HOLD - PACK.FACES_WAIT_MS / 2)
  expect(run.faces, 'the control: the faces were NOT in when it went on').toBe(false)
  expect(await tokenOf(page, '--font-heading')).toBe(`'${lora.heading.family}', ${pool.families[lora.heading.family].fallback}`)
  // `font-display: swap`: released, the late face arrives and is drawn, with no second restyle
  await expect
    .poll(() => page.frameLocator('iframe[title$="canvas"]').locator('html').evaluate((html, src) => new Function(`return (${src})`)()(html.ownerDocument), facesIn.toString()), { timeout: HOLD * 2 })
    .toBe(true)
  expect((await timed(page)).length, 'one transition, no second').toBe(1)
})

test('6.4 · Remix\'s Style Pack draws from the whole roster, own packs included: Paper in force, the project\'s own pack last, the top of the draw lands on it, and one ⌘Z puts Paper back', async ({ page }) => {
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-pack': 'custom-1' })
  await open(page)
  await intoList(page)
  await expect(option(page, 'custom-1')).toBeFocused()
  const ids = await page.locator('#editor-controls [data-style-pack]').evaluateAll((els) => els.map((e) => e.dataset.stylePack))
  expect(ids.at(-1), 'the control: the project\'s own pack is the roster\'s last').toBe('custom-1')
  // Paper in force: the arrows to its cell, then Enter
  for (let n = 0; n < ids.length && !(await option(page, 'paper').evaluate((el) => el === document.activeElement)); n++) await page.keyboard.press('ArrowLeft')
  await expect(option(page, 'paper')).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.locator('iframe[title$="canvas"]')).toHaveAttribute('data-pack', 'paper')
  await page.locator('section[aria-label="Canvas"]').focus()
  await page.keyboard.press('Shift+R')
  await expect(remixDialog(page)).toBeVisible()
  await page.keyboard.press('Shift+Tab')
  await page.keyboard.press('ArrowLeft')
  await expect(remixDialog(page).locator('input[value="pack"]')).toBeChecked()
  await page.keyboard.press('Tab')
  await page.keyboard.press('Tab')
  await expect(page.locator('[data-remix-go]')).toBeFocused()
  // the draw is uniform over every pack but the one in force: its top end is the roster's last
  await page.evaluate(() => {
    Math.random = () => 0.9999
  })
  await page.keyboard.press('Enter')
  await expect(page.locator('iframe[title$="canvas"]')).toHaveAttribute('data-pack', 'custom-1')
  await expect(page.locator('#editor-said')).toHaveText(REMIX.remixPackSaid('Harness Pack'))
  await page.locator('section[aria-label="Canvas"]').focus()
  await page.keyboard.press('ControlOrMeta+z')
  await expect(page.locator('iframe[title$="canvas"]'), 'one ⌘Z puts Paper back').toHaveAttribute('data-pack', 'paper')
})

/* ── R-236 (owner, 2026-10-04): THE BUILD MATCHES ITS DRAWINGS, VALUE FOR VALUE. Every value the spec's "Built from" table
   gives — sizes, radii, paddings, type, colours, shadows — read off the computed style of each built state at 1440 and
   held to the table. The frames draw in CSS's default content-box, so a size here is the frame's own `width`/`height`,
   the box the app draws `box-content` where the frame's padding or hairline sits outside it. The colours are the frames'
   hexes (`S7 Style Packs.dc.html`, `Editor Sidebar Kit.dc.html`), as a computed style prints them. ── */

const rgb = (hex) => `rgb(${[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(', ')})`
const FRAME = {
  paperSunk: rgb('#EFECE7'), inkSoft: rgb('#6E6A64'), line: rgb('#E7E2DB'), lineStrong: rgb('#C9C2B8'), coral: rgb('#FF5941'),
  coralDeep: rgb('#E84B34'), coralText: rgb('#C2381F'), coralTint: rgb('#FFEDE8'), ink: rgb('#1C1B1A'), inkHover: rgb('#33312E'),
  surface: rgb('#FFFFFF'), paper: rgb('#F7F5F2'), white: rgb('#FFFFFF'), clear: 'rgba(0, 0, 0, 0)',
  sm: 'rgba(28, 27, 26, 0.06) 0px 1px 2px 0px', lg: 'rgba(28, 27, 26, 0.14) 0px 12px 40px 0px', modal: 'rgba(28, 27, 26, 0.25) 0px 12px 40px 0px',
  swatch: 'rgba(28, 27, 26, 0.14) 0px 0px 0px 1px inset', hairline: 'rgba(28, 27, 26, 0.12) 0px 0px 0px 1px inset',
  thumb: 'rgba(0, 0, 0, 0.4) 0px 1px 3px 0px', hueThumb: 'rgba(0, 0, 0, 0.35) 0px 1px 3px 0px', scrim: 'rgba(28, 27, 26, 0.4)',
  focus: 'rgb(194, 56, 31) 0px 0px 0px 2px',
}
/** every named property of one element's computed style, held to the table at once — and named, so a miss says where */
async function holds(locator, what, expected, pseudo = null) {
  await expect(locator, `${what} is drawn`).toHaveCount(1)
  const got = await locator.evaluate((el, [names, p]) => {
    const cs = getComputedStyle(el, p)
    return Object.fromEntries(names.map((n) => [n, cs.getPropertyValue(n)]))
  }, [Object.keys(expected), pseudo])
  // Tailwind composes a shadow from layered properties, so the computed value carries empty transparent layers before the
  // drawn one: the drawn layers are what a frame's shadow is compared with
  const drawn = (v) => v.split(/,(?![^(]*\))/).map((l) => l.trim()).filter((l) => l !== 'rgba(0, 0, 0, 0) 0px 0px 0px 0px').join(', ') || 'none'
  for (const [name, want] of Object.entries(expected)) expect(name === 'box-shadow' ? drawn(got[name]) : got[name], `${what}: ${name}`).toBe(want)
}
/** a box's edges against another's — where a frame places one part inside another */
const inset = (inner, outer) =>
  Promise.all([inner.boundingBox(), outer.boundingBox()]).then(([i, o]) => ({ top: Math.round(i.y - o.y), right: Math.round(o.x + o.width - (i.x + i.width)), left: Math.round(i.x - o.x) }))
const border = (width, style, color, sides = ['top', 'right', 'bottom', 'left']) =>
  Object.fromEntries(sides.flatMap((s) => [[`border-${s}-width`, width], [`border-${s}-style`, style], [`border-${s}-color`, color]]))
const radius = (r) => Object.fromEntries(['top-left', 'top-right', 'bottom-right', 'bottom-left'].map((c) => [`border-${c}-radius`, r]))
const padding = (v, h = v) => ({ 'padding-top': v, 'padding-bottom': v, 'padding-left': h, 'padding-right': h })
const type = (size, weight, colour) => ({ 'font-size': size, ...(weight ? { 'font-weight': weight } : {}), ...(colour ? { color: colour } : {}) })
/** a border a frame draws at a fraction of a pixel, as Chromium draws it — in whole device pixels (executed: S7a's 1.5px
 *  "+ New pack" computes 1px at 1×, as the frame itself does in the same browser) */
const snapped = (px) => `${Math.max(1, Math.floor(px))}px`

test.describe('R-236 — built from the drawings, at the frames\' own 1440', () => {
test.use({ viewport: { width: 1440, height: 900 } })

test('R-236 · the Style Pack panel, the pairing menu, Edit pack, New pack, the colour picker and the warning match the "Built from" table, value for value', async ({ page }) => {
  // the pack the project made is in force (its custom cell drawn), and a linked site offers its accent ("From your site")
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-pack': 'custom-1', 'x-inflozo-harness-site': 'members-off' })
  await open(page)
  expect(page.viewportSize().width, 'the table is S7a\'s, S7c\'s and S7d\'s, drawn at 1440').toBe(1440)
  await intoList(page)

  // ── the panel (S7a) ──
  // the circle is the button's drawing, not its box (a touch screen's 44px rule grows the box, never the circle)
  const pencil = door(page, 'paper').locator('span').first()
  await holds(pencil, 'a preset cell\'s pencil', { width: '15px', height: '15px', 'box-sizing': 'content-box', ...border('1px', 'solid', FRAME.lineStrong), 'background-color': FRAME.surface })
  expect(parseFloat(await pencil.evaluate((el) => getComputedStyle(el).borderTopLeftRadius)), 'a circle').toBeGreaterThanOrEqual(7.5)
  const placed = await inset(pencil, option(page, 'paper'))
  expect([placed.top, placed.right], 'the pencil: 4px from the cell\'s top and right').toEqual([4, 4])
  await holds(pencil.locator('svg'), 'the pencil\'s glyph', { width: '8px', height: '8px', 'stroke-width': '2px', color: FRAME.inkSoft })
  await holds(option(page, 'custom-1').locator('span[aria-hidden]').first(), 'a custom cell\'s "Ag"', type('14px'))
  const named = door(page, 'custom-1')
  await holds(named.locator('span span').first(), 'a custom cell\'s name', { ...type('10.5px', '600'), ...border('1px', 'dashed', FRAME.lineStrong, ['bottom']), cursor: 'text' })
  await holds(named.locator('svg'), 'a custom cell\'s pencil', { width: '11px', height: '11px', 'stroke-width': '1.5px', color: FRAME.inkSoft })
  await holds(named.locator('span').first(), 'its name and pencil', { 'column-gap': '4px' })
  const line = option(page, 'custom-1').locator('span.flex.items-center').first()
  const [laid, under] = await Promise.all([named.boundingBox(), line.boundingBox()])
  expect([Math.round(laid.x), Math.round(laid.y)], 'the name button lies over the cell\'s own name line').toEqual([Math.round(under.x), Math.round(under.y)])
  const create = page.locator('#style-pack-new')
  await holds(create, '+ New pack', { ...border(snapped(1.5), 'dashed', FRAME.lineStrong), ...radius('8px'), color: FRAME.inkSoft, 'row-gap': '3px' })
  await holds(create.locator('span').first(), '"+"', type('16px'))
  await holds(create.locator('span').nth(1), '"New pack"', type('10px', '600'))
  await holds(page.locator('[data-style-pack-rows]'), 'the rows block', { ...border('1px', 'solid', FRAME.line, ['top']), 'padding-top': '7px', 'row-gap': '6px' })
  for (const id of ['#style-pack-heading-font', '#style-pack-body-font']) {
    const row = page.locator(id)
    await holds(row, `${id}`, { height: '40px', ...padding('6px', '10px'), 'column-gap': '9px', ...border('1px', 'solid', FRAME.line), ...radius('8px'), 'background-color': FRAME.surface })
    await holds(row.locator('span').first(), `${id} "Aa"`, { ...type('14px'), width: '20px' })
    await holds(row.locator('span span').first(), `${id}'s name`, type('10px', null, FRAME.inkSoft))
    await holds(row.locator('span span').nth(1), `${id}'s family`, type('12px', '600'))
    await holds(row.locator('svg'), `${id}'s chevron`, { width: '12px', 'stroke-width': '1.5px', color: FRAME.inkSoft })
  }
  for (const r of W.rows) {
    const group = page.locator(`#style-pack-${r.key}`)
    await holds(page.locator(`#style-pack-${r.key}-label`), `${r.title}'s name`, type('11.5px', '500', FRAME.inkSoft))
    await holds(group.locator('..'), `${r.title}'s row`, { 'row-gap': '4px' })
    await holds(group, `${r.title}'s track`, { 'background-color': FRAME.paperSunk, ...radius('24px'), ...padding('2px') })
    await holds(group.locator('[aria-checked="false"]').first(), `${r.title}'s step`, { ...padding('3px', '0px'), ...radius('20px'), ...type('11px', '500', FRAME.inkSoft) })
    await holds(group.locator('[aria-checked="true"]'), `${r.title}'s chosen step`, { ...type('11px', '600', FRAME.ink), 'background-color': FRAME.surface, 'box-shadow': FRAME.sm })
  }
  await expect(page.locator('#style-pack-buttons [role="radio"]').last(), 'Button style has four steps, Pill last').toHaveText(W.rows.find((r) => r.key === 'buttons').steps.pill)
  await holds(page.locator('#style-pack-pill-label'), 'Pill radius\'s name', type('11.5px', '500', FRAME.inkSoft))
  await holds(page.locator('#style-pack-pill'), 'Pill radius\'s stepper', { ...border('1px', 'solid', FRAME.line), ...radius('8px'), 'background-color': FRAME.surface })
  for (const b of await page.locator('#style-pack-pill button').all()) await holds(b, 'a − or +', { width: '26px', height: '28px' })
  // the pack wears Full, the cap: its + is the Kit's placeholder-grey there, and the − the stepper's ink-soft
  await holds(page.locator('#style-pack-pill button').first(), 'the live −', { color: FRAME.inkSoft })
  await holds(page.locator('#style-pack-pill button').last(), 'the + at its cap', { color: FRAME.lineStrong })
  await holds(page.locator('#style-pack-pill span'), 'Pill radius\'s value', { 'min-width': '32px', ...type('13px', '600'), 'font-variant-numeric': 'tabular-nums' })

  // ── the pairing menu (the Kit's dropdown, as wide as the font row it opens from) ──
  await page.locator('#style-pack-heading-font').focus()
  await page.keyboard.press('Enter')
  const list = page.locator('#style-pack-pairings ul')
  await expect(list).toBeVisible()
  await holds(list, 'the pairing menu', { 'background-color': FRAME.surface, ...border('1px', 'solid', FRAME.line), ...radius('12px'), 'box-shadow': FRAME.lg, ...padding('6px'), 'row-gap': '1px' })
  expect(Math.round((await list.boundingBox()).width), 'as wide as its font row').toBe(Math.round((await page.locator('#style-pack-heading-font').boundingBox()).width))
  const active = list.locator('[aria-current="true"]')
  await holds(active, 'the pairing in force', { ...padding('7px', '10px'), ...radius('8px'), 'background-color': FRAME.coralTint })
  await holds(active.locator('svg').last(), 'its check', { width: '13px', color: FRAME.coralDeep })
  await holds(list.locator('button:not([aria-current])').first(), 'a pairing', { ...padding('7px', '10px'), ...radius('8px') })
  await holds(active.locator('span span').first(), 'a pairing\'s "Ag"', { ...type('14px'), width: '20px' })
  await holds(active.locator('span span span').first(), 'its heading family', type('12px', '600'))
  await holds(active.locator('span span span').nth(1), 'its body family', type('10px', null, FRAME.inkSoft))
  await page.keyboard.press('Escape')

  // ── Edit pack (S7c) — opened on a preset, so Reset to defaults is drawn ──
  await door(page, 'paper').focus()
  await page.keyboard.press('Enter')
  const dialog = packEditor(page)
  await expect(dialog).toBeVisible()
  await holds(dialog, 'Edit pack', { width: '520px', 'box-sizing': 'content-box', ...padding('28px'), ...radius('16px'), 'background-color': FRAME.surface, 'box-shadow': FRAME.modal, 'row-gap': '20px' })
  await holds(dialog, 'its scrim', { 'background-color': FRAME.scrim }, '::backdrop')
  expect(Math.round((await dialog.boundingBox()).width), 'the 576 the frame draws: 520 inside 28 a side').toBe(576)
  await holds(page.locator('#pack-editor-title'), 'the title', { ...type('22px', '700', FRAME.ink), 'letter-spacing': '-0.22px' })
  expect(await page.locator('#pack-editor-title').evaluate((el) => getComputedStyle(el).fontFamily), 'Bricolage Grotesque').toMatch(/bricolage/i)
  await holds(page.locator('#pack-editor-subtitle'), 'the subtitle', { ...type('13px', null, FRAME.inkSoft), 'line-height': '19.5px' })
  await holds(page.locator('#pack-editor-title').locator('..'), 'title over subtitle', { 'row-gap': '5px' })
  await holds(dialog.getByRole('button', { name: W.close }).locator('svg'), 'the ✕', { width: '16px', height: '16px', 'stroke-width': '1.5px' })
  await holds(dialog.getByRole('button', { name: W.close }), 'the ✕\'s place', { color: FRAME.inkSoft, 'margin-top': '4px' })
  await holds(page.locator('label[for="pack-name"]').locator('..'), 'Pack name\'s label', type('12px', '500', FRAME.inkSoft))
  await holds(page.locator('#pack-name').locator('..'), 'label over field', { 'row-gap': '6px' })
  await holds(page.locator('#pack-name'), 'Pack name', { height: '40px', 'box-sizing': 'content-box', ...border('1px', 'solid', FRAME.line), ...radius('8px'), ...padding('0px', '12px'), ...type('13px'), 'caret-color': FRAME.coral })
  await page.locator('#pack-name').focus()
  await holds(page.locator('#pack-name'), 'Pack name, focused (S7d)', { ...border('1px', 'solid', FRAME.coralText), 'box-shadow': FRAME.focus })
  const rows = dialog.locator('[data-swatch="light-background"]').locator('xpath=../../..')
  await holds(rows, 'the swatch rows', { 'row-gap': '14px' })
  const lightRow = dialog.locator('[data-swatch="light-background"]').locator('xpath=../..')
  await holds(lightRow, 'a mode\'s row', { 'column-gap': '12px' })
  await holds(lightRow.locator('> span'), 'the mode\'s word', { width: '34px', ...type('11px', '600', FRAME.inkSoft) })
  const grid = dialog.locator('[data-swatch="light-background"]').locator('..')
  await holds(grid, 'the seven columns', { 'column-gap': '4px' })
  expect((await grid.evaluate((g) => getComputedStyle(g).gridTemplateColumns)).split(' ').length, 'seven equal columns').toBe(Object.keys(W.roles).length)
  const swatch = dialog.locator('[data-swatch="light-background"]')
  await holds(swatch, 'a swatch\'s column', { 'row-gap': '5px' })
  await holds(swatch.locator('span').first(), 'a swatch', { width: '36px', height: '36px', ...radius('10px'), 'box-shadow': FRAME.swatch })
  await holds(swatch.locator('span').last(), 'a swatch\'s name', { ...type('9.5px', null, FRAME.inkSoft), 'white-space': 'nowrap' })
  await holds(dialog.locator('#pack-scrim-light-label').locator('..').locator('..').locator('> span').first(), 'Image scrim\'s name', type('12px', '500', FRAME.inkSoft))
  await holds(dialog.locator('#pack-scrim-light-label'), 'Image scrim\'s mode word', { width: '34px', ...type('11px', '600', FRAME.inkSoft) })
  await holds(dialog.locator('#pack-scrim-light'), 'Image scrim\'s stepper', { ...border('1px', 'solid', FRAME.line), ...radius('8px'), 'background-color': FRAME.surface })
  const footer = dialog.locator('[data-save-pack]').locator('..')
  await holds(footer, 'the footer', { 'column-gap': '10px' })
  await holds(dialog.getByRole('button', { name: W.reset }), 'Reset to defaults', { height: '38px', ...padding('0px', '12px'), ...type('12px', '500', FRAME.inkSoft), 'background-color': FRAME.clear, ...radius('10px') })
  await holds(dialog.locator('[data-cancel]'), 'Cancel', { height: '38px', ...padding('0px', '16px'), ...type('13px', '500', FRAME.inkSoft), 'background-color': FRAME.clear, ...radius('10px') })
  await holds(dialog.locator('[data-save-pack]'), 'Save pack', { height: '38px', ...padding('0px', '22px'), ...type('13px', '600', FRAME.surface), 'background-color': FRAME.ink, ...radius('10px') })
  const cancel = await dialog.locator('[data-cancel]').boundingBox()
  const reset = await dialog.getByRole('button', { name: W.reset }).boundingBox()
  expect(cancel.x - (reset.x + reset.width), 'Cancel is pushed right').toBeGreaterThan(10)

  // ── the colour picker (S7d), from Accent, with the site's accent offered ──
  await swatchOf(page, 'light', 'accent').focus()
  await page.keyboard.press('Enter')
  const card = page.locator('[data-picker]')
  await expect(card).toBeVisible()
  await holds(card, 'the picker', { width: '206px', 'box-sizing': 'content-box', ...padding('12px'), ...border('1px', 'solid', FRAME.line), ...radius('12px'), 'box-shadow': FRAME.modal, 'row-gap': '10px' })
  const square = page.locator('[data-picker-square]')
  await holds(square, 'the square', { width: '206px', height: '112px', ...radius('8px') })
  await holds(square.locator('span'), 'its thumb', { width: '14px', height: '14px', 'box-sizing': 'content-box', 'border-top-color': FRAME.white, 'box-shadow': FRAME.thumb })
  const hue = page.locator('[data-picker-hue]')
  await holds(hue, 'the hue strip', { height: '12px', ...radius('6px') })
  await holds(hue.locator('span'), 'its thumb', { width: '16px', height: '16px', 'box-sizing': 'content-box', 'border-top-color': FRAME.white, 'box-shadow': FRAME.hueThumb })
  for (const thumb of [square.locator('span'), hue.locator('span')]) await holds(thumb, 'a thumb\'s white ring', { 'border-top-width': snapped(2.5), 'border-top-style': 'solid' })
  const site = page.locator('[data-from-site]')
  await holds(site.locator('..'), '"From your site"', { 'column-gap': '7px' })
  await holds(site.locator('..').locator('span'), 'its words', type('10px', null, FRAME.inkSoft))
  await holds(site, 'its dot', { width: '16px', height: '16px' })
  const hexRow = page.locator('#pack-picker-hex').locator('../..')
  await holds(hexRow, 'the hex row', { ...border('1px', 'solid', FRAME.line, ['top']), 'padding-top': '10px', 'column-gap': '7px' })
  await holds(hexRow.locator('> span'), 'its swatch', { width: '22px', height: '22px', ...radius('6px'), 'box-shadow': FRAME.hairline })
  await holds(page.locator('#pack-picker-hex'), 'the hex field', { height: '30px', 'box-sizing': 'content-box', ...border('1px', 'solid', FRAME.coralText), ...radius('8px'), ...padding('0px', '9px'), ...type('12px') })
  expect(await page.locator('#pack-picker-hex').evaluate((el) => getComputedStyle(el).fontFamily), 'mono').toMatch(/mono/i)
  const paste = page.getByRole('button', { name: W.paste })
  await holds(paste, 'Paste', { width: '30px', height: '30px', 'box-sizing': 'content-box', ...radius('8px'), ...border('1px', 'solid', FRAME.line), 'background-color': FRAME.surface })
  await holds(paste.locator('svg'), 'its clipboard', { width: '13px', 'stroke-width': '1.5px', color: FRAME.inkSoft })
  await page.keyboard.press('Escape')

  // ── the warning (the Kit's notice banner) and a failing swatch's glyph ──
  await typeHex(page, 'light', 'text', '#DDDDDD')
  const banner = page.locator('[data-pack-warning] > div')
  await holds(banner, 'the warning', { ...radius('10px'), ...padding('11px', '13px'), ...type('12.5px'), 'line-height': '18.75px' })
  const glyph = swatchOf(page, 'light', 'text').locator('[data-hard]')
  await holds(glyph, 'a failing swatch\'s glyph', { width: '15px', height: '15px', 'box-sizing': 'content-box', ...border('1px', 'solid', FRAME.lineStrong), 'background-color': FRAME.surface })
  const at = await inset(glyph, swatchOf(page, 'light', 'text').locator('span').first())
  expect([at.top, at.right], 'at the swatch\'s top-right, as S7a\'s cells carry their pencils').toEqual([4, 4])
  await page.keyboard.press('Escape')
  await expect(packEditor(page)).toHaveCount(0)

  // ── New pack (S7d): its title, its subtitle and its name refusal ──
  await page.locator('#style-pack-new').focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('#pack-editor-title')).toHaveText(W.newTitle)
  await holds(page.locator('#pack-editor-title'), 'New pack\'s title', type('22px', '700'))
  await savePack(page)
  await holds(page.locator('#pack-name-error'), 'the name\'s refusal', type('11px'))
  await expect(page.getByRole('button', { name: W.reset })).toHaveCount(0)
})
})

// ── Story 6.6 — auto-branding seeds the pack (FR-E5; the "From your site" row, S4a's sixth dot; R-240, R-241, R-242) ─────

/** S2c's words, read from the app (R-170): the row's button is S2c's own "Use your brand" */
const BRAND = (await import(new URL('../../apps/web/lib/probe-rule.ts', import.meta.url).href)).BRAND_COPY
/** the harness site's stored accent — the fixture's own, Paper's orange (`harness/editor/layout.tsx`'s `siteAccent`) */
const siteAccent = () => EDIT.hexOf(LIB.orbitWeekly.site().accent_color)
const brandButton = (page) => page.locator('#style-pack-brand')
/** S4a's card dots, as drawn: the `Dots` row between the card's names and its Change */
const cardDots = (page) => page.locator('[data-style-pack-card] > span[aria-hidden] > span')

test('6.6 · From your site on Tangerine: a press is ONE edit — the canvas\'s light --accent becomes the site colour with no pill, "Changed Tangerine.", Edit pack shows the seeded swatches; a second press journals nothing and says so; ⌘Z puts Tangerine\'s back', async ({ page }) => {
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-site': 'members-off', 'x-inflozo-harness-pack': 'tangerine' })
  await open(page)
  const tangerine = recordOf('tangerine')
  const accent = siteAccent()
  const seeded = EDIT.brandSeed(tangerine, accent)
  expect(accent, 'the control: the site colour is not Tangerine\'s, so a press moves the canvas').not.toBe(tangerine.light.accent.toUpperCase())
  expect((await tokenOf(page, '--accent')).toUpperCase(), 'the control: the canvas wears Tangerine').toBe(tangerine.light.accent.toUpperCase())
  await intoList(page)
  // the row: S7a's name, the site's dot, S2c's own button — the first row of the rows block, above Heading font
  const row = page.locator('[data-style-pack-brand]')
  expect(await page.locator('[data-style-pack-rows] > *').first().evaluate((el) => el.hasAttribute('data-style-pack-brand')), 'the first row').toBe(true)
  await expect(row.locator('#style-pack-brand-label')).toHaveText(W.fromSite)
  await expect(brandButton(page)).toHaveText(BRAND.use)
  await expect(brandButton(page)).toHaveAccessibleName(BRAND.use)
  await expect(brandButton(page), 'which colour it is, said with it').toHaveAccessibleDescription(`${W.fromSite}, ${accent}`)
  expect(await row.locator('[data-site-dot]').evaluate((d) => getComputedStyle(d).backgroundColor)).toBe(rgb(accent))
  // reached by Tab from the list, never a pointer
  await tabOnto(page, brandButton(page))
  await expect(undoArrow(page), 'the control: nothing to undo yet').toHaveAttribute('aria-disabled', 'true')
  const before = (await held(page)).entries
  await timeTransitions(page)
  await page.keyboard.press('Enter')
  // one edit: the canvas restyles in place, with no pill (a switch's alone), and says the pack once landed
  await expect(page.locator('#editor-said')).toHaveText(W.changed(tangerine.name))
  await expect.poll(() => tokenOf(page, '--accent')).toBe(seeded.light.accent)
  expect(seeded.light.accent, 'light is the site colour exactly').toBe(accent)
  const [run, ...more] = await timed(page)
  expect(more, 'one edit, one restyle').toEqual([])
  expect(run.pill, 'an edit is no switch: no "Trying on…"').toBe(false)
  await expect(page.locator('[data-pack-pill]')).toHaveCount(0)
  expect(await wears(page), 'restyled in place: the same document').toBe('tangerine')
  await expect.poll(async () => (await held(page)).entries, 'one entry journaled').toBe(before + 1)
  await expect.poll(async () => (await held(page)).packs.tangerine?.light?.accent, 'the record is the seeded one, on this device').toBe(accent)
  // the Current card and Tangerine's cell wear it
  expect(await accentDot(page.locator('[data-style-pack-current]'))).toBe(rgb(accent))
  // a second press changes nothing: it journals nothing and says so
  await expect(brandButton(page)).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.locator('#editor-said')).toHaveText(W.wearsBrand(tangerine.name))
  expect((await held(page)).entries, 'a press that changes nothing journals nothing').toBe(before + 1)
  // Edit pack shows the seeded values in its swatches (S7c), each an ordinary colour — and no warning (the seed reads)
  await tabOnto(page, door(page, 'tangerine'), true)
  await page.keyboard.press('Enter')
  await expect(packEditor(page)).toBeVisible()
  for (const mode of ['light', 'dark']) {
    for (const role of ['accent', 'onAccent']) {
      await expect(swatchOf(page, mode, role)).toHaveAccessibleName(W.swatch(W.roles[role], W.modes[mode], seeded[mode][role], false))
    }
  }
  await expect(page.locator('[data-pack-warning]'), 'a seed raises no warning on its own').toHaveCount(0)
  await page.keyboard.press('Escape')
  await expect(packEditor(page)).toHaveCount(0)
  // ⌘Z: one undo puts Tangerine's own accent back, and that was the only edit
  await page.keyboard.press('ControlOrMeta+z')
  await expect.poll(() => tokenOf(page, '--accent')).toBe(tangerine.light.accent)
  await expect(undoArrow(page), 'the seed was one edit').toHaveAttribute('aria-disabled', 'true')
})

test('6.6 · no site colour, no row: the list has no "From your site" and S4a\'s card keeps the pack\'s dots; with one, the card draws the sixth — the site\'s, after the pack\'s', async ({ page }) => {
  await open(page)
  const own = await cardDots(page).count()
  expect(own, 'the control: the card draws the pack\'s dots').toBeGreaterThan(0)
  await intoList(page)
  await expect(page.locator('[data-style-pack-brand]')).toHaveCount(0)
  await expect(brandButton(page)).toHaveCount(0)
  await expect(page.locator('[data-style-pack-roster]')).not.toContainText(W.fromSite)
  // a linked site with a colour: S4a's sixth dot, the site's, as S4a draws the others (16px, the hairline)
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-site': 'members-off' })
  await open(page)
  await expect(cardDots(page)).toHaveCount(own + 1)
  const sixth = cardDots(page).last()
  expect(await sixth.evaluate((d) => getComputedStyle(d).backgroundColor)).toBe(rgb(siteAccent()))
  const [last, first] = await Promise.all([sixth, cardDots(page).first()].map((d) => d.evaluate((el) => { const cs = getComputedStyle(el); return [cs.width, cs.height, cs.boxShadow] })))
  expect(last, 'drawn as the card\'s other dots').toEqual(first)
})

test('6.6 · reading along (R-192): the From your site row is greyed with the other rows — disabled, and no tab stop', async ({ page }) => {
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-lock': 'reader', 'x-inflozo-harness-site': 'members-off' })
  await open(page)
  await expect(page.locator('#editor-add-section'), 'the control: this window really is reading along').toBeDisabled()
  await page.locator('#style-pack-change').focus()
  await page.keyboard.press('Enter')
  await expect(brandButton(page)).toBeVisible()
  await expect(brandButton(page)).toBeDisabled()
  // greyed as the rows around it are: the panel's own dim while reading along
  await expect(page.locator('#editor-controls')).toHaveAttribute('data-readonly', '')
  expect(await page.locator('#editor-controls').evaluate((el) => Number(getComputedStyle(el).opacity))).toBeLessThan(1)
  // and no stop: Tab passes the whole roster by, the row included
  expect(await page.locator('[data-style-pack-roster]').evaluate((root) =>
    [...root.querySelectorAll('a[href], button, input, [tabindex]')].filter((el) => el.tabIndex >= 0 && !el.matches(':disabled') && el.checkVisibility()).length)).toBe(0)
  await expect(undoArrow(page)).toHaveAttribute('aria-disabled', 'true')
})

test.describe('R-242 — "From your site", built from the drawings, at the frames\' own 1440', () => {
test.use({ viewport: { width: 1440, height: 900 } })

test('R-242 · the From your site row matches the "Built from" table, value for value', async ({ page }) => {
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-site': 'members-off' })
  await open(page)
  expect(page.viewportSize().width, 'the table is S7a\'s, S4a\'s and S7d\'s, drawn at 1440').toBe(1440)
  await intoList(page)
  const row = page.locator('[data-style-pack-brand]')
  // ITS PLACE — S7a's rows block: the first row, above Heading font, 6px from the next
  expect(await page.locator('[data-style-pack-rows] > *').first().evaluate((el) => el.hasAttribute('data-style-pack-brand'))).toBe(true)
  const [box, next] = await Promise.all([row.boundingBox(), page.locator('#style-pack-heading-font').boundingBox()])
  expect(Math.round(next.y - (box.y + box.height)), '6px from the next row').toBe(6)
  // ITS NAME — S7a's row names, Pill radius's: 11.5px, medium, ink-soft, 4px above its control — and held equal to Pill
  // radius's own name, computed, so the two cannot drift apart
  const name = { ...type('11.5px', '500', FRAME.inkSoft), 'line-height': await page.locator('#style-pack-pill-label').evaluate((el) => getComputedStyle(el).lineHeight) }
  await holds(page.locator('#style-pack-brand-label'), 'its name', name)
  await holds(page.locator('#style-pack-pill-label'), 'Pill radius\'s name, the row it is built from', name)
  await holds(row, 'name over control', { 'row-gap': '4px', 'align-items': 'flex-start' })
  // THE SITE'S COLOUR — S4a's card dots and S7d's "From your site" dot: a 16px circle with the Kit's hairline
  const dot = row.locator('[data-site-dot]')
  await holds(dot, 'the site\'s dot', { width: '16px', height: '16px', 'box-shadow': FRAME.hairline, 'background-color': rgb(siteAccent()) })
  expect(parseFloat(await dot.evaluate((el) => getComputedStyle(el).borderTopLeftRadius)), 'a circle').toBeGreaterThanOrEqual(8)
  // USE YOUR BRAND — the Kit's 32px secondary button, medium as S4a's Change, 7px after the dot (S7d's spacing)
  await holds(dot.locator('..'), 'the dot and the button', { 'column-gap': '7px', 'align-items': 'center' })
  await holds(brandButton(page), 'Use your brand', {
    height: '32px', ...padding('0px', '13px'), ...type('12px', '500', FRAME.ink), ...border('1px', 'solid', FRAME.line), ...radius('10px'), 'background-color': FRAME.surface,
  })
  // sized to its words, never stretched to the panel
  // (its words and padding, `scrollWidth`, inside its 1px border)
  const [button, words] = await Promise.all([brandButton(page).boundingBox(), brandButton(page).evaluate((b) => b.scrollWidth + 2)])
  expect(Math.round(button.width), 'sized to its words').toBe(words)
  expect(button.width).toBeLessThan(box.width - 16 - 7)
})
})

// ── R-147's card ────────────────────────────────────────────────────────────────────────────────────────────────

test('R-147: ? opens the card, it lists exactly the keys that work, and Esc returns focus', async ({ page }) => {
  await open(page)
  const sheet = page.locator('dialog[data-shortcuts-sheet]')
  await page.locator('section[aria-label="Canvas"]').focus()
  await page.keyboard.press('?')
  await expect(sheet).toBeVisible()
  await expect(page.locator('dialog[open] [data-cancel]')).toBeFocused()

  const listed = await page.locator('[data-shortcut-row]').evaluateAll((els) => els.map((e) => e.dataset.shortcutRow))
  expect(listed.length).toBeGreaterThan(0)
  const chips = await page.locator('[data-shortcut-row] span span').allInnerTexts()
  // ⌘K joined this list at Story 5.10, which built the Section Picker it presses, `[` `]` at Story 5.11, which
  // built the design ring they cycle, ⇧R at Story 5.12, which built Site Remix, P at Story 5.15, which built
  // Preview, and ⌘⏎ at Story 7.18a, which built Ship it (R-145: a shortcut arrives with the action it drives) — the map is
  // complete, so the card lists every row of it
  for (const live of ['⌘K', '[', ']', '⇧R', 'P', '⌘⏎', 'L', '.', '⌘D', 'Del', '⌘Z', '⇧⌘Z', '⌘S', 'Esc', '?']) {
    expect(chips, `${live} works and must be listed`).toContain(live)
  }
  await expect(sheet).not.toContainText(/not yet|coming|soon|unavailable/i)

  await page.keyboard.press('Escape')
  await expect(sheet).toBeHidden()
  expect(await focused(page), 'the platform returns focus to where it was').toBe('SECTION[Canvas]')
})

test('R-145: no key is owed any more — every row of the map is bound and on the card (⌘⏎ was the last, Story 7.18a)', async ({ page }) => {
  // the map itself says so (`keymap.test.ts` holds it too), and the card drawn from it lists exactly that many rows
  expect(KEYS.KEYMAP.filter((b) => b.story !== undefined).map((b) => b.action)).toEqual([])
  await open(page)
  await page.locator('section[aria-label="Canvas"]').focus()
  await page.keyboard.press('?')
  await expect(page.locator('dialog[data-shortcuts-sheet]')).toBeVisible()
  await expect(page.locator('[data-shortcut-row]')).toHaveCount(KEYS.KEYMAP.length)
  await page.keyboard.press('Escape')
})

/* ── Story 5.14 — View as (FR-D16, S4a, S4d) ───────────────────────────────────────────────────────────────────────
   The harness has no database, so the looked-at record's write is REFUSED here — the matrix's "Save refused" row, on
   every commit: the session's record stands, the canvas is unaffected, and nothing is said about it. */

test('View as: Tab reaches it, Enter opens S4d\'s menu, ↓ moves, Enter picks — the canvas repaints and says so — and Esc gives focus back', async ({ page }) => {
  // the matrix's "Save refused" row is read below: listened for from the start, so the write made on open is heard too
  const refused = []
  page.on('console', (m) => { if (m.type() === 'warning' && /looked-at record was not saved/.test(m.text())) refused.push(m.text()) })
  const canvas = await open(page)
  // Tab reaches it — within as many presses as the bar has stops, counted off the page
  const bar = await stopsIn(page, 'header')
  for (let n = 0; n < bar && (await focused(page)) !== 'BUTTON#editor-view-as'; n++) await page.keyboard.press('Tab')
  expect(await focused(page), 'View as is in the tab order, in the bar').toBe('BUTTON#editor-view-as')
  // R-170: the logged-out visitor is "Logged out user" on the button, as in the menu
  expect(await viewAsOf(page)).toBe('Logged out user')
  // R-169: this canvas has been looked at as one visitor, so the menu dots the other two — and nothing is in the bar
  await expect(page.locator('#editor-view-as-marker')).toHaveCount(0)
  expect(await dotted(page)).toEqual(['free', 'paid'])
  const signedOut = await canvas.locator('#canvas').innerHTML()
  // the record made on open has been written and refused (the harness has no database) before the pick below, so the
  // refusal counted after the pick is the pick's own — the one write chain lands them in order
  await expect.poll(() => refused.length, { message: 'the write made on open is refused and logged' }).toBeGreaterThan(0)
  const beforePick = refused.length

  // Enter opens S4d's menu, and focus steps onto its CHECKED row (R-171: both bar menus open on it) — here the first
  await page.keyboard.press('Enter')
  const menu = page.locator('#editor-view-as-menu')
  await expect(menu).toBeVisible()
  await expect(menu.locator('[data-visitor]')).toHaveCount(3)
  await expect(page.locator('#editor-view-as')).toHaveAttribute('aria-expanded', 'true')
  await expect(menu.locator('[data-visitor]').first()).toBeFocused()
  // ↓ moves to the next row
  await page.keyboard.press('ArrowDown')
  const second = await menu.locator('[data-visitor]').nth(1).getAttribute('data-visitor')
  await expect(menu.locator('[data-visitor]').nth(1)).toBeFocused()

  // Enter picks it: the menu closes, focus is back on the trigger, the canvas has REPAINTED as that visitor and the
  // choice is announced through the editor's one live region
  await page.keyboard.press('Enter')
  await expect(menu).toBeHidden()
  expect(await focused(page)).toBe('BUTTON#editor-view-as')
  expect(await viewAsOf(page)).toBe('Free member')
  expect(second).toBe('free')
  expect(await said(page)).toMatch(/previewing a free member/i)
  expect(await canvas.locator('#canvas').innerHTML(), 'a members-aware section re-renders for a signed-in visitor').not.toBe(signedOut)
  expect(await dotted(page), 'one visitor is left to look at').toEqual(['paid'])
  // THE MATRIX'S "SAVE REFUSED" ROW: the harness has no database, so every write of the record is refused — and that is
  // LOGGED, never said, while the session's record stands (the dots above) and the canvas is unaffected (the repaint)
  await expect.poll(() => refused.length, { message: 'the pick\'s refused write is logged' }).toBeGreaterThan(beforePick)
  expect(await said(page), 'a refused record is never said').toMatch(/previewing a free member/i)
  expect(await dotted(page), 'the session\'s record stands after the refusal').toEqual(['paid'])

  // Esc closes the menu and focus returns to the trigger, with the visitor where it was — and while it is open, the one
  // row left carries R-169's dot, drawn, with its word in the row for a screen reader
  await page.keyboard.press('Enter')
  await expect(menu).toBeVisible()
  await expect(menu.locator('[data-visitor="paid"] [data-not-viewed]')).toBeVisible()
  await expect(menu.locator('[data-visitor="paid"]')).toContainText('Not viewed')
  await page.keyboard.press('Escape')
  await expect(menu).toBeHidden()
  expect(await focused(page)).toBe('BUTTON#editor-view-as')
  expect(await viewAsOf(page)).toBe('Free member')

  // and back to the logged out user: the list opens on its checked row, Free (R-171), ↑ steps to the first, Enter
  // picks it — byte for byte the signed-out render it started as
  await page.keyboard.press('Enter')
  await expect(menu.locator('[data-visitor="free"]')).toBeFocused()
  await page.keyboard.press('ArrowUp')
  await expect(menu.locator('[data-visitor="anonymous"]')).toBeFocused()
  await page.keyboard.press('Enter')
  expect(await viewAsOf(page)).toBe('Logged out user')
  expect(await canvas.locator('#canvas').innerHTML()).toBe(signedOut)
})

test('R-167: an edit brings the other visitors\' dots back, and so does the undo of it', async ({ page }) => {
  await open(page)
  const pick = async (visitor) => {
    await page.locator('#editor-view-as').focus()
    await page.keyboard.press('Enter')
    // `openMenu` focuses the current row a frame after opening — wait for it, or it takes the focus back
    await expect(page.locator('#editor-view-as-menu [aria-current="true"]')).toBeFocused()
    await page.locator(`#editor-view-as-menu [data-visitor="${visitor}"]`).focus()
    await page.keyboard.press('Enter')
    await expect(page.locator('#editor-view-as-menu')).toBeHidden()
  }
  await pick('free')
  await pick('paid')
  expect(await dotted(page), 'all three looked at').toEqual([])
  const { page: own } = await rows(page)
  await select(page, own[0])
  await page.keyboard.press('Delete')
  // R-210: View as's record follows the canvas a frame later — the check waits for it, and checks nothing different
  await expect.poll(() => dotted(page), { message: 'an edit leaves the page viewed only as the visitor on screen' }).toEqual(['anonymous', 'free'])
  await pick('anonymous')
  await pick('free')
  expect(await dotted(page)).toEqual([])
  // undo is a change too: `restore()` calls `afterChange`, and nothing else checked that it does (review, 2026-09-21)
  await page.locator('section[aria-label="Canvas"]').focus()
  await page.keyboard.press('ControlOrMeta+z')
  await expect.poll(() => dotted(page), { message: 'an undo is a change' }).toEqual(['anonymous', 'paid'])
})

test('no key binds View as: every single key leaves the visitor where it was (FR-D11 — R-145\'s table gains no row)', async ({ page }) => {
  await open(page)
  const was = await viewAsOf(page)
  // every printable character and the named keys a single-key shortcut could hide behind — the character range is
  // the list, never the map's own keys, so a binding added to the map later is pressed here too
  const keys = [...[...Array(94).keys()].map((n) => String.fromCharCode(33 + n)), 'Space', 'Enter', 'Delete', 'Backspace']
  for (const key of keys) {
    await page.locator('section[aria-label="Canvas"]').focus()
    await page.keyboard.press(key)
    // a key that opens a dialog (⇧R's confirm, ?'s card) is closed again, so the next key reaches the shell — and so is
    // Preview, which `p` enters since Story 5.15 and Esc leaves
    if ((await page.locator('dialog[open]').count()) > 0 || (await page.locator('#editor-preview-bar').count()) > 0) await page.keyboard.press('Escape')
    expect(await viewAsOf(page), `${key} changed the visitor`).toBe(was)
    expect(await said(page), `${key} announced a visitor`).not.toMatch(/The canvas is previewing/)
  }
  await expect(page.locator('#editor-view-as-menu')).toBeHidden()
  // and the `?` card, which lists exactly the keys that work (R-145), has no row for it
  await page.locator('section[aria-label="Canvas"]').focus()
  await page.keyboard.press('?')
  const sheet = page.locator('dialog[open][data-shortcuts-sheet]')
  await expect(sheet).toBeVisible()
  await expect(sheet).not.toContainText(/view as|preview as|visitor/i)
  await page.keyboard.press('Escape')
})

/* ── Story 5.10 — ⌘K and the Section Picker (FR-D11, FR-D12, `EXPERIENCE.md:502`) ───────────────────────────────
   Four requirements in one walk: ⌘K opens it, the arrows cross the grid, Enter places, Esc closes and focus
   returns to the invoking position. The dialog is native, so the last two are the platform's — which is exactly
   why they are asserted rather than assumed. */

const picker = (page) => page.locator('dialog[open][aria-label="Add a section"]')

/* WHERE it lands, not only THAT it lands (review, 2026-09-20): every other placement check compares lengths, so an
   insert that always appended would have passed them all. FR-D12: a section lands where it was invoked. */
test('a section added with ⌘K from a selected section lands directly after it, not at the end', async ({ page }) => {
  await open(page)
  const own = (await rows(page)).page
  expect(own.length, 'the control: there is a section AFTER the first, so "after it" and "at the end" differ').toBeGreaterThan(1)
  await page.locator(`[data-layer-row="${own[0]}"]`).focus()
  await page.keyboard.press('Enter')
  await chosen(page, own[0])
  await page.locator('section[aria-label="Canvas"]').focus()
  await page.keyboard.press('ControlOrMeta+k')
  await expect(picker(page)).toBeVisible()
  // a canvas design, never a site-wide one: that one goes to the Site-wide group wherever it was invoked (R-152)
  await picker(page).locator('[data-cell]:not([aria-label*="Site-wide"])').first().focus()
  await page.keyboard.press('Enter')
  await expect(picker(page)).toHaveCount(0)
  // R-210: Layers follows the canvas a frame later — the check waits for it, and checks nothing different
  await expect.poll(async () => (await rows(page)).page).toHaveLength(own.length + 1)
  const after = (await rows(page)).page
  expect(after[0]).toBe(own[0])
  expect(own, 'the new row is the second, directly under the one it was invoked from').not.toContain(after[1])
  expect(after.slice(2)).toEqual(own.slice(1))
  await page.keyboard.press('ControlOrMeta+z')
  await expect.poll(async () => (await rows(page)).page).toEqual(own)
})

test('⌘K opens the Section Picker, the arrows cross the grid, Enter places and Esc returns focus', async ({ page }) => {
  await open(page)
  const before = (await rows(page)).all.length
  await page.locator('section[aria-label="Canvas"]').focus()
  await page.keyboard.press('ControlOrMeta+k')
  await expect(picker(page)).toBeVisible()

  // the rail lists only categories this canvas can take, each with its own count, under an `All sections` row that carries what is offered here (R-154)
  const rail = picker(page).locator('[role="radiogroup"] [role="radio"]')
  expect(await rail.count(), 'the picker must offer at least one category on Home').toBeGreaterThan(0)
  // the owner's test of 2026-09-20: the rail's first row is "All sections" with its own derived count, and the
  // heading under it is `CATEGORIES` — S5a's `ALL CATEGORIES` is that row's job now
  await expect(picker(page)).toContainText('CATEGORIES')
  await expect(picker(page)).not.toContainText('ALL CATEGORIES')
  await expect(picker(page).locator('[role="radio"]').first()).toContainText('All sections')
  // and the pack left the meta line with it
  await expect(picker(page)).not.toContainText(/shown in your pack/i)
  // R-150: the rail footer's Free only switch is NOT built — absent, never greyed
  await expect(picker(page)).not.toContainText(/free only/i)

  // the grid's one Tab stop, then the arrows. Since the owner's test of 2026-09-20 the grid is a REAL grid of
  // four columns, which runs ACROSS its rows in DOM order — so the neighbouring card is one step RIGHT, and one
  // step DOWN is a whole row. A SITE-WIDE card is deliberately not the one walked from — picking one REPLACES the
  // site's header rather than adding a section (R-152), which is its own assertion below.
  const cells = picker(page).locator('[data-cell]:not([aria-label*="Site-wide"])')
  const total = await cells.count()
  expect(total, 'the grid must draw at least two page cards to walk between').toBeGreaterThan(1)
  await cells.first().focus()
  const first = await page.evaluate(() => document.activeElement?.dataset.design)
  await page.keyboard.press('ArrowRight')
  const second = await page.evaluate(() => document.activeElement?.dataset.design)
  expect(second, 'ArrowRight moves to the next card').not.toBe(first)
  await page.keyboard.press('ArrowLeft')
  expect(await page.evaluate(() => document.activeElement?.dataset.design)).toBe(first)
  // and ↓ is the other axis: a whole row of the grid, which on a short library is the last card it holds
  await page.keyboard.press('ArrowDown')
  expect(await page.evaluate(() => document.activeElement?.dataset.design), 'ArrowDown crosses a row').not.toBe(first)
  await cells.first().focus()

  // Enter places: one section more, the picker closed behind it, and the placement announced politely
  await page.keyboard.press('Enter')
  await expect(picker(page)).toHaveCount(0)
  // R-210: Layers follows the canvas a frame later — each check waits for it, and checks nothing different
  await expect.poll(async () => (await rows(page)).all).toHaveLength(before + 1)
  expect(await said(page)).toMatch(/added/)

  // and one ⌘Z puts it back — one gesture, one edit, one undo step (AD-15, AD-16)
  await page.keyboard.press('ControlOrMeta+z')
  await expect.poll(async () => (await rows(page)).all).toHaveLength(before)

  // Esc closes and the platform returns focus to whatever opened it
  await page.locator('section[aria-label="Canvas"]').focus()
  await page.keyboard.press('ControlOrMeta+k')
  await expect(picker(page)).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(picker(page)).toHaveCount(0)
  expect(await focused(page), 'focus returns to the invoking position').toBe('SECTION[Canvas]')
  expect((await rows(page)).all).toHaveLength(before)
})

test('R-152: a site-wide card carries the globe, and a second one REPLACES the first in one ⌘Z-able edit', async ({ page }) => {
  await open(page)
  const before = await rows(page)
  await page.locator('#editor-add-section').focus()
  await page.keyboard.press('Enter')
  await expect(picker(page)).toBeVisible()
  const card = picker(page).locator('[data-cell][aria-label*="Site-wide"]').first()
  // the words are one string: the globe's hover title IS the card's accessible name (R-152)
  const words = 'Site-wide — shows on every template'
  expect(await card.getAttribute('aria-label')).toContain(words)
  await expect(picker(page).locator(`[title="${words}"]`).first()).toBeAttached()
  // and in the owner's own words there is no sentence, toast or banner about it anywhere
  await expect(picker(page)).not.toContainText(/shows on every template\./)

  await card.focus()
  await page.keyboard.press('Enter')
  await expect(picker(page)).toHaveCount(0)
  // R-210: Layers follows the canvas a frame later — each check waits for it, and checks nothing different
  await expect.poll(async () => (await rows(page)).site).not.toEqual(before.site)
  const after = await rows(page)
  expect(after.site, 'one header replaces the other — the site never gains a second').toHaveLength(before.site.length)
  expect(after.site).not.toEqual(before.site)
  expect(await said(page)).toMatch(/Site-wide group/)
  await page.keyboard.press('ControlOrMeta+z')
  await expect.poll(async () => (await rows(page)).site).toEqual(before.site)
})

test('⌘K with the caret in a field does NOT open the picker — it is the link mark there', async ({ page }) => {
  await open(page)
  const { page: own } = await rows(page)
  await select(page, own[0])
  await openEveryGroup(page)
  // the panel's own rich Text Area runs the same controller the canvas does (`lib/inline.ts`)
  const field = page.locator('#editor-controls [contenteditable="true"], #editor-controls textarea, #editor-controls input[type="text"]').first()
  await field.focus()
  await page.keyboard.press('ControlOrMeta+k')
  await expect(page.locator('dialog[open]')).toHaveCount(0)
  // and a contenteditable IN THE CANVAS DOCUMENT, which is where the caret usually is
  await caretIntoCanvas(page)
  await page.keyboard.press('ControlOrMeta+k')
  await expect(page.locator('dialog[open]')).toHaveCount(0)
})

// ── keyboard completeness: every drag has a keyboard path, and the toolbar is reachable ─────────────────────────

test("the picker is KEPT once opened, so a second ⌘K shows the pictures already drawn (the owner's ruling of 2026-09-20)", async ({ page }) => {
  await open(page)
  // nothing is carried by an editor that has never opened it
  expect(await page.locator('dialog[aria-label="Add a section"]').count(), 'a resting editor holds no picker at all').toBe(0)

  await page.locator('section[aria-label="Canvas"]').focus()
  await page.keyboard.press('ControlOrMeta+k')
  await expect(picker(page)).toBeVisible()
  await expect.poll(() => page.locator('dialog[aria-label="Add a section"] iframe').count()).toBeGreaterThan(0)
  // THE PICTURES ARE DRAWN BEFORE THE PICKER CLOSES — the claim is about pictures ALREADY drawn. Pressing Esc while a
  // frame is still loading (a cold `next dev` compiles the preview route on its first request) left the second open
  // reading 0 of 7 painted: in CI on 7a421892 and again on a cold harness, Story 5.16's Dev, 2026-09-22
  await expect.poll(() => page.evaluate(() => [...document.querySelectorAll('dialog[aria-label="Add a section"] iframe')]
    .every((f) => (f.contentDocument?.getElementById('canvas')?.children.length ?? 0) > 0)), { timeout: 30_000 }).toBe(true)
  // mark the frames that exist now; if the picker is thrown away the marks go with them
  const drawn = await page.evaluate(() => {
    const frames = [...document.querySelectorAll('dialog[aria-label="Add a section"] iframe')]
    frames.forEach((f, n) => { f.dataset.keptMark = String(n) })
    return frames.length
  })

  await page.keyboard.press('Escape')
  await expect(picker(page)).toHaveCount(0)
  // closed, but KEPT: the dialog is still in the tree, hidden, with its frames alive
  expect(await page.locator('dialog[aria-label="Add a section"]').count(), 'the picker is kept after it closes').toBe(1)

  await page.locator('section[aria-label="Canvas"]').focus()
  await page.keyboard.press('ControlOrMeta+k')
  await expect(picker(page)).toBeVisible()
  const kept = await page.evaluate(() => {
    const frames = [...document.querySelectorAll('dialog[aria-label="Add a section"] iframe')]
    return {
      marked: frames.filter((f) => f.dataset.keptMark !== undefined).length,
      // and they are still PAINTED — the second open draws nothing again (the marked ones: a card scrolled near later
      // may add a frame of its own)
      painted: frames.filter((f) => f.dataset.keptMark !== undefined && (f.contentDocument?.getElementById('canvas')?.children.length ?? 0) > 0).length,
    }
  })
  expect(kept.marked, 'every preview frame survived the close — none was re-created').toBe(drawn)
  expect(kept.painted, 'and every one is still drawn, so the second open waits for nothing').toBe(drawn)
})

test("choosing a Layers row scrolls the canvas to that section, with air above it (the owner's ruling of 2026-09-20)", async ({ page }) => {
  await open(page)
  const all = (await rows(page)).all
  const GAP = 24

  const scrollY = () => page.evaluate(() => document.querySelector('section[aria-label="Canvas"] iframe').contentWindow.scrollY)
  /** How far the section of a given row sits below the canvas's top edge, right now. The scroll is SMOOTH, so every
   *  assertion POLLS this rather than reading it once — a value read mid-animation is not the resting one. */
  const topOf = (key) => page.evaluate((k) => {
    const f = document.querySelector('section[aria-label="Canvas"] iframe')
    const n = [...document.querySelectorAll('[data-layer-row]')].findIndex((r) => r.dataset.layerRow === k)
    const root = f.contentDocument.querySelectorAll('#canvas > *')[n]
    return root ? Math.round(root.getBoundingClientRect().top) : null
  }, key)

  // BOTH ENDS OF THE WALK ARE DERIVED, and each exclusion is a real case rather than a fixture quirk. A STICKY
  // section (a site-wide header) travels with the viewport, so it is in view wherever the page is and the reveal
  // leaves it alone. A section near the document's END cannot be brought to the top at all — the browser runs out
  // of scroll and clamps — so asserting the gap on it would assert the wrong thing.
  const walk = await page.evaluate((keys) => {
    const f = document.querySelector('section[aria-label="Canvas"] iframe')
    const d = f.contentDocument.documentElement
    const room = d.scrollHeight - d.clientHeight
    const bodies = f.contentDocument.querySelectorAll('#canvas > *')
    const list = [...document.querySelectorAll('[data-layer-row]')].map((r) => r.dataset.layerRow)
    let near = null
    let far = null
    let sticky = null
    keys.forEach((k) => {
      const root = bodies[list.indexOf(k)]
      if (!root) return
      if (['sticky', 'fixed'].includes(f.contentWindow.getComputedStyle(root).position)) { sticky ??= k; return }
      const top = root.getBoundingClientRect().top + f.contentWindow.scrollY
      if (top + 24 <= room) { near ??= k; far = k }
    })
    return { near, far, sticky, room }
  }, all)
  expect(walk.room, 'the fixture canvas must be taller than its viewport for this to mean anything').toBeGreaterThan(0)
  expect(walk.far, 'the fixture must hold a section below the fold that is not at the very end').not.toBeNull()
  expect(walk.near, 'and one above it to come back to').not.toBeNull()
  expect(walk.far).not.toBe(walk.near)

  expect(await scrollY()).toBe(0)
  await select(page, walk.far)
  await expect.poll(scrollY, { message: 'the canvas scrolled to the chosen section' }).toBeGreaterThan(0)
  // THE WHOLE OF THE RULING, IN ONE NUMBER: it comes to rest exactly that much below the top edge — in view, and
  // not against it
  await expect.poll(() => topOf(walk.far), { message: 'the chosen section settles a little below the top edge' }).toBe(GAP)

  // and back up, so the reveal is a real scroll rather than a one-way trip
  await select(page, walk.near)
  await expect.poll(() => topOf(walk.near)).toBe(GAP)

  // a STICKY section is already in view wherever the page is, so choosing it moves nothing at all
  if (walk.sticky) {
    const before = await scrollY()
    await select(page, walk.sticky)
    await page.waitForTimeout(600)
    expect(await scrollY(), 'a sticky section is in view by construction — the reveal must not nudge the page').toBe(before)
  }
})

test('the Layers row answers ⌥↑ / ⌥↓, and the move is announced in its own words', async ({ page }) => {
  await open(page)
  const { page: own } = await rows(page)
  expect(own.length, 'the fixture must hold two page sections to move one past the other').toBeGreaterThan(1)
  await page.locator(`[data-layer-row="${own[0]}"]`).focus()
  await page.keyboard.press('Alt+ArrowDown')
  // R-210: Layers follows the canvas a frame later — each check waits for it, and checks nothing different; the row
  // takes its focus back in the move's own commit, so the next key finds it
  await expect.poll(async () => (await rows(page)).page[1]).toBe(own[0])
  expect(await said(page)).toMatch(/\S/)
  await expect(page.locator(`[data-layer-row="${own[0]}"]`)).toBeFocused()
  await page.keyboard.press('Alt+ArrowUp')
  await expect.poll(async () => (await rows(page)).page[0]).toBe(own[0])

  // THE OTHER DRAG SURFACE, the item list's handle, is NOT walked here and cannot be: no section in the harness
  // fixture draws an item list (executed at review, 2026-09-19 — every row selected, every group opened, no
  // `[data-handle]`). Its ⌥↑ / ⌥↓ is Story 4.5's and is walked on the deployed /pilots page by
  // `tools/probe/run-verify-controls.cjs`.
})

test('§7.3(3): ⌥F10 reaches the mark toolbar, ← → move between marks, Esc restores the selection', async ({ page }) => {
  await open(page)
  const { page: own } = await rows(page)
  await select(page, own[0])
  await openGroup(page)
  const rich = page.locator('#editor-controls [contenteditable="true"]').first()
  await rich.focus()
  await page.keyboard.press('ControlOrMeta+a')
  // THE TOOLBAR APPEARING IS THE SIGNAL, not a sleep: `lib/inline.ts`'s `report` runs on `selectionchange`, and until
  // it has run the controller holds no selection for ⌥F10 to raise the toolbar over (executed — without this the key
  // arrived first and did nothing).
  const toolbar = page.locator('[role="toolbar"][aria-label="Text formatting"]')
  await expect(toolbar).toBeVisible()
  const held = await page.evaluate(() => document.getSelection()?.toString() ?? '')
  expect(held.length, 'there must be a live text selection for the toolbar to act on').toBeGreaterThan(0)

  await page.keyboard.press('Alt+F10')
  await page.waitForFunction(() => document.activeElement?.closest('[role="toolbar"]') !== null)
  const first = await page.evaluate(() => document.activeElement?.getAttribute('aria-label'))
  expect(first, 'focus moves INTO the toolbar').toBeTruthy()
  await page.keyboard.press('ArrowRight')
  const next = await page.evaluate(() => document.activeElement?.getAttribute('aria-label'))
  expect(next, 'the roving tabindex moves between marks').not.toBe(first)

  await page.keyboard.press('Escape')
  expect(await page.evaluate(() => document.getSelection()?.toString() ?? ''), 'Esc restores the exact selection').toBe(held)
})

// ── DW-167: the settings panel's reset wiring, its confirm and its Esc ──────────────────────────────────────────

test('DW-167: the panel\'s reset asks first, opens on Cancel, and Esc leaves the section untouched', async ({ page }) => {
  await open(page)
  const { page: own } = await rows(page)
  await select(page, own[0])

  // with nothing changed it says so under itself rather than asking (R-12)
  const reset = page.locator('#editor-controls button', { hasText: 'Reset this design' })
  await reset.focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('#editor-controls').getByText('Nothing to reset')).toBeVisible()
  await expect(page.locator('dialog[open]')).toHaveCount(0)

  // CHANGE ONE CONTROL from the keyboard, and the same press now asks. A CONTROL and not a content prop:
  // `resetChanges` counts control and data rows, which is what decides whether the press asks or says there is
  // nothing to reset.
  await openEveryGroup(page)
  // a pill row's words ARE its label (R-114's rows print them), so the choice is read as text
  const pill = page.locator('#editor-controls [role="radio"][tabindex="0"]').first()
  await pill.focus()
  const wasPill = await page.evaluate(() => document.activeElement?.textContent?.trim())
  await page.keyboard.press('ArrowRight')
  const changed = await page.evaluate(() => document.activeElement?.textContent?.trim())
  expect(changed, 'the arrow must really move the choice — the Kit\'s own `radioKeys`').not.toBe(wasPill)

  await reset.focus()
  await page.keyboard.press('Enter')
  const confirm = page.locator('dialog[open]')
  await expect(confirm).toBeVisible()
  await expect(confirm).toContainText('Reset this design?')
  await expect(page.locator('dialog[open] [data-cancel]')).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(page.locator('dialog[open]')).toHaveCount(0)

  // AND THE CHANGE IS STILL THERE: the same press asks again, which it could only do while something is changed
  await reset.focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('dialog[open]')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.locator('dialog[open]')).toHaveCount(0)
})

/* ── Story 5.11 — THE DESIGN RING (FR-D19, FR-D13, R-145, R-158) ───────────────────────────────────────────────
   `[` and `]` are the third and fourth of R-145's owed keys to arrive with their action, and the FIRST that are
   single-key: the whole of WCAG 2.1.4's condition rides on them, which is why the last expectation below — `[`
   typing a bracket into a panel field and changing nothing — is the most important one on this page.

   IT WALKS A REAL RING. The shipped library holds one design per category, so the harness carries the three
   fixture designs of `packages/library/fixtures/controls/` (R-158) and one section of that category: design 1
   declares `tint` and design 2 does not, so parking and restoring are a real declaration rather than a mock. */

/** The one section here whose category holds more than one design — the LAST of the page's own rows, because the
 *  harness appends the fixture ring after the pilots. Asserted rather than assumed: a reordering that broke it
 *  would otherwise make every expectation below vacuous. */
async function selectRinged(page) {
  const own = (await rows(page)).page
  const key = own[own.length - 1]
  await select(page, key)
  await expect(
    page.locator('#editor-design-count'),
    'the harness must carry a section whose category holds a ring, or this stop proves nothing',
  ).not.toHaveText('1 of 1')
  return key
}

const counter = (page) => page.locator('#editor-design-count')
const tintRow = (page) => page.locator('#editor-controls [id$="-control-tint"]')
const tintValue = (page) => tintRow(page).locator('[role="radio"][aria-checked="true"]').innerText()
const imageRow = (page) => page.locator('#editor-controls [id$="-control-image"]')
const imageValue = (page) => imageRow(page).locator('[role="radio"][aria-checked="true"]').innerText()

test('R-145: `]` moves to the next design and announces its position, `[` comes back', async ({ page }) => {
  const canvas = await open(page)
  await selectRinged(page)
  await expect(counter(page)).toHaveText(/^1 of \d+$/)
  const first = await page.locator('#editor-design-name').innerText()

  // The settle lives 180ms, and on a loaded runner the awaits below outlast it — CI's red on 95b3f568 was exactly
  // that (the attribute came and went before the first poll). So watch from BEFORE the key: the frame records that
  // it saw the attribute, and the assertion reads the record rather than racing the fade.
  await canvas.locator('body').evaluate((b) => {
    const d = b.ownerDocument
    d.defaultView.__swapSeen = 0
    new MutationObserver(() => {
      if (d.querySelector('[data-inflozo-swapped]')) d.defaultView.__swapSeen++
    }).observe(d, { attributes: true, childList: true, subtree: true })
  })
  await page.locator('section[aria-label="Canvas"]').focus()
  await page.keyboard.press(']')
  await expect(counter(page)).toHaveText(/^2 of \d+$/)
  await expect(page.locator('#editor-design-name')).not.toHaveText(first)
  // EXPERIENCE.md:878's settle: the swapped root carries `data-inflozo-swapped` for the fade's own 180ms and then
  // loses it — at rest the canvas is still the site (review, 2026-09-20: nothing had asserted either half)
  const swapped = canvas.locator('[data-inflozo-swapped]')
  await expect
    .poll(() => canvas.locator('body').evaluate((b) => b.ownerDocument.defaultView.__swapSeen), 'the incoming root carries the settle')
    .toBeGreaterThan(0)
  await expect(swapped, 'and loses it when the fade is over').toHaveCount(0, { timeout: 2000 })
  // UX-DR12: the position AND the design, politely
  expect(await said(page)).toMatch(/^Design 2 of \d+ — .+/)

  await page.keyboard.press('[')
  await expect(counter(page)).toHaveText(/^1 of \d+$/)
  await expect(page.locator('#editor-design-name')).toHaveText(first)

  // UX-DR5: past the last wraps rather than dying — `[` from the first is the same rule backwards. R-210: the counter is
  // the panel's, which follows the canvas a frame later — the check waits for it, and checks nothing different
  const of_ = (await counter(page).innerText()).match(/of (\d+)/)[1]
  await page.keyboard.press('[')
  await expect(counter(page), 'a dead key at the end of a list reads as broken (UX-DR5)').toHaveText(`${of_} of ${of_}`)
})

test('FR-D19: a setting only the design you LEAVE has is parked, and comes back exactly', async ({ page }) => {
  await open(page)
  await selectRinged(page)
  // `tint` is design 1's alone in the fixture ring, and it is the library's only dark-override control
  await expect(tintRow(page), 'the first design declares Card tint').toHaveCount(1)
  const style = page.locator('#editor-controls button[id$="-group-style"]')
  await style.focus()
  await page.keyboard.press('Enter')
  const was = await tintValue(page)
  await tintRow(page).locator('[role="radio"][tabindex="0"]').focus()
  await page.keyboard.press('ArrowRight')
  const chosen_ = await tintValue(page)
  expect(chosen_, 'the control really changed, or nothing below is parked').not.toBe(was)

  // STORY 5.23 (R-205) — AND A SETTING THE NEXT DESIGN SHARES: Image position, which the second design declares and the
  // third does not. As built at 5.11 it travelled on to the second design and was put aside against IT when the third
  // lacked it, so the first came back on its default; every design now remembers itself, so it comes back as it was left
  const layout = page.locator('#editor-controls button[id$="-group-layout"]')
  if ((await layout.getAttribute('aria-expanded')) !== 'true') {
    await layout.focus()
    await page.keyboard.press('Enter')
  }
  const imageWas = await imageValue(page)
  await imageRow(page).locator('[role="radio"][tabindex="0"]').focus()
  await page.keyboard.press('ArrowRight')
  const imageChosen = await imageValue(page)
  expect(imageChosen, 'Image position really changed, or nothing below is remembered').not.toBe(imageWas)

  await page.locator('section[aria-label="Canvas"]').focus()
  await page.keyboard.press(']')
  await expect(tintRow(page), 'the design you moved to does not declare it, so the row is gone').toHaveCount(0)
  await expect(imageRow(page), 'the design you moved to SHARES Image position, so its row stays').toHaveCount(1)

  // THE LONG WAY ROUND: a parked value must survive an INTERMEDIATE design, which is why the ring holds three
  const length = Number((await counter(page).innerText()).match(/of (\d+)/)[1])
  for (let n = 1; n < length; n++) await page.keyboard.press(']')
  await expect(counter(page)).toHaveText(`1 of ${length}`)
  await expect(tintRow(page)).toHaveCount(1)
  expect(await tintValue(page), 'the parked value must come back exactly as it was left').toBe(chosen_)
  expect(await imageValue(page), 'a SHARED setting comes back exactly as it was left too (R-205)').toBe(imageChosen)
})

test("EXPERIENCE.md:503 — `← →` cross the thumbnail strip, mirroring `[` and `]`", async ({ page }) => {
  await open(page)
  await selectRinged(page)
  const strip = page.locator('[data-design-strip]')
  await expect(strip).toHaveCount(1)
  const marked = strip.locator('[role="option"][tabindex="0"]')
  await marked.focus()
  const from = await page.evaluate(() => document.activeElement?.dataset.designTile)
  await page.keyboard.press('ArrowRight')
  const to = await page.evaluate(() => document.activeElement?.dataset.designTile)
  expect(to, 'the arrow must move focus across the strip').not.toBe(from)
  // and pressing the focused tile is the swap
  await page.keyboard.press('Enter')
  await expect(counter(page)).toHaveText(/^2 of \d+$/)
})

test('WCAG 2.1.4: with the caret in a field `[` types a bracket and the design does not change', async ({ page }) => {
  await open(page)
  await selectRinged(page)
  const before = await counter(page).innerText()
  await openGroup(page)
  const field = page.locator('#editor-controls input[type="text"]:visible').first()
  await field.focus()
  await expect(field, 'a field nothing focused would prove nothing').toBeFocused()
  const was = await field.inputValue()
  await page.keyboard.type('[]')
  await expect(field).toHaveValue(`${was}[]`)
  await expect(counter(page), 'the most important row of this story\'s matrix').toHaveText(before)

  // and in a canvas contenteditable, which is where the caret usually is
  await caretIntoCanvas(page)
  await page.keyboard.type('[]')
  await expect(counter(page)).toHaveText(before)
})

/* THE PANEL BLOCK IS THE LABEL, THE COUNTER, THE STRIP AND THE NAME — and nothing else (the owner's test of the
   deployed page, 2026-09-20, findings 2, 3 and 4). The `Try a design` card and the `Cycle designs` footer were
   both built and both removed; Shuffle's one seat is the section's pill, which is pointer-only and therefore
   `run-verify-controls.cjs`'s to press, not this file's (`:128` refuses a mouse API anywhere in it).

   So what this stop guards is that removing them cost the KEYBOARD nothing: every design in the ring is still
   reachable by `]` alone, and one `⌘Z` still undoes one step. */
test('the block carries no Shuffle card and no key chips, and `]` alone still reaches every design in one-edit steps', async ({ page }) => {
  await open(page)
  await selectRinged(page)
  await expect(page.locator('[data-try-design]'), 'the panel\'s Shuffle card is gone (finding 3)').toHaveCount(0)
  await expect(page.locator('#editor-design kbd'), 'the `Cycle designs` footer is gone (finding 4)').toHaveCount(0)
  await expect(counter(page), 'the counter no longer says the word its label says (finding 2)').not.toHaveText(/Design/)

  const start = await counter(page).innerText()
  const length = Number(start.match(/of (\d+)/)[1])
  expect(length, 'a ring of one would make every expectation below vacuous').toBeGreaterThan(1)
  await page.locator('section[aria-label="Canvas"]').focus()
  const seen = new Set([start])
  for (let n = 1; n < length; n++) {
    const was = await counter(page).innerText()
    await page.keyboard.press(']')
    // R-210: the counter is the panel's, which follows the canvas a frame later — read once it has moved
    await expect(counter(page)).not.toHaveText(was)
    seen.add(await counter(page).innerText())
  }
  expect(seen.size, 'every design in the ring is reachable by the key alone').toBe(length)
  // ONE EDIT PER STEP: a press is one gesture, so one ⌘Z puts one back (AD-15, AD-16)
  await page.keyboard.press('ControlOrMeta+z')
  await expect(counter(page)).toHaveText(`${length - 1} of ${length}`)
  expect(await said(page)).toMatch(/^Design \d+ of \d+ — .+/)
})

/* The matrix's "site-wide section" row. A site-wide section is ONE shared instance, which is why FR-D5 takes its
   Duplicate away — and the ring is the case where that reasoning does NOT apply: which design an instance is drawn
   as is the same question wherever it compiles, so the Design block is drawn for it exactly as it is for a page
   section, counting by its RING and never by its doc. `apply` then writes whichever doc the selection names, which
   is the one line every operation in this editor shares.

   `a1/1` is a ring of one today, so this stop cannot swap it; what it CAN prove is the thing a carve-out copied
   from `duplicate`'s arm would break — that the block is there at all, and answers by the ring. */
test('FR-D5 does not reach the ring: a site-wide section has the same Design block, counting by its ring and not its doc', async ({ page }) => {
  await open(page)
  const { site } = await rows(page)
  expect(site.length, 'the harness must carry a site-wide section, or this stop proves nothing').toBeGreaterThan(0)
  await select(page, site[0])
  await expect(page.locator('#editor-design'), 'the block is drawn for a site-wide section too').toHaveCount(1)
  await expect(counter(page)).toHaveText(/^\d+ of \d+$/)
  await expect(page.locator('#editor-design-name')).not.toBeEmpty()

  // and it reads the RING: this one holds a single design, so the block says so in the same words a page section
  // with one design uses — absent arrows, never greyed ones (UX-DR3, R-118)
  const [at, of_] = (await counter(page).innerText()).match(/(\d+) of (\d+)/).slice(1)
  if (of_ === '1') {
    await expect(page.locator('#editor-design [data-design-step]')).toHaveCount(0)
    await expect(page.locator('#editor-design-note')).toHaveText(/one design/)
  } else {
    expect(Number(at)).toBeLessThanOrEqual(Number(of_))
    await expect(page.locator('#editor-design [data-design-step]')).toHaveCount(2)
  }
})

/* ── DW-182 (Story 5.24d) — TWO RULES OF THE CANVAS'S EDITING SESSION, reached at last. The pilots declare no limit, but the
   fixture ring's heading does (`packages/library/fixtures/controls/content.json`), and a lost window CAN be simulated: the
   guard asks the TOP page `document.hasFocus()`, which the page can answer for itself. The session starts as a pointer
   starts it — the canvas document's own press, synthesized (the header's third) — and the keys type. */
const RING_CONTENT = JSON.parse(readFileSync(new URL('../../packages/library/fixtures/controls/content.json', import.meta.url), 'utf8'))
/** The selected ring fixture's heading, its editing session started as a pointer starts it — the canvas document's own
 *  press, synthesized (the header's third) — with the caret in it. Its words, or null where no session started. */
const startHeading = (page) =>
  canvasFrame(page).locator('#canvas').evaluate((c, words) => {
    const root = c.querySelector(':scope > [data-inflozo-selected]')
    const el = [...root.querySelectorAll('*')].filter((e) => e.textContent.trim() === words).at(-1)
    if (!el) return null
    el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0, pointerType: 'mouse' }))
    el.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, button: 0 }))
    el.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, button: 0 }))
    // a synthesized press has no default action, so the caret a real one would leave is given by hand
    el.focus()
    return el.hasAttribute('data-inflozo-editing') && el.ownerDocument.activeElement === el ? el.textContent : null
  }, RING_CONTENT.props.heading.default)

test('DW-182: past the heading\'s limit the canvas says so and the words stay at the limit; a lost window keeps the session, and a blur once it is back ends it', async ({ page }) => {
  const heading = RING_CONTENT.props.heading
  await open(page)
  await selectRinged(page)
  const started = await startHeading(page)
  expect(started, 'the control: a press on the heading starts a session that holds the caret').toBe(heading.default)
  const editing = canvasFrame(page).locator('[data-inflozo-editing]')
  // past the limit: every character after the fortieth is refused, and the pill says so in the field's own words
  await page.keyboard.type('x'.repeat(heading.maxChars - heading.default.length + 5))
  const note = () => canvasFrame(page).locator('body').evaluate((body) =>
    [...body.ownerDocument.querySelectorAll('[data-inflozo-chrome]')]
      .flatMap((h) => [...(h.shadowRoot?.querySelectorAll('[data-chrome="note"]') ?? [])]).map((n) => n.textContent.trim()))
  await expect.poll(note, 'the limit\'s pill').toEqual([`${heading.label} holds ${heading.maxChars} characters.`])
  expect(await editing.evaluate((el) => el.textContent.length), 'the words stay at the limit').toBe(heading.maxChars)
  // DW-256 (Story 5.24e): and the pill draws its shadow (P0-1 :142). In the chrome's shadow root Tailwind's four shadow
  // variables are unregistered, so `shadow-md` computed to `none` until the host declared them. The control: the same
  // class in the editor's own document computes a shadow, so `none` in the layer is the layer's doing and not the class's
  const shadowOf = await canvasFrame(page).locator('body').evaluate((body) => {
    const pill = [...body.ownerDocument.querySelectorAll('[data-inflozo-chrome]')]
      .flatMap((h) => [...(h.shadowRoot?.querySelectorAll('[data-chrome="note"]') ?? [])])[0]
    return pill ? getComputedStyle(pill).boxShadow : null
  })
  const probe = await page.evaluate(() => {
    const el = document.createElement('div')
    el.className = 'shadow-md'
    document.body.append(el)
    const shadow = getComputedStyle(el).boxShadow
    el.remove()
    return shadow
  })
  expect(probe, 'the control: shadow-md draws a shadow in the editor\'s own document').not.toBe('none')
  expect(shadowOf, 'the limit pill in the chrome layer draws its shadow').not.toBe('none')
  // a window that lost focus (another tab, another app) keeps the session
  await page.evaluate(() => { document.hasFocus = () => false })
  await editing.evaluate((el) => el.blur())
  await expect(editing, 'the window was lost, not the field: the session stays').toHaveCount(1)
  // …and once the window is back, a blur ends it
  await page.evaluate(() => { delete document.hasFocus })
  await editing.evaluate((el) => { el.focus(); el.blur() })
  await expect(editing, 'focus that moved away within the window ends it').toHaveCount(0)
})

/* ── Story 5.12 — SITE REMIX (FR-D17, R-145, R-161, R-163) ──────────────────────────────────────────────────
   `⇧R` is R-145's fourth owed key to arrive with its action, and the first SHIFTED single key — so the last
   stop below, a capital R typed into a panel field while nothing rolls, is the one the owner called the most
   important step of his own test.

   The whole re-roll is ONE transaction, which is FR-D17's hard requirement and the reason R-161 scoped the dice
   to the canvas you are on: one press, one `⌘Z`, asserted here rather than reasoned about.

   SINCE R-164 THE ORDER IS QUESTION FIRST, ROLL SECOND: a press opens the confirm AT ONCE, and the cube tumbles
   only on the confirmed Remix, with the canvas landing as it settles. Every stop below asserts that order, because
   the first build had it the other way round and the owner asked for this one. */

const remixDialog = (page) => page.locator('dialog[data-remix-confirm][open]')
const designName = (page) => page.locator('#editor-design-name')

test('R-164: ⇧R opens the confirm AT ONCE on Cancel, and Esc leaves the canvas untouched', async ({ page }) => {
  await open(page)
  await selectRinged(page)
  const before = { design: await designName(page).innerText(), counter: await counter(page).innerText(), said: await said(page) }
  const resting = await page.locator('.remix-dice__cube').evaluate((el) => getComputedStyle(el).transform)
  await page.locator('section[aria-label="Canvas"]').focus()
  await page.keyboard.press('Shift+R')

  // R-164: THE QUESTION COMES FIRST. Nothing has been decided, so nothing animates — the confirm is up inside a
  // frame rather than after the cube's ~900ms, which is the whole of what the owner asked to be turned round.
  await expect(remixDialog(page)).toBeVisible({ timeout: 250 })
  expect(
    await page.locator('.remix-dice__cube').evaluate((el) => getComputedStyle(el).transform),
    'and the cube has not moved: the roll belongs to the confirmed Remix',
  ).toBe(resting)
  await expect(page.locator('dialog[open] [data-cancel]'), 'an irreversible confirm opens on cancel (R-115)').toBeFocused()
  // the count is DERIVED and named in the sentence (standing rule 4); a zero here would make the stop vacuous
  const sentence = await page.locator('#editor-remix-body').innerText()
  expect(sentence).toMatch(/^Re-rolls [1-9]\d* sections? on Home to a different design in its own category\./)
  await expect(page.locator('[data-remix-go]'), 'there is something to remix, so the coral button is there').toHaveCount(1)
  // R-161: no tick-box and no "Re-roll where" — ABSENT, never greyed (UX-DR3, R-118). Story 6.3: B8's "Re-roll what" is
  // the one group, its three radio cards opening on Designs where a ring moves
  await expect(remixDialog(page).locator('input[type="checkbox"], [role="checkbox"]')).toHaveCount(0)
  await expect(remixDialog(page).locator('input[type="radio"]')).toHaveCount(REMIX.REMIX_CHOICES.length)
  await expect(remixDialog(page).locator('input[value="designs"]')).toBeChecked()
  await expect(remixDialog(page)).not.toContainText(/Every page|header and footer|Re-roll where/i)

  // THE DIALOG OWNS THE KEY while it is up (the matrix's own row): `remix` is a SINGLE_KEY, so `onShortcut`'s
  // owner selector is `:popover-open, dialog[open]` and a second ⇧R is refused before it reaches the dice
  await page.keyboard.press('Shift+R')
  await expect(remixDialog(page), 'one dialog, and the press did not stack a second roll behind it').toHaveCount(1)
  await expect(page.locator('dialog[open] [data-cancel]'), 'and it did not move focus either').toBeFocused()

  await page.keyboard.press('Escape')
  await expect(remixDialog(page)).toHaveCount(0)
  // FOCUS COMES BACK TO THE DICE, and it is said rather than left to the user agent: `onMouseDown` is prevented on
  // the button, so a mouse-opened confirm would otherwise restore focus to whatever held it — `<body>` at worst
  await expect(page.locator('#editor-remix'), 'Cancel returns focus to the control that opened it').toBeFocused()
  expect(await designName(page).innerText(), 'Cancel changes nothing').toBe(before.design)
  expect(await counter(page).innerText()).toBe(before.counter)
  expect(await said(page), 'and announces nothing').toBe(before.said)
})

/* THE MATRIX'S "RE-PRESS MID-ROLL", as R-164 leaves it: the cube is in the air only AFTER a confirmed Remix, and
   a press landing there must not re-open the question over a re-roll already on its way. The guard is the dice's
   own rolling flag; without it the second `transitionend` would fire `onRemix` twice and cost two `⌘Z` presses. */
test('a press while the cube is in the air is ignored — one roll, one re-roll', async ({ page }) => {
  await open(page)
  await selectRinged(page)
  const was = await designName(page).innerText()
  await page.locator('section[aria-label="Canvas"]').focus()
  await page.keyboard.press('Shift+R')
  await expect(remixDialog(page)).toBeVisible()
  await page.keyboard.press('Tab')
  await expect(page.locator('[data-remix-go]')).toBeFocused()
  await page.keyboard.press('Enter')
  // the control: the cube really is still running, so this stop is not passing on a roll that already landed
  await expect(remixDialog(page), 'the confirm is gone and the die is running').toHaveCount(0)
  expect(await designName(page).innerText(), 'and the canvas has not changed yet — the roll IS the wait').toBe(was)

  await page.locator('section[aria-label="Canvas"]').focus()
  await page.keyboard.press('Shift+R')
  await expect(remixDialog(page), 'a press mid-roll opens nothing').toHaveCount(0)

  // it lands once, and one ⌘Z is still the whole of it
  await expect(designName(page)).not.toHaveText(was)
  await page.locator('section[aria-label="Canvas"]').focus()
  await page.keyboard.press('ControlOrMeta+z')
  await expect(designName(page), 'one press, one undo — the ignored press wrote nothing').toHaveText(was)

  // and nothing is stuck: the dice still answers afterwards
  await page.keyboard.press('Shift+R')
  await expect(remixDialog(page), 'the rolling flag came off when the cube settled').toBeVisible()
})

test('FR-D17: Remix re-rolls the canvas in ONE transaction — one press, one ⌘Z, and the count announced', async ({ page }) => {
  await open(page)
  await selectRinged(page)
  const was = await designName(page).innerText()
  await page.locator('section[aria-label="Canvas"]').focus()
  await page.keyboard.press('Shift+R')
  await expect(remixDialog(page)).toBeVisible()
  // from Cancel, the next stop is the coral primary — the dialog is two buttons and a line of words
  await page.keyboard.press('Tab')
  await expect(page.locator('[data-remix-go]')).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(remixDialog(page)).toHaveCount(0)

  // R-164: THE CUBE RUNS WHILE THE RE-ROLL ARRIVES, and the canvas lands as it settles — so the die is turning
  // for exactly as long as the remix takes, which is what the owner asked for
  const spun = await page.locator('.remix-dice__cube').evaluate((el) => getComputedStyle(el).transitionDuration)
  expect(parseFloat(spun), 'the roll is the ~900ms one, not the app\'s usual 160').toBeGreaterThan(0.5)
  await expect(designName(page), 'every section with somewhere to go is drawn as a different design').not.toHaveText(was)
  // UX-DR12 / EXPERIENCE.md:541 — a polite canvas-status announcement, never a toast
  expect(await said(page)).toMatch(/^Remixed [1-9]\d* sections? on Home\.$/)
  // NO TOAST (B8 drew one): the count is spoken through the editor's one POLITE region and is never drawn, so
  // the sentence exists nowhere a reader can see it
  await expect(page.locator('#editor-said')).toHaveClass(/sr-only/)
  await expect(page.locator('#editor-said')).toHaveAttribute('aria-live', 'polite')

  // ONE press, ONE undo (AD-15, AD-16): the whole re-roll is one journal entry
  await page.locator('section[aria-label="Canvas"]').focus()
  await page.keyboard.press('ControlOrMeta+z')
  await expect(designName(page), 'one ⌘Z puts the whole canvas back exactly').toHaveText(was)
})

/* THE SIX FACES MUST BE SIX DIFFERENT FACES, and this stop exists because they were not (R-164, the owner's
   own report: "the dice should show different number dots on each face"). Every pip is a gradient LAYER, and a
   layer defaults to `background-size: auto` — the full 18px box — at which size a percentage `background-position`
   resolves to `(box - layer) x pct` = 0 and all six faces drew ONE centred dot.

   IT MEASURES THE RESOLVED GEOMETRY, NEVER THE RULE. Reading `background-size` back would assert the CSS it was
   handed; this computes where each pip actually lands from the box and the layer, so removing the size line puts
   every centre on top of every other and the counts collapse to 1. The measurement is `tools/probe/die-pips.cjs`, the ONE
   copy both deployed walks run too (DW-216). */
test('R-164: each of the cube\'s six faces draws its own number of pips, in its own places', async ({ page }) => {
  await open(page)
  const faces = await page.locator('.remix-dice__face').evaluateAll(diePips)
  expect(faces.length, 'six faces, and the roll draws every one of them').toBe(6)
  for (const [n, face] of faces.entries()) {
    expect(face.layers, `face ${n + 1} draws ${n + 1} pips`).toBe(n + 1)
    // the regression in one line: with the layer the size of the face, every centre is the same centre
    expect(face.distinct, `face ${n + 1}'s pips must land in ${n + 1} different places`).toBe(n + 1)
  }
  // and the die is still the 18px the pip positions were drawn for
  for (const face of faces) expect(face.box.w).toBe(18)
})

test('WCAG 2.1.4: with the caret in a field ⇧R types a capital R and nothing rolls', async ({ page }) => {
  await open(page)
  await selectRinged(page)
  const before = await counter(page).innerText()
  await openGroup(page)
  const field = page.locator('#editor-controls input[type="text"]:visible').first()
  await field.focus()
  await expect(field, 'a field nothing focused would prove nothing').toBeFocused()
  const value = await field.inputValue()
  await page.keyboard.press('Shift+R')
  await expect(field, "the owner's own most important step").toHaveValue(`${value}R`)
  await expect(remixDialog(page)).toHaveCount(0)
  await expect(counter(page)).toHaveText(before)
})


/* MOTION DEGRADES, AND IT COSTS NOTHING TO PROVE. `globals.css`'s reduced-motion block flattens every transition
   in the app document to 0.01ms — the cube's included — and the confirmed re-roll lands on that transition's own
   `transitionend` and on nothing else (R-164: the confirm itself waits on no motion). So a reader who asks for no
   motion gets the re-roll AT ONCE by construction:
   there is no timer anywhere to keep in step with the CSS and none to wait out. Both halves are asserted here.

   `emulateMedia` rather than `test.use({ reducedMotion })`: the option is a CONTEXT one and this journey's context
   is the gate's, so it was silently ignored — `matchMedia(...).matches` read false and the cube still transitioned
   for 900ms (executed 2026-09-20, which is the only reason this comment exists rather than a green vacuous test). */
test('prefers-reduced-motion: the cube does not tumble, and the re-roll lands at once', async ({ page }) => {
  await open(page)
  await selectRinged(page)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const motion = await page.locator('.remix-dice__cube').evaluate((el) => ({
    asked: matchMedia('(prefers-reduced-motion: reduce)').matches,
    duration: getComputedStyle(el).transitionDuration,
  }))
  expect(motion.asked, 'the control: the emulation really reached the page').toBe(true)
  expect(parseFloat(motion.duration), "the roll is flattened by the app's one reduced-motion rule").toBeLessThan(0.05)

  const was = await designName(page).innerText()
  await page.locator('section[aria-label="Canvas"]').focus()
  await page.keyboard.press('Shift+R')
  await expect(remixDialog(page), 'the confirm opens at once here as it does everywhere (R-164)').toBeVisible()
  await page.keyboard.press('Tab')
  await expect(page.locator('[data-remix-go]')).toBeFocused()
  await page.keyboard.press('Enter')
  // the re-roll rides the SAME flattened transition, so a reader who asked for no motion waits for nothing —
  // there is no timer anywhere to wait out, which is the whole reason it is an event and not a `setTimeout`
  await expect(designName(page), 'and the canvas lands immediately').not.toHaveText(was)
})

/* ── Story 5.15 — BEHAVIOURS HOLD STILL WHILE DESIGNING, AND PREVIEW RUNS THEM (FR-D20, B3a · B3b, R-174, R-175) ────
   `P` is R-145's fifth owed key to arrive with its action. The editor runs `core` itself against the canvas window
   (DW-136), so what these stops read is `core`'s own doing: the `js-enabled` class on each mount, and the PAUSED chip
   drawn from the mounts `core` held still. */

const bar = (page) => page.locator('#editor-preview-bar')
const back = (page) => page.locator('#editor-preview-bar button').first()

/** Whether `core` put each declared mount in its JavaScript branch: the two pilots' and controls fixture 1's list. */
const branches = (page) =>
  page.frameLocator('iframe[title$="canvas"]').locator('body').evaluate((body) =>
    Object.fromEntries(['.a1-1__bar', '.a22-1__form', '.cx__features'].map((s) => [s, body.ownerDocument.querySelector(s)?.classList.contains('js-enabled') ?? null])))

/** Every element of the canvas's chrome layer matching a selector — the layer's shadow roots are not in the document. */
const inChrome = (page, selector) =>
  page.frameLocator('iframe[title$="canvas"]').locator('body').evaluate((body, sel) =>
    [...body.ownerDocument.querySelectorAll('[data-inflozo-chrome]')].flatMap((h) => [...(h.shadowRoot?.querySelectorAll(sel) ?? [])]).length, selector)

/** Every element in the canvas document carrying a `data-inflozo-*` attribute: the page at rest carries none. */
const marked = (page) =>
  page.frameLocator('iframe[title$="canvas"]').locator('body').evaluate((body) =>
    [...body.ownerDocument.querySelectorAll('*')].filter((el) => [...el.attributes].some((a) => a.name.startsWith('data-inflozo-'))).length)

/* R-175's chip is drawn on a POINTED section, and pointing is the one thing a keyboard cannot do. So the hover is
   SYNTHESIZED as the canvas document's own `pointerover` on the element — the very event `editor.tsx` listens for —
   and never driven through the pointer device: the first test's rule, that no pointer API drives this journey, holds.
   The SELECTED half of the same rule is walked from the keyboard (a Layers row and Enter). */
const pointAt = (page, selector) =>
  page.frameLocator('iframe[title$="canvas"]').locator(selector).first().evaluate((el) => {
    el.scrollIntoView({ block: 'center' })
    el.dispatchEvent(new PointerEvent('pointerover', { bubbles: true, pointerType: 'mouse' }))
  })
/** …and the pointer leaving the canvas, as `pointerout` with no `relatedTarget` */
const pointAway = (page) =>
  page.frameLocator('iframe[title$="canvas"]').locator('body').evaluate((body) =>
    body.dispatchEvent(new PointerEvent('pointerout', { bubbles: true, pointerType: 'mouse', clientX: 0, clientY: 0, relatedTarget: null })))

test('Preview: P goes in, and Back to editing, Esc and P each come back — focus in and out, said both ways (R-170)', async ({ page }) => {
  await open(page)
  const pill = page.locator('#editor-preview')
  await expect(pill, "B3a: the pill is drawn in the bar at rest").toBeVisible()
  // R-170: ONE name — the pill's, the card's row's (asserted in R-147's stop above) and the bar's
  await expect(pill).toHaveAccessibleName('Preview')
  await expect(pill).toHaveAttribute('aria-keyshortcuts', 'P')
  // the pill LEADS nothing: it is the right-hand cluster's last control, where B3a draws it beside the ship button
  expect(await page.locator('#editor-theme-settings').evaluate((el) => el.parentElement.lastElementChild.id)).toBe('editor-preview')
  const ways = [
    ['Back to editing', () => page.keyboard.press('Enter')],
    ['Esc', () => page.keyboard.press('Escape')],
    ['P', () => page.keyboard.press('p')],
  ]
  for (const [way, leave] of ways) {
    await page.locator('section[aria-label="Canvas"]').focus()
    await page.keyboard.press('p')
    await expect(bar(page)).toBeVisible()
    await expect(bar(page)).toHaveAttribute('aria-label', 'Preview')
    await expect(back(page), 'focus lands on Back to editing').toBeFocused()
    await expect(back(page)).toHaveAccessibleName('Back to editing')
    expect(await said(page)).toBe('Preview. Press Escape or P to come back.')
    await leave()
    await expect(bar(page), `${way} comes back`).toHaveCount(0)
    await expect(page.locator('header')).toBeVisible()
    expect(await focused(page), `${way}: focus returns to where it was`).toBe('SECTION[Canvas]')
    expect(await said(page)).toBe('Back to editing.')
  }
  // the matrix's fallback: with focus nowhere (the body) when Preview began, it comes back to the pill, never to nothing
  await page.evaluate(() => document.activeElement?.blur())
  expect(await focused(page), 'the control: nothing holds focus').toBe('BODY')
  await page.keyboard.press('p')
  await expect(back(page)).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(pill, 'focus with nowhere to return to lands on the pill').toBeFocused()
})

test('Preview hides every piece of editing chrome — never unmounted, so a selection comes back whole — and shows B3b\'s bar', async ({ page }) => {
  await open(page)
  const { page: own } = await rows(page)
  await select(page, own[0])
  const device = await deviceOf(page)
  // the viewport the fit is taken over, read off B11's chip before Preview hides it
  const [dw, dh] = (await page.locator('#editor-viewport').innerText()).match(/(\d+) × (\d+)/).slice(1).map(Number)
  await pointAt(page, '.a22-1')
  await expect(page.locator('[data-section-pill]'), 'the control: a hovered section shows its pill').toBeVisible()
  await page.locator('section[aria-label="Canvas"]').focus()
  await page.keyboard.press('p')
  await expect(bar(page)).toBeVisible()
  for (const region of ['header', '#editor-layers', '#editor-controls', '[data-skip-canvas]', '#editor-viewport', '#editor-source', '[data-section-pill]']) {
    await expect(page.locator(region).first(), `${region} is hidden in Preview`).toBeHidden()
  }
  // HIDDEN, NEVER UNMOUNTED: the bar and both asides are still in the document, holding what they held
  for (const region of ['header', '#editor-layers', '#editor-controls']) await expect(page.locator(region)).toHaveCount(1)
  await expect(page.locator('#editor-controls')).toHaveAttribute('aria-label', 'Section settings')
  // the page IS the site: no outline, tag or badge layer, and no state mark on any root
  expect(await inChrome(page, '*')).toBe(0)
  expect(await marked(page)).toBe(0)
  // the stage is the whole window, and the card is R-137's fit of the device into it — one fit, never a zoom
  const view = page.viewportSize()
  const stage = await page.locator('section[aria-label="Canvas"]').boundingBox()
  expect(stage).toEqual({ x: 0, y: 0, width: view.width, height: view.height })
  const card = await page.locator('section[aria-label="Canvas"] > div').first().boundingBox()
  const fit = Math.min(1, view.width / dw, view.height / dh)
  expect(Math.abs(card.width - dw * fit)).toBeLessThan(1)
  expect(Math.abs(card.height - dh * fit)).toBeLessThan(1)
  // B3b: the way back, a divider and the three devices, the one showing lit — the top bar's own track, counted off it
  await expect(bar(page).locator('[role="radio"]')).toHaveCount(await page.locator('#editor-device [role="radio"]').count())
  await expect(bar(page).locator('[role="radio"][aria-checked="true"]')).toHaveAttribute('aria-label', device)
  await expect(bar(page).locator('[role="radiogroup"]')).toHaveAttribute('id', 'editor-preview-device')
  // A PRESS IN PREVIEW SELECTS NOTHING (review): a click on ANOTHER section — the canvas document's own `click`, which
  // the editor listens for, synthesized as the hover above is — and a primary press on the ground beside the page
  // (Mobile, so there is ground) both leave the selection where it was. Read on the way back, when the panel shows.
  await page.keyboard.press('3')
  await page.frameLocator('iframe[title$="canvas"]').locator('.a1-1').first().evaluate((el) => el.dispatchEvent(new MouseEvent('click', { bubbles: true, button: 0 })))
  await page.locator('section[aria-label="Canvas"]').evaluate((el) => el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0, pointerType: 'mouse' })))
  await expect(bar(page), 'still in Preview').toBeVisible()
  // and on the way back everything is as it was: the section still selected, with its panel
  await page.keyboard.press('Escape')
  await chosen(page, own[0])
  await expect(page.locator('#editor-layers')).toBeVisible()
  expect(await deviceOf(page)).toBe('Mobile')
  await page.locator('section[aria-label="Canvas"]').focus()
  await page.keyboard.press('1')
  expect(await deviceOf(page)).toBe(device)
  // A FOLDED PANEL'S RAIL IS HIDDEN TOO (review): fold Layers, go in, and the 44px rail with its Show button is gone
  // with the rest, so the stage is still the whole window
  await page.keyboard.press('l')
  await expect(page.getByRole('button', { name: 'Show layers' }), 'the control: the rail shows while editing').toBeVisible()
  await page.locator('section[aria-label="Canvas"]').focus()
  await page.keyboard.press('p')
  await expect(bar(page)).toBeVisible()
  await expect(page.getByRole('button', { name: 'Show layers' }), 'the rail is hidden in Preview').toBeHidden()
  expect(await page.locator('section[aria-label="Canvas"]').boundingBox()).toEqual({ x: 0, y: 0, width: view.width, height: view.height })
  await page.keyboard.press('Escape')
  await expect(page.getByRole('button', { name: 'Show layers' }), 'and back when editing').toBeVisible()
})

test('R-174 · FR-G7(4): while designing every mount the table holds still is AT REST, and Preview runs every one', async ({ page }) => {
  await open(page)
  const rest = { '.a1-1__bar': false, '.a22-1__form': false, '.cx__features': false }
  const running = { '.a1-1__bar': true, '.a22-1__form': true, '.cx__features': true }
  expect(await branches(page), 'at rest is the no-JavaScript branch, mount by mount').toEqual(rest)
  // A REPAINT, NEVER A RELOAD, each way: the canvas document survives (a stamp on its window), while every section root
  // is a new node — `core` stopped over the old ones and started over these
  const stamp = () => page.frameLocator('iframe[title$="canvas"]').locator('body').evaluate((body) => {
    body.ownerDocument.defaultView.__sameDocument = true
    for (const root of body.ownerDocument.querySelectorAll('#canvas > *')) root.__painted = 'before'
  })
  const repainted = () => page.frameLocator('iframe[title$="canvas"]').locator('body').evaluate((body) => ({
    sameDocument: body.ownerDocument.defaultView.__sameDocument === true,
    oldRoots: [...body.ownerDocument.querySelectorAll('#canvas > *')].filter((root) => root.__painted === 'before').length,
  }))
  await stamp()
  expect((await repainted()).oldRoots, 'the control: every root carries the stamp, so "none left" can fail').toBeGreaterThan(0)
  await page.locator('section[aria-label="Canvas"]').focus()
  await page.keyboard.press('p')
  await expect.poll(() => branches(page), { message: 'Preview runs everything the build carries' }).toEqual(running)
  expect(await repainted(), 'in: one repaint of the same document').toEqual({ sameDocument: true, oldRoots: 0 })
  await stamp()
  expect((await repainted()).oldRoots).toBeGreaterThan(0)
  await page.keyboard.press('Escape')
  await expect.poll(() => branches(page), { message: 'and back to editing, every one is at rest again' }).toEqual(rest)
  expect(await repainted(), 'out: one repaint of the same document').toEqual({ sameDocument: true, oldRoots: 0 })

  // THE ONE VISIBLE CONSEQUENCE ON THE OWNER'S PAGES: at Mobile, Rail lists its links while you design and shows its
  // menu button only in Preview (`a1/1/style.css`'s ≤767 block keys on `js-enabled`)
  const header = (page) => page.frameLocator('iframe[title$="canvas"]').locator('body').evaluate((body) => {
    const doc = body.ownerDocument
    const shown = (s) => doc.defaultView.getComputedStyle(doc.querySelector(s)).display !== 'none'
    return { menu: shown('.a1-1__menu'), links: shown('.a1-1__nav') }
  })
  const devices = await page.locator('#editor-device [role="radio"]').count()
  await page.keyboard.press(String(devices))
  await expect.poll(() => header(page)).toEqual({ menu: false, links: true })
  await page.keyboard.press('p')
  await expect.poll(() => header(page)).toEqual({ menu: true, links: false })
  // …and since Story 9.1a wrote `nav-drawer`, pressing that menu button opens the drawer: the links show, the first
  // Escape is the drawer's (it shuts onto the button and Preview stays on), and the next one comes back
  const menu = page.frameLocator('iframe[title$="canvas"]').locator('.a1-1__menu')
  await menu.focus()
  await expect(menu, 'the control: the press lands on the button').toBeFocused()
  await page.keyboard.press('Enter')
  await expect(menu).toHaveAttribute('aria-expanded', 'true')
  expect(await header(page)).toEqual({ menu: true, links: true })
  await page.keyboard.press('Escape')
  await expect(menu).toHaveAttribute('aria-expanded', 'false')
  expect(await header(page)).toEqual({ menu: true, links: false })
  await expect(bar(page), 'the drawer took the first Escape, so Preview is still on').toBeVisible()
  await page.keyboard.press('Escape')
  await expect.poll(() => header(page)).toEqual({ menu: false, links: true })
})

test('R-175: a pointed section whose held-still part moves by itself carries B3a\'s PAUSED chip — and no other part does', async ({ page }) => {
  await open(page)
  const chips = () => inChrome(page, '[data-chrome="paused"]')
  expect(await chips(), 'none at rest: the page at rest is the site').toBe(0)
  expect(await marked(page)).toBe(0)

  // THE FIRST HALF: the sign-up form waits for a press, so a pointed Inline Row shows its outline and name tag and NO
  // chip — while Rail, since Story 9.1a, shrinks as the page scrolls (`header-scroll`, Shrink its default), so it has one
  await pointAt(page, '.a22-1')
  await expect.poll(() => inChrome(page, '[data-chrome="tag"]'), { message: 'the control: .a22-1 really is pointed at' }).toBe(1)
  expect(await chips(), '.a22-1 carries no PAUSED chip').toBe(0)
  await pointAt(page, '.a1-1')
  await expect.poll(chips, { message: '.a1-1 carries its header-scroll\'s PAUSED chip' }).toBe(1)

  // THE SECOND HALF: controls fixture 1's list declares `marquee`, which the table holds still and which moves by
  // itself — and Rail, no longer pointed, gives its chip up
  await pointAt(page, '.cx__features')
  await expect.poll(chips, { message: 'exactly one chip, on the list' }).toBe(1)
  const look = await page.evaluate(() => {
    const f = document.querySelector('section[aria-label="Canvas"] iframe')
    const fr = f.getBoundingClientRect()
    const k = fr.width / f.offsetWidth
    const doc = f.contentDocument
    const find = (sel) => [...doc.querySelectorAll('[data-inflozo-chrome]')].map((h) => h.shadowRoot?.querySelector(sel)).find(Boolean) ?? null
    const onScreen = (el) => {
      if (!el) return null
      const r = el.getBoundingClientRect()
      return { left: fr.left + r.left * k, top: fr.top + r.top * k, right: fr.left + r.right * k, bottom: fr.top + r.bottom * k }
    }
    const chip = find('[data-chrome="paused"]')
    const c = doc.defaultView.getComputedStyle(chip)
    const glyph = chip.querySelector('svg')
    const pill = document.querySelector('[data-section-pill]')?.getBoundingClientRect()
    return {
      words: chip.textContent, hidden: chip.getAttribute('aria-hidden'), events: c.pointerEvents, visibility: c.visibility,
      size: c.fontSize, weight: c.fontWeight, tracking: c.letterSpacing, family: c.fontFamily,
      ink: c.color, fill: c.backgroundColor, line: c.borderTopColor, radius: c.borderRadius, padding: c.padding, gap: c.gap,
      glyph: glyph && { size: glyph.getAttribute('width'), stroke: glyph.getAttribute('stroke-width') },
      chip: onScreen(chip), list: onScreen(doc.querySelector('.cx__features')), tag: onScreen(find('[data-chrome="tag"]')),
      pill: pill && { left: pill.left, top: pill.top, right: pill.right, bottom: pill.bottom },
    }
  })
  // B3a `:658-660`: "PAUSED" in literal capitals at 9.5/600 tracked .02em, the 9px pause glyph at a 2.4 stroke, `2px 8px`
  // and a 5px gap on the pill radius — in `ViewportChip`'s two rounded colours, B3a's #F4F1EC and #D8D2C7 being `paper`
  // (rgb 247 245 242) and `line-strong` (rgb 201 194 184), and its ink #6B6459 exactly `ink-soft-aa`
  expect(look.words).toBe('PAUSED')
  expect(look).toMatchObject({ hidden: 'true', events: 'none', visibility: 'visible', size: '9.5px', weight: '600', radius: '24px', padding: '2px 8px', gap: '5px' })
  expect(Math.abs(parseFloat(look.tracking) - 9.5 * 0.02)).toBeLessThan(0.01)
  expect(look.family).toMatch(/Inter/)
  expect([look.ink, look.fill, look.line]).toEqual(['rgb(107, 100, 89)', 'rgb(247, 245, 242)', 'rgb(201, 194, 184)'])
  expect(look.glyph).toEqual({ size: '9', stroke: '2.4' })
  // 8px inside the list's bottom-left corner, on screen — the section's top corners belong to the tag and the pill
  expect(Math.abs(look.chip.left - look.list.left - 8), JSON.stringify(look)).toBeLessThanOrEqual(1)
  expect(Math.abs(look.list.bottom - look.chip.bottom - 8), JSON.stringify(look)).toBeLessThanOrEqual(1)
  const meets = (a, b) => !!a && !!b && a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom
  expect(look.tag, 'the control: the name tag is drawn').not.toBeNull()
  expect(look.pill, 'the control: the section pill is drawn').not.toBeNull()
  expect(meets(look.chip, look.tag), 'clear of the name tag').toBe(false)
  expect(meets(look.chip, look.pill), 'clear of the section pill').toBe(false)

  // gone when the pointer leaves — and back on the SELECTED section, chosen from the keyboard
  await pointAway(page)
  await expect.poll(chips).toBe(0)
  const own = (await rows(page)).page
  await select(page, own[own.length - 1])
  await expect.poll(chips, { message: 'a selected section carries it too' }).toBe(1)

  // THE MATRIX'S "REPAINT AND RESTAMP" ROW. A restamp — a mode flip — keeps the nodes, so `core`'s handle and its
  // `paused` stand and the chip stays on the SAME list; a repaint — a change of visitor — stops `core` and starts it
  // over NEW nodes, and the chip is drawn again from the new handle's `paused`, the list still at rest
  const list = page.frameLocator('iframe[title$="canvas"]').locator('.cx__features')
  await list.evaluate((el) => { el.__painted = 'before' })
  await page.locator('section[aria-label="Canvas"]').focus()
  await page.keyboard.press('.')
  expect(await modeOf(page), 'the control: the mode really flipped').toBe('dark')
  await expect.poll(chips, { message: 'a restamp keeps the chip' }).toBe(1)
  expect(await list.evaluate((el) => el.__painted), 'on the same node').toBe('before')
  await page.keyboard.press('.')
  expect(await modeOf(page)).toBe('light')
  await page.locator('#editor-view-as').focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('#editor-view-as-menu [aria-current="true"]')).toBeFocused()
  await page.locator('#editor-view-as-menu [data-visitor="free"]').focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('#editor-view-as-menu')).toBeHidden()
  expect(await list.evaluate((el) => el.__painted ?? 'new'), 'the control: the visitor repainted the canvas').toBe('new')
  await expect.poll(chips, { message: 'a repaint draws the chip again, on the new node' }).toBe(1)
  expect((await branches(page))['.cx__features'], 'and the new list is at rest too').toBe(false)

  // and none in Preview, pointed or selected
  await page.locator('section[aria-label="Canvas"]').focus()
  await page.keyboard.press('p')
  await expect(bar(page)).toBeVisible()
  await pointAt(page, '.cx__features')
  expect(await chips(), 'nothing is pointed at in Preview').toBe(0)
  expect(await marked(page)).toBe(0)
  await page.keyboard.press('Escape')
  await expect.poll(chips, { message: 'the selection comes back with its chip' }).toBe(1)
})

test('in Preview only P, Esc, 1 2 3 and ⌘S act — L . [ ? do nothing — and the page\'s own email box takes a p', async ({ page }) => {
  const canvas = await open(page)
  await selectRinged(page)
  // ONE EDIT BEFORE PREVIEW, so a ⌘Z that reached the journal from in there would visibly take it back
  await page.locator('section[aria-label="Canvas"]').focus()
  await page.keyboard.press(']')
  await expect(counter(page), 'the control: the edit landed').toHaveText(/^2 of \d+$/)
  const before = { design: await counter(page).innerText(), mode: await modeOf(page), rows: (await rows(page)).all.length }
  await page.keyboard.press('p')
  await expect(bar(page)).toBeVisible()
  // the ring's own section is selected, so `[` `]`, Del, ⌘D, ⌘Z and ⇧⌘Z would each change the page if they reached it
  const dead = ['l', '.', '[', ']', '?', 'Shift+R', 'Delete', 'ControlOrMeta+d', 'ControlOrMeta+k', 'ControlOrMeta+z', 'ControlOrMeta+Shift+z']
  for (const key of dead) await page.keyboard.press(key)
  await expect(bar(page), 'still in Preview').toBeVisible()
  await expect(page.locator('dialog[open]'), 'no card, no confirm and no picker opened').toHaveCount(0)
  expect(await modeOf(page), '. did not flip the page').toBe(before.mode)
  // the devices DO act, from the keyboard as from the bar's own buttons, and both tracks agree
  const labels = await page.locator('#editor-device [role="radio"]').evaluateAll((els) => els.map((e) => e.getAttribute('aria-label')))
  for (const [n, label] of labels.entries()) {
    await page.keyboard.press(String(n + 1))
    await expect(bar(page).locator('[role="radio"][aria-checked="true"]'), `${n + 1} is ${label}`).toHaveAttribute('aria-label', label)
    expect(await deviceOf(page)).toBe(label)
  }
  await page.keyboard.press('1')
  // ⌘S DOES act in there: the edit made before Preview is owed, so the save sends it. The harness has no database, so the
  // write itself is refused — the SEND is what is asserted, and it is the only request this test makes
  const sent = page.waitForRequest((r) => r.method() === 'POST' && new URL(r.url()).pathname.endsWith('/sync'), { timeout: 5000 })
  await page.keyboard.press('ControlOrMeta+s')
  await sent
  await expect(bar(page), 'and Preview stays on').toBeVisible()
  // a link in the page goes nowhere: Enter on one is its click, which Preview still stops (AD-21) — given the time a
  // navigation would need to start, so "the same address" is a reading that could have failed
  const address = await canvas.locator('body').evaluate((b) => b.ownerDocument.location.href)
  const link = canvas.locator('.a1-1__items a[href]').first()
  // the control (standing rule 2): the link points somewhere ELSE, so "the same address" is a reading that could fail
  expect(await link.evaluate((a) => a.href), 'the control: the link leads away from the canvas').not.toBe(address)
  await link.focus()
  await page.keyboard.press('Enter')
  await page.waitForTimeout(300)
  expect(await canvas.locator('body').evaluate((b) => b.ownerDocument.location.href), 'the link did not navigate the canvas').toBe(address)
  await expect(bar(page)).toBeVisible()
  // the page's own field in Preview is a visitor's: a `p` is a letter there, and nothing leaves Preview
  const field = canvas.locator('.a22-1__field')
  await field.focus()
  await page.keyboard.type('p@example.com')
  await expect(field).toHaveValue('p@example.com')
  await expect(bar(page)).toBeVisible()
  // …and its submit goes nowhere: AD-21's trap holds in Preview too
  await page.keyboard.press('Enter')
  await page.waitForTimeout(300)
  expect(await canvas.locator('body').evaluate((b) => b.ownerDocument.location.href), 'the submit did not navigate the canvas').toBe(address)
  // Esc leaves from the page's own field too, and nothing the keys pressed in Preview happened
  await page.keyboard.press('Escape')
  await expect(bar(page)).toHaveCount(0)
  await expect(page.locator('#editor-layers'), 'L did not fold Layers').toBeVisible()
  await expect(counter(page), '[ and ] did not change the design, and ⌘Z did not take the edit before Preview back').toHaveText(before.design)
  expect((await rows(page)).all, 'Del and ⌘D did not touch the page').toHaveLength(before.rows)
  // the control for ⌘Z's silence in there: back to editing, the same key does take that edit back
  await page.locator('section[aria-label="Canvas"]').focus()
  await page.keyboard.press('ControlOrMeta+z')
  await expect(counter(page)).toHaveText(/^1 of \d+$/)
})

test('a module\'s own dialog in the page owns the first Esc in Preview, and the next one comes back', async ({ page }) => {
  const canvas = await open(page)
  await page.locator('section[aria-label="Canvas"]').focus()
  await page.keyboard.press('p')
  await expect(bar(page)).toBeVisible()
  // what a future lightbox does in Preview: a modal `<dialog>` in the page, focus inside it
  await canvas.locator('body').evaluate((body) => {
    const d = body.ownerDocument.createElement('dialog')
    d.id = 'probe-dialog'
    d.innerHTML = '<button type="button">A page control</button>'
    body.append(d)
    d.showModal()
    d.querySelector('button').focus()
  })
  await expect(canvas.locator('#probe-dialog')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(canvas.locator('#probe-dialog'), 'the first Esc is the dialog\'s').toBeHidden()
  await expect(bar(page), 'and Preview is still on').toBeVisible()
  await page.keyboard.press('Escape')
  await expect(bar(page), 'the next Esc comes back').toHaveCount(0)
})

test('WCAG 2.1.4: with the caret in a panel field or on the canvas, `p` types a p and nothing previews', async ({ page }) => {
  await open(page)
  const { page: own } = await rows(page)
  await select(page, own[0])
  await openGroup(page)
  const field = page.locator('#editor-controls input[type="text"]:visible').first()
  await field.focus()
  await expect(field, 'a field nothing focused would prove nothing').toBeFocused()
  const was = await field.inputValue()
  await page.keyboard.type('p')
  await expect(field).toHaveValue(`${was}p`)
  await expect(bar(page)).toHaveCount(0)
  // and in a canvas contenteditable, where the caret usually is
  await caretIntoCanvas(page)
  await page.keyboard.type('p')
  await expect(bar(page)).toHaveCount(0)
})

/* ── Story 5.16 — PAGE 2 (FR-D21, D5d, R-176 to R-180) ──────────────────────────────────────────────────────────
   The harness Home carries CI's one main feed (the post grid the Synthesis Defaults designate), so page 2 is walked on
   every commit: entered from D5d's row on the main feed's panel, left by the pill or the row, and edited like page 1.
   Every expectation that is a value — the rows page 2 lists, its pager, the address the header is told, the words — is
   DERIVED from the library's own `templateContext` and `lib/page-two.ts`, read from this checkout, never written here. */

const LIB = await import(new URL('../../packages/library/src/index.ts', import.meta.url).href)
const TWO = await import(new URL('../../apps/web/lib/page-two.ts', import.meta.url).href)

/** The page the canvas painted last — `editor.tsx` writes it beside `painted`. */
const pageOf = (page) => page.locator('iframe[title$="canvas"]').getAttribute('data-page')
/** D5d's row on the panel, and its radios. */
const pageRow = (page) => page.locator('#editor-controls [data-page-row]')
/** The pill at the ground's top, while page 2 is shown. */
const pagePill = (page) => page.locator('[data-page-two-pill]')

/** The harness's own local record (IndexedDB is per origin, and the harness names its own database): the doc keys it
 *  STORES. A page 2 that follows page 1 stores nothing, so its key is absent until the first change made on it. */
const storedKeys = (page) =>
  page.evaluate(() => new Promise((resolve, reject) => {
    const open = indexedDB.open('inflozo-doc-harness')
    open.onerror = () => reject(open.error)
    open.onsuccess = () => {
      const db = open.result
      const get = db.transaction('meta', 'readonly').objectStore('meta').get('00000000-0000-4000-8000-000000000009')
      get.onerror = () => reject(get.error)
      get.onsuccess = () => {
        resolve(Object.keys(get.result?.docs ?? {}))
        db.close()
      }
    }
  }))

/** The page's own rows, by instance id — a page-2 row's key is `index:<id>`, page 1's `home:<id>`. */
const ownIds = async (page) => (await rows(page)).page.map((k) => k.split(':').slice(1).join(':'))

/** The main feed's Layers row, found by what it carries: the one section whose panel draws D5d's row. */
async function feedRow(page) {
  for (const key of (await rows(page)).page) {
    await select(page, key)
    if ((await pageRow(page).count()) > 0) return key
  }
  throw new Error('no section on this page carries the Preview page row — the harness Home has lost its main feed')
}

/** Into page 2 from the keyboard alone: the main feed's panel, its row's checked radio, → */
async function toPageTwo(page) {
  await feedRow(page)
  await pageRow(page).locator('[role="radio"][aria-checked="true"]').focus()
  await page.keyboard.press('ArrowRight')
  await expect(page.locator('iframe[title$="canvas"]')).toHaveAttribute('data-page', '2')
}

test('Page 2: the main feed\'s row enters it, and page 2 is an EXACT copy of page 1 at /page/2/ — nothing stored', async ({ page }) => {
  const canvas = await open(page)
  const one = await ownIds(page)
  const key = await feedRow(page)
  // D5d's row: "Preview page", 1 and 2, 1 on — at the panel's foot, above "Reset this design"
  await expect(pageRow(page)).toContainText(TWO.PREVIEW_PAGE)
  // R-181: the note under the row says page 2 stands for every later page, and the group reads it as its description
  const note = pageRow(page).locator('[id$="-page-note"]')
  await expect(note).toHaveText(TWO.LATER_PAGES)
  expect(await pageRow(page).locator('[role="radiogroup"]').getAttribute('aria-describedby'), 'the row is described by its note').toBe(await note.getAttribute('id'))
  await expect(pageRow(page).locator('[role="radio"]')).toHaveText(['1', '2'])
  await expect(pageRow(page).locator('[role="radio"][aria-checked="true"]')).toHaveText('1')
  const footTop = await page.locator('#editor-controls button', { hasText: 'Reset this design' }).evaluate((b) => b.getBoundingClientRect().top)
  expect((await pageRow(page).boundingBox()).y, 'the row sits above the foot').toBeLessThan(footTop)
  // no other section of the page carries it (R-176's "Not offered: any other section")
  for (const other of (await rows(page)).page.filter((k) => k !== key)) {
    await select(page, other)
    await expect(pageRow(page), `${other} is not the main feed`).toHaveCount(0)
  }
  await select(page, key)
  // ONE REPAINT, never a reload: the canvas document is marked, and so is every section root
  await canvas.locator('body').evaluate((b) => {
    b.ownerDocument.defaultView.__before = true
    for (const root of b.querySelectorAll('#canvas > *')) root.dataset.before = ''
  })
  expect(await canvas.locator('#canvas > [data-before]').count(), 'the control: the roots carry the mark').toBeGreaterThan(0)
  await pageRow(page).locator('[role="radio"][aria-checked="true"]').focus()
  await page.keyboard.press('ArrowRight')
  await expect(page.locator('iframe[title$="canvas"]')).toHaveAttribute('data-page', '2')
  expect(await canvas.locator('body').evaluate((b) => b.ownerDocument.defaultView.__before), 'the canvas document is the same one').toBe(true)
  await expect(canvas.locator('#canvas > [data-before]'), 'every section root was painted anew').toHaveCount(0)
  expect(await said(page)).toBe(TWO.ENTERED_SAID)
  // focus STAYS on the row, now on 2 — the panel is the same section's across the switch
  await expect(pageRow(page).locator('[role="radio"][aria-checked="true"]')).toBeFocused()
  await expect(pageRow(page).locator('[role="radio"][aria-checked="true"]')).toHaveText('2')
  // AN EXACT COPY: every section of page 1, in order, under page 2's own key — and the marker says so
  expect(await ownIds(page)).toEqual(one)
  expect((await rows(page)).page.every((k) => k.startsWith('index:'))).toBe(true)
  await expect(page.locator('#editor-layers [data-auto-generated="page-2"]')).toHaveText(TWO.COPY_MARKER)
  await expect(page.locator('#editor-layers')).toContainText(`This page · Home · ${TWO.PAGE_TWO_WORDS}`, { ignoreCase: true })
  // …rendered at index.hbs with page 2's context, DERIVED: its rows, "2 / 5" with BOTH links, and its address
  const ctx = LIB.orbitWeekly.templateContext('index.hbs', 'second')
  const posts = ctx.ghost.posts.map((p) => p.title)
  await expect(canvas.locator('.a17-1__post-title')).toHaveText(posts)
  const pager = ctx.ghost.pagination
  await expect(canvas.locator('[class$="__numbers"]')).toHaveText(`${pager.page} / ${pager.pages}`)
  await expect(canvas.locator('.a17-1__newer')).toHaveAttribute('href', '/')
  await expect(canvas.locator('.a17-1__older')).toHaveAttribute('href', `/page/${pager.page + 1}/`)
  // THE HEADER IS TOLD /page/2/, so the menu's `/` item carries no `nav-current` (Ghost's exact match, `utils.js:61`)
  expect(ctx.site.currentUrl).toBe('/page/2/')
  const home = LIB.orbitWeekly.site().navigation.find((i) => i.url === '/')
  const cls = `.nav-${home.label.toLowerCase()}`
  expect(await canvas.locator(cls).count(), 'the control: the header draws the Home item').toBeGreaterThan(0)
  for (const c of await canvas.locator(cls).evaluateAll((els) => els.map((e) => e.className))) expect(c).not.toContain('nav-current')
  // NOTHING IS STORED: page 2 follows page 1, so no edit was made and the device holds no page-2 doc
  await expect(page.locator('#editor-undo')).toHaveAttribute('aria-disabled', 'true')
  expect(await storedKeys(page)).not.toContain('index')
  // and back on page 1 the same header marks Home again
  await pagePill(page).getByRole('button', { name: TWO.BACK_TO_PAGE_ONE }).focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('iframe[title$="canvas"]')).toHaveAttribute('data-page', '1')
  expect(await canvas.locator(cls).first().getAttribute('class')).toContain('nav-current')
})

test('Page 2 follows page 1 until its first change, which stores it; page 1 never follows back; ⌘Z and emptying follow again', async ({ page }) => {
  await open(page)
  const was = await ownIds(page)
  expect(was.length, 'the control: the harness Home has sections enough to move and remove').toBeGreaterThan(2)
  // (1) ON PAGE 1, a change: the second section moves down one
  await page.locator(`[data-layer-row="home:${was[1]}"]`).focus()
  await page.keyboard.press('Alt+ArrowDown')
  // R-210: Layers follows the canvas a frame later — each read below waits for it, and checks nothing different
  await expect.poll(() => ownIds(page)).not.toEqual(was)
  const one = await ownIds(page)
  // …and page 2, which follows, shows it
  await toPageTwo(page)
  expect(await ownIds(page), 'a following page 2 is page 1 as it stands').toEqual(one)
  await expect(page.locator('#editor-layers [data-auto-generated="page-2"]')).toBeVisible()
  // (2) THE FIRST CHANGE ON PAGE 2 — a section deleted through Layers — stores page 2 and the marker goes
  const gone = one[2]
  await select(page, `index:${gone}`)
  await page.keyboard.press('Delete')
  await expect.poll(() => ownIds(page)).toEqual(one.filter((id) => id !== gone))
  const two = await ownIds(page)
  await expect(page.locator('#editor-layers [data-auto-generated]')).toHaveCount(0)
  await expect.poll(() => storedKeys(page), { message: 'the first change stores page 2 under its own key' }).toContain('index')
  // (3) PAGE 1 STILL HAS IT (R-178)
  await pagePill(page).getByRole('button', { name: TWO.BACK_TO_PAGE_ONE }).focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('iframe[title$="canvas"]')).toHaveAttribute('data-page', '1')
  await expect.poll(() => ownIds(page)).toEqual(one)
  // (4) a later change to page 1 does not reach page 2
  await page.locator(`[data-layer-row="home:${one[one.length - 1]}"]`).focus()
  await page.keyboard.press('Alt+ArrowUp')
  await expect.poll(() => ownIds(page)).not.toEqual(one)
  await toPageTwo(page)
  await expect.poll(() => ownIds(page), { message: 'page 2 is its own now' }).toEqual(two)
  // (5) ⌘Z — ONE LIST FOR THE WHOLE PROJECT (Story 5.8): the first takes back page 1's move, the second page 2's
  // first change, and page 2 follows page 1 again, marker and all
  await page.locator('section[aria-label="Canvas"]').focus()
  await page.keyboard.press('ControlOrMeta+z')
  await expect.poll(() => ownIds(page), { message: 'the first ⌘Z undid page 1\'s move, which page 2 never had' }).toEqual(two)
  await page.keyboard.press('ControlOrMeta+z')
  await expect.poll(() => ownIds(page), { message: 'the second undid page 2\'s first change: it follows page 1 again' }).toEqual(one)
  await expect(page.locator('#editor-layers [data-auto-generated="page-2"]')).toHaveText(TWO.COPY_MARKER)
  // (6) REMOVING EVERY SECTION FROM PAGE 2 follows again too (AD-22)
  for (let n = 0; n < one.length; n++) {
    const left = (await rows(page)).page
    if (n > 0 && (await page.locator('#editor-layers [data-auto-generated="page-2"]').count()) > 0) break
    await select(page, left[0])
    await page.keyboard.press('Delete')
    // R-210: the rows follow a frame later — the next pass reads them once this delete has landed
    await expect.poll(async () => (await rows(page)).page).not.toEqual(left)
  }
  await expect(page.locator('#editor-layers [data-auto-generated="page-2"]'), 'emptied, page 2 follows page 1 again').toBeVisible()
  await expect.poll(() => ownIds(page)).toEqual(one)
  await expect(page.locator('iframe[title$="canvas"]')).toHaveAttribute('data-page', '2')
})

test('R-180: a site-wide section changed on page 2 asks first — Cancel changes nothing, the confirm reaches page 1; Hide keeps FR-D5\'s words', async ({ page }) => {
  const canvas = await open(page)
  await toPageTwo(page)
  const { site } = await rows(page)
  const header = site[0]
  await select(page, header)
  const name = (await page.locator(`[data-layer-row="${header}"] button[aria-label^="More for "]`).getAttribute('aria-label')).slice('More for '.length)
  await openEveryGroup(page)
  // a pill row of the header's own, and the root attribute it writes (AD-3)
  const row = page.locator('#editor-controls [id$="-control-nav-position"]')
  const attr = () => canvas.locator('[data-nav-position]').first().getAttribute('data-nav-position')
  const before = await attr()
  const checked = await row.locator('[role="radio"][aria-checked="true"]').innerText()
  await row.locator('[role="radio"][aria-checked="true"]').focus()
  await page.keyboard.press('ArrowRight')
  const dialog = page.locator('dialog[open]')
  await expect(dialog).toBeVisible()
  await expect(dialog.locator('h2')).toHaveText(TWO.SITE_WIDE_ASK.title(name))
  await expect(dialog).toContainText(TWO.SITE_WIDE_ASK.body)
  await expect(page.locator('dialog[open] [data-cancel]'), 'it opens on Cancel').toBeFocused()
  // CANCEL CHANGES NOTHING — not the canvas, not the panel, not the undo arrow
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
  expect(await attr()).toBe(before)
  await expect(row.locator('[role="radio"][aria-checked="true"]'), 'the panel still shows the value in force').toHaveText(checked)
  await expect(page.locator('#editor-undo')).toHaveAttribute('aria-disabled', 'true')
  // CHANGE IT EVERYWHERE lands it
  await row.locator('[role="radio"][aria-checked="true"]').focus()
  await page.keyboard.press('ArrowRight')
  await expect(dialog).toBeVisible()
  await page.keyboard.press('Tab')
  await expect(dialog.getByRole('button', { name: TWO.SITE_WIDE_ASK.confirm })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(dialog).toHaveCount(0)
  const changed = await attr()
  expect(changed, 'the confirmed change lands on the canvas').not.toBe(before)
  // A SECOND CHANGE DOES NOT ASK: the section asked once on this visit to page 2
  await row.locator('[role="radio"][aria-checked="true"]').focus()
  await page.keyboard.press('ArrowRight')
  await expect(dialog).toHaveCount(0)
  const last = await attr()
  expect(last).not.toBe(changed)
  // …and it reached PAGE 1: one header for the whole site (FR-D5)
  await pagePill(page).getByRole('button', { name: TWO.BACK_TO_PAGE_ONE }).focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('iframe[title$="canvas"]')).toHaveAttribute('data-page', '1')
  expect(await attr(), 'page 1 carries the header as page 2 changed it').toBe(last)
  // NOTHING NEW ASKS ON PAGE 1
  await select(page, header)
  await openEveryGroup(page)
  await row.locator('[role="radio"][aria-checked="true"]').focus()
  await page.keyboard.press('ArrowRight')
  await expect(dialog, 'page 1 asks nothing').toHaveCount(0)
  // A FRESH VISIT TO PAGE 2 ASKS AGAIN — the asks are forgotten when page 2 is left
  await toPageTwo(page)
  await select(page, header)
  await openEveryGroup(page)
  await row.locator('[role="radio"][aria-checked="true"]').focus()
  await page.keyboard.press('ArrowRight')
  await expect(dialog, 'the next visit asks again').toBeVisible()
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
  // HIDE ON PAGE 2 asks with FR-D5's own words, as it does on every page
  await page.locator(`[data-layer-row="${header}"]`).focus()
  await page.keyboard.press(' ')
  await expect(dialog).toBeVisible()
  await expect(dialog.locator('h2')).toHaveText(`Hide ${name}?`)
  await expect(dialog).toContainText('This section is site-wide: it is one shared thing that appears on every template of your site')
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
})

test('the pill: its words, focus to the canvas and "Back to page 1." — the row leaves too, keeping focus; Preview shows no pill', async ({ page }) => {
  await open(page)
  await toPageTwo(page)
  const pill = pagePill(page)
  await expect(pill).toBeVisible()
  await expect(pill).toContainText(TWO.PAGE_TWO_WORDS)
  // "Page 2" is WORDS, and "Back to page 1" is the one control, named by its own words (WCAG 2.5.3)
  await expect(pill.getByRole('button')).toHaveCount(1)
  await expect(pill.getByRole('button')).toHaveAccessibleName(TWO.BACK_TO_PAGE_ONE)
  // PREVIEW ON PAGE 2 SHOWS PAGE 2 WITH NO PILL, and comes back to page 2 with it
  await page.locator('section[aria-label="Canvas"]').focus()
  await page.keyboard.press('p')
  await expect(bar(page)).toBeVisible()
  await expect(pill).toBeHidden()
  await expect(page.locator('iframe[title$="canvas"]')).toHaveAttribute('data-page', '2')
  // NO PAGE 3 (R-177): Enter on "Older posts →" is its click, and nothing navigates — read 300ms later, so a navigation
  // would have had time to start
  const canvas = page.frameLocator('iframe[title$="canvas"]')
  const address = await canvas.locator('body').evaluate((b) => b.ownerDocument.location.href)
  const older = canvas.locator('.a17-1__older')
  expect(await older.evaluate((a) => a.href), 'the control: the link leads away from the canvas').not.toBe(address)
  await older.focus()
  await page.keyboard.press('Enter')
  await page.waitForTimeout(300)
  expect(await canvas.locator('body').evaluate((b) => b.ownerDocument.location.href), 'Older posts did not navigate the canvas').toBe(address)
  await expect(page.locator('iframe[title$="canvas"]')).toHaveAttribute('data-page', '2')
  await page.keyboard.press('Escape')
  await expect(pill).toBeVisible()
  await expect(page.locator('iframe[title$="canvas"]')).toHaveAttribute('data-page', '2')
  // the pill's way back: page 1, focus on the canvas, and it is said
  await pill.getByRole('button').focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('iframe[title$="canvas"]')).toHaveAttribute('data-page', '1')
  await expect(pill).toHaveCount(0)
  expect(await focused(page)).toBe('SECTION[Canvas]')
  expect(await said(page)).toBe(TWO.LEFT_SAID)
  // the row's way back keeps focus ON the row, now on 1
  await toPageTwo(page)
  await pageRow(page).locator('[role="radio"][aria-checked="true"]').focus()
  await page.keyboard.press('ArrowLeft')
  await expect(page.locator('iframe[title$="canvas"]')).toHaveAttribute('data-page', '1')
  await expect(pageRow(page).locator('[role="radio"][aria-checked="true"]')).toHaveText('1')
  await expect(pageRow(page).locator('[role="radio"][aria-checked="true"]')).toBeFocused()
  expect(await said(page)).toBe(TWO.LEFT_SAID)
})

test('no key changes the page, the `?` card lists none, and on page 2 the Tab budget is still counted off the page (FR-D21)', async ({ page }) => {
  await open(page)
  await toPageTwo(page)
  // nothing selected, so Delete and Backspace have nothing to act on
  await page.locator('section[aria-label="Canvas"]').focus()
  await page.keyboard.press('Escape')
  const keys = [...[...Array(94).keys()].map((n) => String.fromCharCode(33 + n)), 'Space', 'Enter', 'Delete', 'Backspace']
  for (const key of keys) {
    await page.locator('section[aria-label="Canvas"]').focus()
    await page.keyboard.press(key)
    if ((await page.locator('dialog[open]').count()) > 0 || (await page.locator('#editor-preview-bar').count()) > 0) await page.keyboard.press('Escape')
    expect(await pageOf(page), `${key} changed the page`).toBe('2')
  }
  // `l` folded Layers along the way; the walk below starts from the panels as they were
  if (!(await page.locator('#editor-layers').isVisible())) {
    await page.locator('section[aria-label="Canvas"]').focus()
    await page.keyboard.press('l')
  }
  await expect(page.locator('#editor-layers')).toBeVisible()
  // the `?` card, which lists exactly the keys that work (R-145), has no row for a page
  await page.locator('section[aria-label="Canvas"]').focus()
  await page.keyboard.press('?')
  const sheet = page.locator('dialog[open][data-shortcuts-sheet]')
  await expect(sheet).toBeVisible()
  await expect(sheet).not.toContainText(/page 2|preview page|back to page/i)
  await page.keyboard.press('Escape')
  // UX-DR9 ON PAGE 2: the budget counted off the page — the pill's one button among the canvas's stops — and the walk
  // passes the canvas container once, the pill after it, and never a stop inside the site. It starts ON the shell's
  // first stop, D8c's skip link: a blur leaves the browser's sequential-navigation point where focus was, so only a
  // focus at the top really starts the walk at the top — and the link is one of the header's own stops, counted
  await page.locator('[data-skip-canvas]').focus()
  const budget = (await stopsIn(page, 'header')) + (await stopsIn(page, '#editor-layers')) +
    1 + (await stopsIn(page, 'section[aria-label="Canvas"]')) + (await stopsIn(page, '#editor-controls'))
  const stops = []
  for (let n = 0; n < budget - 1; n++) {
    await page.keyboard.press('Tab')
    stops.push(await page.evaluate(() => {
      const d = document.activeElement
      if (!d) return 'nothing'
      if (d.tagName === 'IFRAME') return 'INSIDE THE CANVAS'
      if (d.closest('[data-page-two-pill]')) return 'PILL'
      const label = d.getAttribute('aria-label')
      return `${d.tagName}${d.id ? `#${d.id}` : ''}${label ? `[${label}]` : ''}`
    }))
  }
  expect(stops).not.toContain('INSIDE THE CANVAS')
  const at = stops.indexOf('SECTION[Canvas]')
  expect(at).toBeGreaterThan(-1)
  expect(stops.filter((s) => s === 'PILL')).toHaveLength(1)
  expect(stops.indexOf('PILL'), 'the pill comes after the canvas container').toBeGreaterThan(at)
  expect(stops.indexOf('BUTTON[Collapse controls]')).toBeGreaterThan(stops.indexOf('PILL'))
})

test('page 2 stops being offered while it is shown — page 1 loses its main feed to a redo — and the canvas goes back to page 1 and says why', async ({ page }) => {
  await open(page)
  // page 1's main feed deleted, and put back: the history now holds a change that takes it away again
  const feed = await feedRow(page)
  await page.keyboard.press('Delete')
  await expect(page.locator(`[data-layer-row="${feed}"]`), 'the control: the feed is gone from page 1').toHaveCount(0)
  await page.locator('section[aria-label="Canvas"]').focus()
  await page.keyboard.press('ControlOrMeta+z')
  await expect(page.locator(`[data-layer-row="${feed}"]`)).toHaveCount(1)
  // onto page 2, and the redo — ONE LIST FOR THE WHOLE PROJECT (Story 5.8) — deletes page 1's feed from there
  await toPageTwo(page)
  await page.locator('section[aria-label="Canvas"]').focus()
  await page.keyboard.press('ControlOrMeta+Shift+z')
  await expect(page.locator('iframe[title$="canvas"]'), 'never a paint of a page that does not exist').toHaveAttribute('data-page', '1')
  await expect(pagePill(page)).toHaveCount(0)
  expect(await said(page)).toMatch(new RegExp(`^${TWO.BACK_TO_PAGE_ONE}: `))
  // and page 1 really has no main feed, so no section's panel offers page 2 (R-176)
  for (const key of (await rows(page)).page) {
    await select(page, key)
    await expect(pageRow(page), `${key} offers no page 2`).toHaveCount(0)
  }
})

// ── Story 5.19 — THE MAIN FEED AND P0·5's DATA GROUP (FR-H2, D5c) ────────────────────────────────────────────────
//
// The harness Home's post grid is its main feed (derived from the Synthesis Defaults, above). Every word below is read
// from the one list that prints it — `lib/data-group.ts` and the engine's `DATA_WORDS` — never written here (R-170).

const WORDS = await import(new URL('../../apps/web/lib/data-group.ts', import.meta.url).href)
const RUNTIME = await import(new URL('../../packages/section-runtime/src/index.ts', import.meta.url).href)

/** The one Layers row carrying D5c's chip — the main feed — and how many carry one at all. */
const chipRow = (page) => page.locator('[data-layer-row]:has([data-main-feed-chip])')
const mainKey = (page) => chipRow(page).getAttribute('data-layer-row')
const nameOf = async (page, key) => (await page.locator(`[data-layer-row="${key}"] button[aria-label^="More for "]`).getAttribute('aria-label')).slice('More for '.length)

/** A popover menu row, reached from the keyboard: ↓ until the focused row reads `label` — never a pointer. */
async function menuTo(page, label) {
  // the popover opens and takes focus a frame after the key (review, 2026-09-25: CI pressed ↓ before it had)
  await page.locator(':popover-open').first().waitFor()
  // …and FOCUS reaches its current row a frame later still (R-171's `openMenu`): on the runner at Story 5.21's `c7a40bce`
  // ten ↓ went to the Source trigger, whose words are its value ("Latest"), before focus entered the menu — so wait for the
  // focused element to be inside the open popover. Every menu wraps (`lib/menu.ts`), so any starting row reaches `label`.
  await page.waitForFunction(() => [...document.querySelectorAll(':popover-open')].some((p) => p.contains(document.activeElement)))
  const seen = []
  for (let guard = 0; guard < 12; guard++) {
    const at = await page.evaluate(() => document.activeElement?.textContent?.trim() ?? '')
    if (at === label) return
    seen.push(at)
    await page.keyboard.press('ArrowDown')
  }
  // the error names what was focused and what the open popovers hold, so a red run on a runner can be read
  const state = await page.evaluate(() => ({
    active: `${document.activeElement?.tagName}#${document.activeElement?.id}`,
    popovers: [...document.querySelectorAll(':popover-open')].map((p) => `${p.id}: ${[...p.querySelectorAll('li,button,[role=option],[role=menuitem]')].map((r) => r.textContent.trim()).filter(Boolean).slice(0, 12).join(' | ')}`),
  }))
  throw new Error(`no menu row reads "${label}" — focused ${JSON.stringify(seen)} — ${JSON.stringify(state)}`)
}

/** A Layers row's `⋯` item, by keyboard: the `⋯`, Enter, ↓ to the item, Enter. */
async function rowItem(page, key, label) {
  await page.locator(`[data-layer-row="${key}"] button[aria-label^="More for "]`).focus()
  await page.keyboard.press('Enter')
  await expect(page.locator(':popover-open')).toBeVisible()
  await menuTo(page, label)
  await page.keyboard.press('Enter')
}

/** The `⋯` menu's words for a row, read and closed again. */
async function rowMenuWords(page, key) {
  await page.locator(`[data-layer-row="${key}"] button[aria-label^="More for "]`).focus()
  await page.keyboard.press('Enter')
  const words = await page.locator(':popover-open li').allInnerTexts()
  await page.keyboard.press('Escape')
  return words.map((w) => w.trim())
}

/** ⌘K from the main feed, and Three Up placed under it: the key of the row it lands on. */
async function placeSecondGrid(page) {
  const own = (await rows(page)).page
  await select(page, await mainKey(page))
  await page.locator('section[aria-label="Canvas"]').focus()
  await page.keyboard.press('ControlOrMeta+k')
  await expect(picker(page)).toBeVisible()
  await picker(page).locator('[data-cell][data-design="a17/1"]').first().focus()
  await page.keyboard.press('Enter')
  await expect(picker(page)).toHaveCount(0)
  // R-210: Layers follows the canvas a frame later — the check waits for it, and checks nothing different
  await expect.poll(async () => (await rows(page)).page.filter((k) => !own.includes(k)), { message: 'one section placed' }).toHaveLength(1)
  const added = (await rows(page)).page.filter((k) => !own.includes(k))
  return added[0]
}

/** The Data accordion opened on the selected section, from the keyboard. */
async function openData(page) {
  const group = page.locator('#editor-controls button[aria-expanded]').filter({ hasText: /^Data$/i })
  await expect(group).toHaveCount(1)
  if ((await group.getAttribute('aria-expanded')) === 'false') {
    await group.focus()
    await page.keyboard.press('Enter')
  }
  await expect(page.locator('#editor-controls [data-data-group]')).toBeVisible()
  return page.locator('#editor-controls [data-data-group]')
}

const canvasFrame = (page) => page.frameLocator('iframe[title$="canvas"]')

test('5.19 · ⌘K places a second Three Up, which lands SECONDARY — no chip, no pager — with a Data group of its own', async ({ page }) => {
  await open(page)
  const main = await mainKey(page)
  expect(main, 'the control: the harness Home has its main feed').not.toBeNull()
  await expect(chipRow(page)).toHaveCount(1)
  const added = await placeSecondGrid(page)
  expect(await said(page), 'a secondary feed is announced as an ordinary placement').toBe(`${await nameOf(page, added)} added`)
  await expect(chipRow(page)).toHaveCount(1)
  expect(await mainKey(page), 'the main feed stays where it was').toBe(main)
  // the canvas: two grids, and ONE pager — the secondary feed draws none
  await expect(canvasFrame(page).locator('#canvas section.a17-1')).toHaveCount(2)
  await expect(canvasFrame(page).locator('#canvas .a17-1__pager')).toHaveCount(1)
  // its Data group: Source Latest, Count at the page size, Order Newest — P0·5's rows over its own query
  await select(page, added)
  const data = await openData(page)
  await expect(data.locator('button[id$="-source"]')).toContainText('Latest')
  await expect(data.locator('[role="group"][id$="-count"]')).toContainText('12')
  await expect(data.locator('[role="radio"][aria-checked="true"]')).toHaveText('Newest')
  // the MAIN feed's Data group is D5c's: its Count alone, greyed at the page size, with the sentence
  await select(page, main)
  const mainData = await openData(page)
  await expect(mainData).toContainText(RUNTIME.DATA_WORDS.mainCount)
  // Story 7.9 (DW-254): the harness has no project of its own, so its Count draws NO "Theme settings ↗" — the matrix's
  // "harness draws no link" row. The control: the same selector finds the bar's own Theme settings link on this page, so a
  // zero inside the Data group is the link's absence and never a selector that matches nothing
  await expect(page.locator('#editor-theme-settings')).toHaveAttribute('href', /\/settings$/)
  await expect(mainData.locator('a[href$="/settings"]')).toHaveCount(0)
  await expect(mainData.getByText(WORDS.THEME_SETTINGS_LINK)).toHaveCount(0)
  await expect(mainData.locator('button[id$="-source"]')).toHaveCount(0)
  await expect(mainData.locator('[role="radiogroup"]')).toHaveCount(0)
  await expect(page.locator('#editor-panel-main-feed')).toHaveText(WORDS.MAIN_FEED)
  // ONE ⌘Z takes the placement away
  await page.keyboard.press('ControlOrMeta+z')
  await expect(page.locator(`[data-layer-row="${added}"]`)).toHaveCount(0)
})

test('5.19 · Make this the main feed moves the chip in ONE edit, said aloud; Delete hands it on, and one ⌘Z brings both back', async ({ page }) => {
  await open(page)
  const main = await mainKey(page)
  const added = await placeSecondGrid(page)
  // offered on the secondary feed, second in its menu after Hide (R-126); absent on the main feed and a non-feed row
  expect(await rowMenuWords(page, added)).toEqual(['Hide', WORDS.MAKE_MAIN_FEED, 'Rename', 'Duplicate', 'Delete'])
  expect(await rowMenuWords(page, main)).not.toContain(WORDS.MAKE_MAIN_FEED)
  const other = (await rows(page)).page.find((k) => k !== main && k !== added)
  expect(await rowMenuWords(page, other)).not.toContain(WORDS.MAKE_MAIN_FEED)

  await rowItem(page, added, WORDS.MAKE_MAIN_FEED)
  await expect.poll(() => mainKey(page)).toBe(added)
  expect(await said(page)).toBe(WORDS.NOW_MAIN(await nameOf(page, added)))
  await expect(canvasFrame(page).locator('#canvas .a17-1__pager'), 'still one pager — now the new main feed\'s').toHaveCount(1)
  await page.locator('section[aria-label="Canvas"]').focus()
  await page.keyboard.press('ControlOrMeta+z')
  await expect.poll(() => mainKey(page), { message: 'one ⌘Z undoes the reassignment' }).toBe(main)

  // Delete the main feed: the next visible feed below takes the flag IN THE SAME EDIT, and the sentence says both
  const mainName = await nameOf(page, main)
  await select(page, main)
  await page.keyboard.press('Delete')
  await expect(page.locator(`[data-layer-row="${main}"]`)).toHaveCount(0)
  await expect.poll(() => mainKey(page)).toBe(added)
  expect(await said(page)).toBe(WORDS.withTransfer(`${mainName} removed`, await nameOf(page, added)))
  await page.keyboard.press('ControlOrMeta+z')
  await expect.poll(() => mainKey(page), { message: 'one ⌘Z restores the feed AND its flag' }).toBe(main)
  await expect(chipRow(page)).toHaveCount(1)
})

test('5.19 · ⌘D on the main feed gives a copy that is never the main feed', async ({ page }) => {
  await open(page)
  const main = await mainKey(page)
  const before = (await rows(page)).page
  await select(page, main)
  await page.keyboard.press('ControlOrMeta+d')
  await expect.poll(async () => (await rows(page)).page.length).toBe(before.length + 1)
  await expect(chipRow(page)).toHaveCount(1)
  expect(await mainKey(page)).toBe(main)
  await expect(canvasFrame(page).locator('#canvas .a17-1__pager'), 'the copy draws no pager of its own').toHaveCount(1)
})

// DW-257 (Story 5.24d) — THE MAIN-FEED RULE'S OTHER DOORS, on every commit. The server door is `read.ts`'s `designateAll`,
// which the harness now opens through too (its Home carries no flag of its own: the stops above see the rule's choice).
// The local hydrate is the second door, and the paint's edit read the third.
test('DW-257: the local hydrate is a door the rule stands at — a kept copy with no main feed opens with exactly one', async ({ page }) => {
  const PROJECT = '00000000-0000-4000-8000-000000000009'
  await open(page)
  await expect(chipRow(page), 'the control: the harness Home opens with its main feed').toHaveCount(1)
  // the editor's own record of this project, written as it opened: every Home flag taken off, as a copy kept on a device
  // from before the rule holds it, and the first row renamed, so the reload is seen to open from THIS copy
  const kept = 'Kept on this device'
  const unflag = () => page.evaluate(({ id, name }) => new Promise((resolve, reject) => {
    const req = indexedDB.open('inflozo-doc-harness')
    req.onerror = () => reject(req.error)
    req.onsuccess = () => {
      const db = req.result
      const store = db.transaction('meta', 'readwrite').objectStore('meta')
      const get = store.get(id)
      get.onerror = () => reject(get.error)
      get.onsuccess = () => {
        const row = get.result
        if (!row?.docs?.home) { db.close(); resolve(false); return }
        row.docs.home.instances = row.docs.home.instances.map((i, n) => ({ ...i, isMainFeed: false, ...(n === 0 ? { layerName: name } : {}) }))
        const put = store.put(row)
        put.onerror = () => reject(put.error)
        put.onsuccess = () => { db.close(); resolve(true) }
      }
    }
  }), { id: PROJECT, name: kept })
  await expect.poll(unflag, 'the editor has written its local record').toBe(true)
  await page.reload()
  await expect(canvasFrame(page).locator('#canvas > *').first()).toBeVisible()
  await expect(page.locator('[data-layer-row]').filter({ hasText: kept }), 'the control: the reload opened from the kept copy').toHaveCount(1)
  await expect(chipRow(page), 'repaired as it entered: exactly one main feed').toHaveCount(1)
})

test('DW-257: an edit that needs a read no press made asks for it exactly once — a secondary feed set to By tag, on the site\'s content', async ({ page }) => {
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-site': 'surfaces' })
  await answeringSite(page)
  const asked = []
  page.on('request', (r) => {
    if (r.method() === 'GET' && r.url().includes('/ghost/api/content/')) asked.push(r.url())
  })
  await open(page)
  await expect(page.locator('iframe[title$="canvas"]'), 'the control: the page is drawn from the site').toHaveAttribute('data-source', 'site')
  // a secondary feed — the main feed's copy, whose own query is one the page already read
  const main = await mainKey(page)
  const own = (await rows(page)).page
  await select(page, main)
  await page.keyboard.press('ControlOrMeta+d')
  await expect.poll(async () => (await rows(page)).page.length).toBe(own.length + 1)
  const copy = (await rows(page)).page.find((k) => !own.includes(k))
  await select(page, copy)
  const data = await openData(page)
  // THE EDIT: its Source set to By tag — a tag filter no press has read
  const tagged = (url) => /[?&]filter=tag(%3A|:)/.test(url)
  await data.locator('button[id$="-source"]').focus()
  await page.keyboard.press('Enter')
  await menuTo(page, LIB.POST_SOURCE_WORDS.tag)
  await page.keyboard.press('Enter')
  await expect(data.locator('button[id$="-source"]')).toContainText(LIB.POST_SOURCE_WORDS.tag)
  await expect.poll(() => asked.filter(tagged).length, 'the paint asked for the read the edit needs').toBeGreaterThan(0)
  await expect(page.locator('iframe[title$="canvas"]'), 'and drew the page from the site when it landed — never dropped whole to the sample').toHaveAttribute('data-source', 'site')
  await page.waitForTimeout(1500)
  // the feed's query in both orders (the panel's Order reads either): each a read of its own, and each asked ONCE
  const reads = asked.filter(tagged)
  expect(reads, 'each read the edit needs, asked exactly once').toEqual([...new Set(reads)])
})

test('5.19 · Source and the picked list from the keyboard: Hand-picked, three picks, and ⌥↓ moves one — announced', async ({ page }) => {
  await open(page)
  const added = await placeSecondGrid(page)
  await select(page, added)
  const data = await openData(page)
  // Source → Hand-picked: Enter opens P0·5's select on its value, ↓ to the choice, Enter
  await data.locator('button[id$="-source"]').focus()
  await page.keyboard.press('Enter')
  await menuTo(page, LIB.POST_SOURCE_WORDS.picked)
  await page.keyboard.press('Enter')
  await expect(data.locator('button[id$="-source"]')).toContainText(LIB.POST_SOURCE_WORDS.picked)
  await expect(data.locator('[data-picked-list]')).toContainText(WORDS.NO_PICKS)
  // nothing picked is zero items: the secondary feed leaves the canvas, heading and all, and its row stays
  await expect(canvasFrame(page).locator('#canvas section.a17-1')).toHaveCount(1)
  await expect(page.locator(`[data-layer-row="${added}"]`)).toHaveCount(1)
  // Count and Order grey with P0·5's sentences
  await expect(data).toContainText(RUNTIME.DATA_WORDS.pickedCount)
  await expect(data).toContainText(RUNTIME.DATA_WORDS.pickedOrder)
  // three picks, each from the search: Enter opens it on its field, Tab reaches the first match, Enter picks
  const search = data.locator('button[id$="-search"]')
  for (let n = 0; n < 3; n++) {
    await search.focus()
    await page.keyboard.press('Enter')
    await expect(page.locator(':popover-open input[type="search"]')).toBeFocused()
    await page.keyboard.press('Tab')
    await page.keyboard.press('Enter')
    await page.keyboard.press('Escape')
  }
  await expect(data.locator('[data-picked-count]')).toHaveText(WORDS.PICKED(3))
  const picks = () => data.locator('[data-pick] span.truncate').allInnerTexts()
  const drawn = () => canvasFrame(page).locator('#canvas section.a17-1').nth(1).locator('.a17-1__post-title').allInnerTexts()
  const first = await picks()
  expect(await drawn(), 'the canvas draws the picks in the picked order').toEqual(first)
  // ⌥↓ on the first handle: it moves one down, the move is said in P0·3's words, and the canvas follows
  await data.locator('[data-pick-handle="0"]').focus()
  await page.keyboard.press('Alt+ArrowDown')
  await expect.poll(picks).toEqual([first[1], first[0], first[2]])
  await expect(data.locator('[data-picked-list] [aria-live="polite"]')).toHaveText(RUNTIME.movedTo(1, 3))
  await expect.poll(drawn).toEqual([first[1], first[0], first[2]])
  await expect(data.locator('[data-pick-handle="1"]'), 'focus follows the moved pick').toBeFocused()
  // a switch of Source loses nothing: Latest, then Hand-picked again, and the picks are as they were
  await data.locator('button[id$="-source"]').focus()
  await page.keyboard.press('Enter')
  await menuTo(page, LIB.POST_SOURCE_WORDS.latest)
  await page.keyboard.press('Enter')
  await data.locator('button[id$="-source"]').focus()
  await page.keyboard.press('Enter')
  await menuTo(page, LIB.POST_SOURCE_WORDS.picked)
  await page.keyboard.press('Enter')
  await expect.poll(picks).toEqual([first[1], first[0], first[2]])
})

test('5.19 · AD-37: the canvas at rest carries no chrome — the MAIN FEED chip is drawn only on a selected or pointed main feed', async ({ page }) => {
  await open(page)
  expect(await marked(page), 'at rest the page is the site').toBe(0)
  expect(await inChrome(page, '[data-chrome="main-feed"]')).toBe(0)
  await select(page, await mainKey(page))
  await expect.poll(() => inChrome(page, '[data-chrome="main-feed"]'), { message: 'selected: the chip on its outline' }).toBe(1)
  await page.keyboard.press('Escape')
  await expect.poll(() => inChrome(page, '[data-chrome="main-feed"]'), { message: 'deselected: gone' }).toBe(0)
  // a section that is not the main feed never carries it
  const main = await mainKey(page)
  await select(page, (await rows(page)).page.find((k) => k !== main))
  expect(await inChrome(page, '[data-chrome="main-feed"]')).toBe(0)
  // pointed (synthesized, as R-175's stop does): drawn beside the name tag, never over it (R-125)
  await pointAt(page, '.a17-1')
  await expect.poll(() => inChrome(page, '[data-chrome="tag"]')).toBe(1)
  await expect.poll(() => inChrome(page, '[data-chrome="main-feed"]')).toBe(1)
  const overlap = await canvasFrame(page).locator('body').evaluate((body) => {
    const host = [...body.ownerDocument.querySelectorAll('[data-inflozo-chrome]')].find((h) => h.shadowRoot?.querySelector('[data-chrome="main-feed"]'))
    const chip = host.shadowRoot.querySelector('[data-chrome="main-feed"]').getBoundingClientRect()
    const tag = host.shadowRoot.querySelector('[data-chrome="tag"]').getBoundingClientRect()
    return chip.left < tag.right && tag.left < chip.right && chip.top < tag.bottom && tag.top < chip.bottom
  })
  expect(overlap, 'the chip never covers the name tag').toBe(false)
})

test('5.19 · the first feed placed on a page with none lands as the MAIN feed, and says so', async ({ page }) => {
  await open(page)
  const main = await mainKey(page)
  // delete the harness Home's only feed: zero feeds, allowed — no chip anywhere
  await select(page, main)
  await page.keyboard.press('Delete')
  await expect(page.locator(`[data-layer-row="${main}"]`)).toHaveCount(0)
  await expect(chipRow(page)).toHaveCount(0)
  // ⌘K from the first section left, and Three Up placed: it takes the flag in the placement's own edit
  const own = (await rows(page)).page
  await select(page, own[0])
  await page.locator('section[aria-label="Canvas"]').focus()
  await page.keyboard.press('ControlOrMeta+k')
  await expect(picker(page)).toBeVisible()
  await picker(page).locator('[data-cell][data-design="a17/1"]').first().focus()
  await page.keyboard.press('Enter')
  await expect(picker(page)).toHaveCount(0)
  // R-210: Layers follows the canvas a frame later — the check waits for it, and checks nothing different
  await expect.poll(async () => (await rows(page)).page.some((k) => !own.includes(k)), { message: 'one section placed' }).toBe(true)
  const added = (await rows(page)).page.find((k) => !own.includes(k))
  await expect.poll(() => mainKey(page)).toBe(added)
  expect(await said(page)).toBe(WORDS.ADDED_AS_MAIN(await nameOf(page, added)))
  await expect(canvasFrame(page).locator('#canvas .a17-1__pager'), 'the new main feed draws the pager').toHaveCount(1)
  // one ⌘Z takes the placement away, flag and all
  await page.locator('section[aria-label="Canvas"]').focus()
  await page.keyboard.press('ControlOrMeta+z')
  await expect(page.locator(`[data-layer-row="${added}"]`)).toHaveCount(0)
  await expect(chipRow(page)).toHaveCount(0)
})

// ── Story 5.20 — THE PAYWALL CANVAS, A TEMPLATE SURFACE (R-146's walk of the wiring; the stack is the deployed walk's) ──

const PAYWALL = await import(new URL('../../apps/web/lib/paywall.ts', import.meta.url).href)
const P = PAYWALL.PAYWALL_WORDS
const surfaceBox = (page) => canvasFrame(page).locator('[data-inflozo-box]')

/** Template ▾, then End — the Template surfaces group is the menu's last — then ↑ to Paywall (Story 7.13: Editor cards
 *  follows it), and Enter: one soft navigation, the editor mounted across it, and the Paywall canvas painted. */
async function openPaywall(page) {
  await open(page)
  await page.locator('#editor-template').focus()
  await page.keyboard.press('Enter')
  // the menu opens ON ITS CHECKED ROW a frame after the key (R-171) — the next key waits for it, as `menuTo` does
  await expect(page.locator('[data-canvas="home"]')).toBeFocused()
  await page.keyboard.press('End')
  // Story 7.13: Editor cards is the last canvas row, Paywall the one above it — and since Story 7.16b "New template" and
  // Story 7.16a's "Manage routes" close the menu under its rule, so Paywall is three above the end
  await page.keyboard.press('ArrowUp')
  await page.keyboard.press('ArrowUp')
  await page.keyboard.press('ArrowUp')
  await expect(page.locator('[data-canvas="paywall"]')).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/\/app\/harness\/editor\/paywall$/)
  await expect(page.locator('iframe[title$="canvas"]')).toHaveAttribute('data-painted', 'paywall')
}

/** View as, from the keyboard: open its menu and step to `visitor`'s row. */
async function viewAs(page, visitor) {
  await page.locator('#editor-view-as').focus()
  await page.keyboard.press('Enter')
  const menu = page.locator('#editor-view-as-menu')
  await expect(menu).toBeVisible()
  // the menu takes focus ON ITS CHECKED ROW a frame after the key (R-171): step only once a row holds it
  await expect(menu.locator('[data-visitor]:focus')).toHaveCount(1)
  for (let n = 0; n < 4 && (await page.evaluate(() => document.activeElement?.getAttribute('data-visitor'))) !== visitor; n++) await page.keyboard.press('ArrowDown')
  await expect(menu.locator(`[data-visitor="${visitor}"]`)).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(menu).toBeHidden()
}

test('5.20 · Template ▾ → Paywall: the ink bar says so, Layers holds C3a\'s card alone, and a logged out user meets the cut and Ghost\'s own box', async ({ page }) => {
  await openPaywall(page)
  // the bar: ink, NOT A PAGE SECTION, Back to post — and no Remix and no Preview (FR-D17, the spec's bar)
  await expect(page.locator('header[data-surface]')).toHaveCount(1)
  await expect(page.locator('[data-surface-chip]')).toHaveText(P.chip)
  await expect(page.locator('#paywall-back')).toHaveText(P.back)
  await expect(page.locator('#editor-remix')).toHaveCount(0)
  await expect(page.locator('#editor-preview')).toHaveCount(0)
  // the switcher's row: R-130's "Empty" while the paywall is untouched, in the Template surfaces group
  // Story 7.13: the heading is shared by the two surfaces now (`SURFACES_HEADING`)
  await expect(page.locator('#editor-template-surfaces')).toHaveText(EDITOR_WORDS.SURFACES_HEADING)
  await expect(page.locator('[data-canvas="paywall"] [data-mark="empty"]')).toHaveCount(1)
  // Layers: no rows, no "+ Add section", and C3a's card with the sample's own tier line — and no admin link (no site)
  await expect(page.locator('[data-layer-row]')).toHaveCount(0)
  await expect(page.locator('#editor-add-section')).toHaveCount(0)
  await expect(page.locator('[data-paywall-how]')).toContainText(P.howHeading)
  await expect(page.locator('[data-tier-line]')).toHaveText(PAYWALL.tierLine(LIB.orbitWeekly.tiers()))
  await expect(page.locator('[data-tiers-link]')).toHaveCount(0)
  // the strip: the cut, and the article above it is context
  await expect(page.locator('[data-paywall-showing]')).toHaveText(`${P.showingLead} ${P.showing(false)}`)
  await expect(page.locator('[data-paywall-strip]')).toContainText(P.context(false))
  // the canvas: the cut marker's two labels, then Ghost's own box in Ghost's own words (MEASUREMENTS §54)
  await expect(canvasFrame(page).locator('[data-inflozo-cut-label]')).toHaveText(P.cut)
  await expect(canvasFrame(page).locator('[data-inflozo-cut-note]')).toHaveText(P.below)
  await expect(surfaceBox(page).locator('aside.gh-post-upgrade-cta h2')).toHaveText('This post is for paying subscribers only')
  await expect(surfaceBox(page).locator('a[data-portal="signup"]')).toHaveText('Subscribe now')
  await expect(surfaceBox(page).locator('a[data-portal="signin"]')).toHaveText('Sign in')
  // the article is context, at C3a's 55% — and the box wears the sample's own accent, Orbit Weekly's
  expect(await canvasFrame(page).locator('[data-inflozo-dim] > p').first().evaluate((el) => getComputedStyle(el).opacity)).toBe('0.55')
  expect((await surfaceBox(page).locator('.gh-post-upgrade-cta-content').getAttribute('style')).toLowerCase()).toContain(String(LIB.orbitWeekly.site().accent_color).toLowerCase())
  // the panel: "Paywall", and Ghost's own paywall said so
  await expect(page.locator('#editor-panel-name')).toHaveText(P.panel)
  await expect(page.locator('#paywall-untouched')).toHaveText(P.untouched)
})

test('5.20 · View as walks the three visitors: Ghost\'s own box for each who may not read, and S4d\'s gated label for the paid member (R-199)', async ({ page }) => {
  await openPaywall(page)
  await viewAs(page, 'free')
  await expect(surfaceBox(page).locator('a[data-portal="account/plans"]')).toHaveText('Upgrade your account')
  await expect(canvasFrame(page).locator('[data-inflozo-gated]')).toHaveCount(0)
  await viewAs(page, 'paid')
  // the whole post: no cut, no box, the label where the locked part begins — and the strip says so
  await expect(canvasFrame(page).locator('[data-inflozo-cut]')).toHaveCount(0)
  await expect(surfaceBox(page)).toHaveCount(0)
  await expect(canvasFrame(page).locator('[data-inflozo-gated]')).toHaveText(P.gated)
  await expect(page.locator('[data-paywall-showing]')).toHaveText(`${P.showingLead} ${P.showing(true)}`)
  await viewAs(page, 'anonymous')
  await expect(surfaceBox(page).locator('a[data-portal="signup"]')).toHaveText('Subscribe now')
})

test('5.20 · choosing a stand-in from untouched is ONE edit — the strip and the head count it, ▶ steps the ring, a setting changes it, and one ⌘Z per edit returns Ghost\'s own box', async ({ page }) => {
  await openPaywall(page)
  const tiles = page.locator('[data-design-tile]')
  const ring = await tiles.count()
  expect(ring, 'the harness hands in two stand-ins (R-158)').toBeGreaterThan(1)
  // Review 5.20 — ◀ from untouched chooses the LAST design, ▶ the first (`stepDesign`'s surface branch), one edit each
  await page.locator('[data-design-step="-1"]').focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('#editor-panel-position')).toHaveText(`${ring} / ${ring}`)
  await page.locator('section[aria-label="Canvas"]').focus()
  await page.keyboard.press('ControlOrMeta+z')
  await expect(page.locator('#paywall-untouched')).toHaveText(P.untouched)
  // the strip is one tab stop — its first tile where nothing is chosen yet — and Enter chooses
  await page.locator('[data-design-tile][tabindex="0"]').focus()
  await page.keyboard.press('Enter')
  const first = await tiles.first().getAttribute('aria-label')
  await expect(page.locator('#editor-said')).toHaveText(`Design 1 of ${ring} — ${first}`)
  await expect(page.locator('[data-paywall-design]')).toHaveText(P.design(1, ring, first))
  await expect(page.locator('#editor-panel-position')).toHaveText(`1 / ${ring}`)
  await expect(surfaceBox(page).locator('aside.gh-post-upgrade-cta')).toHaveCount(0)
  await expect(surfaceBox(page).locator(':scope > *')).toHaveCount(1)
  // Review 5.20 — ⌘D, Delete and P are refused on a surface: still one instance, no preview bar, the ink bar stays
  await page.locator('section[aria-label="Canvas"]').focus()
  await page.keyboard.press('ControlOrMeta+d')
  await page.keyboard.press('Delete')
  await page.keyboard.press('p')
  await expect(surfaceBox(page).locator(':scope > *')).toHaveCount(1)
  await expect(page.locator('#paywall-untouched')).toHaveCount(0)
  await expect(page.locator('#editor-preview-bar')).toHaveCount(0)
  await expect(page.locator('header[data-surface]')).toHaveCount(1)
  // ▶ steps the ring, one edit
  await page.locator('[data-design-step="1"]').focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('#editor-panel-position')).toHaveText(`2 / ${ring}`)
  // a setting: the layout group's segmented control, one step along
  await openEveryGroup(page)
  const radio = page.locator('#editor-controls [role="radiogroup"] [role="radio"][tabindex="0"]').first()
  const was = await radio.getAttribute('aria-label')
  await radio.focus()
  await page.keyboard.press('ArrowRight')
  await expect(page.locator('#editor-controls [role="radiogroup"] [role="radio"][aria-checked="true"]').first()).not.toHaveAttribute('aria-label', was ?? '')
  // three edits, three ⌘Z — and the last one is Ghost's own box again, untouched
  await page.locator('section[aria-label="Canvas"]').focus()
  for (let n = 0; n < 3; n++) await page.keyboard.press('ControlOrMeta+z')
  await expect(surfaceBox(page).locator('aside.gh-post-upgrade-cta')).toHaveCount(1)
  await expect(page.locator('#paywall-untouched')).toHaveText(P.untouched)
  await expect(page.locator('#editor-panel-position')).toHaveCount(0)
})

test('5.20 · members off: C3b\'s card in R-198\'s words; Re-check says "Re-checking…" with aria-busy and never disabled, and its refusal is said', async ({ page }) => {
  // the harness's members-off site, asked for by header; its Re-check is refused (no database, 5.14's precedent), and
  // held for a moment on the wire so the busy state is really on screen to be read
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-site': 'members-off' })
  await page.route('**/app/harness/editor/paywall', async (route) => {
    if (route.request().method() === 'POST' && route.request().headers()['next-action']) await new Promise((r) => setTimeout(r, 700))
    await route.continue()
  })
  await page.goto(`${HARNESS}/paywall`)
  const card = page.locator('[data-paywall-off]')
  await expect(card).toBeVisible()
  await expect(card).toContainText(P.offTitle)
  await expect(card).toContainText(P.offBody('Harness site'))
  await expect(card).toContainText(P.offStep1)
  await expect(card).toContainText(P.offStep2)
  await expect(page.locator('[data-members-off-chip]')).toHaveText(P.offChip)
  // the page card is hidden under it, and the strip is not drawn
  await expect(page.locator('[data-paywall-strip]')).toHaveCount(0)
  const recheck = page.locator('#paywall-recheck')
  // the canvas re-checks on open by itself ("we re-check whenever you open this screen"): the press waits for that one
  await expect(recheck).toHaveText(P.recheck)
  await expect(card.locator('[role="status"]'), 'the re-check on open was refused too, and said so').toHaveText(P.refused('Harness site'))
  await recheck.focus()
  await page.keyboard.press('Enter')
  await expect(recheck).toHaveText(P.rechecking)
  await expect(recheck).toHaveAttribute('aria-busy', 'true')
  await expect(recheck).not.toHaveAttribute('disabled', /.*/)
  await expect(card.locator('[role="status"]')).toHaveText(P.refused('Harness site'))
  await expect(recheck).toHaveText(P.recheck)
  await expect(page.locator('#editor-said')).toHaveText(P.refused('Harness site'))
})

test('5.20 · Back to post leaves the surface: the bar is paper again, the stylesheet is off, and Home carries no paywall chrome at rest', async ({ page }) => {
  await openPaywall(page)
  await page.locator('#paywall-back').focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('iframe[title$="canvas"]')).toHaveAttribute('data-painted', 'post')
  await expect(page.locator('header[data-surface]')).toHaveCount(0)
  // DW-275 (Story 5.24e): the sheet is the `<link>` the first Paywall paint put in, switched off again here
  expect(await canvasFrame(page).locator('[data-order="2b-surface"]').evaluate((s) => s.media)).toBe('not all')
  await expect(canvasFrame(page).locator('[data-inflozo-cut], [data-inflozo-dim], [data-inflozo-box], [data-inflozo-gated]')).toHaveCount(0)
  // and Home, from the switcher's first row
  await page.locator('#editor-template').focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('[data-canvas="post"]')).toBeFocused()
  await page.keyboard.press('Home')
  await page.keyboard.press('Enter')
  await expect(page.locator('iframe[title$="canvas"]')).toHaveAttribute('data-painted', 'home')
  await expect(canvasFrame(page).locator('[data-inflozo-cut], [data-inflozo-dim], [data-inflozo-box], [data-inflozo-gated]')).toHaveCount(0)
  expect(await marked(page), 'at rest the page is the site').toBe(0)
})


test('5.20 · members off, on Sample content: the sample paywall and no card; and a placed sign-up section says members are off (FR-H6)', async ({ page }) => {
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-site': 'members-off' })
  await page.goto(`${HARNESS}/paywall`)
  await expect(page.locator('[data-paywall-off]')).toBeVisible()
  // B9's pill → Sample content: a view, never an edit — and the card is about the site's content, so it goes
  await page.locator('#editor-source').focus()
  await page.keyboard.press('Enter')
  await page.locator('#editor-source-menu:popover-open').waitFor()
  for (let n = 0; n < 8 && (await page.evaluate(() => document.activeElement?.getAttribute('data-source-row'))) !== 'sample'; n++) await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Enter')
  await expect(page.locator('[data-paywall-off]')).toHaveCount(0)
  await expect(surfaceBox(page).locator('aside.gh-post-upgrade-cta')).toHaveCount(1)
  await expect(page.locator('[data-tier-line]')).toHaveText(PAYWALL.tierLine(LIB.orbitWeekly.tiers()))
  // Home: the Newsletter band asks a visitor to join, so its panel carries the line — in 5.18's note shape
  await page.locator('#editor-template').focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('[data-canvas="paywall"]')).toBeFocused()
  await page.keyboard.press('Home')
  await page.keyboard.press('Enter')
  await expect(page.locator('iframe[title$="canvas"]')).toHaveAttribute('data-painted', 'home')
  const band = await page.locator('[data-layer-row]', { hasText: 'Inline Row' }).first().getAttribute('data-layer-row')
  await select(page, band)
  await expect(page.locator('[data-member-ask]')).toHaveText(P.ask('Harness site'))
  // a section that asks nothing carries no line
  const quiet = await page.locator('[data-layer-row]', { hasText: 'Three Up' }).first().getAttribute('data-layer-row')
  await select(page, quiet)
  await expect(page.locator('[data-member-ask]')).toHaveCount(0)
})

test('5.20 · reading along (R-192): the design choice is greyed and unclickable, while View as, Re-check and Back to post still work', async ({ page }) => {
  // another tab holds the lock (the harness's reader header), and the site's record says members are off
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-lock': 'reader' })
  await page.goto(`${HARNESS}/paywall`)
  await expect(page.locator('iframe[title$="canvas"]')).toHaveAttribute('data-painted', 'paywall')
  const tile = page.locator('[data-design-tile]').first()
  await expect(tile).toBeDisabled()
  await expect(page.locator('[data-design-step="1"]')).toBeDisabled()
  // a look is not an edit: View as still previews the paid member's whole post
  await viewAs(page, 'paid')
  await expect(canvasFrame(page).locator('[data-inflozo-gated]')).toHaveText(P.gated)
  // and the way back is a navigation
  await page.locator('#paywall-back').focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('iframe[title$="canvas"]')).toHaveAttribute('data-painted', 'post')
  // Re-check is a look too: pressable reading along, and refused here with its sentence (no database)
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-lock': 'reader', 'x-inflozo-harness-site': 'members-off' })
  await page.goto(`${HARNESS}/paywall`)
  const recheck = page.locator('#paywall-recheck')
  await expect(recheck).toHaveText(P.recheck)
  await expect(recheck).toBeEnabled()
  await recheck.focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('[data-paywall-off] [role="status"]')).toHaveText(P.refused('Harness site'))
})

// ── Story 5.21 — GHOST'S TWO SURFACES ON THE CANVAS (R-146's walk of the wiring; the stack and a real Ghost are the
//    deployed walks'). The harness's `surfaces` site carries Ghost's announcement bar — to logged-out visitors and free
//    members — and Portal's button on; its address answers nothing, so the canvas paints the sample while both shims draw
//    from the CONNECTION's snapshot. The editor's re-read on open is refused here (no database), leaving the snapshot drawn.

const GS = await import(new URL('../../apps/web/lib/ghost-surfaces.ts', import.meta.url).href)
/** the harness site's announcement, as its words print (`harness/editor/layout.tsx`'s `SURFACES_SITE`) */
const SHIM_WORDS = 'Fixture announcement — seeded for VERIFY 21.'
/** its accent — the sample's own, as the harness hands it — as the browser computes a background */
const SHIM_ACCENT = ((hex) => `rgb(${[1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16)).join(', ')})`)(LIB.orbitWeekly.site().accent_color)

async function openSurfaces(page, path = '') {
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-site': 'surfaces' })
  await page.goto(`${HARNESS}${path}`)
  await expect(canvasFrame(page).locator('#canvas > *').first()).toBeVisible()
  await expect(page.locator('[data-layer-row]').first()).toBeVisible()
  await page.locator('body').focus()
}

/** Both shims as the canvas document holds them — read in the page; the button lives in a shadow root. */
const shims = (page) =>
  canvasFrame(page).locator('body').evaluate((body) => {
    const doc = body.ownerDocument
    const strip = doc.querySelector('[data-ghost-surface="announcement-bar"]')
    const host = doc.querySelector('[data-ghost-surface="portal-button"]')
    const frame = host?.shadowRoot?.querySelector('.gh-portal-triggerbtn-iframe') ?? null
    const bar = strip?.querySelector('.gh-announcement-bar') ?? null
    return {
      surfaces: doc.querySelectorAll('[data-ghost-surface]').length,
      stripFirst: strip !== null && doc.body.firstElementChild === strip,
      stripHeight: strip ? strip.getBoundingClientRect().height : null,
      canvasTop: doc.getElementById('canvas').getBoundingClientRect().top + doc.defaultView.scrollY,
      words: bar?.querySelector('.gh-announcement-bar-content')?.textContent ?? null,
      background: bar ? getComputedStyle(bar).backgroundColor : null,
      close: bar?.querySelector('button')?.getAttribute('aria-label') ?? null,
      buttonAtEnd: host !== null && doc.body.lastElementChild === host,
      buttonShown: frame !== null && getComputedStyle(frame).display !== 'none',
      container: host?.shadowRoot?.querySelector('.gh-portal-triggerbtn-container')?.className ?? null,
      label: host?.shadowRoot?.querySelector('.gh-portal-triggerbtn-label')?.textContent ?? null,
      inert: [strip, host].filter(Boolean).every((el) => el.inert && getComputedStyle(el).pointerEvents === 'none'),
    }
  })

test('5.21 · Ghost\'s strip is the canvas body\'s first child and #canvas starts at its bottom; Portal\'s button is fixed at the end — both inert, zero data-inflozo-* at rest', async ({ page }) => {
  await openSurfaces(page)
  const s = await shims(page)
  expect(s.surfaces, 'NFR-6(c3): [data-ghost-surface] finds the two shims and nothing else').toBe(2)
  expect(s.stripFirst, 'the strip is the body\'s FIRST child, before #canvas — where Ghost prepends its root').toBe(true)
  expect(s.canvasTop, '#canvas begins at the strip\'s bottom edge: the design is pushed down, not changed').toBeCloseTo(s.stripHeight, 1)
  expect(s.stripHeight, 'a one-line bar is Ghost\'s 48px').toBeCloseTo(48, 0)
  expect(s.words).toBe(SHIM_WORDS)
  expect(s.background, 'the words on the site\'s accent').toBe(SHIM_ACCENT)
  expect(s.close, 'Ghost\'s ✕, drawn and doing nothing').toBe('close')
  expect(s.buttonAtEnd, 'Portal\'s host is appended at the end of the body, outside #canvas').toBe(true)
  expect(s.buttonShown).toBe(true)
  expect(s.container).toBe('gh-portal-triggerbtn-container with-label')
  expect(s.label).toBe(' Subscribe ')
  expect(s.inert, 'both roots are inert and let every press through').toBe(true)
  // the strip's sheet is Ghost's own, once, in <head> — and it is not a surface
  expect(await canvasFrame(page).locator(`style[${GS.SHEET}]`).count()).toBe(1)
  expect(await canvasFrame(page).locator(`style[${GS.SHEET}]`).evaluate((s) => s.textContent)).toBe(GS.ANNOUNCEMENT_CSS)
  expect(await marked(page), 'at rest the page is the site: the shims carry no data-inflozo-*').toBe(0)
})

test('5.21 · a press passes through both shims: the point on the strip is the ground (R-123), the point on the button is the section beneath', async ({ page }) => {
  await openSurfaces(page)
  const hits = await canvasFrame(page).locator('body').evaluate((body) => {
    const doc = body.ownerDocument
    const strip = doc.querySelector('[data-ghost-surface="announcement-bar"]').getBoundingClientRect()
    const button = doc.querySelector('[data-ghost-surface="portal-button"]').shadowRoot.querySelector('.gh-portal-triggerbtn-container').getBoundingClientRect()
    const at = (x, y) => doc.elementFromPoint(x, y)
    const onStrip = at(strip.x + 200, strip.y + strip.height / 2)
    const onButton = at(button.x + button.width / 2, button.y + button.height / 2)
    return {
      strip: onStrip?.tagName ?? null,
      stripSurface: !!onStrip?.closest('[data-ghost-surface]'),
      button: onButton?.closest('#canvas > *')?.tagName ?? null,
      buttonSurface: !!onButton?.closest('[data-ghost-surface]') || onButton === doc.querySelector('[data-ghost-surface="portal-button"]'),
    }
  })
  expect(hits.stripSurface, 'nothing on the strip can be hit').toBe(false)
  expect(['BODY', 'HTML']).toContain(hits.strip)
  expect(hits.buttonSurface, 'nothing on the button can be hit').toBe(false)
  expect(hits.button, 'the section under the button takes the point').not.toBeNull()
})

test('5.21 · View as: the strip follows the audience (logged out and free, not paid) and the button takes Portal\'s member look for a member', async ({ page }) => {
  await openSurfaces(page)
  const want = { anonymous: [true, 'gh-portal-triggerbtn-container with-label', ' Subscribe '], free: [true, 'gh-portal-triggerbtn-container halo', null], paid: [false, 'gh-portal-triggerbtn-container halo', null] }
  for (const visitor of ['free', 'paid', 'anonymous']) {
    await viewAs(page, visitor)
    await expect.poll(async () => (await shims(page)).stripFirst, visitor).toBe(want[visitor][0])
    const s = await shims(page)
    expect(s.container, visitor).toBe(want[visitor][1])
    expect(s.label, visitor).toBe(want[visitor][2])
    // no strip, no push: #canvas starts at the very top
    if (!want[visitor][0]) expect(s.canvasTop, `${visitor}: no strip, and the header at the very top`).toBe(0)
  }
})

test('5.21 · devices: no button at 390 and the strip wraps; the button at 834 — a media query, so no repaint', async ({ page }) => {
  await openSurfaces(page)
  await canvasFrame(page).locator('body').evaluate((b) => { b.ownerDocument.defaultView.__before = b.ownerDocument.querySelector('[data-ghost-surface]') })
  await page.locator('section[aria-label="Canvas"]').focus()
  await page.keyboard.press('3')
  await expect.poll(async () => (await shims(page)).buttonShown, 'Portal draws no button below 640px').toBe(false)
  const phone = await shims(page)
  expect(phone.stripFirst).toBe(true)
  expect(phone.stripHeight, 'the words wrap, as Ghost\'s do').toBeGreaterThan(48)
  expect(phone.canvasTop).toBeCloseTo(phone.stripHeight, 1)
  await page.keyboard.press('2')
  await expect.poll(async () => (await shims(page)).buttonShown, 'at 834 the button is back').toBe(true)
  expect((await shims(page)).stripHeight).toBeCloseTo(48, 0)
  await page.keyboard.press('1')
  expect(await canvasFrame(page).locator('body').evaluate((b) => b.ownerDocument.defaultView.__before === b.ownerDocument.querySelector('[data-ghost-surface]')), 'the same strip node: a device change repaints nothing').toBe(true)
})

test('5.21 · dark mode, Preview and page 2 leave both as they were; Layers, Undo and the device\'s record are untouched', async ({ page }) => {
  await openSurfaces(page)
  const layers = (await rows(page)).all
  const kept = await storedKeys(page)
  const before = await shims(page)
  await page.locator('section[aria-label="Canvas"]').focus()
  // dark: one attribute and a re-stamp, never a repaint — the same strip node, the same look (it is Ghost's, not the pack's)
  await canvasFrame(page).locator('body').evaluate((b) => { b.ownerDocument.defaultView.__strip = b.ownerDocument.querySelector('[data-ghost-surface]') })
  await page.keyboard.press('.')
  await expect.poll(() => modeOf(page)).toBe('dark')
  expect(await shims(page)).toEqual(before)
  expect(await canvasFrame(page).locator('body').evaluate((b) => b.ownerDocument.defaultView.__strip === b.ownerDocument.querySelector('[data-ghost-surface]'))).toBe(true)
  await page.keyboard.press('.')
  await expect.poll(() => modeOf(page)).toBe('light')
  // Preview: the site, as a visitor meets it — both drawn, and still inert
  await page.keyboard.press('p')
  await expect(page.locator('#editor-preview-bar')).toBeVisible()
  expect(await shims(page)).toEqual(before)
  await page.keyboard.press('Escape')
  await expect(page.locator('#editor-preview-bar')).toHaveCount(0)
  // page 2: a repaint, and both drawn again exactly as on page 1
  await toPageTwo(page)
  expect(await shims(page)).toEqual(before)
  await pagePill(page).getByRole('button', { name: TWO.BACK_TO_PAGE_ONE }).focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('iframe[title$="canvas"]')).toHaveAttribute('data-page', '1')
  // a look is never an edit: no Layers row for either shim, nothing to undo, nothing stored
  expect((await rows(page)).all).toEqual(layers)
  await expect(page.locator('#editor-undo')).toHaveAttribute('aria-disabled', 'true')
  expect(await storedKeys(page)).toEqual(kept)
})

test('5.21 · Sample content keeps both (the connection\'s, not the content\'s); the Paywall shows neither, and Home draws them again', async ({ page }) => {
  await openSurfaces(page)
  await page.locator('#editor-source').focus()
  await page.keyboard.press('Enter')
  await page.locator('#editor-source-menu:popover-open').waitFor()
  for (let n = 0; n < 8 && (await page.evaluate(() => document.activeElement?.getAttribute('data-source-row'))) !== 'sample'; n++) await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Enter')
  await expect(page.locator('iframe[title$="canvas"]')).toHaveAttribute('data-source', 'sample')
  expect((await shims(page)).surfaces).toBe(2)
  // Template ▾ → Paywall: a template surface, never a page Ghost prepends a bar to
  await page.locator('#editor-template').focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('[data-canvas="home"]')).toBeFocused()
  await page.keyboard.press('End')
  // Story 7.13: Editor cards is the last canvas row, Paywall the one above it — and since Story 7.16b "New template" and
  // Story 7.16a's "Manage routes" close the menu under its rule, so Paywall is three above the end
  await page.keyboard.press('ArrowUp')
  await page.keyboard.press('ArrowUp')
  await page.keyboard.press('ArrowUp')
  await page.keyboard.press('Enter')
  await expect(page.locator('iframe[title$="canvas"]')).toHaveAttribute('data-painted', 'paywall')
  await expect.poll(async () => (await shims(page)).surfaces).toBe(0)
  await page.locator('#paywall-back').focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('iframe[title$="canvas"]')).toHaveAttribute('data-painted', 'post')
  expect((await shims(page)).surfaces, 'a page canvas draws them again').toBe(2)
})

test('5.21 · #canvas is byte-identical with and without a connected site — the shims sit outside it', async ({ page }) => {
  const canvasHtml = () => canvasFrame(page).locator('#canvas').evaluate((c) => c.innerHTML)
  await open(page)
  const bare = await canvasHtml()
  expect((await shims(page)).surfaces, 'the control: an unlinked project draws no shim').toBe(0)
  await openSurfaces(page)
  expect((await shims(page)).surfaces).toBe(2)
  expect(await canvasHtml()).toBe(bare)
})

test('5.21 · a selected sticky header keeps its outline on its own box while the strip scrolls away and the header sticks (pinned only while stuck)', async ({ page }) => {
  await openSurfaces(page)
  await select(page, (await rows(page)).site[0])
  const outlineOnHeader = () =>
    canvasFrame(page).locator('body').evaluate((body) => {
      const doc = body.ownerDocument
      const header = doc.querySelector('#canvas > [data-inflozo-selected]')
      const box = [...doc.querySelectorAll('[data-inflozo-chrome]')].map((h) => h.shadowRoot?.querySelector('[data-chrome="selected"]')).find(Boolean)
      if (!header || !box) return null
      const h = header.getBoundingClientRect()
      const o = box.getBoundingClientRect()
      return { sticky: getComputedStyle(header).position, headerTop: h.top, dx: Math.abs(o.left - h.left), dy: Math.abs(o.top - h.top), dw: Math.abs(o.width - h.width), dh: Math.abs(o.height - h.height), layer: box.getRootNode().host.getAttribute('data-inflozo-chrome') }
    })
  const scrollTo = (y) => canvasFrame(page).locator('body').evaluate((b, top) => b.ownerDocument.defaultView.scrollTo(0, top), y)
  // at rest the header sits under the strip, not yet stuck: its chrome scrolls with the page
  await expect.poll(async () => (await outlineOnHeader())?.layer).toBe('page')
  const rest = await outlineOnHeader()
  expect(rest.sticky, 'the harness header is sticky — the case this rule is for').toBe('sticky')
  expect(rest.headerTop).toBeCloseTo((await shims(page)).stripHeight, 0)
  for (const [y, layer] of [[20, 'page'], [300, 'view'], [0, 'page']]) {
    await scrollTo(y)
    await expect.poll(async () => (await outlineOnHeader())?.layer, `scrolled to ${y}`).toBe(layer)
    await page.waitForTimeout(100)
    const at = await outlineOnHeader()
    for (const d of ['dx', 'dy', 'dw', 'dh']) expect(at[d], `scrolled to ${y}: the outline is on the header (${d})`).toBeLessThanOrEqual(1)
  }
})

test('5.21 · the editor re-reads the site ONCE per opening — reading along too (R-192) — and the Paywall\'s re-check on entry stays; no site, no read', async ({ page }) => {
  // a server action's POST body is its arguments, so the re-read (`recheckSite(projectId)`) is the one whose body is the
  // project id alone — `setViewedStates` sends its rows beside it. The harness has no database, so each is refused.
  const PROJECT = '00000000-0000-4000-8000-000000000009'
  let rereads = 0
  page.on('request', (r) => {
    if (r.method() === 'POST' && r.headers()['next-action'] && r.postData() === JSON.stringify([PROJECT])) rereads++
  })
  // the control: an unlinked project reads nothing
  await open(page)
  await page.waitForTimeout(1500)
  expect(rereads, 'no site, no re-read').toBe(0)
  // reading along, on a connected site: the one re-read as it opens, and the snapshot stays drawn when it is refused
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-site': 'surfaces', 'x-inflozo-harness-lock': 'reader' })
  await page.goto(HARNESS)
  await expect(canvasFrame(page).locator('#canvas > *').first()).toBeVisible()
  await expect.poll(() => rereads, 'one re-read as the editor opens, reading along').toBe(1)
  expect((await shims(page)).surfaces, 'the refusal leaves the stored snapshot drawn').toBe(2)
  // soft navigations are not openings: Post and back to Home read nothing more
  await page.locator('#editor-template').focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('[data-canvas="home"]')).toBeFocused()
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Enter')
  await expect(page.locator('iframe[title$="canvas"]')).toHaveAttribute('data-painted', 'post')
  await page.waitForTimeout(1000)
  expect(rereads, 'a change of canvas is not an opening').toBe(1)
  // the Paywall's own re-check on entry stays — one more
  await page.locator('#editor-template').focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('[data-canvas="post"]')).toBeFocused()
  await page.keyboard.press('End')
  // Story 7.13: Editor cards is the last canvas row, Paywall the one above it — and since Story 7.16b "New template" and
  // Story 7.16a's "Manage routes" close the menu under its rule, so Paywall is three above the end
  await page.keyboard.press('ArrowUp')
  await page.keyboard.press('ArrowUp')
  await page.keyboard.press('ArrowUp')
  await page.keyboard.press('Enter')
  await expect(page.locator('iframe[title$="canvas"]')).toHaveAttribute('data-painted', 'paywall')
  await expect.poll(() => rereads, 'entering the Paywall re-checks').toBe(2)
  // an editor opened ON the Paywall makes the one read that serves both
  rereads = 0
  await page.goto(`${HARNESS}/paywall`)
  await expect(page.locator('iframe[title$="canvas"]')).toHaveAttribute('data-painted', 'paywall')
  await expect.poll(() => rereads, 'opened on the Paywall: the one read').toBe(1)
  await page.waitForTimeout(1500)
  expect(rereads, 'opened on the Paywall: one read, never two').toBe(1)
})

// DW-279 (Story 5.24d) — A RE-READ THAT LANDS, seen by the harness at last. `surfaces-later` is the linked site with an EMPTY
// stored snapshot, and the harness's own re-read (`harness/editor/actions.ts`, the editor's `reread` seam) answers it
// with both surfaces. The answer is HELD until the empty snapshot has painted, so it can only reach the canvas through
// the re-read's own redraw: unheld, it lands before the first paint, `paint()` draws it, and cutting the redraw stays
// green (executed at Story 5.24d's Create).
test('DW-279: a re-read that lands redraws Ghost\'s strip and button over a canvas painted without them', async ({ page }) => {
  const PROJECT = '00000000-0000-4000-8000-000000000009'
  let release
  const answer = new Promise((go) => { release = go })
  let rereads = 0
  await page.route('**/app/harness/editor**', async (route) => {
    const r = route.request()
    // the re-read is the action whose body is the project id alone (5.21's stop above)
    if (r.method() === 'POST' && r.headers()['next-action'] && r.postData() === JSON.stringify([PROJECT])) {
      rereads++
      await answer
    }
    await route.continue()
  })
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-site': 'surfaces-later' })
  await page.goto(HARNESS)
  await expect(canvasFrame(page).locator('#canvas > *').first()).toBeVisible()
  await expect.poll(() => rereads, 'the one re-read as the editor opens, held').toBe(1)
  expect((await shims(page)).surfaces, 'the control: the stored snapshot is empty, so the canvas painted no surface').toBe(0)
  // R-215 (DW-277, Story 5.24e): and Layers lists no Ghost surface the site does not show — no group at all yet
  await expect(page.locator('[data-ghost-rows]'), 'no From your Ghost site group while the snapshot shows nothing').toHaveCount(0)
  release()
  await expect.poll(async () => (await shims(page)).surfaces, 'the answer landed and the re-read drew both surfaces').toBe(2)
  // …and once the answer shows both, both rows are listed
  await expect.poll(async () => (await rows(page)).all.filter((k) => k.startsWith('ghost:')), 'both rows, once the site shows both').toEqual(GS.GHOST_ROWS.map((r) => `ghost:${r.id}`))
  const drawn = await shims(page)
  expect(drawn.words, 'the strip carries the answer\'s words').toBe(SHIM_WORDS)
  expect(drawn.stripFirst && drawn.buttonAtEnd && drawn.buttonShown, 'each where Ghost puts it').toBe(true)
})

test('5.21 · From your Ghost site (the owner\'s finding): two Layers rows name the shims; Enter chooses one and lets the section go; Space hides it in this browser, Preview shows it anyway; a synthesized pointer over the strip draws the tag', async ({ page }) => {
  await openSurfaces(page)
  const ghostRows = (await rows(page)).all.filter((k) => k.startsWith('ghost:'))
  expect(ghostRows, 'one row per surface, under the group').toEqual(GS.GHOST_ROWS.map((r) => `ghost:${r.id}`))
  await expect(page.locator('[data-ghost-rows]')).toContainText(GS.GHOST_WORDS.group)
  await expect(page.locator('[data-ghost-rows]')).toContainText(GS.GHOST_WORDS.line)
  const stripRow = page.locator('[data-layer-row="ghost:announcement-bar"]')
  // a section chosen first, then the strip's row: ONE selection — the section is let go, the row takes the tint
  const header = (await rows(page)).site[0]
  await select(page, header)
  await stripRow.focus()
  await page.keyboard.press('Enter')
  await expect(stripRow).toHaveClass(/bg-coral-tint/)
  await expect(page.locator(`[data-layer-row="${header}"]`)).not.toHaveClass(/bg-coral-tint/)
  // …and the selected outline is on the strip's own box
  const outlineOffStrip = () =>
    canvasFrame(page).locator('body').evaluate((body) => {
      const doc = body.ownerDocument
      const s = doc.querySelector('[data-ghost-surface="announcement-bar"]')?.getBoundingClientRect()
      const b = [...doc.querySelectorAll('[data-inflozo-chrome]')].map((h) => h.shadowRoot?.querySelector('[data-chrome="selected"]')).find(Boolean)?.getBoundingClientRect()
      return s && b ? Math.abs(b.top - s.top) + Math.abs(b.left - s.left) + Math.abs(b.width - s.width) + Math.abs(b.height - s.height) : null
    })
  await expect.poll(outlineOffStrip, 'the selected outline sits on the strip').toBeLessThanOrEqual(3)
  // Space hides it: the strip gone, #canvas at the very top, the button kept, said — and nothing edited
  const kept = await storedKeys(page)
  await page.keyboard.press(' ')
  await expect.poll(async () => (await shims(page)).stripFirst).toBe(false)
  const hidden = await shims(page)
  expect(hidden.canvasTop, 'no strip, the header at the very top').toBe(0)
  expect(hidden.buttonShown, 'the button is its own row').toBe(true)
  await expect(page.locator('#editor-said')).toHaveText(GS.GHOST_WORDS.hidden('Announcement bar'))
  await expect(stripRow.locator('button').first(), 'a hidden row reads as hidden').toHaveClass(/text-ink-soft/)
  await expect(page.locator('#editor-undo')).toHaveAttribute('aria-disabled', 'true')
  expect(await storedKeys(page), 'hidden is this browser\'s, never the doc\'s').toEqual(kept)
  // a reload keeps it hidden — this browser's list
  await page.reload()
  await expect(canvasFrame(page).locator('#canvas > *').first()).toBeVisible()
  await expect.poll(async () => (await shims(page)).surfaces, 'kept across a reload').toBe(1)
  expect((await shims(page)).stripFirst).toBe(false)
  // Preview is the site as a visitor meets it: the strip is back; leaving Preview hides it again
  await page.locator('section[aria-label="Canvas"]').focus()
  await page.keyboard.press('p')
  await expect(page.locator('#editor-preview-bar')).toBeVisible()
  await expect.poll(async () => (await shims(page)).stripFirst, 'Preview shows a hidden shim').toBe(true)
  await page.keyboard.press('Escape')
  await expect(page.locator('#editor-preview-bar')).toHaveCount(0)
  await expect.poll(async () => (await shims(page)).stripFirst).toBe(false)
  // Space shows it again
  await stripRow.focus()
  await page.keyboard.press(' ')
  await expect.poll(async () => (await shims(page)).stripFirst).toBe(true)
  await expect(page.locator('#editor-said')).toHaveText(GS.GHOST_WORDS.shown('Announcement bar'))
  // the pointer over the strip — synthesized as the canvas document's own `pointermove`, as `pointAt` synthesizes a
  // `pointerover` — draws the tag sections get, with the group's words; the row takes the wash
  await canvasFrame(page).locator('body').evaluate((body) => {
    const doc = body.ownerDocument
    const r = doc.querySelector('[data-ghost-surface="announcement-bar"]').getBoundingClientRect()
    doc.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerType: 'mouse', clientX: r.left + 200, clientY: r.top + r.height / 2 }))
  })
  const tagWords = () =>
    canvasFrame(page).locator('body').evaluate((body) => [...body.ownerDocument.querySelectorAll('[data-inflozo-chrome]')].map((h) => h.shadowRoot?.querySelector('[data-chrome="tag"]')?.textContent).find(Boolean) ?? null)
  await expect.poll(tagWords).toBe(GS.GHOST_WORDS.tag('Announcement bar'))
  // the class itself, never its `hover:` twin every row carries (the review of 5.24e: the bare pattern always passed)
  await expect(stripRow).toHaveClass(/(^|\s)bg-coral-wash(\s|$)/)
  // the Paywall has no rows — no shim draws there
  await page.locator('#editor-template').focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('[data-canvas="home"]')).toBeFocused()
  await page.keyboard.press('End')
  // Story 7.13: Editor cards is the last canvas row, Paywall the one above it — and since Story 7.16b "New template" and
  // Story 7.16a's "Manage routes" close the menu under its rule, so Paywall is three above the end
  await page.keyboard.press('ArrowUp')
  await page.keyboard.press('ArrowUp')
  await page.keyboard.press('ArrowUp')
  await page.keyboard.press('Enter')
  await expect(page.locator('iframe[title$="canvas"]')).toHaveAttribute('data-painted', 'paywall')
  await expect(page.locator('[data-ghost-rows]')).toHaveCount(0)
})


// ── Story 5.22 — THE COMPACT EDITOR (R-202, D8b), FROM THE KEYBOARD. A 1440 display at 200% zoom is a 720 CSS px window
//    with a fine pointer, and it keeps the editor, rearranged: the icon rail, Controls and Layers as overlays, the bar's
//    right-hand cluster collapsed into one ⋯ — mounted and hidden, so every ⋯ row presses the control's own handler
//    (R-141), in the control's own words (R-170). The touch half, and the phone's notice, are `floor.spec.mjs`'s.

const KEYS = await import(new URL('../../apps/web/lib/keymap.ts', import.meta.url).href)
const FLOOR = await import(new URL('../../apps/web/lib/floor.ts', import.meta.url).href)

/** The compact editor, painted: the canvas has drawn its sections and the rail has its items (Layers is not drawn) */
async function openCompact(page) {
  await page.goto(HARNESS)
  await expect(canvasFrame(page).locator('#canvas > *').first()).toBeVisible()
  await expect(page.locator('[data-rail-row]').first()).toBeVisible()
  await page.locator('body').focus()
}

/** the ringed section, chosen from the RAIL — the last page section, as `selectRinged` finds it in Layers */
async function railRinged(page) {
  const item = page.locator('[data-rail-row]').last()
  await item.focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('#editor-controls')).toBeVisible()
  await expect(counter(page), 'the harness must carry a section whose category holds a ring').not.toHaveText('1 of 1')
  return item
}

/** the ⋯ menu's rows, as its buttons and links print them — a greyed row (R-192) inside its fieldset included */
const moreRows = (page) => page.locator('#editor-more-menu li :is(button, a)')
/** a keyboard walk to `target`, one Tab at a time, within as many stops as the page has (counted off it) */
async function tabTo(page, target) {
  const budget = (await stopsIn(page, 'body')) + 2
  for (let n = 0; n < budget; n++) {
    if ((await focused(page)) === target) return
    await page.keyboard.press('Tab')
  }
  expect(await focused(page), `Tab never reached ${target}`).toBe(target)
}

test.describe('Story 5.22 — D8b: the compact editor at 720 × 900, a fine pointer', () => {
  test.use({ viewport: { width: 720, height: 900 } })

  test('the width is R-202\'s: the window is compact, the rail stands where Layers did, the cluster is mounted and hidden', async ({ page }) => {
    await openCompact(page)
    expect(await page.evaluate((q) => matchMedia(q).matches, FLOOR.COMPACT), 'a 720 window is below the line').toBe(true)
    expect(await page.evaluate((q) => matchMedia(q).matches, FLOOR.PHONE), 'and a fine pointer is never a phone (R-76)').toBe(false)
    await expect(page.locator('[data-icon-rail]')).toBeVisible()
    await expect(page.locator('#editor-layers')).toBeHidden()
    await expect(page.locator('#editor-controls')).toBeHidden()
    await expect(page.locator('#editor-more')).toBeVisible()
    for (const id of ['#editor-remix', '#editor-mode', '#editor-device', '#editor-theme-settings', '#editor-preview']) {
      await expect(page.locator(id), `${id} is collapsed into ⋯`).toBeHidden()
      await expect(page.locator(id), `${id} stays MOUNTED, so its row presses it`).toHaveCount(1)
    }
    // the rail: Show layers, then one button per section the page paints — each named by its layer name
    const rail = await page.locator('[data-rail-row]').evaluateAll((els) => els.map((e) => e.getAttribute('aria-label')))
    const layerNames = await page.locator('[data-layer-row] > button:not([aria-label])').evaluateAll((els) => els.map((e) => e.textContent.trim()))
    expect(rail.length, 'a rail item per section').toBeGreaterThan(0)
    for (const name of rail) expect(layerNames, `${name} is a layer's own name`).toContain(name)
  })

  test('Tab reaches ⋯, and its rows arrow and act — each in its control\'s own words, pressing its control\'s handler', async ({ page }) => {
    await openCompact(page)
    await tabTo(page, 'BUTTON#editor-more[More editor actions]')
    await page.keyboard.press('Enter')
    await expect(page.locator('#editor-more-menu')).toBeVisible()
    // R-170: the rows' words ARE the controls' — read off the controls themselves, never written here
    const words = await page.evaluate(() => ({
      remix: document.getElementById('editor-remix').getAttribute('aria-label').replace(' — ', ''),
      mode: document.getElementById('editor-mode').getAttribute('aria-label'),
      device: document.querySelector('#editor-device [aria-checked="true"]').getAttribute('aria-label'),
      theme: document.getElementById('editor-theme-settings').textContent.trim(),
      preview: document.getElementById('editor-preview').textContent.trim(),
    }))
    const chip = (gesture) => KEYS.KEYMAP.find((b) => b.gesture === gesture).chips.join('')
    await expect(moreRows(page)).toHaveText([
      words.remix,
      `${words.mode}${chip('dark')}`,
      `Device — ${words.device}`,
      // Story 6.3 — the list's own name (R-170), before Theme settings (DW-322)
      PACK.PACK_WORDS.name,
      words.theme,
      words.preview,
    ])
    // the Theme settings row goes where the bar's own link goes, not only reads as it does (review, 2026-09-27)
    expect(await moreRows(page).nth(4).evaluate((a) => a.tagName)).toBe('A')
    await expect(moreRows(page).nth(4)).toHaveAttribute('href', await page.locator('#editor-theme-settings').getAttribute('href'))
    // opened ON its first row, and the arrows walk the rows
    await expect(moreRows(page).first()).toBeFocused()
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('ArrowDown')
    await expect(moreRows(page).nth(2)).toBeFocused()
    // the Device row is `pickDevice` to the NEXT device: the track moves, the live region says so, and focus is back on ⋯
    const track = await page.locator('#editor-device [role="radio"]').evaluateAll((els) => els.map((e) => e.getAttribute('aria-label')))
    await page.keyboard.press('Enter')
    await expect(page.locator('#editor-more-menu')).toBeHidden()
    expect(await deviceOf(page)).toBe(track[1])
    expect(await said(page)).toContain(track[1])
    await expect(page.locator('#editor-more')).toBeFocused()
    await page.keyboard.press('Enter')
    // `openMenu` steps into the menu on the NEXT frame, so a key before that would land on ⋯ itself
    await expect(moreRows(page).first()).toBeFocused()
    await expect(moreRows(page).nth(2), 'one row, reading the device now showing').toHaveText(`Device — ${track[1]}`)
    // the dark row is the sun's `flip`: the canvas's one mode signal moves, and the row now reads the way back
    await page.keyboard.press('ArrowDown')
    await expect(moreRows(page).nth(1)).toBeFocused()
    await page.keyboard.press('Enter')
    expect(await modeOf(page)).toBe('dark')
    await page.keyboard.press('Enter')
    await expect(moreRows(page).first()).toBeFocused()
    await expect(moreRows(page).nth(1)).toHaveText(`${await page.locator('#editor-mode').getAttribute('aria-label')}${chip('dark')}`)
    await page.keyboard.press('Escape')
    await expect(page.locator('#editor-more')).toBeFocused()
    // the Preview row is B3a's pill: Preview comes, and Esc brings focus back to ⋯
    await page.keyboard.press('Enter')
    await expect(moreRows(page).first()).toBeFocused()
    await page.keyboard.press('End')
    await expect(moreRows(page).last()).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(page.locator('#editor-preview-bar')).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.locator('#editor-preview-bar')).toHaveCount(0)
    await expect(page.locator('#editor-more')).toBeFocused()
  })

  test('Remix from ⋯: the confirm is VISIBLE though the dice is collapsed, the re-roll lands at once, and one ⌘Z takes it back', async ({ page }) => {
    await openCompact(page)
    await railRinged(page)
    const was = await designName(page).innerText()
    await page.locator('#editor-more').focus()
    await page.keyboard.press('Enter')
    await expect(moreRows(page).first()).toBeFocused()
    // ONE OVERLAY AT A TIME (D8:283): the bar menu opening closed the Controls overlay the rail had opened
    await expect(page.locator('#editor-controls')).toBeHidden()
    await expect(page.locator('[data-scrim]')).toHaveCount(0)
    await page.keyboard.press('Enter')
    // executed at planning: a `<dialog>` under a `display: none` ancestor opens invisible and still modal — so it is
    // portalled to the editor's root, and here it is drawn
    await expect(remixDialog(page)).toBeVisible()
    expect(await remixDialog(page).evaluate((d) => d.getBoundingClientRect().width), 'drawn, not a 0 × 0 modal').toBeGreaterThan(100)
    await expect(page.locator('dialog[open] [data-cancel]')).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(page.locator('[data-remix-go]')).toBeFocused()
    await page.keyboard.press('Enter')
    // a hidden die fires no `transitionend`: nothing rolls, and the re-roll lands at once
    await expect(designName(page)).not.toHaveText(was)
    expect(await said(page)).toMatch(/^Remixed [1-9]\d* sections? on Home\.$/)
    await page.locator('section[aria-label="Canvas"]').focus()
    await page.keyboard.press('ControlOrMeta+z')
    await expect(designName(page), 'one transaction, one undo').toHaveText(was)
  })

  test('6.3 · ⋯ → Style Pack opens the Controls overlay on the list, a cell switches the canvas, and Esc closes it (DW-322)', async ({ page }) => {
    await openCompact(page)
    const target = PRESETS()[2]
    await tabTo(page, 'BUTTON#editor-more[More editor actions]')
    await page.keyboard.press('Enter')
    await expect(moreRows(page).first()).toBeFocused()
    const row = moreRows(page).filter({ hasText: new RegExp(`^${PACK.PACK_WORDS.name}$`) })
    await expect(row).toHaveCount(1)
    while (!(await row.evaluate((el) => el === document.activeElement))) await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Enter')
    // the overlay, on the list: its head says the one name, and focus is on its way back
    await expect(page.locator('#editor-controls')).toBeVisible()
    await expect(page.locator('#editor-controls')).toHaveAttribute('aria-label', PACK.PACK_WORDS.name)
    await expect(page.locator('#style-pack-back')).toBeFocused()
    await page.keyboard.press('Tab')
    await page.keyboard.press('Tab')
    await expect(option(page, PRESETS()[0].id)).toBeFocused()
    await page.keyboard.press('ArrowRight')
    await page.keyboard.press('ArrowRight')
    await page.keyboard.press('Enter')
    await expect(page.locator('iframe[title$="canvas"]')).toHaveAttribute('data-pack', target.id)
    await expect(page.locator('#editor-said')).toHaveText(PACK.PACK_WORDS.said(target.name))
    // Esc closes the overlay and gives focus back to ⋯, which opened it
    await page.keyboard.press('Escape')
    await expect(page.locator('#editor-controls')).toBeHidden()
    await expect(page.locator('#editor-more')).toBeFocused()
  })

  test('6.4 · ⋯ → Style Pack shows the rows under the list, and a pencil opens Edit pack over the editor, inside the window', async ({ page }) => {
    await openCompact(page)
    await tabTo(page, 'BUTTON#editor-more[More editor actions]')
    await page.keyboard.press('Enter')
    const row = moreRows(page).filter({ hasText: new RegExp(`^${PACK.PACK_WORDS.name}$`) })
    while (!(await row.evaluate((el) => el === document.activeElement))) await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Enter')
    await expect(page.locator('#editor-controls')).toBeVisible()
    // the rows scroll under the list in the overlay — every one of them
    await expect(page.locator('[data-style-pack-rows] [role="radiogroup"]')).toHaveCount(W.rows.length)
    await expect(page.locator('#style-pack-heading-font')).toBeVisible()
    // Tab: the back button, the list's one stop, then the pack in force's own door
    await tabOnto(page, door(page, 'paper'))
    await page.keyboard.press('Enter')
    await expect(packEditor(page)).toBeVisible()
    await expect(swatchOf(page, 'light', 'background')).toBeFocused()
    // the same dialog at every width: S7c's 576 fits a 720 window whole
    const box = await packEditor(page).boundingBox()
    expect(box.x, 'inside the window').toBeGreaterThanOrEqual(0)
    expect(box.x + box.width).toBeLessThanOrEqual(720)
    expect(Math.round(box.width)).toBe(576)
    await page.keyboard.press('Escape')
    await expect(packEditor(page)).toHaveCount(0)
    await expect(door(page, 'paper')).toBeFocused()
  })

  test('a rail item selects its section and Controls opens OVER the page, which does not move; Esc closes it and gives focus back', async ({ page }) => {
    await openCompact(page)
    const chip = await page.locator('#editor-viewport').innerText()
    const stage = await page.locator('section[aria-label="Canvas"]').evaluate((s) => s.getBoundingClientRect().toJSON())
    await tabTo(page, `BUTTON[${await page.locator('[data-rail-row]').nth(1).getAttribute('aria-label')}]`)
    const item = page.locator('[data-rail-row]').nth(1)
    await page.keyboard.press('Enter')
    await expect(page.locator('#editor-controls')).toBeVisible()
    await expect(page.locator('#editor-controls')).toHaveAttribute('aria-label', 'Section settings')
    await expect(item).toHaveAttribute('aria-current', 'true')
    await expect(page.locator('[data-scrim]')).toBeVisible()
    // the scrim covers the canvas column and stops AT THE RAIL's edge — "the one thing that survives the overlay is the
    // way back to another section" (D8:298)
    const [scrim, rail] = await Promise.all(['[data-scrim]', '[data-icon-rail]'].map((s) => page.locator(s).boundingBox()))
    expect(Math.round(scrim.x), 'the scrim starts where the rail ends').toBe(Math.round(rail.x + rail.width))
    expect(await page.locator('section[aria-label="Canvas"]').evaluate((s) => s.closest('[inert]') !== null), 'the page behind is inert').toBe(true)
    // the overlay covers the canvas and never resizes it: the fit, and so the chip's words, are what they were (D8:161)
    expect(await page.locator('#editor-viewport').innerText()).toBe(chip)
    expect(await page.locator('section[aria-label="Canvas"]').evaluate((s) => s.getBoundingClientRect().toJSON())).toEqual(stage)
    await expect(item, 'focus stays on the rail, the way back to another section').toBeFocused()
    await page.keyboard.press('Escape')
    await expect(page.locator('#editor-controls')).toBeHidden()
    await expect(page.locator('[data-scrim]')).toHaveCount(0)
    await expect(item, 'the selection is kept').toHaveAttribute('aria-current', 'true')
    await expect(item, 'and focus is back on what opened it').toBeFocused()
    // the selected section's own rail item opens it again
    await page.keyboard.press('Enter')
    await expect(page.locator('#editor-controls')).toBeVisible()
    // and its own Close does what Esc did: the overlay goes, the selection stays, focus goes back to what opened it
    await page.locator('#editor-controls button[aria-label="Close controls"]').focus()
    await page.keyboard.press('Enter')
    await expect(page.locator('#editor-controls')).toBeHidden()
    await expect(item, 'the selection is kept').toHaveAttribute('aria-current', 'true')
    await expect(item, 'and focus is back on the rail item that opened it').toBeFocused()
  })

  test('L opens the Layers overlay onto its close button, and a row hands the overlay to Controls', async ({ page }) => {
    await openCompact(page)
    await page.locator('section[aria-label="Canvas"]').focus()
    await page.keyboard.press('l')
    await expect(page.locator('#editor-layers')).toBeVisible()
    expect(await focused(page)).toBe('BUTTON[Close layers]')
    // L again closes it, and focus goes back to the canvas that opened it
    await page.keyboard.press('l')
    await expect(page.locator('#editor-layers')).toBeHidden()
    expect(await focused(page)).toBe('SECTION[Canvas]')
    // a row's Enter: the section is chosen, Layers goes with its row and Controls comes, on its close button
    await page.keyboard.press('l')
    const key = (await rows(page)).page[0]
    await page.locator(`[data-layer-row="${key}"]`).focus()
    await page.keyboard.press('Enter')
    await expect(page.locator('#editor-layers')).toBeHidden()
    await expect(page.locator('#editor-controls')).toBeVisible()
    await expect(page.locator('#editor-controls')).toHaveAttribute('aria-label', 'Section settings')
    expect(await focused(page)).toBe('BUTTON[Close controls]')
    // Esc: the sheet's rung first — the section stays chosen — then rung 2 lets it go
    await page.keyboard.press('Escape')
    await expect(page.locator('#editor-controls')).toBeHidden()
    expect(await focused(page), 'back to the canvas, where L was pressed').toBe('SECTION[Canvas]')
    await expect(page.locator('[data-rail-row][aria-current="true"]')).toHaveCount(1)
    await page.keyboard.press('Escape')
    await expect(page.locator('[data-rail-row][aria-current="true"]')).toHaveCount(0)
  })

  test('D8c: the skip link lands in Controls — the overlay opens on its close button', async ({ page }) => {
    await openCompact(page)
    await page.keyboard.press('Tab')
    await expect(page.locator('[data-skip-canvas]')).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(page.locator('#editor-controls')).toBeVisible()
    expect(await focused(page)).toBe('BUTTON[Close controls]')
  })

  test('crossing 1280 is live: the overlay closes, both panels dock, and the selection, the journal and the canvas survive', async ({ page }) => {
    await openCompact(page)
    // an EDIT first, so there is a journal to keep: the ringed section's `]` — one design swap, one ⌘Z (R-145)
    await railRinged(page)
    await page.keyboard.press('Escape')
    await expect(page.locator('#editor-controls')).toBeHidden()
    const was = await designName(page).textContent()
    await page.locator('section[aria-label="Canvas"]').focus()
    await page.keyboard.press(']')
    await expect(designName(page)).not.toHaveText(was)
    const swapped = await designName(page).textContent()
    // the overlay open as the line is crossed, as the matrix's row has it
    await page.locator('[data-rail-row][aria-current="true"]').focus()
    await page.keyboard.press('Enter')
    await expect(page.locator('#editor-controls')).toBeVisible()
    // `textContent`, never `innerText`: the panel prints the name uppercase in CSS, and `toHaveText` reads the words
    const chosenName = await page.locator('#editor-panel-name').textContent()
    // the canvas's own scroll, and a mark on its document that a reload would wipe. The scroll is read once it has
    // SETTLED, never straight after `scrollTo`: the page moves a few pixels on its own a frame later (executed: 240 read at
    // once, then 238–261 with no crossing at all — CI's red on db6965a9), and that is the page, not the line being crossed
    await canvasFrame(page).locator('body').evaluate((b) => {
      b.dataset.kept = 'yes'
      b.ownerDocument.defaultView.scrollTo(0, 240)
    })
    const scrollOf = () => canvasFrame(page).locator('body').evaluate((b) => b.ownerDocument.defaultView.scrollY)
    await expect
      .poll(async () => {
        const was = await scrollOf()
        await page.waitForTimeout(200)
        return was > 0 && (await scrollOf()) === was
      }, { message: 'the page is long enough to scroll, and its scroll settles' })
      .toBe(true)
    const scrolled = await scrollOf()
    await page.setViewportSize({ width: 1280, height: 900 })
    await expect(page.locator('#editor-more')).toBeHidden()
    await expect(page.locator('[data-icon-rail]')).toHaveCount(0)
    await expect(page.locator('#editor-layers')).toBeVisible()
    await expect(page.locator('#editor-controls')).toBeVisible()
    await expect(page.locator('[data-scrim]')).toHaveCount(0)
    await expect(page.locator('#editor-panel-name'), 'the selection survived the change of layout').toHaveText(chosenName)
    expect(await canvasFrame(page).locator('body').evaluate((b) => b.dataset.kept), 'the canvas document was never reloaded').toBe('yes')
    expect(await canvasFrame(page).locator('body').evaluate((b) => b.ownerDocument.defaultView.scrollY), 'and it kept its scroll').toBe(scrolled)
    // THE JOURNAL CROSSED THE LINE TOO: the swap made below 1280 is still the design, and one ⌘Z at 1280 takes it back
    await expect(designName(page)).toHaveText(swapped)
    await page.locator('section[aria-label="Canvas"]').focus()
    await page.keyboard.press('ControlOrMeta+z')
    await expect(designName(page), 'the edit made in the compact layout is undone in the full one').toHaveText(was)
    await page.setViewportSize({ width: 720, height: 900 })
    await expect(page.locator('#editor-controls'), 'and back below the line, no overlay is left open').toBeHidden()
  })

  test('UX-DR3 on a Light-only project: the bar has no sun, so ⋯ has no dark row', async ({ page }) => {
    await page.setExtraHTTPHeaders({ 'x-inflozo-harness-dark': 'off' })
    await openCompact(page)
    await expect(page.locator('#editor-mode')).toHaveCount(0)
    await page.locator('#editor-more').focus()
    await page.keyboard.press('Enter')
    await expect(moreRows(page).first()).toBeFocused()
    const rowWords = await moreRows(page).allInnerTexts()
    expect(rowWords.some((w) => /dark mode|light mode/i.test(w)), JSON.stringify(rowWords)).toBe(false)
    expect(rowWords.length, 'and the others are all there').toBeGreaterThan(2)
  })

  test('the Paywall\'s ⋯: no Site Remix and no Preview — a template surface has neither — and Back to post, a link', async ({ page }) => {
    await page.goto(`${HARNESS}/paywall`)
    await expect(page.locator('iframe[title$="canvas"]')).toHaveAttribute('data-painted', 'paywall')
    await page.locator('#editor-more').focus()
    await page.keyboard.press('Enter')
    await expect(moreRows(page).first()).toBeFocused()
    const words = await moreRows(page).allInnerTexts()
    expect(words.some((w) => /Remix|^Preview\s*P?$/.test(w.trim())), JSON.stringify(words)).toBe(false)
    const back = moreRows(page).last()
    await expect(back).toHaveText(P.back)
    expect(await back.evaluate((a) => a.tagName)).toBe('A')
    await expect(back).toHaveAttribute('href', /\/post$/)
    // and it navigates, as the bar's own does
    await page.keyboard.press('End')
    await expect(back).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(page.locator('iframe[title$="canvas"]')).toHaveAttribute('data-painted', 'post')
  })

  test('a 60-character name truncates with an ellipsis before the centred group, which stays centred', async ({ page }) => {
    await openCompact(page)
    const m = await page.evaluate(() => {
      const name = document.querySelector('header span.truncate')
      name.firstChild.nodeValue = 'A sixty character project name that runs on and on past it!!'
      const header = document.querySelector('header').getBoundingClientRect()
      const group = document.getElementById('editor-centre').getBoundingClientRect()
      const left = document.getElementById('editor-history').getBoundingClientRect()
      return { clipped: name.scrollWidth > name.clientWidth, ellipsis: getComputedStyle(name).textOverflow, room: group.left - left.right, off: (group.left + group.right) / 2 - (header.left + header.right) / 2 }
    })
    expect(m.clipped && m.ellipsis === 'ellipsis', JSON.stringify(m)).toBe(true)
    expect(m.room, 'the left column ends before the group').toBeGreaterThan(0)
    expect(Math.abs(m.off), 'and the group is still centred on the bar').toBeLessThan(2)
  })

  test('R-203: the Section Picker at 720 is ONE column, and the arrows walk it — the next card is both below and next', async ({ page }) => {
    await openCompact(page)
    const before = (await rows(page)).all.length
    await page.locator('section[aria-label="Canvas"]').focus()
    await page.keyboard.press('ControlOrMeta+k')
    await expect(picker(page)).toBeVisible()
    expect(await picker(page).locator('[data-picker-grid]').evaluate((g) => getComputedStyle(g).gridTemplateColumns.split(' ').length), 'one column where two would cut the names').toBe(1)
    // the site-wide card is not walked from, for the reason the full-width journey gives (R-152)
    const cells = picker(page).locator('[data-cell]:not([aria-label*="Site-wide"])')
    expect(await cells.count(), 'at least two page cards to walk between').toBeGreaterThan(1)
    await cells.first().focus()
    const first = await page.evaluate(() => document.activeElement?.dataset.design)
    await page.keyboard.press('ArrowDown')
    const below = await page.evaluate(() => document.activeElement?.dataset.design)
    expect(below, 'ArrowDown moves to the card below').not.toBe(first)
    await page.keyboard.press('ArrowUp')
    expect(await page.evaluate(() => document.activeElement?.dataset.design)).toBe(first)
    await page.keyboard.press('ArrowRight')
    expect(await page.evaluate(() => document.activeElement?.dataset.design), 'in one column the next card is also the one below').toBe(below)
    // Enter places, and one ⌘Z takes it back, as at full width
    await page.keyboard.press('Enter')
    await expect(picker(page)).toHaveCount(0)
    // R-210: Layers follows the canvas a frame later — each check waits for it, and checks nothing different
    await expect.poll(async () => (await rows(page)).all).toHaveLength(before + 1)
    await page.keyboard.press('ControlOrMeta+z')
    await expect.poll(async () => (await rows(page)).all).toHaveLength(before)
  })

  test('R-192 reading along: the Remix row and the rail\'s + are greyed and skipped, while the rail, the overlays and the views stay live', async ({ page }) => {
    await page.setExtraHTTPHeaders({ 'x-inflozo-harness-lock': 'reader' })
    await openCompact(page)
    await expect(page.locator('[data-rail-add]')).toBeDisabled()
    await page.locator('#editor-more').focus()
    await page.keyboard.press('Enter')
    await expect(moreRows(page).first(), 'Site Remix edits, so it greys').toBeDisabled()
    await expect(moreRows(page).nth(1), 'the menu opens on the first row that can act').toBeFocused()
    await page.keyboard.press('ArrowUp')
    await expect(moreRows(page).last(), 'and the arrows never land on the greyed one').toBeFocused()
    // every OTHER row changes the view, never the doc, so each stays live — and each still acts (R-192's live list)
    const count = await moreRows(page).count()
    for (let n = 1; n < count; n++) await expect(moreRows(page).nth(n), `row ${n + 1} is a view, so it stays live`).toBeEnabled()
    const track = await page.locator('#editor-device [role="radio"]').evaluateAll((els) => els.map((e) => e.getAttribute('aria-label')))
    await page.locator('#editor-more-menu li button', { hasText: 'Device — ' }).focus()
    await page.keyboard.press('Enter')
    expect(await deviceOf(page), 'the device row moves the device while reading along').toBe(track[1])
    await page.keyboard.press('Enter')
    await expect(moreRows(page).nth(1)).toBeFocused()
    await page.keyboard.press('Enter')
    expect(await modeOf(page), 'and the dark row flips the mode').toBe('dark')
    await page.keyboard.press('Enter')
    // `openMenu` steps into the menu on the NEXT frame: a key pressed before that would land on ⋯ itself
    await expect(moreRows(page).nth(1)).toBeFocused()
    await page.keyboard.press('End')
    await page.keyboard.press('Enter')
    await expect(page.locator('#editor-preview-bar'), 'and the Preview row previews').toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.locator('#editor-preview-bar')).toHaveCount(0)
    await page.locator('[data-rail-row]').first().focus()
    await page.keyboard.press('Enter')
    await expect(page.locator('#editor-controls'), 'picking a section is a look, never an edit').toBeVisible()
    // …and the other overlay: L opens Layers while reading along, as "Show layers" does
    await page.keyboard.press('Escape')
    await page.locator('section[aria-label="Canvas"]').focus()
    await page.keyboard.press('l')
    await expect(page.locator('#editor-layers'), 'L opens the Layers overlay while reading along').toBeVisible()
  })
})

test('Story 5.22 — a confirm open in a panel as the window crosses 1280 closes with it, never left modal and unseen', async ({ page }) => {
  // the gate's own 1280: the full editor, with the Controls panel docked
  await open(page)
  const { page: own } = await rows(page)
  await select(page, own[0])
  // DW-167's reset confirm lives INSIDE the panel, so it needs a change to ask about (that test's own route to it)
  await openEveryGroup(page)
  const pill = page.locator('#editor-controls [role="radio"][tabindex="0"]').first()
  await pill.focus()
  await page.keyboard.press('ArrowRight')
  const reset = page.locator('#editor-controls button', { hasText: 'Reset this design' })
  await reset.focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('dialog[open]')).toBeVisible()
  // below the line the panel is an overlay that is not open, so its aside is `hidden`: a modal left open under it is
  // 0 × 0 and blocks every press (executed) — so it closes, as the Cancel it would have been
  await page.setViewportSize({ width: 720, height: 900 })
  await expect(page.locator('#editor-more')).toBeVisible()
  await expect(page.locator('dialog[open]'), 'no confirm is left open where nothing draws it').toHaveCount(0)
  // and the editor answers: ⋯ opens onto its first row
  await page.locator('#editor-more').focus()
  await page.keyboard.press('Enter')
  await expect(moreRows(page).first()).toBeFocused()
})

/* ── Story 5.23a — THE CANVAS REDRAWS ONLY WHAT CHANGED (R-206, R-208, DW-215) ────────────────────────────────────────
   On the harness's LONG Home — asked for by header, so every stop above keeps the default fixture — each section root is
   tagged with an expando before a gesture: a node the paint kept still carries its tag, a node it made carries none. So
   "that section's nodes are new and every other root is the same node in the same place" is read off the canvas itself.
   After the matrix's gestures, a full repaint (`P` `P`) must draw exactly what the keyed paints left, node for node; and
   DW-215's Remix over several sections is undone by ONE ⌘Z. The mechanism's gate, on every commit — the frame times are
   NFR-1's manual trace (`tools/perf/fps-trace.mjs`), never CI's. */

/** FR-D14's long page and NFR-1's (`prd.md` §5 FR-D14, §6 NFR-1): the section count both are measured on. */
const LONG_HOME = 40

/** Every section root tagged with its place — an expando on the node itself, which only a node a paint KEPT carries on. */
const tagRoots = (page) =>
  canvasFrame(page).locator('#canvas').evaluate((c) => {
    for (const [n, el] of [...c.children].entries()) el.__keyed = n
    return c.children.length
  })
/** Each root's tag in canvas order: the place it was tagged at, or null for a node a paint made since. */
const tagsOf = (page) => canvasFrame(page).locator('#canvas').evaluate((c) => [...c.children].map((el) => el.__keyed ?? null))
/** The selected section's place among the roots. */
const selectedPlace = (page) => canvasFrame(page).locator('#canvas').evaluate((c) => [...c.children].findIndex((el) => el.hasAttribute('data-inflozo-selected')))
/** 0 … n-1: every root still where it was tagged. */
const kept = (n) => [...Array(n).keys()]
/** …with the root at `at` and the one after it changing places. */
const swapped = (n, at) => kept(n).toSpliced(at, 2, at + 1, at)
/** Every root a node the last paint made — a whole-page repaint. */
const allNew = (tags) => tags.length > 0 && tags.every((t) => t === null)

/** The first setting in the selected section's Style group that is its group's tab stop — pinned by the label its group
 *  is named by (the radios carry no name but their words) — with the place of its checked radio. Opens Style first. */
async function styleSetting(page) {
  const style = page.locator('#editor-controls button[id$="-group-style"]')
  if ((await style.getAttribute('aria-expanded')) !== 'true') {
    await style.focus()
    await page.keyboard.press('Enter')
    await expect(style).toHaveAttribute('aria-expanded', 'true')
  }
  const label = await page.evaluate(() =>
    document.querySelector('#editor-controls [id$="-group-style-body"] [role="radio"][tabindex="0"]')?.closest('[role="radiogroup"]')?.getAttribute('aria-labelledby') ?? null)
  expect(label, "the section's Style group holds a setting to change").not.toBeNull()
  const group = `#editor-controls [role="radiogroup"][aria-labelledby="${label}"]`
  return {
    stop: page.locator(`${group} [role="radio"][tabindex="0"]`),
    checked: () => page.locator(`${group} [role="radio"]`).evaluateAll((radios) => radios.findIndex((r) => r.getAttribute('aria-checked') === 'true')),
  }
}

/** Each design whose markup OPENS WITH A COMMENT, by its root's first class, with the comment's words — read off the
 *  library and its fixtures, so nothing here names a design. Since Story 5.24c (DW-159) the set is the CONTROL: these are
 *  the sections whose drawing exercised the drop. */
const folded = (words) => words.replace(/\s+/g, ' ').trim()
const OPENING_COMMENTS = (() => {
  const lib = new URL('../../packages/library/', import.meta.url)
  return Object.fromEntries(['designs', 'fixtures/controls'].flatMap((dir) =>
    readdirSync(new URL(dir, lib), { recursive: true })
      .filter((file) => String(file).endsWith('index.html'))
      .flatMap((file) => {
        const opening = readFileSync(new URL(`${dir}/${file}`, lib), 'utf8').match(/^\s*<!--([\s\S]*?)-->\s*<[a-z]+[^>]*\bclass="([^"\s]+)/)
        return opening === null ? [] : [[opening[2], folded(opening[1])]]
      })))
})()
/** A part OWNS every top-level node it parses to (Story 5.23a) — and since Story 5.24c (DW-159) a design's comment is
 *  drawn by NEITHER emitter, so the one top-level node a part parses to is its root. The pin that read each root's
 *  opening comment back (5.23a) lost its observable there; what it holds now is DW-159 on the live canvas: no comment
 *  node anywhere under #canvas, with the control that sections whose FILE opens with a comment were drawn. */
const commentsKept = (page) =>
  canvasFrame(page).locator('#canvas').evaluate((c, openings) => {
    let drawn = 0
    for (const el of c.children) if (openings[el.classList[0]] !== undefined) drawn++
    const lost = []
    const walker = c.ownerDocument.createTreeWalker(c, 128 /* NodeFilter.SHOW_COMMENT */)
    while (walker.nextNode() !== null) lost.push(walker.currentNode.data.replace(/\s+/g, ' ').trim().slice(0, 40))
    return { drawn, lost }
  }, OPENING_COMMENTS)

/** A LINKED SITE THAT ANSWERS (Story 5.23a). The harness's linked site (`SURFACES_SITE`) answers nothing, so no read ever
 *  lands in the harness. Here every Content API read is answered from the bundled sample, whose rows are the Content
 *  API's own shape (`live-content.test.ts` holds the whitelist to them): filtered by slug, tag, writer or id, ordered by
 *  date and paged, as Ghost does. `revise()` retitles the newest post from then on, so a read that lands afterwards
 *  carries words no drawing made before it holds; `finished()` counts the answers the page has received. `capped`: the
 *  site holds more posts than the newest `LIST_LIMIT` the posts list reads, so DW-248's search at Ghost is live — and it
 *  answers one post no list holds, titled `found(term)`. `holds` (DW-368): the site's own posts in place of the sample's; a
 *  route's Primary tag filter cuts them as Ghost's SQL lists it (`routes.ts`' `holdsFor`, held to Ghost by its own tests). */
const SAMPLE = JSON.parse(readFileSync(new URL('../../packages/library/orbit-weekly/dataset.json', import.meta.url), 'utf8'))
const LIVE = await import(new URL('../../apps/web/lib/live-content.ts', import.meta.url).href)
const ROUTING = await import(new URL('../../packages/section-runtime/src/routes.ts', import.meta.url).href)
async function answeringSite(page, { capped = false, holds = SAMPLE.posts } = {}) {
  const newest = SAMPLE.posts.toSorted((a, b) => b.published_at.localeCompare(a.published_at))[0]
  const revised = `${newest.title} (revised)`
  let posts = holds
  let finished = 0
  const found = (term) => `${term} — found at Ghost`
  page.on('requestfinished', (r) => {
    if (r.url().includes('/ghost/api/content/') && r.method() === 'GET') finished++
  })
  const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }
  await page.route('**/ghost/api/content/**', (route) => {
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors })
    const url = new URL(route.request().url())
    const resource = url.pathname.split('/').filter(Boolean).at(-1)
    const q = Object.fromEntries(url.searchParams)
    if (resource === 'settings') return route.fulfill({ json: { settings: SAMPLE.site }, headers: cors })
    const all = { posts, pages: [SAMPLE.subjects.page], tags: SAMPLE.tags, authors: SAMPLE.authors, tiers: SAMPLE.tiers }[resource] ?? []
    const [, field, value = ''] = /^(\w+):(.*)$/.exec(q.filter ?? '') ?? []
    // DW-248's search at Ghost (`title:~'term'`): ONE post the newest `LIST_LIMIT` in hand do not hold, titled by its term
    if (resource === 'posts' && field === 'title') {
      const post = { ...newest, id: 'found-at-ghost', slug: 'found-at-ghost', title: found(value.replace(/^~'|'$/g, '')) }
      return route.fulfill({ json: { posts: [post], meta: { pagination: { page: 1, limit: Number(q.limit ?? 15), pages: 1, total: 1 } } }, headers: cors })
    }
    const among = value.replace(/^\[|\]$/g, '').split(',').map((v) => v.replace(/^'|'$/g, ''))
    const rows = all.filter((r) =>
      field === 'slug' ? among.includes(r.slug)
      : field === 'id' ? among.includes(r.id)
      : field === 'tags' ? (r.tags ?? []).some((t) => among.includes(t.slug))
      : field === 'authors' ? (r.authors ?? []).some((a) => among.includes(a.slug))
      : field === 'visibility' ? r.visibility === value
      : field === 'primary_tag' ? ROUTING.holdsFor(ROUTING.readNql(q.filter), r, newest.published_at, true)
      : true)
    const dated = rows.every((r) => typeof r.published_at === 'string')
    // `include=count.posts` on a tag or a writer: each row's post count, as Ghost adds it
    const counted = (q.include ?? '').split(',').includes('count.posts') && (resource === 'tags' || resource === 'authors')
      ? rows.map((r) => ({ ...r, count: { posts: posts.filter((p) => (p[resource] ?? []).some((t) => t.slug === r.slug)).length } }))
      : rows
    const ordered = dated ? counted.toSorted((a, b) => (q.order?.endsWith('asc') ? 1 : -1) * a.published_at.localeCompare(b.published_at)) : counted
    const limit = q.limit === 'all' ? Math.max(1, ordered.length) : Number(q.limit ?? 15)
    const at = Number(q.page ?? 1)
    const asked = Object.fromEntries(Object.entries(q).filter(([k]) => k !== 'key'))
    const total = ordered.length + (capped && LIVE.keyOf({ resource, params: asked }) === LIVE.keyOf(LIVE.LISTS.post) ? 500 : 0)
    const pagination = { page: at, limit, pages: Math.max(1, Math.ceil(total / limit)), total }
    return route.fulfill({ json: { [resource]: ordered.slice((at - 1) * limit, at * limit), meta: { pagination } }, headers: cors })
  })
  return {
    newest: newest.title,
    revised,
    revise: () => {
      posts = SAMPLE.posts.map((p) => (p.id === newest.id ? { ...p, title: revised } : p))
    },
    finished: () => finished,
    found,
  }
}

/** The canvas as it stands, cloned into the canvas window to compare against later. */
const snapshot = (page) => canvasFrame(page).locator('#canvas').evaluate((c) => { c.ownerDocument.defaultView.__snapshot = c.cloneNode(true) })
/** null while `#canvas` equals the snapshot node for node (`isEqualNode`); otherwise the FIRST differing child, named. */
const differs = (page) =>
  canvasFrame(page).locator('#canvas').evaluate((c) => {
    const was = c.ownerDocument.defaultView.__snapshot
    if (c.isEqualNode(was)) return null
    const n = [...Array(Math.max(c.childNodes.length, was.childNodes.length)).keys()].find((i) => !c.childNodes[i]?.isEqualNode(was.childNodes[i] ?? null))
    const say = (node) => (node === undefined ? 'nothing' : node.nodeType === 1 ? node.outerHTML.slice(0, 240) : `${node.nodeName} ${JSON.stringify((node.textContent ?? '').slice(0, 120))}`)
    return `child ${n} of ${c.childNodes.length} (was ${was.childNodes.length}) — now ${say(c.childNodes[n])} — was ${say(was.childNodes[n])}`
  })

test.describe('Story 5.23a — the canvas redraws only what changed, on the long Home', () => {
  test.beforeEach(async ({ page }) => {
    await page.setExtraHTTPHeaders({ 'x-inflozo-harness-home': String(LONG_HOME) })
  })

  test('a design change replaces one section, a move moves one, and hide, show, duplicate, delete, place, undo and redo touch only theirs; a control stamped in place and a flip are drawn fresh; then a full repaint equals it all node for node', async ({ page }) => {
    await open(page)
    const own = async () => (await rows(page)).page
    expect(await own(), 'the harness built the long Home').toHaveLength(LONG_HOME)
    const canvasStop = page.locator('section[aria-label="Canvas"]')
    const count = async (n) => expect.poll(async () => (await tagsOf(page)).length).toBe(n)

    // ── A DESIGN CHANGE — `]`, `[`, the panel's ◀ ▶ and a thumbnail: that section's nodes new, every other root in place
    await selectRinged(page)
    const ringed = await selectedPlace(page)
    let n = await tagRoots(page)
    await canvasStop.focus()
    await page.keyboard.press(']')
    await expect(counter(page)).toHaveText(/^2 of \d+$/)
    expect(await tagsOf(page), '`]`: that section alone is new').toEqual(kept(n).toSpliced(ringed, 1, null))
    await tagRoots(page)
    await page.keyboard.press('[')
    await expect(counter(page)).toHaveText(/^1 of \d+$/)
    expect(await tagsOf(page), '`[`: that section alone is new').toEqual(kept(n).toSpliced(ringed, 1, null))
    await tagRoots(page)
    await page.locator('[data-design-step="1"]').focus()
    await page.keyboard.press('Enter')
    await expect(counter(page)).toHaveText(/^2 of \d+$/)
    expect(await tagsOf(page), "the panel's ▶: that section alone is new").toEqual(kept(n).toSpliced(ringed, 1, null))
    await tagRoots(page)
    await page.locator('[data-design-step="-1"]').focus()
    await page.keyboard.press('Enter')
    await expect(counter(page)).toHaveText(/^1 of \d+$/)
    expect(await tagsOf(page), "the panel's ◀: that section alone is new").toEqual(kept(n).toSpliced(ringed, 1, null))
    await tagRoots(page)
    await page.locator('[data-design-strip] [role="option"][tabindex="0"]').focus()
    await page.keyboard.press('ArrowRight')
    await page.keyboard.press('Enter')
    await expect(counter(page)).toHaveText(/^2 of \d+$/)
    expect(await tagsOf(page), 'a thumbnail: that section alone is new').toEqual(kept(n).toSpliced(ringed, 1, null))

    // ── A MOVE — ⌥↓ and ⌥↑ on a Layers row: nothing rendered, every root the same node, the moved one a place on — and a
    //    section whose FILE opens with a comment (the controls fixtures do) is drawn without it (DW-159)
    const [, second, third, fourth, , sixth] = await own()
    await select(page, fourth)
    const from = await selectedPlace(page)
    n = await tagRoots(page)
    await page.locator(`[data-layer-row="${fourth}"]`).focus()
    await page.keyboard.press('Alt+ArrowDown')
    await expect.poll(async () => (await own()).indexOf(fourth)).toBe(4)
    expect(await tagsOf(page), '⌥↓: every root the same node, the moved one a place on').toEqual(swapped(n, from))
    const carried = await commentsKept(page)
    const movedClass = await canvasFrame(page).locator('#canvas').evaluate((c, at) => c.children[at].classList[0], from + 1)
    expect(Object.keys(OPENING_COMMENTS), 'the control: the section moved opens with a comment').toContain(movedClass)
    expect(carried.lost, 'DW-159: a design\'s comment is drawn by neither emitter — none on the canvas after a move').toEqual([])
    await page.keyboard.press('Alt+ArrowUp')
    await expect.poll(async () => (await own()).indexOf(fourth)).toBe(3)
    expect(await tagsOf(page), '⌥↑: every root the same node, back in its place').toEqual(kept(n))

    // ── HIDE AND SHOW — Space on a row: its nodes go, then come back new; ⌘Z and ⇧⌘Z touch that section alone
    await select(page, second)
    const at = await selectedPlace(page)
    n = await tagRoots(page)
    await page.locator(`[data-layer-row="${second}"]`).focus()
    await page.keyboard.press(' ')
    await count(n - 1)
    expect(await tagsOf(page), 'hidden: its root goes and no other').toEqual(kept(n).toSpliced(at, 1))
    await page.keyboard.press(' ')
    await count(n)
    expect(await tagsOf(page), 'shown: its root comes back new and no other').toEqual(kept(n).toSpliced(at, 1, null))
    await tagRoots(page)
    await page.keyboard.press('ControlOrMeta+z')
    await count(n - 1)
    expect(await tagsOf(page), '⌘Z of the show: its root goes and no other').toEqual(kept(n).toSpliced(at, 1))
    await page.keyboard.press('ControlOrMeta+Shift+z')
    await count(n)
    expect(await tagsOf(page), '⇧⌘Z: its root comes back new and no other').toEqual(kept(n).toSpliced(at, 1, null))

    // ── DUPLICATE — ⌘D: one new root directly after the selection; ⌘Z takes it away again
    await select(page, second)
    n = await tagRoots(page)
    await page.keyboard.press('ControlOrMeta+d')
    await count(n + 1)
    expect(await tagsOf(page), '⌘D: one new root after it, no other replaced').toEqual(kept(n).toSpliced(at + 1, 0, null))
    await page.keyboard.press('ControlOrMeta+z')
    await count(n)
    expect(await tagsOf(page), '⌘Z of the duplicate: the copy goes and no other').toEqual(kept(n))

    // ── DELETE — Del: the selection's nodes go; ⌘Z brings them back new, ⇧⌘Z takes them again, ⌘Z once more
    await select(page, second)
    await page.keyboard.press('Delete')
    await count(n - 1)
    expect(await tagsOf(page), 'Del: its root goes and no other').toEqual(kept(n).toSpliced(at, 1))
    await page.keyboard.press('ControlOrMeta+z')
    await count(n)
    expect(await tagsOf(page), '⌘Z of the delete: its root back new, no other').toEqual(kept(n).toSpliced(at, 1, null))
    await page.keyboard.press('ControlOrMeta+Shift+z')
    await count(n - 1)
    expect(await tagsOf(page), '⇧⌘Z of the delete: its root goes again').toEqual(kept(n).toSpliced(at, 1))
    await page.keyboard.press('ControlOrMeta+z')
    await count(n)

    // ── PLACE — ⌘K and Enter: the placed section's nodes come, directly after the selection; ⌘Z takes them away
    await select(page, third)
    const after = await selectedPlace(page)
    n = await tagRoots(page)
    await canvasStop.focus()
    await page.keyboard.press('ControlOrMeta+k')
    await expect(picker(page)).toBeVisible()
    await picker(page).locator('[data-cell]:not([aria-label*="Site-wide"])').first().focus()
    await page.keyboard.press('Enter')
    await expect(picker(page)).toHaveCount(0)
    await count(n + 1)
    expect(await tagsOf(page), 'placed: one new root after the selection, no other replaced').toEqual(kept(n).toSpliced(after + 1, 0, null))
    await page.keyboard.press('ControlOrMeta+z')
    await count(n)
    expect(await tagsOf(page), '⌘Z of the placement: it goes and no other').toEqual(kept(n))

    // ── A CONTROL STAMPED IN PLACE keeps its node — and the NEXT paint draws that section fresh, while another section's
    //    ⌥↓ moves only that one
    await select(page, fourth)
    const stamped = await selectedPlace(page)
    n = await tagRoots(page)
    let setting = await styleSetting(page)
    let was = await setting.checked()
    await setting.stop.focus()
    await page.keyboard.press('ArrowRight')
    await expect.poll(setting.checked, 'the arrow moved the setting').not.toBe(was)
    expect(await tagsOf(page), 'a control is stamped in place: every root the same node (the fast path)').toEqual(kept(n))
    await select(page, sixth)
    const mover = await selectedPlace(page)
    expect(mover, 'the control: the section moved is not the one stamped, nor next to it').toBeGreaterThan(stamped + 1)
    await page.locator(`[data-layer-row="${sixth}"]`).focus()
    await page.keyboard.press('Alt+ArrowDown')
    await expect.poll(async () => (await own()).indexOf(sixth)).toBe(6)
    expect(await tagsOf(page), 'the next paint: the stamped section fresh, the moved one a place on, every other the same node').toEqual(swapped(n, mover).toSpliced(stamped, 1, null))
    // …and an UNDO BACK TO THE DRAWN VALUE: the stored section equals its drawing again, but the root was stamped since —
    // only its dropped record keeps the stamp off the page
    await select(page, fourth)
    n = await tagRoots(page)
    setting = await styleSetting(page)
    was = await setting.checked()
    await setting.stop.focus()
    await page.keyboard.press('ArrowRight')
    await expect.poll(setting.checked, 'the arrow moved the setting').not.toBe(was)
    expect(await tagsOf(page), 'stamped in place again: every root the same node').toEqual(kept(n))
    await canvasStop.focus()
    await page.keyboard.press('ControlOrMeta+z')
    await expect.poll(setting.checked, 'the undo put the setting back').toBe(was)
    expect(await tagsOf(page), '⌘Z of a stamped control: that section drawn fresh, every other root the same node').toEqual(kept(n).toSpliced(stamped, 1, null))

    // ── A FLIP AND A FLIP BACK, then an edit: the render context is as drawn, yet every section is drawn fresh — the
    //    flip re-stamped every root outside the paint, so every record was dropped
    n = await tagRoots(page)
    await canvasStop.focus()
    await page.keyboard.press('.')
    expect(await modeOf(page)).toBe('dark')
    expect(await tagsOf(page), 'a flip is a re-stamp, never a repaint (Story 5.6)').toEqual(kept(n))
    await page.keyboard.press('.')
    expect(await modeOf(page)).toBe('light')
    await page.locator(`[data-layer-row="${sixth}"]`).focus()
    await page.keyboard.press('Alt+ArrowUp')
    await expect.poll(async () => (await own()).indexOf(sixth)).toBe(5)
    expect(allNew(await tagsOf(page)), 'after a flip and back, the next paint draws every section fresh').toBe(true)

    // ── AGREEMENT — a full repaint (Preview in and out) draws exactly what the keyed paints left, node for node
    await expect(canvasFrame(page).locator('[data-inflozo-swapped]'), 'the swap settle is over, so the snapshot is at rest').toHaveCount(0)
    await snapshot(page)
    await tagRoots(page)
    await canvasStop.focus()
    await page.keyboard.press('p')
    await expect(bar(page)).toBeVisible()
    await page.keyboard.press('p')
    await expect(bar(page)).toHaveCount(0)
    expect(allNew(await tagsOf(page)), 'the control: Preview in and out is a whole-page repaint').toBe(true)
    expect(await differs(page), 'the full repaint equals the keyed canvas, node for node').toBeNull()
    // and the one walk both paints take drops every design's comment (DW-159) — which no comparison between the two could see
    const whole = await commentsKept(page)
    expect(whole.drawn, 'the control: the long Home draws sections whose file opens with a comment').toBeGreaterThan(0)
    expect(whole.lost, 'no design\'s comment is on the canvas after the full repaint').toEqual([])
  })

  test('a pointed-at section the paint keeps stays pointed at — its outline and pill with it — and one the paint redraws is let go', async ({ page }) => {
    // the pointer resting on a section (synthesized, as R-175's stop does). A full repaint gave the browser a NEW node under
    // a resting pointer, and its own `pointerover` hovered it again; a KEPT node gets no such word, so the paint keeps the
    // hover itself — or the outline and the pill would vanish under a pointer that never moved (executed at 5.23a's Dev)
    await open(page)
    await selectRinged(page)
    const ringed = await selectedPlace(page)
    expect(ringed, 'a section above the ringed one to point at (`:nth-child` is 1-based, the place 0-based)').toBeGreaterThan(0)
    await pointAt(page, `#canvas > :nth-child(${ringed})`)
    const hoveredAt = () => canvasFrame(page).locator('#canvas').evaluate((c) => [...c.children].findIndex((el) => el.hasAttribute('data-inflozo-hover')))
    await expect.poll(hoveredAt, 'the control: the section above the ringed one is pointed at').toBe(ringed - 1)
    await expect(page.locator('[data-section-pill]')).toHaveCount(1)
    const n = await tagRoots(page)
    await page.locator('section[aria-label="Canvas"]').focus()
    await page.keyboard.press(']')
    await expect(counter(page)).toHaveText(/^2 of \d+$/)
    expect(await tagsOf(page), '`]` redrew the ringed section alone').toEqual(kept(n).toSpliced(ringed, 1, null))
    expect(await hoveredAt(), 'the pointed section was kept, and so is its hover').toBe(ringed - 1)
    await expect(page.locator('[data-section-pill]'), 'and its pill').toHaveCount(1)
    // …and the section the paint REDRAWS is let go, as every paint has let go a replaced root
    await pointAt(page, `#canvas > :nth-child(${ringed + 1})`)
    await expect.poll(hoveredAt, 'the control: the ringed section itself is pointed at').toBe(ringed)
    await page.locator('section[aria-label="Canvas"]').focus()
    await page.keyboard.press('[')
    await expect(counter(page)).toHaveText(/^1 of \d+$/)
    expect(await hoveredAt(), 'the pointed section was redrawn: its hover is let go').toBe(-1)
    await expect(page.locator('[data-section-pill]')).toHaveCount(0)
  })

  test('an inline editing session that changes nothing still has its section drawn fresh when it ends — every other root kept', async ({ page }) => {
    // THE SESSION WRITES ITS SECTION'S DOM ITSELF (`lib/inline.ts`), so its drawing is dropped when it starts, and the paint
    // that ends it draws the section fresh — even when the words are as they were, when the record's signature would still
    // match. Pinned here because the production walk was the only place it was read (review, 2026-09-28): without the drop
    // in `startEditing`, every automated gate stayed green. The session starts as the pointer starts it — a primary press on
    // a stamped element, the canvas document's own `pointerdown` and `mousedown` synthesized as R-175's hover is, never a
    // pointer API — and Esc's first rung ends it.
    await open(page)
    await selectRinged(page)
    const ringed = await selectedPlace(page)
    const n = await tagRoots(page)
    const started = await canvasFrame(page).locator('#canvas').evaluate((c, at) => {
      const root = c.children[at]
      for (const el of root.querySelectorAll('h1, h2, h3, h4, p, a, span, li')) {
        el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0, pointerType: 'mouse' }))
        el.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, button: 0 }))
        // …and the press is released, or the editor holds every repaint for a click that never comes
        el.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, button: 0 }))
        if (el.hasAttribute('data-inflozo-editing')) return el.tagName.toLowerCase()
      }
      return null
    }, ringed)
    expect(started, 'the control: a press on a stamped element of the ringed section starts a session').not.toBeNull()
    await page.keyboard.press('Escape')
    await expect(canvasFrame(page).locator('[data-inflozo-editing]'), 'Esc ends the session').toHaveCount(0)
    await expect.poll(async () => await tagsOf(page), 'the section the session wrote is drawn fresh; every other root is kept').toEqual(kept(n).toSpliced(ringed, 1, null))
  })

  test('DW-215: Remix re-rolls several sections, and ONE ⌘Z restores every one of them exactly — no other root is replaced', async ({ page }) => {
    await open(page)
    await snapshot(page)
    const n = await tagRoots(page)
    await page.locator('section[aria-label="Canvas"]').focus()
    await page.keyboard.press('Shift+R')
    await expect(remixDialog(page)).toBeVisible()
    await page.keyboard.press('Tab')
    await expect(page.locator('[data-remix-go]')).toBeFocused()
    await page.keyboard.press('Enter')
    await expect.poll(() => said(page)).toMatch(/^Remixed \d+ sections? on Home\.$/)
    const rolled = Number((await said(page)).match(/\d+/)[0])
    expect(rolled, 'SEVERAL sections re-rolled, or this is one ⌘Z for one section').toBeGreaterThan(1)
    const tags = await tagsOf(page)
    expect(tags.filter((t) => t === null), 'exactly the re-rolled sections are new').toHaveLength(rolled)
    expect(tags, 'every other root is the same node, in its place').toEqual(kept(n).map((i) => (tags[i] === null ? null : i)))
    await page.keyboard.press('ControlOrMeta+z')
    await expect.poll(() => differs(page), 'ONE ⌘Z puts the whole page back, node for node').toBeNull()
    expect(await tagsOf(page), 'and only the re-rolled sections were drawn again — no other root replaced').toEqual(tags)
  })

  test('every whole-page change repaints the whole page: a flip then an edit, View as, page 2, another canvas and a subject', async ({ page }) => {
    await open(page)
    const canvasStop = page.locator('section[aria-label="Canvas"]')
    const own = (await rows(page)).page
    // the mode: a flip is a re-stamp, and the edit after it paints the page in the other mode
    await tagRoots(page)
    await canvasStop.focus()
    await page.keyboard.press('.')
    await page.locator(`[data-layer-row="${own[0]}"]`).focus()
    await page.keyboard.press('Alt+ArrowDown')
    await expect.poll(async () => allNew(await tagsOf(page)), 'the mode').toBe(true)
    await page.keyboard.press('Alt+ArrowUp')
    await canvasStop.focus()
    await page.keyboard.press('.')
    // View as
    await tagRoots(page)
    await viewAs(page, 'free')
    await expect.poll(async () => allNew(await tagsOf(page)), 'View as').toBe(true)
    // page 2, and back
    await tagRoots(page)
    await toPageTwo(page)
    await expect.poll(async () => allNew(await tagsOf(page)), 'page 2').toBe(true)
    await tagRoots(page)
    await pageRow(page).locator('[role="radio"][aria-checked="true"]').focus()
    await page.keyboard.press('ArrowLeft')
    await expect(page.locator('iframe[title$="canvas"]')).toHaveAttribute('data-page', '1')
    await expect.poll(async () => allNew(await tagsOf(page)), 'page 1 again').toBe(true)
    // another canvas: Template ▾ → Post
    await tagRoots(page)
    await page.locator('#editor-template').focus()
    await page.keyboard.press('Enter')
    await expect(page.locator('[data-canvas="home"]')).toBeFocused()
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Enter')
    await expect(page.locator('iframe[title$="canvas"]')).toHaveAttribute('data-painted', 'post')
    await expect.poll(async () => allNew(await tagsOf(page)), 'another canvas').toBe(true)
    // a subject: D5e's next row
    await tagRoots(page)
    await page.locator('#editor-source').focus()
    await page.keyboard.press('Enter')
    await page.waitForFunction(() => [...document.querySelectorAll(':popover-open')].some((p) => p.contains(document.activeElement)))
    const current = await page.evaluate(() => document.querySelector('#editor-source-menu [data-subject-row][aria-current="true"]')?.getAttribute('data-subject-row') ?? null)
    for (let guard = 0; guard < 12; guard++) {
      const on = await page.evaluate(() => document.activeElement?.getAttribute('data-subject-row') ?? null)
      if (on !== null && on !== current) break
      await page.keyboard.press('ArrowDown')
    }
    await page.keyboard.press('Enter')
    await expect.poll(async () => allNew(await tagsOf(page)), 'a subject').toBe(true)
  })

  test('a source chosen repaints the whole page', async ({ page }) => {
    // the linked harness site (it never answers, so the page is the sample either way), then Sample content — this
    // header replaces the long Home's, which a source does not need
    await openSurfaces(page)
    await tagRoots(page)
    await page.locator('#editor-source').focus()
    await page.keyboard.press('Enter')
    await page.locator('#editor-source-menu:popover-open').waitFor()
    for (let n = 0; n < 8 && (await page.evaluate(() => document.activeElement?.getAttribute('data-source-row'))) !== 'sample'; n++) await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Enter')
    await expect(page.locator('iframe[title$="canvas"]')).toHaveAttribute('data-source', 'sample')
    await expect.poll(async () => allNew(await tagsOf(page)), 'a source').toBe(true)
  })

  test('a read that lands repaints the whole page: a background revalidation lands, and the next paint draws every section fresh with what it read', async ({ page }) => {
    // the page's clock is the test's to move, so the minute a read stays fresh can pass without waiting for it
    await page.clock.install()
    // the long Home, and the linked harness site — which answers here (`answeringSite`), so reads really land
    await page.setExtraHTTPHeaders({ 'x-inflozo-harness-home': String(LONG_HOME), 'x-inflozo-harness-site': 'surfaces' })
    const site = await answeringSite(page)
    await open(page)
    const shows = (words) => canvasFrame(page).locator('#canvas').evaluate((c, w) => c.textContent.includes(w), words)
    // THE CONTROL: the page is drawn from the site's reads, not the sample — or nothing below has landed at all
    await expect(page.locator('iframe[title$="canvas"]')).toHaveAttribute('data-source', 'site')
    expect(await shows(site.newest), "the control: the site's newest post is on the page").toBe(true)
    // and on the site's content a move still moves one section: while nothing lands, every drawing is kept
    const [, second] = (await rows(page)).page
    await select(page, second)
    const at = await selectedPlace(page)
    let n = await tagRoots(page)
    await page.locator(`[data-layer-row="${second}"]`).focus()
    await page.keyboard.press('Alt+ArrowDown')
    await expect.poll(async () => (await rows(page)).page.indexOf(second)).toBe(2)
    expect(await tagsOf(page), 'nothing landed: ⌥↓ keeps every root and moves one').toEqual(swapped(n, at))
    // THE LANDING: the site retitles its newest post, the reads in hand go stale, and the Picker's cards ask for their rows
    // — served from memory at once and revalidated in the background, which never paints by itself (`lib/live-client.ts`)
    site.revise()
    const asked = site.finished()
    await page.clock.setSystemTime(Date.now() + LIVE.FRESH_MS + 1000)
    await page.locator('section[aria-label="Canvas"]').focus()
    await page.keyboard.press('ControlOrMeta+k')
    await expect(picker(page)).toBeVisible()
    await expect.poll(site.finished, 'the Picker revalidated the reads it shares with the page').toBeGreaterThan(asked)
    // the answers are in the page; a moment more and the store has written them (a few microtasks after each arrives)
    await page.waitForTimeout(500)
    await page.keyboard.press('Escape')
    await expect(picker(page)).toHaveCount(0)
    expect(await shows(site.revised), 'a read landing in the background paints nothing by itself').toBe(false)
    // THE NEXT PAINT — an edit that moves one section back — redraws the whole page, and shows what landed
    n = await tagRoots(page)
    await page.locator(`[data-layer-row="${second}"]`).focus()
    await page.keyboard.press('Alt+ArrowUp')
    await expect.poll(async () => (await rows(page)).page.indexOf(second)).toBe(1)
    expect(allNew(await tagsOf(page)), 'a read landed since the last paint: the next one repaints the whole page').toBe(true)
    expect(await shows(site.revised), 'and the page shows what landed').toBe(true)
  })

  test('the Paywall keeps its own page write: written whole on every paint, none of its nodes kept', async ({ page }) => {
    await openPaywall(page)
    await tagRoots(page)
    await page.locator('[data-design-tile][tabindex="0"]').focus()
    await page.keyboard.press('Enter')
    await expect(page.locator('#editor-panel-position')).toHaveText(/^1 \/ \d+$/)
    await expect.poll(async () => allNew(await tagsOf(page)), 'the Paywall surface').toBe(true)
  })
})

/* ── Story 5.23b — THE PANELS REDRAW ONLY WHAT CHANGED, AND THE CANVAS COMES FIRST (R-208, R-210) ─────────────────────
   On the long Home each part that redraws only what touched it carries React's own `<Profiler>`, whose callback counts its
   commits by id in `window.__inflozoRenders` in the gate's development build (`lib/renders.ts`'s `counted`; production
   never writes). So "a gesture redraws its own parts and no other" is read off the page: the counts are emptied before a
   gesture and read after its own end — which, since R-210, is a frame after the canvas for any change to a section, so
   each stop waits for the panel to settle first. The parts: a Layers row (`layers-row`), a rail row (`rail-row`), the
   Controls panel's Design block (`design`) and its settings (`settings`), the canvas chrome (`chrome`) and the pill
   (`pill`). A drag is pointer-only, so its counts are the story's scratch pointer probe, never this file's.

   Then R-210's two guarantees, each driven in ONE TASK so no frame can fall between: a press on the settings panel still
   drawn for the design just replaced writes nothing, and an urgent render landing between two edits loses neither. */

/** Every part's commits since the last `resetRenders`, by its `<Profiler>` id — a part that did not render is absent. */
const renders = (page) => page.evaluate(() => ({ ...(window.__inflozoRenders ?? {}) }))
const resetRenders = (page) => page.evaluate(() => { window.__inflozoRenders = {} })
/** DW-292 — RENDERS SETTLED, the condition a render count means, never a fixed moment. The Design block's tiles commit
 *  LATE inside `<Profiler id="design">`: each preview frame loads, paints and re-renders its card on its own time, so after
 *  `panelsSettle`'s two frames and 150 ms a tile the SELECTION started could still land after `resetRenders` and be
 *  counted as the gesture's — red on CI on unchanged code (5.24a's push), and 2 runs in 4 on a warm server here. So first
 *  every Design-block tile on screen has its frame drawn, then the counts hold still for three frame-plus-50 ms ticks. */
const rendersSettle = (page) =>
  page.evaluate(async () => {
    const tick = () => new Promise((done) => requestAnimationFrame(() => setTimeout(done, 50)))
    const by = Date.now() + 15000
    const onScreen = (el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight }
    // a tile's frame is drawn once `SectionPreview` has measured its section: until then it is `visibility: hidden`
    const tilesDrawn = () => [...document.querySelectorAll('#editor-design [data-design-tile]')].filter(onScreen)
      .every((tile) => { const frame = tile.parentElement?.querySelector('iframe'); return !!frame && frame.style.visibility !== 'hidden' })
    while (!tilesDrawn()) {
      if (Date.now() > by) throw new Error('the Design block\'s tiles never all drew')
      await tick()
    }
    let last = JSON.stringify(window.__inflozoRenders ?? {})
    for (let still = 0; still < 3;) {
      if (Date.now() > by) throw new Error('the editor never stopped rendering')
      await tick()
      const now = JSON.stringify(window.__inflozoRenders ?? {})
      still = now === last ? still + 1 : 0
      last = now
    }
  })
/** The root at a place among the canvas's sections, as `pointAt` takes it (`:nth-child` is 1-based, the place 0-based). */
const rootAt = (place) => `#canvas > :nth-child(${place + 1})`

test.describe('Story 5.23b — the panels redraw only what changed, on the long Home', () => {
  test.beforeEach(async ({ page }) => {
    await page.setExtraHTTPHeaders({ 'x-inflozo-harness-home': String(LONG_HOME) })
  })

  test('a hover redraws at most the two Layers rows whose wash changed, and the chrome — the Controls panel does not', async ({ page }) => {
    await open(page)
    const own = (await rows(page)).page
    expect(own, 'the harness built the long Home').toHaveLength(LONG_HOME)
    // a section selected, so a Controls panel is drawn that the hover must leave alone
    await select(page, own[1])
    const at = await selectedPlace(page)
    await rendersSettle(page)
    await resetRenders(page)
    await pointAt(page, rootAt(at + 1))
    await expect(page.locator('[data-section-pill]'), 'the control: the section is pointed at').toHaveCount(1)
    await expect(page.locator('[data-layer-row].bg-coral-wash'), 'and its Layers row carries the wash').toHaveCount(1)
    await rendersSettle(page)
    const drawn = await renders(page)
    expect(drawn['layers-row'] ?? 0, 'at most the two rows whose wash changed').toBeLessThanOrEqual(2)
    expect(drawn['layers-row'] ?? 0, 'the pointed row itself').toBeGreaterThanOrEqual(1)
    expect(drawn['chrome'] ?? 0, 'the chrome draws the hover').toBeGreaterThanOrEqual(1)
    expect(drawn['settings'] ?? 0, 'the Controls panel does not redraw').toBe(0)
    expect(drawn['design'] ?? 0, 'nor its Design block').toBe(0)
  })

  test('a selection redraws the two rows whose selection changed, the Controls panel and the chrome', async ({ page }) => {
    await open(page)
    const own = (await rows(page)).page
    await select(page, own[1])
    await rendersSettle(page)
    await resetRenders(page)
    await select(page, own[2])
    await rendersSettle(page)
    const drawn = await renders(page)
    expect(drawn['layers-row'] ?? 0, 'the two rows whose selection changed, and no other').toBeLessThanOrEqual(2)
    expect(drawn['layers-row'] ?? 0, 'the newly chosen row').toBeGreaterThanOrEqual(1)
    expect(drawn['settings'] ?? 0, 'the Controls panel draws the new section').toBeGreaterThanOrEqual(1)
    expect(drawn['chrome'] ?? 0, 'the chrome draws the new selection').toBeGreaterThanOrEqual(1)
  })

  test('a control change redraws the Controls panel in the same frame (FR-F4) and no Layers row', async ({ page }) => {
    await open(page)
    await selectRinged(page)
    const setting = await styleSetting(page)
    const was = await setting.checked()
    await setting.stop.focus()
    await rendersSettle(page)
    await resetRenders(page)
    // the render that commits the change shows it: read after the press with no frame in between, only the microtasks
    // React flushes a key's own update in
    const shown = await page.evaluate(async () => {
      const radio = document.activeElement
      radio.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }))
      for (let n = 0; n < 3; n++) await Promise.resolve()
      return [...radio.closest('[role="radiogroup"]').querySelectorAll('[role="radio"]')].findIndex((r) => r.getAttribute('aria-checked') === 'true')
    })
    expect(shown, 'FR-F4: the panel shows the change in the render that commits it').not.toBe(was)
    await rendersSettle(page)
    const drawn = await renders(page)
    expect(drawn['settings'] ?? 0, 'the Controls panel redraws').toBeGreaterThanOrEqual(1)
    expect(drawn['layers-row'] ?? 0, 'no Layers row').toBe(0)
  })

  test('⌥↓ on the selected row redraws at most the two rows that swapped — the Controls panel does not', async ({ page }) => {
    await open(page)
    const own = (await rows(page)).page
    const fourth = own[3]
    await select(page, fourth)
    await rendersSettle(page)
    await resetRenders(page)
    await page.locator(`[data-layer-row="${fourth}"]`).focus()
    await page.keyboard.press('Alt+ArrowDown')
    await expect.poll(async () => (await rows(page)).page.indexOf(fourth)).toBe(4)
    await rendersSettle(page)
    const drawn = await renders(page)
    expect(drawn['layers-row'] ?? 0, 'at most the two rows that swapped').toBeLessThanOrEqual(2)
    expect(drawn['settings'] ?? 0, 'the Controls panel does not redraw').toBe(0)
    expect(drawn['design'] ?? 0, 'nor its Design block').toBe(0)
  })

  test('`]` on the ringed section redraws the Controls panel and at most its own row — no other row', async ({ page }) => {
    await open(page)
    await selectRinged(page)
    await rendersSettle(page)
    await resetRenders(page)
    await page.locator('section[aria-label="Canvas"]').focus()
    await page.keyboard.press(']')
    await expect(counter(page)).toHaveText(/^2 of \d+$/)
    await rendersSettle(page)
    const drawn = await renders(page)
    expect(drawn['settings'] ?? 0, 'the Controls panel draws the new design').toBeGreaterThanOrEqual(1)
    expect(drawn['layers-row'] ?? 0, 'at most the section\'s own row').toBeLessThanOrEqual(1)
  })

  test('the rail at 1100: a hover redraws no rail row, and a selection redraws its two', async ({ page }) => {
    await page.setViewportSize({ width: 1100, height: 900 })
    await openCompact(page)
    const own = (await rows(page)).page
    await expect(page.locator('[data-icon-rail]'), 'the control: below 1280 the rail stands where Layers did').toBeVisible()
    // a first selection from the rail, so the second changes two rows; its overlay closed again, the selection kept
    await page.locator(`[data-rail-row="${own[1]}"]`).focus()
    await page.keyboard.press('Enter')
    await expect(page.locator(`[data-rail-row="${own[1]}"]`)).toHaveAttribute('aria-current', 'true')
    await page.keyboard.press('Escape')
    await expect(page.locator('#editor-controls')).toBeHidden()
    const at = await selectedPlace(page)
    await rendersSettle(page)
    await resetRenders(page)
    await pointAt(page, rootAt(at + 1))
    await expect(page.locator('[data-section-pill]'), 'the control: the section is pointed at').toHaveCount(1)
    await rendersSettle(page)
    expect((await renders(page))['rail-row'] ?? 0, 'the hover redraws no rail row').toBe(0)
    await resetRenders(page)
    await page.locator(`[data-rail-row="${own[2]}"]`).focus()
    await page.keyboard.press('Enter')
    await expect(page.locator(`[data-rail-row="${own[2]}"]`)).toHaveAttribute('aria-current', 'true')
    await rendersSettle(page)
    const drawn = (await renders(page))['rail-row'] ?? 0
    expect(drawn, 'the selection redraws its two rail rows').toBeLessThanOrEqual(2)
    expect(drawn, 'the newly chosen one').toBeGreaterThanOrEqual(1)
  })

  test('R-210: a press on the settings panel still drawn for the design just replaced writes nothing — the section keeps the new design\'s values', async ({ page }) => {
    await open(page)
    await selectRinged(page)
    // Image position: the first design and the second share it, so the second CARRIES the first's value (FR-D19) — a
    // write from the old panel would carry the pressed value instead
    const layout = page.locator('#editor-controls button[id$="-group-layout"]')
    if ((await layout.getAttribute('aria-expanded')) !== 'true') {
      await layout.focus()
      await page.keyboard.press('Enter')
    }
    await expect(imageRow(page), 'the first design declares Image position').toHaveCount(1)
    // a value STORED on the first design, so the second carries it (a default is not carried: each design has its own)
    const initial = await imageValue(page)
    await imageRow(page).locator('[role="radio"][tabindex="0"]').focus()
    await page.keyboard.press('ArrowRight')
    await expect.poll(() => imageValue(page), 'the control: the first press is written').not.toBe(initial)
    const was = await imageValue(page)
    await imageRow(page).locator('[role="radio"][tabindex="0"]').focus()
    // ONE TASK: `]` swaps the design, and the arrow presses the radio the panel still draws for the design just replaced
    // (a key synthesized in the page: the editor's own listeners hear it exactly as a key, and no pointer is involved)
    const drawnFor = await page.evaluate(() => {
      const press = (target, key) => target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }))
      press(document.querySelector('section[aria-label="Canvas"]'), ']')
      const shown = document.querySelector('#editor-design-count')?.textContent?.trim()
      press(document.activeElement, 'ArrowRight')
      return shown
    })
    expect(drawnFor, 'the control: the arrow was pressed on the panel drawn for the first design').toMatch(/^1 of \d+$/)
    await expect(counter(page)).toHaveText(/^2 of \d+$/)
    await expect(imageRow(page), 'the second design shares Image position').toHaveCount(1)
    expect(await imageValue(page), 'nothing was written from the old panel: the second design carries the value as it was').toBe(was)
    // …and a press on the panel as it is drawn now IS written — the stop can see a write
    await imageRow(page).locator('[role="radio"][tabindex="0"]').focus()
    await page.keyboard.press('ArrowRight')
    await expect.poll(() => imageValue(page), 'the control: a press on the current panel lands').not.toBe(was)
  })

  test('R-210: a key after a section operation never lands before it, and neither edit is lost — `]`, a device key, then Space on another row', async ({ page }) => {
    await open(page)
    await selectRinged(page)
    const other = (await rows(page)).page[1]
    const n = await tagRoots(page)
    await page.locator('section[aria-label="Canvas"]').focus()
    // `]` paints the canvas in its own task and holds what it hands React for the next (`lib/renders.ts`'s `canvasFirst`).
    // The press's task ends — a microtask, as between two keys — and `2`'s device, an URGENT update, reaches React before
    // that next task: it must hand the design change over FIRST, so its render shows both. Then Space hides another
    // section, and the editor must make that second edit against the newest doc.
    const between = await page.evaluate(async (row) => {
      const press = (target, key) => target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }))
      const settle = async () => { for (let k = 0; k < 3; k++) await Promise.resolve() }
      const counterNow = () => document.querySelector('#editor-design-count')?.textContent?.trim() ?? null
      const stage = document.querySelector('section[aria-label="Canvas"]')
      const canvas = document.querySelector('iframe[title$="canvas"]').contentDocument.getElementById('canvas')
      const ringed = canvas.querySelector(':scope > [data-inflozo-selected]')
      press(stage, ']')
      // CANVAS FIRST: the ringed section's drawing is replaced in the key's own task, before any render
      const canvasFirst = ringed !== null && !ringed.isConnected && canvas.querySelector(':scope > [data-inflozo-selected]') !== null
      await settle()
      const held = counterNow()
      press(stage, '2')
      await settle()
      const seen = {
        canvasFirst,
        held,
        device: document.querySelector('#editor-device [role="radio"][aria-checked="true"]')?.getAttribute('data-device') ?? null,
        counter: counterNow(),
      }
      press(document.querySelector(`[data-layer-row="${row}"]`), ' ')
      return seen
    }, other)
    expect(between.canvasFirst, 'R-210: `]` redrew the canvas in its own task').toBe(true)
    expect(between.held, 'R-210: …and its panel waits for the next task').toMatch(/^1 of \d+$/)
    expect(between.device, "the device key's urgent render landed").toBe('tablet')
    expect(between.counter, 'and it handed the design change over first — nothing set later lands before it').toMatch(/^2 of \d+$/)
    // BOTH edits are in the doc: the ringed section on its second design, and the other section hidden
    await expect(counter(page), 'the design change was not lost').toHaveText(/^2 of \d+$/)
    await expect.poll(async () => (await tagsOf(page)).length, 'the hide was not lost').toBe(n - 1)
    await expect(page.locator(`[data-layer-row="${other}"] [popover] button`).first(), 'its row offers Show').toHaveText('Show')
    // and one ⌘Z each takes them back in order: the hide, then the design
    await page.locator('section[aria-label="Canvas"]').focus()
    await page.keyboard.press('ControlOrMeta+z')
    await expect.poll(async () => (await tagsOf(page)).length).toBe(n)
    // ⌘Z is the other door (`restore`): the canvas takes the design back in the key's own task, and the panel still reads
    // the design it undoes once the key's own microtasks have run — an urgent update would have drawn it there
    const undone = await page.evaluate(async () => {
      const canvas = document.querySelector('iframe[title$="canvas"]').contentDocument.getElementById('canvas')
      const ringed = canvas.querySelector(':scope > [data-inflozo-selected]')
      document.querySelector('section[aria-label="Canvas"]').dispatchEvent(new KeyboardEvent('keydown', { key: 'z', ctrlKey: true, bubbles: true, cancelable: true }))
      const canvasFirst = ringed !== null && !ringed.isConnected
      for (let k = 0; k < 3; k++) await Promise.resolve()
      return { canvasFirst, counter: document.querySelector('#editor-design-count')?.textContent?.trim() ?? null }
    })
    expect(undone.canvasFirst, 'R-210: ⌘Z redrew the canvas in its own task').toBe(true)
    expect(undone.counter, 'R-210: …and the panel follows a frame later').toMatch(/^2 of \d+$/)
    await expect(counter(page)).toHaveText(/^1 of \d+$/)
  })

  test('R-210: a press on the settings panel still drawn with the values an undo took back writes nothing — the undo stands', async ({ page }) => {
    // The same section on the same design, but the panel a frame behind holds the values ⌘Z just undid; a press there
    // hands up the OLD state whole with one value changed, and writing it would put the undone value back. The guard
    // compares what the panel drew with what the canvas holds (review, 2026-09-28). Background has five values, so the
    // stale press lands on a THIRD one — with two, the arrow from the undone value would wrap back to the value in force.
    await open(page)
    await selectRinged(page)
    const style = page.locator('#editor-controls button[id$="-group-style"]')
    if ((await style.getAttribute('aria-expanded')) !== 'true') {
      await style.focus()
      await page.keyboard.press('Enter')
    }
    const bg = page.locator('#editor-controls [id$="-control-bg"]')
    const bgValue = () => bg.locator('[role="radio"][aria-checked="true"]').innerText()
    await expect(bg).toHaveCount(1)
    const initial = await bgValue()
    await bg.locator('[role="radio"][tabindex="0"]').focus()
    await page.keyboard.press('ArrowRight')
    await expect.poll(bgValue, 'the control: the first press is written').not.toBe(initial)
    const second = await bgValue()
    await bg.locator('[role="radio"][tabindex="0"]').focus()
    // ONE TASK: ⌘Z takes the value back on the canvas, and the arrow presses the radio the panel still draws with the
    // value just undone
    const undone = await page.evaluate(async () => {
      const press = (target, key, init = {}) => target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init }))
      const radio = document.activeElement
      press(document.querySelector('section[aria-label="Canvas"]'), 'z', { ctrlKey: true })
      for (let k = 0; k < 3; k++) await Promise.resolve()
      const shown = document.querySelector('#editor-controls [id$="-control-bg"] [role="radio"][aria-checked="true"]')?.textContent?.trim()
      press(radio, 'ArrowRight')
      return shown
    })
    expect(undone, 'the control: the arrow was pressed on the panel still showing the value undone').toBe(second)
    await panelsSettle(page)
    await expect.poll(bgValue, 'nothing was written from the old panel: the undo stands').toBe(initial)
    // …and a press on the panel as it is drawn now IS written
    await bg.locator('[role="radio"][tabindex="0"]').focus()
    await page.keyboard.press('ArrowRight')
    await expect.poll(bgValue, 'the control: a press on the current panel lands').toBe(second)
  })

  test('R-210: a second key on a row still a frame behind is made against the newest doc — two ⌥↓ move two places, two Space show again', async ({ page }) => {
    // The Layers rows follow a section operation a task later (the hand-over), so a row's `at` and `hidden` can be a
    // frame behind the doc when the next key lands — a key repeat, or a quick double press. `on.move` re-bases the
    // displacement on where the section IS, and `onToggleHidden` reads `hidden` from the newest doc; each key here is
    // dispatched in one task with only microtasks between, before any row could land (review, 2026-09-28).
    await open(page)
    const own = (await rows(page)).page
    const fourth = own[3]
    const n = await tagRoots(page)
    await select(page, fourth)
    await panelsSettle(page)
    await page.evaluate(async (row) => {
      const press = (key, init = {}) => document.querySelector(`[data-layer-row="${row}"]`).dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init }))
      const settle = async () => { for (let k = 0; k < 3; k++) await Promise.resolve() }
      press('ArrowDown', { altKey: true })
      await settle()
      press('ArrowDown', { altKey: true })
    }, fourth)
    await expect.poll(async () => (await rows(page)).page.indexOf(fourth), 'two ⌥↓ in one task move the section two places, not one').toBe(5)
    await panelsSettle(page)
    await page.evaluate(async (row) => {
      const press = (key) => document.querySelector(`[data-layer-row="${row}"]`).dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }))
      press(' ')
      for (let k = 0; k < 3; k++) await Promise.resolve()
      press(' ')
    }, fourth)
    await panelsSettle(page)
    await expect.poll(async () => (await tagsOf(page)).length, 'the second Space shows what the first hid').toBe(n)
    await expect(page.locator(`[data-layer-row="${fourth}"] [popover] button`).first(), 'its row offers Hide again').toHaveText('Hide')
  })

  test('R-210: a server call in flight never holds the panels — the rows land while the site is still being re-read, and while the looked-at record is still being written', async ({ page }) => {
    // Next's server actions are router transitions, and React renders every pending transition together: a section
    // operation handed to React as one waited for whatever server call was in flight (the deployed walk's step 94 found it;
    // Layers 2.2 s and 3.8 s behind the canvas on the harness with each answer held 2 s). Here every server action is held
    // until the stop lets it go, as a slow production round trip would hold it.
    let holding = false
    const waiting = []
    let finished = 0
    const isAction = (request) => request.method() === 'POST' && request.headers()['next-action'] !== undefined
    await onActionAnswer(page, () => finished++)
    await page.route('**/app/harness/editor**', async (route) => {
      if (holding && isAction(route.request())) await new Promise((go) => waiting.push(go))
      await route.continue()
    })
    const letGo = () => {
      holding = false
      for (const go of waiting.splice(0)) go()
    }
    // (a) the linked harness site: opening the editor re-reads it (`recheck`), and that read is held
    holding = true
    await openSurfaces(page)
    await expect.poll(() => waiting.length, 'the control: the opening re-read of the linked site is in flight, held').toBeGreaterThan(0)
    const own = (await rows(page)).page
    await page.locator(`[data-layer-row="${own[0]}"]`).focus()
    await page.keyboard.press('Alt+ArrowDown')
    await expect.poll(async () => (await rows(page)).page[1], 'the moved row lands while that read is still held').toBe(own[0])
    expect(waiting.length, '…and it still is').toBeGreaterThan(0)
    letGo()
    // (b) R-167: two other visitors looked at, their writes through; then an edit that makes them unviewed again sends the
    // record in the SAME task as the section operation — and that write is held
    await expect.poll(() => finished, 'the re-read answered').toBeGreaterThan(0)
    for (const visitor of ['free', 'paid']) {
      const done = finished
      await page.locator('#editor-view-as').focus()
      await page.keyboard.press('Enter')
      await expect(page.locator('#editor-view-as-menu [aria-current="true"]')).toBeFocused()
      await page.locator(`#editor-view-as-menu [data-visitor="${visitor}"]`).focus()
      await page.keyboard.press('Enter')
      await expect(page.locator('#editor-view-as-menu')).toBeHidden()
      await expect.poll(() => finished, `the record of ${visitor} written`).toBeGreaterThan(done)
    }
    const gone = (await rows(page)).page[0]
    await select(page, gone)
    holding = true
    await page.keyboard.press('Delete')
    await expect.poll(async () => (await rows(page)).page.includes(gone), 'the deleted row goes while the record is still being written').toBe(false)
    expect(waiting.length, 'the control: the write the Delete sent is held').toBeGreaterThan(0)
    letGo()
  })

  test('the chrome\'s layer follows a control\'s restamp in place — On scroll → Static moves the selected box from the fixed layer to the scrolling one', async ({ page }) => {
    // Story 5.21's rule: a stuck root's chrome is drawn in the viewport's layer, any other in the page's. The chrome is a
    // `memo` part since 5.23b and asks `pinned` only when it renders, so a control change that restamps the root WITHOUT a
    // new node must make it ask again — the deployed walk's step 12 found it missing. (A flip restamps in place too, but no
    // mode-scoped control can move a root today: they are colours, so there is nothing a flip could be driven with here.)
    const canvas = await open(page)
    const header = (await rows(page)).site[0]
    await select(page, header)
    await openEveryGroup(page)
    const onScroll = page.locator('#editor-controls [id$="-control-on-scroll"]')
    await expect(onScroll, 'the header carries On scroll').toHaveCount(1)
    const checked = onScroll.locator('[role="radio"][aria-checked="true"]')
    /** the value chosen from the keyboard, one arrow at a time — each press a control change, as a customer's is */
    const setOnScroll = async (words) => {
      const all = await onScroll.locator('[role="radio"]').allInnerTexts()
      const want = all.indexOf(words)
      expect(want, `On scroll offers ${words}`).toBeGreaterThan(-1)
      for (let n = 0; n < all.length; n++) {
        const at = all.indexOf(await checked.innerText())
        if (at === want) break
        await checked.focus()
        await page.keyboard.press(at < want ? 'ArrowRight' : 'ArrowLeft')
      }
      await expect(checked).toHaveText(words)
    }
    const hostOfSelected = () =>
      canvas.locator('body').evaluate((body) =>
        [...body.ownerDocument.querySelectorAll('[data-inflozo-chrome]')].find((h) => h.shadowRoot?.querySelector('[data-chrome="selected"]'))?.getAttribute('data-inflozo-chrome') ?? null)
    await setOnScroll('Shrink')
    // scrolled, the sticky header is STUCK and its box is drawn in the viewport's layer — the control
    await canvas.locator('body').evaluate((body) => body.ownerDocument.scrollingElement.scrollTo(0, 700))
    await expect.poll(hostOfSelected, 'the control: scrolled, the stuck header\'s box is in the fixed layer').toBe('view')
    // the control change restamps the root in place: Static scrolls with the page, and so does its box
    await setOnScroll('Static')
    await expect(canvas.locator('[data-on-scroll]').first()).toHaveAttribute('data-on-scroll', 'static')
    await expect.poll(hostOfSelected, 'a control change: Static moves the box to the scrolling layer').toBe('page')
    // …and back: Sticky, still scrolled, sticks again and its box returns to the fixed layer
    await setOnScroll('Sticky')
    await expect.poll(hostOfSelected, 'Sticky moves it back to the fixed layer').toBe('view')
  })
})

// ── Story 5.24b (DW-91): the app's error page, on a screen ─────────────────────────────────────────────────────────

test('Story 5.24b (DW-91) — the app\'s error page names its tab "Something went wrong · Inflozo", over its own heading', async ({ page }) => {
  // `/app/harness/error` throws on purpose and exists only under INFLOZO_HARNESS=1 (R-146), so what draws is
  // `app/(app)/app/error.tsx`, the boundary for the whole `/app` segment. The boundary REPLACES the document and no
  // `metadata` export runs for it, so the tab's words are the boundary's own effect: delete that line and this is red
  // (executed at 5.24b's Dev). Story 3.9 fixed the title and checked it once, by hand, on a build nobody starts.
  await page.goto('/app/harness/error')
  await expect(page.getByRole('heading', { level: 1, name: 'We couldn’t show that just now.' })).toBeVisible()
  await expect(page).toHaveTitle('Something went wrong · Inflozo')
})

// ── Story 5.24e — the sweep: the editor ───────────────────────────────────────────────────────────────────────────

const JOURNAL = await import(new URL('../../apps/web/lib/journal.ts', import.meta.url).href)
const LOCK = await import(new URL('../../apps/web/lib/lock.ts', import.meta.url).href)
/** the harness's project, whose id names the lock's channel and this browser's records */
const HARNESS_PROJECT_ID = '00000000-0000-4000-8000-000000000009'
const saveState = (page) => page.locator('#editor-save-state [role="status"]')
const SUBJECT_WORDS = await import(new URL('../../apps/web/lib/preview-subject.ts', import.meta.url).href)
const EDITOR_WORDS = await import(new URL('../../apps/web/lib/editor.ts', import.meta.url).href)

test('R-213 (Story 5.24e): a save refused for sign-in says Signed out with a Sign in link and no Retry now, keeps trying on its backoff, and lands at once on a visit back — a dropped connection and a 502 stay Retrying; R-275 (Story 7.18c): a 404 is Can\'t sync gone with Go to Projects, a 400 and a 422 Can\'t sync change, the backoff stopped, and an Undo in change is sent at once', async ({ page, context }) => {
  await open(page)
  const { page: own } = await rows(page)
  // the sync route, answered here: dropped, a status, or the write landing — every request written down with its moment
  let answer = 'drop'
  const sent = []
  await page.route('**/sync', (route) => {
    sent.push({ at: Date.now(), answer })
    return answer === 'drop' ? route.abort()
      : answer === 'landed' ? route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ applied: true, revision: 1 }) })
      : route.fulfill({ status: answer, body: 'refused' })
  })
  await select(page, own[0])
  await page.keyboard.press('ControlOrMeta+d')
  await expect(saveState(page)).toHaveText('Saved on this device')
  // the stop's own control: a dropped connection is Retrying, and B6 says the connection
  await page.locator('section[aria-label="Canvas"]').focus()
  await page.keyboard.press('ControlOrMeta+s')
  await expect(saveState(page)).toHaveText('Retrying')
  await expect(page.locator('#editor-retrying')).toContainText('when the connection returns')
  // R-213: the session has ended — the sixth state, R-213's sentence, the Sign in link, and no Retry now
  answer = 401
  await page.locator('#editor-retry-now').focus()
  await page.keyboard.press('Enter')
  await expect(saveState(page)).toHaveText(JOURNAL.SIGNED_OUT_COPY.title)
  await expect(page.locator('#editor-signed-out')).toContainText(JOURNAL.SIGNED_OUT_COPY.held)
  await expect(page.locator('#editor-retry-now'), 'no Retry now: it could only meet the same 401').toHaveCount(0)
  // …and the backoff keeps trying underneath, with no visit back: a further request, answered 401 again, still Signed out
  const tried = sent.length
  await expect.poll(() => sent.length, { message: 'the backoff tries again while Signed out', timeout: (JOURNAL.BACKOFF_S[0] + 3) * 1000 }).toBeGreaterThan(tried)
  await expect(saveState(page)).toHaveText(JOURNAL.SIGNED_OUT_COPY.title)
  const signIn = page.locator('#editor-sign-in')
  await expect(signIn).toHaveText(JOURNAL.SIGNED_OUT_COPY.signIn)
  await expect(signIn).toHaveAttribute('target', '_blank')
  expect(await signIn.getAttribute('href')).toMatch(/\/sign-in$/)
  // Enter on it opens the sign-in page in a new tab, and this tab — which may hold the only copy — stays where it is
  const where = page.url()
  const tab = context.waitForEvent('page')
  await signIn.focus()
  await page.keyboard.press('Enter')
  await (await tab).close()
  expect(page.url()).toBe(where)
  // signed in elsewhere: coming back to this tab tries AT ONCE — Synced well inside the next backoff, from exactly one
  // request after the visit back
  answer = 'landed'
  const back = Date.now()
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
  await expect(saveState(page)).toHaveText('Synced', { timeout: 1500 })
  expect(Date.now() - back, 'well inside the backoff: the visit back sent it, not the clock').toBeLessThan(1500)
  expect(sent.filter((r) => r.at >= back).length, 'exactly one request after the visit back').toBe(1)
  await expect(page.locator('#editor-signed-out')).toHaveCount(0)
  // R-275 (Story 7.18c, DW-304): a refusal NO retry can cure — the route's 404 (deleted, or another account's), 400 or 422 —
  // is Can't sync, its sentence by cause, and the backoff STOPS. A 502 is the control: the server failing, which will pass,
  // stays Retrying. Each refusal is followed by a silence longer than the backoff's first wait (no `/sync` at all)
  await select(page, own[0])
  await page.keyboard.press('ControlOrMeta+d')
  const refused = page.locator('#editor-refused')
  for (const [status, why] of [[502, null], [404, 'gone'], [400, 'change'], [422, 'change']]) {
    answer = status
    const answered = page.waitForResponse((r) => new URL(r.url()).pathname.endsWith('/sync') && r.status() === status)
    await page.locator('section[aria-label="Canvas"]').focus()
    await page.keyboard.press('ControlOrMeta+s')
    await answered
    await expect(page.locator('#editor-signed-out'), `${status} is never Signed out`).toHaveCount(0)
    if (why === null) {
      await expect(saveState(page), `${status} is Retrying — the control`).toHaveText('Retrying')
      await expect(refused, `${status} is no refusal for good`).toHaveCount(0)
      continue
    }
    await expect(saveState(page), `${status} is Can't sync`).toHaveText(JOURNAL.REFUSED_COPY.title)
    await expect(refused).toContainText(JOURNAL.REFUSED_COPY.title)
    await expect(refused, `${status}: its cause's sentence`).toContainText(JOURNAL.REFUSED_COPY[why])
    await expect(refused, 'nothing promises a connection that will return').not.toContainText('when the connection returns')
    await expect(page.locator('#editor-retrying')).toHaveCount(0)
    await expect(page.locator('#editor-retry-now'), 'no Retry now: it could only meet the same refusal').toHaveCount(0)
    const projects = page.locator('#editor-go-projects')
    await expect(projects, `${status}: Go to Projects for gone alone`).toHaveCount(why === 'gone' ? 1 : 0)
    if (why === 'gone') {
      await expect(projects).toHaveText(JOURNAL.REFUSED_COPY.projects)
      expect(await projects.getAttribute('href'), 'the Projects page, by the sync route\'s own prefix rule').toMatch(/^\/(app)?$/)
      expect(await projects.getAttribute('target'), 'in this tab').toBeNull()
    }
    const quiet = sent.length
    await page.waitForTimeout((JOURNAL.BACKOFF_S[0] + 1) * 1000)
    expect(sent.length, `${status}: the backoff stopped — no request for longer than its first wait`).toBe(quiet)
    await expect(saveState(page)).toHaveText(JOURNAL.REFUSED_COPY.title)
  }
  // …and in *change* the next edit is the cure: an Undo is sent AT ONCE (no ⌘S, whatever autosave says), and its 200 rests green
  answer = 'landed'
  const undone = Date.now()
  await page.locator('section[aria-label="Canvas"]').focus()
  await page.keyboard.press('ControlOrMeta+z')
  await expect(saveState(page), 'the Undo went up and landed').toHaveText('Synced', { timeout: 1500 })
  expect(sent.filter((r) => r.at >= undone).length, 'the Undo itself sent it: one request').toBe(1)
  await expect(refused).toHaveCount(0)
})

test('7.18c · R-275, the error column: after a 404 the journal is KEPT on this device and a visit back sends ONE request at once — a 404 again stays gone (Still refused, by a visit), a 200 rests green; in change an edit goes up at once, and a 404 answering it switches the panel to gone\'s sentence and Go to Projects (Still refused, by an edit)', async ({ page }) => {
  await open(page)
  const { page: own } = await rows(page)
  let answer = 404
  const sent = []
  await page.route('**/sync', (route) => {
    sent.push({ at: Date.now(), answer })
    return answer === 'landed'
      ? route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ applied: true, revision: sent.length }) })
      : route.fulfill({ status: answer, body: 'refused' })
  })
  const refused = page.locator('#editor-refused')
  const projects = page.locator('#editor-go-projects')
  const after = (at) => sent.filter((r) => r.at >= at).length
  /** the route's next answer, and the press that asks for it: ⌘S on the canvas */
  const save = async (status) => {
    answer = status
    const answered = page.waitForResponse((r) => new URL(r.url()).pathname.endsWith('/sync') && r.status() === status)
    await page.locator('section[aria-label="Canvas"]').focus()
    await page.keyboard.press('ControlOrMeta+s')
    await answered
  }
  // one edit, on this device
  await select(page, own[0])
  await page.keyboard.press('ControlOrMeta+d')
  await expect(saveState(page)).toHaveText('Saved on this device')
  await expect.poll(async () => JSON.parse(await record(page)).entries.length, 'the edit is written to this device').toBe(1)
  const kept = await record(page)
  // GONE (404): Can't sync, and the journal KEPT — the record on this device still holds the edit, and Undo still reaches it
  await save(404)
  await expect(saveState(page)).toHaveText(JOURNAL.REFUSED_COPY.title)
  await expect(refused).toContainText(JOURNAL.REFUSED_COPY.gone)
  expect(await record(page), 'gone: the record on this device is as it was — the edit kept').toBe(kept)
  expect(JSON.parse(kept).entries.length, 'and it holds the edit').toBe(1)
  expect(await page.locator('#editor-undo').getAttribute('aria-disabled'), 'gone: Undo still reaches the edit').not.toBe('true')
  // a visit back to the tab (R-213's way): ONE request, at once — answered 404 again, it stays gone (Still refused, by a visit)
  const visit = Date.now()
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
  await expect.poll(() => after(visit), { message: 'the visit back sent one request at once', timeout: 1500 }).toBe(1)
  await page.waitForTimeout(1500)
  expect(after(visit), 'exactly one: no backoff runs behind it').toBe(1)
  await expect(saveState(page)).toHaveText(JOURNAL.REFUSED_COPY.title)
  await expect(refused, 'still gone, by the visit\'s own 404').toContainText(JOURNAL.REFUSED_COPY.gone)
  await expect(projects).toHaveCount(1)
  // …and a visit back answered 200 (the right account signed in again): one request, at once, resting on green
  answer = 'landed'
  const cured = Date.now()
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
  await expect(saveState(page), 'the visit back landed it').toHaveText('Synced', { timeout: 1500 })
  expect(after(cured), 'from exactly one request').toBe(1)
  await expect(refused).toHaveCount(0)
  // CHANGE (422), then an EDIT: it goes up at once, and the route's 404 switches the panel to gone's sentence and its link
  await select(page, own[0])
  await page.keyboard.press('ControlOrMeta+d')
  await save(422)
  await expect(refused).toContainText(JOURNAL.REFUSED_COPY.change)
  await expect(projects, 'change carries no control').toHaveCount(0)
  answer = 404
  const edited = Date.now()
  await select(page, own[0])
  await page.keyboard.press('ControlOrMeta+d')
  await expect.poll(() => after(edited), { message: 'the edit itself went up, at once', timeout: 1500 }).toBe(1)
  await expect(refused, 'the sentence follows the new status').toContainText(JOURNAL.REFUSED_COPY.gone)
  await expect(refused).not.toContainText(JOURNAL.REFUSED_COPY.change)
  await expect(projects, 'and gone\'s link is there').toHaveText(JOURNAL.REFUSED_COPY.projects)
  await expect(saveState(page)).toHaveText(JOURNAL.REFUSED_COPY.title)
})

test('7.18c · R-275 in fallback: with no copy on this device, a refusal is Can\'t sync with the same sentence — nothing about the device — for gone and for change', async ({ context }) => {
  const a = await context.newPage()
  await open(a)
  const { page: own } = await rows(a)
  let status = 404
  await a.route('**/sync', (route) => route.fulfill({ status, body: 'refused' }))
  // R-227's way to a device holding nothing: a second tab of this browser deletes the database (R-214's erase), and the
  // editor's own `versionchange` lets go of it and falls back (FR-D10)
  const b = await context.newPage()
  await b.goto('/app/harness/error')
  await b.evaluate(() => new Promise((done) => {
    const erase = indexedDB.deleteDatabase('inflozo-doc-harness')
    erase.onsuccess = erase.onerror = () => done(null)
  }))
  await expect(saveState(a), 'the control: the editor holds nothing on this device now').toHaveText(JOURNAL.labelOf({ kind: 'fallback' }))
  const refused = a.locator('#editor-refused')
  for (const [answer, why] of [[404, 'gone'], [422, 'change']]) {
    status = answer
    // an edit in fallback goes straight to the cloud, and meets the refusal
    const answered = a.waitForResponse((r) => new URL(r.url()).pathname.endsWith('/sync') && r.status() === answer)
    await select(a, own[0])
    await a.keyboard.press('ControlOrMeta+d')
    await answered
    await expect(saveState(a), `${answer}: Can't sync, in fallback too`).toHaveText(JOURNAL.REFUSED_COPY.title)
    await expect(refused).toContainText(JOURNAL.REFUSED_COPY[why])
    const words = await refused.innerText()
    expect(words, `${answer}: nothing about the device`).not.toMatch(/device/i)
    expect(words, `${answer}: never the fallback's Retrying sentence`).not.toContain('have not reached the cloud yet')
  }
})

test('7.18c · R-275 (the review): an Undo that lands while the save it would cure is still out is sent the moment that save is refused — never left unsent under "Undo it"', async ({ page }) => {
  await open(page)
  const { page: own } = await rows(page)
  let release
  const out = new Promise((r) => (release = r))
  const sent = []
  await page.route('**/sync', async (route) => {
    sent.push(Date.now())
    if (sent.length === 1) {
      await out
      return route.fulfill({ status: 422, body: 'refused' })
    }
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ applied: true, revision: 1 }) })
  })
  await select(page, own[0])
  await page.keyboard.press('ControlOrMeta+d')
  await expect(saveState(page)).toHaveText('Saved on this device')
  await page.locator('section[aria-label="Canvas"]').focus()
  await page.keyboard.press('ControlOrMeta+s')
  await expect.poll(() => sent.length, 'the save is out').toBe(1)
  // the Undo, while that save is still out: one request at a time, so nothing sends it yet
  await page.keyboard.press('ControlOrMeta+z')
  await page.waitForTimeout(500)
  expect(sent.length, 'the Undo waits: a save is already out').toBe(1)
  // the save is refused (a 422, *change*): the Undo goes up at once, unasked, and its 200 rests green
  release()
  await expect(saveState(page), 'the Undo was sent and landed').toHaveText('Synced', { timeout: 3000 })
  expect(sent.length, 'exactly one more request: the Undo').toBe(2)
  await expect(page.locator('#editor-refused')).toHaveCount(0)
})

test('7.18c · R-275 (the review): no clock re-sends a refused save — autosave\'s tick sends an owed edit (the control), and sends nothing while Can\'t sync holds, gone or change', async ({ page }) => {
  // autosave on (the harness opens with it off), and the page's clock the test's to move
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-autosave': 'on' })
  await page.clock.install()
  await open(page)
  const { page: own } = await rows(page)
  let status = 404
  const sent = []
  await page.route('**/sync', (route) => {
    sent.push(status)
    return route.fulfill({ status, body: 'refused' })
  })
  await select(page, own[0])
  await page.keyboard.press('ControlOrMeta+d')
  await expect(saveState(page)).toHaveText('Saved on this device')
  // THE CONTROL: the tick itself sends the owed edit — and meets the route's 404
  await page.clock.fastForward(JOURNAL.FLUSH_MS + 1000)
  await expect.poll(() => sent.length, 'the timer sent the owed edit').toBe(1)
  await expect(saveState(page)).toHaveText(JOURNAL.REFUSED_COPY.title)
  await expect(page.locator('#editor-refused')).toContainText(JOURNAL.REFUSED_COPY.gone)
  // gone: the next tick sends nothing
  await page.clock.fastForward(JOURNAL.FLUSH_MS + 1000)
  await page.waitForTimeout(1000)
  expect(sent.length, 'gone: no tick sends it again').toBe(1)
  // change: a visit back meets a 422 — and the next tick sends nothing either
  status = 422
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
  await expect.poll(() => sent.length, 'the visit back asked once').toBe(2)
  await expect(page.locator('#editor-refused')).toContainText(JOURNAL.REFUSED_COPY.change)
  await page.clock.fastForward(JOURNAL.FLUSH_MS + 1000)
  await page.waitForTimeout(1000)
  expect(sent.length, 'change: no tick sends it again').toBe(2)
  await expect(saveState(page)).toHaveText(JOURNAL.REFUSED_COPY.title)
})

test('7.18c · R-275 (the review): taken over from while Can\'t sync — read-only, and the indicator leaves Can\'t sync, never telling a reader to Undo', async ({ page }) => {
  // DW-241's lock route: the holder's own row, then taken over by another session at the next generation
  let taken = false
  const row = (holder, generation) => ({ holderSessionId: holder, generation, unsyncedEdits: 0, ageMs: 0, nudgeRequestedBy: null, nudgeAgeMs: null, request: null })
  await page.route('**/lock', (route) => {
    const { session } = JSON.parse(route.request().postData() ?? '{}')
    return route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(taken ? { row: row('another-session', 2), held: false, won: false } : { row: row(session, 1), held: true, won: true }),
    })
  })
  await page.route('**/sync', (route) => route.fulfill({ status: 422, body: 'refused' }))
  await open(page)
  await expect.poll(() => page.evaluate(() => document.getElementById('editor-lock-bar') === null)).toBe(true)
  await select(page, (await rows(page)).page[0])
  await page.keyboard.press('ControlOrMeta+d')
  await page.locator('section[aria-label="Canvas"]').focus()
  await page.keyboard.press('ControlOrMeta+s')
  await expect(saveState(page), 'the control: refused for good').toHaveText(JOURNAL.REFUSED_COPY.title)
  await expect(page.locator('#editor-refused')).toContainText(JOURNAL.REFUSED_COPY.change)
  taken = true
  await page.evaluate((id) => new BroadcastChannel(`inflozo-lock-${id}`).postMessage('took-over'), HARNESS_PROJECT_ID)
  await expect(page.locator('#editor-lock-bar')).toBeVisible()
  await expect(saveState(page), 'a session taken over from owes nothing: Can\'t sync is over').toHaveText('Synced')
  await expect(page.locator('#editor-refused')).toHaveCount(0)
})

test('7.18c · R-275 (the review): a device that lets go of its copy WHILE Can\'t sync keeps the panel and its sentence — the refusal still stands', async ({ context }) => {
  const a = await context.newPage()
  await open(a)
  const { page: own } = await rows(a)
  const sent = []
  await a.route('**/sync', (route) => {
    sent.push(Date.now())
    return route.fulfill({ status: 404, body: 'refused' })
  })
  await select(a, own[0])
  await a.keyboard.press('ControlOrMeta+d')
  await expect(saveState(a)).toHaveText('Saved on this device')
  await a.locator('section[aria-label="Canvas"]').focus()
  await a.keyboard.press('ControlOrMeta+s')
  await expect(saveState(a)).toHaveText(JOURNAL.REFUSED_COPY.title)
  // R-214's erase, from a second tab of this browser: the editor's `versionchange` lets go of its copy (FR-D10)
  const b = await context.newPage()
  await b.goto('/app/harness/error')
  await b.evaluate(() => new Promise((done) => {
    const erase = indexedDB.deleteDatabase('inflozo-doc-harness')
    erase.onsuccess = erase.onerror = () => done(null)
  }))
  await a.waitForTimeout(500)
  await expect(saveState(a), 'still Can\'t sync — never "Syncing every change to the cloud" over a refusal that stands').toHaveText(JOURNAL.REFUSED_COPY.title)
  await expect(a.locator('#editor-refused')).toContainText(JOURNAL.REFUSED_COPY.gone)
  // THE CONTROL that the device let go: in fallback every edit goes straight up — in *gone* with a copy, none would
  const edited = sent.length
  await select(a, own[0])
  await a.keyboard.press('ControlOrMeta+d')
  await expect.poll(() => sent.length, 'fallback: the edit itself went up').toBe(edited + 1)
  await expect(saveState(a)).toHaveText(JOURNAL.REFUSED_COPY.title)
})

test('R-227 (Story 5.24e): signed out while this device holds no copy — after a sign-out in another tab erased it — the panel says the work is only in this tab, never R-213\'s "safe on this device"', async ({ context }) => {
  const a = await context.newPage()
  await open(a)
  const { page: own } = await rows(a)
  await a.route('**/sync', (route) => route.fulfill({ status: 401, body: 'Not signed in' }))
  // R-214's erase, the real way: a second tab of this browser deletes the database, and the editor's own `versionchange`
  // lets go of it and falls back (FR-D10) — every later change goes straight to the cloud
  const b = await context.newPage()
  await b.goto('/app/harness/error')
  await b.evaluate(() => new Promise((done) => {
    const erase = indexedDB.deleteDatabase('inflozo-doc-harness')
    erase.onsuccess = erase.onerror = () => done(null)
  }))
  await expect(saveState(a), 'the control: the editor holds nothing on this device now').toHaveText(JOURNAL.labelOf({ kind: 'fallback' }))
  // an edit in fallback goes straight to the cloud, and meets the 401
  await select(a, own[0])
  await a.keyboard.press('ControlOrMeta+d')
  await expect(saveState(a)).toHaveText(JOURNAL.SIGNED_OUT_COPY.title)
  await expect(a.locator('#editor-signed-out')).toContainText(JOURNAL.SIGNED_OUT_COPY.fallback)
  await expect(a.locator('#editor-signed-out')).not.toContainText(JOURNAL.SIGNED_OUT_COPY.held)
})

test('R-214 (Story 5.24e): a sign-out in another tab that SENT this editor\'s owed work is taken as this editor\'s own 200 — its next save carries the new base, never a conflict', async ({ context }) => {
  const a = await context.newPage()
  await open(a)
  const bodies = []
  await a.route('**/sync', async (route) => {
    bodies.push(JSON.parse(route.request().postData() ?? '{}'))
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ applied: true, revision: 100 + bodies.length }) })
  })
  // one edit owed, on this browser's disk, as the sign-out tab will find it
  await select(a, (await rows(a)).page[0])
  await a.keyboard.press('ControlOrMeta+d')
  await expect(saveState(a)).toHaveText('Saved on this device')
  await expect.poll(() => pendingOnDisk(a), 'the control: the edit is owed on this browser\'s disk').not.toEqual([])
  // the sign-out, in a second tab: it reads the owed record off the disk and, its send answered 200 at revision 7, says
  // so on the project's channel — the message `sign-out.tsx` posts, built here from the same record
  const b = await context.newPage()
  await b.goto('/app/harness/error')
  /** the message, posted from the sign-out's tab: at the record's own base, or `past` it — a base this editor does not hold */
  const tell = (past, revision) => b.evaluate(([project, channel, past, revision]) => new Promise((done) => {
    const asked = indexedDB.open('inflozo-doc-harness')
    asked.onsuccess = () => {
      const db = asked.result
      const tx = db.transaction(['meta', 'journal'], 'readonly')
      const meta = tx.objectStore('meta').get(project)
      const entries = tx.objectStore('journal').index('byProject').getAll(project)
      tx.oncomplete = () => {
        db.close()
        const m = meta.result
        const upTo = entries.result.reduce((high, e) => Math.max(high, e.seq), m.synced ?? 0)
        const message = { type: 'sent', project, base: m.baseRevision + past, revision, stamp: m.stamp, upTo }
        const open = new BroadcastChannel(channel)
        open.postMessage(message)
        open.close()
        done(message)
      }
    }
  }), [HARNESS_PROJECT_ID, JOURNAL.SENT_CHANNEL(HARNESS_PROJECT_ID), past, revision])
  // sent from a base this editor does not hold — someone else's record, or an answer it has moved past: ignored, so the
  // indicator stays as it was and the edit is still owed (the review, 2026-10-02)
  await tell(1, 9)
  await a.waitForTimeout(1000)
  await expect(saveState(a), 'a foreign base is not this editor\'s 200').toHaveText('Saved on this device')
  expect(await pendingOnDisk(a), 'and the edit is still owed').not.toEqual([])
  const told = await tell(0, 7)
  expect(told.base, 'the control: the record was the editor\'s, at its base').toBeGreaterThan(-1)
  // taken as its own 200: the owed edit is sent, so the indicator rests green with nothing sent from here
  await expect(saveState(a)).toHaveText('Synced')
  expect(bodies, 'the editor sent nothing itself').toHaveLength(0)
  // its next save carries the base the sign-out's send made
  await select(a, (await rows(a)).page[0])
  await a.keyboard.press('ControlOrMeta+d')
  await a.locator('section[aria-label="Canvas"]').focus()
  await a.keyboard.press('ControlOrMeta+s')
  await expect.poll(() => bodies.length).toBe(1)
  expect(bodies[0].base, 'the announced revision, never the base the sign-out moved past').toBe(7)
})

/** The pending doc keys every project record on this browser's disk still owes — the harness user's own database. */
const pendingOnDisk = (page) =>
  page.evaluate(() => new Promise((done) => {
    const asked = indexedDB.open('inflozo-doc-harness')
    asked.onsuccess = () => {
      const db = asked.result
      const all = db.transaction('meta').objectStore('meta').getAll()
      all.onsuccess = () => {
        db.close()
        done(all.result.flatMap((row) => Object.keys(row.pending ?? {})))
      }
    }
  }))

test('DW-203 (Story 5.24e): a tab reading along beside the holder in ONE browser adopts nothing, sends nothing when hidden, and the holder\'s owed work survives', async ({ context }) => {
  const a = await context.newPage()
  await open(a)
  const before = (await rows(a)).all.length
  await select(a, (await rows(a)).page[0])
  await a.keyboard.press('ControlOrMeta+d')
  await expect(saveState(a)).toHaveText('Saved on this device')
  expect(await pendingOnDisk(a), 'the control: the holder owes its edit, on this browser\'s disk').not.toEqual([])
  // B reads along in the same browser — so it shares A's IndexedDB — and the real holder elsewhere would answer its write
  // with 423, which is how a reader at HEAD dropped the holder's own record
  const b = await context.newPage()
  await b.setExtraHTTPHeaders({ 'x-inflozo-harness-lock': 'reader' })
  const sent = []
  b.on('request', (r) => r.method() === 'POST' && new URL(r.url()).pathname.endsWith('/sync') && sent.push(r.url()))
  await b.route('**/sync', (route) => route.fulfill({ status: 423, body: 'Another session holds this project' }))
  await open(b)
  await expect(b.locator('#editor-lock-bar')).toBeVisible()
  // its ⌘S — the save key of a tab that does not hold the lock — sends nothing, once it has hydrated (the indicator is drawn)
  await expect(saveState(b)).toHaveCount(1)
  await b.locator('section[aria-label="Canvas"]').focus()
  await b.keyboard.press('ControlOrMeta+s')
  await b.waitForTimeout(1000)
  expect(sent, 'a tab reading along sends no /sync on ⌘S').toEqual([])
  // B shows its OWN state: the server's page, nothing owed — never the holder's unsent journal
  expect((await rows(b)).all, 'B draws the server\'s page, not the holder\'s unsent one').toHaveLength(before)
  await expect(saveState(b)).toHaveText('Synced')
  // hidden, it sends nothing
  await b.evaluate(() => {
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' })
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await b.waitForTimeout(1000)
  expect(sent, 'nor when hidden').toEqual([])
  expect(await pendingOnDisk(a), 'the holder\'s owed work is still on this browser\'s disk').not.toEqual([])
})

test('DW-225 (Story 5.24e): only the lock\'s holder records what was looked at — a window reading along changes View as and writes nothing', async ({ context }) => {
  // a write of the looked-at record is a server action whose body carries the rows' `states`
  const records = (r) => r.method() === 'POST' && r.headers()['next-action'] !== undefined && (r.postData() ?? '').includes('"states"')
  const a = await context.newPage()
  const b = await context.newPage()
  const fromA = []
  const fromB = []
  a.on('request', (r) => records(r) && fromA.push(r))
  b.on('request', (r) => records(r) && fromB.push(r))
  await open(a)
  await b.setExtraHTTPHeaders({ 'x-inflozo-harness-lock': 'reader' })
  await open(b)
  await expect(b.locator('#editor-lock-bar')).toBeVisible()
  // what opening wrote (the holder's first look) has gone out by now; only View as is counted from here
  await a.waitForTimeout(1500)
  const opened = { a: fromA.length, b: fromB.length }
  await viewAs(b, 'paid')
  await b.waitForTimeout(1500)
  expect(fromB.length - opened.b, 'a window reading along records nothing').toBe(0)
  // the control: the holder's own View as change records one
  await viewAs(a, 'paid')
  await expect.poll(() => fromA.length - opened.a, { message: 'the holder records its look' }).toBe(1)
})

test('DW-241 (Story 5.24e): losing the lock closes every menu, confirm and picker the holder had open — the bar is up and nothing stays open over it', async ({ page }) => {
  // the lock route answers as the holder's own row, then as taken over by another session at the next generation
  let taken = false
  const row = (holder, generation) => ({ holderSessionId: holder, generation, unsyncedEdits: 0, ageMs: 0, nudgeRequestedBy: null, nudgeAgeMs: null, request: null })
  await page.route('**/lock', (route) => {
    const { session } = JSON.parse(route.request().postData() ?? '{}')
    return route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(taken ? { row: row('another-session', 2), held: false, won: false } : { row: row(session, 1), held: true, won: true }),
    })
  })
  /** the journal's length when Edit pack's draft was changed, for the check that losing the lock journaled nothing */
  let journalled = 0
  const openers = {
    'the Section Picker (⌘K)': async () => {
      await page.locator('section[aria-label="Canvas"]').focus()
      await page.keyboard.press('ControlOrMeta+k')
      await expect(picker(page)).toBeVisible()
    },
    'a Layers row\'s ⋯ menu': async () => {
      await page.locator('[data-layer-row] button[aria-label^="More for"]').first().focus()
      await page.keyboard.press('Enter')
      await expect(page.locator('[popover]:popover-open')).toHaveCount(1)
    },
    'Site Remix\'s confirm (⇧R)': async () => {
      await page.locator('section[aria-label="Canvas"]').focus()
      await page.keyboard.press('Shift+R')
      await expect(remixDialog(page)).toBeVisible()
    },
    'an inline field being typed in': async () => {
      await selectRinged(page)
      expect(await startHeading(page), 'the control: a session holds the caret').toBe(RING_CONTENT.props.heading.default)
      await page.keyboard.type('xy')
      await expect(canvasFrame(page).locator('[data-inflozo-editing]')).toHaveCount(1)
    },
    // Story 6.4's "Lock lost mid-dialog": the dialog closes with every other, and its draft goes with it
    'Edit pack, a colour changed in its draft': async () => {
      await intoEdit(page, 'paper')
      await typeHex(page, 'light', 'accent', '#1E6BFF')
      await expect(swatchOf(page, 'light', 'accent'), 'the control: the draft changed').toHaveAccessibleName(/#1E6BFF/)
      journalled = (await held(page)).entries
    },
  }
  for (const [what, opener] of Object.entries(openers)) {
    taken = false
    await open(page)
    // held first, confirmed by the server: a session that never held cannot be taken from
    await expect.poll(() => page.evaluate(() => document.getElementById('editor-lock-bar') === null)).toBe(true)
    await opener()
    taken = true
    // another session takes over: the lock's own channel tells this tab to read the row now
    await page.evaluate((id) => new BroadcastChannel(`inflozo-lock-${id}`).postMessage('took-over'), HARNESS_PROJECT_ID)
    await expect(page.locator('#editor-lock-bar'), `${what}: the bar is up`).toBeVisible()
    await expect(page.locator(':popover-open'), `${what}: no menu is left open`).toHaveCount(0)
    await expect(page.locator('dialog[open]'), `${what}: no confirm or picker is left open`).toHaveCount(0)
    await expect(canvasFrame(page).locator('[data-inflozo-editing]'), `${what}: no field is left being typed in`).toHaveCount(0)
    // what only VIEWS stays live (R-192): the devices still switch
    const device = page.locator('#editor-device button[data-device]').first()
    await expect(device, `${what}: a view control is still live`).toBeEnabled()
    expect(await device.getAttribute('aria-disabled'), `${what}: and not greyed`).not.toBe('true')
    if (what.startsWith('Edit pack')) {
      // the draft is dropped: no form is left in the dialog, nothing was journaled or kept, and the canvas is as it was
      await expect(page.locator('dialog[data-pack-editor] #pack-name'), `${what}: the draft is dropped`).toHaveCount(0)
      const after = await held(page)
      // NO NEW ENTRY, never "the same count": the inline field's typed entry from the opener before can sync away
      // meanwhile, so the count may FALL (CI, Story 7.20b's Deploy, 2026-11-24: 1 → 0 on a push that touched no app
      // code); the draft journaled would raise it, and `paper` kept below is the draft's own trace
      expect(after.entries, `${what}: nothing journaled`).toBeLessThanOrEqual(journalled)
      expect('paper' in after.packs, `${what}: nothing kept`).toBe(false)
      expect(await tokenOf(page, '--accent'), `${what}: the canvas untouched`).toBe(recordOf('paper').light.accent)
    }
  }
})

test('DW-244 (Story 5.24e): a live row near its staleness edge is asked about AT the edge — the next lock call comes a quarter-second past it, never a heartbeat later', async ({ page }) => {
  // another session's live row, five seconds from stale, answered to every call
  const row = { holderSessionId: 'another-session', generation: 1, unsyncedEdits: 0, ageMs: LOCK.STALE_MS - 5000, nudgeRequestedBy: null, nudgeAgeMs: null, request: null }
  const calls = []
  await page.route('**/lock', (route) => {
    calls.push(Date.now())
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ row, held: false, won: false }) })
  })
  await open(page)
  await expect(page.locator('#editor-lock-bar'), 'the control: the row was answered and landed — this tab reads along').toBeVisible()
  const edge = LOCK.edgePoll(row, false)
  expect(edge, 'the control: the row is well inside a heartbeat of its edge').toBeLessThan(LOCK.HEARTBEAT_MS - 5000)
  // the first call a second or more after the opening's (`next dev`'s StrictMode sends two at once)
  const later = () => calls.filter((t) => t - calls[0] > 1000)
  await expect.poll(() => later().length, { timeout: LOCK.HEARTBEAT_MS - 3000, message: 'a lock call came before the heartbeat' }).toBeGreaterThan(0)
  const gap = later()[0] - calls[0]
  expect(gap, 'asked at the edge').toBeGreaterThanOrEqual(edge - 250)
  expect(gap, 'and not a heartbeat later').toBeLessThan(edge + 2500)
})

test('DW-242 (Story 5.24e): a holder\'s own reload paints no frame of the reader\'s bar, and a genuine reader has it from its first', async ({ browser }) => {
  /** every animation frame from the document's start: is the reading-along bar in the page? */
  const sample = () => {
    window.__barFrames = []
    const look = () => {
      window.__barFrames.push(document.getElementById('editor-lock-bar') !== null)
      requestAnimationFrame(look)
    }
    requestAnimationFrame(look)
  }
  const frames = async (self) => {
    const context = await browser.newContext()
    const page = await context.newPage()
    await page.addInitScript(sample)
    // the harness's reader row names `harness-another-tab`: in the self arm THIS tab carries that id, as a holder's
    // reload keeps its `sessionStorage` (`lib/lock.ts`'s TAB_SESSION_KEY) — with the mark its own `pagehide` left on it,
    // which is what tells a reload from a copied tab since the owner's test of Story 7.18a (`lib/lock-client.ts`)
    if (self) {
      await page.addInitScript(() => {
        sessionStorage.setItem('inflozo-lock-session', 'harness-another-tab')
        sessionStorage.setItem('inflozo-lock-session:left', 'harness-another-tab')
      })
    }
    await page.setExtraHTTPHeaders({ 'x-inflozo-harness-lock': 'reader' })
    await open(page)
    await page.waitForTimeout(500)
    const seen = await page.evaluate(() => window.__barFrames)
    await context.close()
    return seen
  }
  const reader = await frames(false)
  const first = reader.indexOf(true)
  expect(first, 'the control: a genuine reader is greyed').toBeGreaterThan(-1)
  expect(reader.slice(first).every(Boolean), 'and stays greyed from its first greyed frame').toBe(true)
  const self = await frames(true)
  expect(self.length, 'frames were sampled').toBeGreaterThan(10)
  expect(self.filter(Boolean), 'the holder\'s own reload: not one frame of the reader\'s bar').toHaveLength(0)
})

test('7.18a (the owner\'s test): a tab copied from an open editor — Duplicate, ⌘-click, window.open copy `sessionStorage` — is a session of its own, so it reads along and Ship it asks D8g; a reload keeps its id', async ({ page }) => {
  await open(page)
  const idOf = (p) => p.evaluate(() => sessionStorage.getItem('inflozo-lock-session'))
  const first = await idOf(page)
  expect(first, 'the first tab has an id').toBeTruthy()
  await page.evaluate(() => sessionStorage.setItem('journey-copy-marker', 'copied'))
  // the copy: an auxiliary window the browser makes from this tab, which copies its `sessionStorage` (as Duplicate does)
  const [copy] = await Promise.all([page.context().waitForEvent('page'), page.evaluate(() => void window.open(location.href))])
  await copy.waitForLoadState()
  await expect(copy.locator('#editor-ship')).toBeVisible()
  // the control: the storage really was copied — without the rule this tab would have read the first tab's id
  expect(await copy.evaluate(() => sessionStorage.getItem('journey-copy-marker')), 'the copy carries the first tab\'s storage').toBe('copied')
  const second = await idOf(copy)
  expect(second, 'the copy has an id').toBeTruthy()
  expect(second, 'and it is not the first tab\'s').not.toBe(first)
  await copy.close()
  // a reload of the first tab is the same session: its id is kept
  await page.reload()
  await expect(page.locator('#editor-ship')).toBeVisible()
  expect(await idOf(page), 'a reload keeps the id').toBe(first)
})

test('DW-223 (Story 5.24e): a subject picked and the page reloaded at once — before its write answered — comes back as the pick, and is sent again', async ({ page }) => {
  // the pick's write is HELD: a server action whose body names a slug never answers, so the reload lands while it is in
  // flight — the moment a pick used to be lost in
  const held = []
  await page.route('**/app/harness/editor/post', (route) => {
    const r = route.request()
    if (r.method() === 'POST' && r.headers()['next-action'] !== undefined && (r.postData() ?? '').includes('"slug"')) {
      held.push(r.url())
      return
    }
    return route.continue()
  })
  await page.goto(`${HARNESS}/post`)
  await expect(page.locator('iframe[title$="canvas"]')).toHaveAttribute('data-painted', 'post')
  const pill = page.locator('#editor-source')
  const before = await pill.innerText()
  // D5e's next row, from the keyboard
  await pill.focus()
  await page.keyboard.press('Enter')
  await page.waitForFunction(() => [...document.querySelectorAll(':popover-open')].some((p) => p.contains(document.activeElement)))
  const current = await page.evaluate(() => document.querySelector('#editor-source-menu [data-subject-row][aria-current="true"]')?.getAttribute('data-subject-row') ?? null)
  for (let guard = 0; guard < 12; guard++) {
    const on = await page.evaluate(() => document.activeElement?.getAttribute('data-subject-row') ?? null)
    if (on !== null && on !== current) break
    await page.keyboard.press('ArrowDown')
  }
  await page.keyboard.press('Enter')
  // the pill's words read as the page draws them (`innerText`) on both sides, so the comparison is like for like
  await expect.poll(() => pill.innerText(), { message: 'the control: the pick is on the pill' }).not.toBe(before)
  const picked = await pill.innerText()
  await expect.poll(() => held.length, { message: 'its write left, and is held' }).toBeGreaterThan(0)
  const sent = held.length
  await page.reload()
  await expect(page.locator('iframe[title$="canvas"]')).toHaveAttribute('data-painted', 'post')
  await expect.poll(() => pill.innerText(), { message: 'the reload brought the pick back' }).toBe(picked)
  await expect.poll(() => held.length, { message: 'and sent it again' }).toBeGreaterThan(sent)
})

test('DW-223 (the review of 5.24e): a pick whose write got NO answer says so in the sentence that is true of it — kept in this tab, sent again on a reload — and the pick still waits', async ({ page }) => {
  // the pick's write is DROPPED: the connection goes mid-call, so the action throws rather than answers
  await page.route('**/app/harness/editor/post', (route) => {
    const r = route.request()
    return r.method() === 'POST' && r.headers()['next-action'] !== undefined && (r.postData() ?? '').includes('"slug"') ? route.abort() : route.continue()
  })
  await page.goto(`${HARNESS}/post`)
  await expect(page.locator('iframe[title$="canvas"]')).toHaveAttribute('data-painted', 'post')
  const pill = page.locator('#editor-source')
  const before = await pill.innerText()
  // D5e's next row, from the keyboard — the DW-223 stop's walk
  await pill.focus()
  await page.keyboard.press('Enter')
  await page.waitForFunction(() => [...document.querySelectorAll(':popover-open')].some((p) => p.contains(document.activeElement)))
  const current = await page.evaluate(() => document.querySelector('#editor-source-menu [data-subject-row][aria-current="true"]')?.getAttribute('data-subject-row') ?? null)
  for (let guard = 0; guard < 12; guard++) {
    const on = await page.evaluate(() => document.activeElement?.getAttribute('data-subject-row') ?? null)
    if (on !== null && on !== current) break
    await page.keyboard.press('ArrowDown')
  }
  await page.keyboard.press('Enter')
  await expect.poll(() => pill.innerText(), { message: 'the control: the pick is on the pill' }).not.toBe(before)
  await expect(page.locator('#editor-said')).toHaveText(SUBJECT_WORDS.SAVE_UNANSWERED)
  // and it is true: the pick is still waiting in this tab's store, for the reload that sends it again
  const waiting = await page.evaluate((key) => sessionStorage.getItem(key), SUBJECT_WORDS.PENDING_KEY(HARNESS_PROJECT_ID, EDITOR_WORDS.templateKeyOf('post')))
  expect(JSON.parse(waiting ?? 'null')?.kind, 'the pick waits in sessionStorage').toBe('post')
})

test('the review of 5.24e: a backoff whose turn finds no lock to send under is over — taken over from while Retrying, the indicator leaves Retrying on that turn', async ({ page }) => {
  // DW-241's lock route: the holder's own row, then taken over by another session at the next generation
  let taken = false
  const row = (holder, generation) => ({ holderSessionId: holder, generation, unsyncedEdits: 0, ageMs: 0, nudgeRequestedBy: null, nudgeAgeMs: null, request: null })
  await page.route('**/lock', (route) => {
    const { session } = JSON.parse(route.request().postData() ?? '{}')
    return route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(taken ? { row: row('another-session', 2), held: false, won: false } : { row: row(session, 1), held: true, won: true }),
    })
  })
  await page.route('**/sync', (route) => route.abort())
  await open(page)
  await expect.poll(() => page.evaluate(() => document.getElementById('editor-lock-bar') === null)).toBe(true)
  await select(page, (await rows(page)).page[0])
  await page.keyboard.press('ControlOrMeta+d')
  await expect(saveState(page)).toHaveText('Saved on this device')
  await page.locator('section[aria-label="Canvas"]').focus()
  await page.keyboard.press('ControlOrMeta+s')
  await expect(saveState(page)).toHaveText('Retrying')
  // taken over from mid-backoff: read-only, and the journal dropped — the backoff's clock is still running
  taken = true
  await page.evaluate((id) => new BroadcastChannel(`inflozo-lock-${id}`).postMessage('took-over'), HARNESS_PROJECT_ID)
  await expect(page.locator('#editor-lock-bar')).toBeVisible()
  await expect(saveState(page), 'the control: the take-over itself leaves the backoff counting').toHaveText('Retrying')
  // its turn comes, finds nothing this session may send, and ends: never Retrying for good
  await expect(saveState(page)).not.toHaveText('Retrying', { timeout: (JOURNAL.BACKOFF_S[0] + 3) * 1000 })
  await expect(page.locator('#editor-retrying')).toHaveCount(0)
})

/** Story 7.18c — this browser's record of the harness project, the meta row's journal and the journal entries, as one
 *  comparable string */
const record = (page) => page.evaluate((id) => new Promise((resolve, reject) => {
  const req = indexedDB.open('inflozo-doc-harness')
  req.onerror = () => reject(req.error)
  req.onsuccess = () => {
    const db = req.result
    const tx = db.transaction(['meta', 'journal'], 'readonly')
    const meta = tx.objectStore('meta').get(id)
    const entries = tx.objectStore('journal').index('byProject').getAll(id)
    tx.oncomplete = () => { db.close(); resolve(JSON.stringify({ journal: meta.result?.journal ?? null, entries: entries.result })) }
    tx.onerror = () => { db.close(); reject(tx.error) }
  }
}), HARNESS_PROJECT_ID)

test('DW-308 (Story 7.18c): a first opener that typed before its first answer and is then answered with another session\'s live row turns reader and is TOLD what it typed — nothing sent, the record on this device untouched; answered as the holder, nothing is said (the control); answered so having typed NOTHING, it reads along and nothing is said (N = 0)', async ({ browser }) => {
  for (const [held, typing] of [[false, true], [true, true], [false, false]]) {
    const arm = held ? 'the control (held)' : typing ? 'another session\'s row' : 'another session\'s row, nothing typed (N = 0)'
    // each arm in a browser of its own: a fresh device, holding no record of the project yet
    const context = await browser.newContext()
    const page = await context.newPage()
    // the lock route, HELD until this tab has typed (D8g's intent filter; DW-223's held route), then answered — every call
    let release
    const gate = new Promise((r) => (release = r))
    const calls = []
    await page.route((url) => /\/projects\/[^/]+\/lock$/.test(url.pathname), async (route) => {
      const body = route.request().postDataJSON()
      calls.push(body)
      await gate
      const row = { holderSessionId: held ? body.session : 'another-session', generation: 1, unsyncedEdits: 0, ageMs: 0, nudgeRequestedBy: null, nudgeAgeMs: null, request: null }
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ row, held, won: held }) }).catch(() => {})
    })
    const syncs = []
    const seen = (r) => { if (new URL(r.url()).pathname.endsWith('/sync')) syncs.push(r.url()) }
    page.on('request', seen)
    await open(page)
    await expect.poll(() => calls.length, `${arm}: the first acquire left, and is held`).toBeGreaterThan(0)
    expect(calls[0].intent, `${arm}: an optimistic first paint asks to acquire`).toBe('acquire')
    // DW-307: every lock call names this page, one UUID for the load
    expect(calls[0].page).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/)
    await expect(page.locator('#editor-lock-bar'), `${arm}: the optimistic first paint is editable`).toHaveCount(0)
    // hydrated (the indicator is drawn only then), so the device's record can never overwrite the edit below
    await expect(saveState(page)).toHaveText('Synced')
    // one edit, typed in the first moment — or, in the N = 0 arm, none
    if (typing) {
      await select(page, (await rows(page)).page[0])
      await page.keyboard.press('ControlOrMeta+d')
      await expect(saveState(page)).toHaveText('Saved on this device')
    }
    await expect.poll(async () => JSON.parse(await record(page)).entries.length, `${arm}: what this device holds`).toBe(typing ? 1 : 0)
    const before = await record(page)
    const was = await page.locator('#editor-announced').innerText()
    release()
    if (held) {
      // answered as the holder: still editing, nothing said, the edit still owed
      await expect.poll(() => calls.length).toBeGreaterThan(0)
      await page.waitForTimeout(1000)
      await expect(page.locator('#editor-lock-bar')).toHaveCount(0)
      expect(await page.locator('#editor-announced').innerText(), 'nothing said').toBe(was)
      await expect(saveState(page), 'the journal kept').toHaveText('Saved on this device')
    } else if (!typing) {
      // N = 0: a reader, and nothing to tell — the bar's own sentence, nothing displaced, nothing announced
      await expect(page.locator('#editor-lock-bar'), `${arm}: a reader now`).toBeVisible()
      await page.waitForTimeout(1000)
      expect(await page.locator('#editor-announced').innerText(), `${arm}: the assertive region unchanged`).toBe(was)
      await expect(page.locator('#editor-lock-reason'), `${arm}: B5a's own sentence, nothing displaced`).toHaveText(LOCK.LOCK_COPY.reading)
      await expect(saveState(page), `${arm}: the indicator at rest`).toHaveText('Synced')
      expect(await record(page), `${arm}: the record on this device untouched`).toBe(before)
    } else {
      await expect(page.locator('#editor-lock-bar'), 'a reader now').toBeVisible()
      await expect(page.locator('#editor-announced'), 'said assertively').toHaveText(LOCK.LOCK_COPY.displaced(1))
      await expect(page.locator('#editor-lock-reason'), 'and shown in B5a\'s sentence slot').toHaveText(LOCK.LOCK_COPY.displaced(1))
      await expect(saveState(page), 'the indicator rests on the emptied journal').toHaveText('Synced')
      await page.waitForTimeout(1000)
      expect(await record(page), 'the record on this device is as it was before the answer').toBe(before)
    }
    expect(new Set(calls.map((c) => c.page)).size, `${arm}: one page id for every call of the load`).toBe(1)
    expect(syncs, `${arm}: nothing was sent`).toEqual([])
    await context.close()
  }
})

test('DW-308 (the review of 7.18c): what a first opener is told is what THIS PAGE typed — a reload that adopted an edit this device already held, then typed one more, is told 1, never the record\'s leftover too', async ({ browser }) => {
  const context = await browser.newContext()
  const page = await context.newPage()
  // the first load holds the lock; the reload's lock calls are HELD until it has typed, then answered with another session's row
  let phase = 'held'
  let release
  const gate = new Promise((r) => (release = r))
  const asked = []
  const row = (holder) => ({ holderSessionId: holder, generation: 1, unsyncedEdits: 0, ageMs: 0, nudgeRequestedBy: null, nudgeAgeMs: null, request: null })
  await page.route((url) => /\/projects\/[^/]+\/lock$/.test(url.pathname), async (route) => {
    const body = route.request().postDataJSON()
    if (phase === 'held') return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ row: row(body.session), held: true, won: true }) }).catch(() => {})
    asked.push(body.intent)
    await gate
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ row: row('another-session'), held: false, won: false }) }).catch(() => {})
  })
  // nothing goes up: the first load's edit stays owed on this device, for the reload to adopt
  await page.route('**/sync', (route) => route.abort())
  await open(page)
  await expect(saveState(page)).toHaveText('Synced')
  await select(page, (await rows(page)).page[0])
  await page.keyboard.press('ControlOrMeta+d')
  await expect(saveState(page)).toHaveText('Saved on this device')
  await expect.poll(async () => JSON.parse(await record(page)).entries.length, 'one edit owed on this device').toBe(1)
  phase = 'gated'
  await open(page)
  await expect.poll(() => asked.includes('acquire'), 'the reload\'s first acquire left, and is held').toBe(true)
  await expect(saveState(page), 'the reload adopted the edit this device held').toHaveText('Saved on this device')
  await expect(page.locator('#editor-lock-bar'), 'and paints editable').toHaveCount(0)
  // one more edit, typed in the reload's first moment
  await select(page, (await rows(page)).page[0])
  await page.keyboard.press('ControlOrMeta+d')
  await expect.poll(async () => JSON.parse(await record(page)).entries.length, 'two on this device now').toBe(2)
  release()
  await expect(page.locator('#editor-lock-bar'), 'a reader now').toBeVisible()
  await expect(page.locator('#editor-announced'), 'told what THIS page typed: one, not the adopted leftover too').toHaveText(LOCK.LOCK_COPY.displaced(1))
  await expect(page.locator('#editor-lock-reason')).toHaveText(LOCK.LOCK_COPY.displaced(1))
  await context.close()
})

test('DW-308 (the review of 7.18c): a first opener answered with another session\'s row WHILE this device\'s copy is still opening adopts nothing — the hydrate asks again after its read, so a reader never draws the record\'s owed work', async ({ browser }) => {
  const context = await browser.newContext()
  const page = await context.newPage()
  // this device's database opens only when the test says so, on a load that asks for it (`hold-open` in this tab's storage)
  await page.addInitScript(() => {
    if (sessionStorage.getItem('hold-open') !== '1') return
    let let_go
    const held = new Promise((r) => (let_go = r))
    window.__openNow = () => let_go()
    const real = IDBFactory.prototype.open
    IDBFactory.prototype.open = function (...args) {
      const late = {}
      void held.then(() => {
        const request = real.apply(this, args)
        Object.defineProperty(late, 'result', { get: () => request.result })
        Object.defineProperty(late, 'error', { get: () => request.error })
        request.onupgradeneeded = (e) => late.onupgradeneeded?.(e)
        request.onsuccess = (e) => late.onsuccess?.(e)
        request.onerror = (e) => late.onerror?.(e)
        request.onblocked = (e) => late.onblocked?.(e)
      })
      return late
    }
  })
  let foreign = false
  const row = (holder) => ({ holderSessionId: holder, generation: 1, unsyncedEdits: 0, ageMs: 0, nudgeRequestedBy: null, nudgeAgeMs: null, request: null })
  await page.route((url) => /\/projects\/[^/]+\/lock$/.test(url.pathname), (route) => {
    const body = route.request().postDataJSON()
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(foreign ? { row: row('another-session'), held: false, won: false } : { row: row(body.session), held: true, won: true }) }).catch(() => {})
  })
  await page.route('**/sync', (route) => route.abort())
  // the first load holds, and leaves one edit owed on this device
  await open(page)
  await expect(saveState(page)).toHaveText('Synced')
  await select(page, (await rows(page)).page[0])
  await page.keyboard.press('ControlOrMeta+d')
  await expect(saveState(page)).toHaveText('Saved on this device')
  await expect.poll(async () => JSON.parse(await record(page)).entries.length, 'one edit owed on this device').toBe(1)
  const before = await record(page)
  // the next load: its device copy held shut, and its first answer another session's row
  foreign = true
  await page.evaluate(() => sessionStorage.setItem('hold-open', '1'))
  // not `open`: the canvas's first paint waits for the hydrate (Story 5.18), which is what is held here
  await page.goto(HARNESS)
  await expect(page.locator('#editor-lock-bar'), 'a reader, answered while its copy was still opening').toBeVisible()
  await expect(page.locator('#editor-save-state [role="status"]'), 'the control: not hydrated yet — the indicator waits for the device').toHaveCount(0)
  await page.evaluate(() => window.__openNow())
  await expect(page.frameLocator('iframe[title$="canvas"]').locator('#canvas > *').first(), 'the hydrate settled and the canvas painted').toBeVisible()
  await expect(saveState(page), 'it adopted nothing: no owed work drawn on a reader').toHaveText('Synced')
  await page.waitForTimeout(1000)
  await expect(saveState(page)).toHaveText('Synced')
  await expect(page.locator('#editor-lock-reason'), 'nothing typed here, nothing displaced').toHaveText(LOCK.LOCK_COPY.reading)
  await page.evaluate(() => sessionStorage.removeItem('hold-open'))
  expect(await record(page), 'and the record on this device untouched').toBe(before)
  await context.close()
})

test('DW-248 (Story 5.24e): the title search at Ghost is the posts list\'s alone — a term typed in the pill on the Post canvas asks once, on the Tag canvas nothing', async ({ page }) => {
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-site': 'surfaces' })
  await answeringSite(page, { capped: true })
  const searches = []
  page.on('request', (r) => {
    const filter = r.method() === 'GET' && r.url().includes('/ghost/api/content/posts/') ? new URL(r.url()).searchParams.get('filter') : null
    if (filter?.startsWith('title:~')) searches.push(filter)
  })
  /** D5e's search, typed into and left long past the pause the search waits for */
  const typeInPill = async (term, { capped = false } = {}) => {
    await page.locator('#editor-source').focus()
    await page.keyboard.press('Enter')
    await expect(page.locator('#editor-source-search')).toBeFocused()
    // the capped line stands until a search at Ghost is in force, and not while it is (the review of 5.24e)
    if (capped) await expect(page.locator('[data-source-capped]'), 'the capped line, before a term').toBeVisible()
    await page.keyboard.type(term)
    await page.waitForTimeout(LIVE.SEARCH_DEBOUNCE_MS + 1200)
    if (capped) await expect(page.locator('[data-source-capped]'), 'no capped line while the search at Ghost is in force').toHaveCount(0)
    await page.keyboard.press('Escape')
  }
  await page.goto(`${HARNESS}/post`)
  await expect(page.locator('iframe[title$="canvas"]')).toHaveAttribute('data-painted', 'post')
  await expect(page.locator('iframe[title$="canvas"]'), 'the control: drawn from the site').toHaveAttribute('data-source', 'site')
  await typeInPill('ab', { capped: true })
  expect(searches, 'the control: on the Post canvas the capped posts list\'s term is one read at Ghost').toEqual(["title:~'ab'"])
  // the Tag canvas: its pill lists tags, which are never searched at Ghost
  await page.locator('#editor-template').focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('[data-canvas="post"]')).toBeFocused()
  for (let guard = 0; guard < 6 && !(await page.locator('[data-canvas="tag"]').evaluate((el) => el === document.activeElement)); guard++) await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Enter')
  await expect(page.locator('iframe[title$="canvas"]')).toHaveAttribute('data-painted', 'tag')
  await expect(page.locator('iframe[title$="canvas"]'), 'the control: the Tag canvas is drawn from the site too').toHaveAttribute('data-source', 'site')
  await typeInPill('cd')
  expect(searches, 'a tag\'s term is never a posts search').toEqual(["title:~'ab'"])
})

test('DW-273 (the review of 5.24e): the linked site\'s Ghost major reaches the Paywall canvas — on a Ghost 5 site the untouched box is Ghost 5\'s own, and 6\'s with no site', async ({ page }) => {
  const accent = LIB.orbitWeekly.site().accent_color
  const boxes = ['5', '6'].map((major) => RUNTIME.contentCta({ visibility: 'paid', member: false, accent, major }))
  /** the box the canvas drew, beside each major's own as the canvas document parses it — like for like */
  const drawn = () =>
    surfaceBox(page).evaluate((box, [five, six]) => {
      const parsed = (html) => Object.assign(box.ownerDocument.createElement('div'), { innerHTML: html }).innerHTML
      return { box: box.innerHTML, five: parsed(five), six: parsed(six) }
    }, boxes)
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-site': 'ghost-5' })
  await openPaywall(page)
  const onFive = await drawn()
  expect(onFive.five, 'the control: the two majors draw two boxes (§54)').not.toBe(onFive.six)
  expect(onFive.box, 'a Ghost 5 site gets 5\'s box').toBe(onFive.five)
  // no site: 6's, as before
  await page.setExtraHTTPHeaders({})
  await openPaywall(page)
  const unlinked = await drawn()
  expect(unlinked.box, 'no site gets 6\'s').toBe(unlinked.six)
})

// R-215 (the review of 5.24e) — SHOWN, THEN NOT. `surfaces-gone` is the surfaces site whose re-read answers the empty
// snapshot, held here until the strip is pointed at, so the answer takes a pointed-at row away. What the editor let go of
// is seen when the surface comes back: the Paywall's own re-read on entry, under `surfaces-later`, answers both again — and
// back on Home the strip's row carries no wash, because nothing points at it. (A CHOSEN row is let go by the same block,
// and no journey can see that half: the only second re-read is the Paywall's, and entering the Paywall lets every
// selection go by itself.)
test('R-215 (the review of 5.24e): a pointed-at Ghost row the re-read no longer shows is let go — when the surface comes back its row is not washed', async ({ page }) => {
  let release
  const answer = new Promise((go) => { release = go })
  let rereads = 0
  await page.route('**/app/harness/editor**', async (route) => {
    const r = route.request()
    // the re-read is the action whose body is the project id alone (5.21's stop); the opening's is held
    if (r.method() === 'POST' && r.headers()['next-action'] && r.postData() === JSON.stringify([HARNESS_PROJECT_ID]) && ++rereads === 1) await answer
    await route.continue()
  })
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-site': 'surfaces-gone' })
  await page.goto(HARNESS)
  await expect(canvasFrame(page).locator('#canvas > *').first()).toBeVisible()
  await expect.poll(() => rereads, 'the one re-read as the editor opens, held').toBe(1)
  expect((await shims(page)).surfaces, 'the control: the stored snapshot shows both').toBe(2)
  // the pointer over the strip, synthesized as the 5.21 stop synthesizes it: its row takes the wash
  const stripRow = page.locator('[data-layer-row="ghost:announcement-bar"]')
  await canvasFrame(page).locator('body').evaluate((body) => {
    const doc = body.ownerDocument
    const r = doc.querySelector('[data-ghost-surface="announcement-bar"]').getBoundingClientRect()
    doc.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerType: 'mouse', clientX: r.left + 200, clientY: r.top + r.height / 2 }))
  })
  // the wash as a class of its own: every row carries `hover:bg-coral-wash`, which a bare match would take for it
  const WASHED = /(^|\s)bg-coral-wash(\s|$)/
  await expect(stripRow, 'the control: the pointed-at row is washed').toHaveClass(WASHED)
  // the answer lands: the site shows neither surface now, so neither is drawn and the group is gone
  release()
  await expect.poll(async () => (await shims(page)).surfaces, 'the answer landed: no surface').toBe(0)
  await expect(page.locator('[data-ghost-rows]')).toHaveCount(0)
  // the surfaces come back — the Paywall's re-read on entry, answered with both — and Home lists both rows again
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-site': 'surfaces-later' })
  await page.locator('#editor-template').focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('[data-canvas="home"]')).toBeFocused()
  await page.keyboard.press('End')
  // Story 7.13: Editor cards is the last canvas row, Paywall the one above it — and since Story 7.16b "New template" and
  // Story 7.16a's "Manage routes" close the menu under its rule, so Paywall is three above the end
  await page.keyboard.press('ArrowUp')
  await page.keyboard.press('ArrowUp')
  await page.keyboard.press('ArrowUp')
  await page.keyboard.press('Enter')
  await expect(page.locator('iframe[title$="canvas"]')).toHaveAttribute('data-painted', 'paywall')
  await expect.poll(() => rereads, 'entering the Paywall re-checks').toBe(2)
  await page.locator('#editor-template').focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('[data-canvas="paywall"]')).toBeFocused()
  await page.keyboard.press('Home')
  await page.keyboard.press('Enter')
  await expect(page.locator('iframe[title$="canvas"]')).toHaveAttribute('data-painted', 'home')
  await expect.poll(async () => (await rows(page)).all.filter((k) => k.startsWith('ghost:')), 'both rows, once the site shows both again').toEqual(GS.GHOST_ROWS.map((r) => `ghost:${r.id}`))
  await expect(stripRow, 'nothing points at the strip: its row is not washed').not.toHaveClass(WASHED)
})

/** every `title:~` read the page sends Ghost, as DW-248's stops count them */
const searchesOf = (page) => {
  const searches = []
  page.on('request', (r) => {
    const filter = r.method() === 'GET' && r.url().includes('/ghost/api/content/posts/') ? new URL(r.url()).searchParams.get('filter') : null
    if (filter?.startsWith('title:~')) searches.push(filter)
  })
  return searches
}

test('DW-248 (the review of 5.24e): the Link Picker\'s search is one read at Ghost whose found post is listed, with no capped line while it is in force — and a pasted address is no search', async ({ page }) => {
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-site': 'surfaces' })
  const site = await answeringSite(page, { capped: true })
  const searches = searchesOf(page)
  await open(page)
  await expect(page.locator('iframe[title$="canvas"]'), 'the control: drawn from the site').toHaveAttribute('data-source', 'site')
  // the first section whose panel holds a link control, found on the page — never named here
  const link = page.locator('#editor-controls button[popovertarget$="-link"]').first()
  for (const key of (await rows(page)).all.filter((k) => !k.startsWith('ghost:'))) {
    await select(page, key)
    await openEveryGroup(page)
    if ((await link.count()) > 0) break
  }
  await expect(link, 'the harness must carry a section with a link control').toHaveCount(1)
  await link.focus()
  await page.keyboard.press('Enter')
  const panel = page.locator('[role="dialog"]:popover-open')
  await expect(panel.locator('input[type="search"]')).toBeFocused()
  await expect(panel.locator('[data-link-capped]'), 'the capped line, before a term').toBeVisible()
  await page.keyboard.type('zq')
  await expect.poll(() => searches, 'the term is one read at Ghost').toEqual(["title:~'zq'"])
  await expect(panel, 'and the post it found is listed').toContainText(site.found('zq'))
  await expect(panel.locator('[data-link-capped]'), 'no capped line while the search at Ghost is in force').toHaveCount(0)
  // a pasted address is no search: nothing more is asked, and the line is back
  await page.keyboard.press('ControlOrMeta+a')
  await page.keyboard.insertText('https://example.com/zq-elsewhere')
  await page.waitForTimeout(LIVE.SEARCH_DEBOUNCE_MS + 1200)
  expect(searches, 'an address is never a posts search').toEqual(["title:~'zq'"])
  await expect(panel.locator('[data-link-capped]')).toBeVisible()
})

test('DW-248 (the review of 5.24e): the Data group\'s hand-picked search is one read at Ghost whose found post is listed, with no capped line while it is in force', async ({ page }) => {
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-site': 'surfaces' })
  const site = await answeringSite(page, { capped: true })
  const searches = searchesOf(page)
  await open(page)
  await expect(page.locator('iframe[title$="canvas"]'), 'the control: drawn from the site').toHaveAttribute('data-source', 'site')
  // a secondary feed, Hand-picked — the 5.19 stop's walk
  await select(page, await placeSecondGrid(page))
  const data = await openData(page)
  await data.locator('button[id$="-source"]').focus()
  await page.keyboard.press('Enter')
  await menuTo(page, LIB.POST_SOURCE_WORDS.picked)
  await page.keyboard.press('Enter')
  await expect(data.locator('button[id$="-source"]')).toContainText(LIB.POST_SOURCE_WORDS.picked)
  await data.locator('button[id$="-search"]').focus()
  await page.keyboard.press('Enter')
  const panel = page.locator('[role="dialog"]:popover-open')
  await expect(panel.locator('input[type="search"]')).toBeFocused()
  await expect(panel.locator('[data-picks-capped]'), 'the capped line, before a term').toBeVisible()
  await page.keyboard.type('zx')
  await expect.poll(() => searches, 'the term is one read at Ghost').toEqual(["title:~'zx'"])
  await expect(panel, 'and the post it found is listed').toContainText(site.found('zx'))
  await expect(panel.locator('[data-picks-capped]'), 'no capped line while the search at Ghost is in force').toHaveCount(0)
})

test('DW-290 (Story 5.24e): after the paint and before any gesture the canvas already holds the chrome\'s faces — and no chrome is drawn', async ({ page }) => {
  await open(page)
  const faces = () => canvasFrame(page).locator('body').evaluate((body) =>
    [...body.ownerDocument.fonts].filter((f) => f.family.replace(/["']/g, '').startsWith('inflozo-chrome')).length)
  await expect.poll(faces, { message: 'the chrome\'s faces, added in idle time' }).toBeGreaterThan(0)
  expect(await canvasFrame(page).locator('[data-inflozo-chrome]').count(), 'and not one chrome host: preparing draws nothing').toBe(0)
})

const PREVIEW_WORDS = await import(new URL('../../apps/web/lib/preview.ts', import.meta.url).href)

test('DW-229 · DW-226 (Story 5.24e): the selected list\'s held part is SAID once in the Controls panel, as the Rail\'s scrolling header is (9.1a) — and a part declared to run only below a width is chipped at Mobile and not at Desktop', async ({ page }) => {
  await open(page)
  const chips = () => inChrome(page, '[data-chrome="paused"]')
  const own = (await rows(page)).page
  const said = page.locator('#editor-controls [data-paused-said]')
  // the fixture ring's section (the last page row) holds its `marquee` still
  await select(page, own[own.length - 1])
  await expect.poll(chips, { message: 'the control: the list carries its chip' }).toBe(1)
  await expect(said, 'DW-229: said once, for a screen reader').toHaveCount(1)
  await expect(said).toHaveText(PREVIEW_WORDS.PAUSED_SAID)
  // the Rail's header shrinks as the page scrolls (Story 9.1a's `header-scroll`), so it is said too — once, as its own
  await select(page, (await rows(page)).site[0])
  await expect(said).toHaveCount(1)
  // DW-226: the same part declared to run only BELOW 768 — at Desktop it never moves on the site, so it is not paused
  await page.frameLocator('iframe[title$="canvas"]').locator('.cx__features').evaluate((el) => el.setAttribute('data-module', 'marquee:768'))
  await select(page, own[own.length - 1])
  await panelsSettle(page)
  expect(await chips(), 'no chip at Desktop').toBe(0)
  await expect(said).toHaveCount(0)
  await page.locator('section[aria-label="Canvas"]').focus()
  await page.keyboard.press('3')
  await expect.poll(chips, { message: 'and one at Mobile, where it runs' }).toBe(1)
})

test('DW-281 (Story 5.24e): every Layers row and every rail tile draws its own kind\'s picture — S4\'s five at 1440, D8\'s at 1024', async ({ page, browser }) => {
  /** the picture a row's kind is drawn with, read off the harness's own layer names ("A17 — Three Up"): S4 draws five,
   *  and every other kind (the fixture ring's among them) draws Hero's */
  const expected = (name) => ({ A1: 'header', A4: 'hero', A17: 'grid', A22: 'newsletter', A3: 'footer' })[name.split(' — ')[0]] ?? 'hero'
  await page.setViewportSize({ width: 1440, height: 900 })
  await open(page)
  const drawn = await page.locator('[data-layer-row]').evaluateAll((rows) =>
    rows.map((r) => ({ name: r.querySelector('button')?.textContent?.trim() ?? '', glyph: r.querySelector('[data-glyph]')?.getAttribute('data-glyph') ?? null })))
  expect(drawn.length, 'the control: Layers has rows').toBeGreaterThan(1)
  expect(new Set(drawn.map((d) => d.glyph)).size, 'the harness shows more than one kind, so one picture for all would fail').toBeGreaterThan(1)
  for (const { name, glyph } of drawn) expect(glyph, `${name}'s row`).toBe(expected(name))
  await page.setViewportSize({ width: 1024, height: 768 })
  await expect(page.locator('[data-rail-row]').first()).toBeVisible()
  const tiles = await page.locator('[data-rail-row]').evaluateAll((all) =>
    all.map((t) => ({ name: t.getAttribute('aria-label').replace(/, hidden$/, ''), glyph: t.querySelector('[data-glyph]')?.getAttribute('data-glyph') ?? null })))
  for (const { name, glyph } of tiles) expect(glyph, `${name}'s tile`).toBe(expected(name))
  // the Footer's picture, on the harness's stand-in footer — A3 ships no design until Story 9.9. In a context of its own:
  // this one's editor opens from the copy its first open kept on the device, which has no footer
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, extraHTTPHeaders: { 'x-inflozo-harness-stand-ins': 'on' } })
  const standing = await context.newPage()
  await open(standing)
  const footer = await standing.locator('[data-layer-row^="site:"]').last().evaluate((r) =>
    ({ name: r.querySelector('button')?.textContent?.trim() ?? '', glyph: r.querySelector('[data-glyph]')?.getAttribute('data-glyph') ?? null }))
  await context.close()
  expect(footer.name, 'the control: the site band ends with the stand-in footer').toMatch(/^A3 — /)
  expect(footer.glyph, `${footer.name}'s row`).toBe('footer')
})

test('DW-187 (Story 5.24e): ⌥↑ on a site-wide footer does nothing at its band\'s end — the footer stays below the header, so Layers\' order stays the page\'s', async ({ page }) => {
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-stand-ins': 'on' })
  await open(page)
  const { site, page: own } = await rows(page)
  expect(site, 'the control: the header, then the stand-in footer').toHaveLength(2)
  // the key is live: a page row moves down one
  await page.locator(`[data-layer-row="${own[0]}"]`).focus()
  await page.keyboard.press('Alt+ArrowDown')
  await expect.poll(async () => (await rows(page)).page[1], { message: 'the control: ⌥↓ moves a page row' }).toBe(own[0])
  // …and ⌥↑ on the footer, at the top of its band, moves nothing
  await page.locator(`[data-layer-row="${site[1]}"]`).focus()
  await page.keyboard.press('Alt+ArrowUp')
  await panelsSettle(page)
  expect((await rows(page)).site, 'the footer stayed below the header').toEqual(site)
  // and the page agrees: the header's section is the canvas's first, the footer's its last
  const order = await page.frameLocator('iframe[title$="canvas"]').locator('#canvas').evaluate((c) => [...c.children].length)
  expect(order, 'the canvas still draws every section').toBeGreaterThan(2)
  await select(page, site[0])
  await expect.poll(() => selectedPlace(page), { message: 'the header\'s section is the canvas\'s first' }).toBe(0)
  await select(page, site[1])
  await expect.poll(() => selectedPlace(page), { message: 'the footer\'s section is the canvas\'s last' }).toBe(order - 1)
})

const REVIEW = await import(new URL('../../apps/web/lib/controls-review.ts', import.meta.url).href)

test('DW-198 (Story 5.24e): the Background role\'s dots are the colours the canvas paints in the mode showing — light, and after `.` dark', async ({ page }) => {
  await open(page)
  await select(page, (await rows(page)).page[0])
  await openEveryGroup(page)
  /** each dot against the canvas's own token for its role, in the mode the canvas shows; colours normalised by one probe */
  const compare = () => page.evaluate((tokens) => {
    const doc = document.querySelector('iframe[title$="canvas"]').contentDocument
    const probe = document.createElement('span')
    document.body.append(probe)
    const norm = (c) => {
      probe.style.color = ''
      probe.style.color = c.trim()
      return getComputedStyle(probe).color
    }
    const group = [...document.querySelectorAll('#editor-controls [role="radiogroup"]')]
      .find((g) => /Background/.test(document.getElementById(g.getAttribute('aria-labelledby'))?.textContent ?? ''))
    const dots = [...(group?.querySelectorAll('[role="radio"][data-role]') ?? [])]
      .filter((b) => tokens[b.dataset.role] !== undefined)
      .map((b) => ({
        role: b.dataset.role,
        dot: norm(getComputedStyle(b.querySelector('span')).backgroundColor),
        canvas: norm(getComputedStyle(doc.documentElement).getPropertyValue(tokens[b.dataset.role])),
      }))
    probe.remove()
    return { mode: doc.documentElement.getAttribute('data-mode'), dots }
  }, REVIEW.ROLE_TOKENS)
  const light = await compare()
  expect(light.mode).toBe('light')
  expect(light.dots.length, 'the control: the role offers coloured dots').toBeGreaterThan(1)
  for (const d of light.dots) expect(d.dot, `light: ${d.role}`).toBe(d.canvas)
  await page.locator('section[aria-label="Canvas"]').focus()
  await page.keyboard.press('.')
  await expect.poll(async () => (await compare()).mode).toBe('dark')
  const dark = await compare()
  expect(dark.dots.map((d) => d.canvas), 'the control: the canvas\'s dark tokens are other colours than its light ones').not.toEqual(light.dots.map((d) => d.canvas))
  for (const d of dark.dots) expect(d.dot, `dark: ${d.role}`).toBe(d.canvas)
})

test('DW-282 (Story 5.24e): a design declaring a prop and a control of one name draws both read-only rows with no duplicate key', async ({ page }) => {
  const duplicate = []
  page.on('console', (m) => { if (/Encountered two children with the same key/.test(m.text())) duplicate.push(m.text()) })
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-lock': 'reader' })
  await open(page)
  // a22/1, the Inline Row, declares a `blurb` prop and a `blurb` control — reading along, both rows are wrapped read-only
  const inline = await page.locator('[data-layer-row]').evaluateAll((all) =>
    all.find((r) => /Inline Row/.test(r.textContent ?? ''))?.dataset.layerRow ?? null)
  expect(inline, 'the control: the Inline Row is on the harness Home').not.toBeNull()
  await select(page, inline)
  await openEveryGroup(page)
  await panelsSettle(page)
  expect(duplicate, 'React warns of no duplicate key').toEqual([])
})

test.describe('DW-207 (Story 5.24e): the Section Picker\'s three leftovers', () => {
  /** the picker opened from the canvas with ⌘K */
  const openPicker = async (page) => {
    await page.locator('section[aria-label="Canvas"]').focus()
    await page.keyboard.press('ControlOrMeta+k')
    await expect(picker(page)).toBeVisible()
  }
  const refusal = (page) => picker(page).locator('p[role="status"]')

  test('R-37\'s refusal clears as soon as the customer types a search', async ({ page }) => {
    // the stand-in post content layout (`harness/stand-ins.ts`) makes R-37's one refusal reachable with no database
    await page.setExtraHTTPHeaders({ 'x-inflozo-harness-stand-ins': 'on' })
    await page.goto(`${HARNESS}/post`)
    await expect(page.locator('iframe[title$="canvas"]')).toHaveAttribute('data-painted', 'post')
    const add = async () => {
      await openPicker(page)
      await picker(page).locator('[data-cell][data-design="a25/1"]').focus()
      await page.keyboard.press('Enter')
    }
    await add()
    await expect(picker(page), 'the first one is placed').toHaveCount(0)
    await add()
    await expect(refusal(page), 'the control: the second is refused, in the picker').toContainText('this layout already prints the article')
    await page.locator('#picker-search').focus()
    await page.keyboard.type('g')
    await expect(refusal(page), 'typing a search lets it go').toHaveText('')
  })

  test('a category chosen, then a search typed: the rail\'s checked row is All sections, as the header says', async ({ page }) => {
    await open(page)
    await openPicker(page)
    const all = picker(page).locator('[role="radio"]').first()
    await expect(all).toHaveAttribute('aria-checked', 'true')
    // the rail's one tab stop, then ↓ to the first category
    await all.focus()
    await page.keyboard.press('ArrowDown')
    await expect(all, 'the control: a category is chosen').toHaveAttribute('aria-checked', 'false')
    await page.locator('#picker-search').focus()
    await page.keyboard.type('grid')
    await expect(all, 'a search is over every section, so All sections is the checked row').toHaveAttribute('aria-checked', 'true')
    await expect(picker(page).locator('h2')).toHaveText('All sections')
  })

  test('⌘K inside the picker comes back to its search with the words selected', async ({ page }) => {
    await open(page)
    await openPicker(page)
    await page.locator('#picker-search').focus()
    await page.keyboard.type('grid')
    await page.keyboard.press('Tab')
    await page.keyboard.press('Tab')
    await expect(page.locator('#picker-search'), 'the control: focus has left the search').not.toBeFocused()
    await page.keyboard.press('ControlOrMeta+k')
    await expect(page.locator('#picker-search')).toBeFocused()
    expect(await page.locator('#picker-search').evaluate((el) => [el.selectionStart, el.selectionEnd]), 'the words selected, from the first to the last').toEqual([0, 4])
  })
})

test('DW-275 (Story 5.24e): the Paywall\'s post-body sheet is no part of the canvas document — Home has none, and the first Paywall paint brings it, styled, at the cut', async ({ page }) => {
  await open(page)
  await expect(canvasFrame(page).locator('[data-order="2b-surface"]'), 'Home\'s canvas carries no post-body sheet').toHaveCount(0)
  // THE SHEET IS HELD IN FLIGHT, and a paint is asked for meanwhile — View as, whose change of visitor is a repaint
  // (`chooseVisitor`), where `.` is only a re-stamp: none may draw the article before its sheet is in force, or the
  // article is drawn unstyled and the cut measured on it
  let asked = false
  let release
  const held = new Promise((done) => { release = done })
  await page.route((url) => url.searchParams.get('sheet') === 'surface', async (route) => {
    asked = true
    await held
    await route.continue()
  })
  await canvasFrame(page).locator('body').evaluate((body) => {
    const doc = body.ownerDocument
    doc.defaultView.__unstyled = 0
    new doc.defaultView.MutationObserver(() => {
      if (doc.querySelector('.gh-content') && !doc.querySelector('[data-order="2b-surface"]')?.sheet) doc.defaultView.__unstyled++
    }).observe(doc, { subtree: true, childList: true })
  })
  // to the Paywall: the switcher's last row
  await page.locator('#editor-template').focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('[data-canvas="home"]')).toBeFocused()
  await page.keyboard.press('End')
  // Story 7.13: Editor cards is the last canvas row, Paywall the one above it — and since Story 7.16b "New template" and
  // Story 7.16a's "Manage routes" close the menu under its rule, so Paywall is three above the end
  await page.keyboard.press('ArrowUp')
  await page.keyboard.press('ArrowUp')
  await page.keyboard.press('ArrowUp')
  await expect(page.locator('[data-canvas="paywall"]')).toBeFocused()
  await page.keyboard.press('Enter')
  await expect.poll(() => asked, { message: 'the control: the Paywall asked for its sheet' }).toBe(true)
  const visitor = await viewAsOf(page)
  await viewAs(page, 'paid')
  expect(await viewAsOf(page), 'the control: the visitor changed — a repaint asked for — while the sheet was in flight').not.toBe(visitor)
  await panelsSettle(page)
  release()
  await expect(page.locator('iframe[title$="canvas"]')).toHaveAttribute('data-painted', 'paywall')
  expect(await canvasFrame(page).locator('body').evaluate((b) => b.ownerDocument.defaultView.__unstyled), 'no article was drawn before its sheet').toBe(0)
  const look = await canvasFrame(page).locator('body').evaluate((body) => {
    const doc = body.ownerDocument
    const sheet = doc.querySelector('[data-order="2b-surface"]')
    const cut = doc.querySelector('[data-inflozo-cut], [data-inflozo-gated]')?.getBoundingClientRect()
    return {
      tag: sheet?.tagName ?? null, media: sheet?.media ?? null,
      grid: getComputedStyle(doc.querySelector('.gh-content')).display,
      cut: cut ? cut.top : null, height: doc.defaultView.innerHeight, scrolled: doc.defaultView.scrollY,
    }
  })
  expect(look.tag, 'the sheet is linked in, beside the document').toBe('LINK')
  expect(look.media, 'and on, for the surface').toBe('all')
  expect(look.grid, 'the article is drawn with it — never unstyled').toBe('grid')
  expect(look.scrolled, 'the canvas opened at the cut, measured on the styled article').toBeGreaterThan(0)
  expect(look.cut !== null && look.cut >= 0 && look.cut <= look.height, JSON.stringify(look)).toBe(true)
})

test('DW-303 (Story 5.24e): under `next dev`\'s StrictMode the connect wizard\'s Connect sends its action — never stuck on "Connecting…"', async ({ page }) => {
  // the browser's content-key check reaches a Ghost first: answered here, CORS and all, as a real one answers it
  await page.route('https://harness-ghost.example/ghost/api/content/settings/**', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': 'GET' },
      body: JSON.stringify({ settings: {} }),
    }))
  // the action's POST is aborted: what is asserted is that it LEAVES (the harness has no database to connect to)
  await page.route('**/app/harness/connect', (route) => (route.request().method() === 'POST' ? route.abort() : route.continue()))
  await page.goto('/app/harness/connect')
  // hydrated: Next's own route announcer is in the page, or the form would post natively and prove nothing
  await page.locator('next-route-announcer').waitFor({ state: 'attached' })
  await page.locator('#s2b-api-url').fill('https://harness-ghost.example')
  await page.locator('#s2b-admin-key').fill(`${'a'.repeat(24)}:${'b'.repeat(64)}`)
  await page.locator('#s2b-content-key').fill('c'.repeat(26))
  const sent = page.waitForRequest((r) => r.method() === 'POST' && r.headers()['next-action'] !== undefined, { timeout: 15_000 })
  await page.locator('form button[type="submit"]').focus()
  await page.keyboard.press('Enter')
  await sent
})

/* STORY 6.6 (review, 2026-10-05) — DW-70's bound had no committed check: Dev measured it on a scratch page and after that
   only the deployed probe did, so the rail's form could be given its box back with CI green. And the list had no floor:
   in a short window from `tablet` up it shrank to a sliver under presses that stayed. `/app/harness/brand` mounts the real
   `BrandPanel` with stand-in rows, in both chromes; nothing is pressed, and nothing is counted (standing rule 4) — the
   cards, their height and the gap between them are read off the page, and `cap` is `lib/plan`'s own number. */
test('6.6 · DW-70 · the Which project? cards scroll inside the rail from tablet up, with a floor of two cards; below tablet the panel scrolls as one', async ({ page }) => {
  /** every box the row is about, with the window where it was left */
  const read = () => page.locator('[data-brand-cards]').evaluate((list) => {
    const box = (el) => { const r = el.getBoundingClientRect(); return { top: r.top, bottom: r.bottom } }
    const scrolls = (el) => ({ ...box(el), overflow: getComputedStyle(el).overflowY, content: el.scrollHeight, room: el.clientHeight })
    const rail = list.closest('aside')
    const cards = [...list.children].map(box)
    return {
      list: scrolls(list), rail: scrolls(rail), body: scrolls(rail.parentElement),
      cards: cards.length, card: cards[0].bottom - cards[0].top, gap: cards[1].top - cards[0].bottom,
      chooser: box(list.closest('fieldset')), caption: box(rail.querySelector('#brand-caption')),
      presses: [...rail.querySelectorAll('button[type="submit"]')].map(box),
      focus: document.activeElement ? box(document.activeElement.closest('label') ?? document.activeElement) : null,
      window: { height: innerHeight, scrolled: scrollY, content: document.documentElement.scrollHeight },
    }
  })
  const show = async (width, height, projects, chrome) => {
    await page.setViewportSize({ width, height })
    await page.goto(`/app/harness/brand?projects=${projects}${chrome === 'page' ? '&chrome=page' : ''}`)
    await expect(page.locator('[data-brand-cards]')).toBeVisible()
    return read()
  }
  /** a pixel of slack, and no more: these are sub-pixel boxes */
  const within = (inner, outer) => inner.top >= outer.top - 1 && inner.bottom <= outer.bottom + 1

  for (const chrome of ['popup', 'page']) {
    // THE CONTROL: with three cards there is room for all of them, so nothing scrolls anywhere
    const few = await show(1440, 900, 3, chrome)
    expect(few.cards, `${chrome}: the control — three cards`).toBe(3)
    expect(few.list.content, `${chrome}: three cards fit the list`).toBeLessThanOrEqual(few.list.room)
    expect(few.rail.content, `${chrome}: and the rail`).toBeLessThanOrEqual(few.rail.room)
    expect(few.window.content, `${chrome}: and the window`).toBeLessThanOrEqual(few.window.height)

    // THE BOUND, from `tablet` up: the list is the scroller, and the caption and both presses are on the screen unscrolled
    for (const [width, height] of [[1440, 900], [834, 1112]]) {
      const at = `${chrome} at ${width}×${height}`
      const m = await show(width, height, 'cap', chrome)
      expect(m.cards, `${at}: the control — the cap is more cards than the three that fit`).toBeGreaterThan(few.cards)
      expect(m.list.overflow, `${at}: the card list scrolls`).toBe('auto')
      expect(m.list.content, `${at}: and has more cards than room`).toBeGreaterThan(m.list.room)
      expect(m.rail.content, `${at}: the rail itself does not scroll`).toBeLessThanOrEqual(m.rail.room)
      expect(m.window.scrolled, `${at}: the window was never scrolled`).toBe(0)
      const screen = { top: 0, bottom: m.window.height }
      expect(m.presses.length, `${at}: Use your brand and Skip`).toBe(2)
      for (const part of [m.caption, ...m.presses]) expect(within(part, screen) && within(part, m.rail), `${at}: the caption and both presses are in view — ${JSON.stringify(m)}`).toBe(true)
      expect(m.list.bottom, `${at}: the list ends above the caption`).toBeLessThanOrEqual(m.caption.top)
    }

    // THE TICKED CARD IS THE FIRST CARD (Question 5): pre-selected on the LAST row, it is drawn first and in view, and
    // the rest keep their order. The control is the same page with the first row pre-selected: the rows' own order.
    const order = () => page.locator('[data-brand-cards] input[type="radio"]').evaluateAll((radios) => radios.map((r) => ({ value: r.value, checked: r.checked })))
    await page.goto(`/app/harness/brand?projects=cap${chrome === 'page' ? '&chrome=page' : ''}`)
    const plain = await order()
    expect(plain.map((r) => r.checked).indexOf(true), `${chrome}: the control — the first row pre-selected is the first card`).toBe(0)
    await page.goto(`/app/harness/brand?projects=cap&target=last${chrome === 'page' ? '&chrome=page' : ''}`)
    const sorted = await order()
    const last = plain[plain.length - 1].value
    expect(sorted.filter((r) => r.checked).map((r) => r.value), `${chrome}: one card is ticked, the last row's`).toEqual([last])
    expect(sorted.map((r) => r.value), `${chrome}: the ticked card first, the rest in their own order`).toEqual([last, ...plain.slice(0, -1).map((r) => r.value)])
    const ticked = await page.locator('[data-brand-cards] label').first().evaluate((el) => { const r = el.getBoundingClientRect(); const s = el.parentElement.getBoundingClientRect(); return r.top >= s.top - 1 && r.bottom <= s.bottom + 1 })
    expect(ticked, `${chrome}: and it is inside the list's visible part, unscrolled`).toBe(true)

    // BELOW `tablet` nothing is bounded: the list is as tall as its cards and the panel's one body scrolls
    const phone = await show(390, 844, 'cap', chrome)
    expect(phone.list.overflow, `${chrome} at 390: the list is not a scroller`).toBe('visible')
    expect(phone.list.content, `${chrome} at 390: it is as tall as its cards`).toBeLessThanOrEqual(phone.list.room)
    expect(phone.rail.overflow, `${chrome} at 390: nor is the rail`).toBe('visible')
    expect(phone.body.overflow, `${chrome} at 390: the panel's body scrolls, as one page`).toBe('auto')
    expect(phone.body.content, `${chrome} at 390`).toBeGreaterThan(phone.body.room)

    // THE FLOOR, in a short window from `tablet` up: two cards stay, and the RAIL scrolls — to a card and to each press
    const short = await show(844, 390, 'cap', chrome)
    const at = `${chrome} at 844×390`
    expect(short.list.overflow, `${at}: the control — still the bounded layout`).toBe('auto')
    expect(short.list.room, `${at}: the list keeps two cards — ${JSON.stringify(short)}`).toBeGreaterThanOrEqual(2 * short.card + short.gap)
    expect(short.rail.overflow, `${at}: the rail is the scroller now`).toBe('auto')
    expect(short.rail.content, `${at}: and it scrolls`).toBeGreaterThan(short.rail.room)
    expect(short.chooser.bottom, `${at}: the chooser ends above the caption — nothing over anything`).toBeLessThanOrEqual(short.caption.top)
    expect(short.list.bottom, `${at}: and so does its list`).toBeLessThanOrEqual(short.caption.top)
    expect(short.caption.bottom, `${at}: the caption above Use your brand`).toBeLessThanOrEqual(short.presses[0].top)
    expect(short.presses[0].bottom, `${at}: Use your brand above Skip`).toBeLessThanOrEqual(short.presses[1].top)
    const rail = page.locator('aside', { has: page.locator('[data-brand-cards]') })
    for (const [name, target] of [
      ['the last card', rail.locator('[data-brand-cards] input[type="radio"]').last()],
      ['Use your brand', rail.locator('button[type="submit"]').first()],
      ['Skip', rail.locator('button[type="submit"]').last()],
    ]) {
      // focus scrolls what it lands on into view, as Tab does — the keyboard's own way down a rail
      await target.focus()
      const m = await read()
      expect(within(m.focus, m.rail) && within(m.focus, { top: 0, bottom: m.window.height }), `${at}: ${name} comes into view — ${JSON.stringify(m.focus)} in ${JSON.stringify(m.rail)}`).toBe(true)
    }
  }
})

// ── Story 7.3 — D5f, the empty template warning (FR-I1) ───────────────────────────────────────────────────────────────

const EDITOR = await import(new URL('../../apps/web/lib/editor.ts', import.meta.url).href)

test('7.3 · D5f: the last section leaving Signup asks first, on Keep it — Esc and Keep it change nothing, Delete section removes it, and no other removal asks', async ({ page }) => {
  // the stand-in members page (`harness/stand-ins.ts`): nothing can sit on Signup until Story 10.100, so this is the
  // warning's only proof before then (Question 3)
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-stand-ins': 'on' })
  await page.goto(`${HARNESS}/custom-signup`)
  await expect(page.locator('iframe[title$="canvas"]')).toHaveAttribute('data-painted', 'custom-signup')
  const mark = (state) => page.locator(`[data-canvas="custom-signup"] [data-mark="${state}"]`)
  await expect(mark('empty'), 'the control: Signup starts Empty').toHaveCount(1)
  const ask = page.locator('dialog[aria-labelledby="editor-empty-title"]')
  const keepIt = page.locator('dialog[open] [data-cancel]')
  /** ⌘K from the canvas, and the stand-in placed */
  const place = async () => {
    await page.locator('section[aria-label="Canvas"]').focus()
    await page.keyboard.press('ControlOrMeta+k')
    await expect(picker(page)).toBeVisible()
    await picker(page).locator('[data-cell][data-design="a30/1"]').focus()
    await page.keyboard.press('Enter')
    await expect(picker(page)).toHaveCount(0)
  }
  await place()
  await expect.poll(async () => (await rows(page)).page).toHaveLength(1)
  await expect(mark('designed'), 'Signup is designed now').toHaveCount(1)
  const [own] = (await rows(page)).page
  const all = (await rows(page)).all.length

  // the Delete key: D5f opens on Keep it, in its words; Escape changes nothing
  await select(page, own)
  const quiet = await said(page)
  await page.keyboard.press('Delete')
  await expect(ask).toBeVisible()
  await expect(keepIt).toBeFocused()
  await expect(keepIt).toHaveText(EDITOR.EMPTY_TEMPLATE_ASK.cancel)
  await expect(page.locator('#editor-empty-title')).toHaveText(EDITOR.EMPTY_TEMPLATE_ASK.title(EDITOR.CANVASES['custom-signup'].label))
  await expect(page.locator('#editor-empty-body')).toHaveText(EDITOR.EMPTY_TEMPLATE_ASK.body(EDITOR.CANVASES['custom-signup'].file).join(''))
  await page.keyboard.press('Escape')
  await expect(ask).toBeHidden()
  await panelsSettle(page)
  expect((await rows(page)).all, 'Escape changes nothing').toHaveLength(all)
  expect(await said(page), 'and says nothing').toBe(quiet)

  // Hide is not emptying (FR-D5): Space on the row hides it and asks nothing, and a second Space shows it again
  await page.locator(`[data-layer-row="${own}"]`).focus()
  await page.keyboard.press(' ')
  await expect(page.locator(`[data-layer-row="${own}"] [popover] button`).first(), 'the control: it is hidden').toHaveText('Show')
  await expect(ask, 'Hide asks nothing').toBeHidden()
  await page.keyboard.press(' ')
  await expect(page.locator(`[data-layer-row="${own}"] [popover] button`).first()).toHaveText('Hide')

  // Layers ⋯ Delete, the second gesture, takes the same door: D5f again, and Keep it changes nothing
  await rowItem(page, own, 'Delete')
  await expect(ask).toBeVisible()
  await expect(keepIt).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(ask).toBeHidden()
  await panelsSettle(page)
  expect((await rows(page)).all, 'Keep it changes nothing').toHaveLength(all)

  // Delete again, Tab, Enter: the section goes, it is said, and the template is left Empty
  await select(page, own)
  await page.keyboard.press('Delete')
  await expect(keepIt).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(page.locator('dialog[open] button:focus')).toHaveText(EDITOR.EMPTY_TEMPLATE_ASK.confirm)
  await page.keyboard.press('Enter')
  await expect(ask).toBeHidden()
  await expect.poll(async () => (await rows(page)).page).toHaveLength(0)
  await expect.poll(() => said(page)).toMatch(/ removed$/)
  await expect(mark('empty'), 'the switcher shows Signup Empty').toHaveCount(1)

  // ⌘Z and ⇧⌘Z ask nothing: undo is the net
  await page.keyboard.press('ControlOrMeta+z')
  await expect.poll(async () => (await rows(page)).page).toHaveLength(1)
  await page.keyboard.press('ControlOrMeta+Shift+z')
  await expect.poll(async () => (await rows(page)).page).toHaveLength(0)
  await page.keyboard.press('ControlOrMeta+z')
  await expect.poll(async () => (await rows(page)).page).toHaveLength(1)
  await expect(ask, 'no undo or redo asked').toBeHidden()

  // a second section: deleting one of the two asks nothing
  await select(page, (await rows(page)).page[0])
  await place()
  await expect.poll(async () => (await rows(page)).page).toHaveLength(2)
  await select(page, (await rows(page)).page[1])
  await page.keyboard.press('Delete')
  await expect.poll(async () => (await rows(page)).page).toHaveLength(1)
  await expect(ask, 'one section stays, so nothing asks').toBeHidden()

  // and a standard canvas never asks: Post's last section goes with no warning. The harness hands Post no doc (its
  // `synthesized` is empty), so the post header is placed first and is then Post's one section
  await page.goto(`${HARNESS}/post`)
  await expect(page.locator('iframe[title$="canvas"]')).toHaveAttribute('data-painted', 'post')
  expect((await rows(page)).page, 'the control: Post starts with no section of its own').toHaveLength(0)
  await page.locator('section[aria-label="Canvas"]').focus()
  await page.keyboard.press('ControlOrMeta+k')
  await expect(picker(page)).toBeVisible()
  await picker(page).locator('[data-cell][data-design="a24/1"]').focus()
  await page.keyboard.press('Enter')
  await expect.poll(async () => (await rows(page)).page).toHaveLength(1)
  await select(page, (await rows(page)).page[0])
  await page.keyboard.press('Delete')
  // the rows emptying is the delete LANDING: an ask would have held it
  await expect.poll(async () => (await rows(page)).page).toHaveLength(0)
  await expect.poll(() => said(page)).toMatch(/ removed$/)
  await expect(ask, 'Post is no custom template').toBeHidden()
})

/* ── Story 7.4 — DW-331's browser proof: the canvas and the theme hash ONE key ─────────────────────────────────────
   The editor stamps a section's dark hook as `hookOf(sectionKey(<the place it fills>, instanceId))`, the key the compile
   hashes (`templateKeyOfFile`); on Home's page 1 the place is the row's own doc, so the hook is `hookOf` of the row's
   `data-layer-row` key, computed here in Node through the runtime. And `/pilots`, mounted in the harness, draws a
   Background set in Dark as that ground — the browser half of the source guards `dark-mode.test.ts` used to hold.
   `RUNTIME` is the runtime this file already imports (Story 5.19's DATA_WORDS). */

/** A roving radio group's choice moved to `name` with the arrows alone — greyed radios are skipped by the Kit's own
 *  `radioKeys`, so the presses are counted against the checked radio, never against a position. */
async function choose(page, group, name) {
  const names = (await group.locator('[role="radio"]').allInnerTexts()).map((t) => t.trim())
  expect(names, `${name} is offered`).toContain(name)
  const checked = async () => (await group.locator('[role="radio"][aria-checked="true"]').innerText()).trim()
  const step = names.indexOf(name) > names.indexOf(await checked()) ? 'ArrowRight' : 'ArrowLeft'
  await group.locator('[role="radio"][tabindex="0"]').focus()
  for (let n = 0; n < names.length && (await checked()) !== name; n++) await page.keyboard.press(step)
  await expect(group.locator('[role="radio"][aria-checked="true"]')).toHaveText(name)
}

test('7.4 · DW-331 · the hook on the canvas: a Background set in Dark stamps hookOf(the row\'s key), and Reset takes it away', async ({ page }) => {
  const canvas = await open(page)
  const key = (await rows(page)).page[0]
  await select(page, key)
  await page.locator('section[aria-label="Canvas"]').focus()
  await page.keyboard.press('.')
  await expect.poll(() => modeOf(page)).toBe('dark')
  const root = canvas.locator('#canvas [data-inflozo-selected]')
  await expect(root).toHaveCount(1)
  // THE CONTROL: no override in force, no hook — so the hook below is the change's doing
  expect(await root.getAttribute('data-instance')).toBeNull()
  await openEveryGroup(page)
  const ground = page.locator('#editor-controls').getByRole('radiogroup', { name: 'Background role' })
  await ground.locator('[role="radio"][tabindex="0"]').focus()
  await page.keyboard.press('ArrowRight')
  const hook = RUNTIME.hookOf(key)
  expect(hook).toMatch(RUNTIME.HOOK_RE)
  await expect.poll(() => root.getAttribute('data-instance')).toBe(hook)
  // …and the theme's key for the same section is that same key: Home's page 1 is the row's own doc
  expect(key).toBe(RUNTIME.sectionKey(LIB.templateKeyOfFile('home.hbs'), key.slice('home:'.length)))
  const reset = page.locator('#editor-controls button[aria-label="Reset Background role"]')
  await reset.focus()
  await page.keyboard.press('Enter')
  await expect.poll(() => root.getAttribute('data-instance')).toBeNull()
})

/** The first row of this page whose panel offers the Background role, selected, its groups open. */
async function withGround(page) {
  for (const key of (await rows(page)).page) {
    await select(page, key)
    await openEveryGroup(page)
    if ((await page.locator('#editor-controls').getByRole('radiogroup', { name: 'Background role' }).count()) > 0) return key
  }
  throw new Error('no section on this page offers the Background role')
}

test('7.4 · DW-331 · the PAINT door: a stored override is drawn with its hook on open, before any control is touched; a Light-only project draws none', async ({ page }) => {
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-override': 'on' })
  const canvas = await open(page)
  const key = (await rows(page)).page[0]
  const hook = RUNTIME.hookOf(key)
  // NO PRESS AT ALL: the hook below is the paint's doing, never a re-stamp's (the Sidebar and `.` both go through `slice`)
  await expect(canvas.locator(`#canvas [data-instance="${hook}"]`)).toHaveCount(1)
  await select(page, key)
  await expect(canvas.locator('#canvas [data-inflozo-selected]')).toHaveAttribute('data-instance', hook)
  // LIGHT-ONLY (AD-30): the same stored override, and no hook anywhere — the half above is its control
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-override': 'on', 'x-inflozo-harness-dark': 'off' })
  await open(page)
  await expect(page.locator('#editor-mode'), 'the control of the control: this really is a Light-only project').toHaveCount(0)
  await expect(canvas.locator('#canvas [data-instance]')).toHaveCount(0)
})

test('7.4 · DW-331 · a Tag page 2 that FOLLOWS page 1 carries page 1\'s hook — tag:, never tag-paged: — the defect this story closes', async ({ page }) => {
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-override': 'on' })   // gives the Tag canvas a doc of its own
  await page.goto(`${HARNESS}/tag`)
  const canvas = page.frameLocator('iframe[title$="canvas"]')
  await expect(page.locator('iframe[title$="canvas"]')).toHaveAttribute('data-painted', 'tag')
  await expect(page.locator('[data-layer-row]').first()).toBeVisible()
  await page.locator('body').focus()
  // page 1: a Background set in Dark stamps hookOf(tag:<id>), as on Home
  const key = await withGround(page)
  expect(key.startsWith('tag:')).toBe(true)
  const id = key.slice('tag:'.length)
  await page.locator('section[aria-label="Canvas"]').focus()
  await page.keyboard.press('.')
  await expect.poll(() => modeOf(page)).toBe('dark')
  await choose(page, page.locator('#editor-controls').getByRole('radiogroup', { name: 'Background role' }), 'Contrast')
  const hook = RUNTIME.hookOf(RUNTIME.sectionKey(LIB.templateKeyOfFile('tag.hbs'), id))
  await expect.poll(() => canvas.locator('#canvas [data-inflozo-selected]').getAttribute('data-instance')).toBe(hook)
  // page 2, FOLLOWING page 1: `tag.hbs` serves page 1's markup on every page, so the copy carries page 1's hook
  await toPageTwo(page)
  await expect(page.locator('#editor-layers [data-auto-generated="page-2"]'), 'page 2 follows').toBeVisible()
  const two = (await rows(page)).page.find((k) => k.endsWith(`:${id}`))
  expect(two, 'the copy shares page 1\'s id under page 2\'s key').toBe(RUNTIME.sectionKey('tag-paged', id))
  await expect(canvas.locator(`#canvas [data-instance="${hook}"]`)).toHaveCount(1)
  // THE CONTROL: the row key's own hook is another value, and it is on no root
  const paged = RUNTIME.hookOf(two)
  expect(paged).not.toBe(hook)
  await expect(canvas.locator(`#canvas [data-instance="${paged}"]`)).toHaveCount(0)
})

test('7.4 · DW-331 · /pilots draws a Background set in Dark: Contrast in Dark, the light ground in Light, Contrast in Dark again', async ({ page }) => {
  await page.goto('/app/harness/pilots')
  const iframe = page.locator('iframe[data-width]')
  const frame = page.frameLocator('iframe[data-width]')
  await expect(frame.locator('#canvas > *').first()).toBeVisible()
  /** the pilot's root: its `data-bg`, its computed fill, and the two grounds' colours resolved the same way */
  const ground = () => frame.locator('html').evaluate((html) => {
    const doc = html.ownerDocument
    const root = doc.querySelector('#canvas > *')
    const probe = doc.createElement('span')
    doc.body.append(probe)
    const as = (token) => {
      probe.style.backgroundColor = `var(${token})`
      return getComputedStyle(probe).backgroundColor
    }
    const out = { mode: html.getAttribute('data-mode'), bg: root?.getAttribute('data-bg') ?? null, fill: root ? getComputedStyle(root).backgroundColor : null, contrast: as('--bg-contrast'), page: as('--bg-page') }
    probe.remove()
    return out
  })
  await choose(page, page.locator('#pilot'), 'Inline Row')
  await expect(iframe).toHaveAttribute('data-pilot', 'a22/1')
  await choose(page, page.locator('#mode'), 'Dark')
  await expect.poll(async () => (await ground()).mode).toBe('dark')
  // THE CONTROL: before the change, Dark draws the base ground — and the two grounds are two colours, so the reads discriminate
  const before = await ground()
  expect(before.bg).toBe('base')
  expect(before.fill).toBe(before.page)
  expect(before.contrast).not.toBe(before.page)
  for (let guard = 0; guard < 12; guard++) {
    const collapsed = page.locator('#section-controls button[aria-expanded="false"]')
    if ((await collapsed.count()) === 0) break
    await collapsed.first().focus()
    await page.keyboard.press('Enter')
  }
  await choose(page, page.locator('#section-controls').getByRole('radiogroup', { name: 'Background role' }), 'Contrast')
  await expect.poll(async () => (await ground()).bg).toBe('contrast')
  const dark = await ground()
  expect(dark.fill, 'Dark draws the ground set in Dark').toBe(dark.contrast)
  await choose(page, page.locator('#mode'), 'Light')
  await expect.poll(async () => (await ground()).mode).toBe('light')
  const light = await ground()
  expect(light.bg, 'the override stayed a dark one').toBe('base')
  expect(light.fill).toBe(light.page)
  await choose(page, page.locator('#mode'), 'Dark')
  await expect.poll(async () => (await ground()).mode).toBe('dark')
  const again = await ground()
  expect(again.bg, 'a repaint takes the mode\'s slice too').toBe('contrast')
  expect(again.fill).toBe(again.contrast)
})

// ── Story 7.10 — promoting from the editor: the ↗ beside a row, "In Ghost", P0-1's lock pill and the four warnings ──────
//
// The harness header `x-inflozo-harness-promoted: on` hands the editor the rows Theme settings would have stored after
// promoting the fixture ring section's Show icons, Heading and Picture, the accent and (the review) the header's Sign in;
// without it, nothing is promoted —
// each stop's control, in a test of its own (a second load in one test would read the first's journal from this device,
// and the harness mints its instance ids per load). Every sentence is read from `THEME_WORDS` (the one list, R-170).

const SETTINGS = await import(new URL('../../apps/web/lib/theme-settings.ts', import.meta.url).href)
const THEME = SETTINGS.THEME_WORDS
const CUSTOM = await import(new URL('../../packages/section-runtime/src/custom-settings.ts', import.meta.url).href)
const PROMOTED = { 'x-inflozo-harness-promoted': 'on' }
const promoteAction = (page, name) => page.locator(`#editor-controls a[data-promote][aria-label="${THEME.promoteAction(name)}"]`)
const inGhost = (page, key) => page.locator(`#editor-controls [data-in-ghost="${key}"]`)
// the `?promote=` address is the harness project's Theme settings (`HARNESS_PROJECT_ID`, the journal stops' own)
const promoteAddress = (binding) => `/projects/${HARNESS_PROJECT_ID}/settings?promote=${encodeURIComponent(binding)}`
/** the canvas's P0-1 pills, read through the chrome layers' shadow roots (DW-182's reader) */
const canvasNotes = (page) => canvasFrame(page).locator('body').evaluate((body) =>
  [...body.ownerDocument.querySelectorAll('[data-inflozo-chrome]')]
    .flatMap((h) => [...(h.shadowRoot?.querySelectorAll('[data-chrome="note"]') ?? [])]).map((n) => n.textContent.trim()))
/** the panel's Content, Layout and Style groups, opened from the keyboard by name */
async function openRowGroups(page) {
  for (const name of ['content', 'layout', 'style']) {
    const group = page.locator(`#editor-controls button[id$="-group-${name}"]`)
    if ((await group.count()) === 0 || (await group.getAttribute('aria-expanded')) === 'true') continue
    await group.focus()
    await page.keyboard.press('Enter')
    await expect(group).toHaveAttribute('aria-expanded', 'true')
  }
}
const toRest = async (page) => {
  await page.locator('section[aria-label="Canvas"]').focus()
  await page.keyboard.press('Escape')
  await expect(page.locator('[data-style-pack-card]')).toBeVisible()
}

test('7.10 · the panel\'s ↗ beside a switch, a choice, a rich text and a picture opens Theme settings on exactly that one; a stepper, a universal and a link have none; the Style Pack card carries the accent\'s', async ({ page }) => {
  await open(page)
  const key = await selectRinged(page)
  const id = key.slice(key.indexOf(':') + 1)
  await openRowGroups(page)
  for (const [name, binding] of [['Show icons', `control:${id}:icons`], ['Card style', `control:${id}:card`], ['Heading', `prop:${id}:heading`], ['Picture', `prop:${id}:picture`]]) {
    await expect(promoteAction(page, name), name).toHaveAttribute('href', promoteAddress(binding))
    await expect(promoteAction(page, name)).toHaveAttribute('title', THEME.promoteAction(name))
  }
  // never offered: a stepper (Ghost has no number type), a universal, and a link
  for (const name of ['Columns', 'Background role', 'Link', 'Next issue']) await expect(promoteAction(page, name), name).toHaveCount(0)
  // nothing is promoted here, so nothing carries the tag (the next stop's control)
  await expect(page.locator('#editor-controls [data-in-ghost]')).toHaveCount(0)
  // the action is a tab stop beside its label
  await promoteAction(page, 'Show icons').focus()
  await expect(promoteAction(page, 'Show icons')).toBeFocused()
  await toRest(page)
  await expect(page.locator('[data-style-pack-accent] a[data-promote]')).toHaveAttribute('href', promoteAddress('token:accent'))
  await expect(page.locator('[data-style-pack-accent] [data-in-ghost]')).toHaveCount(0)
})

test('7.10 · promoted (the harness header): Show icons, Heading and Picture carry "In Ghost" with its title in place of the ↗, an unpromoted control keeps its ↗, and the card\'s accent is In Ghost', async ({ page }) => {
  await page.setExtraHTTPHeaders(PROMOTED)
  await open(page)
  await selectRinged(page)
  await openRowGroups(page)
  for (const [key, name] of [['show_icons', 'Show icons'], ['heading', 'Heading'], ['picture', 'Picture']]) {
    await expect(inGhost(page, key), key).toHaveText(THEME.inGhost)
    await expect(inGhost(page, key)).toHaveAttribute('title', THEME.inGhostTitle(key))
    await expect(promoteAction(page, name), `${name} has no ↗ once promoted`).toHaveCount(0)
  }
  // the control: a control nothing promoted keeps its action
  await expect(promoteAction(page, 'Card style')).toHaveCount(1)
  await toRest(page)
  await expect(page.locator('[data-style-pack-accent] [data-in-ghost="accent_colour"]')).toHaveText(THEME.inGhost)
  await expect(page.locator('[data-style-pack-accent] a[data-promote]')).toHaveCount(0)
})

const formattingBar = (page) => page.locator('[role="toolbar"][aria-label="Text formatting"]')
const editingNow = (page) => canvasFrame(page).locator('[data-inflozo-editing]')

test('7.10 · the control: an unpromoted heading on the canvas draws its toolbar over a selection, ⌘B bolds it, and no pill shows', async ({ page }) => {
  await open(page)
  await selectRinged(page)
  expect(await startHeading(page), 'a press on the heading starts a session').toBe(RING_CONTENT.props.heading.default)
  await page.keyboard.press('ControlOrMeta+a')
  await expect(formattingBar(page)).toBeVisible()
  await page.keyboard.press('ControlOrMeta+b')
  await expect(editingNow(page).locator('strong'), 'unpromoted, ⌘B bolds').toHaveCount(1)
  expect(await canvasNotes(page)).toEqual([])
})

test('7.10 · a promoted rich text on the canvas: no toolbar, P0-1\'s lock pill naming the setting in its place, ⌘B and ⌘I do nothing, typing edits its words', async ({ page }) => {
  await page.setExtraHTTPHeaders(PROMOTED)
  await open(page)
  await selectRinged(page)
  expect(await startHeading(page)).toBe(RING_CONTENT.props.heading.default)
  await expect.poll(() => canvasNotes(page), 'the lock pill, where the toolbar would be').toEqual([THEME.lockPill('heading')])
  await page.keyboard.press('ControlOrMeta+a')
  await panelsSettle(page)
  await expect(formattingBar(page), 'no formatting toolbar on a text Ghost holds').toHaveCount(0)
  await page.keyboard.press('ControlOrMeta+b')
  await page.keyboard.press('ControlOrMeta+i')
  // review, 2026-10-10: the matrix names all four keys — ⌘U and ⌘K too, and ⌘K opens neither a link panel nor the picker
  await page.keyboard.press('ControlOrMeta+u')
  await page.keyboard.press('ControlOrMeta+k')
  await panelsSettle(page)
  await expect(editingNow(page).locator('strong, em, u, a'), '⌘B, ⌘I, ⌘U and ⌘K do nothing').toHaveCount(0)
  await expect(page.locator('dialog[open]'), '⌘K opened nothing').toHaveCount(0)
  await page.keyboard.press('End')
  await page.keyboard.type(' again')
  await expect(editingNow(page)).toHaveText(`${RING_CONTENT.props.heading.default} again`)
  expect(await canvasNotes(page), 'the pill stays while the words are typed').toEqual([THEME.lockPill('heading')])
})

const bindingAsk = (page) => page.locator('dialog[aria-labelledby="editor-binding-title"]')

test('7.10 · the control: deleting a section nothing is promoted from asks nothing — it goes at once', async ({ page }) => {
  await open(page)
  await selectRinged(page)
  const before = (await rows(page)).all.length
  await page.keyboard.press('Delete')
  await expect.poll(async () => (await rows(page)).all).toHaveLength(before - 1)
  await expect(bindingAsk(page)).toBeHidden()
})

test('7.10 · deleting a section a setting is promoted from asks first in one dialog naming the settings, on Keep it; Keep changes nothing, Delete section deletes, ⌘Z brings it back and asks nothing', async ({ page }) => {
  await page.setExtraHTTPHeaders(PROMOTED)
  await open(page)
  const key = await selectRinged(page)
  const before = (await rows(page)).all.length
  await page.keyboard.press('Delete')
  await expect(bindingAsk(page)).toBeVisible()
  await expect(page.locator('#editor-binding-body')).toHaveText(THEME.bindingAsk(['Show icons', 'Heading', 'Picture'], 'deleted'))
  await expect(page.locator('dialog[open] [data-cancel]'), 'it opens on Keep it').toBeFocused()
  await expect(page.locator('dialog[open] [data-cancel]')).toHaveText(THEME.keepIt)
  await page.keyboard.press('Enter')
  await expect(bindingAsk(page)).toBeHidden()
  await panelsSettle(page)
  expect((await rows(page)).all, 'Keep it changes nothing').toHaveLength(before)
  await select(page, key)
  await page.keyboard.press('Delete')
  await expect(bindingAsk(page)).toBeVisible()
  await page.keyboard.press('Tab')
  await expect(page.locator('dialog[open] button:focus')).toHaveText(THEME.deleteSection)
  await page.keyboard.press('Enter')
  await expect.poll(async () => (await rows(page)).all).toHaveLength(before - 1)
  // ⌘Z brings the section back with its bindings, and asks nothing
  await page.keyboard.press('ControlOrMeta+z')
  await expect.poll(async () => (await rows(page)).all).toHaveLength(before)
  await expect(bindingAsk(page)).toBeHidden()
})

// the row's first menu entry is Hide while the section shows and Show while it is hidden
const hideEntry = (page, key) => page.locator(`[data-layer-row="${key}"] [popover] button`).first()

test('7.10 · the control: hiding a section nothing is promoted from asks nothing — Space hides it at once', async ({ page }) => {
  await open(page)
  const key = await selectRinged(page)
  await page.keyboard.press(' ')
  await expect(hideEntry(page, key)).toHaveText('Show')
  await expect(bindingAsk(page)).toBeHidden()
})

test('7.10 · hiding a section a setting is promoted from asks first in the same dialog, saying hidden; Keep it changes nothing, Hide section hides, Show asks nothing', async ({ page }) => {
  await page.setExtraHTTPHeaders(PROMOTED)
  await open(page)
  const key = await selectRinged(page)
  await page.keyboard.press(' ')
  await expect(bindingAsk(page)).toBeVisible()
  await expect(page.locator('#editor-binding-body')).toHaveText(THEME.bindingAsk(['Show icons', 'Heading', 'Picture'], 'hidden'))
  await expect(page.locator('dialog[open] [data-cancel]'), 'it opens on Keep it').toBeFocused()
  await page.keyboard.press('Enter')
  await expect(bindingAsk(page)).toBeHidden()
  await panelsSettle(page)
  await expect(hideEntry(page, key), 'Keep it changes nothing').toHaveText('Hide')
  await select(page, key)
  await page.keyboard.press(' ')
  await expect(bindingAsk(page)).toBeVisible()
  await page.keyboard.press('Tab')
  await expect(page.locator('dialog[open] button:focus')).toHaveText(THEME.hideSection)
  await page.keyboard.press('Enter')
  await expect(hideEntry(page, key)).toHaveText('Show')
  // Show brings it back, and asks nothing
  await select(page, key)
  await page.keyboard.press(' ')
  await expect(hideEntry(page, key)).toHaveText('Hide')
  await expect(bindingAsk(page)).toBeHidden()
})

test('7.10 · a shuffle that parks a promoted control says so on the section and in #editor-said, in Question 2\'s words; a design that carries them all parks nothing (the control)', async ({ page }) => {
  await page.setExtraHTTPHeaders(PROMOTED)
  await open(page)
  await selectRinged(page)
  await page.locator('section[aria-label="Canvas"]').focus()
  // design 2 carries Show icons, Heading and Picture: the control — nothing parked, nothing said of Ghost
  await page.keyboard.press(']')
  await expect(counter(page)).toHaveText(/^2 of \d+$/)
  await expect.poll(() => said(page)).toMatch(/^Design 2 of \d+ — [^.]+$/)
  expect(await canvasNotes(page)).toEqual([])
  // design 3 has no Show icons and no picture: both parked; the heading it still prints is not
  await page.keyboard.press(']')
  await expect(counter(page)).toHaveText(/^3 of \d+$/)
  const words = [THEME.parkNote('Show icons'), THEME.parkNote('Picture')].join(' ')
  await expect.poll(() => said(page)).toMatch(new RegExp(`^Design 3 of \\d+ — [^.]+\\. ${words.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`))
  await expect.poll(() => canvasNotes(page), 'the note on the section').toEqual([words])
  // parked, not deleted: back round the ring, and nothing more is said of Ghost
  await page.keyboard.press(']')
  await expect(counter(page)).toHaveText(/^1 of \d+$/)
  await expect.poll(() => said(page)).toMatch(/^Design 1 of \d+ — [^.]+$/)
})

const packAsk = (page) => page.locator('dialog[aria-labelledby="editor-pack-title"]')

test('7.10 · the control: with no accent promoted, a pack cell switches at once and asks nothing', async ({ page }) => {
  const target = PRESETS()[3]
  await open(page)
  await intoList(page)
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Enter')
  await expect(page.locator('iframe[title$="canvas"]')).toHaveAttribute('data-pack', target.id)
  await expect(packAsk(page)).toBeHidden()
})

test('7.10 · with the accent promoted, choosing another pack asks first, on Keep; Keep changes nothing, Switch switches, ⌘Z switches back without asking', async ({ page }) => {
  const [paper, target] = [PRESETS()[0], PRESETS()[3]]
  await page.setExtraHTTPHeaders(PROMOTED)
  await open(page)
  expect(await wears(page)).toBe(paper.id)
  await intoList(page)
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Enter')
  await expect(packAsk(page)).toBeVisible()
  await expect(page.locator('#editor-pack-title')).toHaveText(THEME.packTitle(target.name))
  await expect(page.locator('#editor-pack-body')).toHaveText(THEME.packBody)
  await expect(page.locator('dialog[open] [data-cancel]'), 'it opens on Keep').toBeFocused()
  await expect(page.locator('dialog[open] [data-cancel]')).toHaveText(THEME.packKeep(paper.name))
  await page.keyboard.press('Enter')
  await expect(packAsk(page)).toBeHidden()
  await panelsSettle(page)
  expect(await wears(page), 'Keep changes nothing').toBe(paper.id)
  await expect(undoArrow(page), 'and journals nothing').toHaveAttribute('aria-disabled', 'true')
  // asked again, Switch switches
  await option(page, target.id).focus()
  await page.keyboard.press('Enter')
  await expect(packAsk(page)).toBeVisible()
  await page.keyboard.press('Tab')
  await expect(page.locator('dialog[open] button:focus')).toHaveText(THEME.packSwitch)
  await page.keyboard.press('Enter')
  await expect(page.locator('iframe[title$="canvas"]')).toHaveAttribute('data-pack', target.id)
  // ⌘Z switches back and never asks
  await page.keyboard.press('ControlOrMeta+z')
  await expect(page.locator('iframe[title$="canvas"]')).toHaveAttribute('data-pack', paper.id)
  await expect(packAsk(page)).toBeHidden()
})

test('7.10 · reading along (R-192): every ↗ is a disabled button that goes nowhere — in the panel and on the Style Pack card', async ({ page }) => {
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-lock': 'reader' })
  await open(page)
  await selectRinged(page)
  await openRowGroups(page)
  const actions = page.locator('#editor-controls [data-promote]')
  expect(await actions.count(), 'the control: the panel draws its actions').toBeGreaterThan(0)
  await expect(page.locator('#editor-controls a[data-promote]'), 'no ↗ is a link while reading along').toHaveCount(0)
  for (const a of await actions.all()) await expect(a).toBeDisabled()
  await toRest(page)
  await expect(page.locator('[data-style-pack-accent] [data-promote]')).toBeDisabled()
})

test('7.10 · at the cap (the user\'s share of settings stored), every ↗ is greyed with the cap\'s sentence and goes nowhere — in the panel and on the Style Pack card', async ({ page }) => {
  // the control is the first 7.10 stop: with nothing stored, each ↗ is a link to Theme settings
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-promoted': 'full' })
  await open(page)
  await selectRinged(page)
  await openRowGroups(page)
  const actions = page.locator('#editor-controls [data-promote]')
  expect(await actions.count(), 'the panel draws its actions').toBeGreaterThan(0)
  await expect(page.locator('#editor-controls a[data-promote]'), 'no ↗ is a link at the cap').toHaveCount(0)
  for (const a of await actions.all()) {
    await expect(a).toHaveAttribute('aria-disabled', 'true')
    await expect(a).toHaveAttribute('title', CUSTOM.SETTING_WORDS.cap)
  }
  await toRest(page)
  await expect(page.locator('[data-style-pack-accent] [data-promote]')).toHaveAttribute('title', CUSTOM.SETTING_WORDS.cap)
})

test('7.10 · reading along with settings promoted: every tag still reads, and nothing is a link', async ({ page }) => {
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-lock': 'reader', ...PROMOTED })
  await open(page)
  await selectRinged(page)
  await openRowGroups(page)
  await expect(inGhost(page, 'show_icons')).toHaveText(THEME.inGhost)
  await expect(page.locator('#editor-controls a[data-promote]')).toHaveCount(0)
})

// ── Story 7.10's review (2026-10-10): the doors and the panel field the journeys above did not walk ──

const panelHeading = (page) => page.locator('#editor-controls').getByRole('textbox', { name: 'Heading', exact: true })

test('7.10 · the control: the panel\'s rich Heading, unpromoted, draws its toolbar over a selection and ⌘B bolds it', async ({ page }) => {
  await open(page)
  await selectRinged(page)
  await openRowGroups(page)
  await panelHeading(page).focus()
  await page.keyboard.press('ControlOrMeta+a')
  await expect(formattingBar(page)).toBeVisible()
  await page.keyboard.press('ControlOrMeta+b')
  await expect(panelHeading(page).locator('strong'), 'unpromoted, ⌘B bolds in the panel too').toHaveCount(1)
})

test('7.10 · the panel\'s rich Heading, promoted, is P0-1\'s lock too: no toolbar, ⌘B does nothing, typing edits its words', async ({ page }) => {
  await page.setExtraHTTPHeaders(PROMOTED)
  await open(page)
  await selectRinged(page)
  await openRowGroups(page)
  await panelHeading(page).focus()
  await page.keyboard.press('ControlOrMeta+a')
  await panelsSettle(page)
  await expect(formattingBar(page), 'no formatting toolbar on a text Ghost holds').toHaveCount(0)
  await page.keyboard.press('ControlOrMeta+b')
  await panelsSettle(page)
  await expect(panelHeading(page).locator('strong'), '⌘B does nothing').toHaveCount(0)
  await page.keyboard.press('End')
  await page.keyboard.type(' again')
  await expect(panelHeading(page)).toHaveText(`${RING_CONTENT.props.heading.default} again`)
})

test('7.10 · a hidden section draws no ↗ — Theme settings offers nothing hidden — and showing it brings them back', async ({ page }) => {
  await open(page)
  const key = await selectRinged(page)
  await openRowGroups(page)
  await expect(promoteAction(page, 'Show icons'), 'the control: shown, the switch has its ↗').toHaveCount(1)
  // Space hides from the Layers row, so the row has the focus first
  await select(page, key)
  await page.keyboard.press(' ')
  await expect(hideEntry(page, key)).toHaveText('Show')
  await select(page, key)
  await openRowGroups(page)
  await expect(page.locator('#editor-controls [data-promote]'), 'hidden, no row offers a promotion').toHaveCount(0)
  await select(page, key)
  await page.keyboard.press(' ')
  await expect(hideEntry(page, key)).toHaveText('Hide')
  await select(page, key)
  await openRowGroups(page)
  await expect(promoteAction(page, 'Show icons')).toHaveCount(1)
})

test('7.10 · deleting a site-wide section a setting is promoted from asks ONCE: FR-D5\'s site-wide confirm carries the settings\' sentence', async ({ page }) => {
  await page.setExtraHTTPHeaders(PROMOTED)
  await open(page)
  // the harness promotes the header's Sign in (`promotedFrom`); the header is the site doc's first row
  await select(page, (await rows(page)).site[0])
  await page.keyboard.press('Delete')
  await expect(page.locator('dialog[aria-labelledby="editor-sitewide-title"]')).toBeVisible()
  await expect(page.locator('#editor-sitewide-body')).toContainText(THEME.bindingAsk(['Sign in'], 'deleted'))
  await expect(page.locator('dialog[open]'), 'one dialog, never two').toHaveCount(1)
  await page.keyboard.press('Escape')
  await expect(page.locator('dialog[open]')).toHaveCount(0)
})

test('7.10 · the control: placing a header over a header nothing is promoted from asks nothing — it replaces at once', async ({ page }) => {
  await open(page)
  const before = await rows(page)
  await page.locator('#editor-add-section').focus()
  await page.keyboard.press('Enter')
  await expect(picker(page)).toBeVisible()
  await picker(page).locator('[data-cell][data-design="a1/1"]').focus()
  await page.keyboard.press('Enter')
  await expect.poll(async () => (await rows(page)).site).not.toEqual(before.site)
  await expect(bindingAsk(page)).toBeHidden()
})

test('7.10 · placing a header that replaces one a setting is promoted from asks first, on Keep it; Keep it places nothing, Delete section replaces it', async ({ page }) => {
  await page.setExtraHTTPHeaders(PROMOTED)
  await open(page)
  const before = await rows(page)
  const place = async () => {
    await page.locator('#editor-add-section').focus()
    await page.keyboard.press('Enter')
    await expect(picker(page)).toBeVisible()
    await picker(page).locator('[data-cell][data-design="a1/1"]').focus()
    await page.keyboard.press('Enter')
    await expect(bindingAsk(page)).toBeVisible()
  }
  await place()
  await expect(page.locator('#editor-binding-body')).toHaveText(THEME.bindingAsk(['Sign in'], 'deleted'))
  await expect(page.locator('dialog[open] [data-cancel]'), 'it opens on Keep it').toBeFocused()
  await page.keyboard.press('Enter')
  await expect(bindingAsk(page)).toBeHidden()
  await panelsSettle(page)
  expect((await rows(page)).site, 'Keep it places nothing').toEqual(before.site)
  await place()
  await page.keyboard.press('Tab')
  await expect(page.locator('dialog[open] button:focus')).toHaveText(THEME.deleteSection)
  await page.keyboard.press('Enter')
  await expect.poll(async () => (await rows(page)).site).not.toEqual(before.site)
  expect((await rows(page)).site, 'one header replaces the other').toHaveLength(before.site.length)
})

test('7.10 · with the accent promoted, a New pack asks first too: Keep keeps the pack in force AND the new pack in the list; chosen again, Switch wears it', async ({ page }) => {
  const paper = PRESETS()[0]
  await page.setExtraHTTPHeaders(PROMOTED)
  await open(page)
  await intoList(page)
  await tabOnto(page, page.locator('#style-pack-new'))
  await page.keyboard.press('Enter')
  await expect(page.locator('#pack-name')).toBeFocused()
  await page.keyboard.type('Harbour')
  await page.keyboard.press('Enter')
  await expect(packAsk(page)).toBeVisible()
  await expect(page.locator('#editor-pack-title')).toHaveText(THEME.packTitle('Harbour'))
  await expect(page.locator('dialog[open] [data-cancel]'), 'it opens on Keep').toBeFocused()
  await expect(page.locator('dialog[open] [data-cancel]')).toHaveText(THEME.packKeep(paper.name))
  await page.keyboard.press('Enter')
  await expect(packAsk(page)).toBeHidden()
  await panelsSettle(page)
  expect(await wears(page), 'Keep keeps the pack in force').toBe(paper.id)
  await expect(option(page, 'custom-1'), 'and keeps the pack just made, in the list').toHaveCount(1)
  await option(page, 'custom-1').focus()
  await page.keyboard.press('Enter')
  await expect(packAsk(page)).toBeVisible()
  await page.keyboard.press('Tab')
  await expect(page.locator('dialog[open] button:focus')).toHaveText(THEME.packSwitch)
  await page.keyboard.press('Enter')
  await expect(page.locator('iframe[title$="canvas"]')).toHaveAttribute('data-pack', 'custom-1')
})

test('7.10 · with the accent promoted, Remix with the Style Pack asks first; Keep re-rolls nothing at all', async ({ page }) => {
  await page.setExtraHTTPHeaders(PROMOTED)
  await open(page)
  await selectRinged(page)
  const design = await designName(page).innerText()
  await page.locator('section[aria-label="Canvas"]').focus()
  await page.keyboard.press('Shift+R')
  await expect(remixDialog(page)).toBeVisible()
  await page.keyboard.press('Shift+Tab')
  await page.keyboard.press('ArrowRight')
  await expect(remixDialog(page).locator('input[value="both"]')).toBeChecked()
  await page.keyboard.press('Tab')
  await page.keyboard.press('Tab')
  await expect(page.locator('[data-remix-go]')).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(packAsk(page)).toBeVisible()
  await expect(page.locator('dialog[open] [data-cancel]'), 'it opens on Keep').toBeFocused()
  await page.keyboard.press('Enter')
  await expect(packAsk(page)).toBeHidden()
  await panelsSettle(page)
  expect(await wears(page), 'Keep switches no pack').toBe(PRESETS()[0].id)
  await expect(designName(page), 'and re-rolls no design').toHaveText(design)
  await expect(undoArrow(page), 'and journals nothing').toHaveAttribute('aria-disabled', 'true')
})

test('7.10 · Remix that moves a promoted section to a design without its control says so, as a shuffle does', async ({ page }) => {
  await page.setExtraHTTPHeaders(PROMOTED)
  await open(page)
  await selectRinged(page)
  await page.locator('section[aria-label="Canvas"]').focus()
  await page.keyboard.press('Shift+R')
  await expect(remixDialog(page)).toBeVisible()
  await page.keyboard.press('Tab')
  await expect(page.locator('[data-remix-go]')).toBeFocused()
  // the draw is uniform over the ring's other designs: its top end is the last, design 3, which has no Show icons and no
  // picture — both parked; the heading it still prints is not
  await page.evaluate(() => {
    Math.random = () => 0.9999
  })
  await page.keyboard.press('Enter')
  const words = [THEME.parkNote('Show icons'), THEME.parkNote('Picture')].join(' ')
  await expect.poll(() => said(page)).toMatch(new RegExp(`^Remixed .+\\. ${words.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`))
  await expect.poll(() => canvasNotes(page), 'the note on the section').toEqual([words])
})

// ── Story 7.13 — EDITOR CARDS, THE SECOND TEMPLATE SURFACE (NFR-5; the stack and the record are the deployed walk's step 107) ──

const CARDS_WORDS = await import(new URL('../../apps/web/lib/cards.ts', import.meta.url).href)
const C = CARDS_WORDS.CARD_WORDS
/** Editor cards' own document — the card document, never the page canvas beside it (hidden, and titled the same) */
const cardsFrame = (page) => page.frameLocator('iframe[data-cards-frame]')
/** the canvas's own `cards.css` half, as the editor last wrote it — null while the frame is between two documents, so an
 *  `expect.poll` reads again rather than dying on "Execution context was destroyed" (Story 7.16b's Review, 2026-10-17: one
 *  full run of `pnpm keyboard` lost the divider journey that way, and it passed alone 3 of 3) */
const cardsCssOf = (page) => cardsFrame(page).locator('style[data-order="1c-cards.css"]').evaluate((s) => s.textContent).catch(() => null)

/** Template ▾, then End — Editor cards is the menu's last row — and Enter: one soft navigation, the editor mounted across
 *  it, and the card document dressed (the selected card ringed). */
async function openCards(page) {
  await open(page)
  await toCards(page)
}
/** …from an editor already open on Home */
async function toCards(page) {
  await page.locator('#editor-template').focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('[data-canvas="home"]')).toBeFocused()
  await page.keyboard.press('End')
  // Story 7.16a: "Manage routes" is the last row, and since Story 7.16b "New template" sits above it, under the rule — Editor
  // cards is the canvas above both (no Routes Manager template in the harness, so no heading: R-128's "absent asks nothing")
  await expect(page.locator('[data-manage-routes]')).toBeFocused()
  await page.keyboard.press('ArrowUp')
  await expect(page.locator('[data-new-template]')).toBeFocused()
  await page.keyboard.press('ArrowUp')
  await expect(page.locator('[data-canvas="cards"]')).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/\/app\/harness\/editor\/cards$/)
  await expect(cardsFrame(page).locator('[data-inflozo-card-selected]')).toHaveCount(1)
}

test('7.13 · Template ▾ → Editor cards: the ink bar, the Card dropdown on Callout, the left panel\'s lines, the callout panel — and a value, ⌘Z and ⌘⇧Z from the keyboard', async ({ page }) => {
  await openCards(page)
  await expect(page.locator('[data-surface-chip]')).toHaveText(P.chip)
  await expect(page.locator('#editor-card')).toContainText('Callout')
  await expect(page.locator('#editor-view-as')).toHaveCount(0)
  await expect(page.locator('[data-none-customised]')).toHaveText(C.noneCustomised)
  await expect(page.locator('#editor-panel-name')).toHaveText('Callout')
  // the matrix's "Stored record malformed" control: a record that reads says nothing about one that did not
  await expect(page.locator('[data-cards-refused]')).toHaveCount(0)
  await expect(page.getByText(C.malformed)).toHaveCount(0)
  // P0-0: at Ghost's palette the background row is greyed, its four swatches dead and its reason said under it
  const background = page.getByRole('radiogroup', { name: 'Callout background' })
  const swatches = background.getByRole('radio')
  await expect(swatches).toHaveCount(LIB.CARDS.find((c) => c.key === 'callout').controls.find((c) => c.name === 'background').values.length)
  await expect(background).toHaveAttribute('aria-disabled', 'true')
  for (const swatch of await swatches.all()) await expect(swatch).toBeDisabled()
  await expect(page.getByText(C.greyed['callout.background'])).toBeVisible()
  // a value: Callout colours from Ghost's palette to Pack tokens, by the radio group's own arrows
  await page.getByRole('radio', { name: "Ghost's palette" }).focus()
  await page.keyboard.press('ArrowRight')
  await expect(page.getByRole('radio', { name: 'Pack tokens' })).toHaveAttribute('aria-checked', 'true')
  // …and the background row comes alive: no longer greyed, every swatch enabled, the reason gone
  await expect(background).not.toHaveAttribute('aria-disabled', 'true')
  for (const swatch of await swatches.all()) await expect(swatch).toBeEnabled()
  await expect(page.getByText(C.greyed['callout.background'])).toHaveCount(0)
  await expect.poll(() => cardsCssOf(page)).toContain('background: var(--bg-page)')
  await expect(page.locator('#editor-said')).toHaveText(C.changed('Callout', 'Callout colours', 'Pack tokens'))
  await expect(page.locator('[data-customised-card="callout"]')).toHaveText('Callout')
  // the switcher's amber count, read as words
  await expect(page.locator('[data-canvas="cards"] [data-count]')).toContainText(C.count(1))
  // ⌘Z takes it back, ⌘⇧Z puts it back — one entry each way
  await page.keyboard.press('ControlOrMeta+z')
  await expect.poll(() => cardsCssOf(page)).not.toContain('--bg-page')
  await expect(page.locator('[data-customised-card]')).toHaveCount(0)
  await expect(page.locator('#editor-said')).toHaveText(C.restyled(['Callout']))
  await page.keyboard.press('ControlOrMeta+Shift+z')
  await expect.poll(() => cardsCssOf(page)).toContain('background: var(--bg-page)')
})

test('7.13 · Reset to Ghost default opens S14c on Cancel — Cancel writes nothing; Reset card clears every badge; ⌘Z brings the values back', async ({ page }) => {
  await openCards(page)
  await page.getByRole('switch', { name: 'Emoji' }).focus()
  await page.keyboard.press('Space')
  await expect.poll(() => cardsCssOf(page)).toContain('div.kg-callout-emoji { display: none; }')
  await page.locator('#card-reset').focus()
  await page.keyboard.press('Enter')
  const dialog = page.locator('dialog[open]')
  await expect(dialog).toContainText(C.resetTitle('Callout'))
  await expect(dialog).toContainText(CARDS_WORDS.resetSentence({ callout: { emoji: 'off' } }, 'callout'))
  await expect(dialog.getByRole('button', { name: C.cancel })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(dialog).toHaveCount(0)
  await expect(page.locator('[data-customised-card="callout"]')).toHaveCount(1)
  // again, and Reset card
  await page.locator('#card-reset').focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('dialog[open]').getByRole('button', { name: C.cancel })).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(page.locator('#card-reset-confirm')).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.locator('[data-customised-card]')).toHaveCount(0)
  await expect(page.locator('[data-canvas="cards"] [data-count]')).toHaveCount(0)
  await expect(page.locator('#editor-said')).toHaveText(C.wasReset('Callout'))
  await expect.poll(() => cardsCssOf(page)).not.toContain('kg-callout-emoji')
  await page.locator('section[data-cards-canvas]').focus()
  await page.keyboard.press('ControlOrMeta+z')
  await expect(page.locator('[data-customised-card="callout"]')).toHaveCount(1)
  await expect.poll(() => cardsCssOf(page)).toContain('div.kg-callout-emoji { display: none; }')
})

test('7.13 · the Card dropdown by keyboard: every card in Ghost\'s order, the no-colour mark on three rows; Signup\'s panel says so, and Call to action shows its one line', async ({ page }) => {
  await openCards(page)
  await page.locator('#editor-card').focus()
  await page.keyboard.press('Enter')
  const menu = page.locator('#editor-card-menu')
  await expect(menu.locator('[data-card="callout"]')).toBeFocused()
  await expect(menu.locator('[data-card]')).toHaveText(LIB.CARDS.map((c) => new RegExp(`^${c.label}`)))
  await expect(menu.locator('[data-no-colour]')).toHaveCount(LIB.CARDS.filter((c) => !c.colour).length)
  await page.keyboard.press('ArrowDown')
  await expect(menu.locator('[data-card="signup"]')).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.locator('#editor-panel-name')).toHaveText('Signup')
  await expect(page.locator('[data-no-colour-note]')).toHaveText(C.noColour)
  await expect(cardsFrame(page).locator('[data-inflozo-card-selected]')).toHaveClass(/kg-signup-card/)
  // Call to action: up two rows from Callout
  await page.locator('#editor-card').focus()
  await page.keyboard.press('Enter')
  await expect(menu.locator('[data-card="signup"]')).toBeFocused()
  await page.keyboard.press('ArrowUp')
  await page.keyboard.press('ArrowUp')
  await page.keyboard.press('ArrowUp')
  await expect(menu.locator('[data-card="cta"]')).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.locator('[data-card-none]')).toHaveText(C.none.cta)
  await expect(page.locator('#card-reset')).toHaveCount(0)
})

test('7.13 · reading along (R-192): every card control is disabled and nothing journals — the Card dropdown still chooses', async ({ page }) => {
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-lock': 'reader' })
  await openCards(page)
  await expect(page.getByRole('radio', { name: "Ghost's palette" })).toBeDisabled()
  await expect(page.getByRole('switch', { name: 'Emoji' })).toBeDisabled()
  await page.locator('#editor-card').focus()
  await page.keyboard.press('Enter')
  // the menu takes focus ON ITS CHECKED ROW a frame after the key: step only once it has
  await expect(page.locator('#editor-card-menu [data-card="callout"]')).toBeFocused()
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('ArrowDown')
  await expect(page.locator('#editor-card-menu [data-card="toggle"]')).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.locator('#editor-panel-name')).toHaveText('Toggle')
  // the canvas is live too: the ring moved to the toggle
  await expect(cardsFrame(page).locator('[data-inflozo-card-selected]')).toHaveClass(/kg-toggle-card/)
  await expect(page.getByRole('radio', { name: 'Left' })).toBeDisabled()
  await expect(page.locator('[data-customised-card]')).toHaveCount(0)
})

test('7.13 · a stored record the editor\'s door refuses (a divider glyph the icon set does not draw): Editor cards opens on Ghost\'s defaults and says so once', async ({ page }) => {
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-cards': 'malformed' })
  await openCards(page)
  await expect(page.locator('[data-cards-refused]')).toHaveText(C.malformed)
  await expect(page.getByText(C.malformed), 'said once').toHaveCount(1)
  await expect(page.locator('#editor-panel-name')).toHaveText('Callout')
  await expect(page.getByRole('radio', { name: "Ghost's palette" })).toHaveAttribute('aria-checked', 'true')
  await expect(page.locator('[data-customised]')).toHaveCount(0)
  await expect(page.locator('[data-none-customised]')).toHaveText(C.noneCustomised)
  // no amber count on the switcher's row
  await page.locator('#editor-template').focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('[data-canvas="cards"]')).toBeVisible()
  await expect(page.locator('[data-canvas="cards"] [data-count]')).toHaveCount(0)
  await page.keyboard.press('Escape')
  // the first change here is what saves over the refused record, so the line has said its piece and goes (Review, 2026-10-16)
  await page.getByRole('switch', { name: 'Emoji' }).focus()
  await page.keyboard.press('Space')
  await expect(page.locator('[data-customised-card="callout"]')).toHaveCount(1)
  await expect(page.locator('[data-cards-refused]')).toHaveCount(0)
})

// ── Story 7.13's review (2026-10-16): the rows the layers found unheld ──

test('7.13 · a greyed control\'s value is kept but is no change: Pack tokens → Tint → Ghost\'s palette leaves Callout on Ghost\'s look, and Pack tokens brings Tint back; the picked swatch draws its ring', async ({ page }) => {
  await openCards(page)
  await page.getByRole('radio', { name: "Ghost's palette" }).focus()
  await page.keyboard.press('ArrowRight')
  await page.getByRole('radio', { name: 'Tint' }).focus()
  await page.keyboard.press('Space')
  await expect(page.getByRole('radio', { name: 'Tint' })).toHaveAttribute('aria-checked', 'true')
  await expect.poll(() => cardsCssOf(page)).toContain('background: var(--plate)')
  // the Kit's SwatchRow: the picked swatch carries the 2px coral ring, an unpicked one the hairline alone
  const shadow = (name) => page.getByRole('radio', { name }).locator('span[aria-hidden]').evaluate((s) => getComputedStyle(s).boxShadow)
  expect(await shadow('Tint')).toMatch(/0px 0px 0px 2px/)
  expect(await shadow('Base'), 'the control: an unpicked swatch has no ring').not.toMatch(/0px 0px 0px 2px/)
  await page.getByRole('radio', { name: 'Pack tokens' }).focus()
  await page.keyboard.press('ArrowLeft')
  await expect(page.getByRole('radio', { name: "Ghost's palette" })).toHaveAttribute('aria-checked', 'true')
  // the background row greys and keeps Tint legible (P0·0), but renders nothing: no badge, no count, Ghost's look whole
  await expect(page.locator('[data-customised-card]')).toHaveCount(0)
  await expect(page.locator('[data-canvas="cards"] [data-count]')).toHaveCount(0)
  await expect.poll(() => cardsCssOf(page)).toBe(LIB.KOENIG_WIDTHS)
  await expect(page.getByRole('radio', { name: 'Tint' })).toHaveAttribute('aria-checked', 'true')
  await page.getByRole('radio', { name: "Ghost's palette" }).focus()
  await page.keyboard.press('ArrowRight')
  await expect.poll(() => cardsCssOf(page), 'the control: Tint is in force again').toContain('background: var(--plate)')
  await expect(page.locator('[data-customised-card="callout"]')).toHaveCount(1)
})

test('7.13 · the divider\'s glyph on the canvas is the chosen icon\'s own drawing, never an empty mask', async ({ page }) => {
  await openCards(page)
  await page.locator('#editor-card').focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('#editor-card-menu [data-card="callout"]')).toBeFocused()
  await page.locator('#editor-card-menu [data-card="divider"]').focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('#editor-panel-name')).toHaveText('Divider')
  await expect.poll(() => cardsCssOf(page), 'the control: no glyph while the rule shows').not.toContain('mask:')
  await page.getByRole('switch', { name: 'Glyph instead of a rule' }).focus()
  await page.keyboard.press('Space')
  // the start icon's path data, encoded in the url — the empty fallback carries no path
  await expect.poll(() => cardsCssOf(page)).toMatch(/hr:not\(\[class\]\) \{[^}]*mask: url\("data:image\/svg\+xml,%3Csvg[^"]*%3Cpath/)
})

test('7.13 · Editor cards draws no sun and no device switch, and their keys do nothing there (UX-DR3) — on Home they act (the control)', async ({ page }) => {
  await open(page)
  const pageCanvas = page.frameLocator('section[aria-label="Canvas"]:not([data-cards-canvas]) iframe').locator('html')
  const mode = await pageCanvas.getAttribute('data-mode')
  const device = await deviceOf(page)
  await toCards(page)
  await expect(page.locator('#editor-mode')).toHaveCount(0)
  await expect(page.locator('#editor-device')).toHaveCount(0)
  await page.locator('section[data-cards-canvas]').focus()
  await page.keyboard.press('.')
  await page.keyboard.press('2')
  // back to Home: the page canvas as it was
  await page.locator('#editor-template').focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('[data-canvas="cards"]')).toBeFocused()
  await page.keyboard.press('Home')
  await expect(page.locator('[data-canvas="home"]')).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/\/app\/harness\/editor$/)
  await expect(pageCanvas).toHaveAttribute('data-mode', mode)
  expect(await deviceOf(page)).toBe(device)
  await page.locator('section[aria-label="Canvas"]:not([data-cards-canvas])').focus()
  await page.keyboard.press('2')
  await expect.poll(() => deviceOf(page), 'the control: on Home the key picks a device').not.toBe(device)
})

test('7.13 · a card change not yet sent is kept on this device: a reload opens on it, and ⌘Z still undoes it (§AD1.1)', async ({ page }) => {
  await openCards(page)
  await page.getByRole('switch', { name: 'Emoji' }).focus()
  await page.keyboard.press('Space')
  // the device's record holds the card designs beside the docs (the harness has no database, so it is owed and never sent)
  await expect.poll(async () => (await held(page)).cards, 'the change is written to the device').toEqual({ callout: { emoji: 'off' } })
  await page.reload()
  await expect(cardsFrame(page).locator('[data-inflozo-card-selected]')).toHaveCount(1)
  await expect(page.locator('[data-customised-card="callout"]')).toHaveCount(1)
  await expect.poll(() => cardsCssOf(page)).toContain('div.kg-callout-emoji { display: none; }')
  await page.locator('section[data-cards-canvas]').focus()
  await page.keyboard.press('ControlOrMeta+z')
  await expect(page.locator('[data-customised-card]')).toHaveCount(0)
})

// ── Story 7.16c (DW-363) — THE ROUTES MANAGER'S TEMPLATES IN CI: `x-inflozo-harness-routes: on` gives the harness a collection
//    `/harness-list/` (Primary tag `tools`, its own limit 3) naming `custom-harness-list.hbs`, which holds A17 #1, and a static
//    route `/harness-landing/` naming `custom-harness-landing.hbs`, which holds A22 #1 alone (`harness/editor/layout.tsx`).
//    Every word is read from the list that prints it (R-170); every claim beside its control.

const ROUTES_ON = { 'x-inflozo-harness-routes': 'on' }
const ROUTES_LIB = await import(new URL('../../apps/web/lib/routes.ts', import.meta.url).href)

/** A Routes Manager canvas under the header, painted */
async function openRouteCanvas(page, canvas) {
  await page.setExtraHTTPHeaders(ROUTES_ON)
  await page.goto(`${HARNESS}/${canvas}`)
  await expect(page.locator('iframe[title$="canvas"]')).toHaveAttribute('data-painted', canvas)
  await expect(page.locator('[data-layer-row]').first()).toBeVisible()
}

/** One edit the flush must carry: the canvas's only section hidden from its Layers row (Space), then ⌘S */
async function hideAndSave(page) {
  const [own] = (await rows(page)).page
  await page.locator(`[data-layer-row="${own}"]`).focus()
  await page.keyboard.press(' ')
  await expect(page.locator(`[data-layer-row="${own}"] [popover] button`).first()).toHaveText('Show')
  await page.locator('section[aria-label="Canvas"]').focus()
  await page.keyboard.press('ControlOrMeta+s')
}

test('7.16c (DW-363) · the flush\'s `left`: a save the sync route answers naming the landing as gone moves the editor to Home with B5a\'s strip; the same save with no `left` stays', async ({ page }) => {
  const key = `custom:custom-harness-landing.hbs`
  let left = []
  const sent = []
  await page.route('**/sync', (route) => {
    sent.push(route.request().postDataJSON())
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ applied: true, revision: sent.length, left }) })
  })
  await openRouteCanvas(page, 'custom-harness-landing')
  // THE CONTROL: the route answers with nothing left — the editor stays, and no strip is drawn
  await hideAndSave(page)
  await expect.poll(() => sent.length, 'the save went up').toBe(1)
  expect(Object.keys(sent[0].docs ?? {}), 'carrying the landing\'s doc').toContain(key)
  await panelsSettle(page)
  await expect(page).toHaveURL(/\/app\/harness\/editor\/custom-harness-landing$/)
  await expect(page.locator('#editor-gone-bar')).toBeHidden()
  // the same save, answered naming the landing's key as left unwritten: a template deleted elsewhere
  left = [key]
  await page.locator('section[aria-label="Canvas"]').focus()
  await page.keyboard.press('ControlOrMeta+z')
  await page.keyboard.press('ControlOrMeta+s')
  await expect.poll(() => sent.length, 'the second save went up').toBe(2)
  await expect(page).toHaveURL(/\/app\/harness\/editor$/)
  await expect(page.locator('#editor-gone-bar')).toBeVisible()
  await expect(page.locator('#editor-said')).toHaveText(EDITOR.TEMPLATE_GONE.said('Harness Landing'))
})

test('7.16c (DW-363) · the routed D5f: the last section off the landing a static route shows asks in ROUTED_EMPTY_ASK\'s words, naming the route', async ({ page }) => {
  await openRouteCanvas(page, 'custom-harness-landing')
  const [own] = (await rows(page)).page
  await select(page, own)
  await page.keyboard.press('Delete')
  const ask = page.locator('dialog[aria-labelledby="editor-empty-title"]')
  await expect(ask).toBeVisible()
  await expect(page.locator('dialog[open] [data-cancel]')).toBeFocused()
  await expect(page.locator('#editor-empty-title')).toHaveText(EDITOR.ROUTED_EMPTY_ASK.title('Harness Landing'))
  await expect(page.locator('#editor-empty-body')).toHaveText(EDITOR.ROUTED_EMPTY_ASK.body(['/harness-landing/']).join(''))
  // the control is 7.3's journey above: an unrouted template asks in EMPTY_TEMPLATE_ASK's words — and those differ from these
  expect(EDITOR.ROUTED_EMPTY_ASK.body(['/harness-landing/']).join('')).not.toBe(EDITOR.EMPTY_TEMPLATE_ASK.body('custom-harness-landing.hbs').join(''))
  await page.keyboard.press('Escape')
  await expect(ask).toBeHidden()
  await panelsSettle(page)
  expect((await rows(page)).page, 'Escape changes nothing').toEqual([own])
})

test('7.16c · the listed template: its feed is the MAIN feed, three to a page, its Count greyed by the route\'s own limit and linked to Routes & Templates; Home lacks the collection\'s posts', async ({ page }) => {
  const owned = LIB.orbitWeekly.posts().filter((p) => p.primary_tag?.slug === 'tools').map((p) => p.title)
  expect(owned.length, 'the sample holds posts the collection owns').toBeGreaterThan(3)
  await openRouteCanvas(page, 'custom-harness-list')
  // the chip on its Layers row, and three rows on the canvas — the collection's own three, newest first
  await expect(chipRow(page)).toHaveCount(1)
  await expect(canvasFrame(page).locator('#canvas .a17-1__cell')).toHaveCount(3)
  for (const title of owned.slice(0, 3)) await expect(canvasFrame(page).locator('#canvas')).toContainText(title)
  await select(page, await mainKey(page))
  await expect.poll(() => inChrome(page, '[data-chrome="main-feed"]'), { message: 'the chip on its outline' }).toBe(1)
  const data = await openData(page)
  await expect(data).toContainText(RUNTIME.DATA_WORDS.routeCount('/harness-list/'))
  await expect(data.locator('[role="group"][id$="-count"]')).toContainText('3')
  const link = data.getByText(WORDS.ROUTES_LINK)
  await expect(link).toHaveAttribute('href', EDITOR.routesPath(HARNESS_PROJECT_ID))
  expect(WORDS.ROUTES_LINK).toBe(`${ROUTES_LIB.ROUTES_WORDS.title} ↗`)
  await expect(data.getByText(WORDS.THEME_SETTINGS_LINK), 'one link, the route\'s').toHaveCount(0)
  await expect(data.locator('button[id$="-source"]'), 'D5c: a main feed draws no Source').toHaveCount(0)
  // the review: an EDIT on the listed template keeps its main feed — every edit goes through `designate` with `listed`, and
  // without it the first edit would strip the flag and store the grid as a secondary feed. Hidden by Space, the grid keeps
  // its chip (a hidden sole feed holds the flag) and Layers names the route's page 2; shown again, the three rows are back
  const feedKey = await mainKey(page)
  await page.locator(`[data-layer-row="${feedKey}"]`).focus()
  await page.keyboard.press(' ')
  await expect(page.locator('#editor-layers')).toContainText(WORDS.FEEDLESS_ROUTE('/harness-list/'))
  await expect(chipRow(page), 'hidden, still the main feed').toHaveCount(1)
  await page.locator(`[data-layer-row="${feedKey}"]`).focus()
  await page.keyboard.press(' ')
  await expect(page.locator('#editor-layers')).not.toContainText(WORDS.FEEDLESS_ROUTE('/harness-list/'))
  await expect(chipRow(page), 'shown, still the main feed').toHaveCount(1)
  await expect(canvasFrame(page).locator('#canvas .a17-1__cell')).toHaveCount(3)
  // Home, under the same routing, lists only the posts no collection owns (FR-H3)
  await page.goto(HARNESS)
  await expect(canvasFrame(page).locator('#canvas > *').first()).toBeVisible()
  await expect(canvasFrame(page).locator('#canvas .a17-1__cell').first()).toBeVisible()
  for (const title of owned) await expect(canvasFrame(page).locator('#canvas')).not.toContainText(title)
})

test('7.16c (review) · the Section Picker DRAWS Three Up\'s card on a Routes Manager canvas, listed or not (R-7 used to leave it on its skeleton)', async ({ page }) => {
  for (const canvas of ['custom-harness-list', 'custom-harness-landing']) {
    await openRouteCanvas(page, canvas)
    await page.locator('section[aria-label="Canvas"]').focus()
    await page.keyboard.press('ControlOrMeta+k')
    await expect(picker(page)).toBeVisible()
    const cell = picker(page).locator('[data-cell][data-design="a17/1"]').first()
    await cell.focus()
    // the card's own frame, once near, holds the drawn section — a skeleton's frame holds none
    await expect.poll(() => cell.evaluate((b) => (b.closest('.group')?.querySelector('iframe')?.contentDocument?.querySelectorAll('#canvas .a17-1__cell').length ?? 0)),
      { message: `Three Up's card drawn on ${canvas}`, timeout: 30_000 }).toBeGreaterThan(0)
    await page.keyboard.press('Escape')
    await expect(picker(page)).toHaveCount(0)
  }
})

test('7.16c · the CONTROL: without the routes header Home lists the posts the collection would own', async ({ page }) => {
  const owned = LIB.orbitWeekly.posts().filter((p) => p.primary_tag?.slug === 'tools').map((p) => p.title)
  const onFirstPage = LIB.orbitWeekly.posts().slice(0, LIB.orbitWeekly.postsPerPage()).map((p) => p.title).filter((t) => owned.includes(t))
  expect(onFirstPage.length, 'Home\'s first page holds a post the collection owns').toBeGreaterThan(0)
  await open(page)
  for (const title of onFirstPage) await expect(canvasFrame(page).locator('#canvas')).toContainText(title)
})

test('7.34 (DW-368) · a LINKED SITE under a collection: Home\'s read carries the index collection\'s filter, the collection\'s its own filter and limit, each panel names its page (R-324), and the Section Picker\'s card lists the collection\'s posts', async ({ page }) => {
  // the routing `x-inflozo-harness-routes: on` gives (`harness/editor/layout.tsx`), so each read's filter is derived, never written
  const collection = { path: '/harness-list/', filter: { match: 'all', conditions: [{ field: 'primary_tag', op: 'any', values: ['tools'] }] }, template: 'custom-harness-list.hbs', limit: 3 }
  const routing = { ...ROUTING.EMPTY_ROUTES, collections: [collection] }
  const now = new Date().toISOString()
  const home = ROUTING.homeList(routing, now)
  const list = ROUTING.routeList(ROUTING.listsOf(routing).get(collection.template)[0], now)
  const perPage = LIB.orbitWeekly.postsPerPage()
  // the site: two posts the collection owns and one it does not — titles the sample never holds, so a drawing of them is the site's
  const sample = LIB.orbitWeekly.posts()
  const ofSite = (p) => ({ ...p, title: `${p.title} (on the site)` })
  const owned = sample.filter((p) => p.primary_tag?.slug === 'tools').slice(0, 2).map(ofSite)
  const other = sample.filter((p) => p.primary_tag?.slug !== 'tools').slice(0, 1).map(ofSite)
  await answeringSite(page, { holds: [...owned, ...other] })
  let asked = []
  page.on('request', (r) => {
    if (r.method() === 'GET' && r.url().includes('/ghost/api/content/posts/')) asked.push(new URL(r.url()).searchParams)
  })
  /** every list read the canvas's page asked: its filter and its size (a list read is the one that says which page) */
  const reads = () => asked.filter((q) => q.get('page') === '1' && q.get('limit') !== String(LIVE.LIST_LIMIT)).map((q) => [q.get('filter'), q.get('limit')])
  const drawn = async (address, canvas, headers) => {
    asked = []
    await page.setExtraHTTPHeaders({ 'x-inflozo-harness-site': 'surfaces', ...headers })
    await page.goto(address)
    await expect(page.locator('iframe[title$="canvas"]')).toHaveAttribute('data-painted', canvas)
    await expect(page.locator('iframe[title$="canvas"]'), 'the control: drawn from the site').toHaveAttribute('data-source', 'site')
  }
  const note = page.locator('#editor-controls [data-shortfall]')
  const feed = canvasFrame(page).locator('#canvas section.a17-1')

  // ── HOME UNDER THE COLLECTION: the index collection's filter, at Posts per page, and the panel says Home
  await drawn(HARNESS, 'home', ROUTES_ON)
  expect(reads(), 'Home\'s read: the posts no collection owns').toContainEqual([home.filter, String(perPage)])
  expect(reads(), 'and never every post').not.toContainEqual([null, String(perPage)])
  for (const p of other) await expect(feed).toContainText(p.title)
  for (const p of owned) await expect(feed).not.toContainText(p.title)
  await select(page, await mainKey(page))
  await expect(note).toContainText(`Home lists 1 post; this section shows up to ${perPage} per page.`)

  // ── THE COLLECTION'S OWN TEMPLATE: its filter and its limit, and the panel says its address
  await drawn(`${HARNESS}/custom-harness-list`, 'custom-harness-list', ROUTES_ON)
  expect(reads(), 'the collection\'s read: its own filter and limit').toContainEqual([list.filter, String(collection.limit)])
  for (const p of owned) await expect(feed).toContainText(p.title)
  for (const p of other) await expect(feed).not.toContainText(p.title)
  await select(page, await mainKey(page))
  await expect(note).toContainText(`${collection.path} lists 2 posts; this section shows up to ${collection.limit} per page.`)
  // …and the Section Picker's card there lists the same posts (`cardLive`)
  await page.locator('section[aria-label="Canvas"]').focus()
  await page.keyboard.press('ControlOrMeta+k')
  await expect(picker(page)).toBeVisible()
  const cell = picker(page).locator('[data-cell][data-design="a17/1"]').first()
  await cell.focus()
  await expect.poll(() => cell.evaluate((b) => b.closest('.group')?.querySelector('iframe')?.contentDocument?.querySelector('#canvas')?.textContent ?? ''),
    { message: 'Three Up\'s card, drawn from the collection\'s posts', timeout: 30_000 }).toContain(owned[0].title)

  // ── THE CONTROL: the same site with no collection — every post, in today's words
  await drawn(HARNESS, 'home', {})
  expect(reads()).toContainEqual([null, String(perPage)])
  await select(page, await mainKey(page))
  await expect(note).toContainText(`This site has 3 posts; this section shows up to ${perPage} per page.`)
})

/* ── Story 7.18a — Ship it and the deploy wizard (FR-J8, S4/S4d, S8, D2e/D2f, D8g; R-98, R-145) ─────────────────────────────
   The harness has no database, so the deploy route never answers here: every wizard journey answers it with CANNED job
   states through `page.route` — a POST answers the job id, and each GET the next view of the sequence that intent picked —
   which is the route's own wire (`lib/deploy.ts`' `DeployView`). Each journey is the other's control: a clean Pre-flight
   leaves Ship it live and a blocked one greys it; an activated ship ends Live and a deploy-only one on D2f. The real route,
   the real gates and Ghost are the deployed walk's (step 113) and §86's. */

const DEPLOY = await import(new URL('../../apps/web/lib/deploy.ts', import.meta.url).href)
const DW = DEPLOY.DEPLOY_WORDS
const shipIt = (page) => page.locator('#editor-ship')
const shipMenu = (page) => page.locator('#editor-ship-menu')
const wizard = (page) => page.locator('dialog[data-deploy-wizard]')
const deploySaid = (page) => page.locator('[data-deploy-said]').innerText()
/** the deploy route's door, as the wizard asks it */
const DEPLOY_PATH = new RegExp(`/projects/${HARNESS_PROJECT_ID}/deploy$`)

/** a job's views, as the route would answer them (stage, timings, the deploy and its two verdicts) */
const AT = '2026-10-18T10:00:00.000Z'
const TIMED = { compiling: { at: AT, ms: 1400, bytes: 240_000 }, checking: { at: AT, ms: 2100 }, uploading: { at: AT, ms: 31_000 }, activating: { at: AT, ms: 1800 } }
const WARNING = { code: 'page_switch_unused', message: 'The switch that hides a page’s title and feature image does nothing on this site.', detail: 'Ghost offers it on every page.', level: 'warning', fatal: false, refs: ['page.hbs'], rule: 'GS110-NO-MISSING-PAGE-BUILDER-USAGE' }
const ERROR = { code: 'gs_fatal', message: 'A template uses a helper Ghost removed.', level: 'error', fatal: true, refs: ['post.hbs'], rule: 'GS001-DEPR-FIXTURE' }
const verdictOf = (errors, warnings) => ({ major: 6, gscan: '4.49.7', blocked: errors.length > 0, errors, warnings })
const deployOf = (extra = {}) => ({ version: '1.0.0', themeName: 'inflozo-pilot-sections', status: 'checking', activated: false, bytes: 240_000, gscan: verdictOf([], [WARNING]), quality: { blocked: false, errors: [], warnings: [] }, ...extra })
const viewOf = (stage, timings, { error = null, deploy = deployOf(), previous = null, routesFile = null } = {}) =>
  ({ job: { id: 'job-718', stage, error, timings, cancelRequested: false }, deploy, previous, routesFile })
const CHECKED = { compiling: TIMED.compiling, checking: TIMED.checking }
const PREFLIGHT = [
  viewOf('queued', {}, { deploy: null }),
  viewOf('compiling', { compiling: { at: AT } }, { deploy: null }),
  viewOf('checking', { compiling: TIMED.compiling, checking: { at: AT } }),
  viewOf('awaiting_ship', CHECKED),
]
const UPLOADING = viewOf('uploading', { ...CHECKED, uploading: { at: AT } })
const ACTIVATING = viewOf('activating', { ...CHECKED, uploading: TIMED.uploading, activating: { at: AT } })
const LIVE_ENDING = viewOf('done', { ...CHECKED, uploading: TIMED.uploading, activating: TIMED.activating, routes: { kind: 'fallback', cause: 'no_token' } },
  { deploy: deployOf({ status: 'live', activated: true }), routesFile: 'routes:\n\ncollections:\n  /harness-list/:\n    permalink: /harness-list/{slug}/\n' })

/** the route, answered: POST → the job id, each GET → the next view of the sequence the last POST's intent picked (its last
 *  repeated). Every body the wizard sent is kept. The route alone: the lock's and the sync's beats pass untouched. */
async function plantDeploy(page, plan) {
  const sent = []
  let seq = []
  let n = 0
  await page.route((url) => DEPLOY_PATH.test(url.pathname), (route) => {
    const req = route.request()
    if (req.method() === 'POST') {
      const body = req.postDataJSON()
      sent.push(body)
      // Story 7.20a: B12b's Deploy without a snapshot is a Ship it of its own plan (`without`), where the journey gives one
      seq = (body.withoutSnapshot === true ? plan.without : undefined) ?? plan[body.intent] ?? []
      n = 0
      return route.fulfill({ status: body.intent === 'cancel' ? 200 : 202, contentType: 'application/json', body: JSON.stringify({ job: 'job-718' }) })
    }
    const view = seq[Math.min(n, seq.length - 1)]
    n += 1
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(view) })
  })
  return sent
}

/** the wizard, opened from the keyboard: Ship it focused and pressed */
async function openWizard(page) {
  await shipIt(page).focus()
  await page.keyboard.press('Enter')
  await expect(wizard(page)).toBeVisible()
}
/** Destination → Run checks, and the Pre-flight landed: Ship it live, or greyed with its reason */
async function runChecks(page) {
  await page.locator('#deploy-run').focus()
  await page.keyboard.press('Enter')
  await expect(wizard(page)).toHaveAttribute('data-deploy-wizard', 'check')
}

test('7.18a · Ship it is S4\'s coral split button after ⋯ with "Deploy options" as its ▾; Enter opens the wizard on Destination with Deploy & activate chosen, and Esc gives focus back to Ship it', async ({ page }) => {
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-ship': 'full' })
  await open(page)
  // its NAME: the busy words sit in the same cell, hidden (R-98's `BusyLabel`), so the label never moves the bar
  await expect(shipIt(page)).toHaveAccessibleName(DW.ship)
  const look = await shipIt(page).evaluate((b) => ({ bg: getComputedStyle(b).backgroundColor, h: b.getBoundingClientRect().height, after: !!(document.getElementById('editor-more').compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING) }))
  expect(look, 'S4: coral-text, 32 high, after ⋯').toEqual({ bg: 'rgb(194, 56, 31)', h: 32, after: true })
  await expect(page.locator('#editor-ship + button')).toHaveAttribute('aria-label', DW.options)
  // the control: nothing is open before the press
  await expect(page.locator('dialog[open]')).toHaveCount(0)
  await openWizard(page)
  await expect(wizard(page)).toHaveAttribute('data-deploy-wizard', 'destination')
  await expect(wizard(page).locator('input[value="activate"]')).toBeChecked()
  expect(await page.evaluate(() => document.querySelector('dialog[data-deploy-wizard]').contains(document.activeElement)), 'focus moved in').toBe(true)
  // the rail numbers the steps that show — every one, in order, its number before its name (on Destination none is done yet);
  // `full` is no first deploy, so Story 7.19's Safety net is not among them
  await expect(wizard(page).locator('ol li')).toHaveText(DEPLOY.stepsFor({ safety: false, backup: false }).map((s, i) => new RegExp(`^${i + 1}\\s*${s.label}$`)))
  await expect(wizard(page).locator('[data-theme-name]')).toHaveText('inflozo-pilot-sections')
  // Story 7.24 — `full` is this project's first ship to the site: D1a's chip (7.18a drew the plain version)
  await expect(wizard(page)).toContainText(DW.chipNew(1))
  await page.keyboard.press('Escape')
  await expect(wizard(page)).toHaveCount(0)
  await expect(shipIt(page)).toBeFocused()
})

test('7.18a · Ship it is there at every width — after ⋯ in the compact bar too — and reads "Ship update" once the project has shipped', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 720 })
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-ship': 'shipped' })
  // below 1280 Layers is an overlay, so `open`'s row is not drawn: the painted canvas is the landmark
  await page.goto(HARNESS)
  await expect(canvasFrame(page).locator('#canvas > *').first()).toBeVisible()
  await expect(page.locator('#editor-more')).toBeVisible()
  await expect(shipIt(page)).toBeVisible()
  await expect(shipIt(page)).toHaveAccessibleName(DW.shipUpdate)
  const [more, ship] = await Promise.all([page.locator('#editor-more').boundingBox(), shipIt(page).boundingBox()])
  expect(ship.x, 'Ship it sits right of ⋯').toBeGreaterThan(more.x + more.width)
})

test('R-266 (Story 7.18a\'s Review): beside Ship it and "Ship update", S4\'s centred group stays centred in the bar from 1366 up, and within the ruled 6px at 1280; Theme settings is a gear named in its own words', async ({ page }) => {
  // measured at the Review: as built it sat 17px left at 1440, 54 at 1366 and 97 at 1280 — this is that measure, held
  const offsets = []
  for (const ship of ['full', 'shipped']) {
    await page.setExtraHTTPHeaders({ 'x-inflozo-harness-ship': ship })
    for (const width of [1536, 1440, 1366, 1280]) {
      await page.setViewportSize({ width, height: 900 })
      await page.goto(HARNESS)
      await expect(shipIt(page)).toBeVisible()
      await expect(page.locator('#editor-theme-settings')).toBeVisible()
      const off = await page.evaluate(() => {
        const g = document.getElementById('editor-centre').getBoundingClientRect()
        const h = document.getElementById('editor-centre').closest('header').getBoundingClientRect()
        return Math.abs((g.left + g.right) / 2 - (h.left + h.right) / 2)
      })
      offsets.push({ ship, width, off })
    }
  }
  for (const o of offsets) expect(o.off, `${o.ship} at ${o.width}`).toBeLessThanOrEqual(o.width >= 1366 ? 1 : 7)
  await expect(page.locator('#editor-theme-settings')).toHaveAccessibleName('Theme settings')
  await expect(page.locator('#editor-theme-settings')).toHaveAttribute('title', 'Theme settings')
  await expect(page.locator('#editor-theme-settings svg')).toHaveCount(1)
})

test('7.18a · ⌘⏎ does what Ship it does — from the canvas and with the caret in a panel field — and the wizard it opens is the same', async ({ page }) => {
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-ship': 'full' })
  await open(page)
  await page.locator('section[aria-label="Canvas"]').focus()
  await page.keyboard.press('ControlOrMeta+Enter')
  await expect(wizard(page)).toHaveAttribute('data-deploy-wizard', 'destination')
  await page.keyboard.press('Escape')
  await expect(shipIt(page), 'focus returns to Ship it, whatever opened it').toBeFocused()
  // with the caret in a field: a ⌘ press, so it is not WCAG 2.1.4's to refuse
  const { page: own } = await rows(page)
  await select(page, own[0])
  await openGroup(page)
  const field = page.locator('#editor-controls input[type="text"]:visible').first()
  await field.focus()
  await expect(field, 'a field nothing focused would prove nothing').toBeFocused()
  await page.keyboard.press('ControlOrMeta+Enter')
  await expect(wizard(page)).toHaveAttribute('data-deploy-wizard', 'destination')
  await page.keyboard.press('Escape')
  await expect(wizard(page)).toHaveCount(0)
})

/** Story 7.22's ▾ row, read from its one list (`lib/retention.ts`) */
const HISTORY_ROW = (await import(new URL('../../apps/web/lib/retention.ts', import.meta.url).href)).HISTORY_WORDS.open
test('7.18a · the ▾ menu: Deploy & activate (⌘⏎) and Deploy only with their captions, Download routes.yaml only while the project has routing; Deploy only opens the wizard with Deploy only chosen', async ({ page }) => {
  const menuRows = async () => {
    const caret = page.locator('#editor-ship + button')
    await caret.focus()
    await page.keyboard.press('Enter')
    await expect(shipMenu(page)).toBeVisible()
    return shipMenu(page).locator('li button').allInnerTexts()
  }
  // the control: no routing, no Download routes.yaml
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-ship': 'shipped' })
  await open(page)
  const plain = await menuRows()
  // Story 7.22 — History is the menu's last row at every width (RE-EXPECTED: it was absent until then)
  // RE-EXPECTED by Story 7.26: Download theme is S4d's row after Deploy only, on every project
  expect(plain).toHaveLength(4)
  expect(plain[2]).toContain(DEPLOY.EXPORT_WORDS.row)
  expect(plain[2]).toContain(DEPLOY.EXPORT_WORDS.caption)
  expect(plain[3]).toContain(HISTORY_ROW)
  await page.keyboard.press('Escape')
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-ship': 'shipped', 'x-inflozo-harness-routes': 'on' })
  await open(page)
  const routed = await menuRows()
  expect(routed[0]).toContain(DW.activate)
  expect(routed[0]).toContain(DW.activateCaption(3))
  expect(routed[0]).toContain('⌘⏎')
  expect(routed[1]).toContain(DW.uploadOnly)
  expect(routed[1]).toContain(DW.uploadOnlyCaption(3, 2))
  // RE-EXPECTED by Story 7.26: S4d's order — Download theme after Deploy only, before Download routes.yaml
  expect(routed[2]).toContain(DEPLOY.EXPORT_WORDS.row)
  expect(routed[3]).toContain(DW.downloadRoutes)
  expect(routed[4]).toContain(HISTORY_ROW)
  expect(routed).toHaveLength(5)
  // ↓ to Deploy only, Enter: the wizard, with that card chosen
  await page.keyboard.press('ArrowDown')
  await expect(shipMenu(page).locator('li button').nth(1)).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(wizard(page)).toHaveAttribute('data-deploy-wizard', 'destination')
  await expect(wizard(page).locator('input[value="upload"]')).toBeChecked()
  await expect(wizard(page)).toContainText(DW.uploadOnlyCard(3, 2))
})

test('7.18a · a clean Pre-flight: Run checks starts one job, its rows land — compiled, checked over both gates, the pass lines, the warning, routes.yaml — and Ship it is live; Ship it goes through S8c to Live, each stage said as it starts', async ({ page }) => {
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-ship': 'full', 'x-inflozo-harness-routes': 'on' })
  const sent = await plantDeploy(page, { preflight: PREFLIGHT, ship: [UPLOADING, UPLOADING, ACTIVATING, ACTIVATING, LIVE_ENDING] })
  await open(page)
  await openWizard(page)
  await runChecks(page)
  const ship = page.locator('#deploy-ship')
  await expect(ship).not.toHaveAttribute('aria-disabled', 'true', { timeout: 15_000 })
  expect(sent[0]).toMatchObject({ intent: 'preflight', mode: 'activate' })
  expect(typeof sent[0].session, 'the tab\'s lock session rides along').toBe('string')
  await expect(wizard(page)).toContainText(DW.compiled)
  await expect(wizard(page)).toContainText(DW.compiledMeta(TIMED.compiling.ms, TIMED.compiling.bytes))
  await expect(wizard(page)).toContainText(DW.checked)
  await expect(wizard(page)).toContainText(DW.checkedMeta(0, 1))
  for (const line of [DW.passMajor(6), DW.passHelpers]) await expect(wizard(page)).toContainText(line)
  await expect(wizard(page).locator('[data-finding="warning"]')).toContainText(WARNING.message)
  await expect(wizard(page)).toContainText(DW.routesValid)
  await expect(wizard(page)).toContainText(DW.warningsOnly)
  // R-260: the routing has a filtered collection and the harness links no site to read, so the check says it could not run
  await expect(wizard(page).locator('[data-unlisted]')).toHaveText(DW.unlistedUnread('harness.example'))
  expect(await deploySaid(page)).toBe(DW.sayChecked(0, 1))
  // a finding opens from the keyboard and says its detail
  const toggle = wizard(page).locator('[data-finding] button[aria-expanded]').first()
  await toggle.focus()
  await page.keyboard.press('Enter')
  await expect(toggle).toHaveAttribute('aria-expanded', 'true')
  await expect(wizard(page)).toContainText(WARNING.detail)
  // Ship it: S8c, its Cancel greyed with the reason, then Live with the confetti and B16
  await ship.focus()
  await page.keyboard.press('Enter')
  await expect(wizard(page)).toHaveAttribute('data-deploy-wizard', 'ship')
  expect(sent[1]).toMatchObject({ intent: 'ship', job: 'job-718', mode: 'activate' })
  await expect(wizard(page)).toContainText(DW.shippingTitle(1))
  await expect(page.locator('#deploy-cancel')).toHaveAttribute('aria-disabled', 'true')
  await expect(page.locator('#deploy-cancel-reason')).toHaveText(DW.cannotCancel)
  await expect.poll(() => deploySaid(page)).toBe(DW.sayUploading)
  // once it starts, it finishes: Esc does not close it
  await page.keyboard.press('Escape')
  await expect(wizard(page)).toBeVisible()
  await expect.poll(() => deploySaid(page), { timeout: 15_000 }).toBe(DW.sayActivating(1))
  await expect(wizard(page)).toHaveAttribute('data-deploy-wizard', 'live', { timeout: 15_000 })
  await expect.poll(() => deploySaid(page)).toBe(DW.liveTitle)
  await expect(wizard(page)).toContainText(DW.liveTitle)
  await expect(wizard(page).locator('[data-confetti]')).toBeVisible()
  await expect(wizard(page).locator('[data-routes-fallback="no_token"]')).toBeVisible()
  const view = wizard(page).locator('a[target="_blank"]', { hasText: DW.viewSite.replace(/ ↗$/, '') })
  await expect(view).toHaveAttribute('href', 'https://127.0.0.1:9')
  await expect(view).toContainText(DW.newTab)
  await page.keyboard.press('Escape')
  await expect(wizard(page)).toHaveCount(0)
})

test('7.18a · UX-DR15: the confetti falls once, and under prefers-reduced-motion it is drawn still', async ({ page }) => {
  const live = async () => {
    await plantDeploy(page, { preflight: PREFLIGHT, ship: [LIVE_ENDING] })
    await open(page)
    await openWizard(page)
    await runChecks(page)
    const ship = page.locator('#deploy-ship')
    await expect(ship).not.toHaveAttribute('aria-disabled', 'true', { timeout: 15_000 })
    await ship.focus()
    await page.keyboard.press('Enter')
    await expect(wizard(page).locator('[data-confetti]')).toBeVisible({ timeout: 15_000 })
    // DW-378 (Story 7.18b): it falls ONCE — every piece's one animation runs one iteration
    const runs = await wizard(page).locator('[data-confetti]').evaluate((svg) => [...svg.querySelectorAll('[data-piece]')].flatMap((p) => p.getAnimations().map((a) => a.effect.getTiming().iterations)))
    expect(runs.every((i) => i === 1), `each piece falls once: ${JSON.stringify(runs)}`).toBe(true)
    return runs.length
  }
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-ship': 'full' })
  // the control: with motion allowed, every piece is falling
  expect(await live()).toBeGreaterThan(0)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  expect(await live(), 'reduced motion: still').toBe(0)
})

test('7.18a · a blocked Pre-flight greys Ship it with the reason in its caption, and a press sends nothing; an unreadable routing\'s reason links to the way out', async ({ page }) => {
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-ship': 'full' })
  const blocked = viewOf('failed', CHECKED, { error: ERROR, deploy: deployOf({ status: 'failed', gscan: verdictOf([ERROR], [WARNING]) }) })
  const sent = await plantDeploy(page, { preflight: [...PREFLIGHT.slice(0, 3), blocked] })
  await open(page)
  await openWizard(page)
  await runChecks(page)
  const ship = page.locator('#deploy-ship')
  await expect(page.locator('#deploy-ship-reason')).toHaveText(DW.fixErrors(1), { timeout: 15_000 })
  await expect(ship).toHaveAttribute('aria-disabled', 'true')
  await expect(ship).toHaveAttribute('aria-describedby', 'deploy-ship-reason')
  await expect(wizard(page)).toContainText(DW.checkedMeta(1, 1))
  await expect(wizard(page).locator('[data-finding="error"]')).toContainText(ERROR.message)
  await expect(wizard(page)).not.toContainText(DW.warningsOnly)
  await ship.focus()
  await page.keyboard.press('Enter')
  await page.waitForTimeout(300)
  expect(sent.map((b) => b.intent), 'the greyed Ship it sends nothing').toEqual(['preflight'])
  expect(await deploySaid(page)).toBe(DW.sayChecked(1, 1))
  // Back: Destination again
  await page.locator('#deploy-back').focus()
  await page.keyboard.press('Enter')
  await expect(wizard(page)).toHaveAttribute('data-deploy-wizard', 'destination')
  // an unreadable routing: its reason and R-261's way out — with the compiling stage closed as the server closes it on a block
  // before any compile (an `ms`, no zip's `bytes`), so no "Theme compiled" is drawn for a compile that never ran (the review)
  await page.unrouteAll()
  await plantDeploy(page, { preflight: [viewOf('failed', { compiling: { at: AT, ms: 40 } }, { deploy: null, error: DEPLOY.deployError('routes_unreadable', { host: 'harness.example' }) })] })
  await runChecks(page)
  await expect(page.locator('#deploy-ship-reason')).toContainText(DW.routesUnreadable)
  await expect(wizard(page)).not.toContainText(DW.compiled)
  await expect(wizard(page)).toContainText(DW.stageFailed(DEPLOY.STAGE_NAMES.compiling))
  const out = page.locator('#deploy-ship-reason a')
  await expect(out).toHaveText(DW.routesStartAgain)
  await expect(out).toHaveAttribute('href', `/app${ROUTES_LIB.resetRoutingPath(HARNESS_PROJECT_ID)}`)
})

test('7.18a · Cancel during Checking says "Cancelling…", and the cancelled job leaves the wizard back at Destination', async ({ page }) => {
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-ship': 'full' })
  const checking = viewOf('checking', { compiling: TIMED.compiling, checking: { at: AT } })
  const sent = await plantDeploy(page, { preflight: [PREFLIGHT[0], checking], cancel: [checking, checking, checking, viewOf('cancelled', { compiling: TIMED.compiling, checking: { at: AT } }, { deploy: null })] })
  await open(page)
  await openWizard(page)
  await runChecks(page)
  const cancel = page.locator('#deploy-cancel')
  await expect(cancel).toBeVisible()
  // DW-378: Compiling began and ended before the first read, and it is said all the same, before Checking
  await expect.poll(() => deploySaid(page)).toBe(`${DW.sayCompiling} ${DW.sayChecking}`)
  await cancel.focus()
  await page.keyboard.press('Enter')
  expect.soft(await cancel.getAttribute('aria-busy')).toBe('true')
  // DW-378: "Cancelling…" is HELD on screen while the row still stands in Checking — past a read or two, not one frame
  await expect(cancel).toHaveAccessibleName(DW.cancelling)
  await page.waitForTimeout(1500)
  // the canned row stands in Checking for three reads after the press, so at 1.5 s it MUST still say it — never skipped (the Review)
  await expect(wizard(page)).toHaveAttribute('data-deploy-wizard', 'check')
  await expect(cancel).toHaveAccessibleName(DW.cancelling)
  await expect(wizard(page)).toHaveAttribute('data-deploy-wizard', 'destination', { timeout: 15_000 })
  expect(sent.map((b) => b.intent)).toEqual(['preflight', 'cancel'])
  expect(sent[1].job).toBe('job-718')
})

test('7.18a · a refused key while shipping: S8d′ says Ghost\'s no in health\'s sentence with Reconnect site; Esc waits while it uploads, then closes', async ({ page }) => {
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-ship': 'full' })
  const refused = DEPLOY.deployError('ghost_key_refused', { host: 'harness.example', siteId: '00000000-0000-4000-8000-000000000718' })
  await plantDeploy(page, { preflight: PREFLIGHT, ship: [UPLOADING, UPLOADING, viewOf('failed', { ...CHECKED, uploading: { at: AT } }, { error: refused, deploy: deployOf({ status: 'failed' }) })] })
  await open(page)
  await openWizard(page)
  await runChecks(page)
  const ship = page.locator('#deploy-ship')
  await expect(ship).not.toHaveAttribute('aria-disabled', 'true', { timeout: 15_000 })
  await ship.focus()
  await page.keyboard.press('Enter')
  await expect(wizard(page)).toHaveAttribute('data-deploy-wizard', 'ship')
  await page.keyboard.press('Escape')
  // DW-378: a close would take a frame — settle past it before saying it stayed open
  await page.waitForTimeout(400)
  await expect(wizard(page), 'uploading: Esc is refused').toBeVisible()
  // S8d′ names S8c's own row: "Uploading to Ghost failed" (the review, 2026-10-19)
  await expect(wizard(page).locator('#deploy-title')).toHaveText(DW.stageFailed(DW.uploadingRow), { timeout: 15_000 })
  await expect(wizard(page)).toContainText(DW.keyRefused)
  await expect(wizard(page)).toContainText(DW.keyRefusedBody)
  await expect(wizard(page).getByRole('link', { name: DW.reconnect })).toHaveAttribute('href', '/app/sites/keys?site=00000000-0000-4000-8000-000000000718')
  await page.keyboard.press('Escape')
  await expect(wizard(page)).toHaveCount(0)
})

test('7.31 · a deploy lost after its upload began (R-316): S8d′ shows and announces that the theme may already be on the site — never "before anything reached your site" — with Close and no fix; lost while activating, or with the theme on the site and activating never entered, the same under "Activating failed"', async ({ page }) => {
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-ship': 'full' })
  const words = "We lost track of this deploy part-way, so your new theme may already be on harness.example. Check your site, and ship again if it isn't there."
  const error = DEPLOY.deployError('deploy_lost', { host: 'harness.example' })
  for (const [stage, timings, status] of [[DEPLOY.STAGE_NAMES.uploading, { uploading: { at: AT } }, 'failed'], [DEPLOY.STAGE_NAMES.activating, { uploading: TIMED.uploading, activating: { at: AT } }, 'uploaded'], [DEPLOY.STAGE_NAMES.activating, { uploading: TIMED.uploading }, 'uploaded']]) {
    await plantDeploy(page, { preflight: PREFLIGHT, ship: [UPLOADING, viewOf('failed', { ...CHECKED, ...timings }, { error, deploy: deployOf({ status }) })] })
    await open(page)
    await openWizard(page)
    await runChecks(page)
    const ship = page.locator('#deploy-ship')
    await expect(ship).not.toHaveAttribute('aria-disabled', 'true', { timeout: 15_000 })
    await ship.focus()
    await page.keyboard.press('Enter')
    await expect(wizard(page).locator('#deploy-title')).toHaveText(DW.stageFailed(stage), { timeout: 15_000 })
    await expect(wizard(page)).toHaveAttribute('data-deploy-wizard', 'ship')
    // shown: the sentence in the tinted box, and no fix of its own
    await expect(wizard(page).getByText(words, { exact: true }).and(wizard(page).locator('.bg-danger-tint *'))).toBeVisible()
    await expect(wizard(page)).not.toContainText('before anything reached your site')
    await expect(wizard(page).getByRole('link')).toHaveCount(0)
    // announced: the stage and the sentence, politely
    await expect.poll(() => deploySaid(page), { message: 'said politely' }).toContain(`${DW.stageFailed(stage)}. ${words}`)
    await wizard(page).getByRole('button', { name: DW.close, exact: true }).last().focus()
    await page.keyboard.press('Enter')
    await expect(wizard(page)).toHaveCount(0)
    await page.unrouteAll()
  }
})

test('7.18a · Deploy only ends on D2f, "Activating · Not requested"; Re-activate says "Activating…", activates the same job and ends Live', async ({ page }) => {
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-ship': 'shipped' })
  const d2f = viewOf('done', { ...CHECKED, uploading: TIMED.uploading }, { deploy: deployOf({ version: '3.0.0', status: 'uploaded' }), previous: 2 })
  const live = viewOf('done', { ...CHECKED, uploading: TIMED.uploading, activating: TIMED.activating, routes: { kind: 'live' } }, { deploy: deployOf({ version: '3.0.0', status: 'live', activated: true }), previous: 3 })
  const sent = await plantDeploy(page, { preflight: PREFLIGHT, ship: [UPLOADING, d2f], activate: [d2f, viewOf('activating', { ...CHECKED, uploading: TIMED.uploading, activating: { at: AT } }, { deploy: deployOf({ version: '3.0.0', status: 'uploaded' }), previous: 2 }), live] })
  await open(page)
  await page.locator('#editor-ship + button').focus()
  await page.keyboard.press('Enter')
  await expect(shipMenu(page)).toBeVisible()
  await expect(shipMenu(page).locator('li button').first()).toBeFocused() // focused a frame after it opens (`lib/menu.ts`)
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Enter')
  await expect(wizard(page).locator('input[value="upload"]')).toBeChecked()
  await runChecks(page)
  const ship = page.locator('#deploy-ship')
  await expect(ship).not.toHaveAttribute('aria-disabled', 'true', { timeout: 15_000 })
  await ship.focus()
  await page.keyboard.press('Enter')
  await expect(wizard(page).locator('#deploy-title')).toHaveText(DW.uploadOnlyTitle, { timeout: 15_000 })
  expect(sent[1]).toMatchObject({ intent: 'ship', mode: 'upload' })
  await expect(wizard(page)).toContainText(DW.uploadOnlyBody(3, 2, 'harness.example'))
  for (const part of DW.activatingNotRequested(3).split(' · ')) await expect(wizard(page)).toContainText(part)
  await expect(wizard(page)).toContainText(DW.liveChip(2))
  await expect(wizard(page).locator('[data-confetti]'), 'no confetti on D2f').toHaveCount(0)
  const again = page.locator('#deploy-reactivate')
  await again.focus()
  await page.keyboard.press('Enter')
  expect.soft(await again.getAttribute('aria-busy')).toBe('true')
  await expect(wizard(page)).toHaveAttribute('data-deploy-wizard', 'live', { timeout: 15_000 })
  expect(sent[2]).toMatchObject({ intent: 'activate', job: 'job-718' })
  await expect(wizard(page).locator('[data-routes-ending="live"]')).toHaveText(DW.routesLive('harness.example'))
})

test('7.18a · an activation that did not complete ends on D2e, "Didn\'t complete", with v{prev} still live and no confetti', async ({ page }) => {
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-ship': 'shipped' })
  const d2e = viewOf('done', { ...CHECKED, uploading: TIMED.uploading, activating: TIMED.activating }, { deploy: deployOf({ version: '3.0.0', status: 'uploaded' }), previous: 2 })
  await plantDeploy(page, { preflight: PREFLIGHT, ship: [UPLOADING, d2e] })
  await open(page)
  await openWizard(page)
  await runChecks(page)
  const ship = page.locator('#deploy-ship')
  await expect(ship).not.toHaveAttribute('aria-disabled', 'true', { timeout: 15_000 })
  await ship.focus()
  await page.keyboard.press('Enter')
  await expect(wizard(page).locator('#deploy-title')).toHaveText(DW.notLiveTitle, { timeout: 15_000 })
  await expect(wizard(page)).toContainText(DW.notLiveBody(3, 2, 'harness.example'))
  for (const part of DW.activatingDidnt(3).split(' · ')) await expect(wizard(page)).toContainText(part)
  await expect(wizard(page).locator('[data-confetti]')).toHaveCount(0)
  // DW-378 (Story 7.18b): the activation began and ended between two reads, and is said all the same, before the ending
  expect(await deploySaid(page)).toBe(`${DW.sayActivating(3)} ${DW.notLiveTitle}`)
  await page.getByRole('button', { name: DW.leave }).focus()
  await page.keyboard.press('Enter')
  await expect(wizard(page)).toHaveCount(0)
})

test('7.32 · the switch\'s answer lost (R-320): D2e\'s card — the same rail, the sky chip, the same two buttons — saying the theme may already be live, announced politely, with no "live: v2" chip and nothing saying the site did not change; Re-activate that Ghost then refuses ends on D2e\'s ordinary words', async ({ page }) => {
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-ship': 'shipped' })
  const ended = (activating) => viewOf('done', { ...CHECKED, uploading: TIMED.uploading, activating }, { deploy: deployOf({ version: '3.0.0', status: 'uploaded' }), previous: 2 })
  const lost = ended({ ...TIMED.activating, lost: true })
  const again = new Date(Date.parse(AT) + 60_000).toISOString()
  const sent = await plantDeploy(page, {
    preflight: PREFLIGHT, ship: [UPLOADING, lost],
    activate: [lost, viewOf('activating', { ...CHECKED, uploading: TIMED.uploading, activating: { at: again } }, { deploy: deployOf({ version: '3.0.0', status: 'uploaded' }), previous: 2 }), ended({ at: again, ms: 900 })],
  })
  await open(page)
  await openWizard(page)
  await runChecks(page)
  const ship = page.locator('#deploy-ship')
  await expect(ship).not.toHaveAttribute('aria-disabled', 'true', { timeout: 15_000 })
  await ship.focus()
  await page.keyboard.press('Enter')
  // the words, the owner's own (R-320)
  await expect(wizard(page).locator('#deploy-title')).toHaveText('Your theme is on your site and may already be live.', { timeout: 15_000 })
  await expect(wizard(page)).toContainText("v3 uploaded cleanly, but we lost Ghost's answer when we asked it to switch, so harness.example may already be showing it. Re-activate v3 to be sure.")
  await expect(wizard(page)).toContainText('Activating v3')
  const chip = wizard(page).getByText('No answer', { exact: true })
  await expect(chip).toBeVisible()
  // none of D2e's claims
  for (const untrue of [DW.liveChip(2), 'nothing on your site changed', "isn't live yet", 'still serving']) await expect(wizard(page), untrue).not.toContainText(untrue)
  await expect(wizard(page).locator('[data-confetti]')).toHaveCount(0)
  expect(await deploySaid(page)).toBe(`${DW.sayActivating(3)} ${DW.maybeLiveTitle}`)
  // D2e's card, read while it says this…
  const look = () => wizard(page).evaluate((d) => {
    const style = (e) => { const s = getComputedStyle(e); return [s.color, s.backgroundColor, s.borderTopColor, s.fontSize] }
    return {
      rail: d.querySelector('ol').innerText,
      chip: style([...d.querySelectorAll('.bg-sky-tint')].find((e) => /^(No answer|Didn't complete)$/.test(e.textContent ?? ''))),
      tile: style(d.querySelector('#deploy-title').closest('div').previousElementSibling),
      title: style(d.querySelector('#deploy-title')),
      buttons: [...d.querySelectorAll('button')].filter((b) => /^(deploy-reactivate)$/.test(b.id) || b.textContent.includes('Leave')).map(style),
    }
  })
  const unsure = await look()
  expect(unsure.chip.slice(0, 3), 'the sky chip').toEqual(['rgb(43, 91, 215)', 'rgb(234, 240, 255)', 'rgb(212, 224, 250)'])
  expect(unsure.buttons).toHaveLength(2)
  await expect(page.getByRole('button', { name: DW.leave })).toBeVisible()
  // …and again once Ghost has refused the switch: the same card, in D2e's ordinary words
  const button = page.locator('#deploy-reactivate')
  await expect(button).toHaveAccessibleName(DW.reactivate(3))
  await button.focus()
  await page.keyboard.press('Enter')
  await expect(wizard(page).locator('#deploy-title')).toHaveText(DW.notLiveTitle, { timeout: 15_000 })
  expect(sent[2]).toMatchObject({ intent: 'activate', job: 'job-718' })
  await expect(wizard(page)).toContainText(DW.notLiveBody(3, 2, 'harness.example'))
  await expect(wizard(page)).toContainText(DW.liveChip(2))
  expect(await look(), 'one card for both').toEqual(unsure)
})

test('7.18a · no site to ship to: Destination says so and links to Sites, with no Run checks; a Preview-only site shows S8a′ (B15\'s words until Story 7.26), with no Run checks', async ({ page }) => {
  await open(page)
  await openWizard(page)
  await expect(wizard(page)).toContainText(DW.noSite)
  await expect(wizard(page).getByRole('link', { name: DW.goToSites })).toHaveAttribute('href', '/app/sites')
  await expect(page.locator('#deploy-run')).toHaveCount(0)
  await page.keyboard.press('Escape')
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-ship': 'preview' })
  await open(page)
  await openWizard(page)
  // RE-EXPECTED by Story 7.26: S8a′'s block, as drawn, in place of B15's panel — its sentence and Download theme
  await expect(wizard(page).locator('[data-preview-only]')).toContainText(DW.previewOnly)
  await expect(wizard(page).locator('#deploy-export')).toBeVisible()
  await expect(page.locator('#deploy-run')).toHaveCount(0)
  // the control: a full site has Run checks
  await page.keyboard.press('Escape')
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-ship': 'full' })
  await open(page)
  await openWizard(page)
  await expect(page.locator('#deploy-run')).toBeVisible()
})

test('7.18a · Run checks with an edit the flush could not send: nothing starts, and the wizard says why', async ({ page }) => {
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-ship': 'full' })
  const sent = await plantDeploy(page, { preflight: PREFLIGHT })
  // the save is refused, so the edit stays unsent
  await page.route('**/sync', (route) => route.fulfill({ status: 503, body: '' }))
  await open(page)
  const { page: own } = await rows(page)
  await select(page, own[0])
  await page.keyboard.press('ControlOrMeta+d')
  await expect.poll(async () => (await rows(page)).page.length).toBe(own.length + 1)
  await openWizard(page)
  await page.locator('#deploy-run').focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('#deploy-refused')).toHaveText(DW.editsUnsent, { timeout: 20_000 })
  expect(sent, 'no job was asked for').toEqual([])
  await expect(wizard(page)).toHaveAttribute('data-deploy-wizard', 'destination')
})

test('7.18a · reading along, Ship it opens D8g on Wait in D8g\'s words; Esc closes it with no wizard, and a refused take-over keeps its sentence and opens nothing', async ({ page }) => {
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-ship': 'full', 'x-inflozo-harness-lock': 'reader' })
  await open(page)
  const d8g = page.locator('dialog:has(#editor-ship-takeover-title)')
  await shipIt(page).focus()
  await page.keyboard.press('Enter')
  await expect(d8g).toBeVisible()
  await expect(page.locator('#editor-ship-takeover-title')).toHaveText(LOCK.LOCK_COPY.shipTitle)
  await expect(d8g).toContainText(LOCK.LOCK_COPY.shipBody)
  await expect(d8g.getByRole('button', { name: LOCK.LOCK_COPY.wait })).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(d8g).toBeHidden()
  // DW-378: a wizard that opened late would open after a frame or two — settle before saying none did
  await page.waitForTimeout(400)
  await expect(wizard(page)).toHaveCount(0)
  // ⌘⏎ is the same press
  await page.locator('section[aria-label="Canvas"]').focus()
  await page.keyboard.press('ControlOrMeta+Enter')
  await expect(d8g).toBeVisible()
  // the harness's lock route reaches no database: the take-over is refused, its sentence is said, and no wizard opens
  const was = await said(page)
  const confirm = d8g.getByRole('button', { name: LOCK.LOCK_COPY.shipConfirm })
  await confirm.focus()
  await page.keyboard.press('Enter')
  await expect.poll(async () => { const s = await said(page); return s !== was && s === LOCK.LOCK_COPY.unreachable }, { timeout: 15_000 }).toBe(true)
  await page.waitForTimeout(400)
  await expect(wizard(page)).toHaveCount(0)
})

test('7.18a · D8g\'s take-over that lands opens the wizard — after the reload the take-over makes, in this same tab, holding the lock', async ({ page }) => {
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-ship': 'full', 'x-inflozo-harness-lock': 'reader' })
  await open(page)
  // the lock route alone, answered as a take-over that WON (the harness has no database); every other intent goes on
  await page.route((url) => /\/projects\/[^/]+\/lock$/.test(url.pathname), (route) => {
    const body = route.request().postDataJSON()
    if (body?.intent !== 'takeover') return route.continue()
    const row = { holderSessionId: body.session, generation: 2, unsyncedEdits: 0, ageMs: 0, nudgeRequestedBy: null, nudgeAgeMs: null, request: null }
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ won: true, held: true, row }) })
  })
  await shipIt(page).focus()
  await page.keyboard.press('Enter')
  const d8g = page.locator('dialog:has(#editor-ship-takeover-title)')
  await expect(d8g).toBeVisible()
  await expect(wizard(page), 'the control: no wizard before the take-over').toHaveCount(0)
  // the page the take-over's hydrate reloads is no longer read along (the harness's header said so; now nobody holds it)
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-ship': 'full' })
  const reloaded = page.waitForEvent('load')
  await d8g.getByRole('button', { name: LOCK.LOCK_COPY.shipConfirm }).focus()
  await page.keyboard.press('Enter')
  await reloaded
  await expect(wizard(page)).toHaveAttribute('data-deploy-wizard', 'destination', { timeout: 15_000 })
  // and the ask was spent: a second reload opens nothing
  await page.keyboard.press('Escape')
  await page.reload()
  await expect(canvasFrame(page).locator('#canvas > *').first()).toBeVisible()
  await expect(wizard(page)).toHaveCount(0)
})

test('7.18a · "Fix in editor" closes the wizard and opens the finding\'s canvas', async ({ page }) => {
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-ship': 'full' })
  const blocked = viewOf('failed', CHECKED, { error: ERROR, deploy: deployOf({ status: 'failed', gscan: verdictOf([ERROR], []) }) })
  await plantDeploy(page, { preflight: [blocked] })
  await open(page)
  await openWizard(page)
  await runChecks(page)
  const fix = wizard(page).locator('[data-finding="error"] a', { hasText: DW.fixInEditor })
  // the error's file is post.hbs, so its canvas is Post (`placeOf`)
  await expect(wizard(page).locator('[data-finding="error"]')).toContainText(EDITOR.labelOf('post'))
  await expect(fix).toHaveAttribute('href', `${HARNESS}/post`)
  await fix.focus()
  await page.keyboard.press('Enter')
  await expect(wizard(page)).toHaveCount(0)
  await expect(page).toHaveURL(new RegExp(`${HARNESS}/post$`))
})

/* ── Story 7.29 — THE THEME-SIZE BUDGET'S ROW (R-310), drawn by the wizard's own check rows ─────────────────────────────────────
   (1) THE GUARD: the pictures alone are over the budget, so the job fails in Compiling with no checker run — the compiling stage
   closed as the server closes it (an `ms`, no zip's `bytes`) and the deploy's quality verdict the only one stored. The row is drawn
   under the failed Compiling row (`weighedOnly`), its words `budgetFinding`'s, Fix in editor to the canvas that places the image,
   and Ship it greyed and silent. (2) THE ZIP WEIGHED: the same finding in `quality.errors` beside a passing gscan verdict draws the
   same row. (3) THE CONTROL: a failed compile with no deploy row (an unreadable routing) draws no check box at all. */

const BUDGET = await import(new URL('../../packages/theme-compiler/src/budget.ts', import.meta.url).href)
const MIB = 1024 * 1024
/** a zip over the budget whose one image is placed on Home's own file */
const OVER_BUDGET = DEPLOY.budgetFinding({ over: 'zip', size: 46.3 * MIB, limit: BUDGET.THEME_BUDGET.zip, top: [{ kind: 'image', bytes: 46 * MIB, name: 'Huge logo', file: 'home.hbs' }] })
const budgetBlocked = (gscan) => ({ status: 'failed', gscan, quality: { blocked: true, errors: [OVER_BUDGET], warnings: [] } })

test('7.29 · the theme-size budget\'s row: the guard\'s block draws it under a failed Compiling row with Fix in editor to Home and Ship it greyed and silent; the zip weighed draws the same row; a failed compile with no deploy draws no check box', async ({ page }) => {
  // the words are the one list's, never retyped here (R-170)
  expect(OVER_BUDGET.message).toBe(DW.overZip(DEPLOY.themeSize(46.3 * MIB), DEPLOY.themeSize(BUDGET.THEME_BUDGET.zip)))
  expect(OVER_BUDGET.detail).toBe(DW.overDetail([`Huge logo — ${DEPLOY.themeSize(46 * MIB)}`]))
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-ship': 'full' })
  // (1) the guard: no compile, so no zip's size and no gscan verdict
  const guard = viewOf('failed', { compiling: { at: AT, ms: 40 } }, { error: OVER_BUDGET, deploy: deployOf(budgetBlocked(null)) })
  const sent = await plantDeploy(page, { preflight: [...PREFLIGHT.slice(0, 2), guard] })
  await open(page)
  await openWizard(page)
  await runChecks(page)
  const row = wizard(page).locator('[data-finding="error"]')
  await expect(row).toHaveCount(1, { timeout: 15_000 })
  await expect(row).toContainText(OVER_BUDGET.message)
  await expect(row).toContainText(OVER_BUDGET.detail)
  await expect(row.locator('a', { hasText: DW.fixInEditor })).toHaveAttribute('href', HARNESS)
  await expect(wizard(page).locator('[data-check-rows]')).toHaveCount(1)
  await expect(wizard(page)).toContainText(DW.stageFailed(DEPLOY.STAGE_NAMES.compiling))
  await expect(wizard(page)).not.toContainText(DW.compiled)
  const ship = page.locator('#deploy-ship')
  await expect(ship).toHaveAttribute('aria-disabled', 'true')
  await expect(page.locator('#deploy-ship-reason')).toHaveText(DW.fixErrors(1))
  await ship.focus()
  await page.keyboard.press('Enter')
  await page.waitForTimeout(300)
  expect(sent.map((b) => b.intent), 'the greyed Ship it sends nothing').toEqual(['preflight'])
  // (2) the zip weighed: compiled and checked, gscan passing, the same finding among the quality verdict's errors
  await page.locator('#deploy-back').focus()
  await page.keyboard.press('Enter')
  await expect(wizard(page)).toHaveAttribute('data-deploy-wizard', 'destination')
  await page.unrouteAll()
  await plantDeploy(page, { preflight: [...PREFLIGHT.slice(0, 3), viewOf('failed', CHECKED, { error: OVER_BUDGET, deploy: deployOf(budgetBlocked(verdictOf([], []))) })] })
  await runChecks(page)
  await expect(page.locator('#deploy-ship-reason')).toHaveText(DW.fixErrors(1), { timeout: 15_000 })
  await expect(row).toHaveCount(1)
  await expect(row).toContainText(OVER_BUDGET.message)
  await expect(row).toContainText(OVER_BUDGET.detail)
  await expect(row.locator('a', { hasText: DW.fixInEditor })).toHaveAttribute('href', HARNESS)
  await expect(wizard(page)).toContainText(DW.compiled)
  await expect(page.locator('#deploy-ship')).toHaveAttribute('aria-disabled', 'true')
  // (3) the control: a failed compile that stored no deploy row draws no check box — `weighedOnly` asks for a stored verdict
  await page.locator('#deploy-back').focus()
  await page.keyboard.press('Enter')
  await expect(wizard(page)).toHaveAttribute('data-deploy-wizard', 'destination')
  await page.unrouteAll()
  await plantDeploy(page, { preflight: [viewOf('failed', { compiling: { at: AT, ms: 40 } }, { deploy: null, error: DEPLOY.deployError('routes_unreadable', { host: 'harness.example' }) })] })
  await runChecks(page)
  await expect(page.locator('#deploy-ship-reason')).toContainText(DW.routesUnreadable, { timeout: 15_000 })
  await expect(wizard(page).locator('[data-check-rows]')).toHaveCount(0)
  await expect(wizard(page).locator('[data-finding]')).toHaveCount(0)
})

/* ── Story 7.18a — R-264: Deploy only cannot keep the old version live once this project's theme is the live one ─────────────
   (a) greyed — the ▾ row and S8a's card — with the reason in each one's caption slot, while Inflozo's record says so
   (`x-inflozo-harness-ship: live`), and a press there sends nothing; `shipped` is the control, where Deploy only is free.
   (b) whenever Ghost's answer says the upload went live, the ending is Live with the confetti — never D2f. */

const BLOCKED_WORDS = DW.uploadOnlyBlocked(2, 'harness.example', 3)

test('7.18a · R-264 (a): while this project\'s theme is live on the site, Deploy only is greyed — the ▾ row and S8a\'s card, each with the reason in its caption slot — and a press there opens and sends nothing', async ({ page }) => {
  const sent = await plantDeploy(page, { preflight: PREFLIGHT })
  const uploadRow = () => shipMenu(page).locator('li button').nth(1)
  const openShipMenu = async () => {
    await page.locator('#editor-ship + button').focus()
    await page.keyboard.press('Enter')
    await expect(shipMenu(page)).toBeVisible()
    // the menu focuses its first row a frame after it opens (`lib/menu.ts`): an arrow pressed before then lands nowhere
    await expect(shipMenu(page).locator('li button').first()).toBeFocused()
  }
  // the control: shipped, but another theme live — Deploy only is free
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-ship': 'shipped' })
  await open(page)
  await openShipMenu()
  await expect(uploadRow()).not.toHaveAttribute('aria-disabled', 'true')
  await expect(uploadRow()).toContainText(DW.uploadOnlyCaption(3, 2))
  await page.keyboard.press('Escape')
  // this project's theme is the live one
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-ship': 'live' })
  await open(page)
  await openShipMenu()
  await page.keyboard.press('ArrowDown')
  await expect(uploadRow(), 'still reached, so its reason is heard').toBeFocused()
  await expect(uploadRow()).toHaveAttribute('aria-disabled', 'true')
  await expect(uploadRow()).toHaveAccessibleDescription(BLOCKED_WORDS)
  await expect(uploadRow()).not.toContainText(DW.uploadOnlyCaption(3, 2))
  await page.keyboard.press('Enter')
  await page.waitForTimeout(400)
  await expect(wizard(page), 'the greyed row opens nothing').toHaveCount(0)
  await page.keyboard.press('Escape')
  // S8a's card: greyed, its reason in its line, and choosing it moves nothing
  await openWizard(page)
  const upload = wizard(page).locator('input[value="upload"]')
  await expect(upload).toHaveAttribute('aria-disabled', 'true')
  await expect(upload).toHaveAccessibleDescription(BLOCKED_WORDS)
  await expect(wizard(page)).not.toContainText(DW.uploadOnlyCard(3, 2))
  await wizard(page).locator('input[value="activate"]').focus()
  await page.keyboard.press('ArrowDown')
  await expect(wizard(page).locator('input[value="activate"]'), 'Deploy & activate stays chosen').toBeChecked()
  await expect(upload).not.toBeChecked()
  expect(sent, 'nothing was sent').toEqual([])
  // Run checks asks for Deploy & activate
  await runChecks(page)
  expect(sent.map((b) => [b.intent, b.mode])).toEqual([['preflight', 'activate']])
})

test('7.18a · R-264: a Deploy only the route refuses (422) says the reason, and nothing ships', async ({ page }) => {
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-ship': 'shipped' })
  const sent = await plantDeploy(page, { preflight: PREFLIGHT })
  await open(page)
  await page.locator('#editor-ship + button').focus()
  await page.keyboard.press('Enter')
  await expect(shipMenu(page).locator('li button').first()).toBeFocused() // focused a frame after it opens (`lib/menu.ts`)
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Enter')
  await expect(wizard(page).locator('input[value="upload"]')).toBeChecked()
  await runChecks(page)
  const ship = page.locator('#deploy-ship')
  await expect(ship).not.toHaveAttribute('aria-disabled', 'true', { timeout: 15_000 })
  // the server's record says this project's theme went live since this page was read: the ship is refused
  await page.route((url) => DEPLOY_PATH.test(url.pathname), (route) => {
    const req = route.request()
    if (req.method() !== 'POST') return route.fallback()
    sent.push(req.postDataJSON())
    return route.fulfill({ status: 422, contentType: 'text/plain', body: 'Deploy only is blocked' })
  })
  await ship.focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('#deploy-refused')).toHaveText(BLOCKED_WORDS)
  expect(sent.map((b) => [b.intent, b.mode])).toEqual([['preflight', 'upload'], ['ship', 'upload']])
  await expect(wizard(page)).toHaveAttribute('data-deploy-wizard', 'check')
})

test('7.18a · R-264 (b): a Deploy only Ghost made live at once ends Live with the confetti — no D2f, no separate activation asked for', async ({ page }) => {
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-ship': 'shipped' })
  // Ghost's answer said `themes[0].active`: the deploy is live and activated, and no `activating` stage ran
  const wentLive = viewOf('done', { ...CHECKED, uploading: TIMED.uploading, routes: { kind: 'live' } }, { deploy: deployOf({ version: '3.0.0', status: 'live', activated: true }), previous: 3 })
  const sent = await plantDeploy(page, { preflight: PREFLIGHT, ship: [UPLOADING, wentLive] })
  await open(page)
  await page.locator('#editor-ship + button').focus()
  await page.keyboard.press('Enter')
  await expect(shipMenu(page).locator('li button').first()).toBeFocused() // focused a frame after it opens (`lib/menu.ts`)
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Enter')
  await expect(wizard(page).locator('input[value="upload"]')).toBeChecked()
  await runChecks(page)
  const ship = page.locator('#deploy-ship')
  await expect(ship).not.toHaveAttribute('aria-disabled', 'true', { timeout: 15_000 })
  await ship.focus()
  await page.keyboard.press('Enter')
  await expect(wizard(page)).toHaveAttribute('data-deploy-wizard', 'live', { timeout: 15_000 })
  await expect(wizard(page)).toContainText(DW.liveTitle)
  await expect(wizard(page).locator('[data-confetti]')).toBeVisible()
  await expect(wizard(page)).not.toContainText(DW.uploadOnlyTitle)
  await expect(page.locator('#deploy-reactivate')).toHaveCount(0)
  expect(sent.map((b) => [b.intent, b.mode])).toEqual([['preflight', 'upload'], ['ship', 'upload']])
  await expect.poll(() => deploySaid(page)).toBe(DW.liveTitle)
})

/* ── Story 7.18a — R-260's row, every state: pass, one post, several, read from the site's Content API in the browser and
   answered here (`page.route`, with Ghost's CORS). `x-inflozo-harness-routes: negated` is the routing whose collection owns a
   post with no primary tag and does not list it; `on`, with the SAME posts, is each one's control — R-260's index fix lists
   them, so the row passes. ("unread" is the clean Pre-flight's.) */

const untagged = (n) => ({ id: `r260${String(n).padStart(20, '0')}`, slug: `office-hours-${n}`, title: `Office hours ${n}`, published_at: `2026-10-0${(n % 9) + 1}T09:00:00.000Z`, visibility: 'public', featured: false, feature_image: null, tags: [], authors: [], primary_tag: null, primary_author: null })
const tagged = { ...untagged(0), id: 'r260tagged00000000000000', slug: 'harbour-notes', title: 'Harbour notes', tags: [{ slug: 'news', name: 'News', visibility: 'public' }], primary_tag: { slug: 'news', name: 'News', visibility: 'public' } }

async function siteWithPosts(page, posts) {
  const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }
  await page.route('**/ghost/api/content/**', (route) => {
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors })
    const resource = new URL(route.request().url()).pathname.split('/').filter(Boolean).at(-1)
    if (resource === 'settings') return route.fulfill({ json: { settings: SAMPLE.site }, headers: cors })
    const rows = resource === 'posts' ? posts : []
    return route.fulfill({ json: { [resource]: rows, meta: { pagination: { page: 1, limit: 100, pages: 1, total: rows.length } } }, headers: cors })
  })
}

/** Pre-flight on the given routing, with the site answering these posts: R-260's row once it lands */
async function r260Row(page, routes, posts) {
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-ship': 'full', 'x-inflozo-harness-site': 'members-off', 'x-inflozo-harness-routes': routes })
  await siteWithPosts(page, posts)
  await plantDeploy(page, { preflight: PREFLIGHT })
  await open(page)
  await openWizard(page)
  await runChecks(page)
  await expect(page.locator('#deploy-ship')).not.toHaveAttribute('aria-disabled', 'true', { timeout: 15_000 })
}

test('7.18a · R-260: one post its collection owns and does not list is named (unlistedOne); the same posts under R-260\'s index pass — the control', async ({ page }) => {
  const posts = [untagged(1), tagged]
  await r260Row(page, 'negated', posts)
  await expect(wizard(page).locator('[data-unlisted]')).toHaveText(DW.unlistedOne('Office hours 1'))
  await expect(page.locator('#deploy-ship'), 'a warning never blocks').not.toHaveAttribute('aria-disabled', 'true')
  await page.keyboard.press('Escape')
  await page.unrouteAll()
  await r260Row(page, 'on', posts)
  await expect(wizard(page)).toContainText(DW.everyPostListed)
  await expect(wizard(page).locator('[data-unlisted]')).toHaveCount(0)
})

test('7.18a · R-260: several unlisted posts are named — five, and how many more (unlistedMany); the same posts under R-260\'s index pass — the control', async ({ page }) => {
  const posts = [1, 2, 3, 4, 5, 6, 7].map(untagged)
  await r260Row(page, 'negated', posts)
  await expect(wizard(page).locator('[data-unlisted]')).toHaveText(DW.unlistedMany(posts.map((p) => p.title)))
  await expect(wizard(page).locator('[data-unlisted]')).toContainText(', and 2 more')
  await page.keyboard.press('Escape')
  await page.unrouteAll()
  await r260Row(page, 'on', posts)
  await expect(wizard(page)).toContainText(DW.everyPostListed)
})

test('7.18a · R-264 (a): a wizard asked to open on Deploy only while it is greyed (D8g\'s kept ask) opens on Deploy & activate; where Deploy only is free it opens on it — the control', async ({ page }) => {
  const ask = (mode) => page.addInitScript(([project, m]) => sessionStorage.setItem('inflozo:ship-after-takeover', JSON.stringify({ project, mode: m })), [HARNESS_PROJECT_ID, mode])
  await ask('upload')
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-ship': 'shipped' })
  await page.goto(HARNESS)
  await expect(wizard(page).locator('input[value="upload"]'), 'the control: free, so the ask is kept').toBeChecked({ timeout: 15_000 })
  await page.keyboard.press('Escape')
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-ship': 'live' })
  await page.goto(HARNESS)
  await expect(wizard(page).locator('input[value="activate"]')).toBeChecked({ timeout: 15_000 })
  await expect(wizard(page).locator('input[value="upload"]')).toHaveAttribute('aria-disabled', 'true')
})

/* ── Story 7.18a's review (2026-10-19): an ending and a Pre-flight the journeys above never drew ─────────────────────────── */

const VERDICT = await import(new URL('../../packages/theme-compiler/gate/verdict.ts', import.meta.url).href)

test('7.18a (review) · a routing upload that failed says Ghost\'s reason at the ending — never "something went wrong on our side" for a site that was busy', async ({ page }) => {
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-ship': 'full' })
  const reason = DEPLOY.ROUTES_REASONS.ghost_unavailable
  const ended = viewOf('done', { ...CHECKED, uploading: TIMED.uploading, activating: TIMED.activating, routes: { kind: 'failed', reason } }, { deploy: deployOf({ status: 'live', activated: true }) })
  await plantDeploy(page, { preflight: PREFLIGHT, ship: [UPLOADING, ACTIVATING, ended] })
  await open(page)
  await openWizard(page)
  await runChecks(page)
  const ship = page.locator('#deploy-ship')
  await expect(ship).not.toHaveAttribute('aria-disabled', 'true', { timeout: 15_000 })
  await ship.focus()
  await page.keyboard.press('Enter')
  await expect(wizard(page)).toHaveAttribute('data-deploy-wizard', 'live', { timeout: 15_000 })
  await expect(wizard(page).locator('[data-routes-ending="failed"]')).toHaveText(DW.routesFailed(reason))
  // the control: the sentence the stored reason was once looked up into
  await expect(wizard(page)).not.toContainText(DEPLOY.ROUTES_REASONS.thrown)
})

test('7.18a (review) · a checker that could not run checked nothing: its own row and "try again" under Ship it — no pass line, never "fix the error above"', async ({ page }) => {
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-ship': 'full' })
  const couldNot = VERDICT.failed(6, '6.4.2')
  const blocked = viewOf('failed', CHECKED, { error: couldNot.errors[0], deploy: deployOf({ status: 'failed', gscan: couldNot }) })
  await plantDeploy(page, { preflight: [...PREFLIGHT.slice(0, 3), blocked] })
  await open(page)
  await openWizard(page)
  await runChecks(page)
  await expect(page.locator('#deploy-ship-reason')).toHaveText(couldNot.errors[0].action, { timeout: 15_000 })
  await expect(wizard(page).locator('[data-finding="error"]')).toContainText(couldNot.errors[0].message)
  await expect(wizard(page).locator('[data-check-rows]')).not.toContainText(DW.pass)
  await expect(wizard(page)).not.toContainText(DW.fixErrors(1))
})

/* ── Story 7.18b — choosing the site, and Pre-flight's warnings (FR-B5, FR-D16, FR-H2, FR-H6, FR-Q6; R-267–R-271) ─────────────
   The harness has no database, so the switch is `harnessSwitch` (the editor's `switchTo` seam): it answers linked, or what its
   header asks. Each server action is SEEN here by its `next-action` header — counted, and held where a busy label must be read.
   Pre-flight's rows come from a canned job that carries the compile's facts (`deploy.preflight`, `previousCustom`) and from the
   editor's own state the harness opened with. Each journey carries its control. The editor following the NEW site after a real
   switch is a remount the deployed walk's step 114 sees (the harness's fixture never changes). */

const SWITCH = await import(new URL('../../apps/web/lib/site-switch.ts', import.meta.url).href)
const SWW = SWITCH.SWITCH_WORDS
const PREFLIGHT_LIB = await import(new URL('../../apps/web/lib/preflight.ts', import.meta.url).href)
const PW = PREFLIGHT_LIB.PREFLIGHT_WORDS
const TRANSLATIONS = await import(new URL('../../apps/web/lib/translations.ts', import.meta.url).href)
const TW = TRANSLATIONS.TRANSLATION_WORDS
const HARNESS_SITE_IDS = { linked: '00000000-0000-4000-8000-000000000718', held: '00000000-0000-4000-8000-000000000719', german: '00000000-0000-4000-8000-000000000720' }
const sitePicker = (page) => wizard(page).locator('[data-site-picker]')
const switchConfirm = (page) => page.locator('dialog[data-switch-confirm]')

/** every server action the page sends that names a harness site — the switch's — kept, each answered after `hold` resolves */
async function seeSwitches(page, hold = async () => {}) {
  const calls = []
  await page.route((url) => url.pathname.startsWith(HARNESS), async (route) => {
    const req = route.request()
    const body = req.method() === 'POST' && req.headers()['next-action'] ? (req.postData() ?? '') : ''
    if (!Object.values(HARNESS_SITE_IDS).some((id) => body.includes(id))) return route.fallback()
    calls.push(body)
    await hold()
    return route.fallback()
  })
  return calls
}

test('7.18b · Switch sits after S8a\'s Connected chip; it opens the picker on the linked site (S8a\'s card per row, D4d\'s radio, S11\'s chips); a held site asks first in S8e\'s dialog on Cancel, naming the project, and Cancel writes nothing; the same site writes nothing; Esc and Back go back to Destination', async ({ page }) => {
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-ship': 'full' })
  const calls = await seeSwitches(page)
  await open(page)
  await openWizard(page)
  const sw = wizard(page).locator('#deploy-switch')
  await expect(sw).toHaveText(DW.switchSite)
  expect(await sw.evaluate((b) => !!(b.previousElementSibling?.textContent?.includes('Connected'))), 'after the Connected chip').toBe(true)
  await sw.focus()
  await page.keyboard.press('Enter')
  await expect(sitePicker(page)).toBeVisible()
  await expect(sitePicker(page)).toContainText(SWW.title)
  await expect(sitePicker(page)).toContainText(SWW.lead)
  // focus starts on the chosen row — the linked site
  await expect(sitePicker(page).locator(`input[value="${HARNESS_SITE_IDS.linked}"]`)).toBeFocused()
  await expect(sitePicker(page).locator(`input[value="${HARNESS_SITE_IDS.linked}"]`)).toBeChecked()
  await expect(sitePicker(page).locator(`[data-site-row="${HARNESS_SITE_IDS.held}"]`)).toContainText(SWW.linkedTo('Field Notes'))
  await expect(sitePicker(page).locator(`[data-site-row="${HARNESS_SITE_IDS.linked}"] [data-held]`), 'the control: an unheld site says nothing of it').toHaveCount(0)
  // the arrows move the choice (a native radio group): to the held site, then Use this site
  await page.keyboard.press('ArrowDown')
  await expect(sitePicker(page).locator(`input[value="${HARNESS_SITE_IDS.held}"]`)).toBeChecked()
  await page.locator('#deploy-pick-use').focus()
  await page.keyboard.press('Enter')
  await expect(switchConfirm(page)).toBeVisible()
  await expect(switchConfirm(page).locator('#deploy-switch-title')).toHaveText(SWW.confirmTitle('held.harness.example'))
  await expect(switchConfirm(page).locator('[data-owed="held"]')).toHaveText(SWW.held('held.harness.example', 'Field Notes'))
  await expect(switchConfirm(page).locator('[data-owed="language"]'), 'both on English: no language sentence').toHaveCount(0)
  await expect(switchConfirm(page).getByRole('button', { name: SWW.cancel })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(switchConfirm(page)).toBeHidden()
  await page.waitForTimeout(400)
  expect(calls, 'Cancel writes nothing').toEqual([])
  // FR-Q6: the German site's confirm names both languages, by Translations' own names
  await sitePicker(page).locator(`input[value="${HARNESS_SITE_IDS.held}"]`).focus()
  await page.keyboard.press('ArrowDown')
  await expect(sitePicker(page).locator(`input[value="${HARNESS_SITE_IDS.german}"]`)).toBeChecked()
  await page.locator('#deploy-pick-use').focus()
  await page.keyboard.press('Enter')
  await expect(switchConfirm(page).locator('[data-owed="language"]')).toHaveText(SWW.language('de.harness.example', TRANSLATIONS.ownName('de'), TRANSLATIONS.ownName('en')))
  await expect(switchConfirm(page).locator('[data-owed="held"]')).toHaveCount(0)
  await page.keyboard.press('Escape')
  await expect(switchConfirm(page)).toBeHidden()
  await expect(sitePicker(page), 'Esc closed the confirm alone').toBeVisible()
  // the linked site again: back to Destination, nothing written
  await sitePicker(page).locator(`input[value="${HARNESS_SITE_IDS.german}"]`).focus()
  await page.keyboard.press('ArrowUp')
  await page.keyboard.press('ArrowUp')
  await expect(sitePicker(page).locator(`input[value="${HARNESS_SITE_IDS.linked}"]`)).toBeChecked()
  await page.locator('#deploy-pick-use').focus()
  await page.keyboard.press('Enter')
  await expect(sitePicker(page)).toHaveCount(0)
  await expect(wizard(page)).toHaveAttribute('data-deploy-wizard', 'destination')
  await page.waitForTimeout(400)
  expect(calls, 'the same site writes nothing').toEqual([])
  // Esc and Back: Destination again, focus back on Switch — never past it
  await sw.focus()
  await page.keyboard.press('Enter')
  await expect(sitePicker(page)).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(sitePicker(page)).toHaveCount(0)
  await expect(wizard(page)).toBeVisible()
  await expect(sw).toBeFocused()
  await page.keyboard.press('Enter')
  await page.locator('#deploy-pick-back').focus()
  await page.keyboard.press('Enter')
  await expect(sitePicker(page)).toHaveCount(0)
  await expect(wizard(page)).toBeVisible()
})

test('7.18b · no site linked: Choose a site opens the same picker; a first link names the language the project will take; Use this site says "Switching…" while it lands, and a site gone meanwhile says so — with no site connected at all, only Go to Sites (the control)', async ({ page }) => {
  // the control first: no site to choose — Go to Sites alone
  await open(page)
  await openWizard(page)
  await expect(wizard(page)).toContainText(DW.noSite)
  await expect(wizard(page).locator('#deploy-choose')).toHaveCount(0)
  await expect(wizard(page).getByRole('link', { name: DW.goToSites })).toBeVisible()
  await page.keyboard.press('Escape')
  // three sites to choose from
  let release
  const held = new Promise((r) => (release = r))
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-ship': 'unlinked' })
  const calls = await seeSwitches(page, () => held)
  await open(page)
  await openWizard(page)
  const choose = wizard(page).locator('#deploy-choose')
  await expect(choose).toHaveText(DW.chooseSite)
  await choose.focus()
  await page.keyboard.press('Enter')
  await expect(sitePicker(page)).toBeVisible()
  await expect(sitePicker(page).locator('input[type="radio"]').first()).toBeFocused()
  // the first link to the German site takes its language, and the chosen row says so
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('ArrowDown')
  await expect(sitePicker(page).locator(`[data-site-row="${HARNESS_SITE_IDS.german}"] [data-first-link]`)).toHaveText(SWW.firstLink(TRANSLATIONS.ownName('de'), 'de.harness.example'))
  await expect(sitePicker(page).locator('[data-first-link]'), 'on the chosen row alone').toHaveCount(1)
  // …with no confirm owed: Use this site lands it — "Switching…" while the switch is in flight (R-98)
  await page.locator('#deploy-pick-use').focus()
  await page.keyboard.press('Enter')
  await expect.poll(() => calls.length).toBe(1)
  expect(calls[0]).toContain(HARNESS_SITE_IDS.german)
  await expect(switchConfirm(page)).toBeHidden()
  const use = page.locator('#deploy-pick-use')
  await expect(use).toHaveAttribute('aria-busy', 'true')
  await expect(use).toHaveAccessibleName(SWW.switching)
  release()
  await expect(sitePicker(page)).toHaveCount(0, { timeout: 15_000 })
  await expect(wizard(page)).toHaveAttribute('data-deploy-wizard', 'destination')
  // a site disconnected meanwhile: refused in its sentence, nothing linked
  await page.keyboard.press('Escape')
  await page.unrouteAll()
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-ship': 'unlinked', 'x-inflozo-harness-switch': 'gone' })
  await open(page)
  await openWizard(page)
  await wizard(page).locator('#deploy-choose').focus()
  await page.keyboard.press('Enter')
  await page.locator('#deploy-pick-use').focus()
  await page.keyboard.press('Enter')
  await expect(sitePicker(page).locator('#deploy-switch-refused')).toHaveText(SWW.gone, { timeout: 15_000 })
  await expect(sitePicker(page)).toBeVisible()
})

test('7.18b · a switch with an edit the flush could not send writes nothing, and the picker says why in Run checks\' sentence — the control, with the save let through, sends the switch', async ({ page }) => {
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-ship': 'unlinked' })
  const calls = await seeSwitches(page)
  // the save is refused, so the edit stays unsent; the control's save LANDS (the harness has no database, so the route answers it)
  let refuse = true
  let landed = 0
  await page.route('**/sync', (route) =>
    refuse ? route.fulfill({ status: 503, body: '' }) : route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ applied: true, revision: ++landed }) }))
  await open(page)
  const { page: own } = await rows(page)
  await select(page, own[0])
  await page.keyboard.press('ControlOrMeta+d')
  await expect.poll(async () => (await rows(page)).page.length).toBe(own.length + 1)
  await openWizard(page)
  await wizard(page).locator('#deploy-choose').focus()
  await page.keyboard.press('Enter')
  await expect(sitePicker(page)).toBeVisible()
  // the German site: a first link, so no confirm stands between Use this site and the flush
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('ArrowDown')
  await expect(sitePicker(page).locator(`input[value="${HARNESS_SITE_IDS.german}"]`)).toBeChecked()
  await page.locator('#deploy-pick-use').focus()
  await page.keyboard.press('Enter')
  await expect(sitePicker(page).locator('#deploy-switch-refused')).toHaveText(DW.editsUnsent, { timeout: 20_000 })
  expect(calls, 'nothing was sent to switchSite').toEqual([])
  await expect(sitePicker(page), 'the picker stays, its choice kept').toBeVisible()
  // the control: the save goes through, and the same press now reaches the switch
  refuse = false
  await page.locator('#deploy-pick-use').focus()
  await page.keyboard.press('Enter')
  await expect.poll(() => calls.length, { timeout: 20_000 }).toBe(1)
  expect(calls[0]).toContain(HARNESS_SITE_IDS.german)
  expect(landed, 'the flush landed before the switch was sent (the Review)').toBeGreaterThan(0)
})

test('7.18c · R-275: after a save refused for good (a 422), Run checks and a switch say Can\'t sync\'s change sentence word for word and start nothing — an aborted save says R-274\'s (the control)', async ({ page }) => {
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-ship': 'full' })
  const jobs = await plantDeploy(page, { preflight: PREFLIGHT })
  // the save: refused for good (a 422), or the connection dropped (the control)
  let answer = 422
  await page.route('**/sync', (route) => (answer === 'abort' ? route.abort() : route.fulfill({ status: answer, body: 'refused' })))
  await open(page)
  const { page: own } = await rows(page)
  await select(page, own[0])
  await page.keyboard.press('ControlOrMeta+d')
  await expect.poll(async () => (await rows(page)).page.length).toBe(own.length + 1)
  await openWizard(page)
  await runChecksRefused(page, JOURNAL.REFUSED_COPY.change)
  expect(jobs, 'no job was asked for over a refusal').toEqual([])
  await expect(saveState(page), 'the flush Run checks made was refused for good').toHaveText(JOURNAL.REFUSED_COPY.title)
  // the control: the same press after a DROPPED save says R-274's sentence — merely unsent, which will pass
  answer = 'abort'
  await runChecksRefused(page, DW.editsUnsent)
  expect(jobs).toEqual([])
  await page.keyboard.press('Escape')
  // a switch, from a project with no site (a first link: no confirm stands between Use this site and the flush)
  answer = 422
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-ship': 'unlinked' })
  const calls = await seeSwitches(page)
  await open(page)
  await select(page, (await rows(page)).page[0])
  await page.keyboard.press('ControlOrMeta+d')
  await openWizard(page)
  await wizard(page).locator('#deploy-choose').focus()
  await page.keyboard.press('Enter')
  await expect(sitePicker(page)).toBeVisible()
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('ArrowDown')
  await expect(sitePicker(page).locator(`input[value="${HARNESS_SITE_IDS.german}"]`)).toBeChecked()
  await page.locator('#deploy-pick-use').focus()
  await page.keyboard.press('Enter')
  await expect(sitePicker(page).locator('#deploy-switch-refused')).toHaveText(JOURNAL.REFUSED_COPY.change, { timeout: 20_000 })
  expect(calls, 'switchSite was never called').toEqual([])
})
/** Run checks pressed from Destination, and its refusal read: nothing started, the wizard still on Destination */
async function runChecksRefused(page, words) {
  await page.locator('#deploy-run').focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('#deploy-refused')).toHaveText(words, { timeout: 20_000 })
  await expect(wizard(page)).toHaveAttribute('data-deploy-wizard', 'destination')
}

test('7.18c · R-276 (DW-381): the sites read failed — the picker says so as its lead\'s next paragraph, in the polite region as it opens, with no row and no Use this site; Choose a site still opens it on a project with no site', async ({ page }) => {
  for (const shape of ['sites-failed', 'sites-failed-unlinked']) {
    await page.setExtraHTTPHeaders({ 'x-inflozo-harness-ship': shape })
    await open(page)
    await openWizard(page)
    const opener = wizard(page).locator(shape === 'sites-failed' ? '#deploy-switch' : '#deploy-choose')
    await expect(opener, `${shape}: the picker is reachable`).toBeVisible()
    const was = await deploySaid(page)
    await opener.focus()
    await page.keyboard.press('Enter')
    await expect(sitePicker(page)).toBeVisible()
    const unread = sitePicker(page).locator('[data-sites-unread]')
    await expect(unread, `${shape}: the ruled sentence`).toHaveText(SWW.unread)
    // set as the lead is: the lead's next paragraph, in its type
    expect(await unread.evaluate((p) => p.previousElementSibling?.textContent), 'right after the lead').toBe(SWW.lead)
    const look = (sel) => sitePicker(page).locator(sel).first().evaluate((p) => { const c = getComputedStyle(p); return [c.fontSize, c.lineHeight, c.color].join(' ') })
    expect(await look('[data-sites-unread]')).toBe(await look(`p:text-is("${SWW.lead}")`))
    await expect(sitePicker(page).locator('input[type="radio"]'), `${shape}: no empty list`).toHaveCount(0)
    await expect(page.locator('#deploy-pick-use'), `${shape}: no Use this site`).toHaveCount(0)
    await expect(sitePicker(page).getByRole('link', { name: SWW.goToSites })).toBeVisible()
    await expect.poll(async () => { const s = await deploySaid(page); return s !== was && s === SWW.unread }, { message: `${shape}: said politely on open` }).toBe(true)
    await page.keyboard.press('Escape')
    await page.keyboard.press('Escape')
  }
  // the control: a read that SUCCEEDED with no site — 7.18b's: no sentence, no Choose a site, Go to Sites alone
  await page.setExtraHTTPHeaders({})
  await open(page)
  await openWizard(page)
  await expect(wizard(page).locator('#deploy-choose')).toHaveCount(0)
  await expect(wizard(page).locator('[data-sites-unread]')).toHaveCount(0)
})

test('7.18b · R-270: a site a refused upload marked Preview-only shows S8a′\'s block (B15\'s panel until Story 7.26), the line and Run checks; a probe\'s Preview-only has neither (the control)', async ({ page }) => {
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-ship': 'refused' })
  await open(page)
  await openWizard(page)
  // RE-EXPECTED by Story 7.26: S8a′'s block stands over a refused upload's mark too, R-270's line and Run checks under it
  await expect(wizard(page).locator('[data-preview-only]')).toContainText(DW.previewOnly)
  await expect(wizard(page).locator('[data-plan-refused]')).toHaveText(DW.planRefused('harness.example'))
  await expect(page.locator('#deploy-run')).toBeVisible()
  await expect(wizard(page).locator('#deploy-switch'), 'Switch on the Preview-only card too (routine call 4)').toBeVisible()
  await page.keyboard.press('Escape')
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-ship': 'preview' })
  await open(page)
  await openWizard(page)
  await expect(wizard(page).locator('[data-preview-only]')).toContainText(DW.previewOnly)
  await expect(wizard(page).locator('[data-plan-refused]')).toHaveCount(0)
  await expect(page.locator('#deploy-run')).toHaveCount(0)
})

/** a canned job that carries the compile's facts — every row a server fact can raise — and "since your last deploy" */
const FACTS = {
  templates: ['author.hbs', 'default.hbs', 'home.hbs', 'index.hbs', 'post.hbs', 'tag.hbs'],
  custom: { color_scheme: { type: 'select', default: 'Auto' }, dark_accent_color: { type: 'color', default: '#ff5500' }, dark_logo: { type: 'image' } },
  noindex: ['tag'],
  freeAsks: ['home.hbs'],
}
const PREVIOUS_CUSTOM = { ...FACTS.custom, dark_accent_color: { type: 'color', default: '#112233' }, note: { type: 'text', default: 'Hi' } }
const withFacts = (views) => views.map((v) => (v.deploy === null ? v : { ...v, deploy: { ...v.deploy, preflight: FACTS }, previousCustom: PREVIOUS_CUSTOM }))

test('7.18b · a finished Pre-flight draws every warning row in Design Notes\' order, each S8b\'s collapsed row with "Fix in editor" where it names one canvas; opened, its body and list; Ship it stays pressable — and with no facts on the job, no row (the control)', async ({ page }) => {
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-ship': 'full', 'x-inflozo-harness-site': 'members-off', 'x-inflozo-harness-preflight': 'all', 'x-inflozo-harness-picks': '26' })
  await plantDeploy(page, { preflight: withFacts(PREFLIGHT) })
  await open(page)
  await openWizard(page)
  await runChecks(page)
  const ship = page.locator('#deploy-ship')
  await expect(ship).not.toHaveAttribute('aria-disabled', 'true', { timeout: 15_000 })
  const rows = wizard(page).locator('[data-preflight-rows] [data-warning]')
  const KINDS = ['rtl', 'mismatch', 'untouched', 'members', 'freeAsks', 'dropped', 'builtIn', 'feedless', 'picks', 'unviewed']
  await expect(rows).toHaveCount(KINDS.length)
  expect(await rows.evaluateAll((els) => els.map((e) => e.getAttribute('data-warning')))).toEqual(KINDS)
  const row = (kind) => wizard(page).locator(`[data-warning="${kind}"]`)
  await expect(row('rtl')).toContainText(TW.rtlTitle)
  await expect(row('mismatch')).toContainText(PW.mismatch('en', TRANSLATIONS.ownName('ar')))
  await expect(row('members')).toContainText(PW.members('harness.example'))
  await expect(row('freeAsks')).toContainText(PW.freeAsks('harness.example'))
  await expect(row('dropped')).toContainText(PW.dropped(1, 'harness.example'))
  await expect(row('builtIn')).toContainText(PW.builtIn('Dark accent color'))
  await expect(row('feedless')).toContainText(PW.feedless('Tag'))
  await expect(row('picks')).toContainText(PW.picks(1))
  await expect(row('unviewed')).toContainText(PW.unviewed)
  // collapsed: "Fix in editor" exactly where the row names one canvas
  for (const kind of ['freeAsks', 'feedless', 'picks']) await expect(row(kind).getByRole('link', { name: DW.fixInEditor }), kind).toHaveCount(1)
  for (const kind of ['rtl', 'mismatch', 'dropped', 'builtIn']) await expect(row(kind).getByRole('link', { name: DW.fixInEditor }), kind).toHaveCount(0)
  // opened from the keyboard: its body and its list, each item its own "Fix in editor"
  const toggle = row('unviewed').locator('button[aria-expanded]')
  await toggle.focus()
  await page.keyboard.press('Enter')
  await expect(toggle).toHaveAttribute('aria-expanded', 'true')
  await expect(row('unviewed')).toContainText(PW.unviewedBody)
  await expect(row('unviewed').locator('li').first()).toContainText('Home:')
  expect(await row('unviewed').getByRole('link', { name: DW.fixInEditor }).count()).toBeGreaterThan(1)
  const built = row('builtIn').locator('button[aria-expanded]')
  await built.focus()
  await page.keyboard.press('Enter')
  await expect(row('builtIn')).toContainText(PW.builtInBody('#ff5500', 'harness.example', '#112233'))
  await expect(row('builtIn').getByRole('link', { name: new RegExp(PW.designPanel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')) })).toHaveAttribute('href', 'https://127.0.0.1:9/ghost/#/settings/design/edit')
  // FR-H6's sentences are the Sites card's own, beside the asks the site stops
  const members = row('members').locator('button[aria-expanded]')
  await members.focus()
  await page.keyboard.press('Enter')
  await expect(row('members')).toContainText('Members are switched off')
  await expect(wizard(page)).toContainText(DW.warningsOnly)
  // the control: the same Pre-flight with no facts on the job raises none of the compile's rows, and none over shipped pages
  await page.keyboard.press('Escape')
  await page.unrouteAll()
  await plantDeploy(page, { preflight: PREFLIGHT })
  await open(page)
  await openWizard(page)
  await runChecks(page)
  await expect(page.locator('#deploy-ship')).not.toHaveAttribute('aria-disabled', 'true', { timeout: 15_000 })
  // the anchor first (the Review): the rows the editor's own state raises are drawn, so the absences below are read off a drawn list
  await expect(row('rtl')).toBeVisible()
  for (const kind of ['members', 'freeAsks', 'dropped', 'builtIn', 'feedless', 'picks', 'unviewed']) await expect(row(kind), kind).toHaveCount(0)
})

test('7.18b · an unacknowledged right-to-left language blocks before compiling: its row in B18\'s title, Ship it greyed with "Acknowledge it in Translations to ship." and Open Translations; a press sends nothing', async ({ page }) => {
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-ship': 'full' })
  const blocked = viewOf('failed', { compiling: { at: AT, ms: 40 } }, { deploy: null, error: DEPLOY.deployError('rtl_unacknowledged', { host: 'harness.example', projectId: HARNESS_PROJECT_ID }) })
  const sent = await plantDeploy(page, { preflight: [PREFLIGHT[0], blocked] })
  await open(page)
  await openWizard(page)
  await runChecks(page)
  await expect(wizard(page).locator('#deploy-rtl-block')).toContainText(TW.rtlTitle, { timeout: 15_000 })
  await expect(wizard(page)).not.toContainText(DW.stageFailed(DEPLOY.STAGE_NAMES.compiling))
  const ship = page.locator('#deploy-ship')
  await expect(ship).toHaveAttribute('aria-disabled', 'true')
  await expect(page.locator('#deploy-ship-reason')).toContainText(DW.rtlBlocked)
  const out = page.locator('#deploy-ship-reason a')
  await expect(out).toHaveText(DW.openTranslations)
  await expect(out).toHaveAttribute('href', `/app/projects/${HARNESS_PROJECT_ID}/settings/translations`)
  await ship.focus()
  await page.keyboard.press('Enter')
  await page.waitForTimeout(400)
  expect(sent.map((b) => b.intent), 'the greyed Ship it sends nothing').toEqual(['preflight'])
})

test('7.18b · DW-374 (R-269): Ship it after the project\'s site changed says so, naming both sites, and nothing ships; Back re-reads the page (the link changed)', async ({ page }) => {
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-ship': 'full' })
  const changed = DEPLOY.deployError('site_changed', { host: 'harness.example', to: 'blog.example.com' })
  await plantDeploy(page, { preflight: PREFLIGHT, ship: [viewOf('failed', CHECKED, { error: changed })] })
  await open(page)
  await openWizard(page)
  await runChecks(page)
  const ship = page.locator('#deploy-ship')
  await expect(ship).not.toHaveAttribute('aria-disabled', 'true', { timeout: 15_000 })
  await ship.focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('#deploy-ship-reason')).toHaveText(DW.siteChanged('blog.example.com', 'harness.example'), { timeout: 15_000 })
  await expect(wizard(page)).toHaveAttribute('data-deploy-wizard', 'check')
  await expect(ship).toHaveAttribute('aria-disabled', 'true')
  // the refusal is SAID in its own words, never the checks' outcome again (the Review, 2026-10-19)
  await expect.poll(() => deploySaid(page)).toBe(DW.siteChanged('blog.example.com', 'harness.example'))
  // Back: Destination, and the page re-read with this tab's ask kept — the editor that mounts on the new link opens the wizard
  // again (`SHIP_AFTER`; the harness's fixture never changes its link, so here the wizard simply stays)
  const kept = () => page.evaluate(() => sessionStorage.getItem('inflozo:ship-after-takeover'))
  expect(await kept(), 'the control: nothing kept before Back').toBeNull()
  await page.locator('#deploy-back').focus()
  await page.keyboard.press('Enter')
  await expect(wizard(page)).toHaveAttribute('data-deploy-wizard', 'destination')
  expect(JSON.parse((await kept()) ?? 'null')).toEqual({ project: HARNESS_PROJECT_ID, mode: 'activate' })
  // closing spends it, so a later reload asks nothing
  await page.keyboard.press('Escape')
  await expect(wizard(page)).toHaveCount(0)
  expect(await kept()).toBeNull()
})

/** the site's posts, `count` in all, served page by page as Ghost serves them (100 a page); R-260's own reads — limit 100,
 *  newest first, no filter — are counted, and the page given in `hold` waits for its release */
async function siteWithPages(page, count, { total = count, hold = 0 } = {}) {
  const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }
  const reads = []
  let release
  const held = new Promise((r) => (release = r))
  await page.route('**/ghost/api/content/**', async (route) => {
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors })
    const url = new URL(route.request().url())
    const resource = url.pathname.split('/').filter(Boolean).at(-1)
    if (resource === 'settings') return route.fulfill({ json: { settings: SAMPLE.site }, headers: cors })
    const p = url.searchParams
    // R-260's own read is a LIST PAGE (`feedRead`: a page number, the visitor's three includes), newest first, unfiltered —
    // never a section's `{{#get}}` the canvas reads at the same size
    const own = resource === 'posts' && p.get('limit') === '100' && p.get('order') === 'published_at desc' && !p.has('filter') && p.has('page')
    if (!own) return route.fulfill({ json: { [resource]: [], meta: { pagination: { page: 1, limit: 100, pages: 1, total: 0 } } }, headers: cors })
    const n = Number(p.get('page') ?? '1')
    reads.push(n)
    if (n === hold) await held
    const start = (n - 1) * 100
    const rows = Array.from({ length: Math.max(0, Math.min(100, count - start)) }, (_, i) => ({ ...tagged, id: `r271${String(start + i).padStart(20, '0')}`, slug: `post-${start + i}`, title: `Post ${start + i}` }))
    return route.fulfill({ json: { posts: rows, meta: { pagination: { page: n, limit: 100, pages: Math.ceil(total / 100), total } } }, headers: cors })
  })
  return { reads, release: () => release() }
}

test('7.18b · R-271: while R-260\'s read is in flight its row says so, over two pages, and Ship it never waits; a site past 2,000 posts is read to its newest 2,000 alone, and says so', async ({ page }) => {
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-ship': 'full', 'x-inflozo-harness-site': 'members-off', 'x-inflozo-harness-routes': 'on' })
  const site = await siteWithPages(page, 150, { hold: 2 })
  await plantDeploy(page, { preflight: PREFLIGHT })
  await open(page)
  await openWizard(page)
  await runChecks(page)
  await expect(page.locator('#deploy-ship')).not.toHaveAttribute('aria-disabled', 'true', { timeout: 15_000 })
  await expect(wizard(page).locator('#deploy-posts-reading')).toContainText(DW.postsReading)
  await expect.poll(() => site.reads).toEqual([1, 2])
  site.release()
  await expect(wizard(page)).toContainText(DW.everyPostListed, { timeout: 15_000 })
  await expect(wizard(page).locator('#deploy-posts-reading')).toHaveCount(0)
  await expect(wizard(page).locator('[data-posts-capped]'), 'the control: 150 posts were all read').toHaveCount(0)
  // past the cap: the newest 2,000, never a read more
  await page.keyboard.press('Escape')
  await page.unrouteAll()
  const big = await siteWithPages(page, 2500)
  await plantDeploy(page, { preflight: PREFLIGHT })
  await open(page)
  await openWizard(page)
  await runChecks(page)
  await expect(wizard(page).locator('[data-posts-capped]')).toContainText(DW.postsCapped, { timeout: 30_000 })
  expect(big.reads.length, 'POSTS_CHECKED / 100 reads, no more').toBe(DEPLOY.POSTS_CHECKED / 100)
})

test('7.18b · DW-378: a stage shorter than the wizard\'s read is said all the same — Checking, begun and ended between two reads, before the checks\' outcome', async ({ page }) => {
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-ship': 'full' })
  const quick = viewOf('awaiting_ship', { compiling: TIMED.compiling, checking: { at: '2026-10-18T10:00:01.400Z', ms: 300 } })
  await plantDeploy(page, { preflight: [PREFLIGHT[0], PREFLIGHT[1], quick] })
  await open(page)
  await openWizard(page)
  await runChecks(page)
  await expect.poll(() => deploySaid(page), { timeout: 15_000 }).toBe(`${DW.sayChecking} ${DW.sayChecked(0, 1)}`)
})

test('7.18b · the Review: a confirm the SERVER asks for — another tab handed the held site to a third project meanwhile — names that project in S8e\'s dialog and says so; its Switch then lands, "Switching…" until the page has re-read (R-98)', async ({ page }) => {
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-ship': 'full', 'x-inflozo-harness-switch': 'confirm-held' })
  let release
  const held = new Promise((r) => (release = r))
  let holding = false
  const calls = await seeSwitches(page, () => (holding ? held : undefined))
  await open(page)
  await openWizard(page)
  await wizard(page).locator('#deploy-switch').focus()
  await page.keyboard.press('Enter')
  await expect(sitePicker(page)).toBeVisible()
  await page.keyboard.press('ArrowDown')
  await expect(sitePicker(page).locator(`input[value="${HARNESS_SITE_IDS.held}"]`)).toBeChecked()
  await page.locator('#deploy-pick-use').focus()
  await page.keyboard.press('Enter')
  // the page's own plan: Field Notes holds it
  await expect(switchConfirm(page).locator('[data-owed="held"]')).toHaveText(SWW.held('held.harness.example', 'Field Notes'))
  const go = switchConfirm(page).locator('#deploy-switch-confirm')
  await go.focus()
  await page.keyboard.press('Enter')
  await expect.poll(() => calls.length).toBe(1)
  expect(calls[0], 'the press names the project the confirm named').toContain('00000000-0000-4000-8000-000000000721')
  // the server's answer: another project holds it now — the open confirm says so, and so does the region
  await expect(switchConfirm(page).locator('[data-owed="held"]')).toHaveText(SWW.held('held.harness.example', 'Another project'), { timeout: 15_000 })
  await expect.poll(() => deploySaid(page)).toBe(SWW.held('held.harness.example', 'Another project'))
  await expect(switchConfirm(page)).toBeVisible()
  await expect(go).not.toHaveAttribute('aria-busy', 'true')
  // the confirm that named it lands — busy while it is in flight
  holding = true
  await go.focus()
  await page.keyboard.press('Enter')
  await expect.poll(() => calls.length).toBe(2)
  expect(calls[1]).toContain('00000000-0000-4000-8000-000000000722')
  await expect(go).toHaveAttribute('aria-busy', 'true')
  await expect(go).toHaveAccessibleName(SWW.switching)
  release()
  await expect(switchConfirm(page)).toBeHidden({ timeout: 15_000 })
  await expect(sitePicker(page)).toHaveCount(0)
  await expect(wizard(page)).toHaveAttribute('data-deploy-wizard', 'destination')
})

test('7.18b · the Review (DW-378): a Re-activate that ends where it began — D2e again — is said again; a Re-activate DW-374 refuses says so under "Activating failed", nothing sent', async ({ page }) => {
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-ship': 'shipped' })
  const LATER = '2026-10-18T10:05:00.000Z'
  const uploaded = { deploy: deployOf({ version: '3.0.0', status: 'uploaded' }), previous: 2 }
  const d2e = viewOf('done', { ...CHECKED, uploading: TIMED.uploading, activating: TIMED.activating }, uploaded)
  const activatingAgain = viewOf('activating', { ...CHECKED, uploading: TIMED.uploading, activating: { at: LATER } }, uploaded)
  const d2eAgain = viewOf('done', { ...CHECKED, uploading: TIMED.uploading, activating: { at: LATER, ms: 900 } }, uploaded)
  await plantDeploy(page, { preflight: PREFLIGHT, ship: [UPLOADING, d2e], activate: [d2e, activatingAgain, d2eAgain] })
  await open(page)
  await openWizard(page)
  await runChecks(page)
  const ship = page.locator('#deploy-ship')
  await expect(ship).not.toHaveAttribute('aria-disabled', 'true', { timeout: 15_000 })
  await ship.focus()
  await page.keyboard.press('Enter')
  await expect(wizard(page).locator('#deploy-title')).toHaveText(DW.notLiveTitle, { timeout: 15_000 })
  await expect.poll(() => deploySaid(page)).toBe(`${DW.sayActivating(3)} ${DW.notLiveTitle}`)
  await page.locator('#deploy-reactivate').focus()
  await page.keyboard.press('Enter')
  await expect.poll(() => deploySaid(page), { timeout: 15_000 }).toBe(DW.sayActivating(3))
  // …and the same ending, once more — a region that said each ending once per job would stop at "Activating v3."
  await expect.poll(() => deploySaid(page), { timeout: 15_000 }).toBe(DW.notLiveTitle)
  // DW-374 at Re-activate: the project's site changed while this rested on D2f — refused, the theme still uploaded
  await page.keyboard.press('Escape')
  await page.unrouteAll()
  const unlinked = DEPLOY.deployError('site_unlinked', { host: 'harness.example' })
  const d2f = viewOf('done', { ...CHECKED, uploading: TIMED.uploading }, uploaded)
  await plantDeploy(page, { preflight: PREFLIGHT, ship: [UPLOADING, d2f], activate: [d2f, viewOf('failed', { ...CHECKED, uploading: TIMED.uploading }, { ...uploaded, error: unlinked })] })
  await open(page)
  await openWizard(page)
  await runChecks(page)
  await expect(ship).not.toHaveAttribute('aria-disabled', 'true', { timeout: 15_000 })
  await ship.focus()
  await page.keyboard.press('Enter')
  await expect(wizard(page).locator('#deploy-title')).toHaveText(DW.uploadOnlyTitle, { timeout: 15_000 })
  await page.locator('#deploy-reactivate').focus()
  await page.keyboard.press('Enter')
  await expect(wizard(page).locator('#deploy-title')).toHaveText(DW.stageFailed(DEPLOY.STAGE_NAMES.activating), { timeout: 15_000 })
  await expect(wizard(page)).toContainText(DW.siteUnlinked('harness.example'))
})

/* ── Story 7.19 — the first deploy's Safety net (FR-C1, D1a's Next, D1b, D1c; R-278–R-280, R-98) ─────────────────────────────
   `x-inflozo-harness-ship: first` is `full` as a FIRST deploy to the site with no token and no recorded decline, so the wizard
   offers the Safety net; `full` is not a first deploy, and is every journey's control. Add token runs the REAL check
   (`addStaffToken`) over the harness's Ghost, whose answer is `x-inflozo-harness-token` (`harnessAddToken`); Not now is
   `harnessDecline`. The real Ghost and the real column are the deployed walk's step 116 and §88's. */

const CONNECT = await import(new URL('../../apps/web/lib/connect-rule.ts', import.meta.url).href)
const SN = DEPLOY.SAFETY_WORDS
const FIRST = { 'x-inflozo-harness-ship': 'first' }
/** a well-formed token (`id:hex`), so only the harness's Ghost decides */
const TOKEN = `6512a1b2c3d4e5f60718293a:${'ab'.repeat(32)}`
const railOf = (steps) => steps.map((s, i) => new RegExp(`^${i + 1}\\s*${s.label}$`))
/** the decline's action on the wire: its body is the project and the site D1b named — the editor's re-read sends the project
 *  alone, and Add token the token too (Story 7.19's review: counted by its own shape, never by the press's timing) */
const isDecline = (req) => {
  if (req.method() !== 'POST' || !req.headers()['next-action']) return false
  try {
    const args = JSON.parse(req.postData() ?? '')
    return Array.isArray(args) && args.length === 2 && args[0] === HARNESS_PROJECT_ID
  } catch {
    return false
  }
}
/** Destination → Next → D1b, from the keyboard, its token box focused */
async function toOffer(page) {
  const next = page.locator('#deploy-next')
  await next.focus()
  await page.keyboard.press('Enter')
  await expect(wizard(page)).toHaveAttribute('data-deploy-wizard', 'safety')
  await expect(page.locator('#deploy-token')).toBeFocused()
}

test('7.19 · (a) a first deploy: Destination says Next and the rail reads Destination · Safety net · Check · Ship · Live; Next opens D1b on the token box, with no ✕; Esc closes; reopened, Back is Destination on Next — the control, `full`, says Run checks with four', async ({ page }) => {
  // the control first: not a first deploy — Run checks, four steps, no Next
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-ship': 'full' })
  await open(page)
  await openWizard(page)
  await expect(page.locator('#deploy-run')).toBeVisible()
  await expect(page.locator('#deploy-next')).toHaveCount(0)
  await expect(wizard(page).locator('ol li')).toHaveText(railOf(DEPLOY.stepsFor({ safety: false, backup: false })))
  await page.keyboard.press('Escape')
  await expect(wizard(page)).toHaveCount(0)

  await page.setExtraHTTPHeaders(FIRST)
  await open(page)
  await openWizard(page)
  await expect(page.locator('#deploy-next')).toHaveAccessibleName(DW.next)
  await expect(page.locator('#deploy-run')).toHaveCount(0)
  expect(DEPLOY.stepsFor({ safety: true, backup: false }).map((s) => s.label)).toEqual(['Destination', 'Safety net', 'Check', 'Ship', 'Live'])
  await expect(wizard(page).locator('ol li')).toHaveText(railOf(DEPLOY.stepsFor({ safety: true, backup: false })))
  await toOffer(page)
  await expect(wizard(page).locator('#deploy-title')).toHaveText(SN.title)
  await expect.poll(() => deploySaid(page), { message: 'D1b\'s heading said politely, focus being on the box' }).toBe(SN.title)
  await expect(wizard(page).locator('[data-safety-full]')).toHaveText(CONNECT.KEYS.staff.full)
  await expect(wizard(page).locator('ol li[aria-current="step"]')).toHaveText(/^2\s*Safety net$/)
  await expect(wizard(page).locator('ol li').first(), 'Destination ticked, its number gone').toHaveText(/^Destination$/)
  await expect(wizard(page).locator('img')).toHaveAttribute('alt', SN.alt)
  await expect(wizard(page)).toContainText(SN.note('harness.example'))
  await expect(wizard(page).getByRole('button', { name: DW.close }), 'no ✕ on D1b, as on S8b').toHaveCount(0)
  await page.keyboard.press('Escape')
  await expect(wizard(page)).toHaveCount(0)
  await expect(shipIt(page)).toBeFocused()
  // reopened: nothing was answered, so it is offered again; Back is Destination, on Next
  await openWizard(page)
  await toOffer(page)
  await page.locator('#deploy-safety-back').focus()
  await page.keyboard.press('Enter')
  await expect(wizard(page)).toHaveAttribute('data-deploy-wizard', 'destination')
  await expect(page.locator('#deploy-next')).toBeFocused()
})

test('7.19 · (b) Not now opens D1c on Continue — the three losses, once — and records the decline at once; Continue starts the checks with Safety net ticked at 2; a reopen in the same page says Run checks with four steps', async ({ page }) => {
  await page.setExtraHTTPHeaders(FIRST)
  const sent = await plantDeploy(page, { preflight: PREFLIGHT })
  let declines = 0
  await page.route((url) => url.pathname.startsWith(HARNESS), (route) => {
    if (isDecline(route.request())) declines++
    return route.fallback()
  })
  await open(page)
  await openWizard(page)
  await toOffer(page)
  const before = declines
  await page.locator('#deploy-not-now').focus()
  await page.keyboard.press('Enter')
  await expect(wizard(page).locator('#deploy-title')).toHaveText(SN.declinedTitle)
  await expect(page.locator('#deploy-continue')).toBeFocused()
  await expect.poll(() => deploySaid(page)).toBe(SN.declinedTitle)
  await expect(wizard(page).locator('[data-safety-lost] li')).toHaveText(SN.lost)
  await expect(wizard(page)).toContainText(`${SN.footBefore}${SN.footKeys}${SN.footAfter}`)
  await expect.poll(() => declines - before, { message: 'Not now records the decline without waiting for Continue' }).toBe(1)
  expect(sent, 'nothing started yet').toEqual([])
  await page.keyboard.press('Enter')
  await expect(wizard(page)).toHaveAttribute('data-deploy-wizard', 'check')
  expect(sent.map((b) => b.intent)).toEqual(['preflight'])
  // Safety net ticked at 2 (its number gone), Check current at 3
  await expect(wizard(page).locator('ol li').nth(1)).toHaveText(/^Safety net$/)
  await expect(wizard(page).locator('ol li[aria-current="step"]')).toHaveText(/^3\s*Check$/)
  await expect(page.locator('#deploy-ship')).not.toHaveAttribute('aria-disabled', 'true', { timeout: 15_000 })
  await page.keyboard.press('Escape')
  await expect(wizard(page)).toHaveCount(0)
  // the same page: the editor holds the answer — Run checks, four steps
  await openWizard(page)
  await expect(page.locator('#deploy-run')).toBeVisible()
  await expect(page.locator('#deploy-next')).toHaveCount(0)
  await expect(wizard(page).locator('ol li')).toHaveText(railOf(DEPLOY.stepsFor({ safety: false, backup: false })))
})

test('7.19 · (b2) Not now whose record does not land: D1c still shows on Continue, and Continue still starts the checks — the deploy never waits on the safety net', async ({ page }) => {
  await page.setExtraHTTPHeaders({ ...FIRST, 'x-inflozo-harness-decline': 'fail' })
  const sent = await plantDeploy(page, { preflight: PREFLIGHT })
  // the decline HELD on the wire until the checks have started (Story 7.19's review): a wizard that awaited it would never
  // reach D1c, let alone the checks, while it is held — the answer it then gets is the write that did not land
  let held = 0
  let release
  const hold = new Promise((r) => { release = r })
  await page.route((url) => url.pathname.startsWith(HARNESS), async (route) => {
    if (isDecline(route.request())) {
      held++
      await hold
    }
    return route.fallback()
  })
  await open(page)
  await openWizard(page)
  await toOffer(page)
  await page.locator('#deploy-not-now').focus()
  await page.keyboard.press('Enter')
  await expect(wizard(page).locator('#deploy-title')).toHaveText(SN.declinedTitle)
  await expect(page.locator('#deploy-continue')).toBeFocused()
  await expect.poll(() => held, { message: 'the decline was sent, and is held' }).toBe(1)
  await page.keyboard.press('Enter')
  await expect(wizard(page)).toHaveAttribute('data-deploy-wizard', 'check')
  expect(sent.map((b) => b.intent)).toEqual(['preflight'])
  release()
})

test('7.19 · (c) Add token: an Editor\'s, an unknown and an integration\'s each say their ruled sentence under the box, with no step change; an Administrator\'s says "Adding…", then the checks start', async ({ page }) => {
  await page.setExtraHTTPHeaders(FIRST)
  const sent = await plantDeploy(page, { preflight: PREFLIGHT })
  // the Add token action, held on the wire while `hold` is set, so its busy label is really on screen to be read
  let hold = null
  await page.route((url) => url.pathname.startsWith(HARNESS), async (route) => {
    const req = route.request()
    if (req.method() === 'POST' && req.headers()['next-action'] && (req.postData() ?? '').includes(TOKEN) && hold) await hold
    return route.fallback()
  })
  await open(page)
  await openWizard(page)
  await toOffer(page)
  await page.keyboard.insertText(TOKEN)
  // a credential is never spell-checked (Chrome's enhanced check sends what is typed away) — the Kit's mono field's rule
  await expect(page.locator('#deploy-token')).toHaveAttribute('spellcheck', 'false')
  const error = page.locator('#deploy-token-error')
  await expect(error, 'the control: no sentence before a press').toHaveCount(0)
  for (const [answer, words] of [
    ['role', CONNECT.connectMessage('token_role', 'Editor')],
    ['unknown', CONNECT.connectMessage('token_unknown')],
    ['integration', CONNECT.connectMessage('token_integration')],
  ]) {
    await page.setExtraHTTPHeaders({ ...FIRST, 'x-inflozo-harness-token': answer })
    await page.locator('#deploy-add-token').focus()
    await page.keyboard.press('Enter')
    await expect(error, answer).toHaveText(words)
    await expect(error).toHaveAttribute('role', 'alert')
    await expect(wizard(page), `${answer}: no step change`).toHaveAttribute('data-deploy-wizard', 'safety')
    await expect(wizard(page).locator('#deploy-title')).toHaveText(SN.title)
  }
  expect(sent, 'no refused token starts the checks').toEqual([])
  // an Administrator's token: "Adding…" while Ghost is asked, then the checks
  await page.setExtraHTTPHeaders({ ...FIRST, 'x-inflozo-harness-token': 'ok' })
  let release
  hold = new Promise((r) => { release = r })
  const add = page.locator('#deploy-add-token')
  await add.focus()
  await page.keyboard.press('Enter')
  await expect(add).toHaveAccessibleName(SN.adding)
  await expect(add).toHaveAttribute('aria-busy', 'true')
  await expect(add).toHaveAttribute('aria-disabled', 'true')
  hold = null
  release()
  await expect(wizard(page)).toHaveAttribute('data-deploy-wizard', 'check', { timeout: 15_000 })
  expect(sent.map((b) => b.intent)).toEqual(['preflight'])
  await expect(wizard(page).locator('ol li').nth(1)).toHaveText(/^Safety net$/)
  expect(page.url(), 'the token never reaches the address').not.toContain(TOKEN.split(':')[1])
})

test('7.19 · (d) Manage keys: a refused token says the same ruled sentence under the token box; a role outside Ghost\'s six names none; an Admin key\'s refusal stays under its own box (the control)', async ({ page }) => {
  const staff = page.locator('#keys-staff-error')
  for (const [query, words] of [
    ['keys=token_role&role=Editor', CONNECT.connectMessage('token_role', 'Editor')],
    ['keys=token_role&role=%3Cscript%3E', "The safety net needs an Administrator's or the Owner's token."],
    ['keys=token_unknown', CONNECT.connectMessage('token_unknown')],
    ['keys=token_integration', CONNECT.connectMessage('token_integration')],
  ]) {
    await page.goto(`/app/harness/keys?${query}`)
    await expect(staff, query).toHaveText(words)
  }
  // the same sentence the Safety net says (one table, R-170)
  expect(CONNECT.tokenRefusal({ code: 'token_role', role: 'Editor' }, 'h')).toBe(CONNECT.connectMessage('token_role', 'Editor'))
  await page.goto('/app/harness/keys?keys=ghost_unknown_key')
  await expect(staff).toHaveCount(0)
  await expect(page.locator('#keys-admin-error')).toHaveText(CONNECT.connectMessage('ghost_unknown_key'))
  // the row still says the safety-net copy starts from then on, and the disclosure is the one sentence
  await expect(page.getByText(CONNECT.KEYS.staff.forward)).toBeVisible()
  await expect(page.getByText(CONNECT.KEYS.staff.enables, { exact: false })).toBeVisible()
})

test('7.19 · (e) back to Destination from the Safety net (the review): Continue says "Starting…" while the checks start; a cancelled check lands on Run checks, never D1c again; and a kept token whose checks are refused lands on Run checks with the reason', async ({ page }) => {
  await page.setExtraHTTPHeaders(FIRST)
  const checking = viewOf('checking', { compiling: TIMED.compiling, checking: { at: AT } })
  const sent = await plantDeploy(page, { preflight: [PREFLIGHT[0], checking], cancel: [checking, viewOf('cancelled', { compiling: TIMED.compiling, checking: { at: AT } }, { deploy: null })] })
  // the Pre-flight's POST held on the wire (registered after plantDeploy's, so it is asked first), so "Starting…" is on screen
  let release
  let hold = new Promise((r) => { release = r })
  await page.route((url) => DEPLOY_PATH.test(url.pathname), async (route) => {
    if (route.request().method() === 'POST' && hold) await hold
    return route.fallback()
  })
  await open(page)
  await openWizard(page)
  await toOffer(page)
  await page.locator('#deploy-not-now').focus()
  await page.keyboard.press('Enter')
  const go = page.locator('#deploy-continue')
  await expect(go).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(go).toHaveAccessibleName(DW.starting)
  await expect(go).toHaveAttribute('aria-busy', 'true')
  await expect(go).toHaveAttribute('aria-disabled', 'true')
  hold = null
  release()
  await expect(wizard(page)).toHaveAttribute('data-deploy-wizard', 'check')
  const cancel = page.locator('#deploy-cancel')
  await cancel.focus()
  await page.keyboard.press('Enter')
  await expect(wizard(page)).toHaveAttribute('data-deploy-wizard', 'destination', { timeout: 15_000 })
  expect(sent.map((b) => b.intent)).toEqual(['preflight', 'cancel'])
  // the safety net was answered in this mount: Run checks, D1c not again, and the rail keeps Safety net ticked
  await expect(page.locator('#deploy-run')).toBeVisible()
  await expect(page.locator('#deploy-next')).toHaveCount(0)
  await expect(wizard(page).locator('#deploy-title')).not.toHaveText(SN.declinedTitle)
  await expect(wizard(page).locator('ol li').nth(1)).toHaveText(/^Safety net$/)
  await page.keyboard.press('Escape')
  await expect(wizard(page)).toHaveCount(0)

  // a kept token whose checks are then refused (an edit the flush could not send): Destination, Run checks focused, the reason
  await page.setExtraHTTPHeaders({ ...FIRST, 'x-inflozo-harness-token': 'ok' })
  await page.route('**/sync', (route) => route.fulfill({ status: 503, body: '' }))
  await open(page)
  const { page: own } = await rows(page)
  await select(page, own[0])
  await page.keyboard.press('ControlOrMeta+d')
  await expect.poll(async () => (await rows(page)).page.length).toBe(own.length + 1)
  await openWizard(page)
  await toOffer(page)
  await page.keyboard.insertText(TOKEN)
  await page.locator('#deploy-add-token').focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('#deploy-refused')).toHaveText(DW.editsUnsent, { timeout: 20_000 })
  await expect(wizard(page)).toHaveAttribute('data-deploy-wizard', 'destination')
  await expect(page.locator('#deploy-run')).toBeFocused()
  await expect(page.locator('#deploy-next')).toHaveCount(0)
  expect(sent.map((b) => b.intent), 'nothing more was started').toEqual(['preflight', 'cancel'])
})


/* ── Story 7.20a — the backup gate and the pre-Inflozo snapshot (FR-J13, F7; D1d/D1d′/D1e, B12a, B12b; UX-DR12, UX-DR19, R-98) ──
   Every shape's site has its Backup CONFIRMED and is self-hosted, so no earlier journey meets the gate: `x-inflozo-harness-backup:
   self | pro | unknown` makes it owed on a site of that host, and `x-inflozo-harness-token: held` stores a Staff Access Token (no
   Safety net; the Theme row's Download). The gate's three actions are the harness's (`harnessConfirm`, `harnessTheme` by
   `x-inflozo-harness-snapshot`, `harnessRoutes`); Ship it's capture is the deploy route's, answered here with CANNED views (B12a's
   `snapshotting`, B12b's resting answer) as every other stage. Pointer-free: Space ticks a box, Enter presses. The real Ghost,
   the real bucket and the real column are the deployed walk's step 117 and §89's. */

const BW = DEPLOY.BACKUP_WORDS
const SNAP = DEPLOY.SNAPSHOT_WORDS
const GATE = await import(new URL('../../apps/web/lib/backup-gate.ts', import.meta.url).href)
/** R-283: the gate's rows, from the rule itself — Theme and routes.yaml */
const GATE_ROWS = GATE.GATE_ROWS.map((r) => r.id)
/** the harness's Theme Download answers this snapshot id (`harnessTheme`); Story 2.5's route for it is the journey's to answer */
const SNAPSHOT_ID = '00000000-0000-4000-8000-000000000720'
const SNAPSHOT_ROUTE = new RegExp(`/snapshots/${SNAPSHOT_ID}/download$`)
/** STORY 7.23b (DW-391) — A SIGNED-DOWNLOAD ROUTE AS THE EDITOR'S FOLLOWER MEETS IT (`lib/signed-download.ts`): asked with `Accept:
 *  application/json` it answers `200 { url }` — or `plan.status` when a journey plants a 404, 401 or 502 — and that URL, a
 *  same-origin stand-in for Storage's signed one, answers the zip as an attachment; asked as a plain link it answers the zip at once
 *  (where the real 303 ends — a redirect `route.fulfill` answers is followed past `page.route`). Answers every ask's URL, in order,
 *  and every signed URL served. The routes' own JSON and 303 are `signed-download.test.ts`' and `deploy.test.ts`'. */
async function fakeSigned(page, matches, filename, plan = { status: 200 }) {
  const asked = []
  const served = []
  const signed = `/__signed/${filename}`
  const zip = { status: 200, headers: { 'content-type': 'application/zip', 'content-disposition': `attachment; filename="${filename}"`, 'cache-control': 'no-store' }, body: Buffer.from('PK\x05\x06' + '\0'.repeat(18), 'binary') }
  await page.route((url) => url.pathname === signed, (route) => {
    served.push(signed)
    return route.fulfill(zip)
  })
  await page.route(matches, (route) => {
    const req = route.request()
    asked.push(new URL(req.url()))
    if (!/application\/json/.test(req.headers()['accept'] ?? '')) return route.fulfill(zip)
    if (plan.status !== 200) return route.fulfill({ status: plan.status, contentType: 'text/plain', headers: { 'cache-control': 'no-store' }, body: 'Not found' })
    return route.fulfill({ status: 200, contentType: 'application/json', headers: { 'cache-control': 'no-store' }, body: JSON.stringify({ url: signed }) })
  })
  return { asked, served }
}
const HELD = { ...FIRST, 'x-inflozo-harness-token': 'held' }
const contentWidth = (page) => wizard(page).evaluate((d) => d.getBoundingClientRect().width - parseFloat(getComputedStyle(d).paddingLeft) * 2)
/** every sentence the wizard's polite region says from now on, in order (its words change under one live region) */
async function hearSaid(page) {
  await page.evaluate(() => {
    window.__said = []
    const region = document.querySelector('[data-deploy-said]')
    new MutationObserver(() => window.__said.push(region.innerText)).observe(region, { childList: true, subtree: true, characterData: true })
  })
}
const heard = (page) => page.evaluate(() => window.__said ?? [])
/** a box ticked from the keyboard: focused, then Space */
async function tick(page, id) {
  await page.locator(`#${id}`).focus()
  await page.keyboard.press('Space')
}
/** Destination → Next → the Backup step (Safety net already answered or not offered), its first box focused */
async function toGate(page) {
  await page.locator('#deploy-next').focus()
  await page.keyboard.press('Enter')
  await expect(wizard(page)).toHaveAttribute('data-deploy-wizard', 'backup')
}
/** the capture's canned views: archiving (the live theme read, then the snapshot written), then the upload and Live */
const SNAP_AT = { ...CHECKED, snapshotting: { at: AT } }
const READ = { at: AT, theme: 'casper', version: '5.9.4' }
const WROTE = { ...READ, bytes: 2_202_009 }
const ARCHIVED = { ...CHECKED, snapshotting: { ...WROTE, ms: 3200 } }
const ARCHIVING = [viewOf('snapshotting', SNAP_AT), viewOf('snapshotting', SNAP_AT), viewOf('snapshotting', { ...CHECKED, snapshotting: READ }), viewOf('snapshotting', { ...CHECKED, snapshotting: WROTE })]
const AFTER_ARCHIVE = [
  viewOf('uploading', { ...ARCHIVED, uploading: { at: AT } }),
  viewOf('activating', { ...ARCHIVED, uploading: TIMED.uploading, activating: { at: AT } }),
]
/** a capture that did not finish: the job rests at `awaiting_ship` with its answer (B12b) */
const resting = (code, request, status) => viewOf('awaiting_ship', { ...CHECKED, snapshotting: { at: AT, ms: 900 } }, {
  error: { code, message: code === 'snapshot_needs_token' ? SNAP.noToken : code === 'snapshot_token_refused' ? SNAP.tokenRefused : SNAP.other, request, ...(status === undefined ? {} : { status }) },
})

/** R-283: the card as the owner cut it — the panel, the advice (its eyebrow, its words, Ghost's exports help in a new tab), the
 *  lead-in, and two rows only; no shortcut, no Ghost(Pro) block, none of the five rows Inflozo never writes */
async function expectCutCard(page) {
  const gate = wizard(page).locator('[data-backup-gate]')
  await expect(gate.locator('[data-backup-advice]')).toContainText(BW.advice.eyebrow)
  await expect(gate.locator('[data-backup-advice]')).toContainText(BW.advice.body)
  const help = gate.locator('[data-backup-advice] a')
  await expect(help).toHaveAttribute('href', GATE.HELP.exports)
  await expect(help).toHaveAttribute('target', '_blank')
  await expect(help).toContainText(BW.advice.help)
  await expect(gate).toContainText(BW.leadIn)
  await expect(gate.locator('[data-gate-row]')).toHaveCount(2)
  await expect(gate.locator('[data-gate-row]')).toHaveText([new RegExp(`^${BW.rows.theme.name}`), new RegExp(`^${BW.rows.routes.name}`)])
  await expect(gate.locator('input[type="checkbox"]'), 'two rows and the confirm').toHaveCount(3)
  await expect(gate.locator('[data-backup-shortcut], [data-backup-pro]')).toHaveCount(0)
  await expect(gate.locator('#deploy-gate-confirm-label')).toHaveText(BW.confirm)
  // the advice sits in the frame's panel vocabulary, after the "What Inflozo writes" panel and before the lead-in
  const order = await gate.evaluate((g) => {
    const advice = g.querySelector('[data-backup-advice]')
    return !!(g.querySelector('[data-backup-writes]').compareDocumentPosition(advice) & Node.DOCUMENT_POSITION_FOLLOWING)
      && !!(advice.compareDocumentPosition(g.querySelector('[data-backup-lead-in]')) & Node.DOCUMENT_POSITION_FOLLOWING)
  })
  expect(order, 'the panel, then the advice, then the lead-in').toBe(true)
}

test('7.20a · (a) a first deploy, self-hosted, the token added: the six labels; Next → Safety net → Add token → Backup on its first box, the card R-283 cut — the advice, the lead-in, Theme and routes.yaml; the reason counts down from two, the master confirm and Run checks greyed with it, "confirm available" said politely; an untick after the confirm unticks it; Back keeps the ticks; confirm → Run checks → Pre-flight with both ticked — and a reopen shows Run checks with four (the control: a confirmed site shows four)', async ({ page }) => {
  // the control first: a confirmed site whose token is stored — no Safety net, no Backup, four steps and Run checks
  await page.setExtraHTTPHeaders(HELD)
  await open(page)
  await openWizard(page)
  await expect(page.locator('#deploy-run')).toBeVisible()
  await expect(page.locator('#deploy-next')).toHaveCount(0)
  await expect(wizard(page).locator('ol li')).toHaveText(railOf(DEPLOY.stepsFor({ safety: false, backup: false })))
  await page.keyboard.press('Escape')
  await expect(wizard(page)).toHaveCount(0)

  await page.setExtraHTTPHeaders({ ...FIRST, 'x-inflozo-harness-backup': 'self', 'x-inflozo-harness-token': 'ok' })
  const sent = await plantDeploy(page, { preflight: PREFLIGHT })
  await open(page)
  await openWizard(page)
  await expect(page.locator('#deploy-next')).toHaveAccessibleName(DW.next)
  expect(DEPLOY.stepsFor({ safety: true, backup: true }).map((s) => s.label)).toEqual(['Destination', 'Safety net', 'Backup', 'Check', 'Ship', 'Live'])
  await expect(wizard(page).locator('ol li')).toHaveText(railOf(DEPLOY.stepsFor({ safety: true, backup: true })))
  await toOffer(page)
  await page.keyboard.insertText(TOKEN)
  await page.locator('#deploy-add-token').focus()
  await page.keyboard.press('Enter')
  await expect(wizard(page)).toHaveAttribute('data-deploy-wizard', 'backup', { timeout: 15_000 })
  expect(sent, 'a kept token goes on to Backup, never straight to the checks').toEqual([])
  await hearSaid(page)
  await expect(page.locator('#deploy-gate-theme'), 'the first box — the Theme row\'s — focused').toBeFocused()
  await expect(wizard(page).locator('#deploy-title')).toHaveText(BW.title)
  await expect(wizard(page).locator('[data-backup-sub]')).toHaveText('Self-hosted Ghost · harness.example')
  await expect(wizard(page).locator('ol li[aria-current="step"]')).toHaveText(/^3\s*Backup$/)
  await expect(wizard(page).locator('ol li').nth(1), 'Safety net ticked').toHaveText(/^Safety net$/)
  expect(await contentWidth(page), 'D1d is 780 wide').toBe(780)
  await expect(wizard(page).getByRole('button', { name: DW.close }), 'no ✕ on Backup').toHaveCount(0)
  await expectCutCard(page)
  // both Downloads: the token is held now (R-282: routes.yaml on every connected site)
  await expect(page.locator('#deploy-download-theme')).toHaveAccessibleName(BW.download)
  await expect(page.locator('#deploy-download-routes')).toHaveAccessibleName(BW.download)
  // greyed with the footer's reason, never `disabled`; a press does nothing
  const reason = page.locator('#deploy-backup-reason')
  await expect(reason).toHaveText(BW.remaining(2))
  for (const id of ['deploy-gate-confirm', 'deploy-backup-run']) {
    await expect(page.locator(`#${id}`)).toHaveAttribute('aria-disabled', 'true')
    await expect(page.locator(`#${id}`)).toHaveAttribute('aria-describedby', 'deploy-backup-reason')
    await expect(page.locator(`#${id}`)).not.toHaveAttribute('disabled', /.*/)
  }
  await page.locator('#deploy-backup-run').focus()
  await page.keyboard.press('Enter')
  await tick(page, 'deploy-gate-confirm')
  await expect(page.locator('#deploy-gate-confirm')).not.toBeChecked()
  await expect(wizard(page)).toHaveAttribute('data-deploy-wizard', 'backup')
  expect(sent).toEqual([])
  // the Theme row, then Back: Destination on Next, and the tick kept while the wizard stays mounted
  await tick(page, 'deploy-gate-theme')
  await expect(reason).toHaveText(BW.remaining(1))
  await page.locator('#deploy-backup-back').focus()
  await page.keyboard.press('Enter')
  await expect(wizard(page)).toHaveAttribute('data-deploy-wizard', 'destination')
  await expect(page.locator('#deploy-next')).toBeFocused()
  await expect(wizard(page).locator('ol li').nth(1), 'the answered Safety net stays ticked').toHaveText(/^Safety net$/)
  await toGate(page)
  await expect(page.locator('#deploy-gate-theme')).toBeChecked()
  // the last row: "One confirmation left.", and "confirm available" said politely as it turns live
  await tick(page, 'deploy-gate-routes')
  await expect(reason).toHaveText(BW.oneLeft)
  await expect(page.locator('#deploy-gate-confirm')).not.toHaveAttribute('aria-disabled', 'true')
  await expect.poll(() => deploySaid(page)).toBe(BW.available)
  // confirm, then untick a row: the confirm unticks and Run checks greys again; re-ticked, one confirmation is left
  await tick(page, 'deploy-gate-confirm')
  await expect(page.locator('#deploy-gate-confirm')).toBeChecked()
  await expect(page.locator('#deploy-backup-run')).not.toHaveAttribute('aria-disabled', 'true')
  await tick(page, 'deploy-gate-routes')
  await expect(page.locator('#deploy-gate-confirm')).not.toBeChecked()
  await expect(page.locator('#deploy-backup-run')).toHaveAttribute('aria-disabled', 'true')
  await expect(reason).toHaveText(BW.remaining(1))
  await tick(page, 'deploy-gate-routes')
  await expect(reason).toHaveText(BW.oneLeft)
  // the polite region is written by an effect after the paint, so its second sentence is waited for rather than read at once
  await expect.poll(async () => (await heard(page)).filter((w) => w === BW.available).length, { message: '"confirm available" said once each time it becomes available' }).toBe(2)
  await tick(page, 'deploy-gate-confirm')
  await expect(reason).toHaveCount(0)
  // Run checks: the checks start, Safety net and Backup both ticked
  await page.locator('#deploy-backup-run').focus()
  await page.keyboard.press('Enter')
  await expect(wizard(page)).toHaveAttribute('data-deploy-wizard', 'check', { timeout: 15_000 })
  expect(sent.map((b) => b.intent)).toEqual(['preflight'])
  await expect(wizard(page).locator('ol li').nth(1)).toHaveText(/^Safety net$/)
  await expect(wizard(page).locator('ol li').nth(2)).toHaveText(/^Backup$/)
  await expect(wizard(page).locator('ol li[aria-current="step"]')).toHaveText(/^4\s*Check$/)
  await expect(page.locator('#deploy-ship')).not.toHaveAttribute('aria-disabled', 'true', { timeout: 15_000 })
  await page.keyboard.press('Escape')
  await expect(wizard(page)).toHaveCount(0)
  // the same page: the editor holds both answers — Run checks, four steps
  await openWizard(page)
  await expect(page.locator('#deploy-run')).toBeVisible()
  await expect(page.locator('#deploy-next')).toHaveCount(0)
  await expect(wizard(page).locator('ol li')).toHaveText(railOf(DEPLOY.stepsFor({ safety: false, backup: false })))
})

test('7.20a · (b) Ghost(Pro) (R-283): the same card — the advice and the two rows, "2 rows still to tick" — its sub line "Ghost(Pro) · {host}"; the token held, so the rail is five with no Safety net', async ({ page }) => {
  await page.setExtraHTTPHeaders({ ...HELD, 'x-inflozo-harness-backup': 'pro' })
  await open(page)
  await openWizard(page)
  await expect(wizard(page).locator('ol li')).toHaveText(railOf(DEPLOY.stepsFor({ safety: false, backup: true })))
  await toGate(page)
  await expect(page.locator('#deploy-gate-theme')).toBeFocused()
  await expect(wizard(page).locator('[data-backup-sub]')).toHaveText('Ghost(Pro) · harness.example')
  await expectCutCard(page)
  await expect(page.locator('#deploy-backup-reason')).toHaveText(BW.remaining(2))
  for (const id of GATE_ROWS) await tick(page, `deploy-gate-${id}`)
  await expect(page.locator('#deploy-backup-reason')).toHaveText(BW.oneLeft)
})

test('7.20a · (c) a host not yet known (R-283): the same card, its sub line the host alone', async ({ page }) => {
  await page.setExtraHTTPHeaders({ ...HELD, 'x-inflozo-harness-backup': 'unknown' })
  await open(page)
  await openWizard(page)
  await toGate(page)
  await expect(wizard(page).locator('[data-backup-sub]')).toHaveText('harness.example')
  await expect(page.locator('#deploy-gate-theme')).toBeFocused()
  await expectCutCard(page)
  await expect(page.locator('#deploy-backup-reason')).toHaveText(BW.remaining(2))
})

test('7.20a · (d) no token (Not now): no Theme Download — it could never act — and routes.yaml\'s present (R-282): "Preparing…", then the live file saved; Ghost\'s failure leaves its sentence under the row', async ({ page }) => {
  await page.setExtraHTTPHeaders({ ...FIRST, 'x-inflozo-harness-backup': 'self' })
  let hold = null
  await page.route((url) => url.pathname.startsWith(HARNESS), async (route) => {
    const req = route.request()
    // the download's action carries the decline's shape (the project and the site); `hold` is set only around its press
    if (hold && isDecline(req)) await hold
    return route.fallback()
  })
  await open(page)
  await openWizard(page)
  await toOffer(page)
  await page.locator('#deploy-not-now').focus()
  await page.keyboard.press('Enter')
  await page.locator('#deploy-continue').focus()
  await page.keyboard.press('Enter')
  await expect(wizard(page), 'D1c\'s Continue goes on to Backup while it is owed').toHaveAttribute('data-deploy-wizard', 'backup')
  await expectCutCard(page)
  await expect(page.locator('#deploy-download-theme')).toHaveCount(0)
  const routes = page.locator('#deploy-download-routes')
  await expect(routes).toBeVisible()
  let release
  hold = new Promise((r) => { release = r })
  const saved = page.waitForEvent('download')
  await routes.focus()
  await page.keyboard.press('Enter')
  await expect(routes).toHaveAccessibleName(BW.preparing)
  await expect(routes).toHaveAttribute('aria-busy', 'true')
  hold = null
  release()
  const file = await saved
  expect(file.suggestedFilename()).toBe('routes.yaml')
  expect(readFileSync(await file.path(), 'utf8')).toMatch(/^routes:\n\ncollections:\n {2}\/:\n/)
  await expect(routes).toHaveAccessibleName(BW.download)
  // Ghost's failure: the row's own sentence, the row's help link the way forward
  await page.setExtraHTTPHeaders({ ...FIRST, 'x-inflozo-harness-backup': 'self', 'x-inflozo-harness-snapshot': 'failed' })
  await routes.focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('#deploy-download-routes-said')).toHaveText(BW.downloadFailed(502))
  await expect(routes).toHaveAttribute('aria-describedby', 'deploy-download-routes-said')
})

test('7.20a · (e) Ship it at a first upload, the token held: B12a at Ship, 600 wide — the live theme\'s name and version, then the snapshot\'s size, "Kept outside your version limit." and a live Cancel — then S8c as 7.18a built it', async ({ page }) => {
  await page.setExtraHTTPHeaders(HELD)
  const sent = await plantDeploy(page, { preflight: PREFLIGHT, ship: [...ARCHIVING, ...AFTER_ARCHIVE] })
  await open(page)
  await openWizard(page)
  await runChecks(page)
  await expect(page.locator('#deploy-ship')).not.toHaveAttribute('aria-disabled', 'true', { timeout: 15_000 })
  await hearSaid(page)
  await page.locator('#deploy-ship').focus()
  await page.keyboard.press('Enter')
  await expect(wizard(page).locator('[data-archiving]')).toBeVisible({ timeout: 15_000 })
  await expect(wizard(page)).toHaveAttribute('data-deploy-wizard', 'ship')
  await expect(wizard(page).locator('#deploy-title')).toHaveText(SNAP.title)
  await expect(wizard(page).locator('ol li[aria-current="step"]')).toHaveText(/^3\s*Ship$/)
  expect(await contentWidth(page), 'B12a is 600 wide').toBe(600)
  await expect(wizard(page)).toContainText(SNAP.foot)
  const cancel = page.locator('#deploy-cancel')
  await expect(cancel, 'Cancel live until the upload begins').not.toHaveAttribute('aria-disabled', 'true')
  const archiveRows = wizard(page).locator('[data-archive-row]')
  await expect(archiveRows).toHaveText([new RegExp(`^${SNAP.reading}`), new RegExp(`^${SNAP.writing}`), SNAP.uploading, SNAP.checking])
  await expect(archiveRows.nth(0)).toContainText('casper 5.9.4', { timeout: 15_000 })
  await expect(archiveRows.nth(1)).toContainText(DEPLOY.themeSize(WROTE.bytes), { timeout: 15_000 })
  // the size is known before the write lands: row 2 still running beside it, as the frame draws it (the review, 2026-10-26)
  await expect(archiveRows.nth(1)).toHaveAttribute('data-archive-row', 'running')
  // then the upload, S8c's own
  await expect(wizard(page).locator('#deploy-title')).toHaveText(DW.shippingTitle(1), { timeout: 15_000 })
  expect(sent.map((b) => b.intent)).toEqual(['preflight', 'ship'])
  expect(sent.at(-1).withoutSnapshot, 'Ship it asks for the capture').toBeUndefined()
  expect(await heard(page), 'the stage said as it starts').toContain(SNAP.say)
})

test('7.20a · (e2) B12a\'s Cancel: the job is cancelled after the capture and before the upload, and the wizard is back at Destination', async ({ page }) => {
  await page.setExtraHTTPHeaders(HELD)
  const sent = await plantDeploy(page, { preflight: PREFLIGHT, ship: [viewOf('snapshotting', SNAP_AT)], cancel: [viewOf('snapshotting', SNAP_AT), viewOf('cancelled', SNAP_AT, { deploy: null })] })
  await open(page)
  await openWizard(page)
  await runChecks(page)
  await expect(page.locator('#deploy-ship')).not.toHaveAttribute('aria-disabled', 'true', { timeout: 15_000 })
  await page.locator('#deploy-ship').focus()
  await page.keyboard.press('Enter')
  await expect(wizard(page).locator('[data-archiving]')).toBeVisible({ timeout: 15_000 })
  await page.locator('#deploy-cancel').focus()
  await page.keyboard.press('Enter')
  await expect(wizard(page)).toHaveAttribute('data-deploy-wizard', 'destination', { timeout: 15_000 })
  expect(sent.map((b) => b.intent)).toEqual(['preflight', 'ship', 'cancel'])
})

test('7.20a · (e3) the live theme is already Inflozo\'s: B12a\'s row 2 says no snapshot is needed and carries no size, then S8c (the control: (e)\'s row 2 is "Writing the snapshot" with its size)', async ({ page }) => {
  await page.setExtraHTTPHeaders(HELD)
  const MARKED = { ...CHECKED, snapshotting: { at: AT, marked: true } }
  const sent = await plantDeploy(page, { preflight: PREFLIGHT, ship: [viewOf('snapshotting', SNAP_AT), viewOf('snapshotting', MARKED), viewOf('snapshotting', MARKED), viewOf('uploading', { ...MARKED, uploading: { at: AT } })] })
  await open(page)
  await openWizard(page)
  await runChecks(page)
  await expect(page.locator('#deploy-ship')).not.toHaveAttribute('aria-disabled', 'true', { timeout: 15_000 })
  await page.locator('#deploy-ship').focus()
  await page.keyboard.press('Enter')
  await expect(wizard(page).locator('[data-archiving]')).toBeVisible({ timeout: 15_000 })
  const row2 = wizard(page).locator('[data-archive-row]').nth(1)
  await expect(row2).toHaveText(new RegExp(`^${SNAP.marked}`), { timeout: 15_000 })
  await expect(row2).not.toContainText(SNAP.writing)
  await expect(row2, 'nothing to write: done at once').toHaveAttribute('data-archive-row', 'done')
  await expect(wizard(page).locator('#deploy-title')).toHaveText(DW.shippingTitle(1), { timeout: 15_000 })
  expect(sent.map((b) => b.intent)).toEqual(['preflight', 'ship'])
})

test('7.20a · (f) no token at the first upload: B12b at 600 — the 403 line, its body, Ghost\'s Design & branding linked — then Deploy without a snapshot ("Starting…") ships, S8c', async ({ page }) => {
  await page.setExtraHTTPHeaders(FIRST)
  const sent = await plantDeploy(page, {
    preflight: PREFLIGHT,
    ship: [viewOf('snapshotting', SNAP_AT), resting('snapshot_needs_token', 'GET /ghost/api/admin/themes/', 403)],
    without: [viewOf('uploading', { ...CHECKED, snapshotting: { skipped: true }, uploading: { at: AT } }), ...AFTER_ARCHIVE.slice(1)],
  })
  await open(page)
  await openWizard(page)
  await toOffer(page)
  await page.locator('#deploy-not-now').focus()
  await page.keyboard.press('Enter')
  await page.locator('#deploy-continue').focus()
  await page.keyboard.press('Enter')
  await expect(wizard(page)).toHaveAttribute('data-deploy-wizard', 'check')
  await expect(page.locator('#deploy-ship')).not.toHaveAttribute('aria-disabled', 'true', { timeout: 15_000 })
  await page.locator('#deploy-ship').focus()
  await page.keyboard.press('Enter')
  const failed = wizard(page).locator('[data-capture-failed]')
  await expect(failed).toHaveAttribute('data-capture-failed', 'snapshot_needs_token', { timeout: 15_000 })
  await expect(wizard(page).locator('#deploy-title')).toHaveText(SNAP.failedTitle)
  await expect(failed).toContainText(SNAP.noToken)
  await expect(wizard(page).locator('[data-capture-request]')).toHaveText('GET /ghost/api/admin/themes/ → 403')
  const place = wizard(page).locator('[data-capture-place]')
  await expect(place).toHaveAttribute('href', PAYWALL.adminAt('https://127.0.0.1:9', 'design'))
  await expect(place).toHaveAttribute('target', '_blank')
  await expect(place).toContainText(SNAP.placeLink)
  expect(await contentWidth(page), 'B12b is 600 wide').toBe(600)
  await expect.poll(() => deploySaid(page)).toBe(SNAP.failedTitle)
  await expect(page.locator('#deploy-b12-token')).toHaveAccessibleName(SNAP.addToken)
  await expect(page.locator('#deploy-b12-cancel')).toHaveAccessibleName(SNAP.cancel)
  // Deploy without a snapshot: held on the wire, so "Starting…" is on screen; then S8c
  let release
  let hold = new Promise((r) => { release = r })
  await page.route((url) => DEPLOY_PATH.test(url.pathname), async (route) => {
    if (route.request().method() === 'POST' && hold) await hold
    return route.fallback()
  })
  const without = page.locator('#deploy-without')
  await without.focus()
  await page.keyboard.press('Enter')
  await expect(without).toHaveAccessibleName(DW.starting)
  await expect(without).toHaveAttribute('aria-busy', 'true')
  hold = null
  release()
  await expect(wizard(page).locator('#deploy-title')).toHaveText(DW.shippingTitle(1), { timeout: 15_000 })
  expect(sent.map((b) => b.intent)).toEqual(['preflight', 'ship', 'ship'])
  expect(sent.at(-1).withoutSnapshot).toBe(true)
  // Story 7.21's Review: neither Ship it nor Deploy without a snapshot carries D3a's overwrite
  for (const b of sent.filter((s) => s.intent === 'ship')) expect(b).not.toHaveProperty('overwrite')
})

test('7.20a · (g) a capture Ghost refused: B12b names the download and its status → Add token opens D1b over it (no Not now, the rail at Ship) → Back is B12b on Add token; a kept token ships again, capturing', async ({ page }) => {
  await page.setExtraHTTPHeaders(HELD)
  const sent = await plantDeploy(page, { preflight: PREFLIGHT, ship: [viewOf('snapshotting', SNAP_AT), resting('snapshot_failed', 'GET /ghost/api/admin/themes/casper/download/', 502)] })
  await open(page)
  await openWizard(page)
  await runChecks(page)
  await expect(page.locator('#deploy-ship')).not.toHaveAttribute('aria-disabled', 'true', { timeout: 15_000 })
  await page.locator('#deploy-ship').focus()
  await page.keyboard.press('Enter')
  await expect(wizard(page).locator('[data-capture-failed]')).toHaveAttribute('data-capture-failed', 'snapshot_failed', { timeout: 15_000 })
  await expect(wizard(page).locator('[data-capture-request]')).toHaveText('GET /ghost/api/admin/themes/casper/download/ → 502')
  await expect(wizard(page).locator('[data-capture-failed]')).toContainText(SNAP.other)
  await page.locator('#deploy-b12-token').focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('#deploy-token')).toBeFocused()
  await expect(wizard(page).locator('#deploy-title')).toHaveText(SN.title)
  await expect(wizard(page)).toHaveAttribute('data-deploy-wizard', 'ship')
  await expect(page.locator('#deploy-not-now')).toHaveCount(0)
  expect(await contentWidth(page), 'D1b\'s 700').toBe(700)
  await page.locator('#deploy-safety-back').focus()
  await page.keyboard.press('Enter')
  await expect(wizard(page).locator('[data-capture-failed]')).toBeVisible()
  await expect(page.locator('#deploy-b12-token')).toBeFocused()
  // a kept token ships again, capturing (the harness's Ghost now says the pasted token is an Administrator's)
  await page.setExtraHTTPHeaders({ ...FIRST, 'x-inflozo-harness-token': 'ok' })
  await page.keyboard.press('Enter')
  await expect(page.locator('#deploy-token')).toBeFocused()
  await page.keyboard.insertText(TOKEN)
  await page.locator('#deploy-add-token').focus()
  await page.keyboard.press('Enter')
  await expect.poll(() => sent.map((b) => b.intent), { timeout: 15_000 }).toEqual(['preflight', 'ship', 'ship'])
  expect(sent.at(-1).withoutSnapshot, 'now capturing').toBeUndefined()
})

test('7.20a · (h) the Theme Download, the token held: "Preparing…", then Story 2.5\'s /snapshots/{id}/download is followed; a marked live theme says it is Inflozo\'s own, and Ghost\'s refusal says its status — nothing followed (the controls)', async ({ page }) => {
  await page.setExtraHTTPHeaders({ ...HELD, 'x-inflozo-harness-backup': 'self' })
  // RE-EXPECTED by Story 7.23b (DW-391): the route is followed by the editor's follower, its signed URL answered as JSON
  const { asked } = await fakeSigned(page, SNAPSHOT_ROUTE, 'harness-casper.zip')
  const paths = () => asked.map((u) => u.pathname)
  let hold = null
  await page.route((url) => url.pathname.startsWith(HARNESS), async (route) => {
    const req = route.request()
    if (hold && req.method() === 'POST' && req.headers()['next-action']) await hold
    return route.fallback()
  })
  await open(page)
  await openWizard(page)
  await toGate(page)
  const theme = page.locator('#deploy-download-theme')
  let release
  hold = new Promise((r) => { release = r })
  await theme.focus()
  await page.keyboard.press('Enter')
  await expect(theme).toHaveAccessibleName(BW.preparing)
  hold = null
  release()
  await expect.poll(paths, { timeout: 15_000 }).toEqual([`/app${GATE.snapshotDownloadPath(SNAPSHOT_ID)}`])
  await expect(theme).toHaveAccessibleName(BW.download)
  await expect(wizard(page), 'the page stays on the gate').toHaveAttribute('data-deploy-wizard', 'backup')
  for (const [answer, words] of [['marked', BW.marked], ['refused', BW.downloadFailed(403)]]) {
    await page.setExtraHTTPHeaders({ ...HELD, 'x-inflozo-harness-backup': 'self', 'x-inflozo-harness-snapshot': answer })
    await theme.focus()
    await page.keyboard.press('Enter')
    await expect(page.locator('#deploy-download-theme-said'), answer).toHaveText(words)
  }
  expect(asked, 'nothing more followed').toHaveLength(1)
})

/* ── Story 7.21 — pre-deploy drift detection (FR-J16, R-287; D3a/D3b/D3c; UX-DR12, UX-DR14, R-98, R-170; DW-338) ──
   A drift check runs on a deploy AFTER THE FIRST, so every journey here ships to the `shipped` site. The check is the deploy
   route's, answered with CANNED views as every stage is: `x-inflozo-harness-drift` names the record the fake route answers
   (`plantDrift` reads the same value) — `found` (D3a), `clean` (D3c), `reading`, `unverified-<cause>` (D3b) and `declined`, which
   the harness's layout also turns into the site's recorded Not now. While it is `found` the fake route refuses a ship without
   `overwrite` (409), as the real route does, and answers D3a's live copy with a tiny zip. Pointer-free. The real Ghost,
   the real bucket and the real column are walk step 119's and §90's. */

const DRIFT = await import(new URL('../../apps/web/lib/drift.ts', import.meta.url).href)
const DRW = DRIFT.DRIFT_WORDS
const SHIPPED_SITE = { 'x-inflozo-harness-ship': 'shipped' }
const DRIFT_THEME = 'inflozo-pilot-sections'
/** D3a's record: a section by its layer's name today (its file still slugged from the name it shipped with), Inflozo's own stylesheet,
 *  a template and a file the site gained, and the read me it lost — every group, and both "didn't write" labels */
const FOUND_DRIFT = {
  kind: 'found', since: 2, theme: DRIFT_THEME,
  changed: [
    { path: 'partials/sections/home/a4-latest-post.hbs', label: 'Front page story', category: 'a4' },
    { path: 'assets/css/screen.css', label: DRW.labels.stylesheet },
  ],
  added: [
    { path: 'custom-handmade.hbs', label: DRW.labels.addedTemplate },
    { path: 'assets/css/hand.css', label: DRW.labels.addedFile },
  ],
  removed: [{ path: 'README.md', label: DRW.labels.readMe }],
}
const driftRecordOf = (value) =>
  value === 'found' ? FOUND_DRIFT
  // Story 7.22 (DW-396): a found drift whose live zip was past the store's size — no copy kept
  : value === 'found-unkept' ? { ...FOUND_DRIFT, kept: false }
  : value === 'clean' ? { kind: 'clean', since: 2 }
  : value === 'reading' ? { kind: 'reading' }
  : value === 'declined' ? { kind: 'unverified', cause: 'no_token', theme: DRIFT_THEME }
  : { kind: 'unverified', cause: value.replace(/^unverified-/, ''), theme: DRIFT_THEME, ...(value === 'unverified-unreachable' ? { status: 502 } : {}) }
const READING_DRIFT = viewOf('checking', { compiling: TIMED.compiling, checking: { at: AT, ms: 2100 }, drift: { kind: 'reading' } })
/** Pre-flight as the route answers it with a drift check: the stages, the read, then the job resting with its record */
const driftPreflight = (value) => [
  ...PREFLIGHT.slice(0, 3),
  READING_DRIFT,
  ...(value === 'reading' ? [] : [viewOf('awaiting_ship', { ...CHECKED, drift: driftRecordOf(value) })]),
]
const SHIPPING_OVER = [
  viewOf('uploading', { ...CHECKED, drift: FOUND_DRIFT, uploading: { at: AT } }),
  viewOf('activating', { ...CHECKED, drift: FOUND_DRIFT, uploading: TIMED.uploading, activating: { at: AT } }),
  LIVE_ENDING,
]
/** the drift journeys' world: the header for the page and the fake route alike, the canned route, its 409 over a found drift
 *  without the customer's word, and the live copy answered as the signed URL's own attachment (a tiny zip — never a 303, see
 *  below). Answers every body sent and every ship refused */
async function plantDrift(page, value, plan = {}) {
  await page.setExtraHTTPHeaders({ ...SHIPPED_SITE, 'x-inflozo-harness-drift': value, ...(plan.headers ?? {}) })
  const sent = await plantDeploy(page, { preflight: driftPreflight(value), ship: SHIPPING_OVER, ...plan })
  const refused = []
  // registered after plantDeploy's, so it is asked first: the real route's 409, and the fallback to the canned answers
  await page.route((url) => DEPLOY_PATH.test(url.pathname), (route) => {
    const req = route.request()
    const body = req.method() === 'POST' ? req.postDataJSON() : null
    if ((value === 'found' || value === 'found-unkept') && body?.intent === 'ship' && body.overwrite !== true) {
      refused.push(body)
      return route.fulfill({ status: 409, contentType: 'text/plain', body: 'Drift found' })
    }
    return route.fallback()
  })
  // the live copy: the real route answers Storage's signed URL — RE-EXPECTED by Story 7.23b (DW-391): to the editor's follower as
  // JSON, whose URL answers the zip as an attachment (`fakeSigned`); the route's own source is `deploy.test.ts`' and its production
  // answer walk step 119 (d)'s. `live` is every ask's search
  const { asked } = await fakeSigned(page, (url) => url.pathname.endsWith(`/projects/${HARNESS_PROJECT_ID}/deploy/live`), DRIFT.liveFileName(DRIFT_THEME))
  return { sent, refused, live: asked }
}
/** Ship it → Run checks, landed on D3a, D3b, D3c or the running row */
async function toDrift(page, value, plan) {
  const planted = await plantDrift(page, value, plan)
  await open(page)
  await openWizard(page)
  await runChecks(page)
  return planted
}

test('7.21 · (a) D3a: focus on Cancel (UX-DR14) — neither ⌘⏎ nor Enter overwrites — the frame\'s title and body, 600 wide, the chip, the three groups with their counts in order, a section by its layer\'s name today with its path beneath, the two "didn\'t write" labels, the footer\'s count word, Download\'s address, and the outcome said once', async ({ page }) => {
  const { sent } = await toDrift(page, 'found')
  const report = wizard(page).locator('[data-drift-report]')
  await expect(report).toBeVisible({ timeout: 15_000 })
  await expect(page.locator('#deploy-drift-cancel'), 'the cancelling action takes focus as D3a opens').toBeFocused()
  await expect(wizard(page).locator('#deploy-title')).toHaveText(DRW.title)
  await expect(report).toContainText(DRW.body)
  expect(await contentWidth(page), 'D3a is 600 wide').toBe(600)
  await expect(report.locator('[data-drift-chip]')).toHaveText(DRW.chip(5))
  // the groups, in the frame's order, each with its count; the words are the list's (drawn in capitals by style)
  const groups = report.locator('[data-drift-group]')
  await expect(groups).toHaveCount(3)
  expect(await groups.evaluateAll((gs) => gs.map((g) => g.dataset.driftGroup))).toEqual(['changed', 'added', 'removed'])
  for (const g of ['changed', 'added', 'removed']) {
    const group = report.locator(`[data-drift-group="${g}"]`)
    expect(await group.locator(`#deploy-drift-${g}`).evaluate((e) => e.textContent)).toBe(DRW.groups[g])
    await expect(group.locator('[data-drift-count]')).toHaveText(String(FOUND_DRIFT[g].length))
    await expect(group.locator('[data-drift-file]')).toHaveCount(FOUND_DRIFT[g].length)
  }
  // a section is named by its layer's name TODAY, never by its path — the path in mono beneath, and the Layers row's picture
  const hero = report.locator('[data-drift-file="partials/sections/home/a4-latest-post.hbs"]')
  await expect(hero.locator('[data-drift-label]')).toHaveText('Front page story')
  await expect(hero).toContainText('partials/sections/home/a4-latest-post.hbs')
  await expect(hero.locator('[data-glyph="hero"]')).toHaveCount(1)
  await expect(report.locator('[data-drift-file="assets/css/screen.css"] [data-glyph]'), 'a file of no section draws the file glyph').toHaveCount(0)
  await expect(report.locator('[data-drift-file="custom-handmade.hbs"] [data-drift-label]')).toHaveText("A template Inflozo didn't write")
  await expect(report.locator('[data-drift-file="assets/css/hand.css"] [data-drift-label]')).toHaveText("A file Inflozo didn't write")
  await expect(report.locator('[data-drift-file="README.md"] [data-drift-label]')).toHaveText(DRW.labels.readMe)
  await expect(report.locator('[data-drift-foot]')).toHaveText(DRW.foot(5))
  expect(DRW.foot(5)).toContain('all five')
  await expect(page.locator('#deploy-drift-download')).toHaveAttribute('href', `/app${DRIFT.liveDownloadPath(HARNESS_PROJECT_ID, 'job-718')}`)
  await expect(page.locator('#deploy-drift-download')).toHaveAccessibleName(DRW.download)
  await expect(page.locator('#deploy-overwrite')).toHaveAccessibleName(DRW.overwrite)
  await expect(page.locator('#deploy-ship'), 'Ship it is not drawn over drift').toHaveCount(0)
  // the polite region says the checks and the drift once, together
  await expect.poll(() => deploySaid(page)).toBe(`${DW.sayChecked(0, 1)} ${DRIFT.driftSaid(FOUND_DRIFT, { host: 'harness.example' })}`)
  // ⌘⏎ inside the wizard presses nothing (an open dialog owns the page), and Enter on arrival is Cancel: the wizard closes
  await page.keyboard.press('ControlOrMeta+Enter')
  await expect(report).toBeVisible()
  await expect(page.locator('#deploy-drift-cancel')).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(wizard(page)).toHaveCount(0)
  expect(sent.map((b) => b.intent), 'no ship was ever sent').toEqual(['preflight'])
})

test('7.21 · (a2) Download the live theme first is a plain link: Enter follows it to the live copy of THIS job, saved as {theme}-live.zip, and D3a stays', async ({ page }) => {
  const { live } = await toDrift(page, 'found')
  await expect(wizard(page).locator('[data-drift-report]')).toBeVisible({ timeout: 15_000 })
  const link = page.locator('#deploy-drift-download')
  await link.focus()
  const [download] = await Promise.all([page.waitForEvent('download'), page.keyboard.press('Enter')])
  expect(download.suggestedFilename()).toBe(DRIFT.liveFileName(DRIFT_THEME))
  expect(live.map((u) => u.search)).toEqual(['?job=job-718'])
  await expect(wizard(page).locator('[data-drift-report]'), 'the page stays on D3a').toBeVisible()
})

test('7.21 · (b) Overwrite and ship anyway is the ONE control that sends `overwrite: true` — "Shipping…" with aria-disabled and aria-busy while it is out (R-98) — and the deploy goes to Shipping; a ship without it is refused (the control)', async ({ page }) => {
  const { sent, refused } = await toDrift(page, 'found')
  await expect(wizard(page).locator('[data-drift-report]')).toBeVisible({ timeout: 15_000 })
  // the control: a ship WITHOUT the customer's word is refused by the route, and nothing moves
  const status = await page.evaluate(async (path) => (await fetch(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ intent: 'ship', session: 's', job: 'job-718', mode: 'activate' }) })).status, `/app/projects/${HARNESS_PROJECT_ID}/deploy`)
  expect(status).toBe(409)
  expect(refused).toHaveLength(1)
  let release
  let hold = new Promise((r) => { release = r })
  await page.route((url) => DEPLOY_PATH.test(url.pathname), async (route) => {
    if (route.request().method() === 'POST' && hold) await hold
    return route.fallback()
  })
  const overwrite = page.locator('#deploy-overwrite')
  await overwrite.focus()
  await page.keyboard.press('Enter')
  await expect(overwrite).toHaveAccessibleName(DRW.shipping)
  await expect(overwrite).toHaveAttribute('aria-busy', 'true')
  await expect(overwrite).toHaveAttribute('aria-disabled', 'true')
  // once it starts, it finishes: D3a's Cancel is inert while the press is out — the wizard stays open (Story 7.21's Review)
  const cancel = page.locator('#deploy-drift-cancel')
  await expect(cancel).toHaveAttribute('aria-disabled', 'true')
  await cancel.focus()
  await page.keyboard.press('Enter')
  await expect(wizard(page)).toHaveAttribute('open', '')
  hold = null
  release()
  await expect(wizard(page).locator('#deploy-title')).toHaveText(DW.shippingTitle(1), { timeout: 15_000 })
  const ships = sent.filter((b) => b.intent === 'ship')
  expect(ships).toHaveLength(1)
  expect(ships[0].overwrite, 'Overwrite says the customer\'s word').toBe(true)
  expect(ships[0].mode).toBe('activate')
  expect(refused, 'the press was never refused').toHaveLength(1)
})

test('7.21 · (c) D3b, no token: the sky row after the checks and before the routes row, its title, its body ending "Shipping anyway.", Add token — Ship it stays live; Add token → D1b over Pre-flight (no Not now, the rail at Check) → Back is D3b on Add token; a kept token checks again ("Starting…")', async ({ page }) => {
  // `x-inflozo-harness-routes: on` draws the routes row the order is read against (7.18a's clean Pre-flight)
  const { sent } = await toDrift(page, 'unverified-no_token', { headers: { 'x-inflozo-harness-token': 'ok', 'x-inflozo-harness-routes': 'on' } })
  const row = wizard(page).locator('[data-drift-row="unverified"]')
  await expect(row).toHaveAttribute('data-drift-cause', 'no_token', { timeout: 15_000 })
  await expect(row).toContainText(DRW.unverified)
  await expect(row).toContainText(DRIFT.causeBody('no_token', { host: 'harness.example', theme: DRIFT_THEME }))
  // after the check rows and before the routes row (the frame's order)
  await expect(wizard(page)).toContainText(DW.routesValid)
  const order = await wizard(page).evaluate((w, routes) => {
    const r = w.querySelector('[data-drift-row="unverified"]')
    const checks = w.querySelector('[data-check-rows]')
    const routesRow = [...w.querySelectorAll('*')].find((e) => e.childElementCount === 0 && e.textContent === routes)
    return {
      afterPasses: !!(checks.compareDocumentPosition(r) & Node.DOCUMENT_POSITION_FOLLOWING),
      beforeRoutes: routesRow !== undefined && !!(r.compareDocumentPosition(routesRow) & Node.DOCUMENT_POSITION_FOLLOWING),
    }
  }, DW.routesValid)
  expect(order, 'after the passes and before the routes row').toEqual({ afterPasses: true, beforeRoutes: true })
  await expect(page.locator('#deploy-ship'), 'Ship it is not greyed: the deploy goes on').not.toHaveAttribute('aria-disabled', 'true')
  await expect(page.locator('#deploy-drift-token')).toHaveAccessibleName(DRW.addToken)
  expect(await contentWidth(page), 'S8b keeps its 520').toBe(520)
  await page.locator('#deploy-drift-token').focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('#deploy-token')).toBeFocused()
  await expect(wizard(page).locator('#deploy-title')).toHaveText(SN.title)
  await expect(wizard(page)).toHaveAttribute('data-deploy-wizard', 'check')
  await expect(wizard(page).locator('ol li[aria-current="step"]')).toHaveText(/^\d\s*Check$/)
  await expect(page.locator('#deploy-not-now')).toHaveCount(0)
  expect(await contentWidth(page), 'D1b\'s 700').toBe(700)
  await page.locator('#deploy-safety-back').focus()
  await page.keyboard.press('Enter')
  await expect(row).toBeVisible()
  await expect(page.locator('#deploy-drift-token')).toBeFocused()
  // a kept token checks again: "Starting…" on Add token until the new Pre-flight is in
  await page.keyboard.press('Enter')
  await expect(page.locator('#deploy-token')).toBeFocused()
  await page.keyboard.insertText(TOKEN)
  let release
  let hold = new Promise((r) => { release = r })
  await page.route((url) => DEPLOY_PATH.test(url.pathname), async (route) => {
    if (route.request().method() === 'POST' && hold) await hold
    return route.fallback()
  })
  const add = page.locator('#deploy-add-token')
  await add.focus()
  await page.keyboard.press('Enter')
  await expect(add).toHaveAccessibleName(DW.starting, { timeout: 15_000 })
  hold = null
  release()
  await expect.poll(() => sent.map((b) => b.intent), { timeout: 15_000 }).toEqual(['preflight', 'preflight'])
})

test('7.21 · (d) D3b on a site whose Not now is recorded: the decline\'s own words and NO link (R-278: never raised again) — the control: a refused token and a role that cannot read themes offer Add token, the theme gone and an unreadable zip do not', async ({ page }) => {
  await toDrift(page, 'declined')
  const row = wizard(page).locator('[data-drift-row="unverified"]')
  await expect(row).toHaveAttribute('data-drift-cause', 'declined', { timeout: 15_000 })
  await expect(row).toContainText(DRIFT.causeBody('declined', { host: 'harness.example', theme: DRIFT_THEME }))
  await expect(page.locator('#deploy-drift-token')).toHaveCount(0)
  await expect.poll(() => deploySaid(page)).toContain(DRIFT.causeBody('declined', { host: 'harness.example', theme: DRIFT_THEME }))
  for (const cause of ['token_refused', 'role', 'missing', 'unreachable', 'unreadable']) {
    await page.unrouteAll({ behavior: 'ignoreErrors' })
    await toDrift(page, `unverified-${cause}`)
    const r = wizard(page).locator('[data-drift-row="unverified"]')
    await expect(r, cause).toHaveAttribute('data-drift-cause', cause, { timeout: 15_000 })
    await expect(r).toContainText(DRIFT.causeBody(cause, { host: 'harness.example', theme: DRIFT_THEME, ...(cause === 'unreachable' ? { status: 502 } : {}) }))
    await expect(page.locator('#deploy-drift-token'), cause).toHaveCount(DRIFT.ADDS_TOKEN.includes(cause) ? 1 : 0)
  }
})

test('7.21 · (e) D3c: "Nothing changed on your site since v{n}" is a pass line, SECOND in the passes box after the major\'s, and said once — no D3a, no D3b; while the live theme is read, a running row says so and Ship it waits (the control)', async ({ page }) => {
  const { sent } = await toDrift(page, 'clean')
  const passes = wizard(page).locator('[data-check-rows] > div')
  await expect(wizard(page).locator('[data-drift-row="clean"]')).toBeVisible({ timeout: 15_000 })
  await expect(passes.nth(0)).toContainText(DW.passMajor(6))
  await expect(passes.nth(1)).toHaveAttribute('data-drift-row', 'clean')
  await expect(passes.nth(1)).toContainText(DRW.clean(2))
  await expect(passes.nth(1)).toContainText(DW.pass)
  await expect(wizard(page).locator('[data-drift-report], [data-drift-row="unverified"]')).toHaveCount(0)
  await expect(page.locator('#deploy-ship')).not.toHaveAttribute('aria-disabled', 'true')
  // said ONCE: the line's sentence occurs one time in the polite region, not merely somewhere in it
  await expect.poll(async () => (await deploySaid(page)).split(`${DRW.clean(2)}.`).length - 1).toBe(1)
  // an ordinary Ship it never carries the customer's word to overwrite — only D3a's Overwrite does (journey (b)), so the route's
  // 409 and `ship()`'s stale rest stay the control (Story 7.21's Review)
  await page.locator('#deploy-ship').focus()
  await page.keyboard.press('Enter')
  await expect.poll(() => sent.filter((b) => b.intent === 'ship').length, { timeout: 15_000 }).toBe(1)
  expect(sent.find((b) => b.intent === 'ship'), 'Ship it sends no overwrite').not.toHaveProperty('overwrite')
  // the control: a check still reading draws its running row and keeps Ship it waiting
  await page.unrouteAll({ behavior: 'ignoreErrors' })
  await toDrift(page, 'reading')
  await expect(page.locator('#deploy-drift-reading')).toHaveText(DRW.reading, { timeout: 15_000 })
  await expect(wizard(page).locator('[data-drift-row="clean"]')).toHaveCount(0)
  await expect(page.locator('#deploy-ship')).toHaveAttribute('aria-disabled', 'true')
})

test('7.21 · (f) DW-338: the Layers rename field stops at 60 characters, typed or pasted, and Save keeps the 60; a name of 61 set behind the field\'s back is refused by the rule with its sentence', async ({ page }) => {
  await open(page)
  const key = (await rows(page)).page[0]
  const long = 'A very long section name that keeps going well past the sixty character limit'
  expect(long.length).toBeGreaterThan(60)
  await rowItem(page, key, 'Rename')
  const field = page.locator('#layers-rename-name')
  // the sheet opens on its cancelling action (UX-DR14); the field is the next stop back
  await expect(page.locator('dialog[aria-labelledby="layers-rename-title"] [data-cancel]')).toBeFocused()
  await field.focus()
  await expect(field).toHaveAttribute('maxlength', '60')
  await page.keyboard.press('ControlOrMeta+a')
  await page.keyboard.insertText(long)
  await expect(field).toHaveValue(long.slice(0, 60))
  await page.keyboard.press('Enter')
  await expect(page.locator('dialog[aria-labelledby="layers-rename-title"]')).not.toHaveAttribute('open', '')
  await expect(page.locator(`[data-layer-row="${key}"]`)).toContainText(long.slice(0, 60).trim())
  // the rule is the control past the field: a name the field could never hold, set programmatically, is refused
  await rowItem(page, key, 'Rename')
  // the sheet opens a frame later and REMOUNTS the field on the row's name: wait for both, or the value set below lands on the
  // field being replaced and Enter on nothing (CI's red on the Dev push, Story 7.21's Review)
  await expect(page.locator('dialog[aria-labelledby="layers-rename-title"] [data-cancel]')).toBeFocused()
  await expect(field).toHaveValue(long.slice(0, 60).trim())
  await field.focus()
  await field.evaluate((input, value) => { input.value = value }, 'n'.repeat(61))
  await page.keyboard.press('Enter')
  await expect(page.locator('dialog[aria-labelledby="layers-rename-title"]')).toHaveAttribute('open', '')
  await expect(page.locator('dialog[aria-labelledby="layers-rename-title"]')).toContainText('Keep the name to 60 characters.')
})


/* ── Story 7.22 — artifacts, retention and pinning (FR-J7; S8e's drawer, D2a/D2b/D2c; UX-DR6, UX-DR12, R-98; DW-396) ─────────
   The drawer's read and pin are the harness's own server actions (`harnessHistory`, `harnessPin`), answered by
   `x-inflozo-harness-history`: `free` (v3 live, v2, v1), `free-full` (v1 and v2 pinned — N−1, so v3's pin is refused),
   `pro-full` (ten, nine pinned), `two-sites`, `empty`, `fail`. Pointer-free. The real list, the real cap (`pin_version`) and the
   real prune are walk step 120's and the RLS gate's. */

const RETENTION = await import(new URL('../../apps/web/lib/retention.ts', import.meta.url).href)
const HW = RETENTION.HISTORY_WORDS
const { PLANS } = await import(new URL('../../apps/web/lib/plan.ts', import.meta.url).href)
const drawer = (page) => page.locator('dialog[data-deploy-history]')
const historySaid = (page) => page.locator('[data-history-said]').innerText()
const historyRow = (page, v) => drawer(page).locator(`[data-history-row="${v}"]`)
const pinOf = (page, v) => historyRow(page, v).locator('[data-history-pin]')
/** the editor with a history at S8e's 1440 (the clock is drawn from 1366 up — `editor.tsx`, R-266), its drawer opened from the
 *  bar's clock by the keyboard, landed on its rows (or its sentence) */
async function openHistory(page, value) {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-history': value })
  await open(page)
  await page.locator('#deploy-history-open').focus()
  await page.keyboard.press('Enter')
  await expect(drawer(page)).toBeVisible()
  await expect(drawer(page).locator('[data-history-loading]')).toHaveCount(0, { timeout: 15_000 })
}
/** each server action the drawer sends, held until released — so a press's busy state can be read while it is out */
async function holdActions(page) {
  let release
  const held = new Promise((r) => { release = r })
  await page.route((url) => url.pathname.startsWith(HARNESS), async (route) => {
    if (route.request().method() === 'POST' && route.request().headers()['next-action']) await held
    return route.fallback()
  })
  return () => release()
}

test('7.22 · (a) the clock just before Ship it opens S8e\'s drawer — 420 wide at the right edge, below the bar, over a scrim — on ✕; its title, three rows newest first with v3 Live and each one\'s gscan chip, and both plans\' limit; Esc closes it and focus is back on the clock', async ({ page }) => {
  await openHistory(page, 'free')
  await expect(page.locator('#deploy-history-close'), 'the drawer opens on ✕').toBeFocused()
  await expect(page.locator('#deploy-history-open')).toHaveAccessibleName(HW.open)
  // just before Ship it in the bar
  expect(await page.locator('#deploy-history-open').evaluate((b) => b.nextElementSibling?.querySelector('#editor-ship') !== null || b.nextElementSibling?.id === 'editor-ship')).toBe(true)
  await expect(drawer(page).locator('#deploy-history-title')).toHaveText(HW.title('Pilot sections'))
  const box = await drawer(page).evaluate((d) => ({ ...d.getBoundingClientRect().toJSON(), inner: window.innerWidth, inner_h: window.innerHeight, bar: document.querySelector('header').getBoundingClientRect().bottom }))
  expect(box.width, 'S8e\'s 420').toBe(420)
  expect(box.right, 'at the right edge').toBe(box.inner)
  expect(box.top, 'below the bar').toBe(box.bar)
  expect(box.bottom).toBe(box.inner_h)
  // the rows: exactly what is kept, newest first, every one compact
  expect(await drawer(page).locator('[data-history-row]').evaluateAll((rs) => rs.map((r) => r.dataset.historyRow))).toEqual(['v3', 'v2', 'v1'])
  await expect(historyRow(page, 'v3')).toContainText(HW.live)
  await expect(historyRow(page, 'v2')).not.toContainText(HW.live)
  // the chip as drawn (`0 · 0`, hidden from a screen reader) and its counts in words (the review: "0 · 2" read aloud says nothing)
  await expect(historyRow(page, 'v3').locator('[data-history-gscan] [aria-hidden]')).toHaveText(HW.gscan(0, 0))
  await expect(historyRow(page, 'v2').locator('[data-history-gscan] [aria-hidden]')).toHaveText(HW.gscan(0, 2))
  await expect(historyRow(page, 'v2').locator('[data-history-gscan] .sr-only')).toHaveText(HW.gscanSaid(0, 2))
  await expect(historyRow(page, 'v1')).toContainText('Nov 1 · ')
  await expect(drawer(page).locator('[data-history-pinned]'), 'nothing pinned').toHaveCount(0)
  await expect(drawer(page).locator('[data-history-limit]')).toHaveText(HW.limit)
  // both plans' numbers, read from PLANS (counts are derived, never restated)
  expect(HW.limit).toContain(`Pro keeps the last ${PLANS.pro.history} versions. Free keeps the last ${PLANS.free.history}.`)
  // Tab reaches each pin from ✕, newest first
  for (const v of ['v3', 'v2', 'v1']) {
    await page.keyboard.press('Tab')
    await expect(pinOf(page, v)).toBeFocused()
    await expect(pinOf(page, v)).toHaveAccessibleName(HW.pin(Number(v.slice(1))))
  }
  await page.keyboard.press('Escape')
  await expect(drawer(page)).toHaveCount(0)
  await expect(page.locator('#deploy-history-open'), 'focus back on what opened it').toBeFocused()
  // closing and opening again asks again (a fresh read)
  await page.keyboard.press('Enter')
  await expect(drawer(page).locator('[data-history-row]')).toHaveCount(3, { timeout: 15_000 })
})

test('7.22 · (b) Space pins and unpins: the pin fills, the row takes the marigold wash and its PINNED tag; "Pinning v1…" with aria-busy and aria-disabled while it is out (R-98), every other pin waiting; each outcome said once, politely', async ({ page }) => {
  await openHistory(page, 'free')
  const pin = pinOf(page, 'v1')
  await pin.focus()
  await expect(pin).toHaveAttribute('aria-pressed', 'false')
  await expect(pin).toHaveAttribute('title', HW.pinTitle)
  const release = await holdActions(page)
  await page.keyboard.press('Space')
  await expect(pin).toHaveAccessibleName(HW.pinning(1))
  await expect(pin).toHaveAttribute('aria-busy', 'true')
  await expect(pin).toHaveAttribute('aria-disabled', 'true')
  await expect(pinOf(page, 'v2'), 'every pin waits while one is out').toHaveAttribute('aria-disabled', 'true')
  release()
  await expect(pin).toHaveAttribute('aria-pressed', 'true', { timeout: 15_000 })
  await expect(pin).toHaveAccessibleName(HW.pin(1))
  await expect(pin).not.toHaveAttribute('aria-busy', 'true')
  await expect(pin).toHaveAttribute('title', HW.unpinTitle)
  await expect(historyRow(page, 'v1')).toHaveAttribute('data-pinned', 'true')
  await expect(historyRow(page, 'v1').locator('[data-history-pinned]')).toHaveText(HW.pinnedTag)
  expect(await historyRow(page, 'v1').evaluate((r) => getComputedStyle(r).backgroundColor), 'the marigold wash').not.toBe('rgba(0, 0, 0, 0)')
  await expect.poll(() => historySaid(page)).toBe(RETENTION.pinSaid('pinned', 1))
  await expect(pin, 'focus stays on the pin').toBeFocused()
  // unpinning is never refused
  await page.keyboard.press('Space')
  await expect(pin).toHaveAttribute('aria-pressed', 'false', { timeout: 15_000 })
  await expect(historyRow(page, 'v1')).not.toHaveAttribute('data-pinned', 'true')
  await expect(historyRow(page, 'v1').locator('[data-history-pinned]')).toHaveCount(0)
  await expect.poll(() => historySaid(page)).toBe(RETENTION.pinSaid('unpinned', 1))
})

test('7.22 · (b2) a pin the server answers `gone` (pruned since the list was read) re-reads: the row leaves the list, its sentence said once, focus on ✕; a pin whose request fails leaves the pin as it was, and says so once', async ({ page }) => {
  await openHistory(page, 'free')
  await expect(drawer(page).locator('[data-history-row]')).toHaveCount(3)
  // v1 is pruned while the drawer is open: the database answers `gone`, and the re-read no longer lists it
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-history': 'gone' })
  await pinOf(page, 'v1').focus()
  await page.keyboard.press('Space')
  await expect(historyRow(page, 'v1')).toHaveCount(0, { timeout: 15_000 })
  expect(await drawer(page).locator('[data-history-row]').evaluateAll((rs) => rs.map((r) => r.dataset.historyRow))).toEqual(['v3', 'v2'])
  await expect.poll(() => historySaid(page)).toBe(RETENTION.pinSaid('gone', 1))
  await expect(page.locator('#deploy-history-close'), 'focus, whose pin left with its row, is on ✕').toBeFocused()
  // a request that fails: the pin unchanged, one sentence
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-history': 'pin-fails' })
  await pinOf(page, 'v2').focus()
  await page.keyboard.press('Space')
  await expect.poll(() => historySaid(page)).toBe(RETENTION.pinSaid('failed', 2))
  await expect(pinOf(page, 'v2')).toHaveAttribute('aria-pressed', 'false')
  await expect(pinOf(page, 'v2')).not.toHaveAttribute('aria-busy', 'true')
  await expect(historyRow(page, 'v2')).not.toHaveAttribute('data-pinned', 'true')
})

test('7.22 · (c) at N−1 the server refuses (cap): D2b opens under that pin with focus on Got it, its sentence said once, the pin unfilled; Got it — or Esc, which closes D2b and not the drawer — puts focus back on the pin; unpinning stays allowed; Pro stops at nine', async ({ page }) => {
  await openHistory(page, 'free-full')
  await expect(drawer(page).locator('[data-history-pinned]')).toHaveCount(2)
  const pin = pinOf(page, 'v3')
  await pin.focus()
  await page.keyboard.press('Space')
  const note = drawer(page).locator('[data-history-refusal]')
  await expect(note).toBeVisible({ timeout: 15_000 })
  await expect(page.locator('#history-got-it'), 'D2b opens on Got it').toBeFocused()
  await expect(page.locator('#history-got-it')).toHaveText(HW.gotIt)
  await expect(note).toContainText(HW.refusal)
  await expect(pin, 'the pin stays unfilled').toHaveAttribute('aria-pressed', 'false')
  await expect(historyRow(page, 'v3')).not.toHaveAttribute('data-pinned', 'true')
  await expect.poll(() => historySaid(page)).toBe(HW.refusal)
  // D2b sits under its own pin, inside the drawer
  const at = await page.evaluate(() => {
    const n = document.querySelector('[data-history-refusal]').getBoundingClientRect()
    const p = document.querySelector('[data-history-row="v3"] [data-history-pin]').getBoundingClientRect()
    const d = document.querySelector('dialog[data-deploy-history]').getBoundingClientRect()
    return { below: n.top >= p.bottom, right: n.right <= d.right, width: n.width }
  })
  expect(at).toEqual({ below: true, right: true, width: 296 })
  await page.keyboard.press('Enter')
  await expect(note).toHaveCount(0)
  await expect(pin, 'Got it returns focus to the pin').toBeFocused()
  // Esc closes D2b alone
  await page.keyboard.press('Space')
  await expect(page.locator('#history-got-it')).toBeFocused({ timeout: 15_000 })
  await page.keyboard.press('Escape')
  await expect(note).toHaveCount(0)
  await expect(drawer(page), 'the drawer stays').toBeVisible()
  await expect(pin).toBeFocused()
  // unpinning a pinned row is never refused
  await pinOf(page, 'v2').focus()
  await page.keyboard.press('Space')
  await expect(pinOf(page, 'v2')).toHaveAttribute('aria-pressed', 'false', { timeout: 15_000 })
  // Pro: ten rows, nine pinned — the tenth's pin is refused the same way
  await page.keyboard.press('Escape')
  await openHistory(page, 'pro-full')
  await expect(drawer(page).locator('[data-history-row]')).toHaveCount(10)
  await expect(drawer(page).locator('[data-history-pinned]')).toHaveCount(9)
  await pinOf(page, 'v10').focus()
  await page.keyboard.press('Space')
  await expect(page.locator('#history-got-it')).toBeFocused({ timeout: 15_000 })
  await expect(pinOf(page, 'v10')).toHaveAttribute('aria-pressed', 'false')
})

test('7.22 · (d) Ship it ▾ → History: the menu\'s last row, the clock\'s glyph and words, opens the same drawer on ✕; Esc puts focus back on the ▾', async ({ page }) => {
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-ship': 'shipped', 'x-inflozo-harness-history': 'free' })
  await open(page)
  const caret = page.locator('#editor-ship + button')
  await caret.focus()
  await page.keyboard.press('Enter')
  await expect(shipMenu(page)).toBeVisible()
  await expect(shipMenu(page).locator('li button').first()).toBeFocused()
  const row = shipMenu(page).locator('li button').last()
  await expect(row).toContainText(HW.open)
  await expect(row).toContainText(HW.menuCaption)
  for (let i = 0; i < 6 && !(await row.evaluate((b) => b === document.activeElement)); i++) await page.keyboard.press('ArrowDown')
  await expect(row).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(drawer(page)).toBeVisible()
  await expect(page.locator('#deploy-history-close')).toBeFocused()
  await expect(drawer(page).locator('[data-history-row]')).toHaveCount(3, { timeout: 15_000 })
  await page.keyboard.press('Escape')
  await expect(drawer(page)).toHaveCount(0)
  await expect(caret).toBeFocused()
})

test('7.22 · (e) nothing shipped: "Nothing shipped yet" and still the limit (UX-DR6); a failed read is one sentence where the rows go, said, and the limit stays; two sites list together, the other site\'s row saying where it is', async ({ page }) => {
  await openHistory(page, 'empty')
  await expect(drawer(page).locator('[data-history-empty]')).toHaveText(HW.empty)
  await expect(drawer(page).locator('[data-history-row]')).toHaveCount(0)
  await expect(drawer(page).locator('[data-history-limit]')).toHaveText(HW.limit)
  await page.keyboard.press('Escape')
  await openHistory(page, 'fail')
  await expect(drawer(page).locator('[data-history-failed]')).toHaveText(HW.readFailed)
  await expect(drawer(page).locator('[data-history-limit]')).toHaveText(HW.limit)
  await expect.poll(() => historySaid(page)).toBe(HW.readFailed)
  await page.keyboard.press('Escape')
  await openHistory(page, 'two-sites')
  expect(await drawer(page).locator('[data-history-row]').evaluateAll((rs) => rs.map((r) => r.dataset.historyRow))).toEqual(['v3', 'v2', 'v1'])
  await expect(historyRow(page, 'v2').locator('[data-history-site]')).toHaveText(HW.on('de.harness.example'))
  // two sites can each hold a v2: the pin's name carries the row's "on {host}" (the review), and a linked site's pin is the control
  await expect(pinOf(page, 'v2')).toHaveAccessibleName(`${HW.pin(2)} ${HW.on('de.harness.example')}`)
  await expect(pinOf(page, 'v3')).toHaveAccessibleName(HW.pin(3))
  await expect(historyRow(page, 'v3').locator('[data-history-site]'), 'the linked site\'s rows say nothing').toHaveCount(0)
  await expect(historyRow(page, 'v1').locator('[data-history-site]')).toHaveCount(0)
})

test('7.22 · (f) DW-396: a found drift whose live zip was too large to keep draws D3a WITHOUT its Download — Cancel focused, Overwrite and ship anyway still there; the control, `found`, draws it', async ({ page }) => {
  await toDrift(page, 'found-unkept')
  const report = wizard(page).locator('[data-drift-report]')
  await expect(report).toBeVisible({ timeout: 15_000 })
  await expect(page.locator('#deploy-drift-cancel')).toBeFocused()
  await expect(page.locator('#deploy-drift-download')).toHaveCount(0)
  await expect(page.locator('#deploy-overwrite')).toHaveAccessibleName(DRW.overwrite)
  await expect(report.locator('[data-drift-file]')).toHaveCount(5)
  // THE CONTROL, run here (the review: the title promised it): the same report from a live zip that WAS kept draws its Download
  await toDrift(page, 'found')
  await expect(wizard(page).locator('[data-drift-report]')).toBeVisible({ timeout: 15_000 })
  await expect(page.locator('#deploy-drift-download')).toHaveCount(1)
})


/* ── Story 7.23a — Roll back and Re-activate from History (FR-J9, FR-J8's D2d row; S8e `:264-347`, D2a/D2c/D2d; UX-DR12, UX-DR14,
   R-98, R-189) ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────
   The drawer's put-back is the harness's own server action (`harnessAct`), answered by `x-inflozo-harness-history`: `rollback`
   (v5 live, v4 the undo, v3, v2 pinned and v1 compact, v1 dropping a setting), `uploaded` (D2d's v3), `refused` (Ghost's check
   says no, 422), `busy` (a ship of the site under way, 409) and `elsewhere` (another site's live row). Pointer-free. The real
   put-back is `put-back.test.ts`' and walk step 121's (production + T1).
   R-291: every Roll back's confirm runs the drift check first (`harnessCheck`, by `x-inflozo-harness-check`: no header D3c's pass),
   and its Roll back waits for it, so every journey that presses that Roll back waits for the check to end (`checkEnded`). */

const { PREFLIGHT_WORDS: PFW } = await import(new URL('../../apps/web/lib/preflight.ts', import.meta.url).href)
const actOf = (page, v) => historyRow(page, v).locator('[data-history-act]')
const historyConfirm = (page) => page.locator('dialog[data-history-confirm]')
/** R-291 — the confirm's check has ended (its one region no longer reads) and its Roll back no longer waits */
const CHECK_ENDED = /^(clean|found|unverified|none|failed)$/
async function checkEnded(page) {
  await expect(historyConfirm(page).locator('[data-history-check]')).toHaveAttribute('data-history-check', CHECK_ENDED, { timeout: 15_000 })
  await expect(page.locator('#history-confirm-go')).not.toHaveAttribute('aria-disabled', 'true')
}
/** Tab from wherever focus is until `target` has it — the drawer's Tab path, walked, never jumped */
async function tabToRow(page, target, most = 20) {
  for (let i = 0; i < most && !(await target.evaluate((t) => t === document.activeElement)); i++) await page.keyboard.press('Tab')
  await expect(target).toBeFocused()
}

test('7.23a · (a) the first three rows expanded — the schematic thumbnail (aria-hidden), the Changed line, the gscan chip, the action and the pin — and the rest compact, each with its quiet Roll back; the Live row has none, the one after it the coral-outline undo; no row names a person; the clock\'s tooltip is S8e\'s and the ▾ row\'s caption S4d\'s', async ({ page }) => {
  await openHistory(page, 'rollback')
  await expect(page.locator('#deploy-history-open')).toHaveAttribute('title', HW.tooltip)
  await expect(page.locator('#deploy-history-open'), 'its name stays History').toHaveAccessibleName(HW.open)
  expect(await drawer(page).locator('[data-history-row]').evaluateAll((rs) => rs.map((r) => [r.dataset.historyRow, r.hasAttribute('data-history-expanded')]))).toEqual([
    ['v5', true], ['v4', true], ['v3', true], ['v2', false], ['v1', false],
  ])
  for (const v of ['v5', 'v4', 'v3']) {
    await expect(historyRow(page, v).locator(':scope > span[aria-hidden]'), `${v}'s thumbnail, hidden from a screen reader`).toHaveCount(1)
    await expect(historyRow(page, v).locator('[data-history-changed]')).toHaveCount(1)
  }
  await expect(historyRow(page, 'v5').locator('[data-history-changed]')).toHaveText(`${HW.changed}Hero, Footer`)
  await expect(historyRow(page, 'v3').locator('[data-history-changed]')).toHaveText(`${HW.changed}Header · ${HW.addedTemplate('404')}`)
  await expect(historyRow(page, 'v2').locator('[data-history-changed]'), 'a compact row draws no Changed line').toHaveCount(0)
  await expect(historyRow(page, 'v5')).toContainText(HW.live)
  await expect(actOf(page, 'v5'), 'the Live row has no action').toHaveCount(0)
  await expect(actOf(page, 'v4')).toHaveAccessibleName(HW.rollBackName(4))
  await expect(actOf(page, 'v4'), 'the undo is the emphasised Roll back').toHaveAttribute('data-emphasis', 'true')
  for (const v of ['v3', 'v2', 'v1']) {
    await expect(actOf(page, v)).toHaveAccessibleName(HW.rollBackName(Number(v.slice(1))))
    await expect(actOf(page, v)).not.toHaveAttribute('data-emphasis', 'true')
  }
  // the two Roll backs as drawn: coral-outline vs the quiet hairline (D2 :89, :98)
  const [loud, quiet] = await Promise.all([actOf(page, 'v4'), actOf(page, 'v3')].map((b) => b.evaluate((e) => getComputedStyle(e).borderTopColor)))
  expect(loud).not.toBe(quiet)
  // and the undo's row raised, as S8e draws it (`S8 Deploy.dc.html:308`, the `shadow-md` token); the next row is not
  const [raised, flat] = await Promise.all([historyRow(page, 'v4'), historyRow(page, 'v3')].map((r) => r.evaluate((e) => getComputedStyle(e).boxShadow)))
  expect(raised).toContain('rgba(28, 27, 26, 0.08) 0px 4px 16px 0px')
  expect(flat).not.toContain('16px')
  // R-189: the frame's "by Maya" is not drawn — nothing in the drawer names a person
  expect(await drawer(page).evaluate((d) => /\bby [A-Z]/.test(d.innerText))).toBe(false)
  // the rows' time is when Ghost accepted the version (DW-400)
  await expect(historyRow(page, 'v1').locator('[data-history-time]')).toContainText('Nov 1 · ')
  // the Tab path from ✕: each row's action before its pin, newest first
  const path = [pinOf(page, 'v5'), actOf(page, 'v4'), pinOf(page, 'v4'), actOf(page, 'v3'), pinOf(page, 'v3'), actOf(page, 'v2'), pinOf(page, 'v2'), actOf(page, 'v1'), pinOf(page, 'v1')]
  for (const stop of path) {
    await page.keyboard.press('Tab')
    await expect(stop).toBeFocused()
  }
  await page.keyboard.press('Escape')
  await expect(drawer(page)).toHaveCount(0)
  // S4d's caption on the ▾ row, the word "rollback" now true
  const caret = page.locator('#editor-ship + button')
  await caret.focus()
  await page.keyboard.press('Enter')
  await expect(shipMenu(page).locator('li button').last()).toContainText(HW.menuCaption)
  expect(HW.menuCaption).toBe('Versions, gscan reports, rollback')
})

test('7.23a · (b) Enter on a Roll back opens S8e\'s confirm on Cancel (UX-DR14): its title, its body, the version\'s chip, time and gscan chip with no by-line; Enter on Cancel closes it and changes nothing; Esc puts focus back on that Roll back', async ({ page }) => {
  await openHistory(page, 'rollback')
  await tabToRow(page, actOf(page, 'v4'))
  await page.keyboard.press('Enter')
  await expect(historyConfirm(page)).toHaveAttribute('open', '')
  await expect(historyConfirm(page).locator('[data-cancel]'), 'focus on the cancelling action').toBeFocused()
  await expect(historyConfirm(page).locator('#history-confirm-title')).toHaveText(HW.confirmTitle(4))
  await expect(historyConfirm(page).locator('#history-confirm-body')).toHaveText(HW.confirmBody(4, 5, []))
  expect(HW.confirmBody(4, 5, [])).toBe('Your live site switches to v4 instantly. v5 stays in history — nothing is lost.')
  const summary = historyConfirm(page).locator('[data-history-confirm-row]')
  await expect(summary).toContainText('v4')
  await expect(summary).toContainText('Nov 4 · ')
  await expect(summary.locator('[data-history-gscan] [aria-hidden]')).toHaveText(HW.gscan(0, 0))
  await expect(historyConfirm(page).locator('[data-history-drops]'), 'Ghost forgets nothing here').toHaveCount(0)
  // Enter on Cancel: closed, nothing sent, nothing said
  await page.keyboard.press('Enter')
  await expect(historyConfirm(page)).not.toHaveAttribute('open', '')
  await expect(actOf(page, 'v4')).toBeFocused()
  expect(await historySaid(page)).toBe('')
  // again, and Esc: the confirm alone closes — the drawer stays — and focus is back on the Roll back that opened it
  await page.keyboard.press('Enter')
  await expect(historyConfirm(page).locator('[data-cancel]')).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(historyConfirm(page)).not.toHaveAttribute('open', '')
  await expect(drawer(page)).toBeVisible()
  await expect(actOf(page, 'v4')).toBeFocused()
  // a compact row's quiet Roll back opens the same confirm
  await tabToRow(page, actOf(page, 'v2'))
  await page.keyboard.press('Enter')
  await expect(historyConfirm(page).locator('#history-confirm-title')).toHaveText(HW.confirmTitle(2))
  await page.keyboard.press('Escape')
  await expect(actOf(page, 'v2')).toBeFocused()
  // closed by Cancel and pressed again AT ONCE, it opens again: the close's own event is queued, so the second press can land
  // before it (seen once in three runs of this journey before the drawer counted its openings)
  for (let i = 0; i < 5; i++) {
    await page.keyboard.press('Enter')
    await expect(historyConfirm(page).locator('[data-cancel]')).toBeFocused()
    await page.keyboard.press('Enter')
    await page.keyboard.press('Enter')
    await expect(historyConfirm(page).locator('[data-cancel]'), `reopened at once (${i + 1})`).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(actOf(page, 'v2')).toBeFocused()
  }
})

test('7.23a · (c) Roll back confirmed: "Rolling back…" with aria-busy and aria-disabled while it is out (R-98), Esc and Cancel doing nothing; then the confirm closes, the outcome is said once, the list is read again and focus is on ✕', async ({ page }) => {
  await openHistory(page, 'rollback')
  await tabToRow(page, actOf(page, 'v4'))
  await page.keyboard.press('Enter')
  await expect(historyConfirm(page).locator('[data-cancel]')).toBeFocused()
  await checkEnded(page)
  const release = await holdActions(page)
  await page.keyboard.press('Tab')
  const go = page.locator('#history-confirm-go')
  await expect(go).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(go).toHaveAccessibleName(HW.rollingBack)
  await expect(go).toHaveAttribute('aria-busy', 'true')
  await expect(go).toHaveAttribute('aria-disabled', 'true')
  await expect(historyConfirm(page)).toHaveAttribute('data-unstoppable', 'true')
  await expect(drawer(page)).toHaveAttribute('data-unstoppable', 'true')
  await expect(pinOf(page, 'v1'), 'every pin waits').toHaveAttribute('aria-disabled', 'true')
  // once it starts, it finishes: Esc twice and Cancel change nothing
  await page.keyboard.press('Escape')
  await page.keyboard.press('Escape')
  await expect(historyConfirm(page)).toHaveAttribute('open', '')
  await page.keyboard.press('Shift+Tab')
  await expect(historyConfirm(page).locator('[data-cancel]')).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(historyConfirm(page)).toHaveAttribute('open', '')
  release()
  await expect(historyConfirm(page)).not.toHaveAttribute('open', '', { timeout: 15_000 })
  await expect(page.locator('#deploy-history-close')).toBeFocused({ timeout: 15_000 })
  await expect.poll(() => historySaid(page)).toBe(RETENTION.actSaid({ kind: 'live' }, 4, 'harness.example'))
  expect(RETENTION.actSaid({ kind: 'live' }, 4, 'harness.example')).toBe('v4 is live on harness.example.')
  await expect(drawer(page).locator('[data-history-row]')).toHaveCount(5)
  await expect(drawer(page)).not.toHaveAttribute('data-unstoppable', 'true')
})

test('7.23a · (d) D2d\'s row: "Uploaded, not live" in sky, the wizard\'s own line, no Live badge anywhere, and the coral Re-activate — one press, "Activating…" with aria-busy while it is out, then said once and focus on ✕; no confirm', async ({ page }) => {
  await openHistory(page, 'uploaded')
  const v3 = historyRow(page, 'v3')
  await expect(v3).toHaveAttribute('data-history-uploaded', 'true')
  await expect(v3.locator('[data-history-uploaded-chip]')).toHaveText(HW.uploadedChip)
  await expect(v3.locator('[data-history-line]')).toHaveText(HW.notLive)
  await expect(drawer(page), 'nothing is live').not.toContainText(HW.live)
  expect(await v3.evaluate((r) => getComputedStyle(r).borderTopColor), 'the sky border (D2 :194)').toBe('rgb(212, 224, 250)')
  const button = actOf(page, 'v3')
  await expect(button).toHaveAccessibleName(HW.reactivateName(3))
  await expect(actOf(page, 'v2'), 'the others are Roll backs').toHaveAccessibleName(HW.rollBackName(2))
  await tabToRow(page, button)
  const release = await holdActions(page)
  await page.keyboard.press('Enter')
  await expect(button).toHaveAccessibleName(HW.activating)
  await expect(button).toHaveAttribute('aria-busy', 'true')
  await expect(actOf(page, 'v2'), 'every action waits').toHaveAttribute('aria-disabled', 'true')
  await expect(historyConfirm(page), 'Re-activate asks nothing').not.toHaveAttribute('open', '')
  // once it starts, it finishes (S8c's rule): Esc twice changes nothing — the drawer stays, and R-192's sweep passes it by
  await page.keyboard.press('Escape')
  await page.keyboard.press('Escape')
  await expect(drawer(page)).toHaveAttribute('open', '')
  await expect(drawer(page)).toHaveAttribute('data-unstoppable', 'true')
  release()
  await expect(page.locator('#deploy-history-close')).toBeFocused({ timeout: 15_000 })
  await expect.poll(() => historySaid(page)).toBe('v3 is live on harness.example.')
  await expect(drawer(page).locator('[data-history-note]:not(:empty)'), 'said once — in the drawer\'s region, not under a row').toHaveCount(0)
})

test('7.23a · (e) refusals, each said under its row: Ghost\'s own check refusing a Roll back (its detail in mono, focus back on that Roll back, nothing said in the drawer\'s region); `busy` (a ship of the site under way); another site\'s row drawing no Roll back at all', async ({ page }) => {
  await openHistory(page, 'refused')
  await tabToRow(page, actOf(page, 'v1'))
  await page.keyboard.press('Enter')
  await checkEnded(page)
  await page.keyboard.press('Tab')
  await page.keyboard.press('Enter')
  await expect(historyConfirm(page)).not.toHaveAttribute('open', '', { timeout: 15_000 })
  const note = drawer(page).locator('[data-history-note]').filter({ hasText: HW.ghostRefused(1) })
  await expect(note).toHaveCount(1)
  await expect(note).toHaveAttribute('role', 'status')
  await expect(note.locator('[data-history-detail]')).toContainText('Missing template index.hbs')
  expect(await note.locator('[data-history-detail]').evaluate((e) => getComputedStyle(e).fontFamily)).toMatch(/mono/i)
  await expect(historyRow(page, 'v1').locator('[data-history-note]'), 'under its own row').toContainText(HW.ghostRefused(1))
  await expect(actOf(page, 'v1')).toBeFocused()
  expect(await historySaid(page), 'said once — in its own line, not again in the drawer\'s region').toBe('')
  await expect(historyRow(page, 'v5'), 'the list unchanged: v5 still live').toContainText(HW.live)
  await page.keyboard.press('Escape')
  await expect(drawer(page)).toHaveCount(0)

  await openHistory(page, 'busy')
  await tabToRow(page, actOf(page, 'v4'))
  await page.keyboard.press('Enter')
  await checkEnded(page)
  await page.keyboard.press('Tab')
  await page.keyboard.press('Enter')
  await expect(historyRow(page, 'v4').locator('[data-history-note]')).toHaveText(HW.refused.busy('harness.example'), { timeout: 15_000 })
  await expect(actOf(page, 'v4')).toBeFocused()
  await page.keyboard.press('Escape')

  await openHistory(page, 'elsewhere')
  await expect(historyRow(page, 'v2').locator('[data-history-site]')).toHaveText(HW.on('de.harness.example'))
  await expect(actOf(page, 'v2'), 'another site\'s row: "on {host}", its pin, no Roll back').toHaveCount(0)
  await expect(pinOf(page, 'v2')).toHaveCount(1)
  await expect(actOf(page, 'v1'), 'the control: the linked site\'s older row has its Roll back').toHaveCount(1)
  await expect(actOf(page, 'v3'), 'and the linked site\'s Live row none').toHaveCount(0)
})

test('7.23a · (f) Ghost will forget a setting: the confirm adds Pre-flight\'s own marigold block — "Ghost will forget 1 setting on {host}", the setting by Ghost\'s name, Pre-flight\'s body — and its own body stops at "stays in history."; the control, v4\'s, draws none', async ({ page }) => {
  await openHistory(page, 'rollback')
  await tabToRow(page, actOf(page, 'v1'))
  await page.keyboard.press('Enter')
  await expect(historyConfirm(page).locator('[data-cancel]')).toBeFocused()
  const drops = historyConfirm(page).locator('[data-history-drops]')
  await expect(drops).toContainText(PFW.dropped(1, 'harness.example'))
  await expect(drops).toContainText(PFW.droppedBody)
  await expect(drops.locator('li')).toHaveText(['Accent label'])
  await expect(historyConfirm(page).locator('#history-confirm-body')).toHaveText(HW.confirmBody(1, 5, ['Accent label']))
  expect(HW.confirmBody(1, 5, ['Accent label'])).toBe('Your live site switches to v1 instantly. v5 stays in history.')
  await page.keyboard.press('Escape')
  await tabToRow(page, actOf(page, 'v4'))
  await page.keyboard.press('Enter')
  await expect(historyConfirm(page).locator('[data-history-drops]')).toHaveCount(0)
  await expect(historyConfirm(page).locator('#history-confirm-body')).toHaveText(HW.confirmBody(4, 5, []))
})

/** a confirm opened through the keyboard: Tab to the row's Roll back, Enter (the confirm opens on Cancel), and its check ended */
async function openConfirmByKeys(page, v) {
  await tabToRow(page, actOf(page, v))
  await page.keyboard.press('Enter')
  await expect(historyConfirm(page).locator('[data-cancel]')).toBeFocused()
  await checkEnded(page)
}
/** a put-back pressed through the keyboard: the confirm opened (`openConfirmByKeys`), then Tab, Enter */
async function rollBackByKeys(page, v) {
  await openConfirmByKeys(page, v)
  await page.keyboard.press('Tab')
  await expect(page.locator('#history-confirm-go')).toBeFocused()
  await page.keyboard.press('Enter')
}

test('7.23a · (g) gone (404): a version pruned since the drawer read it — the confirm closes, the list is read again and the row is absent, its sentence said once, focus on ✕', async ({ page }) => {
  await openHistory(page, 'rollback')
  await openConfirmByKeys(page, 'v4')
  // v4 is pruned while the confirm is open: the server answers 404, and the re-read no longer lists it
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-history': 'rollback-gone' })
  await page.keyboard.press('Tab')
  await page.keyboard.press('Enter')
  await expect(historyConfirm(page)).not.toHaveAttribute('open', '', { timeout: 15_000 })
  await expect(historyRow(page, 'v4'), 'the re-read drops the row').toHaveCount(0, { timeout: 15_000 })
  await expect(drawer(page).locator('[data-history-row]')).toHaveCount(4)
  await expect.poll(() => historySaid(page)).toBe(HW.said.gone(4))
  await expect(page.locator('#deploy-history-close')).toBeFocused()
  await expect(drawer(page).locator('[data-history-note]:not(:empty)'), 'said once — in the drawer\'s region, not under a row').toHaveCount(0)
})

test('7.23a · (h) reading along (R-192): while another session holds the lock the editor is read-only (the control: Add section is disabled), yet Roll back and Re-activate WORK — confirmed and acted there, each outcome said', async ({ page }) => {
  // `openHistory` sets the history header alone, so this window opens its own way, with both headers
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-lock': 'reader', 'x-inflozo-harness-history': 'rollback' })
  await open(page)
  await page.locator('#deploy-history-open').focus()
  await page.keyboard.press('Enter')
  await expect(drawer(page).locator('[data-history-row]')).toHaveCount(5, { timeout: 15_000 })
  await expect(page.locator('#editor-lock-bar')).toBeVisible()
  await expect(page.locator('#editor-add-section'), 'the control: an editing control is disabled reading along').toBeDisabled()
  await expect(actOf(page, 'v4')).not.toHaveAttribute('aria-disabled', 'true')
  await rollBackByKeys(page, 'v4')
  await expect(page.locator('#deploy-history-close')).toBeFocused({ timeout: 15_000 })
  await expect.poll(() => historySaid(page)).toBe('v4 is live on harness.example.')
  await page.keyboard.press('Escape')
  await expect(drawer(page)).toHaveCount(0)
  // Re-activate, reading along
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-lock': 'reader', 'x-inflozo-harness-history': 'uploaded' })
  await page.locator('#deploy-history-open').focus()
  await page.keyboard.press('Enter')
  await expect(drawer(page).locator('[data-history-row]')).toHaveCount(3, { timeout: 15_000 })
  await expect(page.locator('#editor-add-section')).toBeDisabled()
  await tabToRow(page, actOf(page, 'v3'))
  await page.keyboard.press('Enter')
  await expect(page.locator('#deploy-history-close')).toBeFocused({ timeout: 15_000 })
  await expect.poll(() => historySaid(page)).toBe('v3 is live on harness.example.')
})

test('7.23a · (i) the request fails (the network drops it): its fate unknown, the list is read again; the row unchanged, one sentence under it, focus back on its Roll back; nothing said in the drawer\'s region', async ({ page }) => {
  // the put-back's own request — a server action whose arguments carry v4's id — never arrives
  const v4 = '00000000-0000-4000-8000-000000072204'
  // each history read answered — the harness's read is a server action, and only its answer carries `liveVersion` — and how many
  // had been when the put-back failed (opening reads once, or twice under `next dev`'s StrictMode: never a number written here)
  let reads = 0
  let atFailure = null
  await onActionAnswer(page, (text) => {
    if (text.includes('"liveVersion"')) reads++
  })
  // the drop itself, never an answer Chromium calls aborted (`onActionAnswer`): the confirm's check carries v4's id too
  page.on('requestfailed', (r) => {
    if ((r.postData() ?? '').includes(v4) && r.failure()?.errorText === 'net::ERR_CONNECTION_RESET') atFailure = reads
  })
  await openHistory(page, 'rollback')
  await expect.poll(() => reads, 'the drawer read its list, opening').toBeGreaterThan(0)
  // R-291: the confirm's check carries v4's id too — so the drop is armed once it has ended, for the put-back alone
  await openConfirmByKeys(page, 'v4')
  await page.route((url) => url.pathname.startsWith(HARNESS), (route) => {
    const r = route.request()
    return r.method() === 'POST' && r.headers()['next-action'] && (r.postData() ?? '').includes(v4) ? route.abort('connectionreset') : route.fallback()
  })
  await page.keyboard.press('Tab')
  await expect(page.locator('#history-confirm-go')).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(historyConfirm(page)).not.toHaveAttribute('open', '', { timeout: 15_000 })
  await expect(historyRow(page, 'v4').locator('[data-history-note]')).toHaveText(HW.actFailed(4))
  await expect.poll(() => atFailure, 'the put-back\'s request failed').not.toBeNull()
  await expect.poll(() => reads, 'a request whose fate is unknown reads the list again, once (a timeout may have landed)').toBe(atFailure + 1)
  await expect(actOf(page, 'v4')).toBeFocused()
  await expect(historyRow(page, 'v5'), 'the list unchanged: v5 still live').toContainText(HW.live)
  await expect(drawer(page).locator('[data-history-row]')).toHaveCount(5)
  await expect(actOf(page, 'v4')).not.toHaveAttribute('aria-busy', 'true')
  expect(await historySaid(page)).toBe('')
})

test('7.23a · (j) the lock lost mid-request (R-192\'s sweep): with the put-back out, another session takes the lock — the bar goes up, yet the confirm and the drawer stay (`data-unstoppable`); released, the outcome is said and focus is on ✕', async ({ page }) => {
  // DW-241's lock route: the holder's own row, then taken over by another session at the next generation
  let taken = false
  const row = (holder, generation) => ({ holderSessionId: holder, generation, unsyncedEdits: 0, ageMs: 0, nudgeRequestedBy: null, nudgeAgeMs: null, request: null })
  await page.route('**/lock', (route) => {
    const { session } = JSON.parse(route.request().postData() ?? '{}')
    return route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(taken ? { row: row('another-session', 2), held: false, won: false } : { row: row(session, 1), held: true, won: true }),
    })
  })
  await openHistory(page, 'rollback')
  // held first, confirmed by the server: a session that never held cannot be taken from
  await expect.poll(() => page.evaluate(() => document.getElementById('editor-lock-bar') === null)).toBe(true)
  await openConfirmByKeys(page, 'v4')
  const release = await holdActions(page)
  await page.keyboard.press('Tab')
  await page.keyboard.press('Enter')
  await expect(page.locator('#history-confirm-go')).toHaveAttribute('aria-busy', 'true')
  taken = true
  await page.evaluate((id) => new BroadcastChannel(`inflozo-lock-${id}`).postMessage('took-over'), HARNESS_PROJECT_ID)
  await expect(page.locator('#editor-lock-bar'), 'the lock is lost: the bar is up').toBeVisible()
  // the sweep ran (the bar is up) and passed both by
  await expect(historyConfirm(page)).toHaveAttribute('open', '')
  await expect(drawer(page)).toHaveAttribute('open', '')
  release()
  await expect(historyConfirm(page)).not.toHaveAttribute('open', '', { timeout: 15_000 })
  await expect.poll(() => historySaid(page)).toBe('v4 is live on harness.example.')
  await expect(page.locator('#deploy-history-close')).toBeFocused()
})

test('7.23a · (k) nothing live on the site: the confirm\'s body is the switch alone — "Your live site switches to v{n} instantly." — with no "stays in history"', async ({ page }) => {
  await openHistory(page, 'uploaded')
  await expect(drawer(page), 'nothing is live').not.toContainText(HW.live)
  await tabToRow(page, actOf(page, 'v2'))
  await page.keyboard.press('Enter')
  await expect(historyConfirm(page).locator('[data-cancel]')).toBeFocused()
  await expect(historyConfirm(page).locator('#history-confirm-body')).toHaveText('Your live site switches to v2 instantly.')
  expect(HW.confirmBody(2, null, [])).toBe('Your live site switches to v2 instantly.')
  await expect(historyConfirm(page).locator('[data-history-drops]')).toHaveCount(0)
})

test('7.23a · (l) disconnected (409): the linked site is disconnected — "Reconnect {host} in Sites to roll back." under the row, focus back on its Roll back, the list unchanged', async ({ page }) => {
  await openHistory(page, 'disconnected')
  await rollBackByKeys(page, 'v4')
  await expect(historyRow(page, 'v4').locator('[data-history-note]')).toHaveText(HW.refused.disconnected('harness.example'), { timeout: 15_000 })
  expect(HW.refused.disconnected('harness.example')).toBe('Reconnect harness.example in Sites to roll back.')
  await expect(actOf(page, 'v4')).toBeFocused()
  await expect(historyRow(page, 'v5')).toContainText(HW.live)
  expect(await historySaid(page)).toBe('')
})

/* ── R-291 — the drift check before a Roll back (FR-J16, the owner's "Check first, in this story"): the confirm opens on Cancel
   and sends the check at once, answered by the harness's `harnessCheck` through `x-inflozo-harness-check` — no header D3c's pass
   since the list's newest accepted version (v5 in `rollback`), `found` / `found-unkept` D3a's record (two of Inflozo's files
   changed, one the site added), `unverified` D3b's `role`, `none` nothing to compare, `fail` a request that failed, `busy` and
   `gone` the put-back's own refusals answered first. Drawn in the confirm's one `role="status"` region in D3's own rows and words.
   Pointer-free. The real check is `put-back.test.ts`' and walk step 121's. */

const checkRegion = (page) => historyConfirm(page).locator('[data-history-check]')
/** the history drawer opened with the check's header beside the history one (`openHistory` sets the history header alone) */
async function openHistoryChecked(page, history, check) {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-history': history, 'x-inflozo-harness-check': check })
  await open(page)
  await page.locator('#deploy-history-open').focus()
  await page.keyboard.press('Enter')
  await expect(drawer(page)).toBeVisible()
  await expect(drawer(page).locator('[data-history-loading]')).toHaveCount(0, { timeout: 15_000 })
}

test('7.23a · (m) R-291: the confirm opens on Cancel and the check starts at once — D3\'s running row "Comparing with your live theme…" in the confirm\'s one status region, its Roll back aria-disabled (not busy, its name unchanged) and a press of it doing nothing; then D3c\'s pass "since v5", the Roll back live, focus still on Cancel — and the Roll back confirms as before', async ({ page }) => {
  await openHistory(page, 'rollback')
  await tabToRow(page, actOf(page, 'v4'))
  const release = await holdActions(page)
  await page.keyboard.press('Enter')
  await expect(historyConfirm(page).locator('[data-cancel]'), 'still opened on Cancel (UX-DR14)').toBeFocused()
  const region = checkRegion(page)
  await expect(region).toHaveAttribute('role', 'status')
  await expect(region).toHaveAttribute('data-history-check', 'reading')
  await expect(region).toHaveText(DRW.reading)
  expect(DRW.reading).toBe('Comparing with your live theme…')
  const go = page.locator('#history-confirm-go')
  await expect(go, 'the check is busy, not the Roll back').toHaveAttribute('aria-disabled', 'true')
  await expect(go).not.toHaveAttribute('aria-busy', 'true')
  await expect(go).toHaveAccessibleName(HW.rollBack)
  // pressed while the check reads: nothing happens — no "Rolling back…", the confirm stays, still reading
  await page.keyboard.press('Tab')
  await expect(go).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(go).toHaveAccessibleName(HW.rollBack)
  await expect(region).toHaveAttribute('data-history-check', 'reading')
  await expect(historyConfirm(page)).toHaveAttribute('open', '')
  await page.keyboard.press('Shift+Tab')
  await expect(historyConfirm(page).locator('[data-cancel]')).toBeFocused()
  release()
  await expect(region).toHaveAttribute('data-history-check', 'clean', { timeout: 15_000 })
  await expect(region.locator('[data-drift-row="clean"]')).toContainText(DRW.clean(5))
  expect(DRW.clean(5)).toBe('Nothing changed on your site since v5')
  await expect(go).not.toHaveAttribute('aria-disabled', 'true')
  // focus stays on Cancel as the check lands — and after it, frame after frame
  for (let i = 0; i < 20; i++) {
    await expect(historyConfirm(page).locator('[data-cancel]'), 'focus stays on Cancel as the check lands').toBeFocused({ timeout: 0 })
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(r)))
  }
  expect(await historySaid(page), 'the check says nothing in the drawer\'s region').toBe('')
  // and the Roll back confirms as it always did
  await page.keyboard.press('Tab')
  await page.keyboard.press('Enter')
  await expect(page.locator('#deploy-history-close')).toBeFocused({ timeout: 15_000 })
  await expect.poll(() => historySaid(page)).toBe('v4 is live on harness.example.')
})

test('7.23a · (n) R-291: something changed on the site — D3a\'s block between the summary row and the dropped settings (D3\'s own order): the warning row and its chip, the groups with each file\'s label and mono path, the foot said of a Roll back, and "Download the live theme first" to the check\'s own copy; Tab from Cancel reaches the Roll back, Shift+Tab the Download; the Roll back still confirms; unkept, no Download', async ({ page }) => {
  await openHistoryChecked(page, 'rollback', 'found')
  await openConfirmByKeys(page, 'v1')
  const region = checkRegion(page)
  await expect(region).toHaveAttribute('data-history-check', 'found')
  const block = region.locator('[data-drift-row="found"]')
  await expect(block).toContainText(DRW.row)
  await expect(block.locator('[data-drift-chip]')).toHaveText(DRW.chip(3))
  expect(DRW.chip(3)).toBe('3 files differ')
  await expect(block.locator('[data-drift-group]')).toHaveCount(2)
  await expect(block.locator('[data-drift-group="changed"] [data-drift-label]')).toHaveText(['Hero', 'Home'])
  await expect(block.locator('[data-drift-group="changed"]')).toContainText(DRW.groups.changed, { ignoreCase: true })
  await expect(block.locator('[data-drift-group="added"] [data-drift-label]')).toHaveText([DRW.labels.addedTemplate])
  await expect(block.locator('[data-drift-file="home.hbs"]')).toContainText('home.hbs')
  expect(await block.locator('[data-drift-file="home.hbs"] .font-mono').evaluate((e) => getComputedStyle(e).fontFamily)).toMatch(/mono/i)
  await expect(region.locator('[data-drift-foot]')).toHaveText(HW.checkFoot(3, 1))
  expect(HW.checkFoot(3, 1)).toBe("Rolling back replaces all three with v1's. Take a copy of the live theme first if you want to keep those edits.")
  const download = region.locator('#history-drift-download')
  // RE-EXPECTED by Story 7.23b (DW-391): the Download carries its "Preparing…" (R-98) as `BusyLabel` does — hidden until it is out,
  // so its NAME is the words (7.21's own reading of D3a's)
  await expect(download).toHaveAccessibleName(DRW.download)
  await expect(download).toHaveAttribute('href', `/app${DRIFT.historyLiveDownloadPath(HARNESS_PROJECT_ID, DRIFT_THEME)}`)
  // D3's order: the summary row, the check, then Pre-flight's dropped settings (v1 drops one)
  const order = await historyConfirm(page).evaluate((c) => [...c.querySelectorAll('[data-history-confirm-row], [data-history-check], [data-history-drops]')].map((e) => [...e.attributes].map((a) => a.name).find((n) => n.startsWith('data-history-'))))
  expect(order).toEqual(['data-history-confirm-row', 'data-history-check', 'data-history-drops'])
  // the Roll back stays allowed (R-291): Tab from Cancel to it; the Download is reachable behind Cancel
  const go = page.locator('#history-confirm-go')
  await expect(go).not.toHaveAttribute('aria-disabled', 'true')
  await page.keyboard.press('Shift+Tab')
  await expect(download).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(historyConfirm(page).locator('[data-cancel]')).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(go).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.locator('#deploy-history-close')).toBeFocused({ timeout: 15_000 })
  await expect.poll(() => historySaid(page)).toBe('v1 is live on harness.example.')
  await page.keyboard.press('Escape')
  await expect(drawer(page)).toHaveCount(0)
  // past the store's size the live zip was not kept (DW-396): the same block, no Download — and the Roll back still allowed
  await openHistoryChecked(page, 'rollback', 'found-unkept')
  await openConfirmByKeys(page, 'v4')
  await expect(checkRegion(page)).toHaveAttribute('data-history-check', 'found')
  await expect(checkRegion(page).locator('[data-drift-foot]')).toHaveText(HW.checkFoot(3, 4))
  await expect(checkRegion(page).locator('#history-drift-download')).toHaveCount(0)
  await expect(page.locator('#history-confirm-go')).not.toHaveAttribute('aria-disabled', 'true')
})

test('7.23a · (o) R-291: the check could not run — D3b\'s sky row, "Couldn\'t check whether your live theme changed." and the cause\'s sentence alone (never Ship it\'s "Shipping anyway."), no Add token; its request failing is D3b\'s unreachable for the row\'s host; each time the Roll back is allowed and works', async ({ page }) => {
  await openHistoryChecked(page, 'rollback', 'unverified')
  await openConfirmByKeys(page, 'v4')
  const region = checkRegion(page)
  await expect(region).toHaveAttribute('data-history-check', 'unverified')
  const row = region.locator('[data-drift-row="unverified"]')
  await expect(row).toHaveAttribute('data-drift-cause', 'role')
  await expect(row).toContainText(DRW.unverified)
  await expect(row).toContainText(DRW.causes.role)
  await expect(row).not.toContainText(DRW.anyway)
  await expect(region.locator('button, a'), 'no Add token here').toHaveCount(0)
  await page.keyboard.press('Tab')
  await page.keyboard.press('Enter')
  await expect(page.locator('#deploy-history-close')).toBeFocused({ timeout: 15_000 })
  await expect.poll(() => historySaid(page)).toBe('v4 is live on harness.example.')
  await page.keyboard.press('Escape')
  await expect(drawer(page)).toHaveCount(0)

  await openHistoryChecked(page, 'rollback', 'fail')
  await openConfirmByKeys(page, 'v3')
  await expect(checkRegion(page)).toHaveAttribute('data-history-check', 'failed')
  const failed = checkRegion(page).locator('[data-drift-row="unverified"]')
  await expect(failed).toHaveAttribute('data-drift-cause', 'unreachable')
  await expect(failed).toContainText(DRW.unverified)
  await expect(failed).toContainText(DRW.causes.unreachable('harness.example'))
  expect(DRW.causes.unreachable('harness.example')).toBe("harness.example didn't hand over the live theme.")
  await page.keyboard.press('Tab')
  await page.keyboard.press('Enter')
  await expect(page.locator('#deploy-history-close')).toBeFocused({ timeout: 15_000 })
  await expect.poll(() => historySaid(page)).toBe('v3 is live on harness.example.')
})

test('7.23a · (p) R-291: nothing to compare (no two manifests, FR-J16) — nothing is drawn, and the Roll back is allowed', async ({ page }) => {
  await openHistoryChecked(page, 'rollback', 'none')
  await openConfirmByKeys(page, 'v4')
  const region = checkRegion(page)
  await expect(region).toHaveAttribute('data-history-check', 'none')
  await expect(region).toBeEmpty()
  await expect(region).toBeHidden()
  await expect(historyConfirm(page).locator('[data-drift-row]')).toHaveCount(0)
  await expect(page.locator('#history-confirm-go')).not.toHaveAttribute('aria-disabled', 'true')
})

test('7.23a · (q) R-291: a read is cancellable — Cancel and Esc close the confirm while its check reads; and an answer that lands for an opening since closed is dropped, never drawn in the opening that followed', async ({ page }) => {
  const v4 = '00000000-0000-4000-8000-000000072204'
  await openHistoryChecked(page, 'rollback', 'found')
  await tabToRow(page, actOf(page, 'v4'))
  // the first two checks of v4 are held, each until released; the first answers `found`
  const held = []
  await page.route((url) => url.pathname.startsWith(HARNESS), async (route) => {
    const r = route.request()
    if (held.length < 2 && r.method() === 'POST' && r.headers()['next-action'] && (r.postData() ?? '').includes(v4)) {
      let release
      const gate = new Promise((done) => { release = done })
      held.push({ request: r, release })
      await gate
    }
    return route.fallback()
  })
  await page.keyboard.press('Enter')
  await expect(checkRegion(page)).toHaveAttribute('data-history-check', 'reading')
  await expect(historyConfirm(page).locator('[data-cancel]')).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(historyConfirm(page), 'Cancel closes it while it reads').not.toHaveAttribute('open', '')
  await expect(actOf(page, 'v4')).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(checkRegion(page)).toHaveAttribute('data-history-check', 'reading')
  await page.keyboard.press('Escape')
  await expect(historyConfirm(page), 'Esc closes it while it reads').not.toHaveAttribute('open', '')
  await expect(actOf(page, 'v4')).toBeFocused()
  // opened a third time, with nothing changed on the site; then the first check — long closed — answers `found`
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-history': 'rollback', 'x-inflozo-harness-check': 'clean' })
  await page.keyboard.press('Enter')
  await expect(historyConfirm(page).locator('[data-cancel]')).toBeFocused()
  await expect.poll(() => held.length).toBeGreaterThan(0)
  held[0].release()
  await held[0].request.response()
  for (let i = 0; i < 20; i++) {
    expect(await checkRegion(page).getAttribute('data-history-check'), 'the late answer is dropped').not.toBe('found')
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(r)))
  }
  await expect(historyConfirm(page).locator('[data-drift-row="found"]')).toHaveCount(0)
  await expect.poll(() => held.length, 'the second opening\'s check, held in its turn').toBe(2)
  held[1].release()
  await expect(checkRegion(page)).toHaveAttribute('data-history-check', 'clean', { timeout: 15_000 })
  await expect(page.locator('#history-confirm-go')).not.toHaveAttribute('aria-disabled', 'true')
})

test('7.23a · (r) R-291: a check REFUSED is the put-back\'s own refusal — `busy` (409) closes the confirm and is said under the row, focus back on its Roll back, nothing in the drawer\'s region; `gone` (404) closes it, reads the list again without the row, says so once and puts focus on ✕', async ({ page }) => {
  await openHistoryChecked(page, 'rollback', 'busy')
  await tabToRow(page, actOf(page, 'v4'))
  await page.keyboard.press('Enter')
  await expect(historyConfirm(page)).not.toHaveAttribute('open', '', { timeout: 15_000 })
  await expect(historyRow(page, 'v4').locator('[data-history-note]')).toHaveText(HW.refused.busy('harness.example'))
  await expect(actOf(page, 'v4')).toBeFocused()
  expect(await historySaid(page)).toBe('')
  await page.keyboard.press('Escape')
  await expect(drawer(page)).toHaveCount(0)

  await openHistoryChecked(page, 'rollback', 'clean')
  await tabToRow(page, actOf(page, 'v4'))
  // v4 pruned since the drawer read it: the check answers 404 and the re-read no longer lists it
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-history': 'rollback-gone', 'x-inflozo-harness-check': 'gone' })
  await page.keyboard.press('Enter')
  await expect(historyRow(page, 'v4'), 'the re-read drops the row').toHaveCount(0, { timeout: 15_000 })
  await expect(historyConfirm(page)).not.toHaveAttribute('open', '')
  await expect.poll(() => historySaid(page)).toBe(HW.said.gone(4))
  await expect(page.locator('#deploy-history-close')).toBeFocused()
  await expect(drawer(page).locator('[data-history-note]:not(:empty)')).toHaveCount(0)
})

/* ── Story 7.23b — Restore original (FR-J13's safety net; D2a's original-theme row `:58-71` and its rule `:73`; R-292; DW-389;
   DW-391; UX-DR12, R-98) ──────────────────────────────────────────────────────────────────────────────────────────────────────
   The row is the harness's own read (`harnessHistory`), by `x-inflozo-harness-history`: `original` (the linked site's saved
   `casper 5.9.4` over v2 live and v1), `original-restored` (the same after a restore: v2 D2d's row, nothing live — a journey switches
   to it while the press is held, so the re-read draws it), `original-unversioned` and `original-empty`. Restore original's answer is
   `harnessRestore`'s, by `x-inflozo-harness-restore` (no header: live). DW-391's four Downloads are followed against `fakeSigned`.
   Pointer-free. The real restore is `put-back.test.ts`' and walk step 122's (production + T1). */

const SIGNED = await import(new URL('../../apps/web/lib/signed-download.ts', import.meta.url).href)
const SGW = SIGNED.SIGNED_WORDS
const originalRow = (page) => drawer(page).locator('[data-history-original]')
const restoreButton = (page) => page.locator('#history-restore')
const ORIGINAL_ID = '00000000-0000-4000-8000-000000000723'
/** the drawer opened with the restore's header beside the history one */
async function openOriginal(page, history, restore) {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-history': history, ...(restore === undefined ? {} : { 'x-inflozo-harness-restore': restore }) })
  await open(page)
  await page.locator('#deploy-history-open').focus()
  await page.keyboard.press('Enter')
  await expect(drawer(page)).toBeVisible()
  await expect(drawer(page).locator('[data-history-loading]')).toHaveCount(0, { timeout: 15_000 })
}
/** Restore original pressed by the keyboard: Tab from ✕ (the drawer opens on it) — the row is the drawer's first stop — then Enter */
async function pressRestore(page) {
  await tabToRow(page, restoreButton(page))
  await page.keyboard.press('Enter')
}

test('7.23b · (a) D2a\'s original-theme row: above the list and OUTSIDE its count — the archive tile (aria-hidden), "Your original theme", the mono `casper 5.9.4`, "Archived Nov 2", the frame\'s quiet line and Restore original — then the rule; no Live badge on it; the first Tab stop after ✕; the name alone when no version was kept; and the row above "Nothing shipped yet" and the limit line', async ({ page }) => {
  await openOriginal(page, 'original')
  const row = originalRow(page)
  await expect(row).toHaveCount(1)
  await expect(drawer(page).locator('ol [data-history-original]'), 'outside the list').toHaveCount(0)
  await expect(drawer(page).locator('ol > li')).toHaveCount(2)
  await expect(drawer(page).locator('[data-history-row]')).toHaveCount(2)
  await expect(row.locator(':scope > div > span[aria-hidden]'), 'the archive tile, hidden from a screen reader').toHaveCount(1)
  await expect(row).toContainText(HW.original)
  const name = row.locator('[data-history-original-name]')
  await expect(name).toHaveText('casper 5.9.4')
  expect(await name.evaluate((e) => getComputedStyle(e).fontFamily)).toMatch(/mono/i)
  // the harness's capture is Nov 2, 2026: the year joins the date once it is not this one (`archivedLabel`), so this holds after 2026
  await expect(row.locator('[data-history-archived]')).toHaveText(HW.archived(new Date().getFullYear() === 2026 ? 'Nov 2' : 'Nov 2, 2026'))
  await expect(row).toContainText(HW.originalQuiet)
  await expect(restoreButton(page)).toHaveAccessibleName(HW.restore)
  expect(Math.round(await restoreButton(page).evaluate((b) => b.getBoundingClientRect().height)), 'the Kit\'s 28').toBe(28)
  await expect(row, 'no Live badge: no record says it is live').not.toContainText(HW.live)
  // the order: the row, its rule, then the list (D2a `:58-73`)
  const order = await drawer(page).evaluate((d) => [...d.querySelectorAll('[data-history-original], [data-history-original-rule], ol, [data-history-limit]')].map((e) => e.hasAttribute('data-history-original') ? 'row' : e.hasAttribute('data-history-original-rule') ? 'rule' : e.tagName === 'OL' ? 'list' : 'limit'))
  expect(order).toEqual(['row', 'rule', 'list', 'limit'])
  await expect(page.locator('#deploy-history-close')).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(restoreButton(page), 'the first stop after ✕').toBeFocused()
  await page.keyboard.press('Escape')
  await expect(drawer(page)).toHaveCount(0)

  await openOriginal(page, 'original-unversioned')
  await expect(originalRow(page).locator('[data-history-original-name]'), 'the name alone').toHaveText('casper')
  await page.keyboard.press('Escape')

  await openOriginal(page, 'original-empty')
  const empty = await drawer(page).evaluate((d) => [...d.querySelectorAll('[data-history-original], [data-history-original-rule], [data-history-empty], [data-history-limit]')].map((e) => [...e.attributes].map((a) => a.name).find((n) => n.startsWith('data-history-'))))
  expect(empty).toEqual(['data-history-original', 'data-history-original-rule', 'data-history-empty', 'data-history-limit'])
  await expect(drawer(page).locator('[data-history-empty]')).toHaveText(HW.empty)
})

test('7.23b · (b) Enter on Restore original: "Restoring…" with aria-busy and aria-disabled while it is out (R-98), every pin and action waiting, the drawer unstoppable (Esc twice does nothing); then said once, the list read again — v2 now D2d\'s row with Re-activate, nothing live — and focus on ✕', async ({ page }) => {
  await openOriginal(page, 'original')
  const release = await holdActions(page)
  await pressRestore(page)
  const button = restoreButton(page)
  await expect(button).toHaveAccessibleName(HW.restoring)
  await expect(button).toHaveAttribute('aria-busy', 'true')
  await expect(button).toHaveAttribute('aria-disabled', 'true')
  await expect(drawer(page)).toHaveAttribute('data-unstoppable', 'true')
  await expect(pinOf(page, 'v1'), 'every pin waits').toHaveAttribute('aria-disabled', 'true')
  await expect(actOf(page, 'v1'), 'every action waits').toHaveAttribute('aria-disabled', 'true')
  await page.keyboard.press('Escape')
  await page.keyboard.press('Escape')
  await expect(drawer(page)).toHaveAttribute('open', '')
  // what the restore leaves: the drawer's re-read draws it
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-history': 'original-restored' })
  release()
  await expect(page.locator('#deploy-history-close')).toBeFocused({ timeout: 15_000 })
  await expect.poll(() => historySaid(page)).toBe(RETENTION.restoreSaid({ kind: 'live' }, 'harness.example'))
  expect(RETENTION.restoreSaid({ kind: 'live' }, 'harness.example')).toBe('Your original theme is live on harness.example.')
  await expect(drawer(page).locator('[data-history-note]:not(:empty)'), 'said once — in the drawer\'s region, not under a row').toHaveCount(0)
  await expect(historyRow(page, 'v2')).toHaveAttribute('data-history-uploaded', 'true')
  await expect(actOf(page, 'v2')).toHaveAccessibleName(HW.reactivateName(2))
  await expect(drawer(page).locator('ol'), 'nothing in the list is live').not.toContainText(HW.live)
  await expect(originalRow(page), 'the original row stays on top').toHaveCount(1)
  await expect(drawer(page)).not.toHaveAttribute('data-unstoppable', 'true')
  await expect(restoreButton(page)).toHaveAccessibleName(HW.restore)
})

test('7.23b · (c) Ghost\'s own check refuses the original: under the row, the sentence and Ghost\'s detail in mono, "Download your original theme" (Story 2.5\'s route for this snapshot) and the line ending in Ghost\'s "Design & branding ↗" — `adminAt`\'s address, a new tab; focus back on Restore original; nothing said in the drawer\'s region', async ({ page }) => {
  await openOriginal(page, 'original', 'refused')
  await pressRestore(page)
  const note = originalRow(page).locator('[data-history-note]')
  await expect(note).toContainText(HW.originalRefused, { timeout: 15_000 })
  const detail = note.locator('[data-history-detail]')
  await expect(detail).toHaveText('The theme "casper" is not compatible or contains errors. Missing template post.hbs.')
  expect(await detail.evaluate((e) => getComputedStyle(e).fontFamily)).toMatch(/mono/i)
  await expect(restoreButton(page)).toBeFocused()
  const download = page.locator('#history-original-download')
  await expect(download).toHaveAccessibleName(HW.downloadOriginal)
  await expect(download).toHaveAttribute('href', `/app${GATE.snapshotDownloadPath(ORIGINAL_ID)}`)
  const fallback = originalRow(page).locator('[data-history-original-fallback]')
  await expect(fallback).toContainText(HW.originalFallback)
  const place = fallback.locator('[data-history-original-place]')
  await expect(place).toHaveAttribute('href', PAYWALL.adminAt('https://harness.example', 'design'))
  await expect(place).toHaveAttribute('target', '_blank')
  await expect(place).toContainText(`${HW.originalPlace} ↗`)
  // the line ends with the link
  expect(await fallback.locator('p').evaluate((p, w) => p.lastElementChild?.hasAttribute('data-history-original-place') && p.textContent.trim().endsWith(w), DW.newTab)).toBe(true)
  expect(await historySaid(page)).toBe('')
  // the Tab path: Restore original, then the Download, then the link
  await page.keyboard.press('Tab')
  await expect(download).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(place).toBeFocused()
})

test('7.23b · (d) gone, disconnected and busy: gone re-reads the list and says "changed" — or, with no original left, "no longer kept" — with focus on ✕; disconnected and busy are said under the row, focus back on Restore original, the list unchanged', async ({ page }) => {
  await openOriginal(page, 'original', 'gone')
  await pressRestore(page)
  await expect(page.locator('#deploy-history-close')).toBeFocused({ timeout: 15_000 })
  await expect.poll(() => historySaid(page)).toBe(HW.restored.changed)
  await expect(originalRow(page)).toHaveCount(1)
  await page.keyboard.press('Escape')
  await expect(drawer(page)).toHaveCount(0)

  // purged since the drawer read it: the re-read has no original at all
  await openOriginal(page, 'original', 'gone')
  const release = await holdActions(page)
  await pressRestore(page)
  await expect(restoreButton(page)).toHaveAccessibleName(HW.restoring)
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-history': 'free', 'x-inflozo-harness-restore': 'gone' })
  release()
  await expect(originalRow(page), 'the re-read drops the row').toHaveCount(0, { timeout: 15_000 })
  await expect.poll(() => historySaid(page)).toBe(HW.restored.gone)
  await expect(page.locator('#deploy-history-close')).toBeFocused()
  await page.keyboard.press('Escape')

  for (const [restore, words] of [['disconnected', HW.restoreDisconnected('harness.example')], ['busy', HW.refused.busy('harness.example')]]) {
    await openOriginal(page, 'original', restore)
    await pressRestore(page)
    await expect(originalRow(page).locator('[data-history-note]'), restore).toHaveText(words, { timeout: 15_000 })
    await expect(restoreButton(page)).toBeFocused()
    await expect(originalRow(page).locator('[data-history-original-fallback]'), 'no download offered: Ghost said nothing').toHaveCount(0)
    await expect(historyRow(page, 'v2'), 'the list unchanged').toContainText(HW.live)
    expect(await historySaid(page)).toBe('')
    await page.keyboard.press('Escape')
  }
  expect(HW.restoreDisconnected('harness.example')).toBe('Reconnect harness.example in Sites to restore your original theme.')
})

/** DW-391: one Download pressed against each failure its route can answer — the sentence under the button, the page where it was —
 *  then the zip (200 `{ url }`) downloaded with the page still there. `plan` is the fake route's (`fakeSigned`) */
async function walkSigned(page, link, plan, signed) {
  const url = page.url()
  for (const [status, words] of [[404, SGW.gone], [401, SGW.signedOut], [502, SGW.failed]]) {
    plan.status = status
    await link.focus()
    await page.keyboard.press('Enter')
    await expect(page.locator(`#${await link.getAttribute('id')}-said`), String(status)).toHaveText(words, { timeout: 15_000 })
    expect(page.url(), `${status}: the page stays`).toBe(url)
  }
  plan.status = 200
  await link.focus()
  const [download] = await Promise.all([page.waitForEvent('download'), page.keyboard.press('Enter')])
  expect(download.suggestedFilename()).toBe(signed)
  await expect(page.locator(`#${await link.getAttribute('id')}-said`), 'the last failure cleared').toHaveText('')
  expect(page.url()).toBe(url)
}

test('7.23b · (e1) DW-391 — the Backup step\'s Theme Download: Story 2.5\'s route answering 404, 401 and 502 is said under its row, the wizard stays; 200 `{ url }` downloads the zip', async ({ page }) => {
  await page.setExtraHTTPHeaders({ ...HELD, 'x-inflozo-harness-backup': 'self' })
  const plan = { status: 200 }
  await fakeSigned(page, SNAPSHOT_ROUTE, 'harness-casper.zip', plan)
  await open(page)
  await openWizard(page)
  await toGate(page)
  const theme = page.locator('#deploy-download-theme')
  const url = page.url()
  for (const [status, words] of [[404, SGW.gone], [401, SGW.signedOut], [502, SGW.failed]]) {
    plan.status = status
    await theme.focus()
    await page.keyboard.press('Enter')
    await expect(page.locator('#deploy-download-theme-said'), String(status)).toHaveText(words, { timeout: 15_000 })
    await expect(wizard(page), `${status}: the wizard stays on the gate`).toHaveAttribute('data-deploy-wizard', 'backup')
    expect(page.url()).toBe(url)
  }
  plan.status = 200
  await theme.focus()
  const [download] = await Promise.all([page.waitForEvent('download'), page.keyboard.press('Enter')])
  expect(download.suggestedFilename()).toBe('harness-casper.zip')
  // RE-EXPECTED by Story 7.26 (DW-405): the line stays mounted, empty, so its next failure is announced
  await expect(page.locator('#deploy-download-theme-said')).toHaveText('')
})

test('7.23b · (e2) DW-391 — D3a\'s "Download the live theme first": `deploy/live` answering 404, 401 and 502 is said under it, D3a stays; 200 `{ url }` downloads the zip', async ({ page }) => {
  await toDrift(page, 'found')
  await expect(wizard(page).locator('[data-drift-report]')).toBeVisible({ timeout: 15_000 })
  const plan = { status: 200 }
  // registered after `plantDrift`'s, so it answers first
  await fakeSigned(page, (url) => url.pathname.endsWith(`/projects/${HARNESS_PROJECT_ID}/deploy/live`), DRIFT.liveFileName(DRIFT_THEME), plan)
  await walkSigned(page, page.locator('#deploy-drift-download'), plan, DRIFT.liveFileName(DRIFT_THEME))
  await expect(wizard(page).locator('[data-drift-report]'), 'D3a stays').toBeVisible()
})

test('7.23b · (e3) DW-391 — the Roll back confirm\'s Download: `history/live` answering 404, 401 and 502 is said under it, the confirm stays; 200 `{ url }` downloads the zip', async ({ page }) => {
  await openHistoryChecked(page, 'rollback', 'found')
  const plan = { status: 200 }
  await fakeSigned(page, (url) => url.pathname.endsWith(`/projects/${HARNESS_PROJECT_ID}/history/live`), DRIFT.liveFileName(DRIFT_THEME), plan)
  await openConfirmByKeys(page, 'v1')
  await walkSigned(page, historyConfirm(page).locator('#history-drift-download'), plan, DRIFT.liveFileName(DRIFT_THEME))
  await expect(historyConfirm(page), 'the confirm stays').toHaveAttribute('open', '')
})

test('7.23b · (e4) DW-391 — the original row\'s "Download your original theme": Story 2.5\'s route answering 404, 401 and 502 is said under it, the drawer stays; 200 `{ url }` downloads the zip', async ({ page }) => {
  const plan = { status: 200 }
  await fakeSigned(page, new RegExp(`/snapshots/${ORIGINAL_ID}/download$`), 'harness-casper.zip', plan)
  await openOriginal(page, 'original', 'refused')
  await pressRestore(page)
  const link = page.locator('#history-original-download')
  await expect(link).toBeVisible({ timeout: 15_000 })
  await walkSigned(page, link, plan, 'harness-casper.zip')
  await expect(originalRow(page), 'the drawer stays').toBeVisible()
})

test('7.23b · (f) reading along (R-192): while another session holds the lock the editor is read-only (the control: Add section is disabled), yet Restore original is live and WORKS — said once, focus on ✕', async ({ page }) => {
  // `openOriginal` sets the history headers alone, so this window opens its own way, with the lock's too
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-lock': 'reader', 'x-inflozo-harness-history': 'original' })
  await open(page)
  await page.locator('#deploy-history-open').focus()
  await page.keyboard.press('Enter')
  await expect(originalRow(page)).toHaveCount(1, { timeout: 15_000 })
  await expect(page.locator('#editor-lock-bar')).toBeVisible()
  await expect(page.locator('#editor-add-section'), 'the control: an editing control is disabled reading along').toBeDisabled()
  await expect(restoreButton(page)).not.toHaveAttribute('aria-disabled', 'true')
  await pressRestore(page)
  await expect(page.locator('#deploy-history-close')).toBeFocused({ timeout: 15_000 })
  await expect.poll(() => historySaid(page)).toBe('Your original theme is live on harness.example.')
})

test('7.23b · (g) the request fails (the network drops it): the row unchanged, "didn\'t go back… Try again." under it, focus back on Restore original, nothing said in the drawer\'s region (re-expected by Story 7.32: its fate is unknown, so the list is read again first, and here it is unchanged)', async ({ page }) => {
  // `harnessRestore` answers any other header as a request that failed — the route's status 0, as `historyRequests`' `restore` reads it (`history-requests.ts`, since Story 7.23c)
  await openOriginal(page, 'original', 'failed')
  await pressRestore(page)
  await expect(originalRow(page).locator('[data-history-note]')).toHaveText(HW.restoreFailed, { timeout: 15_000 })
  expect(HW.restoreFailed).toBe("Your original theme didn't go back on your site. Try again.")
  await expect(restoreButton(page)).toBeFocused()
  await expect(restoreButton(page)).toHaveAccessibleName(HW.restore)
  await expect(originalRow(page).locator('[data-history-original-fallback]'), 'no download offered: Ghost said nothing').toHaveCount(0)
  await expect(historyRow(page, 'v2'), 'the list unchanged').toContainText(HW.live)
  expect(await historySaid(page)).toBe('')
})


/* ── Story 7.32 — History lost track of what it sent (DW-424, R-319): the sentence under its row, the list read again ── */

/** the history reads answered AFTER the last lost put-back — the harness's reads and presses are server actions, sent one at a time, and
 *  only a read's answer carries `liveVersion`. Counted from the lost answer, never from a press: opening reads once, or twice under
 *  `next dev`'s StrictMode, and a count taken between the two failed this gate once */
async function readsSinceLost(page) {
  const seen = { n: null }
  await onActionAnswer(page, (text) => {
    if (text.includes('"deploy_lost"')) seen.n = 0
    else if (seen.n !== null && text.includes('"liveVersion"')) seen.n++
  })
  return seen
}
const LOST_ROLLBACK = 'We lost track part-way, so v4 may already be live on harness.example. Try again to be sure.'
const LOST_RESTORE = 'We lost track part-way, so your original theme may already be live on harness.example. Try again to be sure.'

test('7.32 · (a) a Roll back History lost track of: "may already be live" under its row — never "before anything reached your site" — the list read again, focus on its Roll back; where the SWITCH was lost, the re-read draws the row as D2d\'s, the sentence under it and focus on Re-activate; pressing that, lost again, says it again', async ({ page }) => {
  const reads = await readsSinceLost(page)
  await openHistory(page, 'lost')
  await rollBackByKeys(page, 'v4')
  await expect(historyConfirm(page)).not.toHaveAttribute('open', '', { timeout: 15_000 })
  const note = historyRow(page, 'v4').locator('[data-history-note]')
  await expect(note).toHaveText(LOST_ROLLBACK, { timeout: 15_000 })
  await expect(note).toHaveAttribute('role', 'status')
  await expect.poll(() => reads.n, 'the list read again, once').toBe(1)
  await expect(actOf(page, 'v4')).toBeFocused()
  await expect(actOf(page, 'v4')).toHaveAccessibleName(HW.rollBackName(4))
  await expect(drawer(page)).not.toContainText('before anything reached your site')
  expect(await historySaid(page), 'said once — under its row').toBe('')
  // the switch lost: Ghost took v4, so the re-read draws it as D2d's row
  await openConfirmByKeys(page, 'v4')
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-history': 'lost-uploaded' })
  await page.keyboard.press('Tab')
  await page.keyboard.press('Enter')
  await expect(historyRow(page, 'v4')).toHaveAttribute('data-history-uploaded', 'true', { timeout: 15_000 })
  await expect(historyRow(page, 'v4').locator('[data-history-note]')).toHaveText(LOST_ROLLBACK)
  await expect(actOf(page, 'v4')).toHaveAccessibleName(HW.reactivateName(4))
  await expect(actOf(page, 'v4')).toBeFocused()
  // the one press that settles it — lost again here
  await expect.poll(() => reads.n, 'the list read again, once').toBe(1)
  reads.n = null
  await page.keyboard.press('Enter')
  await expect.poll(() => reads.n, 'Re-activate lost: the list read again').toBe(1)
  await expect(historyRow(page, 'v4').locator('[data-history-note]')).toHaveText(LOST_ROLLBACK)
  await expect(actOf(page, 'v4')).toBeFocused()
  expect(await historySaid(page)).toBe('')
})

test('7.32 · (b) a Restore original History lost track of: its sentence under the original\'s row, the list read again, focus back on Restore original, no Download offered', async ({ page }) => {
  const reads = await readsSinceLost(page)
  await openOriginal(page, 'original', 'lost')
  await pressRestore(page)
  await expect(originalRow(page).locator('[data-history-note]')).toHaveText(LOST_RESTORE, { timeout: 15_000 })
  await expect.poll(() => reads.n, 'the list read again, once').toBe(1)
  await expect(restoreButton(page)).toBeFocused()
  await expect(restoreButton(page)).toHaveAccessibleName(HW.restore)
  await expect(originalRow(page).locator('[data-history-original-fallback]')).toHaveCount(0)
  expect(await historySaid(page)).toBe('')
})

test('7.32 · (d) the re-read after a lost put-back failing too: the sentence is still DRAWN, above "Couldn\'t load your history", said with it, focus on ✕ — a Roll back\'s and a Restore original\'s; and a lost Roll back the re-read shows LIVE is said as live', async ({ page }) => {
  const unread = async (words) => {
    await expect(drawer(page).locator('[data-history-failed]')).toHaveText(HW.readFailed, { timeout: 15_000 })
    const note = drawer(page).locator('[data-history-note]')
    await expect(note).toHaveText(words)
    await expect(note).toBeVisible()
    await expect.poll(() => historySaid(page)).toBe(`${words} ${HW.readFailed}`)
    await expect(page.locator('#deploy-history-close')).toBeFocused()
  }
  /** the press answered as lost, and the read after it under `history` (and `restore`): the headers are switched while the press is held */
  const lost = async (press, headers) => {
    const release = await holdActions(page)
    const out = page.waitForRequest((r) => r.method() === 'POST' && !!r.headers()['next-action'])
    await press()
    await out
    await page.setExtraHTTPHeaders(headers)
    release()
  }
  const confirm = async () => {
    await page.keyboard.press('Tab')
    await page.keyboard.press('Enter')
  }
  await openHistory(page, 'lost')
  await openConfirmByKeys(page, 'v4')
  await lost(confirm, { 'x-inflozo-harness-history': 'fail' })
  await unread(LOST_ROLLBACK)
  await page.unrouteAll({ behavior: 'ignoreErrors' })
  await openOriginal(page, 'original', 'lost')
  await lost(() => pressRestore(page), { 'x-inflozo-harness-history': 'fail' })
  await unread(LOST_RESTORE)
  await page.unrouteAll({ behavior: 'ignoreErrors' })
  await openHistory(page, 'lost')
  await openConfirmByKeys(page, 'v4')
  await lost(confirm, { 'x-inflozo-harness-history': 'rolled-back' })
  await expect.poll(() => historySaid(page), { timeout: 15_000 }).toBe(HW.said.live(4, 'harness.example'))
  await expect(page.locator('#deploy-history-close')).toBeFocused()
  await expect(drawer(page).locator('[data-history-note]').filter({ hasText: /\S/ })).toHaveCount(0)
})

/* ── Story 7.23c — the phone's Deploy history card (D4f `D4 Dashboard Sheets and Blocks.dc.html:401-414`, FR-J9, R-118; UX-DR12,
   UX-DR14, R-98) ───────────────────────────────────────────────────────────────────────────────────────────────────────────────
   On Playwright's own iPhone 13 descriptor (its browser default dropped, as `floor.spec.mjs` drops it): the notice, never the editor,
   with D4f's card reading `x-inflozo-harness-history` through the gate's seams — `rollback` (Live v5, the undo v4). Its Roll back is
   the drawer's own confirm and check (`RollBackConfirm`, `x-inflozo-harness-check`), so each journey below walks it by the keyboard
   alone, pointer-free; the endings are the card's: said once in its own polite region with focus on its heading, a refusal under the
   row with focus back on its Roll back. The real card is walk step 123's (production + T1). */

const { defaultBrowserType: _browser, ...IPHONE_13 } = devices['iPhone 13']
const card = (page) => page.locator('[data-history-card]')
const cardAct = (page) => card(page).locator('[data-history-act]')
const cardHeading = (page) => card(page).locator('#small-screen-history')
const cardSaid = (page) => card(page).locator('[data-history-said]').innerText()
const cardNote = (page) => card(page).locator('[data-history-note]')
/** the project opened on the phone with a history (and a check) header, landed on the card in `kind`; focus on the body, so the first
 *  Tab is really the first */
async function openPhone(page, history, check = null, kind = 'live') {
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-history': history, ...(check === null ? {} : { 'x-inflozo-harness-check': check }) })
  await page.goto(HARNESS)
  await expect(card(page)).toHaveAttribute('data-history-card', kind, { timeout: 15_000 })
  await page.locator('body').focus()
}
/** the card's Roll back reached by Tab from the top (the back link first) and pressed: the confirm opens on Cancel */
async function phoneConfirm(page, { ended = true } = {}) {
  await page.keyboard.press('Tab')
  await page.keyboard.press('Tab')
  await expect(cardAct(page)).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(historyConfirm(page)).toHaveAttribute('open', '')
  await expect(historyConfirm(page).locator('[data-cancel]'), 'opened on Cancel (UX-DR14)').toBeFocused()
  if (ended) await checkEnded(page)
}
/** …and its Roll back pressed: Tab from Cancel, Enter */
async function phoneRollBack(page) {
  await phoneConfirm(page)
  await page.keyboard.press('Tab')
  await expect(page.locator('#history-confirm-go')).toBeFocused()
  await page.keyboard.press('Enter')
}

test.describe('7.23c · the phone\'s Deploy history card, on the iPhone 13, by the keyboard', () => {
  test.use(IPHONE_13)

  test('7.23c · (a) the card\'s anatomy and words — D4f\'s title, "Live v5 · {time}", the v4 row with History\'s time and Roll back to v4 (the undo); the Tab order runs the back link → Roll back to v4 → Your sites; Enter opens S8e\'s confirm on Cancel and the check says "Comparing…" then D3c; Esc puts focus back on the card\'s Roll back', async ({ page }) => {
    await openPhone(page, 'rollback')
    expect(await page.evaluate(() => document.querySelector('[data-editor]') === null), 'a phone: the notice, never the editor').toBe(true)
    await expect(cardHeading(page)).toHaveText(HW.cardTitle)
    await expect(cardHeading(page)).toHaveAttribute('tabindex', '-1')
    const line = card(page).locator('[data-history-card-line]')
    const zone = await page.evaluate(() => Intl.DateTimeFormat().resolvedOptions().timeZone)
    const now = new Date(await page.evaluate(() => Date.now()))
    await expect(line).toHaveText(`${HW.live} v5 · ${RETENTION.cardTime('2026-11-05T09:00:00.000Z', now, zone)}`)
    await expect(line.locator('.font-mono')).toHaveText('v5')
    const row = card(page).locator('[data-history-undo="v4"]')
    await expect(row).toContainText('v4')
    await expect(row.locator('[data-history-time]')).toHaveText(RETENTION.timeLabel('2026-11-04T09:00:00.000Z', now, zone))
    await expect(cardAct(page)).toHaveAccessibleName(HW.rollBackName(4))
    await expect(cardAct(page)).toHaveAttribute('aria-haspopup', 'dialog')
    // D4f draws nothing more: no pin, no Re-activate, no Restore original, no full list, no limit line
    await expect(card(page).locator('button')).toHaveCount(1)
    await expect(card(page).locator('[data-history-pin], [data-history-original], [data-history-limit], [data-history-row]')).toHaveCount(0)
    await expect(page.locator('[data-small-screen]')).not.toContainText(HW.limit)
    // the Tab order: the back link, the card's Roll back (the heading is a focus target, never a stop), Your sites
    await page.keyboard.press('Tab')
    await expect(page.locator('[data-small-screen] a[aria-label="Back to dashboard"]')).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(cardAct(page)).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(page.locator('[data-small-screen] section a[href="/sites"]')).toBeFocused()
    await page.keyboard.press('Shift+Tab')
    await expect(cardAct(page)).toBeFocused()
    // Enter: S8e's confirm on Cancel, the check at once — D3's running row while it reads, the Roll back waiting — then D3c
    const release = await holdActions(page)
    await page.keyboard.press('Enter')
    await expect(historyConfirm(page)).toHaveAttribute('open', '')
    await expect(historyConfirm(page).locator('[data-cancel]')).toBeFocused()
    await expect(historyConfirm(page).locator('#history-confirm-title')).toHaveText(HW.confirmTitle(4))
    await expect(historyConfirm(page).locator('#history-confirm-body')).toHaveText(HW.confirmBody(4, 5, []))
    await expect(checkRegion(page)).toHaveAttribute('data-history-check', 'reading')
    await expect(checkRegion(page)).toHaveText(DRW.reading)
    await expect(page.locator('#history-confirm-go')).toHaveAttribute('aria-disabled', 'true')
    release()
    await expect(checkRegion(page)).toHaveAttribute('data-history-check', 'clean', { timeout: 15_000 })
    await expect(checkRegion(page).locator('[data-drift-row="clean"]')).toContainText(DRW.clean(5))
    await expect(page.locator('#history-confirm-go')).not.toHaveAttribute('aria-disabled', 'true')
    await expect(historyConfirm(page).locator('[data-cancel]'), 'focus stays on Cancel as the check lands').toBeFocused()
    // Esc: closed, nothing sent, nothing said, and focus back on the card's Roll back
    await page.keyboard.press('Escape')
    await expect(historyConfirm(page)).not.toHaveAttribute('open', '')
    await expect(cardAct(page)).toBeFocused()
    expect(await cardSaid(page)).toBe('')
    await expect(cardNote(page)).toBeEmpty()
    // …and Enter on Cancel the same
    await page.keyboard.press('Enter')
    await expect(historyConfirm(page).locator('[data-cancel]')).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(historyConfirm(page)).not.toHaveAttribute('open', '')
    await expect(cardAct(page)).toBeFocused()
    await expect(line).toContainText(`${HW.live} v5 · `)
  })

  test('7.23c · (b) Roll back confirmed: "Rolling back…" with aria-busy and aria-disabled while it is out (R-98), Esc doing nothing; then the confirm closes, the outcome is said once in the card\'s own region, the card reads History again — Live v4 with Roll back to v5, the way forward — and focus is on the card\'s heading', async ({ page }) => {
    await openPhone(page, 'rollback')
    await phoneConfirm(page)
    const release = await holdActions(page)
    await page.keyboard.press('Tab')
    const go = page.locator('#history-confirm-go')
    await expect(go).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(go).toHaveAccessibleName(HW.rollingBack)
    await expect(go).toHaveAttribute('aria-busy', 'true')
    await expect(go).toHaveAttribute('aria-disabled', 'true')
    await expect(historyConfirm(page)).toHaveAttribute('data-unstoppable', 'true')
    // once it starts, it finishes: Esc twice changes nothing
    await page.keyboard.press('Escape')
    await page.keyboard.press('Escape')
    await expect(historyConfirm(page)).toHaveAttribute('open', '')
    // what the Roll back leaves: the card's re-read draws it
    await page.setExtraHTTPHeaders({ 'x-inflozo-harness-history': 'rolled-back' })
    release()
    await expect(historyConfirm(page)).not.toHaveAttribute('open', '', { timeout: 15_000 })
    await expect(cardHeading(page)).toBeFocused({ timeout: 15_000 })
    await expect.poll(() => cardSaid(page)).toBe(RETENTION.actSaid({ kind: 'live' }, 4, 'harness.example'))
    expect(RETENTION.actSaid({ kind: 'live' }, 4, 'harness.example')).toBe('v4 is live on harness.example.')
    await expect(card(page).locator('[data-history-card-line]')).toContainText(`${HW.live} v4 · `)
    await expect(cardAct(page)).toHaveAccessibleName(HW.rollBackName(5))
    await expect(cardNote(page), 'said once — in the card\'s region, not under the row').toBeEmpty()
    await expect(historyConfirm(page)).not.toHaveAttribute('data-unstoppable', 'true')
  })

  test('7.23c · (c) refused — Ghost\'s own check (its 422, the detail in mono), `busy` and `disconnected` — each said under the row in its own status line, focus back on the card\'s Roll back, nothing said in the card\'s region and the card unchanged', async ({ page }) => {
    await openPhone(page, 'refused')
    await phoneRollBack(page)
    await expect(historyConfirm(page)).not.toHaveAttribute('open', '', { timeout: 15_000 })
    const note = cardNote(page)
    await expect(note).toHaveAttribute('role', 'status')
    await expect(note.locator('span').first()).toHaveText(HW.ghostRefused(4))
    await expect(note.locator('[data-history-detail]')).toContainText('Missing template index.hbs')
    expect(await note.locator('[data-history-detail]').evaluate((e) => getComputedStyle(e).fontFamily)).toMatch(/mono/i)
    await expect(cardAct(page)).toBeFocused()
    await expect(cardAct(page)).toHaveAttribute('aria-describedby', 'small-screen-history-note')
    expect(await cardSaid(page), 'said once — under the row, not again in the region').toBe('')
    await expect(card(page).locator('[data-history-card-line]'), 'the card unchanged').toContainText(`${HW.live} v5 · `)
    for (const [value, words] of [['busy', HW.refused.busy('harness.example')], ['disconnected', HW.refused.disconnected('harness.example')]]) {
      await openPhone(page, value)
      await phoneRollBack(page)
      await expect(cardNote(page), value).toHaveText(words, { timeout: 15_000 })
      await expect(cardAct(page)).toBeFocused()
      expect(await cardSaid(page)).toBe('')
      await expect(cardAct(page)).toHaveAccessibleName(HW.rollBackName(4))
    }
  })

  test('7.23c · (d) gone (404): v4 pruned since the card read it — the confirm closes, said once in the card\'s region, the card read again (the undo is now v3) and focus on its heading', async ({ page }) => {
    await openPhone(page, 'rollback')
    await phoneConfirm(page)
    await page.setExtraHTTPHeaders({ 'x-inflozo-harness-history': 'rollback-gone' })
    await page.keyboard.press('Tab')
    await page.keyboard.press('Enter')
    await expect(historyConfirm(page)).not.toHaveAttribute('open', '', { timeout: 15_000 })
    await expect(cardHeading(page)).toBeFocused({ timeout: 15_000 })
    await expect.poll(() => cardSaid(page)).toBe(HW.said.gone(4))
    await expect(cardAct(page), 'the re-read: v4 is gone, the undo is v3').toHaveAccessibleName(HW.rollBackName(3))
    await expect(cardNote(page)).toBeEmpty()
  })

  test('7.23c · (e) the request fails (the network drops it): its fate unknown, the card reads History again — v4 still the undo, so one sentence under the row, focus back on the Roll back, nothing in the card\'s region; a lost answer that LANDED is said as live, with focus on the heading', async ({ page }) => {
    // the put-back's own request — a server action whose arguments carry v4's id — never arrives (armed once the check has ended:
    // the check carries v4's id too)
    const v4 = '00000000-0000-4000-8000-000000072204'
    let reads = 0
    await onActionAnswer(page, (text) => {
      if (text.includes('"liveVersion"')) reads++
    })
    await openPhone(page, 'rollback')
    await expect.poll(() => reads, 'the card read History, opening').toBeGreaterThan(0)
    await phoneConfirm(page)
    const before = reads
    await page.route((url) => url.pathname.startsWith(HARNESS), (route) => {
      const r = route.request()
      return r.method() === 'POST' && r.headers()['next-action'] && (r.postData() ?? '').includes(v4) ? route.abort('connectionreset') : route.fallback()
    })
    await page.keyboard.press('Tab')
    await page.keyboard.press('Enter')
    await expect(historyConfirm(page)).not.toHaveAttribute('open', '', { timeout: 15_000 })
    await expect(cardNote(page)).toHaveText(HW.actFailed(4), { timeout: 15_000 })
    await expect.poll(() => reads, 'a request whose fate is unknown reads History again, once').toBe(before + 1)
    await expect(cardAct(page)).toBeFocused()
    expect(await cardSaid(page)).toBe('')
    // …and a lost answer that landed: the re-read shows v4 live, and that is what is said, in the region, with focus on the heading
    await page.unrouteAll({ behavior: 'ignoreErrors' })
    await openPhone(page, 'rollback')
    await phoneConfirm(page)
    await page.route((url) => url.pathname.startsWith(HARNESS), (route) => {
      const r = route.request()
      return r.method() === 'POST' && r.headers()['next-action'] && (r.postData() ?? '').includes(v4) ? route.abort('connectionreset') : route.fallback()
    })
    await page.setExtraHTTPHeaders({ 'x-inflozo-harness-history': 'rolled-back' })
    // the confirm's `close` event comes with the next FRAME, which a fast answer beats — held here until long after it, so the focus
    // that event puts back can never take the heading's (DW-406)
    await page.evaluate(() =>
      window.addEventListener('close', (event) => {
        if (!event.isTrusted) return
        event.stopImmediatePropagation()
        setTimeout(() => {
          event.target.dispatchEvent(new Event('close'))
          document.body.setAttribute('data-confirm-closed', '')
        }, 1000)
      }, true),
    )
    await page.keyboard.press('Tab')
    await page.keyboard.press('Enter')
    await expect(page.locator('body')).toHaveAttribute('data-confirm-closed', '', { timeout: 15_000 })
    await expect(cardHeading(page)).toBeFocused({ timeout: 15_000 })
    await expect.poll(() => cardSaid(page)).toBe(HW.said.live(4, 'harness.example'))
    await expect(cardAct(page)).toHaveAccessibleName(HW.rollBackName(5))
    await expect(cardNote(page)).toBeEmpty()
  })

  test('7.23c · (f) R-291 on the phone: something changed on the site — D3a\'s block in the confirm, its foot said of a Roll back and "Download the live theme first" (the check\'s own copy) reached by Shift+Tab from Cancel; Tab from Cancel reaches the Roll back, which still goes', async ({ page }) => {
    await openPhone(page, 'rollback', 'found')
    await phoneConfirm(page)
    await expect(checkRegion(page)).toHaveAttribute('data-history-check', 'found')
    await expect(checkRegion(page).locator('[data-drift-row="found"] [data-drift-chip]')).toHaveText(DRW.chip(3))
    await expect(checkRegion(page).locator('[data-drift-foot]')).toHaveText(HW.checkFoot(3, 4))
    const download = checkRegion(page).locator('#history-drift-download')
    await expect(download).toHaveAccessibleName(DRW.download)
    await expect(download).toHaveAttribute('href', `/app${DRIFT.historyLiveDownloadPath(HARNESS_PROJECT_ID, DRIFT_THEME)}`)
    await page.keyboard.press('Shift+Tab')
    await expect(download).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(historyConfirm(page).locator('[data-cancel]')).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(page.locator('#history-confirm-go')).toBeFocused()
    await expect(page.locator('#history-confirm-go')).not.toHaveAttribute('aria-disabled', 'true')
    await page.keyboard.press('Enter')
    await expect(cardHeading(page)).toBeFocused({ timeout: 15_000 })
    await expect.poll(() => cardSaid(page)).toBe('v4 is live on harness.example.')
  })

  test('7.23c · (g) stale (409 `elsewhere`): another site\'s v2 between, so the undo is v1 (Live v3); its put-back answered as another site\'s row — stale, so the card reads History again, once; v1 is still the undo, so one sentence under the row, focus back on the Roll back, nothing in the card\'s region', async ({ page }) => {
    let reads = 0
    await onActionAnswer(page, (text) => {
      if (text.includes('"liveVersion"')) reads++
    })
    await openPhone(page, 'elsewhere')
    await expect(card(page).locator('[data-history-card-line]')).toContainText(`${HW.live} v3 · `)
    await expect(cardAct(page), 'another site\'s v2 skipped: the undo is v1').toHaveAccessibleName(HW.rollBackName(1))
    await expect.poll(() => reads, 'the card read History, opening').toBeGreaterThan(0)
    await phoneConfirm(page)
    // counted once the confirm's check has ended: `next dev` mounts the card twice, so it reads History twice, and actions run one at
    // a time, so the second read has landed by then. Counted before it, CI saw one read too many (Story 7.33's review)
    const before = reads
    await page.keyboard.press('Tab')
    await expect(page.locator('#history-confirm-go')).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(historyConfirm(page)).not.toHaveAttribute('open', '', { timeout: 15_000 })
    await expect(cardNote(page)).toHaveText(HW.refused.elsewhere(1), { timeout: 15_000 })
    await expect.poll(() => reads, 'a stale answer reads History again, once').toBe(before + 1)
    await expect(cardAct(page)).toBeFocused()
    expect(await cardSaid(page)).toBe('')
  })

  test('7.32 · (c) a Roll back History lost track of, on the phone: "may already be live" under the row, the card read again, focus back on its Roll back; where the switch was lost (R-321) the row is v4\'s as D2d draws it, the sentence under it and focus on Re-activate v4, never Roll back to v3; a page loaded later says D2d\'s line there; one press, busy while it is out, and a re-read that shows it live says so; a re-read that fails still draws the sentence', async ({ page }) => {
    const reads = await readsSinceLost(page)
    await openPhone(page, 'lost')
    await phoneRollBack(page)
    await expect(historyConfirm(page)).not.toHaveAttribute('open', '', { timeout: 15_000 })
    await expect(cardNote(page)).toHaveText(LOST_ROLLBACK, { timeout: 15_000 })
    await expect.poll(() => reads.n, 'read again, once').toBe(1)
    await expect(cardAct(page)).toBeFocused()
    await expect(cardAct(page)).toHaveAccessibleName(HW.rollBackName(4))
    expect(await cardSaid(page)).toBe('')
    await openPhone(page, 'lost')
    await phoneConfirm(page)
    await page.setExtraHTTPHeaders({ 'x-inflozo-harness-history': 'lost-uploaded' })
    await page.keyboard.press('Tab')
    await page.keyboard.press('Enter')
    const row = card(page).locator('[data-history-undo]')
    await expect(row).toHaveAttribute('data-history-undo', 'v4', { timeout: 15_000 })
    await expect(row).toHaveAttribute('data-history-uploaded', 'true')
    await expect(cardNote(page)).toHaveText(LOST_ROLLBACK)
    await expect(cardAct(page)).toHaveAccessibleName(HW.reactivateName(4))
    await expect(cardAct(page)).not.toHaveAttribute('aria-haspopup', 'dialog')
    await expect(cardAct(page)).toBeFocused()
    await expect(row.locator('[data-history-line]'), 'the sentence, not two').toHaveCount(0)
    await expect(card(page)).not.toContainText('before anything reached your site')
    expect(await cardSaid(page)).toBe('')
    // loaded later: the row says what D2d says, and one press settles it — lost again here, but the re-read shows it landed
    await openPhone(page, 'lost-uploaded')
    await expect(row.locator('[data-history-line]')).toHaveText(HW.notLive)
    await expect(card(page).locator('[data-history-card-line]')).toContainText(`${HW.live} v5 · `)
    const release = await holdActions(page)
    await page.keyboard.press('Tab')
    await page.keyboard.press('Tab')
    await expect(cardAct(page)).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(cardAct(page)).toHaveAccessibleName(HW.activating)
    await expect(cardAct(page)).toHaveAttribute('aria-busy', 'true')
    await expect(cardAct(page)).toHaveAttribute('aria-disabled', 'true')
    await page.setExtraHTTPHeaders({ 'x-inflozo-harness-history': 'rolled-back' })
    release()
    await expect(cardHeading(page)).toBeFocused({ timeout: 15_000 })
    await expect.poll(() => cardSaid(page)).toBe(HW.said.live(4, 'harness.example'))
    await expect(card(page).locator('[data-history-card-line]')).toContainText(`${HW.live} v4 · `)
    await expect(cardAct(page)).toHaveAccessibleName(HW.rollBackName(5))
    await expect(cardNote(page)).toBeEmpty()
    await page.unrouteAll({ behavior: 'ignoreErrors' })
    // the re-read failing
    await openPhone(page, 'lost')
    await phoneConfirm(page)
    const go = await holdActions(page)
    await page.keyboard.press('Tab')
    await page.keyboard.press('Enter')
    await expect(page.locator('#history-confirm-go')).toHaveAttribute('aria-busy', 'true')
    await page.setExtraHTTPHeaders({ 'x-inflozo-harness-history': 'fail' })
    go()
    await expect(card(page)).toHaveAttribute('data-history-card', 'failed', { timeout: 15_000 })
    await expect(cardNote(page)).toHaveText(LOST_ROLLBACK)
    await expect(cardNote(page)).toBeVisible()
    await expect.poll(() => cardSaid(page)).toBe(`${LOST_ROLLBACK} ${HW.cardFailed}`)
  })
})

// ── Story 7.24 — D1a's first-deploy confirmation (`D1 First-Deploy Gates.dc.html:28-93`): the pill beside "Ship it" on the
// site's first deploy, the theme box naming the theme to be created with its permanence line (and, suffixed, why first), and the
// chip "new theme · v1". A later ship keeps 7.18a's "Theme" row and `W.chip(n, prev)`. The harness's ship shapes: `first` (the
// site's first deploy), `full` (this project's first ship to a site another project used), `shipped` (v2 live, v3 next) and
// `taken` (`full`, suffixed because another Inflozo project holds the base on the site).
const HOST_724 = 'harness.example'
const BASE_724 = 'inflozo-pilot-sections'
async function destination724(page, shape) {
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-ship': shape })
  await open(page)
  await openWizard(page)
  await expect(wizard(page)).toHaveAttribute('data-deploy-wizard', 'destination')
}

test('7.24 · (a) `first`: the "first deploy" pill beside Ship it, "Theme to be created" with the name and the permanence line, "new theme · v1" — and the box is no stop: Tab goes from the mode to Next', async ({ page }) => {
  await destination724(page, 'first')
  await expect(wizard(page).locator('[data-first-deploy]')).toHaveText(DW.firstDeployPill)
  expect(await wizard(page).locator('[data-first-deploy]').evaluate((el) => el.previousElementSibling?.id), 'beside the title').toBe('deploy-title')
  const box = wizard(page).locator('[data-theme-new]')
  await expect(box).toContainText(DW.themeNew)
  await expect(box.locator('[data-theme-name]')).toHaveText(BASE_724)
  await expect(box.locator('[data-theme-line]')).toHaveText(DW.permanent(HOST_724))
  await expect(wizard(page)).toContainText(DW.chipNew(1))
  // the box holds nothing focusable: from the chosen mode, one Tab is Next
  await wizard(page).locator('input[value="activate"]').focus()
  await page.keyboard.press('Tab')
  await expect(page.locator('#deploy-next')).toBeFocused()
})

test('7.24 · (b) `full`: another of the user\'s projects shipped here first — the same box, line and chip, with no pill; Tab goes from the mode to Run checks', async ({ page }) => {
  await destination724(page, 'full')
  await expect(wizard(page).locator('[data-first-deploy]')).toHaveCount(0)
  const box = wizard(page).locator('[data-theme-new]')
  await expect(box).toContainText(DW.themeNew)
  await expect(box.locator('[data-theme-name]')).toHaveText(BASE_724)
  await expect(box.locator('[data-theme-line]')).toHaveText(DW.permanent(HOST_724))
  await expect(wizard(page)).toContainText(DW.chipNew(1))
  await wizard(page).locator('input[value="activate"]').focus()
  await page.keyboard.press('Tab')
  await expect(page.locator('#deploy-run')).toBeFocused()
})

test('7.24 · (c) `shipped`: the frozen name keeps 7.18a\'s "Theme" row — no box, no line, no pill — and the chip reads v2 → v3', async ({ page }) => {
  await destination724(page, 'shipped')
  await expect(wizard(page).locator('[data-first-deploy]')).toHaveCount(0)
  await expect(wizard(page).locator('[data-theme-new]')).toHaveCount(0)
  await expect(wizard(page).locator('[data-theme-line]')).toHaveCount(0)
  const row = wizard(page).locator('[data-theme-name]')
  await expect(row).toHaveText(BASE_724)
  expect(await row.evaluate((el) => el.previousElementSibling?.textContent)).toBe(DW.theme)
  await expect(wizard(page)).toContainText(DW.chip(3, 2))
  await expect(wizard(page)).not.toContainText(DW.chipNew(3))
  await expect(wizard(page)).not.toContainText(DW.permanent(HOST_724))
})

test('7.24 · (d) `taken`: another Inflozo project holds the base on the site — the name is suffixed -2 and the line says why, before the permanence sentence', async ({ page }) => {
  await destination724(page, 'taken')
  const box = wizard(page).locator('[data-theme-new]')
  await expect(box.locator('[data-theme-name]')).toHaveText(`${BASE_724}-2`)
  await expect(box.locator('[data-theme-line]')).toHaveText(`${DW.suffixed(BASE_724, HOST_724)} ${DW.permanent(HOST_724)}`)
  await expect(wizard(page)).toContainText(DW.chipNew(1))
  await expect(wizard(page).locator('[data-first-deploy]'), '`taken` is `full`: not the site\'s first deploy').toHaveCount(0)
})

test('7.24 · (e) the review: the pill only beside a theme row — no pill on a project with no site or on B15\'s Preview-only site, each a first deploy as production counts it, nor while the site picker is open; Esc back to Destination brings it again', async ({ page }) => {
  const pill = () => wizard(page).locator('[data-first-deploy]')
  for (const shape of ['unlinked', 'preview']) {
    await destination724(page, shape)
    await expect(wizard(page).locator('[data-theme-name]'), `${shape}: no theme row`).toHaveCount(0)
    await expect(pill(), `${shape}: no pill`).toHaveCount(0)
    await page.keyboard.press('Escape')
  }
  // the control, and the picker: `first` draws the pill; Switch opens the picker over it, which hides it; Esc comes back to it
  await destination724(page, 'first')
  await expect(pill()).toHaveText(DW.firstDeployPill)
  await wizard(page).locator('#deploy-switch').focus()
  await page.keyboard.press('Enter')
  await expect(sitePicker(page)).toBeVisible()
  await expect(pill(), 'the picker open: no theme row, no pill').toHaveCount(0)
  await page.keyboard.press('Escape')
  await expect(sitePicker(page)).toHaveCount(0)
  await expect(pill()).toHaveText(DW.firstDeployPill)
})

test('7.24 · (f) R-294: a theme that landed under another name than D1a\'s box showed is said on the ending — D2f and Live alike, one sentence; the control: the name the box showed says nothing more', async ({ page }) => {
  // `full`: the box said inflozo-pilot-sections; the deploy row the route answers names what Ghost was sent
  const MOVED = `${BASE_724}-2`
  const d2f = (themeName) => viewOf('done', { ...CHECKED, uploading: TIMED.uploading }, { deploy: deployOf({ themeName, status: 'uploaded' }) })
  const live = (themeName) => viewOf('done', { ...CHECKED, uploading: TIMED.uploading, activating: TIMED.activating, routes: { kind: 'live' } }, { deploy: deployOf({ themeName, status: 'live', activated: true }) })
  const shipThrough = async (mode, ending) => {
    await page.setExtraHTTPHeaders({ 'x-inflozo-harness-ship': 'full' })
    await page.unrouteAll({ behavior: 'ignoreErrors' })
    await plantDeploy(page, { preflight: PREFLIGHT, ship: [UPLOADING, ending] })
    await open(page)
    if (mode === 'upload') {
      await page.locator('#editor-ship + button').focus()
      await page.keyboard.press('Enter')
      await expect(shipMenu(page).locator('li button').first()).toBeFocused() // focused a frame after it opens (`lib/menu.ts`)
      await page.keyboard.press('ArrowDown')
      await page.keyboard.press('Enter')
      await expect(wizard(page).locator('input[value="upload"]')).toBeChecked()
    } else await openWizard(page)
    await expect(wizard(page).locator('[data-theme-name]')).toHaveText(BASE_724)
    await runChecks(page)
    const ship = page.locator('#deploy-ship')
    await expect(ship).not.toHaveAttribute('aria-disabled', 'true', { timeout: 15_000 })
    await ship.focus()
    await page.keyboard.press('Enter')
    await expect(wizard(page).locator('#deploy-title')).toHaveText(mode === 'upload' ? DW.uploadOnlyTitle : DW.liveTitle, { timeout: 15_000 })
  }
  await shipThrough('upload', d2f(MOVED))
  await expect(wizard(page).locator('[data-theme-moved]')).toHaveText(DW.themeMoved(MOVED, BASE_724))
  await shipThrough('activate', live(MOVED))
  await expect(wizard(page).locator('[data-theme-moved]')).toHaveText(DW.themeMoved(MOVED, BASE_724))
  // the control: the name the box showed landed — nothing more is said
  await shipThrough('activate', live(BASE_724))
  await expect(wizard(page).locator('[data-theme-moved]')).toHaveCount(0)
})

/* ── STORY 7.25 — THE TWO LIMITS AND THE SITE'S LOCK, SAID WHERE 7.18a SAYS A REFUSAL (R-74: no frame, nothing drawn) ──
   The route's 429 carries AD-24's envelope as JSON; the wizard keeps its `message` and says it in Run checks' and Ship it's own
   refusal line (`#deploy-refused`), politely, as it says a 423 or a 422. A switch the chosen site's lock refused says the running
   sentence in the picker's line (`#deploy-switch-refused`). The real counts, the real lock and Ghost are walk step 125's. */

/** the deploy route answering a POST of `intent` with a 429 and the envelope — every other request left to `plantDeploy` — and
 *  every body it refused kept; `off()` lets the next press through */
async function limited(page, intent, envelope) {
  const refused = []
  let on = true
  await page.route((url) => DEPLOY_PATH.test(url.pathname), (route) => {
    const req = route.request()
    if (!on || req.method() !== 'POST' || req.postDataJSON()?.intent !== intent) return route.fallback()
    refused.push(req.postDataJSON())
    return route.fulfill({ status: 429, contentType: 'application/json', headers: { 'Cache-Control': 'no-store' }, body: JSON.stringify(envelope) })
  })
  return { refused, off: () => void (on = false) }
}

test('7.25 · (a) Run checks over the compile budget (429): the budget\'s sentence in Run checks\' refusal line, said politely, nothing started — and Run checks reachable again, its next press checking', async ({ page }) => {
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-ship': 'full' })
  const sent = await plantDeploy(page, { preflight: PREFLIGHT })
  const words = DW.budget(12)
  const limit = await limited(page, 'preflight', { code: 'compile_budget', message: words })
  await open(page)
  await openWizard(page)
  await runChecksRefused(page, words)
  await expect.poll(() => deploySaid(page), { message: 'said politely' }).toBe(words)
  expect(limit.refused.map((b) => b.intent)).toEqual(['preflight'])
  expect(sent, 'no job was started').toEqual([])
  const run = page.locator('#deploy-run')
  await expect(run).not.toHaveAttribute('aria-disabled', 'true')
  await expect(run).not.toHaveAttribute('aria-busy', 'true')
  // reachable again: the minutes pass, and the same press checks
  limit.off()
  await runChecks(page)
  expect(sent.map((b) => b.intent)).toEqual(['preflight'])
  await expect(page.locator('#deploy-refused')).toHaveCount(0)
})

test('7.25 · (b) Ship it over the site\'s limit (429): the limit\'s sentence in Ship it\'s refusal line, said politely, nothing shipped — the check still ready to ship', async ({ page }) => {
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-ship': 'full' })
  const sent = await plantDeploy(page, { preflight: PREFLIGHT })
  await open(page)
  await openWizard(page)
  await runChecks(page)
  const ship = page.locator('#deploy-ship')
  await expect(ship).not.toHaveAttribute('aria-disabled', 'true', { timeout: 15_000 })
  const words = DW.siteLimit('ghost6.inflozo.com', 12)
  const limit = await limited(page, 'ship', { code: 'deploy_rate_limited', message: words })
  await ship.focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('#deploy-refused')).toHaveText(words, { timeout: 15_000 })
  await expect.poll(() => deploySaid(page), { message: 'said politely' }).toBe(words)
  expect(limit.refused.map((b) => [b.intent, b.mode])).toEqual([['ship', 'activate']])
  expect(sent.map((b) => b.intent), 'only the Pre-flight reached the route').toEqual(['preflight'])
  // the check is still resting, ready to ship again once the minutes pass
  await expect(wizard(page)).toHaveAttribute('data-deploy-wizard', 'check')
  await expect(ship).not.toHaveAttribute('aria-disabled', 'true')
  await expect(ship).not.toHaveAttribute('aria-busy', 'true')
})

test('7.25 · (d) the Review: a Ship it whose site\'s lock was held past the wait (`deploy_running`, nothing sent, no shipping stage entered) ends on S8d′ — the ship rail, "Uploading to Ghost failed" and the running sentence — never Check\'s greyed Ship it', async ({ page }) => {
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-ship': 'full' })
  const running = DEPLOY.deployError('deploy_running', { host: '' })
  await plantDeploy(page, { preflight: PREFLIGHT, ship: [viewOf('failed', CHECKED, { error: running, deploy: deployOf({ status: 'failed' }) })] })
  await open(page)
  await openWizard(page)
  await runChecks(page)
  const ship = page.locator('#deploy-ship')
  await expect(ship).not.toHaveAttribute('aria-disabled', 'true', { timeout: 15_000 })
  await ship.focus()
  await page.keyboard.press('Enter')
  await expect(wizard(page).locator('#deploy-title')).toHaveText(DW.stageFailed(DEPLOY.STAGE_NAMES.uploading), { timeout: 15_000 })
  await expect(wizard(page)).toHaveAttribute('data-deploy-wizard', 'ship')
  await expect(wizard(page)).toContainText(DW.running)
  await expect(page.locator('#deploy-ship-reason')).toHaveCount(0)
})

test('7.25 · (e) the Review: a Re-activate whose site\'s lock was held past the wait — the theme still uploaded — ends under "Activating failed" with the running sentence, nothing sent', async ({ page }) => {
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-ship': 'shipped' })
  const running = DEPLOY.deployError('deploy_running', { host: '' })
  const uploaded = { deploy: deployOf({ version: '3.0.0', status: 'uploaded' }), previous: 2 }
  const d2f = viewOf('done', { ...CHECKED, uploading: TIMED.uploading }, uploaded)
  await plantDeploy(page, { preflight: PREFLIGHT, ship: [UPLOADING, d2f], activate: [d2f, viewOf('failed', { ...CHECKED, uploading: TIMED.uploading }, { ...uploaded, error: running })] })
  await open(page)
  await openWizard(page)
  await runChecks(page)
  const ship = page.locator('#deploy-ship')
  await expect(ship).not.toHaveAttribute('aria-disabled', 'true', { timeout: 15_000 })
  await ship.focus()
  await page.keyboard.press('Enter')
  await expect(wizard(page).locator('#deploy-title')).toHaveText(DW.uploadOnlyTitle, { timeout: 15_000 })
  await page.locator('#deploy-reactivate').focus()
  await page.keyboard.press('Enter')
  await expect(wizard(page).locator('#deploy-title')).toHaveText(DW.stageFailed(DEPLOY.STAGE_NAMES.activating), { timeout: 15_000 })
  await expect(wizard(page)).toContainText(DW.running)
})

test('7.25 · (c) a switch the chosen site\'s lock refused (DW-379): the running sentence in the picker\'s refusal line, said politely, nothing linked — the picker still open', async ({ page }) => {
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-ship': 'unlinked', 'x-inflozo-harness-switch': 'busy' })
  await open(page)
  await openWizard(page)
  await wizard(page).locator('#deploy-choose').focus()
  await page.keyboard.press('Enter')
  await expect(sitePicker(page)).toBeVisible()
  await page.locator('#deploy-pick-use').focus()
  await page.keyboard.press('Enter')
  await expect(sitePicker(page).locator('#deploy-switch-refused')).toHaveText(DW.running, { timeout: 15_000 })
  await expect.poll(() => deploySaid(page), { message: 'said politely' }).toBe(DW.running)
  await expect(sitePicker(page)).toBeVisible()
  await expect(page.locator('#deploy-pick-use')).not.toHaveAttribute('aria-busy', 'true')
  // the control: the same switch with the lock free lands
  await page.keyboard.press('Escape')
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-ship': 'unlinked' })
  await open(page)
  await openWizard(page)
  await wizard(page).locator('#deploy-choose').focus()
  await page.keyboard.press('Enter')
  await page.locator('#deploy-pick-use').focus()
  await page.keyboard.press('Enter')
  await expect(sitePicker(page)).toHaveCount(0, { timeout: 15_000 })
})

/* ── Story 7.26 — the theme export (FR-J12; S4d's Download theme, S8a′, D8g in export words, the window from S8b's rows; DW-405;
   UX-DR12, R-98) ────────────────────────────────────────────────────────────────────────────────────────────────────────────
   The harness has no database, so the export route never answers here: each journey answers `projects/[id]/export` through
   `page.route` — its POST the job id (or a 429), each GET the next CANNED view (`ExportView`, the route's own wire) — and its signed
   download through `fakeSigned`. The real route, both real gscans, the zip and T1 are walk step 126's. Pointer-free. */

const EW = DEPLOY.EXPORT_WORDS
const EXPORT_PATH = new RegExp(`/projects/${HARNESS_PROJECT_ID}/export$`)
const EXPORT_DOWNLOAD = (url) => url.pathname.endsWith(`/projects/${HARNESS_PROJECT_ID}/export/download`)
const EXPORT_ZIP = 'inflozo-pilot-sections.zip'
const exportWindow = (page) => page.locator('dialog#export-window')
const exportViewOf = (stage, timings, error = null) => ({ job: { id: 'job-726', stage, error, timings } })
const EXPORT_RUN = [
  exportViewOf('queued', {}),
  exportViewOf('compiling', { compiling: { at: AT } }),
  exportViewOf('checking', { compiling: TIMED.compiling, checking: { at: AT } }),
]
const EXPORTED = [...EXPORT_RUN, exportViewOf('done', { compiling: TIMED.compiling, checking: { ...TIMED.checking, warnings: 2 } })]

/** the export route, answered: POST → `post` (by default 202 and the job id), each GET → the next of `views` (its last repeated) */
async function plantExport(page, views, post = { status: 202, body: { job: 'job-726' } }) {
  const sent = []
  const polled = []
  let n = 0
  await page.route((url) => EXPORT_PATH.test(url.pathname), (route) => {
    const req = route.request()
    if (req.method() === 'POST') {
      sent.push(req.postDataJSON())
      return route.fulfill({ status: post.status, contentType: 'application/json', body: JSON.stringify(post.body) })
    }
    polled.push(new URL(req.url()).searchParams.get('job'))
    const view = views[Math.min(n, views.length - 1)]
    n += 1
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(view) })
  })
  return { sent, polled }
}
/** every sentence the export window's polite region says from now on, in order (the window mounts later, so the body is watched) */
async function hearExport(page) {
  await page.evaluate(() => {
    window.__exportSaid = []
    new MutationObserver(() => {
      const words = document.querySelector('[data-export-said]')?.textContent ?? ''
      if (words !== '' && window.__exportSaid.at(-1) !== words) window.__exportSaid.push(words)
    }).observe(document.body, { childList: true, subtree: true, characterData: true })
  })
}
const heardExport = (page) => page.evaluate(() => window.__exportSaid ?? [])
/** Ship it ▾ → Download theme, from the keyboard: S4d's row after Deploy only */
async function openExportRow(page) {
  await page.locator('#editor-ship + button').focus()
  await page.keyboard.press('Enter')
  await expect(shipMenu(page).locator('li button').first()).toBeFocused() // focused a frame after it opens (`lib/menu.ts`)
  const row = shipMenu(page).locator('li button').nth(2)
  await expect(row).toContainText(EW.row)
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('ArrowDown')
  await expect(row).toBeFocused()
  await page.keyboard.press('Enter')
}

test('7.26 · (a) Ship it ▾ → Download theme: the window draws S8b\'s rows as the export runs — each stage said politely — and, done, the zip is followed at once and saved under the export\'s name, then the ready line and Download again, which downloads it again; Close gives focus back to Ship it', async ({ page }) => {
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-ship': 'full' })
  const { sent, polled } = await plantExport(page, EXPORTED)
  const signed = await fakeSigned(page, EXPORT_DOWNLOAD, EXPORT_ZIP)
  await open(page)
  await hearExport(page)
  const first = page.waitForEvent('download')
  await openExportRow(page)
  await expect(exportWindow(page)).toBeVisible()
  await expect(page.locator('#export-title')).toHaveText(EW.title)
  await expect(exportWindow(page)).toContainText(EW.body)
  const download = await first
  expect(download.suggestedFilename()).toBe(EXPORT_ZIP)
  await expect(exportWindow(page)).toHaveAttribute('data-export-window', 'done')
  // S8b's two rows, done: the compile's time and size, the checks' counts (0 errors — a blocked export never ends done)
  await expect(exportWindow(page)).toContainText(EW.compiled)
  await expect(exportWindow(page)).toContainText(EW.compiledMeta(1400, 240_000))
  await expect(exportWindow(page)).toContainText(EW.checked)
  await expect(exportWindow(page)).toContainText(EW.checkedMeta(2))
  await expect(page.locator('[data-export-ready]')).toHaveText(EW.ready)
  expect(sent, 'one export asked, with this tab\'s lock session').toHaveLength(1)
  expect(typeof sent[0].session === 'string' && sent[0].session.length > 0).toBe(true)
  expect(polled.every((job) => job === 'job-726')).toBe(true)
  expect(signed.asked, 'the download asked once').toHaveLength(1)
  // UX-DR12: each stage as it started, then the ready line
  await expect.poll(async () => (await heardExport(page)).join(' | '), { timeout: 15_000 }).toContain(EW.ready)
  const said = (await heardExport(page)).join(' ')
  expect(said.indexOf(EW.sayCompiling)).toBeGreaterThanOrEqual(0)
  expect(said.indexOf(EW.sayChecking)).toBeGreaterThan(said.indexOf(EW.sayCompiling))
  expect(said.indexOf(EW.ready)).toBeGreaterThan(said.indexOf(EW.sayChecking))
  // Download again: the same signed Download, followed again
  const again = page.locator('#export-download')
  await expect(again).toContainText(EW.again)
  await again.focus()
  const [second] = await Promise.all([page.waitForEvent('download'), page.keyboard.press('Enter')])
  expect(second.suggestedFilename()).toBe(EXPORT_ZIP)
  expect(signed.asked).toHaveLength(2)
  await page.locator('#export-close').focus()
  await page.keyboard.press('Enter')
  await expect(exportWindow(page)).toHaveCount(0)
  await expect(shipIt(page)).toBeFocused()
})

test('7.26 · (b) reading along, Download theme opens D8g in export words on Wait; Esc closes it with no window, and a refused take-over keeps its sentence and opens nothing', async ({ page }) => {
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-ship': 'full', 'x-inflozo-harness-lock': 'reader' })
  const { sent } = await plantExport(page, EXPORTED)
  await open(page)
  const d8g = page.locator('dialog:has(#editor-export-takeover-title)')
  await openExportRow(page)
  await expect(d8g).toBeVisible()
  await expect(page.locator('#editor-export-takeover-title')).toHaveText(LOCK.LOCK_COPY.exportTitle)
  await expect(d8g).toContainText(LOCK.LOCK_COPY.exportBody)
  await expect(d8g.getByRole('button', { name: LOCK.LOCK_COPY.wait })).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(d8g).toBeHidden()
  await page.waitForTimeout(400)
  await expect(exportWindow(page)).toHaveCount(0)
  // the ship's D8g is not this one: its words never show
  await expect(page.locator('dialog:has(#editor-ship-takeover-title)')).toBeHidden()
  // asked again, Take over and download (R-297): the harness's lock route reaches no database, so the take-over is refused and said
  await openExportRow(page)
  await expect(d8g).toBeVisible()
  const was = await said(page)
  const confirm = d8g.getByRole('button', { name: LOCK.LOCK_COPY.exportConfirm })
  await confirm.focus()
  await page.keyboard.press('Enter')
  await expect.poll(async () => { const s = await said(page); return s !== was && s === LOCK.LOCK_COPY.unreachable }, { timeout: 15_000 }).toBe(true)
  await page.waitForTimeout(400)
  await expect(exportWindow(page)).toHaveCount(0)
  expect(sent, 'nothing exported').toEqual([])
})

test('7.26 · (c) the compile budget reached (429): the export\'s own sentence — the budget\'s first, then when the theme can be downloaded again — in the window, said politely; nothing polled', async ({ page }) => {
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-ship': 'full' })
  const words = EW.budget(12)
  expect(words.startsWith(DEPLOY.BUDGET_FIRST)).toBe(true)
  const { sent, polled } = await plantExport(page, EXPORTED, { status: 429, body: { code: 'compile_budget', message: words } })
  await open(page)
  await hearExport(page)
  await openExportRow(page)
  await expect(page.locator('#export-refused')).toHaveText(words, { timeout: 15_000 })
  await expect(exportWindow(page)).toHaveAttribute('data-export-window', 'refused')
  await expect.poll(async () => (await heardExport(page)).join(' ')).toContain(words)
  expect(sent).toHaveLength(1)
  expect(polled, 'no job, so nothing polled').toEqual([])
  await expect(page.locator('#export-download')).toHaveCount(0)
})

test('7.26 · (d) a gate blocks: the window ends on S8d′\'s failed row — "Checking failed" — with the finding\'s message, said politely; nothing downloaded', async ({ page }) => {
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-ship': 'full' })
  await plantExport(page, [...EXPORT_RUN, exportViewOf('failed', { compiling: TIMED.compiling, checking: { ...TIMED.checking, warnings: 0 } }, ERROR)])
  const signed = await fakeSigned(page, EXPORT_DOWNLOAD, EXPORT_ZIP)
  await open(page)
  await hearExport(page)
  await openExportRow(page)
  await expect(exportWindow(page)).toHaveAttribute('data-export-window', 'failed', { timeout: 15_000 })
  await expect(exportWindow(page)).toContainText(DW.stageFailed('Checking'))
  await expect(exportWindow(page).locator('[data-export-failed]')).toContainText(ERROR.message)
  await expect(exportWindow(page)).toContainText(EW.compiled)
  await expect.poll(async () => (await heardExport(page)).join(' '), { timeout: 15_000 }).toContain(ERROR.message)
  await expect(page.locator('#export-download')).toHaveCount(0)
  expect(signed.asked, 'nothing downloaded').toEqual([])
})

test('7.26 · (e) S8a′: Destination on a Preview-only site says the plan takes no custom theme, offers Download theme and Which Ghost plans work? ↗ and no Run checks; its Download theme closes the wizard and opens the export window', async ({ page }) => {
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-ship': 'preview' })
  await plantExport(page, EXPORTED)
  await fakeSigned(page, EXPORT_DOWNLOAD, EXPORT_ZIP)
  await open(page)
  await openWizard(page)
  await expect(wizard(page)).toHaveAttribute('data-deploy-wizard', 'destination')
  const block = wizard(page).locator('[data-preview-only]')
  await expect(block).toContainText(DW.previewOnly)
  await expect(block.getByRole('link', { name: new RegExp(DW.plans.replace(/[?↗]/g, '.')) })).toHaveAttribute('href', DEPLOY.GHOST_PLANS_HELP)
  await expect(wizard(page).locator('#deploy-run')).toHaveCount(0)
  const download = page.locator('#deploy-export')
  await expect(download).toContainText(EW.row)
  await download.focus()
  await page.keyboard.press('Enter')
  await expect(wizard(page)).toHaveCount(0)
  await expect(exportWindow(page)).toBeVisible()
  await expect(exportWindow(page)).toHaveAttribute('data-export-window', 'done', { timeout: 15_000 })
})

test('7.26 · (g) unsent edits: the window flushes first, and work the flush cannot send says Run checks\' own sentence in the window — no export asked', async ({ page }) => {
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-ship': 'full' })
  const { sent } = await plantExport(page, EXPORTED)
  // the save is refused, so the edit stays unsent (7.18a's own way)
  await page.route('**/sync', (route) => route.fulfill({ status: 503, body: '' }))
  await open(page)
  const { page: own } = await rows(page)
  await select(page, own[0])
  await page.keyboard.press('ControlOrMeta+d')
  await expect.poll(async () => (await rows(page)).page.length).toBe(own.length + 1)
  await openExportRow(page)
  await expect(page.locator('#export-refused')).toHaveText(DW.editsUnsent, { timeout: 20_000 })
  await expect(exportWindow(page)).toHaveAttribute('data-export-window', 'refused')
  expect(sent, 'no export was asked for').toEqual([])
})

test('7.26 (review) · (h) the window\'s other endings: a 423 says the lock\'s sentence and a 401 the signed-out one (never "our side"); an unreadable routing ends on its way out, Start again on Routes & Templates; a checker that could not answer is said as the export\'s own infrastructure, never its pin or "your site"', async ({ page }) => {
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-ship': 'full' })
  await open(page)
  const closeWindow = async () => {
    await page.locator('#export-close').focus()
    await page.keyboard.press('Enter')
    await expect(exportWindow(page)).toHaveCount(0)
    await page.unrouteAll()
  }
  for (const [status, words] of [[423, LOCK.LOCK_COPY.reading], [401, SIGNED.SIGNED_WORDS.signedOut]]) {
    const { polled } = await plantExport(page, EXPORTED, { status, body: {} })
    await openExportRow(page)
    await expect(page.locator('#export-refused'), String(status)).toHaveText(words, { timeout: 15_000 })
    expect(polled, `${status}: no job, nothing polled`).toEqual([])
    await closeWindow()
  }
  // an unreadable routing: Pre-flight's own way out, at its prefixed address
  await plantExport(page, [exportViewOf('compiling', { compiling: { at: AT } }), exportViewOf('failed', { compiling: { at: AT } }, DEPLOY.deployError('routes_unreadable', { host: '' }))])
  await openExportRow(page)
  await expect(exportWindow(page)).toHaveAttribute('data-export-window', 'failed', { timeout: 15_000 })
  await expect(exportWindow(page).locator('[data-export-failed]')).toContainText(DW.routesUnreadable)
  const out = exportWindow(page).getByRole('link', { name: DW.routesStartAgain })
  await expect(out).toHaveAttribute('href', `/app${ROUTES_LIB.resetRoutingPath(HARNESS_PROJECT_ID)}`)
  await closeWindow()
  // a pinned checker that could not run (its pin moved): ours, in the export's words — never "nothing was sent to your site", never the pin
  const pinned = VERDICT.failed(6, '6.4.2', { installed: '6.4.3', pinned: '6.4.2' }).errors[0]
  await plantExport(page, [...EXPORT_RUN, exportViewOf('failed', { compiling: TIMED.compiling, checking: { ...TIMED.checking, warnings: 0 } }, pinned)])
  await openExportRow(page)
  await expect(exportWindow(page)).toHaveAttribute('data-export-window', 'failed', { timeout: 15_000 })
  await expect(exportWindow(page).locator('[data-export-failed]')).toHaveText(EW.infrastructure)
  await expect(exportWindow(page)).not.toContainText(pinned.message)
  await expect(exportWindow(page)).not.toContainText('6.4.3')
  await closeWindow()
})

test('7.26 · (f) DW-405: the export\'s download answered 404 — the gone sentence under Download again, no ready line, the editor where it was; Download again then downloads once the file is there', async ({ page }) => {
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-ship': 'full' })
  await plantExport(page, EXPORTED)
  const plan = { status: 404 }
  await fakeSigned(page, EXPORT_DOWNLOAD, EXPORT_ZIP, plan)
  await open(page)
  const url = page.url()
  await openExportRow(page)
  await expect(page.locator('#export-download-said')).toHaveText(SGW.gone, { timeout: 15_000 })
  await expect(page.locator('[data-export-ready]')).toHaveCount(0)
  expect(page.url(), 'the editor stays').toBe(url)
  await expect(exportWindow(page)).toBeVisible()
  plan.status = 200
  const again = page.locator('#export-download')
  await again.focus()
  const [download] = await Promise.all([page.waitForEvent('download'), page.keyboard.press('Enter')])
  expect(download.suggestedFilename()).toBe(EXPORT_ZIP)
  await expect(page.locator('#export-download-said')).toHaveText('')
  await expect(page.locator('[data-export-ready]')).toHaveText(EW.ready)
})

/* ── Story 7.27a — the library's updates and the consent step (FR-J14, B14b, R-301) ──────────────────────────────────────────
   The harness's `x-inflozo-harness-ship: updates` is `shipped` with its baseline built from release 1 and Three Up on it, so the
   real changelog's releases since are pending — the rows are the SERVER'S OWN (`updatesFor`), asked here the same way, never
   written down. The route is never reached here: its consent 409 is answered through `page.route` (`askedConsent`), as every other
   answer of the deploy route is. The real route, the real baseline and the real rows are walk step 127's. */

const UPD = await import(new URL('../../apps/web/lib/library-updates.ts', import.meta.url).href)
const UPD_SERVER = await import(new URL('../../apps/web/server/library-updates.ts', import.meta.url).href)
const UW = UPD.UPDATE_WORDS
const LIB_DESIGN_NAME = (id) => JSON.parse(readFileSync(new URL(`../../packages/library/designs/${id}/design.json`, import.meta.url), 'utf8')).name
/** what the harness's `updates` shape carries, as the server shapes it */
const PENDING = UPD_SERVER.updatesFor({ since: 1, manifest: [{ sectionId: 'harness', designId: 'a17/1', template: 'index.hbs' }], preset: 'paper' })
/** a later release the customer has not seen: the route's fresh rows for a stale consent */
const FRESH = { version: `${PENDING.version}9`, rows: [...PENDING.rows, { kind: 'other', title: UW.shared.gscan, lines: ['A newer check of Ghost\'s own.'] }] }

/** the route's consent check, answered: a Run checks whose `library` is not `version` is refused 409 with these rows — the
 *  route's envelope; the right release passes on to the planted route. Each POST it saw is kept */
async function askedConsent(page, updates) {
  const asked = []
  const now = { updates }
  await page.route((url) => DEPLOY_PATH.test(url.pathname), (route) => {
    const req = route.request()
    const body = req.method() === 'POST' ? req.postDataJSON() : null
    if (body?.intent !== 'preflight') return route.fallback()
    asked.push(body)
    if (now.updates === null || body.library === now.updates.version) return route.fallback()
    return route.fulfill({ status: 409, contentType: 'application/json', headers: { 'Cache-Control': 'no-store' }, body: JSON.stringify({ code: 'library_update', message: UPD.updatesTitle(now.updates.rows), detail: now.updates }) })
  })
  return { asked, now }
}
/** B14b drawn: its title, caveat, every row with its lines and chip (shown and spoken), the history line, the presses and the foot */
async function expectUpdatesStep(page, updates) {
  await expect(wizard(page)).toHaveAttribute('data-deploy-wizard', 'updates')
  await expect(wizard(page).locator('#deploy-title')).toHaveText(UPD.updatesTitle(updates.rows))
  await expect(wizard(page).locator('[data-updates-body]')).toHaveText(UPD.updatesBody(updates.rows))
  const rows = wizard(page).locator('[data-update-row]')
  await expect(rows).toHaveCount(updates.rows.length)
  for (const [i, row] of updates.rows.entries()) {
    await expect(rows.nth(i).locator('[data-update-title]')).toHaveText(row.title)
    await expect(rows.nth(i).locator('[data-update-line]')).toHaveText(row.lines)
    const chip = rows.nth(i).locator('[data-update-chip]')
    if (row.from === undefined) await expect(chip).toHaveCount(0)
    else {
      await expect(chip.locator('[aria-hidden]')).toHaveText(UW.chip(row.from, row.to))
      await expect(chip.locator('.sr-only')).toHaveText(UW.chipSaid(row.from, row.to))
    }
  }
  await expect(wizard(page).locator('[data-updates-history]')).toHaveText(UW.history)
  await expect(page.locator('#deploy-update-ship')).toHaveAccessibleName(UW.update)
  await expect(page.locator('#deploy-updates-not-now')).toHaveAccessibleName(UW.notNow)
  await expect(wizard(page).locator('[data-updates-foot]')).toHaveText(UW.foot)
}

test('7.27a · (a) Ship it → Next → the Updates step (B14b): the rail grows, its title said as it opens, focus on Update and ship, every row read — Not now closes with focus on Ship it and posts nothing; the next Ship it asks again, and Update and ship is busy "Starting…" while it posts `library`, then checks', async ({ page }) => {
  expect(PENDING, 'the control: the harness\'s baseline has updates pending').not.toBeNull()
  expect(PENDING.rows[0], 'DW-348 is the library\'s first release (R-302)').toMatchObject({ kind: 'design', title: LIB_DESIGN_NAME('a17/1'), from: 1 })
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-ship': 'updates' })
  const sent = await plantDeploy(page, { preflight: PREFLIGHT })
  await open(page)
  await openWizard(page)
  await expect(wizard(page).locator('ol li')).toHaveText(DEPLOY.stepsFor({ safety: false, backup: false, updates: true }).map((s, i) => new RegExp(`^${i + 1}\\s*${s.label}$`)))
  await expect(page.locator('#deploy-run'), 'nothing starts from Destination while consent is owed').toHaveCount(0)
  await page.locator('#deploy-next').focus()
  await page.keyboard.press('Enter')
  await expectUpdatesStep(page, PENDING)
  await expect(page.locator('#deploy-update-ship')).toBeFocused()
  await expect.poll(() => deploySaid(page), { message: 'its title said as it opens (UX-DR12)' }).toBe(UPD.updatesTitle(PENDING.rows))
  // Not now: Tab to it, Enter — closed, nothing posted, focus back on Ship it
  await page.keyboard.press('Tab')
  await expect(page.locator('#deploy-updates-not-now')).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(wizard(page)).toHaveCount(0)
  await expect(shipIt(page)).toBeFocused()
  expect(sent, 'Not now posts nothing').toEqual([])
  // the next Ship it asks again; Update and ship is busy until the route answers (R-98)
  await openWizard(page)
  await page.locator('#deploy-next').focus()
  await page.keyboard.press('Enter')
  await expectUpdatesStep(page, PENDING)
  let release
  const held = new Promise((r) => (release = r))
  await page.route((url) => DEPLOY_PATH.test(url.pathname), async (route) => {
    if (route.request().method() === 'POST') await held
    return route.fallback()
  })
  await page.keyboard.press('Enter')
  const press = page.locator('#deploy-update-ship')
  await expect(press).toHaveAttribute('aria-busy', 'true')
  await expect(press).toHaveAttribute('aria-disabled', 'true')
  await expect(press).toContainText(UW.starting)
  release()
  await expect(wizard(page)).toHaveAttribute('data-deploy-wizard', 'check', { timeout: 15_000 })
  expect(sent.map((b) => [b.intent, b.library]), 'the consented release rides Run checks').toEqual([['preflight', PENDING.version]])
  // Updates is answered: ticked on the rail behind Check
  await expect(wizard(page).locator('ol li').nth(1)).toHaveText(new RegExp(`${UW.step}$`))
})

test('7.27a · (b) a page that knew of no update (or a stale consent): Run checks answered 409 `library_update` opens the Updates step on the route\'s own rows — the rail grows, the title said; a release landing before Update and ship redraws the step on the fresher rows and says it again; the right release then checks', async ({ page }) => {
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-ship': 'full' })
  const sent = await plantDeploy(page, { preflight: PREFLIGHT })
  const consent = await askedConsent(page, PENDING)
  await open(page)
  await openWizard(page)
  await expect(wizard(page).locator('ol li'), 'nothing pending at mount: the rail without Updates').toHaveCount(DEPLOY.stepsFor({ safety: false, backup: false }).length)
  await page.locator('#deploy-run').focus()
  await page.keyboard.press('Enter')
  await expectUpdatesStep(page, PENDING)
  // the rail grew: Destination behind it (ticked, so no number), Updates current
  await expect(wizard(page).locator('ol li')).toHaveText(DEPLOY.stepsFor({ safety: false, backup: false, updates: true }).map((s) => new RegExp(`${s.label}$`)))
  await expect(wizard(page).locator('ol li[aria-current="step"]')).toHaveText(new RegExp(`${UW.step}$`))
  await expect(page.locator('#deploy-update-ship')).toBeFocused()
  await expect.poll(() => deploySaid(page)).toBe(UPD.updatesTitle(PENDING.rows))
  expect(sent, 'no job started').toEqual([])
  // a release lands meanwhile: the consent is stale, and the step is redrawn on the route's fresher rows, its title said again
  consent.now.updates = FRESH
  await page.keyboard.press('Enter')
  await expectUpdatesStep(page, FRESH)
  await expect.poll(() => deploySaid(page), { message: 'said again' }).toBe(UPD.updatesTitle(FRESH.rows))
  await expect(page.locator('#deploy-update-ship')).toBeFocused()
  expect(sent, 'still no job').toEqual([])
  await page.keyboard.press('Enter')
  await expect(wizard(page)).toHaveAttribute('data-deploy-wizard', 'check', { timeout: 15_000 })
  expect(consent.asked.map((b) => b.library ?? null)).toEqual([null, PENDING.version, FRESH.version])
  expect(sent.map((b) => b.library)).toEqual([FRESH.version])
})

test('7.27a · (c) Ship it whose stale re-make met a release touching the site ends `library_update` on Check — Ship it greyed with "Run checks again…" said — and Back, Run checks: the route\'s 409 opens the Updates step', async ({ page }) => {
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-ship': 'full' })
  const moved = DEPLOY.deployError('library_update', { host: '' })
  await plantDeploy(page, { preflight: PREFLIGHT, ship: [viewOf('failed', CHECKED, { error: moved, deploy: deployOf({ status: 'failed' }) })] })
  await open(page)
  await openWizard(page)
  await runChecks(page)
  const ship = page.locator('#deploy-ship')
  await expect(ship).not.toHaveAttribute('aria-disabled', 'true', { timeout: 15_000 })
  // the release lands now: the next Run checks is refused for consent
  await askedConsent(page, PENDING)
  await ship.focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('#deploy-ship-reason')).toHaveText(DW.libraryMoved, { timeout: 15_000 })
  await expect(wizard(page)).toHaveAttribute('data-deploy-wizard', 'check')
  await expect(ship).toHaveAttribute('aria-disabled', 'true')
  await expect.poll(() => deploySaid(page)).toContain(DW.libraryMoved)
  await page.locator('#deploy-back').focus()
  await page.keyboard.press('Enter')
  await expect(wizard(page)).toHaveAttribute('data-deploy-wizard', 'destination')
  await page.locator('#deploy-run').focus()
  await page.keyboard.press('Enter')
  await expectUpdatesStep(page, PENDING)
})

/** the editor's lock route answered as this tab's own row (the holder), or as another session's (reading along) — so the lock
 *  LANDS, which an ask carried on the address waits for (the harness's own lock route reaches no database) */
async function lockAnswered(page, holder) {
  await page.unroute('**/lock')
  const row = (who, generation) => ({ holderSessionId: who, generation, unsyncedEdits: 0, ageMs: 0, nudgeRequestedBy: null, nudgeAgeMs: null, request: null })
  await page.route('**/lock', (route) => {
    const { session } = JSON.parse(route.request().postData() ?? '{}')
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(holder ? { row: row(session, 1), held: true, won: true } : { row: row('another-session', 1), held: false, won: false }) })
  })
}

test('7.27a · (d) B14a\'s Review and redeploy lands on `?ship=1`: the wizard opens once, on Destination, and the address loses the ask — a reload opens nothing; a session reading along meets D8g in Ship it\'s words first', async ({ page }) => {
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-ship': 'updates' })
  await lockAnswered(page, true)
  await page.goto(`${HARNESS}?ship=1`)
  await expect(wizard(page)).toHaveAttribute('data-deploy-wizard', 'destination', { timeout: 20_000 })
  expect(new URL(page.url()).searchParams.has('ship'), 'read once').toBe(false)
  await expect(page.locator('#deploy-next')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(wizard(page)).toHaveCount(0)
  await page.reload()
  await expect(canvasFrame(page).locator('#canvas > *').first()).toBeVisible()
  await page.waitForTimeout(600)
  await expect(wizard(page), 'a reload asks nothing').toHaveCount(0)
  // reading along: D8g first (Ship it's own take-over), never the wizard
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-ship': 'updates', 'x-inflozo-harness-lock': 'reader' })
  await lockAnswered(page, false)
  await page.goto(`${HARNESS}?ship=1`)
  const d8g = page.locator('dialog:has(#editor-ship-takeover-title)')
  await expect(d8g).toBeVisible({ timeout: 20_000 })
  await expect(page.locator('#editor-ship-takeover-title')).toHaveText(LOCK.LOCK_COPY.shipTitle)
  await expect(wizard(page)).toHaveCount(0)
  expect(new URL(page.url()).searchParams.has('ship')).toBe(false)
})

test('7.27a · (e) Backup owed and updates pending (the review): the rail grows both, Backup\'s confirm reads Next and goes on to the Updates step posting nothing; Esc there closes the wizard, focus on Ship it, nothing posted', async ({ page }) => {
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-ship': 'updates', 'x-inflozo-harness-backup': 'self', 'x-inflozo-harness-token': 'held' })
  const sent = await plantDeploy(page, { preflight: PREFLIGHT })
  await open(page)
  await openWizard(page)
  await expect(wizard(page).locator('ol li')).toHaveText(DEPLOY.stepsFor({ safety: false, backup: true, updates: true }).map((s, i) => new RegExp(`^${i + 1}\\s*${s.label}$`)))
  await toGate(page)
  for (const id of [...GATE_ROWS.map((r) => `deploy-gate-${r}`), 'deploy-gate-confirm']) await tick(page, id)
  const press = page.locator('#deploy-backup-run')
  // the control first: the label is the onward rule's — Updates still to come, so Next, and nothing starts
  await expect(press, 'Backup\'s press while the Updates step is still to come').toHaveAccessibleName(DW.next)
  await press.focus()
  await page.keyboard.press('Enter')
  await expectUpdatesStep(page, PENDING)
  await expect(page.locator('#deploy-update-ship')).toBeFocused()
  expect(sent, 'Backup\'s Next posts nothing').toEqual([])
  // Esc on the step: the wizard closes, focus back on Ship it, nothing posted (Not now's twin)
  await page.keyboard.press('Escape')
  await expect(wizard(page)).toHaveCount(0)
  await expect(shipIt(page)).toBeFocused()
  expect(sent, 'Esc posts nothing').toEqual([])
})

/* ── Story 7.27b — the backward-compatibility contract's one visible part: a section whose design Inflozo could not load (FR-J14)
   The harness's `x-inflozo-harness-fallback: on` plants on Home "Grid", stored with a design id the library does not hold
   (`a17/99`, Per row Two), and hands Home through the server's own door (`resolveDoc`), as `read.ts` does. The editor opens; Grid
   is drawn as the nearest design; D5a's row heads Layers on every canvas, a status. The real read, the real compile and the
   stored doc after a save are walk step 128's. */

const FB = UPD
test('7.27b · (a) a planted Home holding a design id the library does not hold OPENS — Grid drawn as the nearest design, and Layers opens with the note, a status a screen reader reaches, on every canvas; without the plant, no note', async ({ page }) => {
  // planted: the editor opens (before this story the read threw and the editor never drew). First, on a browser that keeps no
  // copy: a kept copy of the same revision would be adopted over the server's docs (AD-15), which is the control's to clear
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-fallback': 'on' })
  let canvas = await open(page)
  const planted = await canvas.locator('[class~="a17-1"]').count()
  await expect(page.locator('[data-layer-row]', { hasText: 'Grid' }), 'its layer keeps its name').toHaveCount(1)
  const sentence = FB.fallbackSentence({ layer: 'Grid', page: 'Home', design: LIB_DESIGN_NAME('a17/1') })
  const note = page.locator('#editor-layers [data-fallback-note]')
  await expect(note).toHaveCount(1)
  await expect(note).toHaveText(sentence)
  // a status, so a screen reader hears it — reached by its role, the note Layers OPENS with
  await expect(page.getByRole('status').filter({ hasText: sentence })).toHaveCount(1)
  expect(await page.locator('[data-layers-list]').evaluate((list) => list.firstElementChild?.hasAttribute('data-fallback-note')), 'Layers opens with it').toBe(true)
  // every canvas: Post, through the switcher by the keyboard — the same row, naming Home
  await page.locator('#editor-template').focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('[data-canvas="home"]')).toBeFocused()
  await page.keyboard.press('ArrowDown')
  await expect(page.locator('[data-canvas="post"]')).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.locator('iframe[title$="canvas"]')).toHaveAttribute('data-painted', 'post')
  await expect(page.locator('#editor-layers [data-fallback-note]')).toHaveText(sentence)
  await expect(page.getByRole('status').filter({ hasText: sentence })).toHaveCount(1)
  // the control: the harness as it always opens, this device's kept copy cleared — no note, no Grid, one Three Up fewer
  await page.evaluate(() => new Promise((done) => { const r = indexedDB.deleteDatabase('inflozo-doc-harness'); r.onsuccess = r.onerror = r.onblocked = () => done() }))
  await page.setExtraHTTPHeaders({})
  canvas = await open(page)
  await expect(page.locator('#editor-layers [data-fallback-note]')).toHaveCount(0)
  await expect(page.locator('[data-layer-row]', { hasText: 'Grid' })).toHaveCount(0)
  await expect(canvas.locator('[class~="a17-1"]'), 'Grid was drawn as Three Up').toHaveCount(planted - 1)
})

/* ── Story 7.27c — FR-C5's compatibility redeploy: no Updates step, the fix named on Destination, and a session reading along ships it
   The harness's `x-inflozo-harness-ship: compat` is `shipped` whose baseline is at the newest real release, with Three Up on it and a
   fingerprint equal to the project's now, under a HANDED changelog whose one release more is a compatibility fix on Three Up
   (`HARNESS_FIX_LOG`, `lib/harness.ts` — no real fix exists, R-304): the rows are `compatOn`'s own, asked here the same way. The route
   that judges the request again is never reached here (`plantDeploy` answers it); the real one is walk step 129's. */

const { HARNESS_FIX_LOG } = await import(new URL('../../apps/web/lib/harness.ts', import.meta.url).href)
/** what the harness's `compat` shape carries, as the server's one rule answers it */
const COMPAT = await UPD_SERVER.compatOn({
  connected: true,
  baseline: { library_version: String(HARNESS_FIX_LOG.releases.length - 1), variant_manifest: [{ sectionId: 'harness', designId: 'a17/1', template: 'index.hbs' }], edits_sha256: 'harness' },
  preset: 'paper',
  edits: async () => 'harness',
}, HARNESS_FIX_LOG)
/** Destination names the fix: B14a's block without its button, `COMPAT_WORDS.line` and one `compatLine` per change */
async function expectCompatLine(page) {
  const line = wizard(page).locator('[data-compat-line]')
  await expect(line).toHaveCount(1)
  await expect(line.locator('[data-compat-title]')).toHaveText(UPD.COMPAT_WORDS.line)
  await expect(line.locator('[data-compat-row]')).toHaveText(UPD.compatLine(COMPAT.rows))
  await expect(line.locator('a, button'), 'the line drops B14a\'s button').toHaveCount(0)
}

test('7.27c · (a) a compatibility redeploy, holding the lock: Destination names the fix under the site row and offers Run checks — no Updates step on the rail — and Run checks posts no `library`, then checks; a Ship it whose re-make found the project changed says `compatChanged` on Check', async ({ page }) => {
  expect(COMPAT?.compat, 'the control: the harness\'s handed fix is a compatibility redeploy by the server\'s own rule').toBe(true)
  expect(COMPAT.rows[0]).toMatchObject({ kind: 'design', title: LIB_DESIGN_NAME('a17/1') })
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-ship': 'compat' })
  const changed = DEPLOY.deployError('compat_changed', { host: '' })
  const sent = await plantDeploy(page, { preflight: PREFLIGHT, ship: [viewOf('failed', CHECKED, { error: changed, deploy: deployOf({ status: 'failed' }) })] })
  await open(page)
  await openWizard(page)
  await expect(wizard(page)).toHaveAttribute('data-deploy-wizard', 'destination')
  await expect(wizard(page).locator('ol li'), 'no Updates step: Destination · Check · Ship · Live').toHaveText(DEPLOY.stepsFor({ safety: false, backup: false, updates: COMPAT }).map((s, i) => new RegExp(`^${i + 1}\\s*${s.label}$`)))
  await expect(wizard(page).locator('ol li')).toHaveCount(DEPLOY.stepsFor({ safety: false, backup: false }).length)
  await expectCompatLine(page)
  // under the site row, before the theme row
  const order = await wizard(page).evaluate((d) => ['#deploy-switch', '[data-compat-line]', '[data-theme-name]'].map((s) => d.querySelector(s).getBoundingClientRect().top))
  expect(order[1] > order[0] && order[2] > order[1], 'the line sits under the site row').toBe(true)
  await expect(page.locator('#deploy-next'), 'nothing is owed before the checks').toHaveCount(0)
  await expect(page.locator('#deploy-switch'), 'holding the lock, the site switch is live').toBeEnabled()
  await runChecks(page)
  expect(sent.map((b) => [b.intent, Object.hasOwn(b, 'library')]), 'Run checks sends no consent').toEqual([['preflight', false]])
  // the project changed between the checks and Ship it: the re-make sent nothing, and the wizard says so on Check
  const ship = page.locator('#deploy-ship')
  await expect(ship).not.toHaveAttribute('aria-disabled', 'true', { timeout: 15_000 })
  await ship.focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('#deploy-ship-reason')).toHaveText(DW.compatChanged, { timeout: 15_000 })
  await expect(wizard(page)).toHaveAttribute('data-deploy-wizard', 'check')
  await expect.poll(() => deploySaid(page)).toContain(DW.compatChanged)
})

test('7.27c · (b) reading along: Ship it opens the wizard itself — no take-over is asked — its site switch greyed (R-192), the fix named, and Run checks posts with no `library`; Download theme still meets D8g (the export is never exempt)', async ({ page }) => {
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-ship': 'compat', 'x-inflozo-harness-lock': 'reader' })
  const sent = await plantDeploy(page, { preflight: PREFLIGHT })
  await open(page)
  await openWizard(page)
  await expect(page.locator('dialog:has(#editor-ship-takeover-title)'), 'no D8g for a compatibility redeploy').toBeHidden()
  await expect(wizard(page)).toHaveAttribute('data-deploy-wizard', 'destination')
  await expectCompatLine(page)
  const sw = page.locator('#deploy-switch')
  await expect(sw, 'a site change writes the project: greyed while reading along').toBeDisabled()
  expect(await sw.evaluate((b) => Number(getComputedStyle(b).opacity)), 'visibly').toBeLessThan(1)
  await runChecks(page)
  expect(sent.map((b) => [b.intent, Object.hasOwn(b, 'library')])).toEqual([['preflight', false]])
  expect(typeof sent[0].session === 'string' && sent[0].session.length > 0, 'with this tab\'s session, which holds no lock').toBe(true)
  await page.keyboard.press('Escape')
  await expect(wizard(page)).toHaveCount(0)
  // Download theme: D8g in its own words, as before this story
  await page.locator('#editor-ship + button').focus()
  await page.keyboard.press('Enter')
  await expect(shipMenu(page).locator('li button').first()).toBeFocused()
  const row = shipMenu(page).locator('li button').nth(2)
  await expect(row).toContainText(EW.row)
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('ArrowDown')
  await expect(row).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.locator('dialog:has(#editor-export-takeover-title)')).toBeVisible()
  await expect(page.locator('#editor-export-takeover-title')).toHaveText(LOCK.LOCK_COPY.exportTitle)
  // the control: the same tab with an ORDINARY pending set (`updates`) meets D8g at Ship it, as before
  await page.keyboard.press('Escape')
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-ship': 'updates', 'x-inflozo-harness-lock': 'reader' })
  await open(page)
  await shipIt(page).focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('dialog:has(#editor-ship-takeover-title)')).toBeVisible()
  await expect(wizard(page)).toHaveCount(0)
})

/** the compatibility fix's rows, as the route answers them once the request is no longer only the fix: the same rows, no `compat` */
const ORDINARY = { version: COMPAT.version, rows: COMPAT.rows }

test('7.27c · (c) the matrix\'s "Unsynced edit in the holder tab": a page loaded as a compatibility redeploy with an edit left unsent — Run checks flushes the edit FIRST, the route (no longer only the fix) answers 409 `library_update` with its rows, and the Updates step opens: the rail grows, its title said, Update and ship focused', async ({ page }) => {
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-ship': 'compat' })
  const order = []
  let landed = 0
  await page.route('**/sync', (route) => {
    order.push('sync')
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ applied: true, revision: ++landed }) })
  })
  const consent = await askedConsent(page, ORDINARY)
  page.on('request', (r) => {
    if (r.method() === 'POST' && DEPLOY_PATH.test(new URL(r.url()).pathname)) order.push('deploy')
  })
  await open(page)
  const { page: own } = await rows(page)
  await select(page, own[0])
  await page.keyboard.press('ControlOrMeta+d')
  await expect.poll(async () => (await rows(page)).page.length).toBe(own.length + 1)
  expect(order, 'the edit is left unsent (the harness keeps autosave off)').toEqual([])
  await openWizard(page)
  // the page still says compatibility redeploy: no Updates step yet, the fix named, Run checks offered
  await expect(wizard(page).locator('ol li')).toHaveCount(DEPLOY.stepsFor({ safety: false, backup: false }).length)
  await expectCompatLine(page)
  await page.locator('#deploy-run').focus()
  await page.keyboard.press('Enter')
  await expectUpdatesStep(page, ORDINARY)
  await expect(wizard(page).locator('ol li'), 'the rail grows').toHaveText(DEPLOY.stepsFor({ safety: false, backup: false, updates: true }).map((s) => new RegExp(`${s.label}$`)))
  await expect(wizard(page).locator('ol li[aria-current="step"]')).toHaveText(new RegExp(`${UW.step}$`))
  await expect(page.locator('#deploy-update-ship')).toBeFocused()
  await expect.poll(() => deploySaid(page), { message: 'its title said as it opens (UX-DR12)' }).toBe(UPD.updatesTitle(ORDINARY.rows))
  expect(order.slice(0, 2), 'the flush sent the edit before Run checks posted').toEqual(['sync', 'deploy'])
  expect(consent.asked.map((b) => Object.hasOwn(b, 'library')), 'the compatibility redeploy\'s Run checks asked no consent').toEqual([false])
})

test('7.27c · (d) the matrix\'s "Read-only, no longer compat": reading along on a page loaded as a compatibility redeploy that no longer is one — Run checks is answered 423, Destination says the lock\'s reading sentence, the wizard stays on Destination, and nothing else is posted', async ({ page }) => {
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-ship': 'compat', 'x-inflozo-harness-lock': 'reader' })
  const sent = []
  const syncs = []
  await page.route((url) => DEPLOY_PATH.test(url.pathname), (route) => {
    const req = route.request()
    if (req.method() === 'POST') sent.push(req.postDataJSON())
    return route.fulfill({ status: 423, headers: { 'Cache-Control': 'no-store' }, body: 'This session does not hold the edit lock' })
  })
  page.on('request', (r) => {
    if (r.method() === 'POST' && new URL(r.url()).pathname.endsWith('/sync')) syncs.push(r.url())
  })
  await open(page)
  await openWizard(page)
  await expect(page.locator('dialog:has(#editor-ship-takeover-title)')).toBeHidden()
  await expectCompatLine(page)
  await runChecksRefused(page, LOCK.LOCK_COPY.reading)
  await expect(page.locator('#deploy-run'), 'pressable again').not.toHaveAttribute('aria-busy', 'true')
  await page.waitForTimeout(600)
  expect(sent.map((b) => [b.intent, Object.hasOwn(b, 'library')]), 'one Run checks, and nothing after it').toEqual([['preflight', false]])
  expect(syncs, 'a tab reading along sends nothing').toEqual([])
  await expect(wizard(page)).toHaveAttribute('data-deploy-wizard', 'destination')
})

test('7.27c · (e) the matrix\'s "Fix only, read-only tab", its Ship it: reading along, after Run checks, Ship it posts `ship` with this tab\'s own session — no take-over asked — and the wizard moves on to Live', async ({ page }) => {
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-ship': 'compat', 'x-inflozo-harness-lock': 'reader' })
  const sent = await plantDeploy(page, { preflight: PREFLIGHT, ship: [UPLOADING, ACTIVATING, LIVE_ENDING] })
  await open(page)
  await openWizard(page)
  await expect(page.locator('dialog:has(#editor-ship-takeover-title)'), 'no D8g at Ship it').toBeHidden()
  await runChecks(page)
  const ship = page.locator('#deploy-ship')
  await expect(ship).not.toHaveAttribute('aria-disabled', 'true', { timeout: 15_000 })
  await ship.focus()
  await page.keyboard.press('Enter')
  await expect(wizard(page)).toHaveAttribute('data-deploy-wizard', 'live', { timeout: 20_000 })
  expect(sent.map((b) => b.intent), 'Run checks, then Ship it').toEqual(['preflight', 'ship'])
  expect(typeof sent[0].session === 'string' && sent[0].session.length > 0).toBe(true)
  expect(sent[1].session, 'Ship it with this tab\'s own session, which holds no lock').toBe(sent[0].session)
  expect(sent[1].job).toBe('job-718')
  await expect(page.locator('dialog:has(#editor-ship-takeover-title)'), 'still no take-over').toBeHidden()
})

/* ── Story 7.30 — B19, the post-deploy template checklist (FR-I6, R-312, R-313) ─────────────────────────────────────────────
   The Live ending's card comes through the canned view's `binding` (the route's own wire), the switcher's through
   `x-inflozo-harness-binding` (the harness's read). B19's two writes are the harness's (`harnessMark`, `harnessSaw`), answering ok
   for the planted deploy; a journey holds or fails their POSTs itself. The Sites disclosure is walk 131's (no harness page). Set
   `B19_SHOTS=<dir>` to save the card in the wizard and in the switcher's dialog for a comparison with the frame. */

const BINDING = await import(new URL('../../apps/web/lib/template-binding.ts', import.meta.url).href)
const BIW = BINDING.BINDING_WORDS
/** `harness/editor/sites.ts`' HARNESS_BINDING_DEPLOY: the switcher's planted checklist and the canned Live ending name one deploy */
const BINDING_DEPLOY = '00000000-0000-4000-8000-000000000730'
const BINDING_FILES = ['custom-long-read.hbs', 'custom-landing.hbs']
/** the live deploy's checklist as the view hands it: two unrouted rows (and a routed Archive in the sketch), `ticked` ticked */
const bindingAt = (ticked = []) => BINDING.bindingOf(BINDING_DEPLOY, [...BINDING_FILES, 'custom-archive.hbs'], BINDING_FILES.map((filename) => ({ filename, marked_done_at: ticked.includes(filename) ? AT : null })))
const liveWith = (binding) => ({ ...LIVE_ENDING, binding })
const bindingCard = (page) => wizard(page).locator('[data-binding-checklist]')
const bindingBox = (scope, file) => scope.locator(`[data-binding-row="${file}"] input[type="checkbox"]`)
/** the action POSTs that stamp the planted deploy opened (`sawBinding`'s body is its id alone; a tick's names a file) */
const sawPosts = (page) => {
  const seen = []
  page.on('request', (r) => {
    const body = r.postData() ?? ''
    if (r.method() === 'POST' && r.headers()['next-action'] && body.includes(BINDING_DEPLOY) && !body.includes('"file"')) seen.push(body)
  })
  return seen
}
/** to the Live ending from the keyboard alone: the wizard opened, the checks run, Ship it pressed, the confetti there */
async function shipToLive(page, ending) {
  await plantDeploy(page, { preflight: PREFLIGHT, ship: [ending] })
  await open(page)
  await openWizard(page)
  await runChecks(page)
  const ship = page.locator('#deploy-ship')
  await expect(ship).not.toHaveAttribute('aria-disabled', 'true', { timeout: 15_000 })
  await ship.focus()
  await page.keyboard.press('Enter')
  await expect(wizard(page).locator('[data-confetti]')).toBeVisible({ timeout: 15_000 })
}
/** the switcher opened from the keyboard, and its "Template checklist" row */
async function openSwitcher(page) {
  await page.locator('#editor-template').focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('#editor-template-menu')).toBeVisible()
  return page.locator('#editor-template-menu [data-template-checklist]')
}
/** the B19 card's steps and sketch boxes, for the container query */
const layoutOf = (card) => card.evaluate((c) => {
  const steps = c.querySelector('ol').getBoundingClientRect()
  const sketch = c.querySelector('[role="img"]').getBoundingClientRect()
  return { width: c.getBoundingClientRect().width, below: sketch.top >= steps.bottom, right: sketch.left >= steps.right }
})

test('7.30 · B19 on the Live ending: after the routing\'s ending and before View site and Done, inside the wizard (no modal of its own), the confetti and title unchanged — every part in the frame\'s words, the sketch below the steps at the wizard\'s width, and one "opened" stamp', async ({ page }) => {
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-ship': 'full' })
  const saw = sawPosts(page)
  await shipToLive(page, liveWith(bindingAt()))
  await expect(wizard(page).locator('#deploy-title')).toHaveText(DW.liveTitle)
  const card = bindingCard(page)
  await expect(card).toBeVisible()
  const placed = await card.evaluate((c) => {
    const d = c.closest('dialog')
    const after = (a, b) => !!a && !!b && (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0
    const done = [...d.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Done')
    // View site: the link to the site itself (B16's help link above the card opens in a new tab too)
    const view = d.querySelector('a[target="_blank"][href="https://127.0.0.1:9"]')
    return { wizard: d.hasAttribute('data-deploy-wizard'), ownDialog: c.querySelector('dialog') !== null, afterRoutes: after(d.querySelector('[data-routes-fallback]'), c), beforeView: after(c, view), beforeDone: after(c, done) }
  })
  expect(placed).toEqual({ wizard: true, ownDialog: false, afterRoutes: true, beforeView: true, beforeDone: true })
  await expect(card.locator('h3')).toHaveText(BIW.title)
  await expect(card).toContainText(BIW.intro(['Long Read', 'Landing']))
  await expect(card.locator('[data-binding-row]')).toHaveCount(2)
  expect(await card.locator('[data-binding-row]').evaluateAll((rows) => rows.map((r) => r.getAttribute('data-binding-row')))).toEqual(BINDING_FILES)
  for (const [file, label] of [[BINDING_FILES[0], 'Long Read'], [BINDING_FILES[1], 'Landing']]) {
    const row = card.locator(`[data-binding-row="${file}"]`)
    await expect(row).toContainText(label)
    await expect(row.locator('.font-mono')).toHaveText(file)
    await expect(bindingBox(card, file)).not.toBeChecked()
  }
  // step 1's chip names the first row's file and Ghost's label; step 2 the click path
  await expect(card.locator('ol li').nth(0)).toContainText(BINDING_FILES[0])
  await expect(card.locator('ol li').nth(0)).toContainText(`${BIW.shownAs} Long Read`)
  await expect(card.locator('ol li').nth(1)).toHaveText(`2${BIW.step2('Long Read')}`)
  await expect(card.locator('ol li').nth(2)).toHaveText(`3${BIW.step3}`)
  await expect(card).toContainText(BIW.cantSee)
  await expect(card).toContainText(BIW.cantSeeWhy)
  const pages = card.locator('a[data-open-pages]')
  await expect(pages).toHaveAttribute('href', /\/ghost\/#\/pages\/$/)
  await expect(pages).toHaveAttribute('target', '_blank')
  await expect(pages.locator('.sr-only')).toHaveText(` ${BIW.newTab}`)
  await expect(pages).toContainText(BIW.open)
  const sketch = card.locator('[role="img"]')
  await expect(sketch).toHaveAttribute('aria-label', BIW.sketchSaid(['Default', 'Archive', 'Landing', 'Long Read'], 'Long Read'))
  // the container query: at the 520px wizard the sketch drops below the steps
  expect(await layoutOf(card)).toMatchObject({ below: true, right: false })
  if (process.env.B19_SHOTS) {
    // tall enough that the wizard holds the whole card unscrolled — the card's width, and so its layout, is the wizard's either way
    await page.setViewportSize({ width: 1440, height: 2400 })
    await card.screenshot({ path: `${process.env.B19_SHOTS}/b19-wizard.png` })
  }
  // ONE "opened" stamp for this mount
  await page.waitForTimeout(600)
  expect(saw, 'sawBinding once per mount').toHaveLength(1)
})

test('7.30 · the CONTROLS: no card on the Live ending when every row is ticked (R-313) or the deploy has none, and none on D2f — the theme uploaded, not live', async ({ page }) => {
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-ship': 'full' })
  for (const binding of [bindingAt(BINDING_FILES), null]) {
    await shipToLive(page, liveWith(binding))
    await expect(wizard(page).locator('#deploy-title')).toHaveText(DW.liveTitle)
    await expect(bindingCard(page)).toHaveCount(0)
    await page.unroute((url) => DEPLOY_PATH.test(url.pathname))
  }
  // D2f: Deploy only, the view carrying rows — the card waits for the theme to go live
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-ship': 'shipped' })
  const d2f = { ...viewOf('done', { ...CHECKED, uploading: TIMED.uploading }, { deploy: deployOf({ version: '3.0.0', status: 'uploaded' }), previous: 2 }), binding: bindingAt() }
  await plantDeploy(page, { preflight: PREFLIGHT, ship: [UPLOADING, d2f] })
  await open(page)
  await page.locator('#editor-ship + button').focus()
  await page.keyboard.press('Enter')
  await expect(shipMenu(page).locator('li button').first()).toBeFocused()
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Enter')
  await expect(wizard(page).locator('input[value="upload"]')).toBeChecked()
  await runChecks(page)
  const ship = page.locator('#deploy-ship')
  await expect(ship).not.toHaveAttribute('aria-disabled', 'true', { timeout: 15_000 })
  await ship.focus()
  await page.keyboard.press('Enter')
  await expect(wizard(page).locator('#deploy-title')).toHaveText(DW.uploadOnlyTitle, { timeout: 15_000 })
  await expect(bindingCard(page)).toHaveCount(0)
})

test('7.30 · a tick from the keyboard: Space flips the box at once and the row is aria-busy while its POST is held, settled once it lands; a POST answered 500 turns the box back and says saveFailed politely', async ({ page }) => {
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-ship': 'full' })
  let release
  const held = new Promise((r) => { release = r })
  await page.route((url) => url.pathname.startsWith(HARNESS), async (route) => {
    const req = route.request()
    const body = req.method() === 'POST' && req.headers()['next-action'] ? req.postData() ?? '' : ''
    if (body.includes(BINDING_FILES[0])) {
      await held
      return route.continue()
    }
    if (body.includes(BINDING_FILES[1])) return route.fulfill({ status: 500, body: 'refused' })
    return route.fallback()
  })
  await shipToLive(page, liveWith(bindingAt()))
  const card = bindingCard(page)
  const row = card.locator(`[data-binding-row="${BINDING_FILES[0]}"]`)
  await bindingBox(card, BINDING_FILES[0]).focus()
  await page.keyboard.press('Space')
  await expect(bindingBox(card, BINDING_FILES[0])).toBeChecked()
  await expect(row).toHaveAttribute('aria-busy', 'true')
  await expect(row).toHaveAttribute('data-done', 'true')
  release()
  await expect(row).not.toHaveAttribute('aria-busy', 'true')
  await expect(bindingBox(card, BINDING_FILES[0]), 'it landed: still ticked').toBeChecked()
  await expect(card.locator('[data-binding-said]')).toHaveText('')
  // the refusal: the box turns back and the polite region says so
  await bindingBox(card, BINDING_FILES[1]).focus()
  await page.keyboard.press('Space')
  await expect(bindingBox(card, BINDING_FILES[1])).not.toBeChecked({ timeout: 15_000 })
  await expect(card.locator('[data-binding-said]')).toHaveAttribute('aria-live', 'polite')
  await expect(card.locator('[data-binding-said]')).toHaveText(BIW.saveFailed)
  await expect(card.locator(`[data-binding-row="${BINDING_FILES[1]}"]`)).not.toHaveAttribute('aria-busy', 'true')
})

test('7.30 · the switcher: "Template checklist" is the last row with the amber count of unticked rows; Enter opens B19 in its 700px dialog with focus inside, the sketch right of the steps; Escape and Close each hand focus back to the row; one "opened" stamp per mount', async ({ page }) => {
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-ship': 'full', 'x-inflozo-harness-binding': 'one' })
  const saw = sawPosts(page)
  await open(page)
  const row = await openSwitcher(page)
  await expect(row).toBeVisible()
  expect(await page.locator('#editor-template-menu').evaluate((m) => [...m.querySelectorAll('li button')].at(-1)?.hasAttribute('data-template-checklist')), 'the last row').toBe(true)
  await expect(row).toContainText(BIW.name)
  await expect(row.locator('[data-count] [aria-hidden]')).toHaveText('1')
  await expect(row.locator('[data-count] .sr-only')).toHaveText(BIW.left(1))
  await row.focus()
  await page.keyboard.press('Enter')
  const dialog = page.locator('dialog#editor-checklist')
  await expect(dialog).toBeVisible()
  expect(await dialog.evaluate((d) => d.contains(document.activeElement)), 'focus inside the dialog').toBe(true)
  expect(await dialog.evaluate((d) => getComputedStyle(d).width)).toBe('700px')
  await expect(bindingBox(dialog, BINDING_FILES[0])).toBeChecked()
  await expect(bindingBox(dialog, BINDING_FILES[1])).not.toBeChecked()
  // R-315 (owner, 2026-12-01): steps 1 and 2 and the sketch's choice name the first row NOT yet ticked — Landing, Long Read being done
  await expect(dialog.locator('ol li').nth(0)).toContainText(BINDING_FILES[1])
  await expect(dialog.locator('ol li').nth(0)).toContainText(`${BIW.shownAs} Landing`)
  await expect(dialog.locator('ol li').nth(1)).toHaveText(`2${BIW.step2('Landing')}`)
  await expect(dialog.locator('[data-binding-checklist] [role="img"]')).toHaveAttribute('aria-label', /with Landing chosen\.$/)
  expect(await layoutOf(dialog.locator('[data-binding-checklist]')), 'at the 700px dialog the sketch sits right of the steps').toMatchObject({ right: true })
  if (process.env.B19_SHOTS) await dialog.screenshot({ path: `${process.env.B19_SHOTS}/b19-dialog.png` })
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
  await expect(row, 'Escape: focus back on the row').toBeFocused()
  await page.keyboard.press('Enter')
  await expect(dialog).toBeVisible()
  await dialog.getByRole('button', { name: BIW.close, exact: true }).focus()
  await page.keyboard.press('Enter')
  await expect(dialog).toHaveCount(0)
  await expect(row, 'Close: focus back on the row').toBeFocused()
  await page.waitForTimeout(600)
  expect(saw, 'one stamp per mount: two dialogs, two stamps').toHaveLength(2)
})

test('7.30 · the switcher\'s CONTROLS: no row without a checklist, and no count once every row is ticked', async ({ page }) => {
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-ship': 'full' })
  await open(page)
  await expect(await openSwitcher(page)).toHaveCount(0)
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-ship': 'full', 'x-inflozo-harness-binding': 'done' })
  await open(page)
  const row = await openSwitcher(page)
  await expect(row).toBeVisible()
  await expect(row.locator('[data-count]')).toHaveCount(0)
  // R-315's other half: with every row ticked, the steps name the first row
  await row.focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('dialog#editor-checklist ol li').nth(1)).toHaveText(`2${BIW.step2('Long Read')}`)
})

test('7.30 · a tick on the Live ending reaches the switcher: the page re-read after the ship holds both rows unticked, Done closes the wizard, and the count is 1 (the owner\'s steps 6 → 7)', async ({ page }) => {
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-ship': 'full', 'x-inflozo-harness-binding': 'open' })
  await shipToLive(page, liveWith(bindingAt()))
  const card = bindingCard(page)
  const row = card.locator(`[data-binding-row="${BINDING_FILES[0]}"]`)
  await bindingBox(card, BINDING_FILES[0]).focus()
  await page.keyboard.press('Space')
  await expect(bindingBox(card, BINDING_FILES[0])).toBeChecked()
  await expect(row).not.toHaveAttribute('aria-busy', 'true')
  await wizard(page).getByRole('button', { name: DW.done, exact: true }).focus()
  await page.keyboard.press('Enter')
  await expect(wizard(page)).toHaveCount(0)
  const menuRow = await openSwitcher(page)
  await expect(menuRow.locator('[data-count] [aria-hidden]')).toHaveText('1')
})

/* ── Story 9.1a — A1's headers, from the keyboard: the ring, the panel's new pieces, and the modules in Preview ─────────────
   The harness's site doc places each category's first design (Rail), so `[` and `]` on it walk A1's real ring. Each stop
   reads what the behaviour does AND its control: the state before, which goes red with the behaviour taken out. */

/** The site's header — the first site-wide row — selected from its Layers row. */
async function selectHeader(page) {
  const key = (await rows(page)).site[0]
  await select(page, key)
  return key
}
const header = (canvas) => canvas.locator('#canvas header[class^="a1-"]').first()

test('9.1a (DW-214): `]` on Rail is Centre Nav with the 180 ms settle, and `[` brings Rail back exactly', async ({ page }) => {
  const canvas = await open(page)
  await selectHeader(page)
  await expect(counter(page), 'the control: A1 holds a ring, so the header is not 1 of 1').not.toHaveText('1 of 1')
  await expect(header(canvas)).toHaveClass(/^a1-1(\s|$)/)
  await canvas.locator('body').evaluate((b) => {
    const d = b.ownerDocument
    d.defaultView.__headerSwap = 0
    new MutationObserver(() => { if (d.querySelector('header[data-inflozo-swapped]')) d.defaultView.__headerSwap++ })
      .observe(d, { attributes: true, childList: true, subtree: true })
  })
  await page.locator('section[aria-label="Canvas"]').focus()
  await page.keyboard.press(']')
  await expect(page.locator('#editor-design-name')).toHaveText('Centre Nav')
  await expect(header(canvas)).toHaveClass(/^a1-13(\s|$)/)
  await expect.poll(() => canvas.locator('body').evaluate((b) => b.ownerDocument.defaultView.__headerSwap), 'the incoming header carries the settle').toBeGreaterThan(0)
  await expect(canvas.locator('header[data-inflozo-swapped]'), 'and loses it when the 180 ms fade is over').toHaveCount(0, { timeout: 2000 })
  await page.keyboard.press('[')
  await expect(page.locator('#editor-design-name')).toHaveText('Rail')
  await expect(header(canvas)).toHaveClass(/^a1-1(\s|$)/)
})

test('9.1a: a Static Rail carries no PAUSED chip and says none — Shrink and Sticky, which move as the page scrolls, carry one', async ({ page }) => {
  await open(page)
  await selectHeader(page)
  await openEveryGroup(page)
  const chips = () => inChrome(page, '[data-chrome="paused"]')
  const said = page.locator('#editor-controls [data-paused-said]')
  const onScroll = page.locator('#editor-controls [id$="-control-on-scroll"]')
  const checked = onScroll.locator('[role="radio"][aria-checked="true"]')
  /** On scroll chosen from the keyboard, one arrow at a time — each press a control change, as a customer's is */
  const setOnScroll = async (words) => {
    const all = await onScroll.locator('[role="radio"]').allInnerTexts()
    const want = all.indexOf(words)
    expect(want, `On scroll offers ${words}`).toBeGreaterThan(-1)
    for (let n = 0; n < all.length; n++) {
      const at = all.indexOf(await checked.innerText())
      if (at === want) break
      await checked.focus()
      await page.keyboard.press(at < want ? 'ArrowRight' : 'ArrowLeft')
    }
    await expect(checked).toHaveText(words)
  }
  await setOnScroll('Shrink')
  await expect.poll(chips, { message: 'the control: Shrink is chipped' }).toBe(1)
  await expect(said, 'and said').toHaveCount(1)
  await setOnScroll('Static')
  await expect.poll(chips, { message: 'Static never moves on the site, so nothing is paused' }).toBe(0)
  await expect(said).toHaveCount(0)
  await setOnScroll('Sticky')
  await expect.poll(chips, { message: 'Sticky is chipped again' }).toBe(1)
  await expect(said).toHaveCount(1)
})

test('9.1a: Fit to width greys Nav items before More with its reason, and the stepper moves the fold', async ({ page }) => {
  const canvas = await open(page)
  await selectHeader(page)
  await openEveryGroup(page)
  const more = page.locator('#editor-controls button[aria-label="More Nav items before More"]')
  await expect(more, 'the control: the stepper is live before Fit to width is on').not.toHaveAttribute('aria-disabled', 'true')
  await expect(header(canvas)).toHaveAttribute('data-nav-before-more', '4')
  await more.focus()
  await page.keyboard.press('Enter')
  await expect(header(canvas), 'the stepper writes the fold').toHaveAttribute('data-nav-before-more', '5')
  await expect(page.locator('#editor-controls').getByText('This bar holds four before More.')).toBeVisible()
  const fit = page.locator('#editor-controls [role="switch"][id$="-control-fit-to-width"]')
  await fit.focus()
  await page.keyboard.press('Space')
  await expect(fit).toHaveAttribute('aria-checked', 'true')
  await expect(page.locator('#editor-controls').getByText('Fit to width measures the bar, so a fixed number cannot also be in force.')).toBeVisible()
  await expect(header(canvas), 'greyed, the value in force is the declared one, and the stored 5 waits').toHaveAttribute('data-nav-before-more', '4')
  await page.keyboard.press('Space')
  await expect(header(canvas), 'Fit to width off, the stored value returns').toHaveAttribute('data-nav-before-more', '5')
})

test('9.1a (P0·4): the member action card — its tabs move with the arrow keys, and each audience shows its own Show', async ({ page }) => {
  await open(page)
  await selectHeader(page)
  await openEveryGroup(page)
  const edit = page.locator('#editor-controls [data-member-action="subscribe"] button[aria-expanded]')
  // `openEveryGroup` opens the card too; Done folds it to its three-line summary (the control: no tabs), and Edit opens it again
  await edit.focus()
  if ((await edit.getAttribute('aria-expanded')) === 'true') await page.keyboard.press('Enter')
  await expect(edit).toHaveAttribute('aria-expanded', 'false')
  await expect(page.locator('#editor-controls [data-member-action="subscribe"] [role="tab"]'), 'the control: folded, the card draws no tabs').toHaveCount(0)
  await page.keyboard.press('Enter')
  const tabs = page.locator('#editor-controls [data-member-action="subscribe"] [role="tab"]')
  await expect(tabs.nth(0)).toHaveAttribute('aria-selected', 'true')
  await tabs.nth(0).focus()
  await page.keyboard.press('ArrowRight')
  await expect(tabs.nth(1)).toHaveAttribute('aria-selected', 'true')
  await expect(tabs.nth(1)).toBeFocused()
  const panel = page.locator('#editor-controls [data-member-action="subscribe"] [role="tabpanel"]')
  await expect(panel.getByRole('switch', { name: 'Show for free members' })).toHaveAttribute('aria-checked', 'false')
  await page.keyboard.press('ArrowLeft')
  await expect(panel.getByRole('switch', { name: 'Show for visitors' })).toHaveAttribute('aria-checked', 'true')
})

test('9.1a: a drop-down added from the panel opens by keyboard in Preview, and Escape closes it back onto its summary', async ({ page }) => {
  const canvas = await open(page)
  await selectHeader(page)
  await openEveryGroup(page)
  const add = page.locator('#editor-controls [data-nav-authored] button[id*="-nav-add-"]').first()
  await add.focus()
  await page.keyboard.press('Enter')
  const summary = canvas.locator('header .a1-1__items details > summary').first()
  await expect(summary, 'the child makes its item a drop-down on the canvas').toHaveCount(1)
  await expect(summary, 'the control: while designing the accordion is held still, so no aria-expanded').not.toHaveAttribute('aria-expanded', /.+/)
  await page.locator('section[aria-label="Canvas"]').focus()
  await page.keyboard.press('p')
  await expect(bar(page)).toBeVisible()
  await expect(summary).toHaveAttribute('aria-expanded', 'false')
  await summary.focus()
  await page.keyboard.press('Enter')
  await expect(summary).toHaveAttribute('aria-expanded', 'true')
  await expect(summary.locator('xpath=..')).toHaveAttribute('open', '')
  await page.keyboard.press('Tab')
  await page.keyboard.press('Escape')
  await expect(summary.locator('xpath=..')).not.toHaveAttribute('open', '')
  await expect(summary).toBeFocused()
})

test('9.1a: on a phone in Preview the menu button opens the drawer — Tab stays inside, the page is inert, Escape returns focus', async ({ page }) => {
  const canvas = await open(page)
  const devices_ = await page.locator('#editor-device [role="radio"]').evaluateAll((els) => els.map((e) => e.getAttribute('aria-label')))
  await page.locator('section[aria-label="Canvas"]').focus()
  await page.keyboard.press(String(devices_.length))
  const menu = canvas.locator('header .a1-1__menu')
  await expect(menu, 'the control: while designing nav-drawer is held still, and with no script there is no menu button').toBeHidden()
  await page.keyboard.press('p')
  await expect(bar(page)).toBeVisible()
  await expect(menu).toBeVisible()
  await menu.focus()
  await page.keyboard.press('Enter')
  await expect(menu).toHaveAttribute('aria-expanded', 'true')
  await expect(canvas.locator('#canvas > [inert]').first(), 'the rest of the page is inert').toBeAttached()
  // Tab round the whole drawer and land back on the button, never outside it
  const stops = await canvas.locator('header .a1-1__nav a[href], header .a1-1__nav summary, header .a1-1__nav button').evaluateAll((els) => els.filter((e) => e.getClientRects().length > 0).length)
  for (let n = 0; n <= stops; n++) await page.keyboard.press('Tab')
  expect(await canvas.locator('body').evaluate((b) => !!b.ownerDocument.activeElement?.closest('header'))).toBe(true)
  await page.keyboard.press('Escape')
  await expect(menu).toHaveAttribute('aria-expanded', 'false')
  await expect(menu).toBeFocused()
  await expect(canvas.locator('#canvas > [inert]')).toHaveCount(0)
})

/* ── Story 9.1a — the I/O matrix's panel rows (step-03's audit): the member cards with members off, the Dark mode toggle on a
   Light-only project, Ghost's own menu in the Data group, the nested list's floor, and R-344's remembered override. Each reads
   its control first — the same page with the one input other. */

/** A1's content model, whose `children` carries the floor sentence the panel says (`atMin`) */
const A1_CONTENT = JSON.parse(readFileSync(new URL('../../packages/library/designs/a1/content.json', import.meta.url), 'utf8'))
/** Ghost's navigation with a `+` run, as Ghost 6 holds it (A1 spec §0·5), answered for the linked harness site */
const PREFIXED = [{ label: 'Home', url: '/' }, { label: '+Topics', url: '#' }, { label: '-Craft', url: '/tag/craft/' }, { label: '-Tooling', url: '/tag/tooling/' }, { label: 'About', url: '/about/' }]
async function siteWithMenu(page, site, navigation = PREFIXED) {
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-site': site })
  await answeringSite(page)
  const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }
  await page.route('**/ghost/api/content/settings/**', (route) =>
    route.request().method() === 'OPTIONS' ? route.fulfill({ status: 204, headers: cors }) : route.fulfill({ json: { settings: { ...SAMPLE.site, navigation } }, headers: cors }))
}
/* THE MENU'S FIRST FRAME HELD, then let go (the review of 9.1a): CI's gate went red on 40ca9c1f when a menu's opening frame
   (`openMenu`, and the Kit Select's `openPopover`) landed AFTER the journey had focused a row and took focus back to the first
   row or the row in force, so Enter chose the wrong one. Held until the row is focused, every time, the slow machine's order is
   the one these journeys always walk. */
const holdFrames = (page) => page.evaluate(() => {
  const raf = window.requestAnimationFrame.bind(window)
  const held = []
  window.requestAnimationFrame = (cb) => (held.push(cb), 0)
  window.__releaseFrames = () => new Promise((done) => {
    window.requestAnimationFrame = raf
    for (const cb of held) raf(cb)
    raf(() => raf(() => done()))
  })
})
const releaseFrames = (page) => page.evaluate(() => window.__releaseFrames())
/** Nav children set from the keyboard: the Data group's select, its menu, the row by its words */
async function navSource(page, words) {
  const select = page.locator('#editor-controls button[popovertarget$="-children-menu"]')
  await select.focus()
  await holdFrames(page)
  await page.keyboard.press('Enter')
  const menu = page.locator(`[id="${await select.getAttribute('popovertarget')}"]`)
  await expect(menu).toBeVisible()
  const row = menu.locator('button', { hasText: words })
  await row.focus()
  await releaseFrames(page)
  await expect(row, 'the late frame leaves the focus where it was put').toBeFocused()
  await page.keyboard.press('Enter')
  await expect(select).toContainText(words)
}

test('9.1a (P0·4): members off in Ghost — each card is one Label and one Link, with its sentence; members on, the three audiences (the control)', async ({ page }) => {
  await open(page)
  await selectHeader(page)
  await openEveryGroup(page)
  const card = page.locator('#editor-controls [data-member-action="subscribe"]')
  await expect(card.locator('[role="tablist"]'), 'the control: members on, the card has its audience tabs').toHaveCount(1)
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-site': 'members-off' })
  await open(page)
  await selectHeader(page)
  await openEveryGroup(page)
  for (const name of ['signIn', 'subscribe']) {
    const off = page.locator(`#editor-controls [data-member-action="${name}"]`)
    await expect(off.getByText('Members are switched off in Ghost, so this button is hidden on your site. What you set here shows again once members are switched on.', { exact: true }), `${name}: its sentence`).toBeVisible()
    await expect(off.locator('[role="tablist"]'), `${name}: no audiences`).toHaveCount(0)
    await expect(off.getByLabel('Label', { exact: true }), `${name}: one Label`).toHaveCount(1)
    await expect(off.getByText('Link', { exact: true }), `${name}: one Link`).toHaveCount(1)
  }
})

test('9.1a: a Light-only project draws no Dark mode toggle row at all — absent, never greyed; Light + Dark draws it (the control)', async ({ page }) => {
  await open(page)
  await selectHeader(page)
  await openEveryGroup(page)
  await expect(page.locator('#editor-controls [id$="-control-dark-toggle"]'), 'the control: Light + Dark, the row').toHaveCount(1)
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-dark': 'off' })
  await open(page)
  await selectHeader(page)
  await openEveryGroup(page)
  await expect(page.locator('#editor-controls [id$="-control-search"]'), 'the panel is drawn').toHaveCount(1)
  await expect(page.locator('#editor-controls [id$="-control-dark-toggle"]'), 'Light only: no row').toHaveCount(0)
  await expect(page.locator('#editor-controls').getByText('Dark mode toggle', { exact: true }), 'not even a greyed one').toHaveCount(0)
})

test('9.1a: Nav children from Ghost — Ghost\'s rows read-only with + parent and - child, under one "Edit navigation in Ghost", never an Add; the canvas\'s Topics holds Craft and Tooling', async ({ page }) => {
  await siteWithMenu(page, 'ghost-6')
  const canvas = await open(page)
  await expect(page.locator('iframe[title$="canvas"]'), 'the control: the page is drawn from the site').toHaveAttribute('data-source', 'site')
  await selectHeader(page)
  await openEveryGroup(page)
  await expect(page.locator('#editor-controls [data-nav-authored]'), 'the control: the site\'s own menu is in hand').toContainText('+Topics')
  expect(await page.locator('#editor-controls button[id*="-nav-add-"]').count(), 'the control: authored, every item has its Add').toBe(PREFIXED.length)
  await navSource(page, 'From Ghost navigation')
  const ghost = page.locator('#editor-controls [data-nav-ghost]')
  const listed = await ghost.locator('li').evaluateAll((lis) => lis.map((li) => [...li.querySelectorAll('span')].map((s) => s.textContent.trim())))
  expect(listed, 'Ghost\'s rows, the prefixes read as their roles').toEqual([['Home'], ['Topics', '+ parent'], ['Craft', '- child'], ['Tooling', '- child'], ['About']])
  await expect(ghost.locator('input, textarea, [contenteditable]'), 'read-only: nothing to type in').toHaveCount(0)
  await expect(ghost.getByRole('link', { name: 'Edit navigation in Ghost' }), 'one way to change them: Ghost\'s own').toHaveAttribute('href', 'https://127.0.0.1:9/ghost/#/settings/navigation')
  await expect(page.locator('#editor-controls button[id*="-nav-add-"]'), 'never an Add button').toHaveCount(0)
  await expect(ghost.getByText(/Ghost 5/), 'Ghost 6: no Ghost 5 sentence').toHaveCount(0)
  const topics = canvas.locator('#canvas header [class$="__items"] details').filter({ has: canvas.locator('summary', { hasText: 'Topics' }) })
  await expect(topics.locator('summary'), 'the canvas: Topics is a drop-down, its + gone').toHaveText('Topics')
  // the drop-down shut, its links are read as text (innerText is empty for what is not drawn)
  expect(await topics.locator('ul a').evaluateAll((as) => as.map((a) => a.textContent.trim())), 'holding Craft and Tooling, their - gone').toEqual(['Craft', 'Tooling'])
})

test('9.1a: Nav children from Ghost on a Ghost 5 site — the panel says the menu prints Ghost\'s list as it stands', async ({ page }) => {
  await siteWithMenu(page, 'ghost-5')
  const canvas = await open(page)
  await selectHeader(page)
  await openEveryGroup(page)
  await expect(page.locator('#editor-controls [data-nav-authored]'), 'the control: the site\'s own menu is in hand').toContainText('+Topics')
  await navSource(page, 'From Ghost navigation')
  await expect(page.locator('#editor-controls [data-nav-ghost]').getByText('This site runs Ghost 5.130, so its menu prints Ghost\'s own list as it stands, with the + and - in the words.', { exact: true })).toBeVisible()
  // the review of 9.1a: and its rows are Ghost's words as they stand — no role a theme with no `split` cannot draw
  expect(await page.locator('#editor-controls [data-nav-ghost] li').evaluateAll((lis) => lis.map((li) => [...li.querySelectorAll('span')].map((s) => s.textContent.trim()))), 'no + parent, no - child')
    .toEqual(PREFIXED.map((i) => [i.label]))
  // and the canvas says the same (Ghost 5 has no `split`): no drop-down, the words as Ghost holds them — Ghost 6's nesting above the control
  const items = canvas.locator('#canvas header [class$="__items"]')
  await expect(items.locator('details')).toHaveCount(0)
  expect(await items.locator('a').evaluateAll((as) => as.map((a) => a.textContent.trim())), 'Ghost\'s list as it stands').toEqual(PREFIXED.map((i) => i.label))
})

test('9.1a (P0·3, R-12): the nested list\'s Remove never greys — under a page it removes (the control); the last child of a drop-down pointing nowhere stays, with A1\'s floor sentence', async ({ page }) => {
  await siteWithMenu(page, 'surfaces')
  await open(page)
  await selectHeader(page)
  await openEveryGroup(page)
  const authored = page.locator('#editor-controls [data-nav-authored]')
  await expect(authored, 'the site\'s own menu, with Topics pointing nowhere (#)').toContainText('+Topics')
  const add = (n) => authored.locator(`button[id$="-nav-add-${n}"]`)
  // THE MENU'S FIRST FRAME LANDS LATE ON PURPOSE (`holdFrames`): CI's gate went red on 40ca9c1f here when `openMenu`'s frame came
  // after the test had focused Remove and took focus back to Duplicate, so Enter duplicated and no floor was said
  const remove = async () => {
    const more = authored.getByRole('button', { name: 'More for New link', exact: true })
    await more.focus()
    await holdFrames(page)
    await page.keyboard.press('Enter')
    const menu = page.locator(`[id="${await more.getAttribute('popovertarget')}"]`)
    await expect(menu).toBeVisible()
    const row = menu.locator('button', { hasText: 'Remove' })
    await expect(row, 'Remove is never greyed').not.toHaveAttribute('aria-disabled', /.+/)
    await row.focus()
    await releaseFrames(page)
    await expect(row, 'the late frame leaves the focus where it was put').toBeFocused()
    await page.keyboard.press('Enter')
  }
  const FLOOR = A1_CONTENT.props.children.atMin
  // the control: under About, a page, Remove removes the child and says nothing
  await add(PREFIXED.findIndex((i) => i.url === '/about/')).focus()
  await page.keyboard.press('Enter')
  await expect(authored.locator('[data-nav-row]')).toHaveCount(1)
  await remove()
  await expect(authored.locator('[data-nav-row]'), 'the control: removed').toHaveCount(0)
  await expect(authored.getByText(FLOOR, { exact: true })).toHaveCount(0)
  // Topics points at no page: its last child is its floor
  await add(PREFIXED.findIndex((i) => i.url === '#')).focus()
  await page.keyboard.press('Enter')
  await expect(authored.locator('[data-nav-row]')).toHaveCount(1)
  await remove()
  await expect(authored.getByText(FLOOR, { exact: true }), 'A1\'s sentence, word for word').toBeVisible()
  await expect(authored.locator('[data-nav-row]'), 'and the child stays').toHaveCount(1)
})

test('9.1a (R-344): a dark override only REMEMBERED for another design — no row\'s moon marks it, the panel\'s Clear is offered and empties it, so `]` brings none back', async ({ page, browser }) => {
  const toDark = async (pg) => {
    await pg.locator('section[aria-label="Canvas"]').focus()
    await pg.keyboard.press('.')
    await expect.poll(() => modeOf(pg)).toBe('dark')
  }
  const ring = async (pg, canvas) => {
    await pg.locator('section[aria-label="Canvas"]').focus()
    await pg.keyboard.press(']')
    await expect(header(canvas)).toHaveClass(/^a1-13(\s|$)/)
    return header(canvas).getAttribute('data-bg')
  }
  // THE CONTROL, in a context of its own: left alone, the remembered Surface comes back in Dark with Centre Nav (R-205), and its moon with it
  const context = await browser.newContext({ extraHTTPHeaders: { 'x-inflozo-harness-override': 'remembered' } })
  const other = await context.newPage()
  const otherCanvas = await open(other)
  await selectHeader(other)
  await toDark(other)
  expect(await ring(other, otherCanvas), 'the control: `]` restores the remembered override').toBe('surface')
  await openEveryGroup(other)
  await expect(other.locator('#editor-controls [title="Dark override"]'), 'the control: in force on Centre Nav, the moon marks it').not.toHaveCount(0)
  await context.close()

  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-override': 'remembered' })
  const canvas = await open(page)
  await selectHeader(page)
  await toDark(page)
  await openEveryGroup(page)
  await expect(page.locator('#editor-controls [title="Dark override"]'), 'Rail wears none: no moon').toHaveCount(0)
  const clear = page.locator('#editor-controls button', { hasText: 'Clear dark overrides' })
  await clear.focus()
  await page.keyboard.press('Enter')
  const ask = page.locator('dialog[aria-labelledby="editor-cleardark-title"]')
  await expect(ask, 'offered: the confirm opens, never "Nothing to clear"').toBeVisible()
  await expect(ask.locator('#editor-cleardark-body'), 'and it counts the remembered one').toContainText('1 setting in all')
  await ask.locator('button', { hasText: 'Clear dark overrides' }).focus()
  await page.keyboard.press('Enter')
  await expect(ask).not.toBeVisible()
  expect(await ring(page, canvas), 'emptied: `]` brings no Surface back').not.toBe('surface')
})

/* ── Story 9.1a's review — the patches' own rows. Each reads its control first, and each was run red against the code before the
   patch (or a planted reversion of it). ─────────────────────────────────────────────────────────────────────────────────── */

/** View as moved to this visitor from the keyboard: the trigger, its menu, the row by its visitor */
async function viewAsTo(page, visitor) {
  await page.locator('#editor-view-as').focus()
  await page.keyboard.press('Enter')
  const menu = page.locator('#editor-view-as-menu')
  await expect(menu).toBeVisible()
  // the menu opens on its checked row a frame later (`openMenu`): arrows before that would be lost
  await expect(menu.locator('[data-visitor][aria-current="true"]')).toBeFocused()
  for (let n = 0; n < 4 && (await page.evaluate(() => document.activeElement?.getAttribute('data-visitor'))) !== visitor; n++) await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Enter')
  await expect(menu).toBeHidden()
}
/** the authored Nav children list, and a row's ⋯ menu item pressed from the keyboard (the first row of those words) */
const authoredList = (page) => page.locator('#editor-controls [data-nav-authored]')
async function rowMenu(page, words, item) {
  const more = authoredList(page).getByRole('button', { name: `More for ${words}`, exact: true }).first()
  await more.focus()
  await holdFrames(page)
  await page.keyboard.press('Enter')
  const menu = page.locator(`[id="${await more.getAttribute('popovertarget')}"]`)
  await expect(menu).toBeVisible()
  const row = menu.locator('button', { hasText: item })
  await row.focus()
  await releaseFrames(page)
  await expect(row).toBeFocused()
  await page.keyboard.press('Enter')
}
/** a child added under About (the sample's last item), opened, and given its words */
async function addChild(page, words) {
  const authored = authoredList(page)
  await authored.getByRole('button', { name: '+ Add child under About', exact: true }).focus()
  await page.keyboard.press('Enter')
  const fresh = authored.locator('[data-nav-row] button[aria-expanded]', { hasText: 'New link' }).last()
  await fresh.focus()
  await page.keyboard.press('Enter')
  await authored.locator('[data-nav-row] > [role="group"][aria-label="New link"] input[id$="-label"]').fill(words)
  await expect(authored.locator('[data-nav-row] > [role="group"]')).toHaveAttribute('aria-label', words)
}

test('9.1a (the review): Nav children from Ghost on Ghost 6.4 — no `split` there, so the panel lists Ghost\'s words as they stand, names Ghost 6.4, and the canvas prints the flat list; Ghost 6.58 nests (the control)', async ({ page }) => {
  await siteWithMenu(page, 'ghost-6')
  await open(page)
  await selectHeader(page)
  await openEveryGroup(page)
  await navSource(page, 'From Ghost navigation')
  await expect(page.locator('#editor-controls [data-nav-ghost]').getByText('+ parent', { exact: true }), 'the control: Ghost 6.58 nests, so the roles are drawn').toHaveCount(1)
  await siteWithMenu(page, 'ghost-6.4')
  const canvas = await open(page)
  await selectHeader(page)
  await openEveryGroup(page)
  await navSource(page, 'From Ghost navigation')
  const ghost = page.locator('#editor-controls [data-nav-ghost]')
  await expect(ghost.getByText('This site runs Ghost 6.4, so its menu prints Ghost\'s own list as it stands, with the + and - in the words.', { exact: true })).toBeVisible()
  expect(await ghost.locator('li').evaluateAll((lis) => lis.map((li) => [...li.querySelectorAll('span')].map((s) => s.textContent.trim()))), 'Ghost\'s words, no roles')
    .toEqual(PREFIXED.map((i) => [i.label]))
  const items = canvas.locator('#canvas header [class$="__items"]')
  await expect(items.locator('details'), 'the canvas prints the flat list, as the theme for this site does').toHaveCount(0)
  expect(await items.locator('a').evaluateAll((as) => as.map((a) => a.textContent.trim()))).toEqual(PREFIXED.map((i) => i.label))
})

test('9.1a (R-344, the review): a live dark key the design does not put in force — no moon, yet the panel\'s Clear is offered, its confirm counts it, and Clear empties it', async ({ page }) => {
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-override': 'idle' })
  await open(page)
  await selectHeader(page)
  await openEveryGroup(page)
  await expect(page.locator('#editor-controls [title="Dark override"]'), 'the control: nothing of it is in force, so no moon').toHaveCount(0)
  const clear = page.locator('#editor-controls button', { hasText: 'Clear dark overrides' })
  const nothing = page.locator('#editor-controls').getByText('Nothing to clear: this section\'s dark version already follows its light one.')
  await clear.focus()
  await page.keyboard.press('Enter')
  const ask = page.locator('dialog[aria-labelledby="editor-cleardark-title"]')
  await expect(ask, 'offered: the confirm opens').toBeVisible()
  await expect(ask.locator('#editor-cleardark-body'), 'counting the one key Clear removes').toContainText('1 setting in all')
  await expect(nothing).toHaveCount(0)
  await ask.locator('button', { hasText: 'Clear dark overrides' }).focus()
  await page.keyboard.press('Enter')
  await expect(ask).not.toBeVisible()
  await clear.focus()
  await page.keyboard.press('Enter')
  await expect(nothing, 'emptied: the next press has nothing to clear').toBeVisible()
  await expect(ask).not.toBeVisible()
})

test('9.1a (the review): a Light-only project stamps a stored Dark mode switch off on every path — the paint, and a control changed in place; Light + Dark keeps it on (the control)', async ({ page }) => {
  const searchOnce = async () => {
    const checked = page.locator('#editor-controls [id$="-control-search"] [role="radio"][aria-checked="true"]')
    const was = await checked.innerText()
    await checked.focus()
    await page.keyboard.press('ArrowRight')
    await expect(checked).not.toHaveText(was)
  }
  for (const [dark, want] of [['on', 'on'], ['off', 'off']]) {
    await page.setExtraHTTPHeaders({ 'x-inflozo-harness-dark-toggle': 'on', 'x-inflozo-harness-dark': dark })
    const canvas = await open(page)
    await selectHeader(page)
    await openEveryGroup(page)
    await expect(header(canvas), `${dark === 'on' ? 'the control: Light + Dark' : 'Light only'}, painted`).toHaveAttribute('data-dark-toggle', want)
    // a control change stamps the root in place (`slice`), never a repaint
    await searchOnce()
    await expect(header(canvas), 'and stamped in place').toHaveAttribute('data-dark-toggle', want)
  }
})

test('9.1a (P0·4, the review): the tab being edited while the canvas shows another visitor carries View as\'s dot and its word, until View as shows it', async ({ page }) => {
  await open(page)
  await selectHeader(page)
  await openEveryGroup(page)
  const card = page.locator('#editor-controls [data-member-action="subscribe"]')
  const tabs = card.locator('[role="tab"]')
  await expect(tabs.nth(0)).toHaveAttribute('aria-selected', 'true')
  await expect(card.locator('[data-not-viewed]'), 'the control: Logged out is the visitor the canvas shows — no dot').toHaveCount(0)
  await tabs.nth(0).focus()
  await page.keyboard.press('ArrowRight')
  await expect(tabs.nth(1)).toHaveAttribute('aria-selected', 'true')
  await expect(tabs.nth(1).locator('[data-not-viewed]'), 'Free, which the canvas is not showing, carries the dot').toHaveCount(1)
  await expect(tabs.nth(1), 'and its word, for a screen reader').toHaveAccessibleName(/Not viewed/)
  await viewAsTo(page, 'free')
  await expect(tabs.nth(1), 'the card is still on Free').toHaveAttribute('aria-selected', 'true')
  await expect(card.locator('[data-not-viewed]'), 'viewed: the dot goes').toHaveCount(0)
})

test('9.1a (P0·4a, the review): the Actions group is the bordered card A1-1\'s panel draws, its name in mono at its head', async ({ page }) => {
  await open(page)
  await selectHeader(page)
  await openEveryGroup(page)
  const set = page.locator('#editor-controls [role="group"][aria-label="Actions"]')
  for (const name of ['Sign in', 'Subscribe']) await expect(set.getByRole('switch', { name, exact: true }), `the control: the group holds ${name}`).toHaveCount(1)
  expect(await set.evaluate((el) => { const c = getComputedStyle(el); return [c.borderTopWidth, c.borderTopStyle, c.borderTopLeftRadius, c.paddingTop] }))
    .toEqual(['1px', 'solid', '8px', '10px'])
})

test('9.1a (P0·3, the review): an open child keeps its own fields when one before it is duplicated or removed', async ({ page }) => {
  await open(page)
  await selectHeader(page)
  await openEveryGroup(page)
  const authored = authoredList(page)
  await addChild(page, 'First')
  await addChild(page, 'Second')
  const open_ = authored.locator('[data-nav-row] > [role="group"]')
  await expect(open_, 'the control: Second is the open one').toHaveAttribute('aria-label', 'Second')
  await rowMenu(page, 'First', 'Duplicate')
  await expect(authored.locator('[data-nav-row]')).toHaveCount(3)
  await expect(open_, 'a child duplicated before it: Second keeps its fields').toHaveAttribute('aria-label', 'Second')
  await expect(open_.locator('input[id$="-label"]')).toHaveValue('Second')
  await rowMenu(page, 'First', 'Remove')
  await expect(authored.locator('[data-nav-row]')).toHaveCount(2)
  await expect(open_, 'one removed before it: still Second\'s').toHaveAttribute('aria-label', 'Second')
  await expect(open_.locator('input[id$="-label"]')).toHaveValue('Second')
})

test('9.1a (P0·3, the review): a grandchild\'s row is its fields, with no disclosure that does nothing; its child\'s row keeps its own (the control)', async ({ page }) => {
  await open(page)
  await selectHeader(page)
  await openEveryGroup(page)
  const authored = authoredList(page)
  await addChild(page, 'Team')
  await authored.getByRole('button', { name: '+ Add link under Team', exact: true }).focus()
  await page.keyboard.press('Enter')
  const grand = authored.locator('[data-nav-row] [data-nav-row]')
  await expect(grand).toHaveCount(1)
  await expect(authored.locator('[data-nav-row] button[aria-expanded]', { hasText: 'Team' }), 'the control: the child opens and shuts').toHaveCount(1)
  await expect(grand.locator('button[aria-expanded]'), 'the grandchild: no button that does nothing').toHaveCount(0)
  await expect(grand.locator('input[id$="-label"]'), 'its words are there to edit').toHaveCount(1)
})

test('9.1a (P0·3, the review): a stored child whose Ghost item has left the navigation is named by the item\'s words; one under an item still there is a row (the control)', async ({ page }) => {
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-nav': 'orphan' })
  await open(page)
  await selectHeader(page)
  await openEveryGroup(page)
  const authored = authoredList(page)
  await expect(authored.locator('[data-nav-row]', { hasText: 'Team' }), 'the control: under About, a row').toHaveCount(1)
  await expect(authored.getByText('Field Notes is no longer in your Ghost navigation, so its 1 child is not shown.', { exact: true })).toBeVisible()
  await expect(authored.locator('[data-nav-row]', { hasText: 'Kept' }), 'and not drawn').toHaveCount(0)
  await expect(authored.getByText(/About is no longer/)).toHaveCount(0)
})

test('9.1a (P0·3, the review): two of Ghost\'s items at one address (two `#` drop-downs) each keep their own list — no key shared', async ({ page }) => {
  const twin = [{ label: 'Home', url: '/' }, { label: 'Topics', url: '#' }, { label: 'More', url: '#' }]
  const shared = []
  page.on('console', (m) => { if (m.type() === 'error' && /same key/i.test(m.text())) shared.push(m.text()) })
  await siteWithMenu(page, 'ghost-6', twin)
  await open(page)
  await selectHeader(page)
  await openEveryGroup(page)
  const authored = authoredList(page)
  await expect(authored, 'the control: the site\'s menu is in hand').toContainText('More')
  expect(await authored.locator('button[id*="-nav-add-"]').count(), 'every item has its Add').toBe(twin.length)
  expect(shared, 'React was never handed one key twice').toEqual([])
})

test('9.1a (P0·3, the review): at A1\'s ceiling per parent Add greys with its sentence and the range line says so; below it, Add adds (the control)', async ({ page }) => {
  const { max, atMax } = A1_CONTENT.props.children
  expect(max, 'A1 declares its ceiling per parent (A1 spec §1, "≤ 8 per parent")').toBeGreaterThan(0)
  await open(page)
  await selectHeader(page)
  await openEveryGroup(page)
  const authored = authoredList(page)
  const add = authored.getByRole('button', { name: '+ Add child under About', exact: true })
  for (let n = 0; n < max; n++) {
    await expect(add, `the control: below the ceiling (${n} of ${max}) Add is live`).not.toHaveAttribute('aria-disabled', 'true')
    await add.focus()
    await page.keyboard.press('Enter')
  }
  await expect(authored.locator('[data-nav-row]')).toHaveCount(max)
  await expect(add, 'at the ceiling Add greys').toHaveAttribute('aria-disabled', 'true')
  await expect(authored.getByText(atMax, { exact: true }), 'with A1\'s sentence').toBeVisible()
  await expect(authored.getByText(`0–${max} · ${max} used`, { exact: true }), 'and the range line').toBeVisible()
  await add.focus()
  await page.keyboard.press('Enter')
  await expect(authored.locator('[data-nav-row]'), 'a press adds nothing').toHaveCount(max)
})

test('9.1a (the review): the panel offers the items the canvas draws — the site\'s while the site shows, the sample\'s once Sample content is chosen', async ({ page }) => {
  await siteWithMenu(page, 'ghost-6')
  await open(page)
  await expect(page.locator('iframe[title$="canvas"]'), 'the control: the page is drawn from the site').toHaveAttribute('data-source', 'site')
  await selectHeader(page)
  await openEveryGroup(page)
  await expect(authoredList(page), 'the control: the site\'s own menu').toContainText('+Topics')
  await page.locator('#editor-source').focus()
  await page.keyboard.press('Enter')
  await page.locator('#editor-source-menu:popover-open').waitFor()
  for (let n = 0; n < 8 && (await page.evaluate(() => document.activeElement?.getAttribute('data-source-row'))) !== 'sample'; n++) await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Enter')
  await expect(page.locator('iframe[title$="canvas"]')).toHaveAttribute('data-source', 'sample')
  await expect(authoredList(page), 'the sample\'s menu, as the canvas draws it').toContainText('Newsletters')
  await expect(authoredList(page)).not.toContainText('+Topics')
})

test('9.1a (the review): the dark partner of an image has its own row beside it — Logo, then Logo on dark', async ({ page }) => {
  await open(page)
  await selectHeader(page)
  await openEveryGroup(page)
  const logo = page.locator('#editor-controls button[id$="-prop-logo"]')
  const dark = page.locator('#editor-controls button[id$="-prop-logoLight"]')
  await expect(logo, 'the control: the Logo row').toHaveCount(1)
  await expect(dark, A1_CONTENT.props.logoLight.label).toHaveCount(1)
  expect(await logo.evaluate((a, b) => !!(a.compareDocumentPosition(document.querySelector(b)) & Node.DOCUMENT_POSITION_FOLLOWING), '#editor-controls button[id$="-prop-logoLight"]'), 'directly after it').toBe(true)
})

test('9.1a (R-192, the review): reading along, the header\'s drop-downs and member cards are read and not edited — the panel dimmed, a child\'s opener, the card\'s fold and its tabs live, every editing control disabled', async ({ page }) => {
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-lock': 'reader', 'x-inflozo-harness-nav': 'orphan' })
  await open(page)
  await expect(page.locator('#editor-add-section'), 'the control: this window really is reading along').toBeDisabled()
  await selectHeader(page)
  await expect(page.locator('#editor-controls'), 'B5a\'s treatment: the panel dims to 55%').toHaveCSS('opacity', '0.55')
  // the panel's own groups still open (R-192: reading is not editing)
  for (const id of await page.locator('#editor-controls button[id*="-group-"][aria-expanded="false"]').evaluateAll((els) => els.map((e) => e.id))) {
    await page.locator(`[id="${id}"]`).focus()
    await page.keyboard.press('Enter')
  }
  // what only VIEWS stays live: the card's fold and its audience tabs, and a child's opener
  const card = page.locator('#editor-controls [data-member-action="subscribe"]')
  const fold = card.locator('button[id$="-edit"]')
  await fold.focus()
  await page.keyboard.press('Enter')
  await expect(fold, 'the card opens to be read').toHaveAttribute('aria-expanded', 'true')
  const tabs = card.locator('[role="tab"]')
  await tabs.nth(0).focus()
  await page.keyboard.press('ArrowRight')
  await expect(tabs.nth(1), 'its tabs move').toHaveAttribute('aria-selected', 'true')
  const authored = authoredList(page)
  const team = authored.locator('button[id$="-open"]', { hasText: 'Team' })
  await team.focus()
  await page.keyboard.press('Enter')
  await expect(team, 'a child opens to be read').toHaveAttribute('aria-expanded', 'true')
  // and what edits is disabled, the Link picker's trigger included — each one there to be checked
  for (const el of [card.getByRole('switch'), card.locator('input[id$="-label"]'), card.locator('button[id$="-link"]'),
    authored.locator('[data-nav-row] > [role="group"] input[id$="-label"]'), authored.locator('[data-nav-row] > [role="group"] button[id$="-url"]'),
    authored.getByRole('button', { name: 'More for Team', exact: true }), authored.getByRole('button', { name: '+ Add child under About', exact: true })]) {
    await expect(el).toBeDisabled()
  }
  const live = await page.locator('#editor-controls [data-nav-authored], #editor-controls [data-member-action]').evaluateAll((roots) => roots.flatMap((root) =>
    [...root.querySelectorAll('button, input, textarea, select, [role="switch"]')]
      .filter((el) => !el.matches(':disabled, [id$="-open"], [id$="-edit"], [role="tab"]') && el.getAttribute('aria-disabled') !== 'true')
      .map((el) => el.id || el.outerHTML.slice(0, 80))))
  expect(live, 'nothing that edits is live').toEqual([])
})
