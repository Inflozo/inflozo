// Story 5.22 — THE EDITOR'S FLOOR, BY TOUCH AND BY WIDTH (R-201, R-202, D4f, D8a, D8b), over the same harness mount the
// keyboard journey drives, and in the same gate (`bash tools/keyboard/run-keyboard-gate.sh`, `pnpm keyboard`).
//
// A POINTER IS ALLOWED HERE AND NOWHERE IN `journey.spec.mjs`, whose first test refuses one: taps, because a touch screen
// is the subject — which device gets the editor at all, and whether every target it gets is a finger's — and, since
// DW-211 (Story 5.24d), a mouse, because the section pill's ◀ ▶ and Shuffle are drawn only on a section the pointer is
// over, so no key can reach them and no gate had ever pressed them in the real editor. The devices are
// Playwright's own descriptors — the planning's evidence was their list — with `defaultBrowserType` dropped, because the
// iPhone and iPad ones default to WebKit and this gate drives the Chromium the repository installs.
//
// WHAT IT CANNOT PROVE is the deployed walk's (R-82): no lock row is ever written here (the harness has no database), so
// the phone's claim is proved by the REQUESTS it never sends, with a tablet sending them as the control; the
// `edit_locks` row itself is `tools/probe/run-verify-editor.cjs` step 97's, on production.

import { readFileSync } from 'node:fs'
import { devices, expect, test } from '@playwright/test'

const HARNESS = '/app/harness/editor'
const FLOOR = await import(new URL('../../apps/web/lib/floor.ts', import.meta.url).href)
const { CARD_WORDS } = await import(new URL('../../apps/web/lib/cards.ts', import.meta.url).href)
const { HISTORY_WORDS: HW } = await import(new URL('../../apps/web/lib/retention.ts', import.meta.url).href)

/** a descriptor, without the browser it would pick for itself */
const device = (name) => {
  const { defaultBrowserType, ...rest } = devices[name]
  return rest
}

/** every request a page makes to the lock or the sync route — the editor's mount effects' first words */
const watchMount = (page) => {
  const hits = []
  page.on('request', (r) => {
    if (/\/(lock|sync)$/.test(new URL(r.url()).pathname)) hits.push(r.url())
  })
  return hits
}

const painted = (page) => expect(page.frameLocator('iframe[title$="canvas"]').locator('#canvas > *').first()).toBeVisible()
/** how many transactions the device's journal holds for the harness project (the harness names its own database) */
const journalled = (page) =>
  page.evaluate(() => new Promise((resolve, reject) => {
    const req = indexedDB.open('inflozo-doc-harness')
    req.onerror = () => reject(req.error)
    req.onsuccess = () => {
      const db = req.result
      const count = db.transaction('journal', 'readonly').objectStore('journal').index('byProject').count('00000000-0000-4000-8000-000000000009')
      count.onsuccess = () => { db.close(); resolve(count.result) }
      count.onerror = () => { db.close(); reject(count.error) }
    }
  }))

/** THE 44px SWEEP (D8a: "every target is at least 44px"). Every visible pressable in the editor (or, since Story 7.23c, under
 *  any root the rule covers — the phone's notice, `[data-small-screen]`) — the rule's own list,
 *  with switches — is at least 44 × 44, and each switch is D8a's 52 × 30 in a row at least 44 tall. The only things
 *  exempt are the ones the rule exempts: an inline text link, the skip link (`sr-only` until focused), and the switch. */
const sweep = (page, at = '[data-editor]') =>
  page.evaluate((sel) => {
    const root = document.querySelector(sel)
    const PRESS = 'button, a[href], summary, select, textarea, input:not([type="hidden"]):not([type="checkbox"]):not([type="radio"]), [role="button"], [role="menuitem"], [role="radio"], [role="tab"], [role="option"], [role="switch"]'
    const said = (el) => `${el.tagName}${el.id ? `#${el.id}` : ''}[${el.getAttribute('aria-label') ?? el.textContent.trim().slice(0, 40)}]`
    const small = []
    let checked = 0
    for (const el of root.querySelectorAll(PRESS)) {
      if (!el.checkVisibility({ visibilityProperty: true })) continue
      if (el.matches('[data-skip-canvas]') || getComputedStyle(el).display === 'inline') continue
      const r = el.getBoundingClientRect()
      checked++
      if (el.getAttribute('role') === 'switch') {
        const row = el.parentElement.getBoundingClientRect()
        if (Math.round(r.width) !== 52 || Math.round(r.height) !== 30 || row.height < 44) small.push(`${said(el)} switch ${r.width}×${r.height} in a ${row.height} row`)
        continue
      }
      if (r.width < 44 - 0.5 || r.height < 44 - 0.5) small.push(`${said(el)} ${r.width.toFixed(1)}×${r.height.toFixed(1)}`)
    }
    return { checked, small }
  }, at)

test.describe('R-201 · a phone gets D4f, never the editor', () => {
  test.use(device('iPhone 13'))

  test('the notice, drawn to D4f, and not one request to the lock or the sync route — a tablet, the control, sends them', async ({ page, browser, baseURL }) => {
    const hits = watchMount(page)
    await page.goto(HARNESS)
    expect(await page.evaluate((q) => matchMedia(q).matches, FLOOR.PHONE), 'the descriptor is a phone by R-201').toBe(true)
    await expect(page.locator('[data-small-screen] h1')).toHaveText('The editor needs a bigger screen.')
    await expect(page.locator('[data-small-screen]')).toContainText(
      "Dragging sections and a 280-pixel control panel don't fit on a phone yet. Open this project on a laptop or tablet.",
    )
    await expect(page.locator('[data-small-screen] h2')).toHaveText(/what works here/i)
    // RE-EXPECTED BY STORY 7.23c — TWO of D4f's three (R-118): the Deploy history card first — with no history header the harness
    // has nothing shipped, so "Nothing shipped yet" and no row — then the sites list, still ONE link row in the section. Billing
    // arrives with 12.5 — absent, never greyed
    const card = page.locator('[data-small-screen] section [data-history-card]')
    await expect(card).toHaveAttribute('data-history-card', 'empty')
    await expect(card.locator('h3')).toHaveText(HW.cardTitle)
    await expect(card.locator('[data-history-card-line]')).toHaveText(HW.empty)
    await expect(card.locator('[data-history-act]'), 'nothing shipped: no Roll back').toHaveCount(0)
    const rows = page.locator('[data-small-screen] section a')
    await expect(rows).toHaveCount(1)
    await expect(rows.first()).toHaveText('Your sites')
    await expect(rows.first()).toHaveAttribute('href', '/sites')
    expect((await rows.first().boundingBox()).height, 'the row is 56px').toBe(56)
    expect((await card.boundingBox()).y < (await rows.first().boundingBox()).y, 'the card above Your sites').toBe(true)
    await expect(page.locator('[data-small-screen] a[aria-label="Back to dashboard"]')).toHaveAttribute('href', '/')
    await expect(page.locator('[data-small-screen]')).not.toContainText(/billing/i)
    // DW-285: the decorative avatar, the user's own initial at D4f's 32px — the harness hands its fixture user through the
    // shell's own provider, as the app's shell does, so the gate reads what only the deployed walk read before
    const avatar = page.locator('[data-small-screen] span.rounded-full[aria-hidden]')
    await expect(avatar).toHaveText('H')
    const disc = await avatar.boundingBox()
    expect([disc.width, disc.height], 'the avatar is D4f\'s 32 × 32').toEqual([32, 32])
    // NOTHING OF THE EDITOR MOUNTED: no editor root, no canvas, and no lock or sync request in the seconds after
    await expect(page.locator('[data-editor]')).toHaveCount(0)
    await expect(page.locator('iframe[title$="canvas"]')).toHaveCount(0)
    await page.waitForTimeout(3000)
    expect(hits, 'a phone never starts the lock, the heartbeat or the sync').toEqual([])
    // …and no IndexedDB either: the local store is opened by the editor's effects, which never ran (review, 2026-09-27)
    // (`next dev` keeps a debug channel of its own in IndexedDB; only Inflozo's `inflozo-doc-*` counts)
    expect(await page.evaluate(async () => (await indexedDB.databases()).map((d) => d.name).filter((n) => /^inflozo-/.test(n))), 'a phone opens no database').toEqual([])
    // no sideways scroll at 390, measured against clientWidth (an `isMobile` innerWidth grows to fit overflow)
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true)

    // THE CONTROL: the same page on a tablet mounts the editor, and its mount effects do call the lock route
    const tablet = await browser.newContext({ ...device('iPad Pro 11'), baseURL })
    const other = await tablet.newPage()
    const control = watchMount(other)
    await other.goto(HARNESS)
    await painted(other)
    await expect.poll(() => control.length, { message: 'a tablet mounts the editor, whose effects ask for the lock' }).toBeGreaterThan(0)
    await expect.poll(() => other.evaluate(async () => (await indexedDB.databases()).filter((d) => /^inflozo-/.test(d.name)).length), { message: 'and open the local store' }).toBeGreaterThan(0)
    await tablet.close()
  })

  test('turning the phone keeps the notice: the decision was made as the project opened', async ({ page }) => {
    const hits = watchMount(page)
    await page.goto(HARNESS)
    await expect(page.locator('[data-small-screen]')).toBeVisible()
    await page.setViewportSize({ width: 844, height: 390 })
    await page.waitForTimeout(500)
    await expect(page.locator('[data-small-screen]')).toBeVisible()
    await expect(page.locator('[data-editor]')).toHaveCount(0)
    await page.setViewportSize({ width: 390, height: 844 })
    await expect(page.locator('[data-small-screen]')).toBeVisible()
    expect(hits).toEqual([])
  })
})

test.describe('R-201 · a phone held SIDEWAYS as the project opens is still a phone (the matrix\'s 844 × 390)', () => {
  test.use({ ...device('iPhone 13'), viewport: { width: 844, height: 390 } })

  test('the notice, never the editor, and not one request to the lock or the sync route', async ({ page }) => {
    const hits = watchMount(page)
    await page.goto(HARNESS)
    expect(await page.evaluate((q) => matchMedia(q).matches, FLOOR.PHONE), 'its SHORT side, 390, is under 500').toBe(true)
    await expect(page.locator('[data-small-screen] h1')).toHaveText('The editor needs a bigger screen.')
    await expect(page.locator('[data-editor]')).toHaveCount(0)
    await page.waitForTimeout(2000)
    expect(hits, 'a phone never starts the lock, the heartbeat or the sync').toEqual([])
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true)
  })
})

