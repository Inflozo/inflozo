// AD-36's vectors, as a runnable check — moved here from `tools/stress/` by Story 4.2, for the
// reason `agreement.test.ts` gives: a proof in `tools/stress/` never runs in CI.
//
// Each of these was EXECUTED against this pipeline in Round 4 and worked. They are the regression
// test for the one invariant they share: an untrusted value never reaches an interpreting sink
// un-validated. AD-36's own rule is that the test is part of the invariant, and every check asserts
// the vector is inert AND that the legitimate case still works — a guard that blocks everything is
// not a guard, and the first draft of the path grammar refused `@site.logo` until a fixture caught it.

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { JSDOM } from 'jsdom'
import { IMAGE_SIZES, PORTAL_ACTIONS, safeCssColor, safeUrl } from '@inflozo/library'
import { GSCAN_INERT, PAGE_NUMBER_HBS, SETTING_DARK_ACCENT, SETTING_DARK_LOGO, SITE_LOGO_ATTR, allowedMarks, escapeUserText, assertBindableAttr, bindExpr, linkAttributes, packTokens, packTokensCss, readMarks, renderCanvas, renderTheme as renderThemeRaw } from './index.ts'
import { REFERENCE_PACK } from './reference.ts'
import { ghostEntry, propSettingOf } from './custom-settings.ts'
import { CONTEXT_RE, contextOf, listsOf, parseRoutesConfig, routesYaml, type RoutesConfig } from './routes.ts'
import type { MarkNode } from './index.ts'
import { iconDrawing } from '@inflozo/library/icons'
import { languageRefusal } from '@inflozo/library/languages'
import { OVERRIDE_WORDS, overrideRefusal } from '@inflozo/library/override'
import type { IconLookup } from '@inflozo/library'
import type { RenderInput } from './index.ts'

const doc = () => new JSDOM('<body></body>').window.document

