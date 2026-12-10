// A header's scroll state, `header-scroll`: once the page has scrolled past 80 px the header's root takes its own
// `--scrolled` class (its root class with `--scrolled` after it), which its stylesheet answers with Shrink's smaller bar;
// back above 80 px the class goes. Sticky itself is the stylesheet's `position: sticky`, which needs no script.
// With JavaScript off: Header renders in its resting state — `position: sticky` still works, only the shrink/solidify
// transition is absent.
export function headerScroll(el, ctx) {
  const win = el.ownerDocument.defaultView
  const root = el.classList[0]
  if (root === undefined) return
  const scrolled = `${root}--scrolled`
  let queued = false
  const update = () => {
    queued = false
    el.classList.toggle(scrolled, win.scrollY > 80)
  }
  win.addEventListener('scroll', () => {
    if (queued) return
    queued = true
    win.requestAnimationFrame(update)
  }, { signal: ctx.signal, passive: true })
  ctx.signal.addEventListener('abort', () => el.classList.remove(scrolled))
  update()
}