test.describe('D8a · a large tablet held sideways (1366 × 1024): a touch screen ALWAYS gets the compact layout', () => {
  test.use({ viewport: { width: 1366, height: 1024 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 })

  test('compact at a width a mouse would get the full editor at, never the notice, with D8a\'s 56px bar and rail and a 44px ⋯', async ({ page }) => {
    await page.goto(HARNESS)
    await painted(page)
    expect(await page.evaluate((q) => matchMedia(q).matches, FLOOR.PHONE), 'its short side is 1024: no phone').toBe(false)
    expect(await page.evaluate((q) => matchMedia(q).matches, FLOOR.COMPACT), 'a coarse pointer is compact at any width').toBe(true)
    expect((await page.locator('header').boundingBox()).height).toBe(56)
    expect((await page.locator('[data-icon-rail]').boundingBox()).width).toBe(56)
    const more = await page.locator('#editor-more').boundingBox()
    expect([more.width, more.height]).toEqual([44, 44])
    await expect(page.locator('#editor-mode')).toBeHidden()
    await expect(page.locator('#editor-layers')).toBeHidden()
    await expect(page.locator('#editor-controls')).toBeHidden()
    const rest = await sweep(page)
    expect(rest.small, `at rest (${rest.checked} checked)`).toEqual([])
  })
})

for (const name of ['iPad Mini', 'iPad Pro 11']) {
  test.describe(`D8a · ${name}: a touch screen that is not a phone gets the compact editor, every target 44px`, () => {
    test.use(device(name))

    test('the compact shape, and the 44px sweep at rest, with ⋯ open, over Layers, and over Controls with every group open', async ({ page }) => {
      await page.goto(HARNESS)
      await painted(page)
      expect(await page.evaluate((q) => matchMedia(q).matches, FLOOR.PHONE)).toBe(false)
      expect(await page.evaluate((q) => matchMedia(q).matches, FLOOR.COMPACT)).toBe(true)
      // D8a: a 56px bar and a 56px rail, the cluster collapsed into ⋯, both panels overlays drawn only when opened
      expect((await page.locator('header').boundingBox()).height).toBe(56)
      expect((await page.locator('[data-icon-rail]').boundingBox()).width).toBe(56)
      await expect(page.locator('#editor-more')).toBeVisible()
      await expect(page.locator('#editor-mode')).toBeHidden()
      await expect(page.locator('#editor-layers')).toBeHidden()
      await expect(page.locator('#editor-controls')).toBeHidden()
      // the rail's thumbs are D8a's 34 × 24
      const thumb = await page.locator('[data-rail-row] span').first().boundingBox()
      expect([Math.round(thumb.width), Math.round(thumb.height)]).toEqual([34, 24])

      const rest = await sweep(page)
      expect(rest.small, `at rest (${rest.checked} checked)`).toEqual([])

      // ⋯ and its rows — D8a's "five items at 44px"
      await page.locator('#editor-more').tap()
      await expect(page.locator('#editor-more-menu')).toBeVisible()
      const menu = await sweep(page)
      expect(menu.small, `with ⋯ open (${menu.checked} checked)`).toEqual([])
      await page.keyboard.press('Escape')

      // Layers over the canvas
      await page.locator('[data-icon-rail] button[aria-label="Show layers"]').tap()
      await expect(page.locator('#editor-layers')).toBeVisible()
      const layers = await sweep(page)
      expect(layers.small, `with Layers open (${layers.checked} checked)`).toEqual([])
      await page.locator('#editor-layers button[aria-label="Close layers"]').tap()
      await expect(page.locator('#editor-layers')).toBeHidden()

      // every section's own panel, chosen from the rail, every group open — so each control the fixture draws is swept
      const sections = await page.locator('[data-rail-row]').count()
      for (let n = 0; n < sections; n++) {
        await page.locator('[data-rail-row]').nth(n).tap()
        await expect(page.locator('#editor-controls')).toBeVisible()
        for (let guard = 0; guard < 14; guard++) {
          const closed = page.locator('#editor-controls button[aria-expanded="false"]')
          if ((await closed.count()) === 0) break
          await closed.first().tap()
        }
        const each = await sweep(page)
        expect(each.small, `over Controls for section ${n + 1} of ${sections} (${each.checked} checked)`).toEqual([])
        await page.locator('[data-scrim]').tap({ position: { x: 20, y: 200 } })
        await expect(page.locator('#editor-controls')).toBeHidden()
      }

      // a tap on a section: it is chosen and Controls slides over the page — and the tap's own click never lands on
      // the overlay it opened (the scrim, or a control that is now under the finger)
      const chip = await page.locator('#editor-viewport').innerText()
      const at = await page.evaluate(() => {
        const f = document.querySelector('section[aria-label="Canvas"] iframe')
        // the rail's presses revealed each section in turn, so the page is scrolled: back to its top first
        f.contentWindow.scrollTo(0, 0)
        const fr = f.getBoundingClientRect()
        const k = fr.width / f.offsetWidth
        const root = f.contentDocument.querySelectorAll('#canvas > *')[1].getBoundingClientRect()
        // the LEFT of the section, where the scrim will be: a click that followed the tap would land on it and close
        // the overlay it opened — executed with the guard taken out, 2026-09-27 (the click reached the scrim)
        return { x: fr.left + (root.left + root.width * 0.15) * k, y: fr.top + (root.top + 30) * k }
      })
      await page.evaluate(() => {
        window.__clicks = 0
        document.addEventListener('click', () => window.__clicks++, true)
      })
      await page.touchscreen.tap(at.x, at.y)
      await expect(page.locator('#editor-controls')).toBeVisible()
      await page.waitForTimeout(600)
      await expect(page.locator('#editor-controls'), 'still open: the opening tap\'s click did not close it').toBeVisible()
      expect(await page.evaluate(() => window.__clicks), 'the tap that opened the overlay fired no click into the editor').toBe(0)
      await expect(page.locator('#editor-controls')).toHaveAttribute('aria-label', 'Section settings')
      expect(await page.locator('#editor-viewport').innerText(), 'the overlay never resizes the canvas').toBe(chip)
      // every group open, so each control the panel draws is swept, switches included
      for (let guard = 0; guard < 12; guard++) {
        const closed = page.locator('#editor-controls button[aria-expanded="false"]')
        if ((await closed.count()) === 0) break
        await closed.first().tap()
      }
      const panel = await sweep(page)
      expect(panel.small, `over Controls (${panel.checked} checked)`).toEqual([])
      // the scrim closes it, and the section stays chosen
      await page.locator('[data-scrim]').tap({ position: { x: 20, y: 200 } })
      await expect(page.locator('#editor-controls')).toBeHidden()
      await expect(page.locator('[data-rail-row][aria-current="true"]')).toHaveCount(1)

      // the surfaces the sweeps above never open (review, 2026-09-27): the Section Picker — its Add, its category
      // rail and its search — and the two bar menus, Template and View as
      // from the keyboard: `next dev`'s own floating button sits over the rail's foot in the harness
      await page.locator('[data-rail-add]').focus()
      await page.keyboard.press('Enter')
      await expect(page.locator('dialog[open][aria-label="Add a section"] [data-picker-grid]')).toBeVisible()
      await page.waitForTimeout(1500)
      const picker = await sweep(page)
      expect(picker.small, `with the Section Picker open (${picker.checked} checked)`).toEqual([])
      await page.keyboard.press('Escape')
      await expect(page.locator('dialog[open][aria-label="Add a section"]')).toHaveCount(0)
      for (const trigger of ['#editor-template', '#editor-view-as']) {
        await page.locator(trigger).tap()
        await expect(page.locator(`${trigger}-menu`)).toBeVisible()
        const menu = await sweep(page)
        expect(menu.small, `with ${trigger} open (${menu.checked} checked)`).toEqual([])
        await page.keyboard.press('Escape')
        await expect(page.locator(`${trigger}-menu`)).toBeHidden()
      }

      // Story 6.4 — ⋯ → Style Pack: the list with its doors and rows, then Edit pack and its colour picker over it. A pencil
      // is the finger's 44, CENTRED on S7a's 17px circle, which stays 4px in from its cell's top and right — so the middle
      // of a pack is still the pack's. Executed 2026-10-04: as the button's own border it was a 46px circle over the
      // pack's name, and a target grown from the circle's corner covered the pack's middle
      await page.locator('#editor-more').tap()
      await page.locator('#editor-more-menu li :is(button, a)', { hasText: /^Style Pack$/ }).tap()
      await expect(page.locator('[data-style-pack-roster]')).toBeVisible()
      const packs = await sweep(page)
      expect(packs.small, `over Style Pack (${packs.checked} checked)`).toEqual([])
      const pencil = page.locator('[data-edit-pack="tangerine"]')
      const [target, circle, cell] = await Promise.all(
        [pencil, pencil.locator('span').first(), page.locator('[role="option"][data-style-pack="tangerine"]')].map((l) => l.boundingBox()),
      )
      expect([Math.round(circle.width), Math.round(circle.height)], 'S7a\'s circle, whatever the target').toEqual([17, 17])
      expect([Math.round(circle.y - cell.y), Math.round(cell.x + cell.width - circle.x - circle.width)], 'where S7a draws it').toEqual([4, 4])
      const off = [target.x + target.width / 2 - circle.x - circle.width / 2, target.y + target.height / 2 - circle.y - circle.height / 2]
      expect(off.map(Math.round), 'the target centred on the circle').toEqual([0, 0])
      const middle = await page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.closest('[role="option"]')?.dataset.stylePack ?? null, {
        x: cell.x + cell.width / 2,
        y: cell.y + cell.height / 2,
      })
      expect(middle, 'a tap on the middle of a pack chooses it').toBe('tangerine')
      await pencil.tap()
      await expect(page.locator('dialog[data-pack-editor][open]')).toBeVisible()
      const sheet = await sweep(page)
      expect(sheet.small, `with Edit pack open (${sheet.checked} checked)`).toEqual([])
      await page.locator('[data-swatch="light-accent"]').tap()
      await expect(page.locator('[data-picker]')).toBeVisible()
      const colour = await sweep(page)
      expect(colour.small, `with the colour picker open (${colour.checked} checked)`).toEqual([])

      // Discard by the BACKDROP, the one way out a keyboard cannot press (so here, where the floor taps): a colour typed into
      // the draft, the picker closed, then a tap beside the dialog closes it and journals nothing
      await expect(page.locator('#pack-picker-hex')).toBeFocused()
      // THE FINGER ON THE PICKER (Story 6.4's review). White has no hue of its own, and the hex field holds focus when the
      // picker opens: a tap on the hue strip must keep the hue it chose (the field's blur used to re-read "#FFFFFF" and
      // put the strip back at 0), and a tap on the square then gives a colour of that hue
      await page.keyboard.press('ControlOrMeta+a')
      await page.keyboard.type('#FFFFFF')
      await page.keyboard.press('Enter')
      const [squareSlider, hueSlider] = [0, 1].map((n) => page.locator('[data-picker] [role="slider"]').nth(n))
      await hueSlider.tap()
      await expect(hueSlider, 'the middle of the strip, kept').toHaveAttribute('aria-valuenow', /^1[78]\d$/)
      await squareSlider.tap()
      await expect(hueSlider, 'and kept through the square').toHaveAttribute('aria-valuenow', /^1[78]\d$/)
      await expect(page.locator('[data-swatch="light-accent"]'), 'the square\'s middle in that hue').not.toHaveAccessibleName(/#FFFFFF/)
      await page.locator('#pack-picker-hex').focus()
      await page.keyboard.press('ControlOrMeta+a')
      await page.keyboard.type('#1E6BFF')
      await page.keyboard.press('Enter')
      await expect(page.locator('[data-swatch="light-accent"]'), 'the control: the draft changed').toHaveAccessibleName(/#1E6BFF/)
      await page.keyboard.press('Escape')
      await expect(page.locator('[data-picker]')).toBeHidden()
      const entries = await journalled(page)
      const dialogBox = await page.locator('dialog[data-pack-editor][open]').boundingBox()
      await page.touchscreen.tap(dialogBox.x / 2, dialogBox.y + dialogBox.height / 2)
      await expect(page.locator('dialog[data-pack-editor][open]'), 'the backdrop closes it').toHaveCount(0)
      expect(await journalled(page), 'and journals nothing').toBe(entries)
      expect(
        await page.locator('[role="option"][data-style-pack="tangerine"] span[aria-hidden] > span').nth(1).evaluate((dot) => getComputedStyle(dot).backgroundColor),
        'Tangerine is as it was',
      ).not.toBe('rgb(30, 107, 255)')
    })
  })
}

test.describe('DW-211 · the section pill\'s ◀ ▶ and Shuffle in the real editor, pressed with a mouse (1280 × 720)', () => {
  test.use({ viewport: { width: 1280, height: 720 }, hasTouch: false })

  test('Next and Previous step the ring and say so, Shuffle lands on another design, and one ⌘Z takes it back', async ({ page }) => {
    await page.goto(HARNESS)
    await painted(page)
    // the ringed section: the harness's last page section, whose category is the fixture ring (R-158)
    const own = await page.locator('[data-layer-row]').evaluateAll((els) => els.map((e) => e.dataset.layerRow).filter((k) => !k.startsWith('site:')))
    await page.locator(`[data-layer-row="${own.at(-1)}"] button`).first().click()
    const count = page.locator('#editor-design-count')
    await expect(count, 'the control: the ringed section is chosen, at its first design').toHaveText(/^1 of 3$/)
    const root = page.frameLocator('iframe[title$="canvas"]').locator('#canvas > [data-inflozo-selected]')
    /** the pointer over the section's root brings its pill; then the pill's own button, by its words */
    const press = async (control) => {
      await root.hover()
      const pill = page.locator('[data-section-pill]')
      await expect(pill, 'the pill is drawn on the pointed section').toHaveCount(1)
      await pill.locator(control).click()
    }
    await press('[aria-label^="Next design"]')
    await expect(count).toHaveText('2 of 3')
    await expect(page.locator('#editor-said')).toHaveText(/^Design 2 of 3 — .+/)
    await press('[aria-label^="Previous design"]')
    await expect(count).toHaveText('1 of 3')
    await press('[data-pill-shuffle]')
    await expect(count, 'Shuffle lands on another design of the ring').not.toHaveText(/^1 of/)
    await page.locator('section[aria-label="Canvas"]').focus()
    await page.keyboard.press('ControlOrMeta+z')
    await expect(count, 'one ⌘Z takes the Shuffle back').toHaveText('1 of 3')
  })
})

test.describe('7.3 · D5f · the pill\'s bin, the one removing gesture no key reaches (1280 × 720)', () => {
  test.use({ viewport: { width: 1280, height: 720 }, hasTouch: false })

  test('the bin over Signup\'s last section asks first, in the dialog vocabulary\'s sheet; Keep it changes nothing, Delete section removes it', async ({ page }) => {
    const EDITOR = await import(new URL('../../apps/web/lib/editor.ts', import.meta.url).href)
    // the stand-in members page (`harness/stand-ins.ts`) — nothing can sit on Signup until Story 10.100
    await page.setExtraHTTPHeaders({ 'x-inflozo-harness-stand-ins': 'on' })
    await page.goto(`${HARNESS}/custom-signup`)
    await expect(page.locator('iframe[title$="canvas"]')).toHaveAttribute('data-painted', 'custom-signup')
    const own = () => page.locator('[data-layer-row]').evaluateAll((els) => els.map((e) => e.dataset.layerRow).filter((k) => !k.startsWith('site:')))
    expect(await own(), 'the control: Signup starts with no section of its own').toHaveLength(0)
    await page.locator('section[aria-label="Canvas"]').focus()
    await page.keyboard.press('ControlOrMeta+k')
    const picker = page.locator('dialog[open][aria-label="Add a section"]')
    await picker.locator('[data-cell][data-design="a30/1"]').focus()
    await page.keyboard.press('Enter')
    await expect(picker).toHaveCount(0)
    await expect.poll(own).toHaveLength(1)
    const [row] = await own()
    await page.locator(`[data-layer-row="${row}"] button`).first().click()
    const root = page.frameLocator('iframe[title$="canvas"]').locator('#canvas > [data-inflozo-selected]')
    const ask = page.locator('dialog[aria-labelledby="editor-empty-title"]')
    const bin = async () => {
      await root.hover()
      const pill = page.locator('[data-section-pill]')
      await expect(pill, 'the pill is drawn on the pointed section').toHaveCount(1)
      await pill.locator('[aria-label^="Delete "]').click()
    }
    await bin()
    await expect(ask).toBeVisible()
    await expect(page.locator('dialog[open] [data-cancel]')).toBeFocused()
    // the sheet's own box (`kit/dialog.ts`): Story 5.22's `sheet` state had shadowed the import inside EditorShell, so
    // every confirm there drew no paper, padding or width until Story 7.3 renamed it
    expect(await ask.evaluate((d) => [getComputedStyle(d).paddingTop, Math.round(d.getBoundingClientRect().width)])).toEqual(['26px', 460])
    await page.locator('dialog[open] [data-cancel]').click()
    await expect(ask).toBeHidden()
    expect(await own(), 'Keep it changes nothing').toHaveLength(1)
    await bin()
    await expect(ask).toBeVisible()
    await page.locator('dialog[open] button', { hasText: EDITOR.EMPTY_TEMPLATE_ASK.confirm }).click()
    await expect.poll(own).toHaveLength(0)
    await expect(page.locator('#editor-said')).toHaveText(/ removed$/)
  })
})

test.describe('7.13 · S14e: a card clicked on the Editor cards canvas is selected (1280 × 720)', () => {
  test.use({ viewport: { width: 1280, height: 720 }, hasTouch: false })

  test('a click on a toggle in the card document selects Toggle: its panel opens and the ring moves to it; a click on a bookmark selects it and never follows its link', async ({ page }) => {
    await page.goto(`${HARNESS}/cards`)
    const frame = page.frameLocator('iframe[data-cards-frame]')
    const ringed = frame.locator('[data-inflozo-card-selected]')
    await expect(ringed, 'the control: the surface opens on Callout, ringed').toHaveClass(/kg-callout-card/)
    await expect(page.locator('#editor-panel-name')).toHaveText('Callout')
    // the heading, as an author's reader would press it (the card's own click opens it too, which is Ghost's)
    await frame.locator('.kg-toggle-card .kg-toggle-heading').first().click()
    await expect(page.locator('#editor-panel-name')).toHaveText('Toggle')
    await expect(ringed).toHaveClass(/kg-toggle-card/)
    await expect(page.locator('#editor-said')).toHaveText(CARD_WORDS.chosen('Toggle'))
    // a card that IS a link: the press selects Bookmark and the canvas never follows the link (AD-21's trap) — the frame
    // stays the card document, asked for Bookmark
    const link = frame.locator('a.kg-bookmark-container').first()
    await expect(link, 'the control: the bookmark is a real link').toHaveAttribute('href', /^https?:\/\//)
    await link.click()
    await expect(page.locator('#editor-panel-name')).toHaveText('Bookmark')
    await expect(ringed).toHaveClass(/kg-bookmark-card/)
    await expect.poll(() => page.locator('iframe[data-cards-frame]').evaluate((f) => f.contentWindow?.location.href ?? '')).toMatch(/\/style-guide\/frame\?view=cards&card=bookmark$/)
  })

  // Story 7.13's review (2026-10-16): the card document is the page canvas's equal for the editor's keys and its menus
  test('after a click on a card, focus is in the card document and the editor\'s keys still answer there; a press there closes an open menu; a card\'s choice adds no history entry', async ({ page }) => {
    await page.goto(`${HARNESS}/cards`)
    const frame = page.frameLocator('iframe[data-cards-frame]')
    const css = () => frame.locator('style[data-order="1c-cards.css"]').evaluate((s) => s.textContent)
    await expect(frame.locator('[data-inflozo-card-selected]')).toHaveClass(/kg-callout-card/)
    await page.getByRole('switch', { name: 'Emoji' }).click()
    await expect.poll(css).toContain('div.kg-callout-emoji { display: none; }')
    // a choice replaces the card document (`location.replace`): a pushed entry would let Back step the canvas through cards
    const before = await page.evaluate(() => history.length)
    await page.locator('#editor-card').click()
    await page.locator('#editor-card-menu [data-card="toggle"]').click()
    await expect(frame.locator('[data-inflozo-card-selected]')).toHaveClass(/kg-toggle-card/)
    expect(await page.evaluate(() => history.length), 'no history entry for a card').toBe(before)
    // the Card menu open, then a press on the canvas: it closes, as a press outside any menu does
    await page.locator('#editor-card').click()
    await expect(page.locator('#editor-card-menu')).toBeVisible()
    await frame.locator('.kg-toggle-card').first().click()
    await expect(page.locator('#editor-card-menu')).toBeHidden()
    expect(await page.evaluate(() => document.activeElement?.matches('iframe[data-cards-frame]')), 'focus is in the card document').toBe(true)
    // ⌘Z from in there undoes the emoji change
    await page.keyboard.press('ControlOrMeta+z')
    await expect.poll(css).not.toContain('kg-callout-emoji')
    await expect(page.locator('[data-customised-card]')).toHaveCount(0)
  })
})

test.describe('R-202 · the line is 1280, on a fine pointer', () => {
  test.use({ viewport: { width: 1279, height: 800 }, hasTouch: false })

  test('1279 is compact and 1280 is not, live and with nothing remounted', async ({ page }) => {
    await page.goto(HARNESS)
    await painted(page)
    // NOTHING READS OR BLOCKS BROWSER ZOOM (FR-D14, UX-DR17, WCAG 1.4.4): the viewport allows every scale
    const meta = await page.locator('meta[name="viewport"]').getAttribute('content')
    expect(meta).toContain('width=device-width')
    expect(meta, 'no maximum-scale and no user-scalable').not.toMatch(/maximum-scale|user-scalable/)
    await expect(page.locator('#editor-more')).toBeVisible()
    await expect(page.locator('[data-icon-rail]')).toBeVisible()
    await expect(page.locator('#editor-layers')).toBeHidden()
    // D8b: the pointer changes only target sizes (D8:33) — a 44px rail of 32px items with 26 × 19 thumbs, and a 28px ⋯
    const rail = await page.locator('[data-icon-rail]').boundingBox()
    const item = await page.locator('[data-rail-row]').first().boundingBox()
    const thumb = await page.locator('[data-rail-row] span').first().boundingBox()
    const more = await page.locator('#editor-more').boundingBox()
    expect([rail.width, item.width, item.height, more.width, more.height]).toEqual([44, 32, 32, 28, 28])
    expect([Math.round(thumb.width), Math.round(thumb.height)]).toEqual([26, 19])
    // "Hover states are live here" (D8b): a rail item lights under the pointer
    const lit = page.locator('[data-rail-row]').nth(1)
    const rest = await lit.evaluate((e) => getComputedStyle(e).backgroundColor)
    await lit.hover()
    await expect.poll(() => lit.evaluate((e) => getComputedStyle(e).backgroundColor), { message: 'hover lights the item' }).not.toBe(rest)
    // a click on it opens Controls over the canvas, the scrim starting where the rail ends; a click on the scrim closes it
    await lit.click()
    await expect(page.locator('#editor-controls')).toBeVisible()
    const scrim = await page.locator('[data-scrim]').boundingBox()
    expect(Math.round(scrim.x), 'the scrim stops at the rail').toBe(Math.round(rail.x + rail.width))
    await page.locator('[data-scrim]').click({ position: { x: 20, y: 200 } })
    await expect(page.locator('#editor-controls')).toBeHidden()
    await expect(lit, 'the selection is kept').toHaveAttribute('aria-current', 'true')
    await page.frameLocator('iframe[title$="canvas"]').locator('body').evaluate((b) => { b.dataset.kept = 'yes' })
    await page.setViewportSize({ width: 1280, height: 800 })
    await expect(page.locator('#editor-more')).toBeHidden()
    await expect(page.locator('#editor-mode')).toBeVisible()
    await expect(page.locator('#editor-layers')).toBeVisible()
    await expect(page.locator('#editor-controls')).toBeVisible()
    await expect(page.locator('[data-icon-rail]')).toHaveCount(0)
    expect(await page.frameLocator('iframe[title$="canvas"]').locator('body').evaluate((b) => b.dataset.kept)).toBe('yes')
  })
})

test.describe('D5d · page 2 on a tablet: the pill\'s two parts are 44px, and the ground grows so nothing meets the card', () => {
  test.use(device('iPad Pro 11'))

  test('the pill at 44, clear of the page card and the chip; the source pill at 44, clear of the card below', async ({ page }) => {
    await page.goto(HARNESS)
    await painted(page)
    const names = await page.locator('[data-rail-row]').evaluateAll((els) => els.map((e) => e.getAttribute('aria-label')))
    await page.locator('[data-rail-row]').nth(names.findIndex((n) => /Three Up/.test(n))).tap()
    await expect(page.locator('#editor-controls')).toBeVisible()
    await page.locator('#editor-controls [data-page-row] [role="radio"]', { hasText: '2' }).tap()
    await expect(page.locator('iframe[title$="canvas"]')).toHaveAttribute('data-page', '2')
    await page.locator('[data-scrim]').tap({ position: { x: 20, y: 200 } })
    await expect(page.locator('#editor-controls')).toBeHidden()
    const box = (s) => page.locator(s).first().boundingBox()
    const meets = (a, b) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height
    const [words, back] = await Promise.all(['[data-page-two-pill] > span', '[data-page-two-pill] > button'].map(box))
    expect([Math.round(words.height), Math.round(back.height)], 'both parts are a finger\'s 44').toEqual([44, 44])
    const [pill, chip, card, source] = await Promise.all(['[data-page-two-pill]', '#editor-viewport', 'section[aria-label="Canvas"] > div', '#editor-source'].map(box))
    expect(meets(pill, card), 'the pill meets the page card').toBe(false)
    expect(meets(pill, chip), 'the pill meets the chip').toBe(false)
    expect(meets(source, card), 'the source pill meets the page card').toBe(false)
  })
})

test.describe('D5d · the page-2 pill and the chip share one row, and never meet', () => {
  test.use({ viewport: { width: 720, height: 900 }, hasTouch: false })

  test('at 720 the pill clears the chip on every device — centred where the chip leaves room, and right of it where it does not', async ({ page }) => {
    await page.goto(HARNESS)
    await painted(page)
    // page 2 is offered on the main feed's panel: chosen from the rail, where the harness's post grid carries the flag
    const names = await page.locator('[data-rail-row]').evaluateAll((els) => els.map((e) => e.getAttribute('aria-label')))
    const grid = names.findIndex((n) => /Three Up/.test(n))
    expect(grid, 'the harness Home carries the post grid').toBeGreaterThan(-1)
    await page.locator('[data-rail-row]').nth(grid).click()
    await expect(page.locator('#editor-controls')).toBeVisible()
    await page.locator('#editor-controls [data-page-row] [role="radio"]', { hasText: '2' }).click()
    await expect(page.locator('iframe[title$="canvas"]')).toHaveAttribute('data-page', '2')
    await page.keyboard.press('Escape')
    await expect(page.locator('#editor-controls')).toBeHidden()
    const meets = (a, b) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height
    const devicesOnTrack = await page.locator('#editor-device [role="radio"]').count()
    for (const width of [720, 560]) {
      await page.setViewportSize({ width, height: 900 })
      for (let n = 0; n < devicesOnTrack; n++) {
        await page.locator('section[aria-label="Canvas"]').focus()
        await page.keyboard.press(String(n + 1))
        await page.waitForTimeout(250)
        // the card is the ground's FIRST element child, as it always is (the chip and the pill come after it)
        const [pill, chip, card] = await Promise.all(['[data-page-two-pill]', '#editor-viewport', 'section[aria-label="Canvas"] > div'].map((s) => page.locator(s).first().boundingBox()))
        expect(meets(pill, chip), `${width}, device ${n + 1}: the pill meets the chip`).toBe(false)
        expect(meets(pill, card), `${width}, device ${n + 1}: the pill meets the page card`).toBe(false)
        // "centred, or slid right of the chip" (the matrix's row): the grid centres it while the chip leaves room either
        // side, and otherwise starts it after the chip — at 560 there is never room, so it must have slid
        const stage = await page.locator('section[aria-label="Canvas"]').boundingBox()
        const centred = Math.abs(pill.x + pill.width / 2 - (stage.x + stage.width / 2)) < 2
        const slid = pill.x >= chip.x + chip.width
        expect(centred || slid, `${width}, device ${n + 1}: centred, or right of the chip`).toBe(true)
        if (width === 560) expect(slid, 'too narrow to centre: it slides right of the chip').toBe(true)
      }
    }
  })
})

/** The bar, measured: the centred group against the last thing drawn on its left and the first on its right, and every
 *  visible control inside the window. The columns are the header's two in-flow `div`s either side of `#editor-centre`. */
const barMeasure = (page) =>
  page.evaluate(() => {
    const header = document.querySelector('header')
    const group = document.getElementById('editor-centre').getBoundingClientRect()
    const shown = (el) => el.checkVisibility() && el.getBoundingClientRect().width > 0
    const [left, right] = [header.children[1], header.children[3]].map((col) => [...col.querySelectorAll('*')].filter(shown).map((el) => el.getBoundingClientRect()))
    const width = document.documentElement.clientWidth
    // the skip link is `sr-only` until focused — a 1px box the platform may park at -1 — so it is not a drawn control
    const outside = [...header.querySelectorAll('button:not([data-skip-canvas]), a[href]')].filter(shown)
      .filter((el) => { const r = el.getBoundingClientRect(); return r.left < 0 || r.right > width + 0.5 })
      .map((el) => `${el.tagName}[${el.getAttribute('aria-label') ?? el.textContent.trim().slice(0, 24)}] ${JSON.stringify(el.getBoundingClientRect().toJSON())}`)
    return {
      leftEnd: Math.max(...left.map((r) => r.right)),
      rightStart: Math.min(...right.map((r) => r.left)),
      group: [group.left, group.right],
      outside,
    }
  })

test.describe('the bar at every width from 720, either pointer, on Home and on the Paywall: the centred group meets neither side', () => {
  for (const [pointer, widths] of [['fine', [720, 900, 1100, 1279, 1280, 1440]], ['touch', [768, 834, 1024, 1366]]]) {
    test(`${pointer}: ${widths.join(', ')}`, async ({ browser, baseURL }) => {
      for (const width of widths) {
        for (const path of ['', '/paywall']) {
          const context = await browser.newContext({ baseURL, viewport: { width, height: 900 }, hasTouch: pointer === 'touch', isMobile: pointer === 'touch' })
          const page = await context.newPage()
          await page.goto(`${HARNESS}${path}`)
          await expect(page.locator('iframe[title$="canvas"]')).toHaveAttribute('data-painted', path ? 'paywall' : 'home')
          const m = await barMeasure(page)
          const at = `${pointer} ${width} ${path || '/'}`
          expect(m.leftEnd, `${at}: the left side ends before the group`).toBeLessThanOrEqual(m.group[0] + 0.5)
          expect(m.rightStart, `${at}: the right side starts after the group`).toBeGreaterThanOrEqual(m.group[1] - 0.5)
          expect(m.outside, `${at}: no control of the bar is outside the window`).toEqual([])
          await context.close()
        }
      }
    })
  }
})

/** The Section Picker's grid as a width draws it: its column count, and per design whether its name and its tier tag
 *  are whole. The card's footer is its last child: the name's span first, the category and tier tag last (`Card`). */
async function pickerAt(browser, baseURL, options) {
  const context = await browser.newContext({ baseURL, ...options })
  const page = await context.newPage()
  await page.goto(HARNESS)
  await painted(page)
  await page.locator('section[aria-label="Canvas"]').focus()
  await page.keyboard.press('ControlOrMeta+k')
  const grid = page.locator('dialog[open][aria-label="Add a section"] [data-picker-grid]')
  await expect(grid).toBeVisible()
  // a card takes its span once its preview has drawn and reported its shape (`spanFor`)
  await page.waitForTimeout(1500)
  const read = await grid.evaluate((g) => ({
    columns: getComputedStyle(g).gridTemplateColumns.split(' ').length,
    cards: Object.fromEntries([...g.children].map((card) => {
      const foot = card.lastElementChild
      const name = foot.firstElementChild.firstElementChild
      const tags = foot.lastElementChild
      const [tier, track] = [tags.lastElementChild.getBoundingClientRect(), tags.getBoundingClientRect()]
      return [card.querySelector('[data-cell]').dataset.design, {
        name: name.scrollWidth <= name.clientWidth + 0.5,
        tier: tier.left >= track.left - 0.5 && tier.right <= track.right + 0.5,
      }]
    })),
  }))
  await context.close()
  return read
}

test.describe('R-203 · the Section Picker below 1280: fewer, wider cards, each keeping its name, its Add and its tier tag', () => {
  test('four columns at full width, two below 1280 and on the iPad Pro 11, one where two would cut the names — and nothing cut that full width shows whole', async ({ browser, baseURL }) => {
    const full = await pickerAt(browser, baseURL, { viewport: { width: 1440, height: 900 } })
    expect(full.columns, 'S5a as the owner re-shaped it (R-153): four columns').toBe(4)
    for (const [label, options, columns] of [
      ['1279', { viewport: { width: 1279, height: 900 } }, 2],
      ['900', { viewport: { width: 900, height: 900 } }, 2],
      ['iPad Pro 11', device('iPad Pro 11'), 2],
      ['iPad Mini', device('iPad Mini'), 1],
      ['720', { viewport: { width: 720, height: 900 } }, 1],
      ['640', { viewport: { width: 640, height: 900 } }, 1],
    ]) {
      const at = await pickerAt(browser, baseURL, options)
      expect(at.columns, `${label}: the number of columns`).toBe(columns)
      for (const [id, card] of Object.entries(at.cards)) {
        expect(card.tier, `${label}: ${id}'s Free or Pro tag is whole`).toBe(true)
        // a name too long for the widest card is cut at full width too (the harness's fixture ring); every other is whole
        if (full.cards[id]?.name) expect(card.name, `${label}: ${id}'s name, whole at full width, is whole here`).toBe(true)
      }
    }
  })
})

// ── Story 5.24e — the sweep: the editor ───────────────────────────────────────────────────────────────────────────

test('DW-283 (Story 5.24e): on a 600-wide tablet the Paywall\'s MEMBERS OFF chip is whole or absent, and no control of the bar leaves the window', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ baseURL, viewport: { width: 600, height: 960 }, hasTouch: true, isMobile: true })
  const page = await context.newPage()
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-site': 'members-off' })
  await page.goto(`${HARNESS}/paywall`)
  await expect(page.locator('iframe[title$="canvas"]')).toHaveAttribute('data-painted', 'paywall')
  // the stop's own control: C3b's card is up, so the chip is due
  await expect(page.locator('[data-paywall-off]')).toBeVisible()
  expect((await barMeasure(page)).outside, 'no control of the bar is outside the window').toEqual([])
  const chip = page.locator('[data-members-off-chip]')
  if (await chip.isVisible()) expect(await chip.evaluate((el) => el.scrollWidth <= el.clientWidth + 0.5), 'the chip, where drawn, is whole').toBe(true)
  await context.close()
})

