// Story 9.1a — `header-scroll`, run in jsdom with the `ctx` core hands it; each row behind its control.

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { headerScroll } from './header-scroll.js'
import { page } from './_page.test.mjs'

test('header-scroll: the root takes its --scrolled class past 80 px and loses it above, and nothing when stopped', async () => {
  const p = page('<header class="a1-1" id="h"></header>')
  const h = p.doc.getElementById('h')
  p.win.requestAnimationFrame = (fn) => p.win.setTimeout(fn, 0)
  headerScroll(h, p.ctx)
  assert.equal(h.classList.contains('a1-1--scrolled'), false, 'control: at the top of the page, the resting bar')
  Object.defineProperty(p.win, 'scrollY', { value: 81, configurable: true })
  p.win.dispatchEvent(new p.win.Event('scroll'))
  await new Promise((r) => setTimeout(r, 10))
  assert.equal(h.classList.contains('a1-1--scrolled'), true)
  Object.defineProperty(p.win, 'scrollY', { value: 80, configurable: true })
  p.win.dispatchEvent(new p.win.Event('scroll'))
  await new Promise((r) => setTimeout(r, 10))
  assert.equal(h.classList.contains('a1-1--scrolled'), false, 'exactly 80 px is still the resting bar')
  Object.defineProperty(p.win, 'scrollY', { value: 400, configurable: true })
  p.win.dispatchEvent(new p.win.Event('scroll'))
  await new Promise((r) => setTimeout(r, 10))
  p.stop()
  assert.equal(h.classList.contains('a1-1--scrolled'), false, 'stopped, the bar rests')
})
