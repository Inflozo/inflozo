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
  // the pin: the switch is not drawn, and a saved choice waits
  const q = page('<button type="button" aria-pressed="false" id="x">moon</button>')
  q.doc.body.classList.add('scheme-light')
  q.win.localStorage.setItem('site-mode', 'dark')
  modeToggle(q.doc.getElementById('x'), q.ctx)
  assert.equal(q.doc.getElementById('x').hidden, true)
  assert.equal(q.win.localStorage.getItem('site-mode'), 'dark')
})
