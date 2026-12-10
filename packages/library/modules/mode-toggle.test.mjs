// Story 9.1a — `mode-toggle`, run in jsdom with the `ctx` core hands it; each row behind its control.

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { modeToggle } from './mode-toggle.js'
import { page } from './_page.test.mjs'

test('mode-toggle: two states; a press that would save the device\'s own mode forgets the choice (R-343); a pinned page draws nothing and keeps the choice (R-239)', () => {
  const p = page('<button type="button" aria-pressed="false" id="x">moon</button><button type="button" aria-pressed="false" id="y">row</button>')
  const x = p.doc.getElementById('x'), y = p.doc.getElementById('y')
  modeToggle(x, p.ctx)
  modeToggle(y, p.ctx)
  assert.equal(x.getAttribute('aria-pressed'), 'false', 'a light device, nothing saved: light')
  x.click()
  assert.equal(p.doc.documentElement.getAttribute('data-mode'), 'dark')
  assert.equal(p.win.localStorage.getItem('site-mode'), 'dark')
  assert.equal(y.getAttribute('aria-pressed'), 'true', 'the drawer row follows the bar\'s button')
  x.click()
  assert.equal(p.doc.documentElement.getAttribute('data-mode'), null, 'back to the device\'s own mode: the choice is forgotten')
  assert.equal(p.win.localStorage.getItem('site-mode'), null)
  // the pin: the switch is not drawn, and a saved choice waits. Core puts `js-enabled` on the mount BEFORE the module runs, and a
  // design draws the switch on `.js-enabled` with a display that beats `[hidden]` (review, 9.1a) — so the mount goes back to the
  // no-JS branch, where the switch is never drawn, for either pin
  for (const pin of ['scheme-light', 'scheme-dark']) {
    const q = page('<button type="button" aria-pressed="false" id="x" class="js-enabled">moon</button>')
    q.doc.body.classList.add(pin)
    q.win.localStorage.setItem('site-mode', 'dark')
    const x = q.doc.getElementById('x')
    modeToggle(x, q.ctx)
    assert.equal(x.classList.contains('js-enabled'), false, `${pin}: the mount is back in its no-JS branch`)
    assert.equal(q.win.localStorage.getItem('site-mode'), 'dark')
    x.click()
    assert.equal(q.doc.documentElement.getAttribute('data-mode'), null, `${pin}: and a press does nothing`)
    q.stop()
    assert.equal(x.classList.contains('js-enabled'), false, `${pin}: stopped, nothing comes back`)
  }
  // the control: unpinned, the mount keeps the class core gave it
  const u = page('<button type="button" aria-pressed="false" id="x" class="js-enabled">moon</button>')
  modeToggle(u.doc.getElementById('x'), u.ctx)
  assert.equal(u.doc.getElementById('x').classList.contains('js-enabled'), true)
})
