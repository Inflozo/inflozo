import { test } from 'node:test'
import assert from 'node:assert/strict'
import createDOMPurify from 'dompurify'
import { JSDOM } from 'jsdom'
import { cleanSvg } from './lib/svg-clean.ts'

/* STORY 8.1 — an SVG is clean before it is sent. The vectors are ROUND-3-REPORT F7's, each with its CONTROL: what must not come
   out is first shown to be in the file that went in, and the drawing around it must survive, so "gone" is never "all gone". */

const window = new JSDOM('').window as unknown as typeof globalThis
const purify = createDOMPurify(window)
const clean = (text: string) => cleanSvg(text, purify, window)
const X = 'xmlns="http://www.w3.org/2000/svg"'
const XLINK = 'xmlns:xlink="http://www.w3.org/1999/xlink"'
const DRAWN = '<circle r="40" fill="teal"/>'

/** What came out, which must be a file every XML reader takes */
function out(text: string) {
  const made = clean(text)
  assert.ok(made !== null, `refused: ${text}`)
  const read = new window.DOMParser().parseFromString(made.xml, 'image/svg+xml')
  assert.equal(read.documentElement.localName, 'svg', made.xml)
  assert.equal(read.querySelector('parsererror'), null, made.xml)
  return made
}

/** [what it is, the hostile part, what must be gone, whether a drawn part went with it] */
const HOSTILE: [string, string, RegExp, boolean][] = [
  ['a script', '<script>alert(1)</script>', /script|alert/i, false],
  ['a script inside CDATA', '<script><![CDATA[alert(1)]]></script>', /script|alert/i, false],
  ['a script broken by a comment', '<script>al<!-- -->ert(1)</script>', /script|ert\(1/i, false],
  ['a script in capitals', '<SCRIPT>alert(1)</SCRIPT>', /script/i, true],
  ['a handler element', `<handler xmlns:ev="http://www.w3.org/2001/xml-events" ev:event="load">x</handler>`, /handler|ev:/, false],
  ['an onload', '<g onload="alert(1)"/>', /onload|alert/, false],
  ['an onerror on a picture', `<image href="x" onerror="alert(1)"/>`, /onerror|alert/, false],
  ['an onclick', '<rect width="5" onclick="alert(1)"/>', /onclick|alert/, false],
  ['a javascript: link', '<a href="javascript:alert(1)"><rect/></a>', /javascript|alert/, false],
  ['a javascript: xlink', `<a ${XLINK} xlink:href="javascript:alert(1)"><rect/></a>`, /javascript|alert/, false],
  ['a javascript: link split by a tab', '<a href="java&#9;script:alert(1)"><rect/></a>', /alert/, false],
  ['a foreignObject holding a frame', '<foreignObject><iframe xmlns="http://www.w3.org/1999/xhtml" src="javascript:alert(1)"/></foreignObject>', /foreignObject|iframe|alert/, true],
  ['a frame with no foreignObject', '<iframe xmlns="http://www.w3.org/1999/xhtml" src="javascript:alert(1)"/>', /iframe|alert/, false],
  ['a use of another file', `<use ${XLINK} xlink:href="https://evil.example/x.svg#a"/>`, /<use|evil/, true],
  ['a set that writes a link', '<a href="#"><set attributeName="href" to="javascript:alert(1)"/></a>', /<set|alert/, true],
  ['an animate that writes a link', '<a href="#"><animate attributeName="href" values="javascript:alert(1)"/></a>', /<animate|alert/, true],
  ['an imported stylesheet', '<style>@import url(https://evil.example/x.css);</style>', /style|evil/, false],
  ['a stylesheet instruction', '<?xml-stylesheet href="https://evil.example/x.css"?>', /xml-stylesheet|evil/, false],
]

for (const [what, part, gone, lost] of HOSTILE) {
  test(`hostile: ${what}`, () => {
    const file = `<svg ${X}>${part}${DRAWN}</svg>`
    assert.match(file, gone, 'control: it is in the file that went in')
    const made = out(file)
    assert.doesNotMatch(made.xml, gone)
    assert.match(made.xml, /<circle r="40" fill="teal"\/>/, 'the drawing is still there')
    assert.equal(made.lost, lost)
  })
}

test('an onload on the svg itself goes, and a clean file loses nothing', () => {
  assert.doesNotMatch(out(`<svg ${X} onload="alert(1)">${DRAWN}</svg>`).xml, /onload/)
  const kept = `<svg ${X} viewBox="0 0 9 9"><defs><linearGradient id="g"><stop offset="0" stop-color="red"/></linearGradient><clipPath id="c"><rect width="4" height="4"/></clipPath><filter id="f"><feGaussianBlur stdDeviation="2"/></filter></defs><path fill="url(#g)" clip-path="url(#c)" filter="url(#f)" d="M0 0h9v9z"/></svg>`
  assert.deepEqual(out(kept), { xml: kept, w: 9, h: 9, lost: false })
})

test('a logo coloured by a <style> keeps its colours, in the order the cascade would', () => {
  const styled = (css: string) => out(`<svg ${X}><defs><style>${css}</style></defs><path class="cls-1 two" style="opacity:.5" d="M0 0"/><path class="two" d="M1 1"/></svg>`)
  for (const css of ['.cls-1{fill:red}.two{stroke:blue}', '<![CDATA[.cls-1{fill:red}.two{stroke:blue}]]>']) {
    const { xml, lost } = styled(css)
    assert.doesNotMatch(xml, /<style/)
    const read = new window.DOMParser().parseFromString(xml, 'image/svg+xml')
    assert.deepEqual([...read.querySelectorAll('path')].map((p) => p.getAttribute('style')), ['fill: red; stroke: blue; opacity:.5', 'stroke: blue;'])
    assert.equal(lost, false, 'nothing drawn is gone')
  }
  // a later rule wins over an earlier one, and what the element says itself over both
  assert.match(styled('.two{opacity:.1}.two{opacity:.2}').xml, /style="opacity: 0\.1; opacity: 0\.2; opacity:\.5"/)
  // what no selector here can match, or is no rule at all, is passed over
  assert.match(styled('.two:hover{fill:red}@media print{.two{fill:red}}.cls-1::nope(){fill:red}').xml, /class="two" d="M1 1"\/>/)
})

test('a DOCTYPE goes, and the entities it declared are put where they were named', () => {
  const { xml, w, h } = out(`<?xml version="1.0" encoding="utf-8"?>
<!-- Generator: Adobe Illustrator -->
<!DOCTYPE svg PUBLIC "-//W3C//DTD SVG 1.1//EN" "http://www.w3.org/Graphics/SVG/1.1/DTD/svg11.dtd" [
	<!ENTITY ns_svg "http://www.w3.org/2000/svg">
	<!ENTITY ns_xlink "http://www.w3.org/1999/xlink">
]>
<svg xmlns="&ns_svg;" xmlns:xlink="&ns_xlink;" width="48px" height="24px"><text>a &amp; b</text></svg>`)
  assert.doesNotMatch(xml, /DOCTYPE|\]|&gt;|ns_svg/)
  assert.match(xml, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"/)
  assert.match(xml, /<text>a &amp; b<\/text>/)
  assert.deepEqual([w, h], [48, 24])
  // an entity cannot carry what the cleaner takes out, and one made of others is refused rather than expanded
  assert.doesNotMatch(out(`<!DOCTYPE svg [<!ENTITY a "javascript:alert(1)">]><svg ${X}><a href="&a;"><rect/></a></svg>`).xml, /alert/)
  assert.equal(clean(`<!DOCTYPE svg [<!ENTITY a "ha"><!ENTITY b "&a;&a;&a;">]><svg ${X}><text>&b;</text></svg>`), null)
})

test('a non-breaking space stays one character, which an XML file can hold', () => {
  const { xml } = out(`<svg ${X}><text>a b</text><text>c&#160;d</text></svg>`)
  assert.doesNotMatch(xml, /nbsp/)
  assert.match(xml, /a b.*c d/)
})

test('its size: width and height, else the viewBox, else none', () => {
  const size = (attrs: string) => {
    const { w, h } = out(`<svg ${X} ${attrs}>${DRAWN}</svg>`)
    return [w, h]
  }
  assert.deepEqual(size('width="120" height="60" viewBox="0 0 24 12"'), [120, 60])
  assert.deepEqual(size('width="12.6px" height="6.2px"'), [13, 6])
  assert.deepEqual(size('width="100%" height="100%" viewBox="0 0 24 12"'), [24, 12])
  assert.deepEqual(size('width="210mm" height="297mm" viewBox="0,0,24.4,12"'), [24, 12])
  assert.deepEqual(size('width="120" viewBox="0 0 24 12"'), [24, 12], 'one without the other is neither')
  assert.deepEqual(size(''), [null, null])
  assert.deepEqual(size('width="0" height="0"'), [null, null])
  assert.deepEqual(size('width="999999999" height="999999999"'), [null, null], 'no wider than the column that holds it')
})

test('what is no SVG is refused', () => {
  for (const text of ['', 'not a file', '<svg', `<svg ${X}><rect>`, '<svg width="4"/>', '<html/>', `<!DOCTYPE html><html><body><svg ${X}/></body></html>`, '{"a":1}', `<svg ${X}><text>&nope;</text></svg>`]) {
    assert.equal(clean(text), null, JSON.stringify(text))
  }
  // a DOMPurify that cannot work hands its input back as it came: nothing is cleaned, so nothing is taken
  assert.equal(cleanSvg(`<svg ${X}>${DRAWN}</svg>`, Object.assign(() => undefined, { isSupported: false }) as never, window), null)
})
