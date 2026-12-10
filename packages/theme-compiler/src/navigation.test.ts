// STORY 9.1a (R-111, DW-231) — the canvas draws exactly what Inflozo's `partials/navigation.hbs` prints.
//
// The partial is EXECUTED here on Handlebars 4.7.9 (Ghost 6's pin) with stand-ins for the five Ghost helpers it calls, each
// transcribed from Ghost's own source (6.54.1 and 6.60.0 agree; T1 runs 6.58.0, recorded in MEASUREMENTS §100 by
// `tools/probe/record-navigation-partial.py` — that recording is the fact, and these stand-ins are its local mirror):
//   foreach     `helpers/foreach.js` — `@index`, `@number` (1-based), `@first`, `@last`
//   match       `helpers/match.js` — `=` and `~^` (`data.startsWith(value)` on two strings, else false); `{{else match}}` chains
//   split       `helpers/split.js` — pieces with the empties dropped; as a block, the list is the block's context
//   link_class  `helpers/link_class.js` → `handlebars/utils.js`' `buildLinkClasses` (the shim's `linkState`)
//   url         a navigation item's own `url`, absolute against the site with `absolute="true"`
// and Ghost's `{{navigation}}` hands the partial `navigation` as `this.navigation` with each item's `slug` (`slugify(label)`).
// Both sides are parsed and serialized by one DOM, whitespace between tags dropped, so the comparison is the markup itself.

import { test } from 'node:test'
import assert from 'node:assert/strict'
import Handlebars from 'handlebars'
import { JSDOM } from 'jsdom'
import { linkState, menuDescription, menuDom, menuNodes, navigationPartial, navSlug } from '@inflozo/section-runtime'
import type { MenuDescription } from '@inflozo/section-runtime'

const SITE = 'https://site.example'
type Item = { label: string; url: string }

function ghost(): typeof Handlebars {
  const hb = Handlebars.create()
  hb.registerHelper('foreach', function (this: unknown, list: unknown, options: Handlebars.HelperOptions) {
    const items = Array.isArray(list) ? list : []
    return items.map((item, i) => options.fn(item, { data: { ...options.data, index: i, number: i + 1, first: i === 0, last: i === items.length - 1 } })).join('')
  })
  hb.registerHelper('match', function (this: unknown, ...raw: unknown[]) {
    const options = raw.pop() as Handlebars.HelperOptions
    // Ghost's `match` turns a SafeString argument back into its string first (`helpers/match.js`), so a subexpression such as
    // `(link_class for=(url))` compares as the words it prints
    const args = raw.map((a) => (a instanceof hb.SafeString ? String(a) : a))
    const [data, op, value] = args.length === 2 ? [args[0], '=', args[1]] : args
    const yes = op === '~^' ? typeof data === 'string' && typeof value === 'string' && data.startsWith(value) : data === value
    return yes ? options.fn(this) : options.inverse(this)
  })
  hb.registerHelper('split', function (this: unknown, str: unknown, options: Handlebars.HelperOptions) {
    const sep = options.hash['separator'] ?? ','
    const parts = typeof str === 'string' && str !== '' ? str.split(sep).filter((p) => p !== '') : []
    return options.fn(parts)
  })
  hb.registerHelper('concat', (...args: unknown[]) => {
    const options = args.pop() as Handlebars.HelperOptions
    return new hb.SafeString(args.flat().join(options.hash['separator'] ?? ''))
  })
  hb.registerHelper('url', function (this: { url: string }, options: Handlebars.HelperOptions) {
    const u = this.url
    return options.hash['absolute'] === 'true' && u.startsWith('/') ? `${SITE}${u}` : u
  })
  hb.registerHelper('link_class', function (options: Handlebars.HelperOptions) {
    const href = String(options.hash['for'] ?? '')
    const state = linkState(href, options.data.root.relativeUrl as string, SITE)
    const classes = String(options.hash['class'] ?? '').split(' ').filter((c) => c !== '')
    if (state === 'current') classes.push('nav-current')
    if (state === 'parent') classes.push('nav-current-parent')
    return new hb.SafeString(classes.join(' '))
  })
  return hb
}

