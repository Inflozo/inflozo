// A header's phone menu, `nav-drawer`: the mount's menu button (its button carrying `aria-expanded`) opens the mount's
// <nav> as a drawer — the nav and every part of the mount after it, which a design's stylesheet pins to the drawer's foot.
// While it is open, focus goes round the button and the drawer, the rest of the page is inert and does not scroll, and
// Escape, the button again, a link followed, a press on the drawer's search (Ghost's own, which opens over the page) or the
// window widening past the drawer closes it — focus returning to the button.
// With JavaScript off: Nav renders as a plain always-visible link list below the logo (CSS-only stacked layout); no
// hamburger is shown.
export function navDrawer(el, ctx) {
  const doc = el.ownerDocument
  const win = doc.defaultView
  const toggle = el.querySelector('button[aria-expanded]')
  const panel = el.querySelector('nav')
  if (toggle === null || panel === null) return
  const opts = { signal: ctx.signal }
  // the stylesheets' own query, so no fractional width leaves it open on the wide layout
  const narrow = win.matchMedia('(max-width: 767px)')
  let inerted = []
  let overflow = ''
  // the button, then what is drawn of the nav and of the mount after it (the foot's actions)
  const focusables = () => [toggle, ...[...el.querySelectorAll('a[href], button, summary, [tabindex]:not([tabindex="-1"])')]
    .filter((n) => n !== toggle && (panel.contains(n) || (panel.compareDocumentPosition(n) & 4) !== 0) && n.getClientRects().length > 0)]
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
    // from outside the round, Shift+Tab lands on its last stop
    const next = at === -1 ? list[e.shiftKey ? list.length - 1 : 0] : list[(at + (e.shiftKey ? list.length - 1 : 1)) % list.length]
    if (next === undefined) return
    next.focus()
    e.preventDefault()
  }, opts)
  // a link followed, or Ghost's search pressed: its root is a <body> child, which the drawer made inert
  panel.addEventListener('click', (e) => { if (e.target.closest('a[href], [data-ghost-search]') !== null) setOpen(false, false) }, opts)
  narrow.addEventListener('change', () => { if (!narrow.matches) setOpen(false, false) }, opts)
  ctx.signal.addEventListener('abort', () => setOpen(false, false))
}