test('DW-199 (Story 5.24e): the skeleton\'s card is the real card\'s box — on a short wide window and a big screen as on the control, 1440 × 900', async ({ browser, baseURL }) => {
  /** the page card's box: the server's skeleton with scripts off, the editor's own card with them on */
  const card = async (viewport, script) => {
    const context = await browser.newContext({ baseURL, viewport, javaScriptEnabled: script })
    const page = await context.newPage()
    await page.goto(HARNESS)
    if (script) await painted(page)
    const box = script
      ? await page.locator('section[aria-label="Canvas"]').evaluate((stage) => stage.firstElementChild.getBoundingClientRect().toJSON())
      : await page.locator('[data-skeleton-card]').evaluate((el) => el.getBoundingClientRect().toJSON())
    await context.close()
    return box
  }
  for (const viewport of [{ width: 1440, height: 900 }, { width: 1440, height: 600 }, { width: 2560, height: 1440 }]) {
    const [skeleton, real] = [await card(viewport, false), await card(viewport, true)]
    const at = `${viewport.width} × ${viewport.height}`
    for (const side of ['x', 'y', 'width', 'height']) expect(Math.abs(skeleton[side] - real[side]), `${at}: the skeleton's ${side} is the card's`).toBeLessThanOrEqual(1)
  }
})

test('DW-189 (Story 5.24e): a site-wide footer\'s grip dragged above the header keeps its slot in the footer band, and the drop moves nothing', async ({ page }) => {
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-stand-ins': 'on' })
  await page.goto(HARNESS)
  await painted(page)
  const site = await page.locator('[data-layer-row^="site:"]').evaluateAll((all) => all.map((r) => r.dataset.layerRow))
  expect(site, 'the control: the header, then the stand-in footer').toHaveLength(2)
  const [header, footer] = await Promise.all(site.map((key) => page.locator(`[data-layer-row="${key}"]`).boundingBox()))
  const grip = await page.locator(`[data-layer-row="${site[1]}"] > span[aria-hidden]`).first().boundingBox()
  await page.mouse.move(grip.x + grip.width / 2, grip.y + grip.height / 2)
  await page.mouse.down()
  // up past the header, in steps, as a hand drags
  await page.mouse.move(grip.x + grip.width / 2, header.y - 30, { steps: 12 })
  const slot = await page.locator('[data-drop-slot]').boundingBox()
  expect(slot, 'the control: the drag is live and draws its slot').not.toBeNull()
  expect(slot.y, 'the slot stays in the footer band, never above the header').toBeGreaterThanOrEqual(footer.y - 1)
  await page.mouse.up()
  const order = () => page.locator('[data-layer-row^="site:"]').evaluateAll((all) => all.map((r) => r.dataset.layerRow))
  await expect.poll(order).toEqual(site)
  // DW-189: and THE CANVAS PILL'S GRIP over the footer's own section, read against the sections as they sit on the page
  const last = page.frameLocator('iframe[title$="canvas"]').locator('#canvas > :last-child')
  await last.hover()
  const pill = page.locator('[data-section-pill]')
  await expect(pill, 'the control: the footer\'s pill is drawn').toHaveCount(1)
  const handle = await pill.locator('[title="Drag to reorder"]').boundingBox()
  await page.mouse.move(handle.x + handle.width / 2, handle.y + handle.height / 2)
  await page.mouse.down()
  await page.mouse.move(handle.x + handle.width / 2, 5, { steps: 12 })
  const slot2 = await page.locator('[data-drop-slot]').boundingBox()
  expect(slot2, 'the control: the pill\'s drag draws the same slot in Layers').not.toBeNull()
  expect(slot2.y, 'the pill\'s slot stays in the footer band too').toBeGreaterThanOrEqual(footer.y - 1)
  await page.mouse.up()
  await expect.poll(order).toEqual(site)
})

