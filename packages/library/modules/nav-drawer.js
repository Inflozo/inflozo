// A header's phone menu, `nav-drawer`: the mount's menu button (its button carrying `aria-expanded`) opens the mount's
// <nav> as a drawer. While it is open, focus stays inside the bar and the drawer, the rest of the page is inert and does
// not scroll, and Escape, the button again, a link followed or the window widening past the drawer closes it — focus
// returning to the button.
// With JavaScript off: Nav renders as a plain always-visible link list below the logo (CSS-only stacked layout); no
// hamburger is shown.
export function navDrawer(el, ctx) {
  const doc = el.ownerDocument
  const win = doc.defaultView
  const toggle = el.querySelector('button[aria-expanded]')
  const panel = el.querySelector('nav')
  if (toggle === null || panel === null) return
  const opts = { signal: ctx.signal }
  const narrow = win.matchMedia('(width < 768px)')
  let inerted = []
  let overflow = ''
  const focusables = () => [toggle, ...panel.querySelectorAll('a[href], button, summary, [tabindex]:not([tabindex="-1"])')]
    .filter((n) => n.getClientRects().length > 0 || n === toggle)
  const setOpen = (open, refocus) => {
    if ((toggle.getAttribute('aria-expanded') === 'true') === open) return
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false')
    if (open) {
      // everything outside the header, up to <body>, is inert while the drawer is open
      const header = el.closest('header') ?? el
      for (let at = header; at !== null && at !== doc.body; at = at.parentElement) {
        for (const sib of at.parentElement?.children ?? []) if (sib !== at && !sib.hasAttribute('inert')) { sib.setAttribute('inert', ''); inerted.push(sib) }
      }
      overflow = doc.documentElement.style.overflow
      doc.documentElement.style.overflow = 'hidden'
      focusables()[1]?.focus()
    } else {
      for (const n of inerted) n.removeAttribute('inert')
      inerted = []
      doc.documentElement.style.overflow = overflow
      if (refocus) toggle.focus()
    }
  }
  toggle.addEventListener('click', () => setOpen(toggle.getAttribute('aria-expanded') !== 'true', true), opts)
  el.addEventListener('keydown', (e) => {
    if (toggle.getAttribute('aria-expanded') !== 'true') return
    if (e.key === 'Escape') { setOpen(false, true); e.preventDefault(); return }
    if (e.key !== 'Tab') return
    // the button, then the drawer's parts in order, round and round: Tab never reaches the inert page behind
    const list = focusables()
    const at = list.indexOf(doc.activeElement)
    const next = list[(at + (e.shiftKey ? list.length - 1 : 1)) % list.length]
    if (next === undefined) return
    next.focus()
    e.preventDefault()
  }, opts)
  panel.addEventListener('click', (e) => { if (e.target.closest('a[href]') !== null) setOpen(false, false) }, opts)
  narrow.addEventListener('change', () => { if (!narrow.matches) setOpen(false, false) }, opts)
  ctx.signal.addEventListener('abort', () => setOpen(false, false))
}
