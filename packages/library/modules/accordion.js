// A section's drop-downs, `accordion`: every native <details> inside the mount keeps working exactly as it does with no
// script, and this adds what a script can — `aria-expanded` on each summary, one drop-down open at a time among
// siblings, Escape closing the open one and returning focus to its summary, a click or focus outside closing it, and
// hover intent where the device can hover.
// With JavaScript off: native <details> — fully functional, keyboard-operable, opens and closes with no JS at all.
export function accordion(el, ctx) {
  const doc = el.ownerDocument
  const win = doc.defaultView
  const opts = { signal: ctx.signal }
  const all = () => [...el.querySelectorAll('details')]
  const summaryOf = (d) => [...d.children].find((c) => c.tagName === 'SUMMARY') ?? null
  const mark = (d) => summaryOf(d)?.setAttribute('aria-expanded', d.open ? 'true' : 'false')
  const close = (d) => { d.open = false }
  for (const d of all()) {
    mark(d)
    d.addEventListener('toggle', () => {
      mark(d)
      // one open at a time among the drop-downs that share a list
      if (d.open) for (const other of all()) if (other !== d && other.parentElement?.parentElement === d.parentElement?.parentElement && !other.contains(d)) close(other)
    }, opts)
  }
  el.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return
    const open = all().filter((d) => d.open && d.contains(doc.activeElement))
    const inner = open[open.length - 1]
    if (inner === undefined) return
    close(inner)
    summaryOf(inner)?.focus()
    e.stopPropagation()
  }, opts)
  doc.addEventListener('click', (e) => { for (const d of all()) if (d.open && !d.contains(e.target)) close(d) }, opts)
  el.addEventListener('focusout', (e) => {
    for (const d of all()) if (d.open && !d.contains(e.relatedTarget)) close(d)
  }, opts)
  // hover intent: a drop-down in the bar opens after a short rest of the pointer and closes a moment after it leaves
  const hover = win.matchMedia('(hover: hover) and (pointer: fine)')
  const timers = new Map()
  const later = (d, fn, ms) => { win.clearTimeout(timers.get(d)); timers.set(d, win.setTimeout(fn, ms)) }
  ctx.signal.addEventListener('abort', () => { for (const t of timers.values()) win.clearTimeout(t) })
  for (const d of all()) {
    if (d.parentElement?.closest('details') !== null) continue
    d.addEventListener('pointerenter', () => { if (hover.matches) later(d, () => { d.open = true }, 120) }, opts)
    d.addEventListener('pointerleave', () => { if (hover.matches) later(d, () => close(d), 200) }, opts)
  }
}