test('R-217 (DW-188, Story 5.24e): a mouse over a Layers row outlines its section — no pill, never a scroll — and leaving takes it away', async ({ page }) => {
  await page.goto(HARNESS)
  await painted(page)
  const canvas = page.frameLocator('iframe[title$="canvas"]')
  /** the hover outline's boxes in the canvas's chrome layer, as drawn */
  const hovers = () => canvas.locator('body').evaluate((body) =>
    [...body.ownerDocument.querySelectorAll('[data-inflozo-chrome]')].flatMap((h) => [...(h.shadowRoot?.querySelectorAll('[data-chrome="hover"]') ?? [])])
      .filter((el) => getComputedStyle(el).visibility !== 'hidden').map((el) => el.getBoundingClientRect().toJSON()))
  const scrolled = () => canvas.locator('body').evaluate((body) => body.ownerDocument.defaultView.scrollY)
  /** the name tag drawn on the outline, as its words read */
  const tags = () => canvas.locator('body').evaluate((body) =>
    [...body.ownerDocument.querySelectorAll('[data-inflozo-chrome]')].flatMap((h) => [...(h.shadowRoot?.querySelectorAll('[data-chrome="tag"]') ?? [])])
      .filter((el) => getComputedStyle(el).visibility !== 'hidden').map((el) => el.textContent))
  const nameOf = (key) => page.locator(`[data-layer-row="${key}"] button`).first().innerText()
  expect(await scrolled(), 'the canvas starts at its top').toBe(0)
  const rows = await page.locator('[data-layer-row]').evaluateAll((all) => all.map((r) => r.dataset.layerRow).filter((k) => !k.startsWith('ghost:')))
  // over the first row: its section — the canvas's first — is outlined with its name, and nothing else is drawn for it
  await page.locator(`[data-layer-row="${rows[0]}"]`).hover()
  await expect.poll(async () => (await hovers()).length, { message: 'one outline' }).toBe(1)
  const [box] = await hovers()
  const first = await canvas.locator('#canvas > *').first().evaluate((el) => el.getBoundingClientRect().toJSON())
  expect(Math.abs(box.top - first.top) <= 2 && Math.abs(box.height - first.height) <= 2, 'over its own section').toBe(true)
  await expect.poll(tags, { message: 'and its name tag' }).toEqual([await nameOf(rows[0])])
  await expect(page.locator('[data-section-pill]'), 'no pill: nothing pressable comes with a row\'s pointer').toHaveCount(0)
  // over a row whose section is below the fold: outlined where it is, and the page does not move
  const last = await canvas.locator('#canvas > *').last().evaluate((el) => ({ top: el.getBoundingClientRect().top, fold: el.ownerDocument.defaultView.innerHeight }))
  expect(last.top, 'the control: the last row\'s section starts below the fold').toBeGreaterThanOrEqual(last.fold)
  await page.locator(`[data-layer-row="${rows.at(-1)}"]`).hover()
  await page.waitForTimeout(600)
  expect(await scrolled(), 'the page never moves for a pointer').toBe(0)
  const [far] = await hovers()
  expect(Math.abs(far.top - last.top) <= 2, 'outlined where it is, below the fold').toBe(true)
  await expect.poll(tags, { message: 'with its own name' }).toEqual([await nameOf(rows.at(-1))])
  await expect(page.locator('[data-section-pill]')).toHaveCount(0)
  expect(await canvas.locator('[data-inflozo-insert]').count(), 'no insertion hairline either').toBe(0)
  // away: none
  await page.mouse.move(700, 15)
  await expect.poll(async () => (await hovers()).length, { message: 'leaving takes it away' }).toBe(0)
  // a press is a selection, and R-156's reveal brings its section into view
  await page.locator(`[data-layer-row="${rows.at(-1)}"] button`).first().click()
  await expect.poll(() => canvas.locator('#canvas > *').last().evaluate((el) => {
    const top = el.getBoundingClientRect().top
    return top >= 0 && top < el.ownerDocument.defaultView.innerHeight
  }), { message: 'the press reveals the section below the fold' }).toBe(true)
})

// ── Story 7.18a — Ship it and the wizard by pointer (S4, S8): a click opens it, the backdrop closes it, and once it
// starts it finishes — a click on the backdrop while it uploads closes nothing. The route answers canned job states
// (`page.route`), as the keyboard journey's do; the walk's step 113 ships for real.
test.describe('7.18a · Ship it by pointer (1280 × 720)', () => {
  test.use({ viewport: { width: 1280, height: 720 }, hasTouch: false })

  test('a click opens the wizard and a click on the backdrop closes it — except while it uploads', async ({ page }) => {
    const job = 'job-718'
    const at = '2026-10-18T10:00:00.000Z'
    const view = (stage, timings) => ({ job: { id: job, stage, error: null, timings, cancelRequested: false }, deploy: { version: '1.0.0', themeName: 'inflozo-pilot-sections', status: 'checking', activated: false, bytes: 1000, gscan: { major: 6, gscan: '4.49.7', blocked: false, errors: [], warnings: [] }, quality: { blocked: false, errors: [], warnings: [] } }, previous: null, routesFile: null })
    let answer = view('awaiting_ship', { compiling: { at, ms: 1, bytes: 1000 }, checking: { at, ms: 1 } })
    await page.route((url) => /\/projects\/[^/]+\/deploy$/.test(url.pathname), (route) => {
      if (route.request().method() === 'POST') {
        if (route.request().postDataJSON().intent === 'ship') answer = view('uploading', { compiling: { at, ms: 1, bytes: 1000 }, checking: { at, ms: 1 }, uploading: { at } })
        return route.fulfill({ status: 202, contentType: 'application/json', body: JSON.stringify({ job }) })
      }
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(answer) })
    })
    await page.setExtraHTTPHeaders({ 'x-inflozo-harness-ship': 'full' })
    await page.goto(HARNESS)
    await painted(page)
    const wizard = page.locator('dialog[data-deploy-wizard]')
    await page.locator('#editor-ship').click()
    await expect(wizard).toHaveAttribute('data-deploy-wizard', 'destination')
    // the backdrop: a point outside the sheet's box
    await page.mouse.click(10, 700)
    await expect(wizard).toHaveCount(0)
    await page.locator('#editor-ship').click()
    await page.locator('#deploy-run').click()
    await expect(page.locator('#deploy-ship')).not.toHaveAttribute('aria-disabled', 'true')
    await page.locator('#deploy-ship').click()
    await expect(wizard).toHaveAttribute('data-deploy-wizard', 'ship')
    await page.mouse.click(10, 700)
    await expect(wizard, 'uploading: once it starts, it finishes').toBeVisible()
  })
})

// ── Story 7.19 — D1b at the frame's two widths (`D1 First-Deploy Gates.dc.html:95-151`): at 1440 the card is 700 wide and the
// picture sits beside the token box, its 280 × 150 slot; at 390 (a narrow desktop window — a fine pointer keeps the editor,
// R-76) the picture stacks under the box and nothing scrolls sideways. `first` is the harness's first deploy (the Safety net
// offered); D1c shares D1b's width. Story 7.19's review adds 820, just under `tablet`: the card is still 700 there, so a picture
// as wide as the card cropped the box away — it stays at most 280 (D1b's own crop) at every width.
test.describe('7.19 · the Safety net at 1440, 820 and 390', () => {
  test.use({ hasTouch: false, isMobile: false })
  for (const width of [1440, 820, 390]) {
    test(`D1b at ${width}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 })
      await page.setExtraHTTPHeaders({ 'x-inflozo-harness-ship': 'first' })
      await page.goto(HARNESS)
      await painted(page)
      const wizard = page.locator('dialog[data-deploy-wizard]')
      await page.locator('#editor-ship').click()
      await page.locator('#deploy-next').click()
      await expect(wizard).toHaveAttribute('data-deploy-wizard', 'safety')
      await expect(page.locator('#deploy-token')).toBeFocused()
      // THE PICTURE IS FETCHED WHEN THE STEP OPENS: wait for it, never read it once. A single read landed before its bytes
      // on CI (Story 7.20b's Deploy, 2026-11-24, a push that touched no code here); a picture that never loads still fails
      // the `loaded` expectation below, after the wait.
      await page.waitForFunction(() => {
        const img = document.querySelector('dialog[data-deploy-wizard] img')
        return Boolean(img && img.complete && img.naturalWidth > 0)
      }, null, { timeout: 10_000 }).catch(() => {})
      const m = await page.evaluate(() => {
        const box = (el) => el.getBoundingClientRect()
        const dialog = document.querySelector('dialog[data-deploy-wizard]')
        const style = getComputedStyle(dialog)
        const input = box(document.getElementById('deploy-token'))
        const img = document.querySelector('dialog[data-deploy-wizard] img')
        return {
          content: box(dialog).width - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight),
          right: box(dialog).right,
          input: { left: input.left, right: input.right, top: input.top, bottom: input.bottom },
          img: { left: box(img).left, top: box(img).top, width: box(img).width, height: box(img).height, loaded: img.complete && img.naturalWidth > 0, fit: getComputedStyle(img).objectFit, pos: getComputedStyle(img).objectPosition },
          scroll: document.documentElement.scrollWidth,
          inner: window.innerWidth,
          // the rail's last step, against the card's own inner edge, and no step's words or disc running into the next's
          rail: box(document.querySelector('dialog[data-deploy-wizard] ol li:last-child')).right - (box(dialog).right - parseFloat(style.paddingRight)),
          touching: [...document.querySelectorAll('dialog[data-deploy-wizard] ol li')].map((li) => li.firstElementChild.getBoundingClientRect())
            .some((r, i, all) => i > 0 && r.left < all[i - 1].right + 8),
        }
      })
      expect(m.img.loaded, 'the picture is served on this host (`public/deploy/`, outside the proxy)').toBe(true)
      expect([m.img.fit, m.img.pos, m.img.height]).toEqual(['cover', '50% 100%', 150])
      expect(m.img.width, 'D1b\'s 280 crop, never wider').toBeLessThanOrEqual(280)
      expect(m.scroll, 'nothing scrolls sideways').toBeLessThanOrEqual(m.inner)
      expect(m.right).toBeLessThanOrEqual(m.inner)
      expect(m.rail, 'the rail\'s five steps stay inside the card').toBeLessThanOrEqual(0.5)
      expect(m.touching, 'each step stands clear of the next').toBe(false)
      if (width === 1440) {
        expect(m.content, 'D1b is 700 wide').toBe(700)
        expect(m.img.width).toBe(280)
        expect(m.img.left, 'the picture beside the box').toBeGreaterThan(m.input.right)
        expect(m.img.top).toBeLessThan(m.input.bottom)
      } else {
        if (width === 390) expect(m.content, 'held by the window').toBeLessThan(700)
        expect(m.img.top, 'the picture under the box').toBeGreaterThan(m.input.bottom)
      }
      // the control: Destination keeps S8's 520
      await page.locator('#deploy-safety-back').click()
      await expect(wizard).toHaveAttribute('data-deploy-wizard', 'destination')
      if (width === 1440) {
        expect(await wizard.evaluate((d) => d.getBoundingClientRect().width - parseFloat(getComputedStyle(d).paddingLeft) * 2)).toBe(520)
      }
    })
  }
})

// ── Story 7.24 — D1a's first-deploy confirmation at 1440, 820 and 390 (`D1 First-Deploy Gates.dc.html:28-93`), under `first` (the
// pill and the permanence line) and `taken` (the suffix sentence before it): the pill `:47` mono 10/500 in a `line` pill 2 × 9 beside
// the title; the box `:69-76` a column, gap 5, `line` border, radius 10, 11 × 13, its label 12, the name mono 12.5/500 at the box's
// right edge, the line 11 at 1.55. A long name is never cut (the review, 2026-11-27: the box is how the user catches the exact
// theme) — it wraps onto its own line under the label, whole and inside the box; the line wraps inside the box; nothing scrolls
// sideways.
test.describe('7.24 · D1a\'s pill and theme box at 1440, 820 and 390', () => {
  test.use({ hasTouch: false, isMobile: false })
  for (const shape of ['first', 'taken']) {
    for (const width of [1440, 820, 390]) {
      test(`${shape} at ${width}`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 })
        await page.setExtraHTTPHeaders({ 'x-inflozo-harness-ship': shape })
        await page.goto(HARNESS)
        await painted(page)
        const wizard = page.locator('dialog[data-deploy-wizard]')
        await page.locator('#editor-ship').click()
        await expect(wizard).toHaveAttribute('data-deploy-wizard', 'destination')
        await expect(wizard.locator('[data-theme-new]')).toBeVisible()
        const measure = () => page.evaluate(() => {
          const px = (v) => parseFloat(v)
          const q = (sel) => document.querySelector(`dialog[data-deploy-wizard] ${sel}`)
          const box = q('[data-theme-new]')
          const name = q('[data-theme-name]')
          const line = q('[data-theme-line]')
          const label = name.previousElementSibling
          const pill = q('[data-first-deploy]')
          const title = document.getElementById('deploy-title')
          const b = getComputedStyle(box)
          const r = (el) => el.getBoundingClientRect()
          const lh = (el) => px(getComputedStyle(el).lineHeight)
          return {
            box: { dir: b.flexDirection, gap: b.rowGap, border: [b.borderTopWidth, b.borderTopColor], radius: b.borderTopLeftRadius, pad: [b.paddingTop, b.paddingLeft], left: r(box).left, right: r(box).right },
            label: { size: getComputedStyle(label).fontSize, color: getComputedStyle(label).color, lines: Math.round(r(label).height / lh(label)), bottom: r(label).bottom },
            name: { size: getComputedStyle(name).fontSize, weight: getComputedStyle(name).fontWeight, mono: /mono/i.test(getComputedStyle(name).fontFamily), right: r(name).right, left: r(name).left, top: r(name).top, height: r(name).height, lh: lh(name), cut: name.scrollWidth > name.clientWidth },
            line: { size: getComputedStyle(line).fontSize, lh: lh(line) / px(getComputedStyle(line).fontSize), color: getComputedStyle(line).color, left: r(line).left, right: r(line).right, lines: Math.round(r(line).height / lh(line)), text: line.textContent },
            pill: pill === null ? null : (() => {
              const p = getComputedStyle(pill)
              return { size: p.fontSize, weight: p.fontWeight, mono: /mono/i.test(p.fontFamily), border: [p.borderTopWidth, p.borderTopColor], radius: p.borderTopLeftRadius, pad: [p.paddingTop, p.paddingLeft], color: p.color, gap: r(pill).left - r(title).right, middle: Math.abs((r(pill).top + r(pill).bottom) / 2 - (r(title).top + r(title).bottom) / 2) }
            })(),
            scroll: document.documentElement.scrollWidth,
            inner: window.innerWidth,
          }
        })
        const m = await measure()
        const INK_SOFT = 'rgb(110, 106, 100)'
        const LINE = 'rgb(231, 226, 219)'
        expect(m.box, 'D1a :69-76').toMatchObject({ dir: 'column', gap: '5px', border: ['1px', LINE], radius: '10px', pad: ['11px', '13px'] })
        expect(m.label).toMatchObject({ size: '12px', color: INK_SOFT, lines: 1 })
        expect([m.name.size, m.name.weight, m.name.mono]).toEqual(['12.5px', '500', true])
        expect(Math.abs(m.box.right - 13 - 1 - m.name.right), 'the name at the box\'s right edge (ml-auto)').toBeLessThanOrEqual(0.5)
        expect(m.name.cut, 'the name whole').toBe(false)
        expect([m.line.size, m.line.color]).toEqual(['11px', INK_SOFT])
        expect(m.line.lh).toBeCloseTo(1.55, 2)
        expect(m.line.left).toBeGreaterThanOrEqual(m.box.left + 13)
        expect(m.line.right, 'the line inside the box').toBeLessThanOrEqual(m.box.right - 13 + 0.5)
        if (width === 390) expect(m.line.lines, 'the line wraps inside the box').toBeGreaterThan(1)
        if (shape === 'first') {
          expect(m.pill, 'D1a :47').toMatchObject({ size: '10px', weight: '500', mono: true, border: ['1px', LINE], radius: '24px', pad: ['2px', '9px'], color: INK_SOFT })
          expect(m.pill.gap, 'beside the title, 9 apart').toBeCloseTo(9, 0)
          expect(m.pill.middle, 'centred on the title').toBeLessThanOrEqual(1)
        } else {
          expect(m.pill, '`taken` is no first deploy of the site').toBe(null)
          expect(m.line.text.startsWith('inflozo-pilot-sections is already used'), 'the suffix sentence first').toBe(true)
          expect(m.line.text.indexOf('This name is permanent')).toBeGreaterThan(0)
        }
        expect(m.scroll, 'nothing scrolls sideways').toBeLessThanOrEqual(m.inner)
        // a long name: never cut — it wraps onto its own line(s) under the label, whole, inside the box, never pushing the box wider
        await page.evaluate(() => {
          document.querySelector('dialog[data-deploy-wizard] [data-theme-name]').textContent = `inflozo-${'a-very-long-project-name-'.repeat(6)}2`
        })
        const long = await measure()
        expect(long.name.cut, 'the long name is whole').toBe(false)
        expect(long.name.height, 'it wraps').toBeGreaterThan(long.name.lh + 0.5)
        expect(long.name.top, 'on its own line, under the label').toBeGreaterThanOrEqual(long.label.bottom - 0.5)
        expect(long.name.left).toBeGreaterThanOrEqual(long.box.left + 13 + 1 - 0.5)
        expect(long.name.right).toBeLessThanOrEqual(long.box.right - 13 - 1 + 0.5)
        expect(long.label.lines, '"Theme to be created" keeps its one line beside it').toBe(1)
        expect(long.box.right, 'the box keeps its width').toBeCloseTo(m.box.right, 0)
        expect(long.scroll, 'nothing scrolls sideways').toBeLessThanOrEqual(long.inner)
      })
    }
  }
})

// ── Story 7.20a — the Backup step at its frame's width (D1d, `D1 First-Deploy Gates.dc.html:208-358`, as R-283 cut it to two rows):
// at 1440 the card is 780 wide, scrolling INSIDE the wizard where it is taller than the window, the Downloads beside their rows'
// words; at 820 (under `tablet`) and 390 nothing scrolls
// sideways and each Download sits under its row's words. B12a and B12b (`B Missing Surfaces.dc.html:1044-1102`) are 600 at 1440
// and held by the window at 390. The deploy route is answered here with canned views, as the journeys answer it.
const AT720 = '2026-10-26T10:00:00.000Z'
const VIEW720 = (stage, timings, error = null) => ({
  job: { id: 'job-720', stage, error, timings, cancelRequested: false },
  deploy: { version: '1.0.0', themeName: 'inflozo-pilot-sections', status: 'checking', activated: false, bytes: 240_000, gscan: { major: 6, gscan: '6.4.2', blocked: false, errors: [], warnings: [] }, quality: { blocked: false, errors: [], warnings: [] } },
  previous: null, routesFile: null,
})
const CHECKED720 = { compiling: { at: AT720, ms: 1400, bytes: 240_000 }, checking: { at: AT720, ms: 2100 } }
async function plant720(page, shipView) {
  let intent = null
  await page.route((url) => /\/projects\/[^/]+\/deploy$/.test(url.pathname), (route) => {
    const req = route.request()
    if (req.method() === 'POST') {
      intent = req.postDataJSON().intent
      return route.fulfill({ status: 202, contentType: 'application/json', body: JSON.stringify({ job: 'job-720' }) })
    }
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(intent === 'ship' ? shipView : VIEW720('awaiting_ship', CHECKED720)) })
  })
}
const measure720 = (page) => page.evaluate(() => {
  const dialog = document.querySelector('dialog[data-deploy-wizard]')
  const style = getComputedStyle(dialog)
  const r = dialog.getBoundingClientRect()
  return {
    content: r.width - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight),
    right: r.right,
    bottom: r.bottom,
    scrolls: dialog.scrollHeight > dialog.clientHeight,
    overflow: style.overflowY,
    scroll: document.documentElement.scrollWidth,
    inner: window.innerWidth,
    innerHeight: window.innerHeight,
  }
})
test.describe('7.20a · the Backup step at 1440, 820 and 390; B12a and B12b at 1440 and 390', () => {
  test.use({ hasTouch: false, isMobile: false })
  for (const width of [1440, 820, 390]) {
    test(`Backup at ${width}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 })
      await page.setExtraHTTPHeaders({ 'x-inflozo-harness-ship': 'first', 'x-inflozo-harness-token': 'held', 'x-inflozo-harness-backup': 'self' })
      await page.goto(HARNESS)
      await painted(page)
      const wizard = page.locator('dialog[data-deploy-wizard]')
      await page.locator('#editor-ship').click()
      await page.locator('#deploy-next').click()
      await expect(wizard).toHaveAttribute('data-deploy-wizard', 'backup')
      const m = await measure720(page)
      // every row the card draws — R-283's two, each with its Download (the token is held)
      const rows = await page.evaluate(() => [...document.querySelectorAll('[data-gate-row]')].map((row) => {
        const words = row.querySelector('[id$="-body"]').getBoundingClientRect()
        const button = row.querySelector('button').getBoundingClientRect()
        return { beside: button.left >= words.right, under: button.top >= words.bottom, inside: button.right <= row.getBoundingClientRect().right + 0.5 }
      }))
      expect(m.scroll, 'nothing scrolls sideways').toBeLessThanOrEqual(m.inner)
      expect(m.right).toBeLessThanOrEqual(m.inner)
      expect(m.bottom, 'the card stays inside the window').toBeLessThanOrEqual(m.innerHeight)
      // R-283 cut the card to two rows, so at 1440 × 900 it may fit whole; wherever it is taller than the window it scrolls inside
      expect(m.overflow, 'the card scrolls inside the wizard, never the page').toBe('auto')
      if (width === 390) expect(m.scrolls, 'stacked at 390, it is taller than the window and scrolls inside it').toBe(true)
      expect(rows, 'R-283: two rows, Theme and routes.yaml').toHaveLength(2)
      for (const row of rows) expect(row.inside, 'each Download inside its row').toBe(true)
      // the footer: Run checks' label on one line at every width (at 390 the reason once squeezed it onto two)
      const run = await page.locator('#deploy-backup-run').evaluate((b) => {
        const label = b.querySelector('span > span') ?? b
        return { lines: Math.round(label.getBoundingClientRect().height / parseFloat(getComputedStyle(label).lineHeight)) }
      })
      expect(run.lines, 'Run checks on one line').toBe(1)
      if (width === 1440) {
        expect(m.content, 'D1d is 780 wide').toBe(780)
        for (const row of rows) expect(row.beside, 'the Download beside its words').toBe(true)
      } else {
        if (width === 390) expect(m.content, 'held by the window').toBeLessThan(780)
        for (const row of rows) expect(row.under, 'the Download under its words').toBe(true)
      }
      // the control: Destination keeps S8's 520
      await page.locator('#deploy-backup-back').click()
      await expect(wizard).toHaveAttribute('data-deploy-wizard', 'destination')
      if (width === 1440) expect((await measure720(page)).content).toBe(520)
    })
  }
  for (const width of [1440, 390]) {
    for (const [name, view, mark] of [
      ['B12a', VIEW720('snapshotting', { ...CHECKED720, snapshotting: { at: AT720, theme: 'casper', version: '5.9.4' } }), '[data-archiving]'],
      ['B12b', VIEW720('awaiting_ship', { ...CHECKED720, snapshotting: { at: AT720, ms: 900 } }, { code: 'snapshot_needs_token', message: 'x', request: 'GET /ghost/api/admin/themes/', status: 403 }), '[data-capture-failed]'],
    ]) {
      test(`${name} at ${width}`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 })
        await page.setExtraHTTPHeaders({ 'x-inflozo-harness-ship': 'first', 'x-inflozo-harness-token': 'held' })
        await plant720(page, view)
        await page.goto(HARNESS)
        await painted(page)
        await page.locator('#editor-ship').click()
        await page.locator('#deploy-run').click()
        await expect(page.locator('#deploy-ship')).not.toHaveAttribute('aria-disabled', 'true', { timeout: 15_000 })
        await page.locator('#deploy-ship').click()
        await expect(page.locator(mark)).toBeVisible({ timeout: 15_000 })
        const m = await measure720(page)
        expect(m.scroll, 'nothing scrolls sideways').toBeLessThanOrEqual(m.inner)
        expect(m.right).toBeLessThanOrEqual(m.inner)
        if (width === 1440) expect(m.content, `${name} is 600 wide`).toBe(600)
        else expect(m.content, 'held by the window').toBeLessThan(600)
      })
    }
  }
})