const tidy = (html: string): string => {
  const doc = new JSDOM(`<body>${html.replace(/>\s+</g, '><').trim()}</body>`).window.document
  return doc.body.innerHTML
}

/** What the theme prints: `{{navigation}}` — nothing for an empty list — over the partial this description compiles to.
 *  `isSecondary` is what Ghost's helper merges into the partial's context (`helpers/navigation.js`): true for
 *  `{{navigation type="secondary"}}`, false otherwise. `raw` keeps the bytes as printed. */
function theme(items: readonly Item[], desc: MenuDescription, major: '5' | '6', at: string, o: { isSecondary?: boolean; raw?: boolean; template?: string } = {}): string {
  if (items.length === 0) return ''
  const hb = ghost()
  const out = hb.compile(o.template ?? navigationPartial(desc, major))(
    { navigation: items.map((i) => ({ ...i, slug: navSlug(i.label), current: false })), isSecondary: o.isSecondary ?? false },
    { data: { root: { relativeUrl: at } } },
  )
  return o.raw === true ? out : tidy(out)
}

function canvas(items: readonly Item[], desc: MenuDescription, major: '5' | '6', at: string): string {
  const doc = new JSDOM('<body></body>').window.document
  const ul = menuDom(doc as unknown as Parameters<typeof menuDom>[0], menuNodes(items, desc, { currentUrl: at, siteUrl: SITE, major }))
  return ul === null ? '' : tidy((ul as unknown as { outerHTML: string }).outerHTML)
}

const agree = (items: readonly Item[], desc: MenuDescription, major: '5' | '6', at = '/'): string => {
  const t = theme(items, desc, major, at)
  assert.equal(canvas(items, desc, major, at), t)
  return t
}

const describe = (content: Record<string, unknown>, source?: 'authored' | 'ghost'): MenuDescription =>
  menuDescription({ content, data: source === undefined ? {} : { navigation: { children: source } }, navigation: { children: 'children' } }) as MenuDescription

const NAV: Item[] = [{ label: 'Home', url: '/' }, { label: 'Field Notes', url: '/field-notes/' }, { label: 'About', url: '/about/' }, { label: 'Archive', url: '/archive/' }]

test('authored children: About opens a <details> holding Team, with Alumni indented under it — canvas and theme alike', () => {
  const desc = describe({ children: [{ parent: '/about/', label: 'Team', url: { href: '/team/' }, description: 'Who writes here', children: [{ label: 'Alumni', url: '/alumni/' }] }] })
  for (const major of ['5', '6'] as const) {
    const out = agree(NAV, desc, major)
    assert.match(out, /<li class="nav-about"><details><summary>About<\/summary><ul><li><a href="\/team\/">Team<\/a><ul><li><a href="\/alumni\/">Alumni<\/a><\/li><\/ul><\/li><\/ul><\/details><\/li>/)
    // the description is kept and never drawn on Rail or Centre Nav (A1 spec §20)
    assert.doesNotMatch(out, /Who writes here/)
  }
})

test('a child whose parent has left Ghost\'s navigation is stored and not drawn', () => {
  const desc = describe({ children: [{ parent: '/gone/', label: 'Team', url: '/team/' }] })
  assert.doesNotMatch(agree(NAV, desc, '6'), /Team/)
})

test('Ghost prefixes on Ghost 6: Topics holds Craft and Tooling, no prefix printed', () => {
  const items = [{ label: 'Home', url: '/' }, { label: '+Topics', url: '#' }, { label: '-Craft', url: '/tag/craft/' }, { label: '-Tooling', url: '/tag/tooling/' }, { label: 'About', url: '/about/' }]
  const out = agree(items, describe({}, 'ghost'), '6', '/about/')
  assert.match(out, /<li class="nav-topics"><details><summary>Topics<\/summary><ul><li class="nav-craft"><a href="https:\/\/site\.example\/tag\/craft\/">Craft<\/a><\/li><li class="nav-tooling">/)
  assert.match(out, /<li class="nav-about nav-current"><a/)
  assert.doesNotMatch(out, />[+-]/)
})

