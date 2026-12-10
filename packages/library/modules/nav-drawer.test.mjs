// Story 9.1a — `nav-drawer`, run in jsdom with the `ctx` core hands it; each row behind its control.

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { navDrawer } from './nav-drawer.js'
import { page } from './_page.test.mjs'

test('nav-drawer: opens, traps focus, makes the page inert and locks scroll; Escape closes and returns focus to the toggle', () => {
  const p = page('<header id="h"><div id="bar"><a href="/" id="logo">Logo</a><nav><a href="/a/" id="a1">A</a><a href="/b/" id="a2">B</a></nav><button type="button" aria-expanded="false" id="t">menu</button></div></header><main id="m"><a href="/z/">z</a></main>')
  const t = p.doc.getElementById('t'), m = p.doc.getElementById('m')
  // jsdom lays nothing out: every element here is drawn, as it is in the open drawer
  p.win.Element.prototype.getClientRects = function () { return [{}] }
  navDrawer(p.doc.getElementById('bar'), p.ctx)
  assert.equal(m.hasAttribute('inert'), false, 'control: the page is live before the drawer opens')
  t.click()
  assert.equal(t.getAttribute('aria-expanded'), 'true')
  assert.equal(m.hasAttribute('inert'), true, 'the page behind the drawer is inert')
  assert.equal(p.doc.documentElement.style.overflow, 'hidden', 'and does not scroll')
  p.doc.getElementById('a2').focus()
  p.doc.getElementById('bar').dispatchEvent(new p.win.KeyboardEvent('keydown', { key: 'Tab', bubbles: true }))
  assert.equal(p.doc.activeElement, t, 'Tab from the last item wraps to the toggle')
  p.doc.getElementById('bar').dispatchEvent(new p.win.KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true }))
  assert.equal(p.doc.activeElement, p.doc.getElementById('a2'), 'Shift+Tab from the toggle goes back to the last item')
  p.doc.getElementById('a1').focus()
  p.doc.getElementById('bar').dispatchEvent(new p.win.KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true }))
  assert.equal(p.doc.activeElement, t, 'and Shift+Tab from the first item goes to the toggle, never to the logo behind it')
  p.doc.getElementById('bar').dispatchEvent(new p.win.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
  assert.equal(t.getAttribute('aria-expanded'), 'false')
  assert.equal(m.hasAttribute('inert'), false)
  assert.equal(p.doc.documentElement.style.overflow, '')
  assert.equal(p.doc.activeElement, t, 'focus returns to the toggle')
})