// ── Story 7.21 — D3a at its frame's width (`D3 The Drift Report.dc.html:28-151`): 600 at 1440, held by the window at 390 with
// nothing scrolling sideways and its three buttons inside the card; D3b's row (`:157-203`) inside S8b's 520 at 1440. The deploy
// route is answered with canned views, as the journeys answer it (`x-inflozo-harness-drift` there; the record itself here).
const DRIFT721 = { kind: 'found', since: 2, theme: 'inflozo-pilot-sections', changed: [{ path: 'partials/sections/home/a-very-long-section-name-that-keeps-going-well-past-sixty.hbs', label: 'A very long section name that keeps going well past the sixty', category: 'a4' }], added: [{ path: 'custom-handmade.hbs', label: "A template Inflozo didn't write" }], removed: [{ path: 'README.md', label: 'Read me' }] }
const UNVERIFIED721 = { kind: 'unverified', cause: 'no_token', theme: 'inflozo-pilot-sections' }
test.describe('7.21 · D3a at 1440 and 390; D3b at 1440', () => {
  test.use({ hasTouch: false, isMobile: false })
  for (const [name, record, width, mark] of [
    ['D3a', DRIFT721, 1440, '[data-drift-report]'], ['D3a', DRIFT721, 390, '[data-drift-report]'], ['D3b', UNVERIFIED721, 1440, '[data-drift-row="unverified"]'],
  ]) {
    test(`${name} at ${width}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 })
      await page.setExtraHTTPHeaders({ 'x-inflozo-harness-ship': 'shipped' })
      await page.route((url) => /\/projects\/[^/]+\/deploy$/.test(url.pathname), (route) =>
        route.request().method() === 'POST'
          ? route.fulfill({ status: 202, contentType: 'application/json', body: JSON.stringify({ job: 'job-720' }) })
          : route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(VIEW720('awaiting_ship', { ...CHECKED720, drift: record })) }))
      await page.goto(HARNESS)
      await painted(page)
      await page.locator('#editor-ship').click()
      await page.locator('#deploy-run').click()
      await expect(page.locator(mark)).toBeVisible({ timeout: 15_000 })
      const m = await measure720(page)
      expect(m.scroll, 'nothing scrolls sideways').toBeLessThanOrEqual(m.inner)
      expect(m.right).toBeLessThanOrEqual(m.inner)
      expect(m.bottom, 'the card stays inside the window').toBeLessThanOrEqual(m.innerHeight)
      if (name === 'D3b') {
        expect(m.content, 'D3b sits in S8b\'s 520').toBe(520)
        const row = await page.locator(mark).evaluate((r) => ({ right: r.getBoundingClientRect().right, card: r.closest('dialog').getBoundingClientRect().right }))
        expect(row.right).toBeLessThanOrEqual(row.card)
        return
      }
      if (width === 1440) expect(m.content, 'D3a is 600 wide').toBe(600)
      else expect(m.content, 'held by the window').toBeLessThan(600)
      // every file's label and path, and the three buttons, inside the card
      const inside = await page.evaluate(() => {
        const card = document.querySelector('dialog[data-deploy-wizard]').getBoundingClientRect()
        return [...document.querySelectorAll('[data-drift-file], #deploy-drift-cancel, #deploy-drift-download, #deploy-overwrite')]
          .filter((el) => el.getBoundingClientRect().right > card.right + 0.5 || el.getBoundingClientRect().left < card.left - 0.5)
          .map((el) => el.id || el.dataset.driftFile)
      })
      expect(inside, 'nothing sits outside the card').toEqual([])
      // each button's label on one line
      for (const id of ['#deploy-drift-download', '#deploy-overwrite']) {
        const lines = await page.locator(id).evaluate((b) => Math.round(b.getBoundingClientRect().height / 40))
        expect(lines, `${id} on one line`).toBe(1)
      }
    })
  }
})

// ── Story 7.22 — the History drawer (S8e `:264-350`) at 1440, 1280 and 820. At 1440 the bar's clock opens it — 420 at the right
// edge below the bar, nothing scrolling sideways; at 820 the bar is compact, so the clock is ABSENT and Ship it ▾ → History is the
// way in. At 1280 the clock is absent too, below 1366, so R-266's centred group holds (`editor.tsx` says why). The read is the
// harness's (`x-inflozo-harness-history`).
test.describe('7.22 · the History drawer at 1440, 1280 and 820', () => {
  test.use({ hasTouch: false, isMobile: false })
  for (const width of [1440, 1280, 820]) {
    test(`at ${width}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 })
      await page.setExtraHTTPHeaders({ 'x-inflozo-harness-ship': 'shipped', 'x-inflozo-harness-history': 'pro-full' })
      await page.goto(HARNESS)
      // the first page a cold dev server compiles can outlast `painted`'s 5 s (executed: this test's first run, alone)
      await expect(page.frameLocator('iframe[title$="canvas"]').locator('#canvas > *').first()).toBeVisible({ timeout: 30_000 })
      const clock = page.locator('#deploy-history-open')
      if (width === 1440) {
        await expect(clock).toBeVisible()
        await clock.click()
      } else {
        await expect(clock, 'the clock is absent where the bar is compact, and below 1366').toBeHidden()
        await page.locator('#editor-ship + button').click()
        const row = page.locator('#editor-ship-menu li button').last()
        await expect(row, 'Ship it ▾ → History is present').toContainText('History')
        await row.click()
      }
      const drawer = page.locator('dialog[data-deploy-history]')
      await expect(drawer.locator('[data-history-row]')).toHaveCount(10, { timeout: 15_000 })
      const m = await drawer.evaluate((d) => ({
        box: d.getBoundingClientRect().toJSON(),
        inner: window.innerWidth,
        scroll: document.documentElement.scrollWidth,
        bar: document.querySelector('header').getBoundingClientRect().bottom,
        // every row's pin inside the drawer, and every row on one line of its own height
        outside: [...d.querySelectorAll('[data-history-row]')].filter((r) => r.getBoundingClientRect().right > d.getBoundingClientRect().right + 0.5).length,
      }))
      expect(m.box.width).toBe(Math.min(420, m.inner))
      expect(m.box.right).toBe(m.inner)
      expect(m.box.top).toBe(m.bar)
      expect(m.scroll, 'nothing scrolls sideways').toBeLessThanOrEqual(m.inner)
      expect(m.outside).toBe(0)
      // the list scrolls inside the drawer and the limit line is the drawer's last
      await drawer.locator('[data-history-limit]').scrollIntoViewIfNeeded()
      await expect(drawer.locator('[data-history-limit]')).toBeInViewport()
    })
  }
})

