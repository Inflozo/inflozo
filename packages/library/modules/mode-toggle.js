// A visitor's light and dark switch, `mode-toggle`: two states, as drawn. A press saves the other mode in this browser
// and sets it on the page; a press that would save the mode the device already shows forgets the choice instead, so the
// page follows the device again. Every switch on the page shows the same state. On a page whose owner has pinned the
// colour scheme (the body carries `scheme-light` or `scheme-dark`) the switch is not drawn and a saved choice is kept:
// the pin wins, and the choice applies again once the site is back on Auto. A saved choice is applied before the page is
// drawn by the small script at the top of the page.
// With JavaScript off: `prefers-color-scheme` still drives Auto mode entirely in CSS; only the manual override control is
// hidden.
export function modeToggle(el, ctx) {
  const doc = el.ownerDocument
  const win = doc.defaultView
  const html = doc.documentElement
  const key = 'site-mode'
  if (doc.body.classList.contains('scheme-light') || doc.body.classList.contains('scheme-dark')) {
    // the pin: the mount back in its no-JS branch, where no switch is drawn (`hidden` loses to a design's display)
    el.classList.remove('js-enabled')
    return
  }
  const device = win.matchMedia('(prefers-color-scheme: dark)')
  const dark = () => (html.getAttribute('data-mode') ?? (device.matches ? 'dark' : 'light')) === 'dark'
  const show = () => el.setAttribute('aria-pressed', dark() ? 'true' : 'false')
  const store = (mode) => { try { if (mode === null) win.localStorage.removeItem(key); else win.localStorage.setItem(key, mode) } catch { /* storage refused: the choice lasts this page */ } }
  el.addEventListener('click', () => {
    const next = dark() ? 'light' : 'dark'
    if (next === (device.matches ? 'dark' : 'light')) {
      store(null)
      html.removeAttribute('data-mode')
    } else {
      store(next)
      html.setAttribute('data-mode', next)
    }
    doc.dispatchEvent(new win.CustomEvent('site-mode'))
  }, { signal: ctx.signal })
  doc.addEventListener('site-mode', show, { signal: ctx.signal })
  device.addEventListener('change', show, { signal: ctx.signal })
  show()
}