test('Ghost prefixes on Ghost 5: the flat list as it stands — no split, so no nesting (A1 spec §0·5)', () => {
  const items = [{ label: '+Topics', url: '#' }, { label: '-Craft', url: '/tag/craft/' }]
  const out = agree(items, describe({}, 'ghost'), '5', '/x/')
  assert.doesNotMatch(out, /details/)
  assert.match(out, />\+Topics</)
  assert.match(out, />-Craft</)
})

test('an orphan - run hangs under the item before it; a - first item is plain; a + with no children is an empty drop-down', () => {
  const items = [{ label: '-Lead', url: '/lead/' }, { label: 'Notes', url: '/notes/' }, { label: '-One', url: '/one/' }, { label: '-Long--form', url: '/long/' }, { label: '+Empty', url: '#' }, { label: 'Last', url: '/last/' }]
  const out = agree(items, describe({}, 'ghost'), '6', '/zzz/')
  assert.match(out, /^<ul class="nav"><li class="nav-lead"><a [^>]+>-Lead<\/a><\/li><li class="nav-notes"><details><summary>Notes<\/summary><ul><li class="nav-one">/)
  assert.match(out, />Long-form</, 'split drops empty pieces')
  assert.match(out, /<details><summary>Empty<\/summary><ul><\/ul><\/details><\/li><li class="nav-last">/)
  // a - first item followed by children opens a group with its own words
  agree([{ label: '-A', url: '/a/' }, { label: '-B', url: '/b/' }], describe({}, 'ghost'), '6')
})