// ── Story 7.23a — the expanded rows (S8e `:300-323`) and S8e's Roll back confirm (`:337-345`) at 1440, 1280 and 820: the three
// expanded rows and the compact rows with their Roll back inside the drawer, the confirm at its 410 (or the window less 20), and
// nothing scrolling sideways. The rows are the harness's (`x-inflozo-harness-history: rollback`); the way in below 1366 is Ship it ▾.
// R-291: the confirm is measured at its fullest — the check found drift (`x-inflozo-harness-check: found`: D3a's block, its foot and
// the Download) over Pre-flight's dropped-settings block — inside the window, scrolling INSIDE itself should it outgrow it.
test.describe('7.23a · the expanded rows and the Roll back confirm at 1440, 1280 and 820', () => {
  test.use({ hasTouch: false, isMobile: false })
  for (const width of [1440, 1280, 820]) {
    test(`at ${width}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 })
      await page.setExtraHTTPHeaders({ 'x-inflozo-harness-ship': 'shipped', 'x-inflozo-harness-history': 'rollback', 'x-inflozo-harness-check': 'found' })
      await page.goto(HARNESS)
      await expect(page.frameLocator('iframe[title$="canvas"]').locator('#canvas > *').first()).toBeVisible({ timeout: 30_000 })
      if (width >= 1366) await page.locator('#deploy-history-open').click()
      else {
        await page.locator('#editor-ship + button').click()
        await page.locator('#editor-ship-menu li button').last().click()
      }
      const drawer = page.locator('dialog[data-deploy-history]')
      await expect(drawer.locator('[data-history-row]')).toHaveCount(5, { timeout: 15_000 })
      await expect(drawer.locator('[data-history-expanded]')).toHaveCount(3)
      const rows = await drawer.evaluate((d) => {
        const edge = d.getBoundingClientRect().right
        return {
          // every row, and every control in it, inside the drawer
          outside: [...d.querySelectorAll('[data-history-row], [data-history-row] button')].filter((e) => e.getBoundingClientRect().right > edge + 0.5).length,
          // the expanded row's thumbnail as drawn (`D2:76`): 64 × 44
          thumb: (({ width: w, height: h }) => [w, h])(d.querySelector('[data-history-expanded] > span[aria-hidden]').getBoundingClientRect()),
          // the Roll back as drawn: 26 high
          act: Math.round(d.querySelector('[data-history-act]').getBoundingClientRect().height),
          scroll: document.documentElement.scrollWidth,
          inner: window.innerWidth,
        }
      })
      expect(rows.outside).toBe(0)
      expect(rows.thumb).toEqual([64, 44])
      expect(rows.act).toBe(26)
      expect(rows.scroll, 'nothing scrolls sideways').toBeLessThanOrEqual(rows.inner)
      // v1's confirm, with the check's D3a block and Pre-flight's dropped-settings block — its fullest shape
      await drawer.locator('[data-history-row="v1"] [data-history-act]').click()
      const confirm = page.locator('dialog[data-history-confirm]')
      await expect(confirm.locator('[data-history-drops]')).toBeVisible()
      await expect(confirm.locator('[data-history-check="found"] [data-drift-row="found"]')).toBeVisible({ timeout: 15_000 })
      await expect(confirm.locator('#history-drift-download')).toBeVisible()
      const box = await confirm.evaluate((c) => ({
        ...c.getBoundingClientRect().toJSON(),
        inner: window.innerWidth,
        innerH: window.innerHeight,
        scroll: document.documentElement.scrollWidth,
        // inside it: nothing past its own right edge, and nothing scrolling it sideways
        outside: [...c.querySelectorAll('*')].filter((e) => e.getBoundingClientRect().right > c.getBoundingClientRect().right + 0.5).map((e) => e.outerHTML.slice(0, 80)),
        sideways: c.scrollWidth - c.clientWidth,
      }))
      expect(box.width).toBe(Math.min(410, box.inner - 20))
      expect(box.left).toBeGreaterThanOrEqual(0)
      expect(box.right).toBeLessThanOrEqual(box.inner)
      expect(box.top, 'the confirm inside the window').toBeGreaterThanOrEqual(0)
      expect(box.bottom).toBeLessThanOrEqual(box.innerH)
      expect(box.scroll, 'nothing scrolls sideways').toBeLessThanOrEqual(box.inner)
      expect(box.outside, 'nothing inside the confirm past its edge').toEqual([])
      expect(box.sideways, 'the confirm never scrolls sideways').toBeLessThanOrEqual(0)
      await expect(confirm.locator('[data-cancel]')).toBeFocused()
      // a window shorter than the confirm: it stays inside the window and scrolls INSIDE itself — D3a's list drawn whole, never
      // squeezed — and its own Roll back is reached by that scroll
      await page.setViewportSize({ width, height: 480 })
      const short = await confirm.evaluate((c) => {
        const list = c.querySelector('[data-drift-list]')
        return {
          top: c.getBoundingClientRect().top, bottom: c.getBoundingClientRect().bottom, innerH: window.innerHeight,
          scrolls: c.scrollHeight - c.clientHeight, squeezed: list.scrollHeight - list.clientHeight,
        }
      })
      expect(short.top).toBeGreaterThanOrEqual(0)
      expect(short.bottom, 'the confirm inside a short window').toBeLessThanOrEqual(short.innerH)
      expect(short.scrolls, 'it scrolls inside itself').toBeGreaterThan(0)
      expect(short.squeezed, 'D3a\'s list drawn whole, never squeezed by the scrolling confirm').toBeLessThanOrEqual(0)
      await confirm.locator('#history-confirm-go').scrollIntoViewIfNeeded()
      await expect(confirm.locator('#history-confirm-go')).toBeInViewport()
    })
  }
})

// ── Story 7.23b — D2a's original-theme row (`D2 Deploy History Completed.dc.html:58-73`) and its refused shape at 1440, 1280 and
// 820: the row, its Restore original at the Kit's 28 and, once Ghost's check refuses it, the note, Ghost's detail, the Download and
// the Design & branding line — each inside the drawer, nothing scrolling sideways. The rows are the harness's
// (`x-inflozo-harness-history: original`, `x-inflozo-harness-restore: refused`); the way in below 1366 is Ship it ▾.
test.describe('7.23b · the original-theme row and its refusal at 1440, 1280 and 820', () => {
  test.use({ hasTouch: false, isMobile: false })
  for (const width of [1440, 1280, 820]) {
    test(`at ${width}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 })
      await page.setExtraHTTPHeaders({ 'x-inflozo-harness-ship': 'shipped', 'x-inflozo-harness-history': 'original', 'x-inflozo-harness-restore': 'refused' })
      await page.goto(HARNESS)
      await expect(page.frameLocator('iframe[title$="canvas"]').locator('#canvas > *').first()).toBeVisible({ timeout: 30_000 })
      if (width >= 1366) await page.locator('#deploy-history-open').click()
      else {
        await page.locator('#editor-ship + button').click()
        await page.locator('#editor-ship-menu li button').last().click()
      }
      const drawer = page.locator('dialog[data-deploy-history]')
      await expect(drawer.locator('[data-history-original]')).toBeVisible({ timeout: 15_000 })
      const measure = () => drawer.evaluate((d) => {
        const edge = d.getBoundingClientRect().right
        const row = d.querySelector('[data-history-original]')
        return {
          outside: [...row.querySelectorAll('*')].filter((e) => e.getBoundingClientRect().right > edge + 0.5).map((e) => e.outerHTML.slice(0, 80)),
          rowRight: row.getBoundingClientRect().right <= edge + 0.5,
          restore: Math.round(d.querySelector('#history-restore').getBoundingClientRect().height),
          tile: (({ width: w, height: h }) => [w, h])(row.querySelector(':scope > div > span[aria-hidden]').getBoundingClientRect()),
          sideways: d.scrollWidth - d.clientWidth,
          scroll: document.documentElement.scrollWidth,
          inner: window.innerWidth,
        }
      })
      const rested = await measure()
      expect(rested.outside).toEqual([])
      expect(rested.rowRight).toBe(true)
      expect(rested.restore, 'Restore original at the Kit\'s 28').toBe(28)
      expect(rested.tile, 'the archive tile as drawn (`D2:60`): 26 × 26').toEqual([26, 26])
      expect(rested.sideways).toBeLessThanOrEqual(0)
      expect(rested.scroll, 'nothing scrolls sideways').toBeLessThanOrEqual(rested.inner)
      // refused: the note, Ghost's detail, the Download and the place line — still inside
      await page.locator('#history-restore').click()
      await expect(drawer.locator('[data-history-original-fallback]')).toBeVisible({ timeout: 15_000 })
      const refused = await measure()
      expect(refused.outside).toEqual([])
      expect(refused.sideways).toBeLessThanOrEqual(0)
      expect(refused.scroll, 'nothing scrolls sideways').toBeLessThanOrEqual(refused.inner)
      await expect(drawer.locator('#history-original-download')).toBeInViewport()
    })
  }
})

// ── Story 7.23c — D4f's Deploy history card (`D4 Dashboard Sheets and Blocks.dc.html:401-414`) in the phone's notice, at 390 on the
// iPhone 13 and at 320 × 568 on the first iPhone SE: its place above Your sites, its geometry against the frame, each state in the
// card's own shape (`x-inflozo-harness-history`: `rollback` v5 live with the v4 undo, `first`, `original-restored`, `unlinked`,
// `empty`, `fail`, and the loading card held), a tap on its Roll back opening S8e's confirm inside the window with D3a's `found`
// scrolling INSIDE it where the window is short, every target in the notice and the open confirm at least 44px (the coarse rule's
// `[data-small-screen]`), nothing scrolling sideways, and not one lock or sync request — the History read is the notice's only one.
test.describe('7.23c · D4f\'s Deploy history card at 390 and 320', () => {
  for (const [name, at] of [['iPhone 13', 390], ['iPhone SE', 320]]) {
    test.describe(`${name} (${at})`, () => {
      test.use(device(name))

      /** the notice opened with a history (and a check) header, landed on its card */
      const opened = async (page, history, check) => {
        await page.setExtraHTTPHeaders({ 'x-inflozo-harness-history': history, ...(check ? { 'x-inflozo-harness-check': check } : {}) })
        await page.goto(HARNESS)
        await expect(page.locator('[data-history-card]')).not.toHaveAttribute('data-history-card', 'loading', { timeout: 15_000 })
        return page.locator('[data-history-card]')
      }
      /** nothing past the window's right edge, and the page never scrolls sideways (measured against clientWidth: an `isMobile`
       *  innerWidth grows to fit overflow) */
      const sideways = (page) => page.evaluate(() => ({
        scroll: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        outside: [...document.querySelectorAll('[data-small-screen] *')].filter((e) => e.getBoundingClientRect().right > document.documentElement.clientWidth + 0.5).map((e) => e.outerHTML.slice(0, 80)),
      }))

      test('the card against D4f, its place, each state in its own shape, and no lock or sync request', async ({ page }) => {
        // the harness's versions are dated November 2026, and D4f's row is one line at 390 with a date of this year ("Aug 14 ·
        // 9:02 AM"): the page's clock is held in their year, so the stop still measures the frame once the calendar turns — a
        // date of another year is the narrow stop's below, where the row wraps by design
        await page.clock.setFixedTime(new Date('2026-11-26T12:00:00Z'))
        const hits = watchMount(page)
        const card = await opened(page, 'rollback')
        expect(await page.evaluate((q) => matchMedia(q).matches, FLOOR.PHONE), 'a phone by R-201').toBe(true)
        await expect(card).toHaveAttribute('data-history-card', 'live')
        const m = await card.evaluate((c) => {
          const css = (e) => getComputedStyle(e)
          const box = (e) => e.getBoundingClientRect()
          const tile = c.querySelector(':scope > div > span[aria-hidden]')
          const row = c.querySelector('[data-history-undo]')
          const button = row.querySelector('[data-history-act]')
          const chip = row.firstElementChild
          const time = row.querySelector('[data-history-time]')
          const sites = c.parentElement.querySelector(':scope > div:not([data-history-card])')
          return {
            card: { padding: css(c).padding, radius: css(c).borderTopLeftRadius, gap: css(c).rowGap, border: css(c).borderTopWidth, shadow: css(c).boxShadow, bg: css(c).backgroundColor },
            sitesCard: { radius: css(sites).borderTopLeftRadius, border: css(sites).borderTopColor, shadow: css(sites).boxShadow, bg: css(sites).backgroundColor },
            cardBorder: css(c).borderTopColor,
            above: box(c).bottom <= box(sites).top,
            tile: { w: box(tile).width, h: box(tile).height, radius: css(tile).borderTopLeftRadius, bg: css(tile).backgroundColor, icon: box(tile.querySelector('svg')).width },
            title: { size: css(c.querySelector('h3')).fontSize, weight: css(c.querySelector('h3')).fontWeight, tag: c.querySelector('h3').tagName },
            line: { size: css(c.querySelector('[data-history-card-line]')).fontSize, mono: css(c.querySelector('[data-history-card-line] .font-mono')).fontFamily, monoSize: css(c.querySelector('[data-history-card-line] .font-mono')).fontSize },
            row: { padding: css(row).padding, radius: css(row).borderTopLeftRadius, gap: css(row).columnGap, border: css(row).borderTopWidth },
            chip: { mono: css(chip).fontFamily, size: css(chip).fontSize },
            time: { size: css(time).fontSize },
            button: {
              h: box(button).height, padL: css(button).paddingLeft, padR: css(button).paddingRight, size: css(button).fontSize, weight: css(button).fontWeight, radius: css(button).borderTopLeftRadius,
              border: css(button).borderTopColor, color: css(button).color, icon: box(button.querySelector('svg')).width, wraps: button.scrollWidth > button.clientWidth || box(button).height > 44.5,
              right: box(button).right, rowRight: box(row).right,
            },
            oneLine: Math.abs((box(button).top + box(button).bottom) / 2 - (box(chip).top + box(chip).bottom) / 2) < 1,
          }
        })
        // the card (D4f `:401`): the links card's own surface, hairline, 12 radius and shadow; 14 padding, 11 between its parts
        expect(m.card).toEqual({ ...m.card, padding: '14px', radius: '12px', gap: '11px', border: '1px' })
        expect([m.card.shadow, m.card.bg, m.card.radius, m.cardBorder], 'the links card\'s classes').toEqual([m.sitesCard.shadow, m.sitesCard.bg, m.sitesCard.radius, m.sitesCard.border])
        expect(m.above, 'first under What works here, above Your sites').toBe(true)
        // the header (`:402-407`): the 34px paper tile with the clock at 16, the 13.5/600 title, the 12px line with the version in mono 11
        expect(m.tile).toEqual({ ...m.tile, w: 34, h: 34, radius: '10px', icon: 16 })
        expect(m.title).toEqual({ size: '13.5px', weight: '600', tag: 'H3' })
        expect(m.line.size).toBe('12px')
        expect(m.line.mono).toMatch(/mono/i)
        expect(m.line.monoSize).toBe('11px')
        // the row (`:408-411`): a hairline, radius 10, 9 × 11, 9 between; the chip as History draws it; the time 11.5
        expect(m.row).toEqual({ padding: '9px 11px', radius: '10px', gap: '9px', border: '1px' })
        expect(m.chip.mono).toMatch(/mono/i)
        expect(m.chip.size).toBe('11px')
        expect(m.time.size).toBe('11.5px')
        // the Roll back: the Kit's coral-outline at D4f's 44, 14 across, 13px 600, the thumb radius, the glyph at 13 — its label whole
        expect(m.button).toEqual({ ...m.button, h: 44, padL: '14px', padR: '14px', size: '13px', weight: '600', radius: '10px', icon: 13, wraps: false })
        expect(m.button.border, 'coral-outline: the coral hairline').toBe('rgb(255, 89, 65)')
        expect(m.button.right).toBeLessThanOrEqual(m.button.rowRight)
        // at 390 the row is D4f's one line; at 320 the button drops under the chip and the time
        expect(m.oneLine, at === 390 ? 'D4f\'s one line at 390' : 'wrapped at 320').toBe(at === 390)
        await expect(card.locator('[data-history-card-line]')).toContainText(`${HW.live} v5 · `)
        await expect(card.locator('[data-history-act]')).toHaveAccessibleName(HW.rollBackName(4))
        expect(await sideways(page)).toEqual({ scroll: 0, outside: [] })
        await page.screenshot({ path: `tools/keyboard/test-results/7-23c-card-${at}.png` }).catch(() => {})

        // each state the frame does not draw, in the card's own shape: the header, one sentence where the line goes, no row
        for (const [value, kind, words] of [['first', 'live', null], ['original-restored', 'notLive', HW.noneLive], ['unlinked', 'unlinked', HW.unlinked], ['empty', 'empty', HW.empty], ['fail', 'failed', HW.cardFailed]]) {
          const c = await opened(page, value)
          await expect(c, value).toHaveAttribute('data-history-card', kind)
          await expect(c.locator('h3')).toHaveText(HW.cardTitle)
          if (words === null) await expect(c.locator('[data-history-card-line]')).toContainText(`${HW.live} v1 · `)
          else await expect(c.locator('[data-history-card-line]')).toHaveText(words)
          await expect(c.locator('[data-history-undo]'), `${value}: no row`).toHaveCount(0)
          const shape = await c.evaluate((e) => ({ padding: getComputedStyle(e).padding, radius: getComputedStyle(e).borderTopLeftRadius, tile: e.querySelector(':scope > div > span[aria-hidden]').getBoundingClientRect().width }))
          expect(shape, `${value}: the card's own shape`).toEqual({ padding: '14px', radius: '12px', tile: 34 })
          expect(await sideways(page)).toEqual({ scroll: 0, outside: [] })
        }

        // loading, held (R-98): the card in its own shape — the tile, two bars and the row's 44px bar — aria-busy, and History's words
        // for a screen reader; never a spinner
        let release
        const held = new Promise((r) => { release = r })
        await page.route((url) => url.pathname.startsWith(HARNESS), async (route) => {
          if (route.request().method() === 'POST' && route.request().headers()['next-action']) await held
          return route.fallback()
        })
        await page.setExtraHTTPHeaders({ 'x-inflozo-harness-history': 'rollback' })
        await page.goto(HARNESS)
        const loading = page.locator('[data-history-card="loading"]')
        await expect(loading).toHaveAttribute('aria-busy', 'true', { timeout: 15_000 })
        await expect(loading.locator(':scope > span.sr-only')).toHaveText(HW.loading)
        const l = await loading.evaluate((c) => ({
          padding: getComputedStyle(c).padding,
          tile: c.querySelector(':scope > div > span').getBoundingClientRect().width,
          bars: c.querySelectorAll(':scope > div:first-of-type .bg-paper-sunk').length,
          bar: c.querySelector('[data-history-card-bar] > span').getBoundingClientRect().height,
          spin: c.querySelector('.animate-spin') !== null,
        }))
        expect(l).toEqual({ padding: '14px', tile: 34, bars: 2, bar: 44, spin: false })
        release()
        await expect(page.locator('[data-history-card]')).toHaveAttribute('data-history-card', 'live', { timeout: 15_000 })
        await page.unrouteAll({ behavior: 'ignoreErrors' })

        // the notice read History and nothing else: no lock, no sync, no local store
        await page.waitForTimeout(1500)
        expect(hits, 'a phone never starts the lock, the heartbeat or the sync').toEqual([])
        expect(await page.evaluate(async () => (await indexedDB.databases()).map((d) => d.name).filter((n) => /^inflozo-/.test(n))), 'a phone opens no database').toEqual([])
      })

      test('a tap on Roll back opens S8e\'s confirm inside the window — D3a\'s list scrolling INSIDE it where the window is short — and every target in the notice and the confirm is 44px', async ({ page }) => {
        const hits = watchMount(page)
        const card = await opened(page, 'rollback', 'found')
        const rest = await sweep(page, '[data-small-screen]')
        expect(rest.checked, 'the back link, the Roll back and Your sites').toBeGreaterThanOrEqual(3)
        expect(rest.small, 'every target in the notice is 44px').toEqual([])
        await card.locator('[data-history-act]').tap()
        const confirm = page.locator('dialog[data-history-confirm]')
        await expect(confirm).toHaveAttribute('open', '')
        await expect(confirm.locator('#history-confirm-title')).toHaveText(HW.confirmTitle(4))
        await expect(confirm.locator('[data-history-check="found"] [data-drift-row="found"]')).toBeVisible({ timeout: 15_000 })
        await expect(confirm.locator('#history-drift-download')).toBeVisible()
        const box = await confirm.evaluate((c) => {
          const list = c.querySelector('[data-drift-list]')
          return {
            ...c.getBoundingClientRect().toJSON(),
            inner: document.documentElement.clientWidth,
            innerH: window.innerHeight,
            outside: [...c.querySelectorAll('*')].filter((e) => e.getBoundingClientRect().right > c.getBoundingClientRect().right + 0.5).map((e) => e.outerHTML.slice(0, 80)),
            sideways: c.scrollWidth - c.clientWidth,
            scrolls: c.scrollHeight - c.clientHeight,
            squeezed: list.scrollHeight - list.clientHeight,
          }
        })
        // S8e's confirm at the width a phone leaves it: the window less 20
        expect(box.width).toBe(Math.min(410, box.inner - 20))
        expect(box.left).toBeGreaterThanOrEqual(0)
        expect(box.right).toBeLessThanOrEqual(box.inner)
        expect(box.top, 'inside the window').toBeGreaterThanOrEqual(0)
        expect(box.bottom).toBeLessThanOrEqual(box.innerH)
        expect(box.outside, 'nothing inside the confirm past its edge').toEqual([])
        expect(box.sideways, 'the confirm never scrolls sideways').toBeLessThanOrEqual(0)
        expect(box.squeezed, 'D3a\'s list drawn whole, never squeezed').toBeLessThanOrEqual(0)
        if (at === 320) expect(box.scrolls, 'the found list outgrows a 568 window: the confirm scrolls inside itself').toBeGreaterThan(0)
        const open = await sweep(page, '[data-small-screen]')
        expect(open.small, 'Cancel, Roll back and the Download in the open confirm: 44px each').toEqual([])
        expect(open.checked - rest.checked, 'the confirm\'s Cancel, Roll back and Download were measured').toBeGreaterThanOrEqual(3)
        await confirm.locator('#history-confirm-go').scrollIntoViewIfNeeded()
        await expect(confirm.locator('#history-confirm-go')).toBeInViewport()
        expect(await sideways(page)).toEqual({ scroll: 0, outside: [] })
        // Cancel: closed, and nothing else started — the check is History's route, never the lock or the sync
        await confirm.locator('[data-cancel]').tap()
        await expect(confirm).not.toHaveAttribute('open', '')
        // the backdrop, while the check reads: closed, and nothing sent — the check this opening sent is the only request for v4,
        // nothing is said and the card is unchanged
        const v4 = '00000000-0000-4000-8000-000000072204'
        let release
        const held = new Promise((r) => { release = r })
        let sent = 0
        await page.route((url) => url.pathname.startsWith(HARNESS), async (route) => {
          const r = route.request()
          if (r.method() === 'POST' && r.headers()['next-action'] && (r.postData() ?? '').includes(v4)) {
            sent++
            await held
          }
          return route.fallback()
        })
        await card.locator('[data-history-act]').tap()
        await expect(confirm.locator('[data-history-check="reading"]')).toBeVisible({ timeout: 15_000 })
        await page.touchscreen.tap(4, 4)
        await expect(confirm, 'the backdrop closes it while the check reads').not.toHaveAttribute('open', '')
        release()
        await page.waitForTimeout(1000)
        expect(sent, 'the check alone — no put-back').toBe(1)
        expect(await card.locator('[data-history-said]').innerText()).toBe('')
        await expect(card.locator('[data-history-note]')).toBeEmpty()
        await expect(card.locator('[data-history-card-line]')).toContainText(`${HW.live} v5 · `)
        await page.unrouteAll({ behavior: 'ignoreErrors' })
        expect(hits, 'no lock or sync request').toEqual([])
      })

      test('the narrow row — v10 and another year\'s date: the button drops under the chip and the time, its label whole, nothing sideways', async ({ page }) => {
        // the harness's versions are November 2026's: in February 2027 every date carries its year
        await page.clock.setFixedTime(new Date('2027-02-01T12:00:00Z'))
        const card = await opened(page, 'long')
        await expect(card).toHaveAttribute('data-history-card', 'live')
        await expect(card.locator('[data-history-card-line]')).toContainText(`${HW.live} v11 · `)
        await expect(card.locator('[data-history-card-line]')).toContainText('2026')
        const row = card.locator('[data-history-undo="v10"]')
        await expect(row.locator('[data-history-time]')).toContainText(', 2026 · ')
        await expect(row.locator('[data-history-act]')).toHaveAccessibleName(HW.rollBackName(10))
        const m = await row.evaluate((r) => {
          const box = (e) => e.getBoundingClientRect()
          const b = r.querySelector('[data-history-act]')
          return { h: box(b).height, whole: b.scrollWidth <= b.clientWidth, under: box(b).top >= box(r.firstElementChild).bottom, inside: box(b).right <= box(r).right }
        })
        expect(m).toEqual({ h: 44, whole: true, under: true, inside: true })
        expect(await sideways(page)).toEqual({ scroll: 0, outside: [] })
      })
    })
  }
})

