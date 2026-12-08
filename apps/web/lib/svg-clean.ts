import type { Config, DOMPurify } from 'dompurify'

/**
 * STORY 8.1 — AN SVG, CLEANED BEFORE IT IS SENT (FR-K2; the spine's Conventions, Validation). Its bytes are copied unread into the
 * customer's theme and served from their Ghost address, so nothing that could run may be in them.
 *
 * THE ORDER IS THE SPEC'S, executed (MEASUREMENTS §98): DOMPurify's text output is not a safe SVG FILE — a DOCTYPE leaves a stray
 * `]>` and a non-breaking space comes out as `&nbsp;`, which no XML reader takes — so the file is parsed as XML first and what
 * DOMPurify hands back is a DOM, written with `XMLSerializer`. The DOM is handed in: the browser's window, or jsdom's in the test.
 */

const SVG = 'http://www.w3.org/2000/svg'

/** The named configuration. Never widened: it is the whole security property. */
const PURIFY = {
  USE_PROFILES: { svg: true, svgFilters: true },
  FORBID_TAGS: ['foreignObject', 'use', 'style', 'script', 'set', 'animate', 'handler'],
} satisfies Config

/** Taken out of every file and never drawn: losing one changes nothing a customer sees (`style` is written into its elements) */
const UNDRAWN = ['script', 'style', 'handler']

export type CleanSvg = { xml: string; w: number | null; h: number | null; /** a part that was drawn is gone */ lost: boolean }

type Dom = Pick<typeof globalThis, 'DOMParser' | 'XMLSerializer' | 'CSSStyleSheet'>

export function cleanSvg(text: string, purify: DOMPurify, dom: Dom): CleanSvg | null {
  // an unsupported DOMPurify hands its input back untouched
  if (!purify.isSupported) return null
  const doc = new dom.DOMParser().parseFromString(withoutDoctype(text.trim()), 'image/svg+xml')
  const root: Element | null = doc.documentElement
  if (root?.localName !== 'svg' || doc.querySelector('parsererror') !== null) return null
  inlineStyles(doc, dom)
  withoutCdata(root)
  const clean = purify.sanitize(root, { ...PURIFY, RETURN_DOM_FRAGMENT: true })?.firstElementChild
  if (clean?.localName !== 'svg') return null
  const lost = purify.removed.some((r) => 'element' in r && (r.element as Element).namespaceURI === SVG && !UNDRAWN.includes((r.element as Element).localName))
  return { xml: new dom.XMLSerializer().serializeToString(clean), ...sizeOf(clean), lost }
}

/** The DOCTYPE dropped, with the plain-text entities it declared put where they were named: older Illustrator writes its own
 *  namespaces that way (`xmlns="&ns_svg;"`), and without them the file does not parse. A value holding markup, a quote or another
 *  entity is left alone, so nothing expands twice. */
function withoutDoctype(text: string): string {
  const found = /<!DOCTYPE[^[>]*(?:\[([\s\S]*?)\]\s*)?>/i.exec(text)
  if (found === null) return text
  const values = new Map([...(found[1] ?? '').matchAll(/<!ENTITY\s+([\w.-]+)\s+(["'])([^&<%"']{0,200})\2\s*>/g)].map((m) => [m[1], m[3]]))
  return text.replace(found[0], () => '').replace(/&([\w.-]+);/g, (ref, name: string) => values.get(name) ?? ref)
}

/** Each `<style>` rule written into the `style` of what it matches, before what is already there: DOMPurify takes the tag out, and
 *  a logo coloured by one (as Illustrator saves them) would turn black. The sheet is read and never adopted, so nothing it names
 *  is fetched.
 *  ponytail: source order stands in for specificity, and an `@media` rule is dropped; a logo's own classes need neither. */
function inlineStyles(doc: Document, dom: Dom): void {
  const sheet = new dom.CSSStyleSheet()
  sheet.replaceSync([...doc.getElementsByTagNameNS(SVG, 'style')].map((s) => s.textContent).join('\n'))
  const painted = new Map<Element, string>()
  for (const rule of sheet.cssRules) {
    if (!('selectorText' in rule)) continue
    const { selectorText, style } = rule as CSSStyleRule
    try {
      for (const el of doc.querySelectorAll(selectorText)) painted.set(el, `${painted.get(el) ?? ''}${style.cssText} `)
    } catch {
      /* a selector this parser does not know matches nothing */
    }
  }
  for (const [el, rules] of painted) el.setAttribute('style', `${rules}${el.getAttribute('style') ?? ''}`.trim())
}

/** An HTML document, which is where DOMPurify works, holds no CDATA: the same words, as text */
function withoutCdata(node: Node): void {
  for (const child of [...node.childNodes]) {
    if (child.nodeType === child.CDATA_SECTION_NODE) node.replaceChild((node.ownerDocument as Document).createTextNode(child.nodeValue ?? ''), child)
    else withoutCdata(child)
  }
}

/** The size the file says it is, in px: its width and height, else its viewBox's, else none */
function sizeOf(svg: Element): { w: number | null; h: number | null } {
  const px = (value: string | null | undefined) => {
    const n = /^\s*\+?(\d*\.?\d+)(?:px)?\s*$/.exec(value ?? '')
    const whole = n === null ? 0 : Math.round(Number(n[1]))
    return whole >= 1 && whole <= 100_000 ? whole : null
  }
  const box = (svg.getAttribute('viewBox') ?? '').trim().split(/[\s,]+/)
  for (const [w, h] of [[px(svg.getAttribute('width')), px(svg.getAttribute('height'))], [px(box[2]), px(box[3])]]) {
    if (typeof w === 'number' && typeof h === 'number') return { w, h }
  }
  return { w: null, h: null }
}
