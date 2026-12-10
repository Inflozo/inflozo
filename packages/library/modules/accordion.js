// A section's drop-downs, `accordion`: every native <details> inside the mount keeps working exactly as it does with no
// script, and this adds what a script can — `aria-expanded` on each summary, one drop-down open at a time among
// siblings, Escape closing the open one (returning focus to its summary when focus was inside it, and wherever focus is
// otherwise), a click or focus outside closing it, and hover intent where the device can hover: a press on the summary of
// a drop-down the pointer opened keeps it open.
// With JavaScript off: native <details> — fully functional, keyboard-operable, opens and closes with no JS at all.
export function accordion(el, ctx) {
  const doc = el.ownerDocument
  const win = doc.defaultView
  const opts = { signal: ctx.signal }
  const all = () => [...el.querySelectorAll('details')]
  const summaryOf = (d) => [...d.children].find((c) => c.tagName === 'SUMMARY') ?? null
  const mark = (d) => summaryOf(d)?.setAttribute('aria-expanded', d.open ? 'true' : 'false')
  // what hover opened: the pointer leaving closes it, a press on its summary keeps it
  const hovered = new Set()
  const close = (d) => { d.open = false; hovered.delete(d) }
  for (const d of all()) {
    mark(d)
    d.addEventListener('toggle', () => {
      mark(d)
      if (!d.open) hovered.delete(d)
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
  // Escape with focus elsewhere still closes it (WCAG 1.4.13); focus stays put
  doc.addEventListener('keydown', (e) => { if (e.key === 'Escape') for (const d of all()) if (d.open && !d.contains(doc.activeElement)) close(d) }, opts)
  doc.addEventListener('click', (e) => { for (const d of all()) if (d.open && !d.contains(e.target)) close(d) }, opts)
  el.addEventListener('focusout', (e) => {
    // focus going nowhere (a press on a panel's words) is not leaving; a press outside is the click listener's
    if (e.relatedTarget === null) return
    for (const d of all()) if (d.open && !d.contains(e.relatedTarget)) close(d)
  }, opts)
  // hover intent: a drop-down in the bar opens after a short rest of the pointer and closes a moment after it leaves
  const hover = win.matchMedia('(hover: hover) and (pointer: fine)')
  const timers = new Map()
  const later = (d, fn, ms) => { win.clearTimeout(timers.get(d)); timers.set(d, win.setTimeout(fn, ms)) }
  ctx.signal.addEventListener('abort', () => { for (const t of timers.values()) win.clearTimeout(t) })
  for (const d of all()) {
    if (d.parentElement?.closest('details') !== null) continue
    d.addEventListener('pointerenter', () => { if (hover.matches) later(d, () => { if (!d.open) { d.open = true; hovered.add(d) } }, 120) }, opts)
    d.addEventListener('pointerleave', () => { if (hover.matches) later(d, () => { if (hovered.has(d)) close(d) }, 200) }, opts)
    summaryOf(d)?.addEventListener('click', (e) => {
      if (!hovered.has(d)) return
      hovered.delete(d)
      e.preventDefault()
    }, opts)
  }
}