// ── Story 7.18a — R-263: a touch screen below 768 that is not a phone. Ship it shares the bar, so Undo and Redo lead ⋯ and
// the words "Template" and "View as" go; at 768 and up nothing changes. The sweep holds no bar control outside the window
// at 600, 640 and 720 on Home and on the Paywall; its CONTROL is the same sweep with the rule switched off in the page
// (the editor's own media query answered "no"), where the bar really does leave the window — so the sweep measures
// something. The query is read from `editor.tsx`, its one home.
const NARROW_TOUCH = /const NARROW_TOUCH = '([^']+)'/.exec(readFileSync(new URL('../../apps/web/app/(app)/app/(authed)/projects/[id]/(editor)/editor.tsx', import.meta.url), 'utf8'))?.[1]

test.describe('7.18a · R-263 · the bar on a narrow touch screen', () => {
  const at = async (browser, baseURL, width, path, { ruleOff = false } = {}) => {
    const context = await browser.newContext({ baseURL, viewport: { width, height: 960 }, hasTouch: true, isMobile: true })
    const page = await context.newPage()
    if (ruleOff) {
      await page.addInitScript((query) => {
        const real = window.matchMedia.bind(window)
        window.matchMedia = (q) => (q === query ? { matches: false, media: q, onchange: null, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent: () => false } : real(q))
      }, NARROW_TOUCH)
    }
    // the longest label the bar can carry: "Ship update"
    await page.setExtraHTTPHeaders({ 'x-inflozo-harness-ship': 'shipped' })
    await page.goto(`${HARNESS}${path}`)
    await expect(page.locator('iframe[title$="canvas"]')).toHaveAttribute('data-painted', path ? 'paywall' : 'home')
    return { context, page }
  }

  test('600, 640 and 720, Home and Paywall: no control of the bar leaves the window; Undo and Redo lead ⋯ with their state, and the two triggers keep their names', async ({ browser, baseURL }) => {
    expect(NARROW_TOUCH, 'the editor names its query').toBeTruthy()
    for (const width of [600, 640, 720]) {
      for (const path of ['', '/paywall']) {
        const { context, page } = await at(browser, baseURL, width, path)
        const where = `touch ${width} ${path || '/'}`
        expect((await barMeasure(page)).outside, `${where}: no control of the bar is outside the window`).toEqual([])
        await expect(page.locator('#editor-history'), `${where}: the pair has left the bar`).toBeHidden()
        await expect(page.locator('#editor-template')).toHaveAccessibleName(/^Template /)
        await expect(page.locator('#editor-view-as')).toHaveAccessibleName(/^View as /)
        expect(await page.locator('#editor-template > span').first().evaluate((s) => s.getBoundingClientRect().width), `${where}: "Template" is not drawn`).toBeLessThanOrEqual(1)
        // ⋯ opens on Undo, then Redo, each unavailable on a fresh editor — the bar's own state for the pair
        await page.locator('#editor-more').tap()
        const rows = page.locator('#editor-more-menu li button, #editor-more-menu li a')
        await expect(rows.nth(0)).toContainText('Undo')
        await expect(rows.nth(1)).toContainText('Redo')
        await expect(rows.nth(0)).toHaveAttribute('aria-disabled', 'true')
        await expect(rows.nth(1)).toHaveAttribute('aria-disabled', 'true')
        await context.close()
      }
    }
  })

  test('the CONTROL: with the rule switched off the same bar leaves the window at all three widths, and at 768 the rule is off by itself and nothing has moved', async ({ browser, baseURL }) => {
    for (const width of [600, 640, 720]) {
      const { context, page } = await at(browser, baseURL, width, '/paywall', { ruleOff: true })
      expect((await barMeasure(page)).outside.length, `touch ${width}, rule off: the bar does leave the window`).toBeGreaterThan(0)
      await expect(page.locator('#editor-history')).toBeVisible()
      await context.close()
    }
    for (const path of ['', '/paywall']) {
      const { context, page } = await at(browser, baseURL, 768, path)
      expect((await barMeasure(page)).outside).toEqual([])
      await expect(page.locator('#editor-history'), '768: the pair is in the bar').toBeVisible()
      expect(await page.locator('#editor-template > span').first().evaluate((s) => s.getBoundingClientRect().width), '768: "Template" is drawn').toBeGreaterThan(1)
      await page.locator('#editor-more').tap()
      await expect(page.locator('#editor-more-menu li').first(), '768: ⋯ does not carry the pair').not.toContainText(/^Undo/)
      await context.close()
    }
  })

  test('an edit makes ⋯\'s Undo available, and pressing it undoes the edit — the bar\'s own handler', async ({ browser, baseURL }) => {
    const { context, page } = await at(browser, baseURL, 720, '')
    const rail = page.locator('[data-rail-row]')
    const before = await rail.count()
    // a page section (the first rail row is the site-wide header, which has no Duplicate — FR-D5)
    await rail.nth(1).tap()
    await page.keyboard.press('ControlOrMeta+d')
    await expect.poll(() => rail.count()).toBe(before + 1)
    await page.locator('#editor-more').tap()
    const undo = page.locator('#editor-more-menu li button').first()
    await expect(undo).toContainText('Undo')
    await expect(undo).not.toHaveAttribute('aria-disabled', 'true')
    await undo.tap()
    await expect.poll(() => rail.count()).toBe(before)
    await context.close()
  })
})

// ── Story 7.26 — the export window at 1440 and 820 (undrawn: S8's 520 modal and S8b's rows, `S8 Deploy.dc.html:89-99`), and S8a′ (`:245-262`):
// the window's content 520 wide inside the viewport, its title S8's 22px display, its rows S8b's — a 20px mark, 13px words, the
// compile's mono 11px meta at the right, the checks' result chip — and Download again the Kit's 40px secondary; nothing scrolls
// sideways. S8a′: the sentence 12px ink-soft at 1.55, then Download theme (the Kit's 36px secondary, 500) and the plans link side by
// side, 10 apart, no Run checks.
const EXPORT_AT = '2026-10-18T10:00:00.000Z'
const EXPORT_DONE = { job: { id: 'job-726', stage: 'done', error: null, timings: { compiling: { at: EXPORT_AT, ms: 1400, bytes: 240_000 }, checking: { at: EXPORT_AT, ms: 2100, warnings: 2 } } } }
/** the export route and its download, answered: the export is done at once, and the download is a 404 (no file saved here) */
async function plantDoneExport(page) {
  await page.route((url) => /\/projects\/[^/]+\/export$/.test(url.pathname), (route) =>
    route.fulfill({ status: route.request().method() === 'POST' ? 202 : 200, contentType: 'application/json', body: JSON.stringify(route.request().method() === 'POST' ? { job: 'job-726' } : EXPORT_DONE) }))
  await page.route((url) => /\/projects\/[^/]+\/export\/download$/.test(url.pathname), (route) => route.fulfill({ status: 404, body: 'Not found' }))
}
test.describe('7.26 · the export window at 1440 and 820, and S8a′', () => {
  test.use({ hasTouch: false, isMobile: false })
  for (const width of [1440, 820]) {
    test(`the window at ${width}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 })
      await page.setExtraHTTPHeaders({ 'x-inflozo-harness-ship': 'full' })
      await plantDoneExport(page)
      await page.goto(HARNESS)
      await painted(page)
      await page.locator('#editor-ship + button').click()
      await page.locator('#editor-ship-menu li button').nth(2).click()
      const win = page.locator('dialog#export-window')
      await expect(win).toHaveAttribute('data-export-window', 'done', { timeout: 15_000 })
      await expect(page.locator('#export-download-said')).not.toHaveText('', { timeout: 15_000 })
      const m = await page.evaluate(() => {
        const d = document.getElementById('export-window')
        const cs = getComputedStyle(d)
        const title = getComputedStyle(document.getElementById('export-title'))
        const row = d.querySelector('svg[width="20"]')
        const meta = [...d.querySelectorAll('span')].find((s) => /s · /.test(s.textContent ?? '') && /mono/i.test(getComputedStyle(s).fontFamily))
        const again = document.getElementById('export-download')
        return {
          content: d.getBoundingClientRect().width - parseFloat(cs.paddingLeft) * 2,
          right: d.getBoundingClientRect().right,
          title: [title.fontSize, title.fontWeight],
          mark: row === null ? null : row.getBoundingClientRect().width,
          meta: meta === undefined ? null : getComputedStyle(meta).fontSize,
          again: again.getBoundingClientRect().height,
          scroll: document.documentElement.scrollWidth,
          inner: window.innerWidth,
        }
      })
      expect(m.content, 'S8\'s 520').toBe(520)
      expect(m.right).toBeLessThanOrEqual(m.inner)
      expect(m.title).toEqual(['22px', '700'])
      expect(m.mark, 'S8b\'s 20px mark').toBe(20)
      expect(m.meta, 'the compile\'s mono meta').toBe('11px')
      expect(m.again, 'the Kit\'s 40px secondary').toBe(40)
      expect(m.scroll, 'nothing scrolls sideways').toBeLessThanOrEqual(m.inner)
    })
  }
  test('S8a′ on a Preview-only Destination', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.setExtraHTTPHeaders({ 'x-inflozo-harness-ship': 'preview' })
    await page.goto(HARNESS)
    await painted(page)
    await page.locator('#editor-ship').click()
    const wizard = page.locator('dialog[data-deploy-wizard]')
    await expect(wizard).toHaveAttribute('data-deploy-wizard', 'destination')
    await expect(wizard.locator('#deploy-run')).toHaveCount(0)
    const m = await page.evaluate(() => {
      const block = document.querySelector('[data-preview-only]')
      const sentence = block.querySelector('p')
      const button = document.getElementById('deploy-export')
      const link = block.querySelector('a[target="_blank"]')
      const s = getComputedStyle(sentence)
      const b = getComputedStyle(button)
      return {
        sentence: [s.fontSize, s.color, parseFloat(s.lineHeight) / parseFloat(s.fontSize)],
        button: [button.getBoundingClientRect().height, b.fontWeight, b.borderTopColor],
        gap: link.getBoundingClientRect().left - button.getBoundingClientRect().right,
        sameRow: Math.abs(link.getBoundingClientRect().top + link.getBoundingClientRect().height / 2 - (button.getBoundingClientRect().top + button.getBoundingClientRect().height / 2)) <= 1,
      }
    })
    expect(m.sentence.slice(0, 2)).toEqual(['12px', 'rgb(110, 106, 100)'])
    expect(m.sentence[2]).toBeCloseTo(1.55, 2)
    expect(m.button).toEqual([36, '500', 'rgb(231, 226, 219)'])
    expect(m.gap, '10 apart').toBeCloseTo(10, 0)
    expect(m.sameRow, 'side by side').toBe(true)
  })
})

// ── Story 7.27a — B14b, the Updates step, at its frame's width (`B Missing Surfaces.dc.html:1142-1184`): 600 inside S8's modal at
// 1440 and 820 — the frame's tokens, sizes and order (title 21/700, the caveat 13.5 in ink-mid, each row bordered at 10 with its
// name 13/600, its line 11.5 and its mono 10 chip, the history line on paper-raised, Update and ship in ink and Not now at 38, the
// foot at the right) — reached by the pointer, the journeys' keyboard rows being 7.27a (a)–(d)
test.describe('7.27a · the Updates step at 1440 and 820', () => {
  test.use({ hasTouch: false, isMobile: false })
  for (const width of [1440, 820]) {
    test(`B14b at ${width}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 })
      await page.setExtraHTTPHeaders({ 'x-inflozo-harness-ship': 'updates' })
      await page.goto(HARNESS)
      await painted(page)
      const wizard = page.locator('dialog[data-deploy-wizard]')
      await page.locator('#editor-ship').click()
      await page.locator('#deploy-next').click()
      await expect(wizard).toHaveAttribute('data-deploy-wizard', 'updates')
      const m = await measure720(page)
      expect(m.content, 'B14b is 600 wide').toBe(600)
      expect(m.right).toBeLessThanOrEqual(m.inner)
      expect(m.scroll, 'nothing scrolls sideways').toBeLessThanOrEqual(m.inner)
      const look = await page.evaluate(() => {
        const css = (el) => getComputedStyle(el)
        const title = css(document.getElementById('deploy-title'))
        const body = css(document.querySelector('[data-updates-body]'))
        const row = document.querySelector('[data-update-row]')
        const rowCss = css(row)
        const name = css(row.querySelector('[data-update-title]'))
        const line = css(row.querySelector('[data-update-line]'))
        const chip = css(row.querySelector('[data-update-chip]'))
        const history = css(document.querySelector('[data-updates-history]'))
        const update = document.getElementById('deploy-update-ship')
        const notNow = document.getElementById('deploy-updates-not-now')
        const foot = document.querySelector('[data-updates-foot]')
        const mid = (el) => el.getBoundingClientRect().top + el.getBoundingClientRect().height / 2
        const order = ['#deploy-title', '[data-updates-body]', '[data-updates-rows]', '[data-updates-history]', '#deploy-update-ship'].map((s) => document.querySelector(s).getBoundingClientRect().top)
        return {
          title: [title.fontSize, title.fontWeight],
          body: [body.fontSize, body.color],
          row: [rowCss.borderTopLeftRadius, rowCss.paddingTop, rowCss.paddingLeft, rowCss.borderTopColor],
          name: [name.fontSize, name.fontWeight],
          line: [line.fontSize, line.color],
          chip: [chip.fontSize, /mono/i.test(chip.fontFamily)],
          history: [history.backgroundColor, history.borderTopLeftRadius],
          update: [update.getBoundingClientRect().height, css(update).backgroundColor, css(update).fontWeight],
          notNow: [notNow.getBoundingClientRect().height, css(notNow).borderTopColor],
          foot: [css(foot).fontSize, css(foot).color],
          oneRow: Math.abs(mid(update) - mid(notNow)) <= 1 && Math.abs(mid(update) - mid(foot)) <= 2,
          footRight: foot.getBoundingClientRect().left > notNow.getBoundingClientRect().right,
          ordered: order.every((t, i) => i === 0 || t > order[i - 1]),
          // the frame's rhythm: caveat → rows 16 (`:1145`), rows → history 16 (`:1172`), history → actions 18 (`:1176`)
          gaps: [['[data-updates-body]', '[data-updates-rows]'], ['[data-updates-rows]', '[data-updates-history]'], ['[data-updates-history]', '#deploy-update-ship']]
            .map(([a, b]) => Math.round(document.querySelector(b).getBoundingClientRect().top - document.querySelector(a).getBoundingClientRect().bottom)),
        }
      })
      expect(look.title).toEqual(['21px', '700'])
      expect(look.body).toEqual(['13.5px', 'rgb(74, 69, 61)'])
      expect(look.row).toEqual(['10px', '11px', '13px', 'rgb(231, 226, 219)'])
      expect(look.name).toEqual(['13px', '600'])
      expect(look.line).toEqual(['11.5px', 'rgb(107, 100, 89)'])
      expect(look.chip).toEqual(['10px', true])
      expect(look.history).toEqual(['rgb(251, 249, 245)', '10px'])
      expect(look.update).toEqual([38, 'rgb(28, 27, 26)', '600'])
      expect(look.notNow).toEqual([38, 'rgb(231, 226, 219)'])
      expect(look.foot).toEqual(['12px', 'rgb(110, 106, 100)'])
      expect(look.oneRow, 'Update and ship, Not now and the foot on one row').toBe(true)
      expect(look.footRight, 'the foot at the right').toBe(true)
      expect(look.ordered, 'the frame\'s order: title, caveat, rows, history, actions').toBe(true)
      expect(look.gaps, 'the frame\'s rhythm: 16, 16, 18').toEqual([16, 16, 18])
      // the control: Not now by the pointer closes it, and Destination keeps S8's 520
      await page.locator('#deploy-updates-not-now').click()
      await expect(wizard).toHaveCount(0)
      await page.locator('#editor-ship').click()
      await expect(wizard).toHaveAttribute('data-deploy-wizard', 'destination')
      if (width === 1440) expect((await measure720(page)).content).toBe(520)
    })
  }
})