test('a label carrying markup is inert in both emitters — Ghost\'s and an authored one (AD-36)', () => {
  const items = [{ label: '+<img src=x onerror=alert(1)>', url: '#' }, { label: '-<b>x</b>', url: '/x/' }]
  const out = agree(items, describe({}, 'ghost'), '6')
  assert.doesNotMatch(out, /<img|<b>/)
  const authored = describe({ children: [{ parent: '/about/', label: '<script>{{x}}</script>', url: 'javascript:alert(1)' }, { parent: '/about/', label: 'ok', url: '/ok/' }] })
  const a = agree(NAV, authored, '6')
  assert.doesNotMatch(a, /<script|javascript:/)
  assert.match(a, /&lt;script&gt;\{\{x\}\}&lt;\/script&gt;/)
  // the partial's own text carries the braces as entities, so Handlebars never sees a mustache (AD-5)
  assert.match(navigationPartial(authored, '6'), /&#123;&#123;x&#125;&#125;/)
})

test('a parent key outside the grammar never reaches a Handlebars string (AD-36)', () => {
  const desc = describe({ children: [{ parent: '/a/" }}{{evil', label: 'X', url: '/x/' }] })
  assert.equal(desc.byParent.size, 0)
  assert.doesNotMatch(navigationPartial(desc, '6'), /evil/)
})

test('nav-current and nav-current-parent are Ghost\'s link_class, quirk included, on an archive\'s page 2 (DW-231)', () => {
  const items = [{ label: 'Home', url: '/' }, { label: 'Craft', url: '/tag/craft/' }, { label: 'Notes', url: '/notes/' }, { label: 'Hash', url: '#' }]
  const out = agree(items, describe({}, 'authored'), '6', '/tag/craft/page/2/')
  assert.match(out, /<li class="nav-craft nav-current-parent">/)
  assert.match(out, /<li class="nav-home"><a/)
  // the quirk: only the href's last part is compared — `/x/craft/` is a parent of `/tag/craft/2/` too
  assert.equal(linkState('/x/craft/', '/tag/craft/2/'), 'parent')
  // `#` cleans to nothing, so it is current on the home page
  assert.match(agree(items, describe({}, 'authored'), '6', '/'), /<li class="nav-hash nav-current">/)
})

test('an empty navigation prints nothing on either side — Ghost\'s helper no-ops before the partial', () => {
  assert.equal(agree([], describe({ children: [{ parent: '/about/', label: 'T', url: '/t/' }] }), '6'), '')
})

test('the partial uses split only where the theme is for Ghost 6 (gscan\'s v5 spec has no split)', () => {
  assert.doesNotMatch(navigationPartial(describe({}, 'ghost'), '5'), /split/)
  assert.match(navigationPartial(describe({}, 'ghost'), '6'), /\{\{#split label separator="\+"\}\}/)
  assert.doesNotMatch(navigationPartial(describe({}, 'authored'), '6'), /split/)
})

// ── the review's two (9.1a): the secondary menu, and the current page named ─────────────────────────────────────────────

/** Ghost's own `core/frontend/helpers/tpl/navigation.hbs`, byte for byte — identical in 6.58.0 (T1's) and 5.130.6, read from
 *  their npm tarballs on 2026-12-10. Both majors' `helpers/navigation.js` run this ONE template for the primary and the
 *  secondary menu and merge `isSecondary` into its context (`!!(type === 'secondary')`). */
const GHOST_DEFAULT = '<ul class="nav">\n    {{#foreach navigation}}\n    <li class="{{link_class for=(url) class=(concat "nav-" slug)}}"><a href="{{url absolute="true"}}">{{label}}</a></li>\n    {{/foreach}}\n</ul>\n'

test('{{navigation type="secondary"}} prints Ghost\'s own default markup, byte for byte, through Inflozo\'s partial — prefixes kept, no authored children', () => {
  const items = [{ label: '+Topics', url: '#' }, { label: '-Craft', url: '/tag/craft/' }, { label: 'About', url: '/about/' }]
  const authored = describe({ children: [{ parent: '/about/', label: 'Team', url: '/team/' }] })
  for (const [desc, major] of [[describe({}, 'ghost'), '6'], [authored, '6'], [authored, '5'], [describe({}, 'ghost'), '5']] as const) {
    // the control: the primary menu through the same partial is Inflozo's own — nested, or with its authored drop-down
    const primary = theme(items, desc, major, '/about/', { raw: true })
    assert.notEqual(primary, theme(items, desc, major, '/about/', { raw: true, template: GHOST_DEFAULT }), `${desc.source} ${major}: the control — the primary menu is Inflozo's`)
    const secondary = theme(items, desc, major, '/about/', { raw: true, isSecondary: true })
    assert.equal(secondary, theme(items, desc, major, '/about/', { raw: true, isSecondary: true, template: GHOST_DEFAULT }), `${desc.source} ${major}: the secondary menu is Ghost's default, byte for byte`)
    assert.match(secondary, />\+Topics</)
    assert.doesNotMatch(secondary, /details|Team|aria-current/)
  }
})

test('the current page\'s link carries aria-current="page" beside nav-current, on both emitters; no other link does (A1-13\'s accessibility frame)', () => {
  const items = [{ label: 'Home', url: '/' }, { label: '+Topics', url: '#' }, { label: '-Craft', url: '/tag/craft/' }, { label: 'About', url: '/about/' }]
  for (const [desc, major] of [[describe({}, 'ghost'), '6'], [describe({}, 'ghost'), '5'], [describe({ children: [{ parent: '/about/', label: 'Team', url: '/team/' }] }), '6']] as const) {
    const off = agree(items, desc, major, '/nowhere/')
    assert.doesNotMatch(off, /aria-current/, 'the control: on a page no item names, no link is current')
    const out = agree(items, desc, major, '/tag/craft/')
    assert.equal(out.match(/aria-current="page"/g)?.length, 1, `${desc.source} ${major}: one current link`)
    assert.match(out, /<li class="nav-craft nav-current"><a href="https:\/\/site\.example\/tag\/craft\/" aria-current="page">/)
  }
  // a parent (nav-current-parent) is not the page
  assert.doesNotMatch(agree([{ label: 'Craft', url: '/tag/craft/' }], describe({}, 'authored'), '6', '/tag/craft/page/2/'), /aria-current/)
})
