import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { canvasCaching, canvasSrc, harnessCanvasSrc, packed, previewSrc } from './lib/canvas.ts'
import { carriesMemberVisibility, DESIGNS_DIR, docRefusal, pilot, pilotIds, pilotImage, pilotRows, pilots, pilotsCanvasDocument, poolFont, poolFontIs } from './lib/pilots.ts'
import { packTokensCss, parseDoc, type Pack } from '@inflozo/section-runtime'
import { fontFaceCss } from '@inflozo/section-runtime/fonts'
import { POOL, PRESETS } from '@inflozo/library/packs'
import { fontHash, fontHref, packCells, packChoices, PRESETS as CELLS, referenceSwatches } from './lib/style-pack.ts'
import { samples } from './lib/controls-review.ts'

// Story 4.10's review surface, held by the files it reads — the fences `controls.test.ts` put around Story 4.5's page,
// for the pilots review. Rendering needs a DOM, which apps/web does not carry; `tools/check-snapshots.mjs` renders
// every pilot on both emitters at every target, and the deployed harness draws this page.

test('the pilots canvas document carries no script, every pilot stylesheet and the tokens', () => {
  const doc = pilotsCanvasDocument()
  assert.doesNotMatch(doc, /<script\b/i)
  assert.match(doc, /<div id="canvas"><\/div>/, 'the mount point the review writes the section into')
  assert.match(doc, /<meta name="robots" content="noindex,nofollow">/)
  assert.match(doc, /data-mode="light"/)
  for (const e of pilots()) assert.ok(doc.includes(`/* ${e.id} */`) && doc.includes(e.css), `${e.id}'s stylesheet is not in the canvas document`)
  assert.ok(doc.includes('--bg-page'), 'the reference tokens are not in the canvas document')
})