/** Story 4.6 — FR-H8's guard is `{{#if}}` and nothing else: every theme this suite emits is scanned */
const renderTheme: typeof renderThemeRaw = (d, src, input) => {
  const out = renderThemeRaw(d, src, input)
  for (const text of [out.template, ...Object.values(out.partials)]) {
    assert.ok(!/\{\{#has|\{\{#unless/.test(text), `a guard other than {{#if}} was emitted: ${text}`)
  }
  return out
}

/** render the way a real compile does: the theme emitter, with R2-5's substitution pass run over
 *  the output (which `renderTheme` does itself when no shared `UserText` is handed in). */
const compile = (src: string, content: RenderInput['content'] = {}) =>
  renderTheme(doc(), src, { content }).template

// ── (1) a user-supplied URL reaches href with no scheme validation ───────────────
// Round 4:  content.link='javascript:alert(document.domain)' -> <a href="javascript:...">
test('javascript: in a user link is neutralised', () => {
  const out = compile('<a data-prop-attr="href:link">x</a>', { link: 'javascript:alert(document.domain)' })
  assert.ok(!/href="javascript:/i.test(out), `javascript: reached href: ${out}`)
  assert.ok(/href="#"/.test(out), `expected the inert # fallback, got: ${out}`)
})

test('data:, vbscript:, case, control-char and whitespace evasions all neutralised', () => {
  for (const [bad, why] of [
    ['data:text/html,<script>alert(1)</scr' + 'ipt>', 'data: document'],
    ['vbscript:msgbox(1)', 'vbscript:'],
    ['JaVaScRiPt:alert(1)', 'mixed case'],
    ['java\nscript:alert(1)', 'newline inside the scheme'],
    ['javascript:alert(1)', 'leading control character'],
    ['  javascript:alert(1)', 'leading whitespace'],
  ] as const) {
    assert.equal(safeUrl(bad), '#', `${why} survived: ${JSON.stringify(safeUrl(bad))}`)
  }
})

test('ordinary and relative links are untouched', () => {
  for (const good of [
    'https://ok.example/a?b=1#c',
    'http://ok.example',
    'mailto:a@b.example',
    '/about',
    '#top',
    'img/x.png',
    'tel:+441234567890',
  ]) {
    assert.equal(safeUrl(good), good, `legitimate URL was mangled: ${good}`)
  }
  const rel = compile('<a data-prop-attr="href:link">x</a>', { link: '/about' })
  assert.ok(/href="\/about"/.test(rel), `relative link broken: ${rel}`)
})

// ── (2) a design author breaks out of a helper argument into raw theme text ──────
// Round 4:  size:800"}}<script>alert(1)</script>{{"  ->  a live <script> in the emitted .hbs
test('a crafted helper argument is refused at compile time', () => {
  const attack = 'src:featureImage|img_url:m"}}<script>alert(1)</scr' + 'ipt>{{"'
  assert.throws(
    () => compile(`<img data-bind-attr='${attack}'>`),
    /AD-36/,
    'helper-arg breakout was NOT refused',
  )
})

test('quote-in-arg, brace-in-path and unknown-helper are all refused', () => {
  assert.throws(() => bindExpr('a|img_url:m"x'), /AD-36/, 'a quote in the arg must be refused')
  assert.throws(() => bindExpr('a}}{{b'), /AD-36/, 'a path containing braces must be refused')
  assert.throws(() => bindExpr('a|nosuch:1'), /AD-36/, 'an unknown helper must be refused')
})

// ── Story 4.3: `img_url:800` is not a looseness, it is a live defect ────────────
// Ghost generates a rendition per declared `image_sizes` key and returns the ORIGINAL for anything
// else, reporting nothing — so a 4000px photograph serves behind a 300px card on the customer's
// site. The grammar therefore narrows to FR-J2's five keys, and the refusal NAMES them, because the
// failure it prevents is invisible. `800` was a width, and a width was never a key.
test('a size that is not an image_sizes key is refused, naming the five keys', () => {
  for (const bad of ['800', '1600', 'medium', 'XL']) {
    assert.throws(
      () => bindExpr(`feature_image|img_url:${bad}`),
      (e: unknown) => {
        const m = (e as Error).message
        assert.match(m, /AD-36/)
        for (const k of Object.keys(IMAGE_SIZES)) assert.ok(m.includes(k), `the refusal must name "${k}": ${m}`)
        return true
      },
      `img_url:${bad} must be refused — Ghost has no rendition for it and says nothing`,
    )
  }
  // and the legitimate case still works — every key, through the same parse (AD-36's paired test)
  for (const k of Object.keys(IMAGE_SIZES)) {
    assert.equal(bindExpr(`feature_image|img_url:${k}`), `{{img_url feature_image size="${k}"}}`)
  }
})

test('the legitimate binding vocabulary is unchanged', () => {
  assert.equal(bindExpr('featureImage|img_url:m'), '{{img_url featureImage size="m"}}')
  assert.equal(bindExpr('publishedAt|date:YYYY'), '{{date publishedAt format="YYYY"}}')
  assert.equal(bindExpr('post.title'), '{{post.title}}')
  assert.equal(bindExpr('@site.logo'), '{{@site.logo}}')
})

// ── (3) a design may name any attribute, including an event handler ──────────────
// Round 4:  data-bind-attr="onload:featureImage"  ->  <div onload="{{featureImage}}">
test('event handlers, style and formaction are not bindable', () => {
  assert.throws(
    () => compile('<div data-bind-attr="onload:featureImage">x</div>'),
    /AD-36/,
    'onload binding was NOT refused',
  )
  for (const bad of ['onerror', 'onclick', 'ONLOAD', 'style', 'formaction', 'xlink:href']) {
    assert.throws(() => assertBindableAttr(bad), /AD-36/, `${bad} must not be bindable`)
  }
})

test('legitimate attribute bindings still emit', () => {
  const good = compile('<img data-bind-attr="src:featureImage">')
  assert.ok(/src="\{\{featureImage\}\}"/.test(good), `legitimate attribute binding broke: ${good}`)
})

// ── (4) a Ghost tag colour carries extra CSS declarations onto the customer's live site ──
// Round 4 / §21e: `red;}body{display:none`, `#fff;background:url(x)`, `#fff;width:100vw` and
// `#f00;/* c */color:red` were all accepted on BOTH live majors. A character filter that got lucky
// twice is not a CSS validator, so the value is PARSED and anything else falls back to the token.
test('AD-36 (4) — a hostile bound colour falls back to the pack token', () => {
  for (const hostile of [
    'red;}body{display:none',
    '#fff;background:url(x)',
    '#fff;width:100vw',
    '#f00;/* c */color:red',
    'url(https://evil.example/x)',
    'var(--anything)',
    'rgb(0,0,0);position:fixed',
    'expression(alert(1))',
  ]) {
    const v = safeCssColor(hostile, '--accent')
    assert.equal(v, 'var(--accent)', `a hostile colour survived the parser: ${JSON.stringify(v)}`)
  }
  // ...on the canvas, end to end, which is the half a build-time gate can actually reach
  const canvas = renderCanvas(doc(), '<li data-bind-style="--tag-accent:accent_color">t</li>', {
    ghost: { accent_color: 'red;}body{display:none' },
  })
  assert.ok(
    canvas.includes('style="--tag-accent: var(--accent)"'),
    `the canvas let a hostile colour into a CSS declaration: ${canvas}`,
  )
  assert.ok(!/display:none/.test(canvas), `extra declarations reached the canvas: ${canvas}`)
})

test('AD-36 (4) — a legitimate bound colour still works, in every form Ghost stores', () => {
  for (const good of ['#f0f', '#F0F0F0', '#11223344', 'rgb(255, 0, 255)', 'rgba(1,2,3,0.5)', 'hsl(300 100% 50%)']) {
    assert.equal(safeCssColor(good, '--accent'), good, `a legitimate colour was refused: ${good}`)
  }
  const canvas = renderCanvas(doc(), '<li data-bind-style="--tag-accent:accent_color">t</li>', {
    ghost: { accent_color: '#f0f' },
  })
  assert.ok(canvas.includes('style="--tag-accent: #f0f"'), `a legitimate colour was lost: ${canvas}`)
  // the theme emits AD-3's stated legal form; the value arrives at Ghost's render, which AD-36's
  // own note says no build-time gate can reach
  const theme = renderTheme(doc(), '<li data-bind-style="--tag-accent:accent_color">t</li>', {}).template
  assert.ok(
    theme.includes('style="{{#if accent_color}}--tag-accent: {{accent_color}}{{/if}}"'),
    `theme form changed: ${theme}`,
  )
})

// ── (2) again, on the three directive values that used to be interpolated into `{{#foreach}}` and
//    `{{> "…"}}` unvalidated (Story 4.2 review): the library's own grammar refuses each, by name.
test('AD-36 (2) — a crafted repeat source, limit or partial name is refused, never interpolated', () => {
  for (const src of [
    `<ul><li data-repeat='posts}}<script>alert(1)</script>{{#foreach x'>x</li></ul>`,
    `<ul><li data-repeat="posts" data-repeat-limit='3"}}<script>'>x</li></ul>`,
    `<ul><li data-repeat="posts" data-partial='p"}}<script>'>x</li></ul>`,
    `<ul><li data-repeat="posts" data-repeat-limit="abc">x</li></ul>`,
    `<ul><li data-repeat="posts" data-repeat-limit="0">x</li></ul>`,
  ]) {
    assert.throws(() => renderTheme(doc(), src, {}), /AD-36/, `theme accepted ${src}`)
    assert.throws(() => renderCanvas(doc(), src, { ghost: { posts: [{}] } }), /AD-36/, `canvas accepted ${src}`)
  }
  // ...and the legitimate case still works, with the limit carried and the partial extracted
  const good = renderTheme(doc(), `<ul><li data-repeat="posts" data-repeat-limit="3" data-partial="card">x</li></ul>`, {})
  assert.ok(good.template.includes('{{#foreach posts limit="3"}}'), good.template)
  assert.ok(good.template.includes('{{> "card"}}'), good.template)
  assert.equal(good.partials['card'], '<li>x</li>')
  assert.throws(
    () => renderTheme(doc(), `<ul><li data-repeat="posts" data-partial="card">x</li><li data-repeat="tags" data-partial="card">y</li></ul>`, {}),
    /declared twice/,
  )
})

// ── (1) on the one sink user MARKS introduce: the `a` mark's href, on both emitters ──
test('AD-36 (1) — an `a` mark is scheme-checked, its rel is an allow-list, and the lock strips it', () => {
  const schema = { body: { type: 'richtext', marks: ['a', 'strong'] } } as unknown as RenderInput['schema']
  const link = (extra: object) => ({
    body: { text: 'read this', marks: [{ start: 0, end: 4, mark: 'a', href: 'javascript:alert(1)', ...extra }] },
  })
  for (const render of [
    (c: RenderInput['content']) => renderCanvas(doc(), '<p data-prop="body">x</p>', { content: c, schema }),
    (c: RenderInput['content']) => renderTheme(doc(), '<p data-prop="body">x</p>', { content: c, schema }).template,
  ]) {
    assert.ok(render(link({})).includes('<a href="#">read</a>'), `a javascript: href survived a mark: ${render(link({}))}`)
    const out = render(link({ href: 'https://ok.example/', newTab: true, rel: ['sponsored', 'evil'] }))
    assert.ok(out.includes('<a href="https://ok.example/" target="_blank" rel="noreferrer sponsored">read</a>'), out)
    // the mark and the `url` prop share one record and one attribute function — pin the mark's half too
    for (const action of Object.keys(PORTAL_ACTIONS)) {
      const portal = render({ body: { text: 'read this', marks: [{ start: 0, end: 4, mark: 'a', portal: action }] } })
      assert.ok(portal.includes(`<a href="#" data-portal="${action}">read</a>`), portal)
    }
    const outside = render({ body: { text: 'read this', marks: [{ start: 0, end: 4, mark: 'a', portal: 'upgrade' }] } })
    assert.doesNotMatch(outside, /href=|data-portal/, `a Portal action outside the four reached a mark: ${outside}`)
    const search = render({ body: { text: 'read this', marks: [{ start: 0, end: 4, mark: 'a', search: true }] } })
    assert.match(search, /<a href="#" data-ghost-search(="")?>read<\/a>/, search) // the DOM serialises a valueless attribute as =""; the theme writes it bare
    const locked = render({ body: { ...link({}).body, plainText: true } })
    assert.ok(!/<a/.test(locked) && locked.includes('read this'), `FR-Q3's lock did not strip the mark: ${locked}`)
    const outOfRange = render({ body: { text: 'ab', marks: [{ start: 0, end: 9, mark: 'strong' }] } })
    assert.ok(!/<strong/.test(outOfRange), `a mark past the end of the text was emitted: ${outOfRange}`)
    const malformed = render({ body: { text: 'ab', marks: 'strong' as unknown as [] } })
    assert.ok(malformed.includes('ab'), `a malformed mark list threw instead of rendering the text: ${malformed}`)
  }
})

// ── (1) and the markup sink, on the one place marks are READ from markup: a paste (Story 5.3) ──
test('AD-36 — a pasted img onerror, script, javascript: link and span style arrive as text; b, i, u and an https link survive where allowed', () => {
  const window = new JSDOM('').window.document.defaultView
  const html = '<b>Bold</b> <i>it</i> <u>un</u> <a href="https://x.example/">ok</a> <a href="javascript:window.__pwned=1">bad</a><img src="/x" onerror="window.__pwned=2"><script>window.__pwned=3</script><span style="color:red">red</span>'
  // DOMParser's document is inert: nothing in it runs or loads
  const body = new window.DOMParser().parseFromString(html, 'text/html').body as unknown as MarkNode
  const schema = { body: { type: 'richtext', label: 'Body', marks: ['strong', 'em', 'u', 'a'] } } as unknown as RenderInput['schema']
  const pasted = readMarks(body, allowedMarks(schema?.['body']), true)
  assert.equal((window as unknown as { __pwned?: unknown }).__pwned, undefined, 'the parsed paste ran something')
  assert.equal(pasted.text, 'Bold it un ok badred')
  for (const out of [
    renderCanvas(doc(), '<p data-prop="body">x</p>', { content: { body: pasted }, schema }),
    renderTheme(doc(), '<p data-prop="body">x</p>', { content: { body: pasted }, schema }).template,
  ]) {
    assert.doesNotMatch(out, /<img|<script|<span|style=|onerror|javascript:/, `a paste vector reached markup: ${out}`)
    // ...and the legitimate case still works
    assert.ok(out.includes('<strong>Bold</strong> <em>it</em> <u>un</u> <a href="https://x.example/">ok</a> badred'), out)
  }
  // a field allowing only links keeps only the https link; a field allowing none keeps only the words
  assert.deepEqual(readMarks(body, ['a'], true).marks, [{ start: 11, end: 13, mark: 'a', href: 'https://x.example/' }])
  assert.deepEqual(readMarks(body, allowedMarks({ type: 'text', label: 'Headline' }), false), { text: 'Bold it un ok badred' })
})

test('AD-36 (4) — a separator-valid but CSS-invalid colour falls back rather than being dropped', () => {
  for (const bad of ['rgb(1/2/3)', 'rgb(1 2 3 4)', 'rgb(1,2,3,)', 'rgb(1,2)', 'hsl(1 2)', 'rgb(1, 2 3)']) {
    assert.equal(safeCssColor(bad, '--accent'), 'var(--accent)', `accepted ${bad}`)
  }
  for (const good of ['rgb(1 2 3 / 50%)', 'rgb(1 2 3)', 'hsl(120deg 50% 50% / 0.5)', 'rgba(1, 2, 3, 0.5)']) {
    assert.equal(safeCssColor(good, '--accent'), good, `refused ${good}`)
  }
})

// ── DW-349 (Story 7.6's Question 2, owner 2026-10-08): an emptied typed text leaves its element out on both emitters, so
//    neither the design's English nor anything riding on an empty value — a hostile mark over no text — reaches a page ──
test('DW-349 · an emptied text, in every empty shape, is absent on both emitters; a typed one ships inert and present; a catalog one is {{t}}', () => {
  const schema = {
    heading: { type: 'text', label: 'Heading' },
    body: { type: 'richtext', label: 'Body', marks: ['a', 'strong'] },
    cta: { type: 'text', label: 'Button text', catalog: 'member.signup_cta' },
  } as unknown as RenderInput['schema']
  const src = '<section class="s"><h2 class="s__h" data-prop="heading">Sample heading</h2><p class="s__p" data-prop="body">Sample body</p><button class="s__cta" type="submit" data-prop="cta">Subscribe</button></section>'
  const render = (content: RenderInput['content']) => [
    renderCanvas(doc(), src, { schema, content, strings: { 'member.signup_cta': 'Abonnieren' } }),
    renderTheme(doc(), src, { schema, content }).template,
  ]
  const hostile = { start: 0, end: 0, mark: 'a', href: 'javascript:alert(1)' }
  for (const emptied of [null, '', { text: '' }, { text: '', marks: [hostile] }]) {
    for (const out of render({ heading: emptied, body: emptied })) {
      assert.doesNotMatch(out, /s__h|s__p|Sample|<a|javascript:/, `an emptied ${JSON.stringify(emptied)} reached the page: ${out}`)
    }
  }
  // the legitimate case: typed, the same props are present on both — a brace inert in the theme, literal on the canvas
  const [canvas, theme] = render({ heading: 'Notes on {{title}}', body: { text: 'read this', marks: [{ start: 0, end: 4, mark: 'strong' }] } })
  assert.ok(canvas!.includes('<h2 class="s__h">Notes on {{title}}</h2>') && canvas!.includes('<p class="s__p"><strong>read</strong> this</p>'), canvas)
  assert.ok(theme!.includes('<h2 class="s__h">Notes on &#123;&#123;title&#125;&#125;</h2>') && theme!.includes('<p class="s__p"><strong>read</strong> this</p>'), theme)
  // the catalog control: an untouched catalog label still returns as {{t}} in the theme and as the handed string on the canvas
  const [c, t] = render({})
  assert.ok(c!.includes('>Abonnieren</button>') && t!.includes('>{{t "member.signup_cta"}}</button>'), `${c}\n${t}`)
})

// ── what already held, re-asserted so a future change cannot quietly undo it ──
test('AD-5 still holds — user braces ship as entities, never as a mustache', () => {
  const out = compile('<p data-prop="title">x</p>', {
    title: 'Notes on {{@site.title}} and {{#if @member}}x{{/if}}',
  })
  assert.ok(!/\{\{[^&]/.test(out), `AD-5 regression: a live mustache reached the output: ${out}`)
})

// ── AD-36, Story 7.7: gscan matches five rules over a theme file's whole text with no brace at all, so a customer's words
//    could fail a deploy. `escapeUserText` writes one character of each match as its numeric entity: the vector is inert
//    (no rule's pattern matches) AND the legitimate case still works (a browser reads back exactly the typed text, in a
//    text run and in an href). The real checkers' half is `packages/theme-compiler/gate/gate.test.ts`. ──
test('AD-36 — gscan\'s brace-free trigger words leave escapeUserText inert to their rules, and decode to the typed text', () => {
  for (const e of GSCAN_INERT) {
    // the control: the typed words DO match the rule's pattern, so their absence below is the escaper's doing
    assert.notEqual(e.witness.search(e.pattern), -1, `${e.rule}: the witness does not match its own pattern, so it proves nothing`)
    const out = escapeUserText(e.witness)
    assert.equal(out.search(e.pattern), -1, `${e.rule}: the escaped text still matches ${String(e.pattern)}: ${out}`)
    const page = new JSDOM(`<p>${out}</p><a href="${out}">x</a>`).window.document
    assert.equal(page.querySelector('p')?.textContent, e.witness, `${e.rule}: a visitor would not read the typed text`)
    assert.equal(page.querySelector('a')?.getAttribute('href'), e.witness, `${e.rule}: a link would not lead where the customer typed`)
  }
})

test('AD-36 — the five rules\' trigger words inside ordinary text are each written inert once, and the rest of the text is untouched', () => {
  const typed = `Pay in currency_symbol, ask @site.lang or @labs.members, call ghost.url.api, open /assets/a.pdf and /ASSETS/assets/b.pdf & "more"`
  const out = escapeUserText(typed)
  for (const e of GSCAN_INERT) assert.equal(out.search(e.pattern), -1, `${e.rule} still matches: ${out}`)
  assert.equal(new JSDOM(`<p>${out}</p>`).window.document.querySelector('p')?.textContent, typed)
})

// ── AD-5's ONE deliberate exception, proved narrow (Story 5.16a). `PAGE_NUMBER_HBS` is the only string this
//    codebase splices into user text unescaped. Each vector asserts the attack is inert AND that the
//    legitimate case still works, which is what stops a "fix" from closing the feature instead of the hole. ──
const pageSchema = { h: { type: 'richtext', label: 'H' } } as unknown as RenderInput['schema']
const pageTheme = (text: string) => renderTheme(doc(), '<p data-prop="h">x</p>', { schema: pageSchema, content: { h: text } }).template

test('AD-5 exception — a typed {{page_number}} emits the constant BETWEEN entities, never a triple-stache', () => {
  // The interleaving is the whole mechanism: substituting first would emit `&#123;&#123;…` and lose the
  // expression; escaping first would emit `{{{…}}}`, a triple-stache that ships unescaped HTML on the site.
  const out = pageTheme('Page {{page_number}}')
  assert.ok(out.includes(`Page &#123;${PAGE_NUMBER_HBS}&#125;`), `the braces the user typed must stay entities: ${out}`)
  assert.ok(!/\{\{\{/.test(out), `a triple-stache reached the output: ${out}`)
  // and the legitimate case still works beside it
  assert.ok(pageTheme('Page {page_number}').includes(`Page ${PAGE_NUMBER_HBS}`), pageTheme('Page {page_number}'))
})

test('AD-5 exception — a typed Handlebars path ships fully escaped; only OUR constant is ever raw', () => {
  const out = pageTheme('{{@root.pagination.page}} and {{pagination.page}}')
  assert.ok(!/\{\{[^&]/.test(out), `user-typed Handlebars reached the output live: ${out}`)
  assert.ok(out.includes('&#123;&#123;@root.pagination.page&#125;&#125;'), out)
  // the constant is a MODULE constant and cannot carry a character the user typed: prove the one raw
  // string in the output is exactly it, and nothing else
  const live = pageTheme('{{@root.pagination.page}} {page_number}').split('{{').length - 1
  // derived from the constant, never written down: it is one string and its own mustache count
  assert.equal(live, PAGE_NUMBER_HBS.split('{{').length - 1, 'the only live mustaches are the one constant\'s')
})

test('AD-5 exception — {page_number} in a link\'s attributes is NOT substituted, on either emitter', () => {
  // `escapeUserText` is called in exactly two places and only the text one substitutes. A link record is
  // never token-substituted, so a page number in an href or a title is the characters the user typed.
  const src = '<a data-prop="h" data-prop-attr="href:link">x</a>'
  const content = { h: 'words', link: { href: 'https://ok.example/{page_number}', newTab: true } }
  const theme = renderTheme(doc(), src, { schema: pageSchema, content, tokens: { page_number: '2' } }).template
  const canvas = renderCanvas(doc(), src, { schema: pageSchema, content, tokens: { page_number: '2' } })
  for (const [name, out] of [['theme', theme], ['canvas', canvas]] as const) {
    assert.ok(out.includes('https://ok.example/&#123;page_number&#125;') || out.includes('https://ok.example/{page_number}'),
      `${name} must keep the href's braces as typed, never substituted: ${out}`)
    assert.ok(!out.includes('https://ok.example/2'), `${name} substituted into an attribute sink: ${out}`)
    assert.ok(!/href="[^"]*\{\{/.test(out), `${name} put a live mustache in an href: ${out}`)
  }
})

test('AD-5 exception — {page_number} in a module string override is NOT substituted into its data-i18n-* attribute, on either emitter', () => {
  // The THIRD attribute sink, found at review: `stampStrings` parks a customer's S5 override through `UserText`
  // for a `data-i18n-*` attribute. Executed before the fix, the theme emitted the guarded constant raw inside it.
  const src = '<section class="s"><div class="cd" data-module="countdown">·</div></section>'
  const input = { strings: { 'countdown.ended': 'ended on page {page_number}' }, tokens: { page_number: '2' } }
  const theme = renderTheme(doc(), src, input).template
  const canvas = renderCanvas(doc(), src, input)
  assert.ok(theme.includes('data-i18n-ended="ended on page &#123;page_number&#125;"'), theme)
  assert.ok(!/data-i18n-[a-z]+="[^"]*\{\{/.test(theme), `a live mustache reached a data-i18n-* attribute: ${theme}`)
  assert.ok(canvas.includes('data-i18n-ended="ended on page {page_number}"'), canvas)
})

test('AD-5 exception — a C0 character beside the token is still dropped, and the token still substitutes', () => {
  const out = pageTheme('Page\u0000 {page_number}\u0007!')
  assert.ok(out.includes(`Page ${PAGE_NUMBER_HBS}!`), `the C0 characters must be dropped, the token kept: ${JSON.stringify(out)}`)
  assert.ok(!/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(out), `a control character survived: ${JSON.stringify(out)}`)
})

test('AD-4 still holds — a quote in a user value cannot break the attribute', () => {
  const q = compile('<a data-prop-attr="href:link">x</a>', {
    link: 'https://ok.example/"onclick="alert(1)',
  })
  assert.ok(!/onclick="alert/.test(q), `AD-4 regression: attribute break-out: ${q}`)
})

// ── FR-H8 — a media guard is on the BOUND FIELD, never on a helper argument ──────
// Not AD-36, but it lives in the same file because it is the same compiler and the same class of
// mistake: a value pulled back out of a built string instead of being carried through.
test('a date-helper text binding guards on the field, not on "format"', () => {
  const dated = compile('<time data-bind="published_at|date:YYYY" data-empty="hide">x</time>')
  assert.ok(/\{\{#if published_at\}\}/.test(dated), `guard is not on the bound field: ${dated}`)
  assert.ok(!/\{\{#if format/.test(dated), `guard was built from the helper argument: ${dated}`)
})

test('an img_url attribute binding still guards on the field', () => {
  const img = compile('<img data-bind-attr="src:feature_image|img_url:m" data-empty="hide">')
  assert.ok(/\{\{#if feature_image\}\}/.test(img), `attribute guard regressed: ${img}`)
})

test('a plain field binding still guards correctly', () => {
  const plain = compile('<p data-bind="title" data-empty="hide">x</p>')
  assert.ok(/\{\{#if title\}\}/.test(plain), `plain guard regressed: ${plain}`)
})

test('a list-form attribute binding guards on its URL entry and emits every entry', () => {
  const listed = compile('<a data-bind-attr="href:url;title:custom_excerpt" data-empty="hide">x</a>')
  assert.ok(
    /\{\{#if url\}\}/.test(listed) && !/\{\{#if custom_excerpt\}\}/.test(listed),
    `list-form guard is not on the URL entry: ${listed}`,
  )
  assert.ok(
    /href="\{\{url\}\}"/.test(listed) && /title="\{\{custom_excerpt\}\}"/.test(listed),
    `list form dropped an entry: ${listed}`,
  )
})

// ═══ Story 4.5 — every new sink, closed by allow-list in the shared core ═══
// Each vector is asserted inert on BOTH emitters beside the legitimate case that must still work.

const linkSrc = '<a class="l" data-prop="label" data-prop-attr="href:link">x</a>'
const linkOn = (link: unknown) => ({
  canvas: renderCanvas(doc(), linkSrc, { content: { label: 'Go', link } }),
  theme: renderTheme(doc(), linkSrc, { content: { label: 'Go', link } }).template,
})

test('AD-36 · a Portal action outside the four is an unset link; the four still compile, Upgrade as account/plans', () => {
  for (const hostile of ['upgrade', 'signup/x" onclick="y', '__proto__', 'constructor']) {
    for (const html of Object.values(linkOn({ portal: hostile }))) {
      assert.doesNotMatch(html, /data-portal|onclick|href=/, `${hostile} reached the link: ${html}`)
    }
  }
  for (const action of ['signup', 'signin', 'account', 'account/plans']) {
    for (const html of Object.values(linkOn({ portal: action }))) assert.ok(html.includes(`href="#" data-portal="${action}"`), html)
  }
})

test('AD-36 · a javascript: link record is #, and an https one is untouched', () => {
  for (const html of Object.values(linkOn({ href: 'JaVaScRiPt:alert(1)' }))) assert.ok(html.includes('href="#"') && !/javascript/i.test(html), html)
  for (const html of Object.values(linkOn({ href: 'https://ok.example/a?b=1' }))) assert.ok(html.includes('href="https://ok.example/a?b=1"'), html)
})

test('AD-36 · a search that is not exactly true is an unset link; true opens Ghost search', () => {
  for (const bad of ['true', 1, 'data-x', null]) {
    for (const html of Object.values(linkOn({ search: bad }))) assert.doesNotMatch(html, /data-ghost-search|href=/, html)
  }
  for (const html of Object.values(linkOn({ search: true }))) assert.ok(html.includes('href="#" data-ghost-search'), html)
})

test('AD-36 · a rel outside the list is dropped and the three it offers survive, sorted', () => {
  assert.deepEqual(linkAttributes({ href: '/a', rel: ['nofollow', 'noopener" onclick="x', 'opener', 'sponsored'] }), { href: '/a', rel: 'nofollow sponsored' })
  for (const html of Object.values(linkOn({ href: '/a', rel: ['x" onclick="y', 'noreferrer'] }))) {
    assert.ok(html.includes('rel="noreferrer"') && !html.includes('onclick'), html)
  }
})

const iconSrc = '<span class="i" data-prop="icon"></span>'
const iconOn = (icon: unknown, icons: IconLookup = iconDrawing) => {
  const input: RenderInput = { content: { icon }, schema: { icon: { type: 'icon', label: 'Icon' } }, icons }
  return { canvas: renderCanvas(doc(), iconSrc, input), theme: renderTheme(doc(), iconSrc, input).template }
}

test('AD-36 · an icon name carrying markup is an empty slot; a name in the set draws', () => {
  for (const hostile of ['"><script>alert(1)</script>', 'rocket" onload="x', '{{@site.title}}', '__proto__']) {
    for (const html of Object.values(iconOn(hostile))) assert.equal(html, '<span class="i"></span>', `${hostile}: ${html}`)
  }
  for (const html of Object.values(iconOn('rocket'))) assert.match(html, /^<span class="i"><svg [^>]*><path d="[^"]+"><\/path>/)
})

test('AD-36 · a lookup handing back a hostile d or an extra attribute draws nothing; a sound drawing draws', () => {
  const lookups: IconLookup[] = [
    () => [['path', { d: 'M0 0"></path><script>alert(1)</script><path d="' }]],
    () => [['path', { d: 'M0 0h24', onload: 'alert(1)' }]],
    () => [['path', { d: 'M0 0h24', stroke: 'url(javascript:x)' }]],
    () => [['script', { d: 'M0 0' }]],
    () => [['path', { d: '{{@site.title}}' }]],
    () => [['path', { d: 'M0 0', fill: 'currentColor', stroke: 'none' }]],
  ]
  // the last is legitimate in outline; asked for as a FILLED key a stroke is not an attribute it may carry
  for (const [i, icons] of lookups.entries()) {
    const name = i === lookups.length - 1 ? 'heart-filled' : 'rocket'
    for (const html of Object.values(iconOn(name, icons))) assert.equal(html, '<span class="i"></span>', `lookup ${i}: ${html}`)
  }
  const sound: IconLookup = () => [['path', { d: 'M0 0h24', fill: 'currentColor', stroke: 'none', opacity: '.5' }]]
  for (const html of Object.values(iconOn('rocket', sound))) assert.ok(html.includes('<path d="M0 0h24" fill="currentColor" opacity=".5" stroke="none"></path>'), html)
})

test('AD-36 · a no-value-locked universal writes no attribute, whatever is stored or authored; a narrowed one writes its value', () => {
  const src = '<section class="s" data-bg="accent" data-spacing="comfortable" data-divider="none"><p>x</p></section>'
  const locked: RenderInput = { controlSchema: [], universals: { bg: { values: [], reason: 'r' } }, controls: { bg: 'surface' } }
  for (const html of [renderCanvas(doc(), src, locked), renderTheme(doc(), src, locked).template]) {
    assert.doesNotMatch(html, /data-bg/, html)
    assert.match(html, /data-spacing="comfortable"/)
  }
  const narrowed: RenderInput = { controlSchema: [], universals: { bg: { values: ['base', 'surface'], reason: 'r' } }, controls: { bg: 'surface' } }
  assert.match(renderTheme(doc(), src, narrowed).template, /data-bg="surface"/)
})

test('AD-36 · an item title carrying {{title}} ships inert in the theme and literal on the canvas', () => {
  const src = '<ul><li data-items="items"><span data-prop="items[].title">t</span></li></ul>'
  const input: RenderInput = { content: { items: [{ title: 'Notes on {{title}}' }, { title: 'ok' }] }, schema: { items: { type: 'array', label: 'Items' }, 'items[].title': { type: 'text', label: 'Title' } } }
  const theme = renderTheme(doc(), src, input).template
  assert.ok(theme.includes('Notes on &#123;&#123;title&#125;&#125;') && !/\{\{title\}\}/.test(theme), theme)
  assert.ok(renderCanvas(doc(), src, input).includes('Notes on {{title}}'))
  assert.ok(theme.includes('>ok<'))
})

test('AD-36 · a stored control name carrying a quote is stamped nowhere; a schema name that is not a control name refuses', () => {
  const src = '<section class="s" data-card="flat"><p>x</p></section>'
  const input: RenderInput = {
    controlSchema: [{ name: 'card', type: 'segmented', label: 'Card', group: 'style', values: ['flat', 'raised'], default: 'flat' }],
    controls: { 'card" onload="alert(1)': 'raised', card: 'raised"><script>' },
  }
  for (const html of [renderCanvas(doc(), src, input), renderTheme(doc(), src, input).template]) {
    assert.doesNotMatch(html, /onload|script/, html)
    assert.match(html, /data-card="flat"/)
  }
  // …and a name the page or Ghost owns (Portal's members actions, the visitor's mode, Koenig's, a translation's)
  for (const name of ['card" onload="x', 'items', 'Card', 'portal', 'mode', 'members-signout', 'kg-width', 'i18n-days']) {
    const bad: RenderInput = { controlSchema: [{ ...input.controlSchema![0]!, name }] }
    assert.throws(() => renderCanvas(doc(), src, bad), /AD-36: control/)
    assert.throws(() => renderTheme(doc(), src, bad), /AD-36: control/)
  }
  // and a schema VALUE that is not a closed value never becomes an attribute
  const hostileValue: RenderInput = { controlSchema: [{ ...input.controlSchema![0]!, values: ['{{x}}'], default: '{{x}}' }] }
  assert.doesNotMatch(renderTheme(doc(), src, hostileValue).template, /\{\{x\}\}|data-card/)
})

// ── Story 4.9 — a string override is USER TEXT on its way into an attribute Handlebars parses. S5 stamps a module's js
//    keys on its mount from the handed strings, and an override may carry a brace, so the theme writes each one
//    through `UserText`: `{` becomes `&#123;`, Handlebars sees no mustache, the browser decodes the entity, and
//    `core` reads `{count}` intact. ──
test('AD-36 / AD-5 — a string override carrying {{#each}} ships inert on the mount, and {count} still substitutes in core', () => {
  const src = '<section class="s"><div class="cd" data-module="countdown">·</div></section>'
  const theme = renderTheme(doc(), src, { strings: { 'countdown.ended': '{{#each}}x' } }).template
  assert.ok(theme.includes('data-i18n-ended="&#123;&#123;#each&#125;&#125;x"'), theme)
  assert.ok(!theme.includes('{{#each'), `a live block helper reached the .hbs: ${theme}`)
  // the legitimate case beside it: the browser decodes the attribute, and core's translate (modules/core.js,
  // proved on the shipped bytes by modules/core.test.mjs) substitutes {count} in what it reads
  const mount = new JSDOM(`<body>${theme}</body>`).window.document.querySelector('.cd')
  const days = mount?.getAttribute('data-i18n-days') ?? ''
  assert.equal(days, '{count} days')
  assert.equal(mount?.getAttribute('data-i18n-ended'), '{{#each}}x', 'the browser decodes what the theme wrote')
  const coreTranslate = (text: string, params: Record<string, unknown>) =>
    text.replace(/\{([A-Za-z0-9_]+)\}/g, (whole, name: string) => (Object.prototype.hasOwnProperty.call(params, name) ? String(params[name]) : whole))
  assert.equal(coreTranslate(days, { count: 3 }), '3 days')
  // and the canvas, which puts its output into a DOM, shows the user their own braces as characters
  assert.ok(renderCanvas(doc(), src, { strings: { 'countdown.ended': '{{#each}}x' } }).includes('data-i18n-ended="{{#each}}x"'))
})

// ── Story 4.10 — the new value grammars: a condition path, a member state, the valueless arms and Portal's two
//    attributes, the render's member and show-to, and a fixed query. Each hostile value refuses before it reaches
//    any syntax, and its legitimate neighbour still renders. ──
test('AD-36 (2) · a crafted condition, member state or valueless attribute refuses; the legitimate ones render', () => {
  const hostile: [string, RegExp][] = [
    ['<p data-if="title}}{{#each @site}}x">·</p>', /AD-36: data-if/],
    ['<p data-if="title&quot; onload=&quot;x">·</p>', /AD-36: data-if/],
    ['<p data-members="paid}}{{evil">·</p>', /AD-36: data-members/],
    ['<p data-members="comped">·</p>', /AD-36: data-members/],
    ['<div><p data-if="title">·</p><p data-else="{{title}}">·</p></div>', /AD-36: data-else/],
    ['<form data-members-form="subscribe"><input data-members-email="{{@member.email}}"></form>', /AD-36: data-members-email/],
    ['<p data-members-error="x">·</p>', /AD-36: data-members-error/],
  ]
  for (const [src, re] of hostile) {
    assert.throws(() => renderCanvas(doc(), src, { ghost: { title: 't' } }), re, `canvas: ${src}`)
    assert.throws(() => renderTheme(doc(), src, {}), re, `theme: ${src}`)
  }
  const ok = renderTheme(doc(), '<div><p data-if="title">·</p><p data-else>–</p><b data-members="free">·</b><form data-members-form="signup"><input data-members-email><p data-members-error></p></form></div>', {}).template
  assert.ok(ok.includes('{{#if title}}<p>·</p>{{else}}<p>–</p>{{/if}}') && ok.includes('{{#if @member}}{{#if @member.paid}}{{else}}<b>·</b>{{/if}}{{/if}}') && ok.includes('data-members-email=""'), ok)
})

test('AD-36 · a member or show-to that is not a closed state refuses on both emitters; the closed ones render', () => {
  const src = '<section class="s"><p>·</p></section>'
  for (const bad of [{ member: 'everyone' }, { member: 'comped' }, { member: '{{@member}}' }, { visibility: 'members' }, { visibility: 'paid}}' }]) {
    for (const render of [renderCanvas, renderTheme]) {
      assert.throws(() => render(doc(), src, bad as RenderInput), /is not a (member state|visitor the canvas previews)/, JSON.stringify(bad))
    }
  }
  for (const member of ['anonymous', 'free', 'paid'] as const) assert.doesNotThrow(() => renderCanvas(doc(), src, { member, visibility: 'everyone' }))
})

test('AD-36 · a fixed flag that is not exactly true is refused at emission, and a hand-picked list cannot be fixed', () => {
  const src = '<ul><li data-repeat="latest"><span data-bind="title">·</span></li></ul>'
  const at = (b: Record<string, unknown>) => () => renderTheme(doc(), src, { dataBindings: { latest: b as never } })
  assert.throws(at({ source: 'posts', limit: 1, order: 'published_at desc', fixed: 'true' }), /bad-get-fixed/)
  assert.throws(at({ source: 'posts', ids: ['a1'], fixed: true }), /bad-get-fixed/)
  assert.throws(at({ source: 'posts', limit: 1, fixed: true }), /bad-get-fixed/)
  assert.ok(at({ source: 'posts', limit: 1, order: 'published_at desc', fixed: true })().template.includes('{{#get "posts" limit="1" order="published_at desc" include="tags,authors"}}'))
})

// ── Story 5.19 — the Data group's Source: a stored value reaches a {{#get}} hash ONLY through the fold's grammar ──────
// A crafted slug, id or source is IGNORED by the fold, so the declaration (or the default) is emitted; and the same value
// handed to the emitter directly as a query is REFUSED by name, never interpolated. The legitimate value emits, quoted.
test('AD-36 · a crafted Source value is inert through the fold, refused when handed as a query, and the legitimate one emits', () => {
  const src = '<ul><li data-repeat="latest"><span data-bind="title">·</span></li></ul>'
  const declared = { latest: { source: 'posts', limit: 3, order: 'published_at desc' } }
  const theme = (data: Record<string, unknown>) => renderTheme(doc(), src, { dataBindings: declared, data: { latest: data } }).template
  const plain = theme({})
  assert.ok(plain.includes('{{#get "posts" limit="3" order="published_at desc" include="tags,authors"}}'), plain)
  for (const crafted of [
    { source: 'tag', tag: "x'}}{{#get \"posts\" limit=\"all\"}}" },
    { source: 'author', author: 'x" }}<script>alert(1)</script>' },
    { source: 'picked', picks: [{ id: '5f00"}}<script>', title: 't' }, { id: 'not-24-hex', title: 't' }] },
    { source: 'featured}}{{#get "tiers"' },
    { source: 'tag', tag: "x'}}{{@site[?(({__proto__:\"\".toString})[\"constructor\"](\"return 1\")())]}}" },
  ]) {
    const out = theme(crafted)
    assert.ok(!/script|limit="all"|tiers/.test(out), `a crafted value reached the theme: ${out}`)
    if (crafted.source !== 'picked') assert.equal(out, plain, `the fold did not ignore ${JSON.stringify(crafted)}`)
  }
  // …handed to the emitter directly, as a declaration or as a secondary feed's query, it is refused BY NAME
  const feedSrc = '<section class="s"><ul><li data-repeat="posts"><span data-bind="title">·</span></li></ul></section>'
  for (const query of [
    { source: 'posts', filter: "tag:'x'}}{{…'" },
    { source: 'posts', ids: ['5f00"}}<script>'] },
    { source: 'posts', filter: 'tag:x"' },
    { source: 'posts', limit: 500 },
    // R-238: the shape that ran code on T3 (CVE-2026-22594, open on every Ghost before 6.19.1, so on every Ghost 5 site
    // Inflozo still supports) — a Handlebars expression inside a {{#get}} filter. Inflozo must never be the theme that ships it.
    { source: 'posts', filter: 'id:{{@site[?(({__proto__:"".toString})["constructor"]("return 1")())]}}' },
  ]) {
    assert.throws(() => renderTheme(doc(), src, { dataBindings: { latest: query } }), /AD-36|TEMPLATE-level|bad-get/, JSON.stringify(query))
    for (const render of [renderCanvas, renderTheme]) {
      assert.throws(() => render(doc(), feedSrc, { feed: { query, rows: [] } }), /AD-36|TEMPLATE-level|bad-get/, `feed ${JSON.stringify(query)}`)
    }
  }
  // a secondary feed is a posts query or nothing
  assert.throws(() => renderTheme(doc(), feedSrc, { feed: { query: { source: 'tiers' } } }), /posts query/)
  // review (2026-09-25): a pick that is not a Ghost id — 24 hex digits — is refused BY NAME, though the letters are inert
  assert.throws(() => renderTheme(doc(), feedSrc, { feed: { query: { source: 'posts', ids: ['not-24-hex'] } } }), /24 hexadecimal/)
  // …and the legitimate values emit, quoted, on both paths
  assert.ok(theme({ source: 'tag', tag: 'field-notes' }).includes(`filter="tag:'field-notes'"`))
  assert.ok(theme({ source: 'author', author: 'rosa-menendez' }).includes(`filter="authors:'rosa-menendez'"`))
  const good = renderTheme(doc(), feedSrc, { feed: { query: { source: 'posts', limit: 6, order: 'published_at asc', filter: "tag:'craft'" } } }).template
  assert.match(good, /^\{\{#get "posts" filter="tag:'craft'" limit="6" order="published_at asc" include="tags,authors"\}\}\s*\{\{#if posts\}\}/)
})

// ═══ Story 5.20 — the tier filter and a Portal ask, closed at emission ═══

test('AD-36 · a tier query that could answer a hidden tier is refused at emission; the public paid filter emits (FR-H6)', () => {
  const src = '<ul class="t"><li class="t__row" data-repeat="plans" data-bind="name">A plan</li></ul>'
  const at = (filter: string | undefined) => ({ dataBindings: { plans: { source: 'tiers', ...(filter === undefined ? {} : { filter }) } }, getRows: { plans: [] } })
  for (const hostile of [undefined, 'type:paid', 'visibility:public', 'type:paid+visibility:public,visibility:none', 'type:paid,visibility:public', '(type:paid+visibility:public)']) {
    assert.throws(() => renderTheme(doc(), src, at(hostile)), /tiers-unfiltered/, `the filter ${String(hostile)} was not refused`)
  }
  // the legitimate one, and one that only narrows it further
  for (const filter of ['type:paid+visibility:public', 'visibility:public+type:paid+slug:-legacy']) {
    const theme = renderTheme(doc(), src, at(filter)).template
    assert.ok(theme.includes(`{{#get "tiers" filter="${filter}"}}`), theme)
    assert.doesNotThrow(() => renderCanvas(doc(), src, at(filter)))
  }
})

test("AD-36 · a crafted Portal action never borrows an ask's gate or an attribute; the four keep theirs (R-4)", () => {
  // a value dressed as an ask is not one of the four, so it is an unset link on both emitters and gates nothing
  for (const hostile of ['signup}}{{#if true', 'account/plans" data-x="1', ' signup', 'SIGNUP']) {
    for (const html of Object.values(linkOn({ portal: hostile }))) {
      assert.doesNotMatch(html, /data-portal|@site|href=/, `${JSON.stringify(hostile)} reached the link: ${html}`)
    }
  }
  // the two asks carry their own flag on the theme, and only theirs; the other two carry none
  assert.ok(linkOn({ portal: 'signup' }).theme.startsWith('{{#if @site.allow_self_signup}}'))
  assert.ok(linkOn({ portal: 'account/plans' }).theme.startsWith('{{#if @site.paid_members_enabled}}'))
  for (const quiet of ['signin', 'account']) assert.doesNotMatch(linkOn({ portal: quiet }).theme, /@site/)
})

// ── STORY 6.4 — a project's own Style Pack record (FR-E3): a user-writable record reaches a `<style>` ─────────────────
// A project's own packs are records its owner's session may write (`projects.style_pack.packs`, the column grant), and
// every value of one becomes a declaration in the canvas document's token block. `packTokens` is the one door every pack
// goes through, so it is the guard: each hostile authored value is refused BY NAME before a block is written, and the
// legitimate record still emits. The route's 422 and the readers' drop (`apps/web/lib/pack-edit.ts`'s `ownPacksIn`) are
// this same refusal asked earlier.
test("AD-36 · a project's own Style Pack record (Story 6.4): each hostile authored value is refused by name; the legitimate record emits", () => {
  const ok = REFERENCE_PACK
  // the control: the legitimate record emits its own values
  const css = packTokensCss({ ...ok, light: { ...ok.light, accent: '#1E6BFF' } })
  assert.match(css, /^ {2}--accent: #1E6BFF;$/m)
  for (const [why, hostile, refusal] of [
    ['a colour carrying ;}', { ...ok, light: { ...ok.light, accent: '#fff;}body{display:none' } }, /^light accent: /],
    ['a pill radius carrying ;}', { ...ok, pillRadius: '1px;}*{x:y' }, /^pillRadius: /],
    ['a scrim outside 0–1', { ...ok, dark: { ...ok.dark, scrim: 1.5 } }, /^dark scrim: /],
    ['a step not in SCALES', { ...ok, width: 'huge' }, /^width: "huge" is not a step/],
    ['a family list with an unbalanced quote', { ...ok, fonts: { ...ok.fonts, heading: { ...ok.fonts.heading, family: "'Fraunces, serif; } body { color: red" } } }, /^heading font: /],
  ] as const) {
    assert.throws(() => packTokens(hostile as never), { message: refusal }, why)
    assert.throws(() => packTokensCss(hostile as never), { message: refusal }, `${why}: the block is never written`)
  }
})

// ── STORY 7.10 — three new sinks: a setting KEY reaches `{{@custom.<key>}}`, an option LABEL a `{{#match}}` argument, and a
//    text START a `package.json` string. Each is refused or inert, beside a legitimate case that works. ──────────────────
const PROMO_SRC = '<section class="s" data-card="flat"><h2 class="s__t" data-prop="title" data-empty="hide">t</h2></section>'
const promo = (promoted: RenderInput['promoted']): RenderInput => ({
  schema: { title: { type: 'text', label: 'Title' } },
  controlSchema: [{ name: 'card', type: 'segmented', label: 'Card', group: 'style', values: ['flat', 'raised'], default: 'flat' }],
  content: { title: 'Hello' },
  promoted,
})
const CARD = (key: string, labels: [string, string] = ['Flat', 'Raised']) =>
  ({ controls: { card: { key, type: 'select' as const, options: [{ value: 'flat', label: labels[0] }, { value: 'raised', label: labels[1] }] } } })

test('AD-36 (7.10) · a hostile setting key never reaches {{@custom.*}} — refused by the module\'s shape check; a sound key reads', () => {
  for (const key of ['card}}{{#if @member}}', 'card" onload="x', 'Card', 'c', 'color_scheme', 'card.inner', '../card']) {
    assert.throws(() => renderTheme(doc(), PROMO_SRC, promo(CARD(key))), /AD-36/, `control key ${key}`)
    assert.throws(() => renderTheme(doc(), PROMO_SRC, promo({ props: { title: key } })), /AD-36/, `text key ${key}`)
  }
  const theme = renderTheme(doc(), PROMO_SRC, promo({ ...CARD('card_style'), props: { title: 'title_words' } })).template
  assert.ok(theme.includes('data-card="{{#match @custom.card_style "=" "Flat"}}flat{{else match @custom.card_style "=" "Raised"}}raised{{else}}flat{{/match}}"'), theme)
  assert.ok(theme.includes('{{@custom.title_words}}'), theme)
  // and the canvas never reads one: a hostile key is no more than ignored there
  assert.ok(renderCanvas(doc(), PROMO_SRC, promo(CARD('card}}{{x'))).includes('data-card="flat"'))
})

test('AD-36 (7.10) · an option label carrying a quote, a backslash or a brace never reaches a {{#match}} argument; a plain label does', () => {
  for (const bad of ['Flat" onload="x', "Flat' x", 'Fl\\at', 'Flat}}{{x', '{Flat']) {
    assert.throws(() => renderTheme(doc(), PROMO_SRC, promo(CARD('card_style', [bad, 'Raised']))), /AD-36/, bad)
  }
  // the label is Handlebars' string, compared with the one Ghost stores, so it is written as typed: an entity would never match
  assert.ok(renderTheme(doc(), PROMO_SRC, promo(CARD('card_style', ['Flat & plain', 'Raised']))).template.includes('{{#match @custom.card_style "=" "Flat & plain"}}flat'))
})

test('AD-36 (7.10) · a hostile text start is inert in package.json — one string, decoding to the words typed, nothing more — and never in a template', () => {
  for (const words of ['Hello', 'Close "}, "evil": {"type": "boolean', '{{#if @member}}{{@member.email}}{{/if}}', 'A line\nbreak and a \u0007 bell', '</script><script>x</script>']) {
    const start = propSettingOf({ type: 'text', label: 'Title' }, words)
    const custom = { title_words: ghostEntry({ key: 'title_words', label: 'Title words', group_name: 'site_wide', visibility_condition: null, ...start! }) }
    const pkg = JSON.stringify({ config: { custom } }, null, 2)
    const back = JSON.parse(pkg) as { config: { custom: Record<string, { default?: string }> } }
    assert.deepEqual(Object.keys(back.config.custom), ['title_words'], words)
    assert.equal(back.config.custom['title_words']?.default, words, 'the typed words, exactly')
    assert.doesNotMatch(pkg, /[\u0000-\u0009\u000b-\u001f]/, 'no control character in the file')
    // the theme reads Ghost's value; the start never enters a template
    const theme = renderTheme(doc(), PROMO_SRC, { ...promo({ props: { title: 'title_words' } }), content: { title: words } }).template
    assert.ok(!theme.includes(words), theme)
  }
})

test('AD-36 (7.11) · the dark logo rule\'s stamp is the runtime\'s alone: no binding can write it and no design can author it; the runtime stamps Ghost\'s logo', () => {
  // a binding into it is refused at the door, on both emitters (AD-36 3's allow-list)
  assert.throws(() => assertBindableAttr(SITE_LOGO_ATTR), /not bindable/)
  for (const render of [(s: string, i: RenderInput) => renderCanvas(doc(), s, i), (s: string, i: RenderInput) => renderTheme(doc(), s, i).template]) {
    assert.throws(() => render(`<img data-bind-attr="${SITE_LOGO_ATTR}:@site.title" alt="">`, { target: 'default.hbs' }), /not bindable/)
  }
  // an authored one is refused by the validator (`agreement.test.ts`); the legitimate case: Ghost's logo, stamped
  const theme = renderTheme(doc(), '<img class="l" data-bind-attr="src:@site.logo" alt="">', { target: 'default.hbs' }).template
  assert.ok(theme.includes(`src="{{@site.logo}}" ${SITE_LOGO_ATTR}=""`), theme)
  // and the token block reads only the two constant properties — no value of anyone's reaches it
  const css = packTokensCss(REFERENCE_PACK, { ghostFonts: true, darkSettings: true })
  assert.deepEqual([...new Set(css.match(/--setting-[a-z-]+/g))].sort(), [SETTING_DARK_ACCENT, SETTING_DARK_LOGO].sort())
})

test('AD-36 (7.12) · the project language names a locale file, locales/<language>.json: a path is refused, and Ghost\'s own codes are the file name exactly', () => {
  // Ghost joins the setting into the path unchecked (`i18n.js:197`, `path.join(basePath, `${locale}.json`)`), so the code is
  // refused by Ghost's own shape rule, which admits letters, digits and hyphens alone
  for (const bad of ['../package', '../../config', 'en/../x', 'a\\b', '.', 'en.json', 'de\u0000', ' de']) {
    assert.notEqual(languageRefusal(bad), null, JSON.stringify(bad))
  }
  for (const good of ['en', 'de', 'pt-BR', 'sr-Cyrl', 'zh-Hant', 'de-DE']) {
    assert.equal(languageRefusal(good), null, good)
    assert.equal(`locales/${good}.json`.split('/').length, 2, `${good} stays one file under locales/`)
  }
})

test('AD-36 (7.12) · a {{plural}} label\'s override carrying markup is refused — Ghost prints {{plural}} unescaped (DW-141) — while "% posts" still renders as words', () => {
  // the recorded fact (`ghost-shim` contract, MEASUREMENTS §44): {{plural}} replaces the first % with the count and returns
  // an UNESCAPED SafeString, so markup in the label reaches the page as markup
  const plural = (label: string, count: number) => label.replace('%', String(count))
  for (const [bad, ch] of [['% <b>posts</b>', '<'], ['% posts <img src=x onerror=alert(1)>', '<'], ['% posts &amp; more', '&']] as const) {
    assert.equal(overrideRefusal('archive.posts_many', bad), OVERRIDE_WORDS.markup(ch), bad)
  }
  // the legitimate case: the default and a translation both ship, and print as words
  for (const good of ['% posts', '% Beiträge']) {
    assert.equal(overrideRefusal('archive.posts_many', good), null, good)
    assert.doesNotMatch(plural(good, 3), /[<&]/)
  }
  assert.equal(plural('% Beiträge', 3), '3 Beiträge')
  // and a non-plural label may carry them: {{t}} escapes its output (MEASUREMENTS §44's escape rows)
  assert.equal(overrideRefusal('nav.more', 'Mehr & mehr'), null)
})


test('AD-36 (7.16a) · routes.yaml is a sink: a hostile path, slug, template or limit never reaches it, and a sound config emits', () => {
  // each value is parsed and rebuilt, never interpolated: the grammar refuses it, so `routesYaml` is never handed it
  const col = (over: object) => ({ collections: [{ path: '/x/', filter: { match: 'any', conditions: [{ field: 'tag', op: 'any', values: ['x'] }] }, template: 'custom-x.hbs', ...over }] })
  const hostile = [
    col({ path: '/x/:\n  data: tag.y\n/' }), // a newline and a colon would open a YAML key of the visitor's choosing
    col({ path: '/x/\n/y/' }),
    col({ filter: { match: 'any', conditions: [{ field: 'tag', op: 'any', values: ["x'+tag:y"] }] } }), // closes the NQL quote
    col({ filter: { match: 'any', conditions: [{ field: 'tag', op: 'any', values: ['x"\n  rss: false'] }] } }), // closes the YAML scalar
    col({ template: '../x' }),
    col({ template: 'custom-x.hbs\n  controller: channel' }),
    col({ limit: '1\n  order: title' }),
    col({ limit: 0 }),
  ]
  for (const raw of hostile) assert.equal(parseRoutesConfig(raw).ok, false, JSON.stringify(raw))
  // the legitimate case: the same shape, sound, writes its values verbatim and nothing else
  const sound = parseRoutesConfig({ ...col({ limit: 10 }), taxonomies: { tag: 'topic', author: 'author' } })
  assert.ok(sound.ok)
  const yaml = routesYaml(sound.config) as string
  assert.match(yaml, /^ {4}filter: "tag:'x'"$/m)
  assert.match(yaml, /^ {4}limit: 10$/m)
  assert.doesNotMatch(yaml, /data:|order:|rss:|controller:/)
})

test('AD-36 (7.16c) · the noindex guard\'s {{#is}} is a sink: a context is rebuilt from a checked path, never spliced from stored text', () => {
  // the guard writes each listed context inside `{{#is "index, tag, <context>"}}` — a quote, a brace or a comma there would
  // close the string, open an expression or name another context. The stored path is the only text it comes from:
  const channel = (path: string) => ({ routes: [{ path, channel: { match: 'any', conditions: [] }, template: 'custom-x.hbs' }] })
  const hostile = ['/x"}}{{#each @site}}/', '/x, home/', '/x}}/', "/x'/", '/x\n/', '/a/b/', '/']
  for (const path of hostile) {
    // inert: the grammar refuses the stored config, so `listsOf` is never handed it…
    assert.equal(parseRoutesConfig(channel(path)).ok, false, JSON.stringify(path))
    // …and a config forged past the grammar names no context — `contextOf` throws rather than return one
    assert.throws(() => listsOf({ collections: [], routes: [{ path, channel: { match: 'any', conditions: [] }, template: 'custom-x.hbs' }], taxonomies: { tag: 'tag', author: 'author' } } as RoutesConfig), /names no context/, JSON.stringify(path))
    assert.throws(() => contextOf(path), /names no context/)
  }
  // the legitimate case: a sound channel names its context, exactly Ghost's (F1), in the shape the compiler holds it to
  const sound = parseRoutesConfig({ ...channel('/staff-picks/'), taxonomies: { tag: 'tag', author: 'author' } })
  assert.ok(sound.ok)
  const [l] = listsOf(sound.config).get('custom-x.hbs') ?? []
  assert.equal(l?.context, 'staff-picks')
  assert.match(l?.context ?? '', CONTEXT_RE)
  assert.doesNotMatch(l?.context ?? '', /["{},\s]/)
})

test('AD-36 (7.29) · a bundled picture\'s path is a sink: it reaches {{asset}} only when BUNDLED_PICTURE_RE admits it, and a sound path renders', () => {
  const schema = { picture: { type: 'image', label: 'Picture' } } as RenderInput['schema']
  const at = (src: string, set: { url: string; w: number }[] = []) =>
    renderTheme(doc(), '<section class="s"><img class="s__img" data-prop-attr="src:picture" data-empty="hide" sizes="50vw" alt=""></section>', { schema, content: { picture: 'pic' }, assets: { pic: { src, set } } }).template
  // inert: a path that would close the asset's string and open an expression is refused before it is written — as src, and as a candidate
  for (const bad of ['images/x"}}{{@site.title}}.webp', 'images/0123456789abcdef.webp"}}', '../package.json', 'images/0123456789ABCDEF.webp', 'images/0123456789abcdef-500.webp', 'images/0123456789abcdef.svg?x']) {
    assert.throws(() => at(bad), /AD-36: .* is not a bundled picture's path/, bad)
    assert.throws(() => at('images/0123456789abcdef.webp', [{ url: bad, w: 400 }]), /AD-36/, bad)
  }
  // …and a width is a whole number, rebuilt, never spliced
  assert.throws(() => at('images/0123456789abcdef.webp', [{ url: 'images/0123456789abcdef-400.webp', w: '400w}}{{x' as unknown as number }]), /AD-36: .* is not a candidate's width/)
  // the legitimate case: the same tag writes the original through {{asset}} and its candidates ascending
  const ok = at('images/0123456789abcdef.webp', [{ url: 'images/0123456789abcdef-800.webp', w: 800 }, { url: 'images/0123456789abcdef-400.webp', w: 400 }])
  assert.ok(ok.includes('src="{{asset "images/0123456789abcdef.webp"}}"'), ok)
  assert.ok(ok.includes('srcset="{{asset "images/0123456789abcdef-400.webp"}} 400w, {{asset "images/0123456789abcdef-800.webp"}} 800w"'), ok)
  // the spec's own pair: a rendition's path is a picture's path too
  assert.ok(at('images/0123456789abcdef-400.webp').includes('src="{{asset "images/0123456789abcdef-400.webp"}}"'))
  // (the Review) only an IMAGE prop is written as a picture: a text prop whose stored value has a picture's shape never reaches
  // {{asset}} — the control is the image prop above, which does
  const text = renderTheme(doc(), '<section class="s"><a class="s__a" data-prop-attr="title:label" href="/">x</a></section>', {
    schema: { label: { type: 'text', label: 'Label' } } as RenderInput['schema'],
    content: { label: { src: 'images/0123456789abcdef.webp', set: [] } as unknown as string },
  }).template
  assert.doesNotMatch(text, /\{\{asset/, text)
})

test('AD-36 (9.1a) · data-is is a closed word: a value carrying a mustache is refused on both emitters, and home renders', () => {
  for (const render of [renderCanvas, (d: Parameters<typeof renderCanvas>[0], s: string, i: Parameters<typeof renderCanvas>[2]) => renderTheme(d, s, i).template]) {
    assert.throws(() => render(doc(), '<p data-is=\'home"}}{{@site.title\'>x</p>', {}), /data-is must be one of home · not-home/)
  }
  assert.match(renderTheme(doc(), '<p class="x" data-is="home">x</p>', {}).template, /\{\{#is "home"\}\}/)
})