// ── Story 7.27b — the fallback's note, D5a's Layers row (`D5 Canvas Markers and Template Switcher.dc.html:53-56`) measure for measure
// as `FeedlessNote` is: paper-raised (#FBF9F5) on a 1px line (#E7E2DB) at radius 10, 9/10 padding, an 8px gap, a 9px hollow dot
// (1.5px line-strong #C9C2B8) 4px down, 11.5px ink-soft-aa (#6B6459) words at 1.5 — at the head of Layers, at 1440. The journey's
// keyboard row is 7.27b (a)
test.describe('7.27b · the fallback note at 1440', () => {
  test.use({ hasTouch: false, isMobile: false })
  test('D5a\'s row, at the head of Layers', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.setExtraHTTPHeaders({ 'x-inflozo-harness-fallback': 'on' })
    await page.goto(HARNESS)
    await painted(page)
    const note = page.locator('#editor-layers [data-fallback-note]')
    await expect(note).toHaveCount(1)
    const m = await note.evaluate((row) => {
      const css = (el) => getComputedStyle(el)
      const [dot, words] = row.children
      const r = css(row)
      const list = row.parentElement
      return {
        row: [r.display, r.alignItems, r.columnGap, r.backgroundColor, r.borderTopWidth, r.borderTopColor, r.borderTopLeftRadius, r.paddingTop, r.paddingLeft],
        // the border as authored — Chromium snaps a used 1.5px border to whole device pixels, so the computed value cannot say it
        dot: [dot.getBoundingClientRect().width, dot.getBoundingClientRect().height, dot.className.includes('border-[1.5px]'), css(dot).borderTopColor, parseFloat(css(dot).borderTopLeftRadius) >= dot.getBoundingClientRect().width / 2, css(dot).marginTop, dot.getAttribute('aria-hidden')],
        words: [css(words).fontSize, css(words).lineHeight, css(words).color],
        first: list.firstElementChild === row,
        width: Math.round(row.getBoundingClientRect().width),
        listWidth: Math.round(list.getBoundingClientRect().width - parseFloat(css(list).paddingLeft) - parseFloat(css(list).paddingRight)),
      }
    })
    expect(m.row).toEqual(['flex', 'flex-start', '8px', 'rgb(251, 249, 245)', '1px', 'rgb(231, 226, 219)', '10px', '9px', '10px'])
    expect(m.dot).toEqual([9, 9, true, 'rgb(201, 194, 184)', true, '4px', 'true'])
    expect(m.words).toEqual(['11.5px', '17.25px', 'rgb(107, 100, 89)'])
    expect(m.first, 'the place: the head of Layers').toBe(true)
    expect(m.width, 'the row fills the panel, as D5a\'s does').toBe(m.listWidth)
  })
})

// ── Story 7.27c — B14a's compat form on the card, and the wizard's line on Destination, against B14a (`B Missing Surfaces.dc.html:
// 1126-1135`) measure for measure: the block marigold-tint (#FFF4D6) at radius 10 with 11/12 padding and an 8px gap; ✦ 11px
// marigold-text (#8A6100) 1px down; the title 12.5/600 marigold-ink (#5C4200); each sentence 11.5 at 1.45 in marigold-text; on the
// card, the button 32 high, white, on a 1px marigold-edge (#E8D9AE) at radius 9, 12.5/600 marigold-ink. The line drops the button.
// Only the words are new — measured beside 7.27a's Updates available block as the control. The keyboard rows are 7.27c (a)–(b)
const marigoldBlock = (block) => {
  const css = (el) => getComputedStyle(el)
  const b = css(block)
  const head = block.firstElementChild
  const [star, words] = head.children
  const [title, ...sentences] = words.children
  const button = block.querySelector('a, button')
  return {
    block: [b.backgroundColor, b.borderTopLeftRadius, b.paddingTop, b.paddingLeft, b.rowGap],
    head: [css(head).display, css(head).alignItems, css(head).columnGap],
    star: [star.textContent, css(star).fontSize, css(star).color, css(star).paddingTop, star.getAttribute('aria-hidden')],
    words: [css(words).rowGap],
    title: [css(title).fontSize, css(title).fontWeight, css(title).color],
    sentences: sentences.map((s) => [css(s).fontSize, css(s).lineHeight, css(s).color]),
    button: button === null ? null : [Math.round(button.getBoundingClientRect().height), css(button).backgroundColor, css(button).borderTopWidth, css(button).borderTopColor, css(button).borderTopLeftRadius, css(button).fontSize, css(button).fontWeight, css(button).color],
    texts: [title.textContent, ...sentences.map((s) => s.textContent), button?.textContent ?? null],
  }
}
const B14A = {
  block: ['rgb(255, 244, 214)', '10px', '11px', '12px', '8px'],
  head: ['flex', 'flex-start', '8px'],
  star: ['✦', '11px', 'rgb(138, 97, 0)', '1px', 'true'],
  words: ['3px'],
  title: ['12.5px', '600', 'rgb(92, 66, 0)'],
  sentence: ['11.5px', '16.675px', 'rgb(138, 97, 0)'],
  button: [32, 'rgb(255, 255, 255)', '1px', 'rgb(232, 217, 174)', '9px', '12.5px', '600', 'rgb(92, 66, 0)'],
}
test.describe('7.27c · B14a\'s compat form and the wizard\'s line at 1440', () => {
  test.use({ hasTouch: false, isMobile: false })
  test('the card\'s compat block is B14a\'s, in the compatibility words — beside 7.27a\'s Updates available as the control', async ({ page }) => {
    const { COMPAT_WORDS: CW, UPDATE_WORDS: UW } = await import(new URL('../../apps/web/lib/library-updates.ts', import.meta.url).href)
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/app/harness/card')
    const compat = await page.locator('[data-harness-card="compat"] [data-updates]').evaluate(marigoldBlock)
    const control = await page.locator('[data-harness-card="updates"] [data-updates]').evaluate(marigoldBlock)
    for (const [name, m] of [['compat', compat], ['control', control]]) {
      expect(m.block, `${name}: the block`).toEqual(B14A.block)
      expect(m.head, `${name}: ✦ beside the words`).toEqual(B14A.head)
      expect(m.star, `${name}: ✦`).toEqual(B14A.star)
      expect(m.words).toEqual(B14A.words)
      expect(m.title, `${name}: the title`).toEqual(B14A.title)
      expect(m.sentences, `${name}: the sentence`).toEqual([B14A.sentence])
      expect(m.button, `${name}: the button`).toEqual(B14A.button)
    }
    expect(compat.texts[0]).toBe(CW.notice)
    // the review: the sentence too — the card's one pending change is the harness's fix on one design of the site
    expect(compat.texts[1]).toBe(CW.noticeDesigns(1))
    expect(compat.texts[2]).toBe(CW.redeploy)
    expect(control.texts[0], 'the control: 7.27a\'s words').toBe(UW.notice)
    await expect(page.locator('[data-harness-card="compat"] [data-updates]')).toHaveAttribute('data-updates', 'compat')
    // the place: inside the card, under the badge row, and the button a link into Ship it as Review and redeploy's
    const href = await page.locator('[data-harness-card="compat"] [data-updates-review]').getAttribute('href')
    expect(href).toMatch(/\/projects\/[0-9a-f-]{36}\?ship=1$/)
  })
  test('the wizard\'s line is B14a\'s block without its button, under Destination\'s site row', async ({ page }) => {
    const { COMPAT_WORDS: CW } = await import(new URL('../../apps/web/lib/library-updates.ts', import.meta.url).href)
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.setExtraHTTPHeaders({ 'x-inflozo-harness-ship': 'compat' })
    await page.goto(HARNESS)
    await painted(page)
    await page.locator('#editor-ship').click()
    const line = page.locator('dialog[data-deploy-wizard] [data-compat-line]')
    const m = await line.evaluate(marigoldBlock)
    expect(m.block).toEqual(B14A.block)
    expect(m.head).toEqual(B14A.head)
    expect(m.star).toEqual(B14A.star)
    expect(m.title).toEqual(B14A.title)
    expect(m.sentences.length, 'one row per change').toBeGreaterThan(0)
    for (const s of m.sentences) expect(s).toEqual(B14A.sentence)
    expect(m.button, 'the line drops the button').toBeNull()
    expect(m.texts[0]).toBe(CW.line)
    const place = await line.evaluate((el) => {
      const site = document.getElementById('deploy-switch').closest('div')
      return { after: site.getBoundingClientRect().bottom <= el.getBoundingClientRect().top, sameWidth: Math.round(site.getBoundingClientRect().width) === Math.round(el.getBoundingClientRect().width) }
    })
    expect(place, 'under the site row, as wide').toEqual({ after: true, sameWidth: true })
  })
})

/* Story 9.1a — THE CANVAS'S DARK MODE SWITCH, PRESSED: on the canvas the visitor's switch changes neither the mode the editor
   previews nor anything in the app's own storage (`lib/behaviours.ts`' `canvasModeToggle`). A pointer row: a press on the
   canvas is the pointer's. The control is the editor's own mode key, which does change the canvas. */
test('9.1a: a press on the canvas\'s Dark mode switch in Preview changes neither the editor\'s mode nor the app\'s storage', async ({ page }) => {
  await page.goto(HARNESS)
  // a cold dev server compiles the canvas on its first request: the paint is waited for, not raced
  await expect(page.frameLocator('iframe[title$="canvas"]').locator('#canvas > *').first()).toBeVisible({ timeout: 30_000 })
  const canvas = page.frameLocator('iframe[title$="canvas"]')
  await page.locator('[data-layer-row^="site:"]').first().focus()
  await page.keyboard.press('Enter')
  const toggle = page.locator('#editor-controls [role="switch"][id$="-control-dark-toggle"]')
  // every collapsed group opened, each pinned by its id before it opens (the journey's `openEveryGroup`)
  for (let guard = 0; guard < 16; guard++) {
    const collapsed = page.locator('#editor-controls button[id][aria-expanded="false"]')
    if ((await collapsed.count()) === 0) break
    const id = await collapsed.first().evaluate((el) => el.id)
    await page.locator(`#editor-controls button[id="${id}"]`).focus()
    await page.keyboard.press('Enter')
    await expect(page.locator(`#editor-controls button[id="${id}"]`)).toHaveAttribute('aria-expanded', 'true')
  }
  await expect(toggle, 'the control: the header offers the switch on a Light + Dark project').toBeVisible()
  await toggle.focus()
  await page.keyboard.press('Space')
  await expect(toggle).toHaveAttribute('aria-checked', 'true')
  await page.locator('section[aria-label="Canvas"]').focus()
  await page.keyboard.press('p')
  const moon = canvas.locator('header .a1-1__mode:not(.a1-1__mode--row)')
  await expect(moon).toBeVisible()
  const before = await canvas.locator('html').getAttribute('data-mode')
  await moon.click()
  await expect(canvas.locator('html')).toHaveAttribute('data-mode', before)
  expect(await page.evaluate(() => window.localStorage.getItem('site-mode'))).toBeNull()
  expect(await canvas.locator('body').evaluate((b) => b.ownerDocument.defaultView.localStorage.getItem('site-mode'))).toBeNull()
  // the control: the editor's own mode key moves the canvas, so the attribute read above is live
  await page.keyboard.press('Escape')
  await page.locator('section[aria-label="Canvas"]').focus()
  await page.keyboard.press('.')
  await expect(canvas.locator('html')).not.toHaveAttribute('data-mode', before)
})