// Story 5.1 — AD-21's mechanism, and what makes "zero chrome at rest" a result: the chrome is CSS keyed on attributes
// nothing carries at rest. A selector without the key would paint the site itself.
// Since R-120 (Story 5.2) the outlines are drawn outside the frame and the file held no rule until Story 5.3's editing haze
// (`[data-inflozo-editing]`), so the reader runs first on planted rules, keyed and unkeyed, and an empty file is a result
// rather than a reader that found nothing.
test('every editor chrome selector is keyed on a data-inflozo-* attribute, and the document carries it', () => {
  const css = readFileSync(join('lib', 'canvas-chrome.css'), 'utf8')
  /* Story 5.10 — THE READER UNDERSTANDS AT-RULES, because the hairline needs two. A `@keyframes` block holds no
     selector at all (its `0%` and `50%` stops would read as unkeyed ones), so it is dropped whole; every other
     at-rule — `@media (prefers-reduced-motion: reduce)` — is a WRAPPER, so only its opener goes and the rules inside
     it are read and held to the key exactly as a top-level rule is. */
  const selectors = (sheet: string) =>
    sheet
      .replace(/\/\*[^]*?\*\//g, '')
      .replace(/@(?:-\w+-)?keyframes[^{]*\{(?:[^{}]|\{[^{}]*\})*\}/g, '')
      .replace(/@[\w-]+[^{}]*\{/g, '')
      .split('}').map((rule) => rule.split('{')[0]?.trim() ?? '').filter(Boolean).flatMap((s) => s.split(','))
  const unkeyed = (sheet: string) => selectors(sheet).filter((s) => !/\[data-inflozo-/.test(s))
  assert.deepEqual(unkeyed(`${css}\n[data-inflozo-hover] .x{outline:0}\ndiv,[data-inflozo-selected]{outline:0}`).map((s) => s.trim()), ['div'], 'control: the reader sees a planted unkeyed selector, and only it')
  assert.ok(selectors(`${css}\n[data-inflozo-hover]{outline:0}`).length > selectors(css).length, 'control: the reader sees a planted keyed rule')
  assert.deepEqual(unkeyed(`${css}\n@keyframes planted{0%,100%{opacity:.5}50%{opacity:1}}`).map((s) => s.trim()), [], 'control: a @keyframes block carries no selector for the key to hold')
  assert.deepEqual(unkeyed(`${css}\n@media (prefers-reduced-motion: reduce){p{animation:none}}`).map((s) => s.trim()), ['p'], 'control: a rule INSIDE an at-rule is still read, and still held to the key')
  for (const s of unkeyed(css)) assert.fail(`"${s.trim()}" is not keyed on a data-inflozo-* attribute`)
  const doc = pilotsCanvasDocument()
  assert.ok(doc.includes(`<style data-order="4-editor">${css}</style>`), 'the canvas document does not carry the chrome stylesheet')
  assert.doesNotMatch(doc, /<script\b/i)
})

test('the design list is the directory, and every pilot on it validates and assembles through the page\'s door', () => {
  const ids = pilotIds()
  assert.ok(ids.length > 0, `no design found under ${DESIGNS_DIR()}`)
  assert.deepEqual(pilots().map((e) => e.id), ids)
  // AD-35: a pilot stays provisional until its category's own story re-authors the category, which takes the flag off every
  // design in it — so a category is all provisional or none (Story 9.1a re-authored A1)
  for (const e of pilots()) {
    const kin = pilots().filter((x) => x.category === e.category)
    assert.ok(kin.every((x) => x.provisional === e.provisional), `${e.category} mixes provisional and built designs (AD-35)`)
  }
  assert.ok(pilots().some((e) => e.provisional === true), 'the pilots not yet re-authored stay provisional (AD-35)')
  assert.throws(() => pilot('a99/1'), /is not a design/)
})

test('a picture is served only when its name is an Orbit Weekly picture', () => {
  assert.ok(pilotImage('feature-01')?.toString('utf8').includes('<svg'))
  for (const name of ['../dataset', 'feature-01.svg', '', 'FEATURE-01', 'no-such-picture']) assert.equal(pilotImage(name), null, `${JSON.stringify(name)} was served`)
})

test('a query the design fixes is handed its fixed rows, newest first', () => {
  for (const e of pilots()) {
    for (const [key, rows] of Object.entries(pilotRows(e))) {
      const b = e.dataBindings?.[key]
      if (b?.fixed === true) {
        assert.equal(rows.newest.length, b.limit, `${e.id} ${key} is fixed at ${b.limit}`)
        assert.deepEqual(rows.oldest, rows.newest, `${e.id} ${key}: a fixed query has one order, whatever is stored`)
      }
    }
  }
})

test('the canvas document NARROWS to one design when asked, and to the library when not (the owner\'s ruling of 2026-09-20)', () => {
  const whole = pilotsCanvasDocument()
  const ids = pilotIds()
  assert.ok(ids.length > 1, 'this only means anything with more than one design in the library')
  for (const id of ids) {
    const one = pilotsCanvasDocument(id)
    // its own stylesheet, and NOT the others — the marker is the emitted `/* id */` comment
    assert.ok(one.includes(`/* ${id} */`), `${id}'s own stylesheet is missing from its narrowed document`)
    for (const other of ids) if (other !== id) assert.ok(!one.includes(`/* ${other} */`), `${id}'s document still carries ${other}`)
    // and everything that is NOT a design stylesheet is untouched: the tokens, the mount point, the chrome
    assert.ok(one.includes('--bg-page') && one.includes('<div id="canvas"></div>') && one.includes('data-order="4-editor"'))
    assert.ok(!/<script/i.test(one), 'a narrowed document must carry no script either')
    assert.ok(one.length < whole.length, `${id}'s document is no smaller than the whole library's`)
  }
  // an id that is not in the library throws rather than quietly serving everything — the route turns that into a 404
  assert.throws(() => pilotsCanvasDocument('a1/9999'))

  // Story 5.11: the harness hands the fixture ring in as `extra` — the whole document carries every one of its
  // stylesheets (the chrome sheet still last), and a narrowed document serves one of them alone (review, 2026-09-20)
  const extra = samples()
  assert.ok(extra.length > 1)
  const withRing = pilotsCanvasDocument(undefined, extra)
  for (const e of extra) assert.ok(withRing.includes(`/* ${e.id} */`), `${e.id}'s stylesheet is missing from the harness document`)
  assert.ok(withRing.lastIndexOf('data-inflozo-') > withRing.lastIndexOf(`/* ${extra[extra.length - 1]!.id} */`), 'the chrome sheet is still last')
  const one = pilotsCanvasDocument(extra[1]!.id, extra)
  assert.ok(one.includes(`/* ${extra[1]!.id} */`) && !one.includes(`/* ${extra[0]!.id} */`) && !one.includes(`/* ${ids[0]} */`), 'a narrowed fixture document carries that design alone')
})

test("every canvas address carries the build, and a preview keeps it (the owner's ruling of 2026-09-20)", () => {
  // THE VERSION IS WHAT MAKES THE DOCUMENT CACHEABLE AT ALL: the route serves `immutable` only when the address
  // carries one, so an address that quietly lost its `v=` would not go stale — it would go SLOW, silently, which is
  // the failure this test exists to make loud. (It is how the first measurement of this ruling came out flat: the
  // harness's own path had no version, so the guard correctly refused to let anything be kept.)
  for (const src of [canvasSrc(true), canvasSrc(false), harnessCanvasSrc()]) assert.match(src, /[?&]v=[^&]+/, src)
  const preview = previewSrc(canvasSrc(true), 'a4/13')
  assert.match(preview, /[?&]v=[^&]+/, 'a preview address dropped the build')
  assert.match(preview, /[?&]design=a4%2F13/, 'a preview address must still name its design')
})

// DW-208 — the rule both canvas routes call, held as a unit; `frame-guard.test.ts` asks the route itself, because a unit
// handed `live` explicitly cannot see the default the routes rely on
test('canvasCaching: immutable only for a build in production, never for no build, an empty one or dev, and nothing outside production', () => {
  const YEAR = 'private, max-age=31536000, immutable'
  // Story 6.2: a pool face is kept as long as the document — its address carries its own hash (`fontHref`)
  assert.deepEqual(canvasCaching('abc', true), { document: YEAR, image: 'private, max-age=600', font: YEAR })
  for (const v of [null, '', 'dev']) assert.equal(canvasCaching(v, true).document, 'no-store', JSON.stringify(v))
  // a font's address never carries the build (`v`), so its rule must not hang on one
  assert.equal(canvasCaching(null, true).font, YEAR)
  for (const v of ['abc', null, '', 'dev']) assert.deepEqual(canvasCaching(v, false), { document: 'no-store', image: 'no-store', font: 'no-store' }, JSON.stringify(v))
})

// Story 5.4 — R-124's row is drawn for the categories R-113's register files it under, and for nothing else
test('carriesMemberVisibility: read off the control register, false for a category it does not file or an id with none', () => {
  assert.equal(carriesMemberVisibility('a22/1'), true, 'a22 files Member visibility')
  assert.equal(carriesMemberVisibility('a4/13'), true, 'a4 files it too')
  assert.equal(carriesMemberVisibility('a17/1'), false, 'a17 does not')
  assert.equal(carriesMemberVisibility('a22'), true, 'the category alone decides, so a bare category answers as its designs do')
  for (const id of ['', 'zz/1', '/1']) assert.equal(carriesMemberVisibility(id), false, JSON.stringify(id))
})

test('DW-235 (Story 5.24e): ONE rule for what a stored doc may hold — read.ts throws with it, and the sync route refuses with it before it writes', () => {
  const doc = (key: string, ...designIds: string[]) =>
    parseDoc({ schemaVersion: 1, instances: designIds.map((designId, n) => ({ instanceId: `i${n}`, layerName: designId, designId, content: {}, controls: {}, data: {}, darkOverrides: {} })) }, key)
  // the spec's pair: a post header on Home is refused in read.ts's own words, and on its own canvas it stands
  assert.match(docRefusal('home', doc('home', 'a24/1')) ?? '', /never home\.hbs/)
  assert.equal(docRefusal('post', doc('post', 'a24/1')), null)
  // a design the library does not hold, and a template surface with two designs — `read.ts`'s other refusals, one door
  assert.match(docRefusal('home', doc('home', 'a99/1')) ?? '', /is not a design in packages\/library\/designs\//)
  assert.match(docRefusal('paywall', doc('paywall', 'a24/1', 'a24/1')) ?? '', /a paywall holds one design/)
  assert.match(docRefusal('paywall', doc('paywall', 'a24/1')) ?? '', /only a paywall design stands where a post stops/)
  // `held` is the caller's map, filled as designs are read — read.ts hands its `entries` on through it
  const held = {}
  assert.equal(docRefusal('post', doc('post', 'a24/1'), held), null)
  assert.deepEqual(Object.keys(held), ['a24/1'])
})

test('DW-275 (Story 5.24e): the canvas document carries no post-body sheet — the canvas routes serve it at ?sheet=surface', async () => {
  const { surfaceCss } = await import('./lib/style-guide.ts')
  const document = pilotsCanvasDocument()
  assert.ok(surfaceCss().length > 0, 'the control: there is a sheet to leave out')
  assert.ok(!document.includes(surfaceCss()), 'the sheet is not inlined in the canvas document')
  assert.ok(!document.includes('2b-surface'), 'nor any element of its order')
  // and both canvas routes answer it — read out of the files, as `editor.test.ts` reads the sync route (a route file may
  // export only its handlers)
  for (const route of [join('app', '(app)', 'app', '(authed)', 'canvas', 'route.ts'), join('app', '(app)', 'app', 'harness', 'canvas', 'route.ts')]) {
    const source = readFileSync(route, 'utf8')
    assert.match(source, /searchParams\.get\('sheet'\) === 'surface'[^]*surfaceCss\(\)[^]*text\/css/, `${route} answers ?sheet=surface with the sheet, as CSS`)
  }
})

/* ───────── STORY 6.2 — the canvas loads the theme's own faces from this app (§D.b), in any preset `?pack=` names */

test('a font is served only when its name is a file the pool records — never a path, never an unknown name', () => {
  const [first] = Object.values(POOL.faces).flatMap((f) => f.files)
  const bytes = poolFont(first!.file)
  assert.equal(bytes?.subarray(0, 4).toString('latin1'), 'wOF2', 'a pool file is served as the woff2 it is')
  for (const name of ['../../x', `../files/${first!.file}`, 'pool.json', '', 'fraunces-roman-latin', 'FRAUNCES-ROMAN-LATIN.WOFF2', '__proto__']) {
    assert.equal(poolFont(name), null, `${JSON.stringify(name)} was served`)
  }
})

// Story 7.12's review: a non-latin project's canvas asks `?font=` for each covering family's whole face (§D.b), so every one
// is served as woff2 at its recorded hash — `POOL_FILES` dropping them would 404 every one while the faces' CSS still matched
test('every whole face the pool records is served through ?font=, at the hash its address carries', () => {
  const wholes = Object.values(POOL.faces).flatMap((f) => (f.full ? [f.full] : []))
  assert.ok(wholes.length > 0, 'the pool records whole faces')
  for (const { file, sha256 } of wholes) {
    assert.equal(poolFont(file)?.subarray(0, 4).toString('latin1'), 'wOF2', file)
    assert.equal(poolFontIs(file, fontHash(sha256)), true, file)
  }
  assert.equal(poolFont('inter-roman-fulll.woff2'), null, 'the control: a name the pool does not record')
})

test('every canvas document carries its pack\'s block and its pairing\'s faces from ?font= — Paper\'s block byte for byte', () => {
  const tokens = readFileSync(join('..', '..', 'packages', 'section-runtime', 'reference-tokens.css'), 'utf8')
  const paper = pilotsCanvasDocument()
  assert.ok(paper.includes(`<style data-order="1-tokens">${tokens}</style>`), "Paper's block is not reference-tokens.css")
  assert.match(paper, /font-family: 'Fraunces';[^}]*src: url\(canvas\?font=fraunces-roman-latin\.woff2&h=[0-9a-f]{12}\)/)
  assert.match(paper, /font-family: 'Inter';[^}]*font-style: italic/)
  for (const p of PRESETS) {
    const doc = pilotsCanvasDocument(undefined, [], p.id)
    const faces = /<style data-order="1b-faces">([^]*?)<\/style>/.exec(doc)?.[1] ?? ''
    assert.equal(faces, fontFaceCss(p.pairing, fontHref('canvas')), `${p.id}: the document's faces are not its pairing's`)
    if (p.id !== 'paper') assert.ok(doc.includes(packTokensCss(p.pack as Pack)), `${p.id}: the document does not carry its token block`)
    assert.doesNotMatch(doc, /fonts\.(googleapis|gstatic)\.com/)
  }
  assert.throws(() => pilotsCanvasDocument(undefined, [], 'harbor'), /not a Style Pack preset/)
})

/* ───────── STORY 6.3 — the editor paints a pack from the very strings the canvas route serves (DW-323) */

test('every pack the editor is handed carries the block and the faces `/canvas?pack=` serves — Paper\'s block byte for byte', () => {
  const choices = packChoices()
  // §D.d's order, every preset once — read off the library, never a list written here
  assert.deepEqual(choices.map((c) => c.id), PRESETS.map((p) => p.id))
  const tokens = readFileSync(join('..', '..', 'packages', 'section-runtime', 'reference-tokens.css'), 'utf8')
  for (const c of choices) {
    const doc = pilotsCanvasDocument(undefined, [], c.id)
    assert.ok(doc.includes(`<style data-order="1-tokens">${c.tokens}</style>`), `${c.id}: the editor's block is not the one the route serves`)
    assert.ok(doc.includes(`<style data-order="1b-faces">${c.faces}</style>`), `${c.id}: the editor's faces are not the ones the route serves`)
    assert.deepEqual(c.swatches, { light: referenceSwatches('light', c.id), dark: referenceSwatches('dark', c.id) })
    assert.equal(c.cellDots.length, 4)
    assert.equal(c.cardDots.length, 5)
    assert.ok(c.families.length === 2 && c.families.every((f) => /^'[^']+', [a-z-]+$/.test(f)), `${c.id}: ${c.families.join(' / ')}`)
    assert.doesNotMatch(JSON.stringify(c), /licenceFile|sha256/, `${c.id}: the pool's record rides along`)
  }
  assert.equal(choices[0]?.tokens, tokens, "Paper's block is reference-tokens.css")
  // the control: two packs really are painted differently, so the equality above is not of one block with itself
  assert.notEqual(choices[0]?.tokens, choices[1]?.tokens)
  // D4a's cells: the same twelve, each its card's three dots, and nothing of the pool
  assert.deepEqual(packCells().map((c) => [c.id, c.dots]), Object.values(CELLS).map((p) => [p.id, [p.surface, p.accent, p.text]]))
})

test('a canvas address carries &pack= for any preset but Paper, whose cached address never changes', () => {
  assert.equal(packed('/canvas?v=x'), '/canvas?v=x')
  assert.equal(packed('/canvas?v=x', 'paper'), '/canvas?v=x')
  assert.equal(packed('/canvas?v=x', 'mono'), '/canvas?v=x&pack=mono')
  assert.equal(previewSrc('/canvas?v=x', 'a4/13'), '/canvas?v=x&design=a4%2F13')
  assert.equal(previewSrc('/canvas?v=x', 'a4/13', 'paper'), '/canvas?v=x&design=a4%2F13')
  assert.equal(previewSrc('/canvas?v=x', 'a4/13', 'neon'), '/canvas?v=x&design=a4%2F13&pack=neon')
})


/* ───────── STORY 7.27b — `resolveDoc`: FR-J14's contract at the door, before `docRefusal` ───────── */

test('7.27b: an unknown design id falls back to the nearest design that works on the file, its stored values parked under the old id', async () => {
  const { resolveDoc } = await import('./lib/pilots.ts')
  const grid = (over: Record<string, unknown> = {}) => parseDoc({ schemaVersion: 1, instances: [{ instanceId: 'g1', layerName: 'Grid', designId: 'a17/99', content: { title: 'Kept words' }, controls: { 'per-row': 'two', 'from-newer-app': 'yes' }, data: {}, darkOverrides: { bg: 'contrast' }, ...over }] }, 'home')
  const doc = grid()
  // the control: today's door refuses it — the failed load this story removes
  assert.match(docRefusal('home', doc) ?? '', /is not a design in packages\/library\/designs\//)
  const { doc: out, fallbacks } = resolveDoc('home', doc)
  const i = out.instances[0]!
  assert.equal(i.designId, 'a17/1', 'Three Up, the one a17 design that works on home.hbs')
  assert.deepEqual(fallbacks, [{ key: 'home', instanceId: 'g1', layer: 'Grid', from: 'a17/99', to: 'a17/1', design: pilot('a17/1').name }])
  assert.deepEqual(i.controls, { 'per-row': 'two' }, 'a value Three Up declares carries; one it does not is parked only')
  assert.deepEqual(i.darkOverrides, { bg: 'contrast' })
  assert.deepEqual(i.parkedControls['a17/99'], { controls: { 'per-row': 'two', 'from-newer-app': 'yes' }, darkOverrides: { bg: 'contrast' } }, 'R-205: every stored value, under the old id')
  assert.deepEqual(i.content, { title: 'Kept words' }, 'content stays: it is the category\'s union')
  assert.equal(docRefusal('home', out), null, 'and the door then lets it through')
  assert.deepEqual(doc.instances[0]!.designId, 'a17/99', 'pure: the doc handed in is untouched')
  // an empty layer name reads as the category's title
  assert.equal(resolveDoc('home', grid({ layerName: '' })).fallbacks[0]?.layer, pilot('a17/1').categoryTitle)
})

test('7.27b: the tie-break — the candidate keeping most stored settings, then the lower number (ids handed in)', async () => {
  const { resolveDoc } = await import('./lib/pilots.ts')
  const three = pilot('a17/1')
  const two = { ...three, id: 'a17/2', name: 'Two Up', controlSchema: [...three.controlSchema, { name: 'extra', type: 'segmented', label: 'Extra', group: 'layout', values: ['x', 'y'], default: 'y' }] } as typeof three
  const held = () => ({ 'a17/1': three, 'a17/2': two })
  const ids = () => ['a17/1', 'a17/2']
  const planted = (controls: Record<string, string>) => parseDoc({ schemaVersion: 1, instances: [{ instanceId: 'g1', layerName: 'Grid', designId: 'a17/9', content: {}, controls, data: {}, darkOverrides: {} }] }, 'home')
  assert.equal(resolveDoc('home', planted({ 'per-row': 'two', extra: 'x' }), held(), ids).doc.instances[0]!.designId, 'a17/2', 'a17/2 keeps both stored pairs, a17/1 one')
  assert.equal(resolveDoc('home', planted({ 'per-row': 'two' }), held(), ids).doc.instances[0]!.designId, 'a17/1', 'a tie: the lower number')
  assert.equal(resolveDoc('home', planted({ extra: 'y' }), held(), ids).doc.instances[0]!.designId, 'a17/2', 'a default kept counts as kept')
})

test('7.27b: nothing fits — an unknown category, or no design of it on the file — leaves the doc for docRefusal to refuse, as today', async () => {
  const { resolveDoc } = await import('./lib/pilots.ts')
  const at = (key: string, designId: string) => parseDoc({ schemaVersion: 1, instances: [{ instanceId: 'g1', layerName: 'X', designId, content: {}, controls: {}, data: {}, darkOverrides: {} }] }, key)
  for (const [key, id] of [['home', 'a99/1'], ['post', 'a17/99']] as const) {
    const doc = at(key, id)
    const r = resolveDoc(key, doc)
    assert.equal(r.doc, doc, `${key} ${id}: the very doc back`)
    assert.deepEqual(r.fallbacks, [])
    assert.match(docRefusal(key, r.doc) ?? '', /is not a design/)
  }
  // a doc the library holds every design of comes back as itself
  const known = at('home', 'a17/1')
  assert.equal(resolveDoc('home', known).doc, known)
})

test('7.27b: the control maps run at the same door — a renamed control is carried before anything is judged', async () => {
  const { resolveDoc } = await import('./lib/pilots.ts')
  const three = { ...pilot('a17/1'), migrations: [{ control: 'columns', to: 'per-row' }] }
  const doc = parseDoc({ schemaVersion: 1, instances: [{ instanceId: 'g1', layerName: 'Grid', designId: 'a17/1', content: {}, controls: { columns: 'two' }, data: {}, darkOverrides: {} }] }, 'home')
  const r = resolveDoc('home', doc, { 'a17/1': three })
  assert.deepEqual(r.doc.instances[0]!.controls, { 'per-row': 'two' })
  assert.deepEqual(r.fallbacks, [])
})
