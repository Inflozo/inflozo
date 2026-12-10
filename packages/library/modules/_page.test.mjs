// Story 9.1a — the jsdom page and `ctx` the four A1 module tests share (core.js's contract).
import { JSDOM } from 'jsdom'

export function page(body, { dark = false, hover = true, narrow = true } = {}) {
  const dom = new JSDOM(`<!doctype html><html><body>${body}</body></html>`, { pretendToBeVisual: true, url: 'https://site.example/' })
  const win = dom.window
  const queries = []
  win.matchMedia = (media) => {
    const q = {
      media, listeners: new Set(),
      get matches() { return media.includes('prefers-color-scheme') ? dark : media.includes('hover') ? hover : media.includes('767') || media.includes('768') ? narrow : false },
      addEventListener(_, fn) { q.listeners.add(fn) },
    }
    queries.push(q)
    return q
  }
  const controller = new win.AbortController()
  const ctx = { signal: controller.signal, t: () => '', observe: () => {}, reducedMotion: false }
  return { win, doc: win.document, ctx, queries, stop: () => controller.abort(), setDark: (v) => { dark = v }, setNarrow: (v) => { narrow = v } }
}

