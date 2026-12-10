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

// ── the review's three (9.1a) ────────────────────────────────────────────────────────────────────────────────────────

const BAR = '<header id="h"><div id="bar"><a href="/" id="logo">Logo</a><nav><a href="/a/" id="a1">A</a><a href="/b/" id="a2">B</a><button type="button" data-ghost-search id="s">Search</button></nav><div id="acts"><a href="#" id="sign">Sign in</a></div><button type="button" aria-expanded="false" id="t">menu</button></div></header><main id="m"><a href="/z/">z</a></main>'
const drawn = (p) => { p.win.Element.prototype.getClientRects = function () { return [{}] } }
const tab = (p, shiftKey = false) => p.doc.getElementById('bar').dispatchEvent(new p.win.KeyboardEvent('keydown', { key: 'Tab', shiftKey, bubbles: true }))

test('nav-drawer (review a): Shift+Tab from a part of the bar outside the drawer goes to its LAST stop; the drawer\'s parts after the nav are in the round', () => {
  const p = page(BAR)
  drawn(p)
  navDrawer(p.doc.getElementById('bar'), p.ctx)
  p.doc.getElementById('t').click()
  // the control: Tab from the menu's last link reaches the search row, then the action after the nav, then the toggle
  p.doc.getElementById('a2').focus()
  tab(p)
  assert.equal(p.doc.activeElement.id, 's')
  tab(p)
  assert.equal(p.doc.activeElement.id, 'sign', 'the actions the drawer pins to its foot are in the round')
  tab(p)
  assert.equal(p.doc.activeElement.id, 't')
  p.doc.getElementById('logo').focus()
  tab(p, true)
  assert.equal(p.doc.activeElement.id, 'sign', 'from outside the round, Shift+Tab lands on its last stop, never skipping it')
  p.stop()
})

test('nav-drawer (review b): the drawer closes as the window widens past the STYLESHEET\'s query, (max-width: 767px)', () => {
  const p = page(BAR)
  drawn(p)
  navDrawer(p.doc.getElementById('bar'), p.ctx)
  const q = p.queries.find((x) => x.media === '(max-width: 767px)')
  assert.ok(q !== undefined, `the module listens to the stylesheets' own query (it asked for ${p.queries.map((x) => x.media).join(', ')})`)
  p.doc.getElementById('t').click()
  assert.equal(p.doc.getElementById('t').getAttribute('aria-expanded'), 'true')
  p.setNarrow(false)
  for (const fn of q.listeners) fn()
  assert.equal(p.doc.getElementById('t').getAttribute('aria-expanded'), 'false')
  assert.equal(p.doc.getElementById('m').hasAttribute('inert'), false)
  p.stop()
})

test('nav-drawer (review c): a press on the drawer\'s Search closes the drawer, so Ghost\'s search opens over a live page', () => {
  const p = page(BAR)
  drawn(p)
  navDrawer(p.doc.getElementById('bar'), p.ctx)
  p.doc.getElementById('t').click()
  assert.equal(p.doc.getElementById('m').hasAttribute('inert'), true, 'the control: open, the page is inert')
  p.doc.getElementById('s').click()
  assert.equal(p.doc.getElementById('t').getAttribute('aria-expanded'), 'false')
  assert.equal(p.doc.getElementById('m').hasAttribute('inert'), false, 'Ghost\'s search root, a child of <body>, is not inert')
  assert.equal(p.doc.documentElement.style.overflow, '')
  p.stop()
})
