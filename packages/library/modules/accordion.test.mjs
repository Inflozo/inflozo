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
