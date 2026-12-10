// Story 9.1a — `accordion`, run in jsdom with the `ctx` core hands it; each row behind its control.

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { accordion } from './accordion.js'
import { page } from './_page.test.mjs'

test('accordion: aria-expanded mirrors each <details>, one open per list, Escape closes and returns focus — none of it without the module', () => {
  const p = page('<nav id="n"><ul><li><details id="a"><summary>A</summary><ul><li><a href="/x/">x</a></li></ul></details></li><li><details id="b"><summary>B</summary><ul><li><a href="/y/">y</a></li></ul></details></li></ul></nav><p id="out">out</p>')
  const a = p.doc.getElementById('a'), b = p.doc.getElementById('b')
  assert.equal(a.querySelector('summary').getAttribute('aria-expanded'), null, 'control: no state before the module runs')
  accordion(p.doc.getElementById('n'), p.ctx)
  assert.equal(a.querySelector('summary').getAttribute('aria-expanded'), 'false')
  a.open = true; a.dispatchEvent(new p.win.Event('toggle'))
  assert.equal(a.querySelector('summary').getAttribute('aria-expanded'), 'true')
  b.open = true; b.dispatchEvent(new p.win.Event('toggle'))
  assert.equal(a.open, false, 'one drop-down open at a time in one list')
  b.querySelector('a').focus()
  b.dispatchEvent(new p.win.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
  assert.equal(b.open, false)
  assert.equal(p.doc.activeElement, b.querySelector('summary'), 'focus returns to the summary')
  a.open = true
  p.doc.getElementById('out').dispatchEvent(new p.win.MouseEvent('click', { bubbles: true }))
  assert.equal(a.open, false, 'a click outside closes it')
  p.stop()
  a.open = true
  p.doc.getElementById('out').dispatchEvent(new p.win.MouseEvent('click', { bubbles: true }))
  assert.equal(a.open, true, 'stopped, the module answers nothing: the native <details> stays as the visitor left it')
})

// ── the review's three (9.1a): a click after a hover-open, Escape from anywhere, and a focusout with nowhere to go ──────

const NAV = '<nav id="n"><ul><li><details id="a"><summary>A</summary><ul><li><a href="/x/" id="ax">x</a> <span id="pad">words</span></li></ul></details></li></ul></nav><p id="out" tabindex="-1">out</p>'
/** jsdom has no pointer: the events the browser sends. A summary's click toggles its <details> natively in jsdom too, unless
 *  a listener cancels it */
const enter = (p, d) => d.dispatchEvent(new p.win.Event('pointerenter'))
const clickSummary = (p, d) => d.querySelector('summary').dispatchEvent(new p.win.MouseEvent('click', { bubbles: true, cancelable: true }))
const wait = (ms) => new Promise((r) => setTimeout(r, ms))

test('accordion (review a): a click on the summary of a drop-down hover just opened keeps it open; a click on a closed one opens it', async () => {
  // the control: no hover, a click opens it and a second closes it — the native toggle, untouched
  const c = page(NAV)
  accordion(c.doc.getElementById('n'), c.ctx)
  const ca = c.doc.getElementById('a')
  clickSummary(c, ca)
  assert.equal(ca.open, true)
  clickSummary(c, ca)
  assert.equal(ca.open, false)
  c.stop()
  const p = page(NAV)
  accordion(p.doc.getElementById('n'), p.ctx)
  const a = p.doc.getElementById('a')
  enter(p, a)
  await wait(160)
  assert.equal(a.open, true, 'the control: hover intent opened it')
  clickSummary(p, a)
  assert.equal(a.open, true, 'the click that follows a hover-open keeps it open')
  clickSummary(p, a)
  assert.equal(a.open, false, 'and the next click closes it')
  p.stop()
})

test('accordion (review b): Escape closes an open drop-down wherever focus is, and moves focus only when it was inside', async () => {
  const p = page(NAV)
  accordion(p.doc.getElementById('n'), p.ctx)
  const a = p.doc.getElementById('a')
  enter(p, a)
  await wait(160)
  assert.equal(a.open, true)
  p.doc.getElementById('out').focus()
  p.doc.getElementById('out').dispatchEvent(new p.win.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
  assert.equal(a.open, false, 'focus outside the drop-down: Escape still closes it (WCAG 1.4.13)')
  assert.equal(p.doc.activeElement, p.doc.getElementById('out'), 'and leaves focus where it was')
  // the control: focus inside — closed, and focus back on its summary
  a.open = true
  p.doc.getElementById('ax').focus()
  p.doc.getElementById('ax').dispatchEvent(new p.win.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
  assert.equal(a.open, false)
  assert.equal(p.doc.activeElement, a.querySelector('summary'))
  p.stop()
})

test('accordion (review c): focus leaving for nowhere (a press on the panel\'s words) keeps the drop-down open; focus moving outside closes it', () => {
  const p = page(NAV)
  accordion(p.doc.getElementById('n'), p.ctx)
  const a = p.doc.getElementById('a')
  a.open = true
  p.doc.getElementById('ax').dispatchEvent(new p.win.FocusEvent('focusout', { bubbles: true, relatedTarget: null }))
  assert.equal(a.open, true, 'a focusout with no new target is not focus leaving the drop-down')
  // the control: focus moving to an element outside it closes it
  p.doc.getElementById('ax').dispatchEvent(new p.win.FocusEvent('focusout', { bubbles: true, relatedTarget: p.doc.getElementById('out') }))
  assert.equal(a.open, false)
  p.stop()
})
