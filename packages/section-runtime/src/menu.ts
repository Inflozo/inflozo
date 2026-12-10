// STORY 9.1a (R-111, DW-150, DW-231) — A HEADER'S MENU, FROM ONE DESCRIPTION.
//
// A design draws its menu with `data-helper="navigation"`. The theme keeps Ghost's `{{navigation}}` there, and the compiler
// writes INFLOZO'S OWN `partials/navigation.hbs` for a theme whose header declares `navigation` (`design.json`) — Ghost's helper renders
// a theme's `navigation` partial in place of its own (`helpers/navigation.js`, `templates.execute('navigation', …)`). The canvas
// never runs Ghost: it draws the markup that partial prints, from the same description. So both emitters read ONE description
// (`menuDescription`), the canvas through `menuNodes`, the theme through `navigationPartial`, and `menu.test.ts` executes the
// partial on Handlebars against the canvas's markup.
//
// Two sources of drop-downs (A1 spec §0·5), and every drop-down a native `<details>` that opens with no script:
//   - AUTHORED IN INFLOZO: children (and their children, two levels) typed in the panel, each keyed by the URL of the Ghost
//     item it hangs under. The compiler writes each parent's `<details>` behind `{{#match url "=" "<that url>"}}`.
//   - FROM GHOST NAVIGATION: a `+` label opens a drop-down and the `-` labels after it are its children, nested on the server
//     with `match` (`~^`), `lookup` and `split` — Ghost 6's helpers. `split` is gscan's v6 spec only, so a theme for a Ghost 5
//     site prints Ghost's flat list as it stands (the export's own sentence for that case). A `-` run with no `+` before it
//     hangs under the item before it, as if that item were a `+`; a `-` FIRST item is a plain item.
//
// The facts are MEASUREMENTS §100 (`tools/probe/record-navigation-partial.py`, T1, Ghost 6.58.0).

import type { Link, NavDeclaration } from '@inflozo/library'
import { ghostUrl, linkState, navigationItems, navSlug, textValue } from '@inflozo/ghost-shim'
import { escapeUserText, linkAttributes, plainText } from './marks.ts'

/** Nav children's two values (P0·5's Data row): authored in Inflozo, or read from Ghost's `+`/`-` prefixes. */
export const NAV_SOURCES = ['authored', 'ghost'] as const
export type NavSource = (typeof NAV_SOURCES)[number]

/** Where an instance stores its Nav children choice: `data.navigation.children`. `navigation` is no `{{#get}}` key — a get's
 *  key may not be a source name — so the two never meet. */
export const NAV_DATA_KEY = 'navigation'
export const NAV_SOURCE_FIELD = 'children'

/** A Ghost item's URL as a parent key: the stored URL Ghost hands its partial, written into a Handlebars string in the theme,
 *  so it is held to a grammar with no quote, brace, backslash, angle bracket or whitespace (AD-36). A key outside it is never
 *  drawn, on either emitter, and its children stay stored. */
export const NAV_PARENT_RE = /^(?:#|\/[^\s"'{}\\<>`]{0,500}|https?:\/\/[^\s"'{}\\<>`]{1,500})$/

/** Two levels and no third (A1 spec §0·10): a child, and its own group of grandchildren. */
export type MenuLeaf = { label: string; attrs: Readonly<Record<string, string>> }
export type MenuChild = MenuLeaf & { children: readonly MenuLeaf[] }

export type MenuDescription = {
  source: NavSource
  /** the authored children by parent URL, in authored order — drawn only while `source` is `authored` */
  byParent: ReadonlyMap<string, readonly MenuChild[]>
}

const read = (o: unknown, k: string): unknown =>
  typeof o === 'object' && o !== null && Object.prototype.hasOwnProperty.call(o, k) ? (o as Record<string, unknown>)[k] : undefined

/** One authored link: words and a destination. An unset link, or a destination other than an `href` (a nav child is a page),
 *  is not drawn — FR-F8's unset link. Its words are plain text, inert in both emitters. */
function leafOf(raw: unknown): MenuLeaf | null {
  const label = plainText(read(raw, 'label')).trim()
  const attrs = linkAttributes(read(raw, 'url') as Link | string | undefined)
  if (label === '' || typeof attrs['href'] !== 'string' || attrs['data-portal'] !== undefined || attrs['data-ghost-search'] !== undefined) return null
  return { label, attrs }
}

/** The menu an instance describes, or `null` for a design that declares no `navigation` — which keeps Ghost's own
 *  `{{navigation}}` markup on both emitters, exactly as before this story. */
export function menuDescription(input: {
  content?: Readonly<Record<string, unknown>>
  data?: Readonly<Record<string, unknown>>
  navigation?: NavDeclaration
}): MenuDescription | null {
  const declared = input.navigation
  if (declared === undefined) return null
  const stored = read(read(input.data, NAV_DATA_KEY), NAV_SOURCE_FIELD)
  const source: NavSource = stored === 'ghost' ? 'ghost' : 'authored'
  const byParent = new Map<string, MenuChild[]>()
  const list = read(input.content, declared.children)
  for (const raw of Array.isArray(list) ? list : []) {
    const parent = textValue(read(raw, 'parent'))
    if (!NAV_PARENT_RE.test(parent)) continue
    const leaf = leafOf(raw)
    if (leaf === null) continue
    const grand = read(raw, 'children')
    const children = (Array.isArray(grand) ? grand : []).map(leafOf).filter((g): g is MenuLeaf => g !== null)
    byParent.set(parent, [...(byParent.get(parent) ?? []), { ...leaf, children }])
  }
  return { source, byParent }
}

// ─── the canvas ───────────────────────────────────────────────────────────────

export type MenuNode =
  | { kind: 'link'; className: string; href: string; label: string }
  | { kind: 'group'; className: string; label: string; children: readonly MenuNode[] }
  | { kind: 'child'; leaf: MenuLeaf; children: readonly MenuLeaf[] }

/** `split label separator=c` joined back with `c` — Ghost's `split` drops empty pieces, so `-Long--form` reads `Long-form`. */
const stripped = (label: string, c: string): string => label.split(c).filter((p) => p !== '').join(c)

/** The menu the partial prints for these Ghost items, as nodes. `major` is the connected site's: a Ghost 5 site has no `split`,
 *  so its prefix source prints the flat list. The classes are Ghost's `link_class`, `nav-current-parent` included (DW-231). */
export function menuNodes(
  items: readonly { label?: unknown; url?: unknown }[],
  desc: MenuDescription,
  opts: { currentUrl?: string; siteUrl?: string; major?: '5' | '6' } = {},
): MenuNode[] {
  const ghost = navigationItems(items.map((i) => ({ label: i.label, url: i.url })), { currentUrl: opts.currentUrl, siteUrl: opts.siteUrl })
    .map((n, i) => ({ ...n, className: classOf(items[i]?.label, items[i]?.url, opts) }))
  const plain = (n: (typeof ghost)[number]): MenuNode => ({ kind: 'link', className: n.className, href: n.url, label: n.label })
  if (desc.source === 'authored') {
    return ghost.map((n, i) => {
      const children = desc.byParent.get(textValue(items[i]?.url))
      return children === undefined || children.length === 0
        ? plain(n)
        : { kind: 'group', className: n.className, label: n.label, children: children.map((c) => ({ kind: 'child', leaf: c, children: c.children })) }
    })
  }
  if (opts.major !== '6') return ghost.map(plain)
  const out: MenuNode[] = []
  let open: { kind: 'group'; className: string; label: string; children: MenuNode[] } | null = null
  ghost.forEach((n, i) => {
    const next = ghost[i + 1]
    const nextChild = next !== undefined && next.label.startsWith('-')
    if (n.label.startsWith('+')) {
      open = { kind: 'group', className: n.className, label: stripped(n.label, '+'), children: [] }
      out.push(open)
    } else if (n.label.startsWith('-') && i > 0 && open !== null) {
      open.children.push({ kind: 'link', className: n.className, href: n.url, label: stripped(n.label, '-') })
    } else if (nextChild) {
      open = { kind: 'group', className: n.className, label: n.label, children: [] }
      out.push(open)
    } else {
      out.push(plain(n))
    }
    if (!nextChild) open = null
  })
  return out
}

/** `{{link_class for=(url) class=(concat "nav-" slug)}}` for one item (the shim's `linkState`, Ghost's rules and quirk). */
function classOf(label: unknown, url: unknown, opts: { currentUrl?: string; siteUrl?: string }): string {
  const state = linkState(ghostUrl(url), opts.currentUrl, (opts.siteUrl ?? '').replace(/\/+$/, ''))
  return `nav-${navSlug(label)}${state === 'current' ? ' nav-current' : state === 'parent' ? ' nav-current-parent' : ''}`
}

/** The minimum a document must offer to build the menu — the runtime's `RuntimeDocument` and a jsdom document both do. */
type Doc = { createElement(tag: string): El; createTextNode(text: string): unknown }
type El = { setAttribute(k: string, v: string): void; append(...n: unknown[]): void }

/** The page's own item: the one `link_class` marks `nav-current` — so the attribute names exactly what the underline marks. */
const current = (className: string): boolean => className.split(' ').includes('nav-current')

/** The nodes as the partial's markup: `<ul class="nav">`, or nothing for an empty navigation — Ghost's helper prints nothing
 *  when the site has no items (`helpers/navigation.js`). Every Ghost value and every authored word is a TEXT NODE (NFR-3). */
export function menuDom(doc: Doc, nodes: readonly MenuNode[]): El | null {
  if (nodes.length === 0) return null
  const el = (tag: string, attrs: Readonly<Record<string, string>> = {}, ...kids: unknown[]): El => {
    const e = doc.createElement(tag)
    for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v)
    e.append(...kids)
    return e
  }
  const text = (s: string) => doc.createTextNode(s)
  const leaf = (l: MenuLeaf): El => el('li', {}, el('a', l.attrs, text(l.label)))
  const node = (n: MenuNode): El => {
    if (n.kind === 'link') return el('li', { class: n.className }, el('a', { href: n.href, ...(current(n.className) ? { 'aria-current': 'page' } : {}) }, text(n.label)))
    if (n.kind === 'child') {
      const li = leaf(n.leaf)
      if (n.children.length > 0) li.append(el('ul', {}, ...n.children.map(leaf)))
      return li
    }
    return el('li', { class: n.className }, el('details', {}, el('summary', {}, text(n.label)), el('ul', {}, ...n.children.map(node))))
  }
  return el('ul', { class: 'nav' }, ...nodes.map(node))
}

// ─── the theme ────────────────────────────────────────────────────────────────

/** Ghost's own `helpers/tpl/navigation.hbs`, byte for byte — identical in 6.58.0 and 5.130.6. Both majors' helper runs this ONE
 *  template for `{{navigation}}` and `{{navigation type="secondary"}}`, merging `isSecondary` into its context; so Inflozo's
 *  partial, which replaces it, prints exactly this for the secondary menu (A3's footers, a later A1 design). */
const GHOST_DEFAULT = '<ul class="nav">\n    {{#foreach navigation}}\n    <li class="{{link_class for=(url) class=(concat "nav-" slug)}}"><a href="{{url absolute="true"}}">{{label}}</a></li>\n    {{/foreach}}\n</ul>\n'
/** A link of Inflozo's menu: Ghost's own `<a>`, and `aria-current="page"` on the item `link_class` marks `nav-current` — the
 *  current page, beside its underline (A1-13's accessibility frame). `match` reads the SafeString `link_class` returns as its
 *  words (`helpers/match.js`); with no `class=` it prints `nav-current`, `nav-current-parent` or nothing. */
const A_OPEN = '<a href="{{url absolute="true"}}"{{#match (link_class for=(url)) "nav-current"}} aria-current="page"{{/match}}>'
/** Ghost's `<li>` for a navigation item (`helpers/tpl/navigation.hbs`), with that `<a>`. */
const GHOST_LI = `<li class="{{link_class for=(url) class=(concat "nav-" slug)}}">${A_OPEN}{{label}}</a></li>`
const LI_OPEN = '<li class="{{link_class for=(url) class=(concat "nav-" slug)}}">'
/** The next item's label: `@number` is this item's 1-based position, so it indexes the next one; past the end `lookup` answers
 *  undefined, and `match` reads undefined as no match. */
const NEXT = '(lookup (lookup ../navigation @number) "label")'
const CLOSE_UNLESS_NEXT_IS_CHILD = `{{#match ${NEXT} "~^" "-"}}{{else}}</ul></details></li>{{/match}}`
/** A label with its prefix character dropped, ESCAPED: `split`'s pieces are printed one by one with `{{this}}`, never through
 *  `concat`, whose SafeString would print a label's markup raw (AD-36). */
const strippedHbs = (c: string): string => `{{#split label separator="${c}"}}{{#foreach this}}{{#if @first}}{{else}}${c}{{/if}}{{this}}{{/foreach}}{{/split}}`

/** Where an authored word or address goes into the partial's text. The compiler hands its shared `UserText`'s door, so the
 *  words are markers until the last pass over every file (R2-5) and V1's check tells them from typed English; alone, the
 *  partial writes them escaped in place (`escapeUserText`, AD-5). */
export type UserTextDoor = (value: string, sink: 'text' | 'attribute') => string
const inPlace: UserTextDoor = (value) => escapeUserText(value)

/** `partials/navigation.hbs` for this description and Ghost major. Every authored word goes through `escapeUserText` (AD-5),
 *  every parent key passed `NAV_PARENT_RE` before it reached a Handlebars string, and Ghost's own words print through
 *  `{{label}}`, escaped. */
export function navigationPartial(desc: MenuDescription, major: '5' | '6', put: UserTextDoor = inPlace): string {
  const attrText = (attrs: Readonly<Record<string, string>>): string =>
    Object.entries(attrs).map(([k, v]) => ` ${k}="${put(v, 'attribute')}"`).join('')
  const leafHbs = (l: MenuLeaf): string => `<li><a${attrText(l.attrs)}>${put(l.label, 'text')}</a>`
  const childHbs = (c: MenuChild): string =>
    `${leafHbs(c)}${c.children.length === 0 ? '' : `<ul>${c.children.map((g) => `${leafHbs(g)}</li>`).join('')}</ul>`}</li>`
  // the secondary menu is Ghost's own, as it was before this partial existed (`isSecondary`, merged by both majors' helper)
  const lines: string[] = ['{{#if isSecondary}}', GHOST_DEFAULT.trimEnd(), '{{else}}', '<ul class="nav">', '  {{#foreach navigation}}']
  if (desc.source === 'authored') {
    const groups = [...desc.byParent].filter(([, children]) => children.length > 0)
    if (groups.length === 0) {
      lines.push(`    ${GHOST_LI}`)
    } else {
      groups.forEach(([parent, children], i) => {
        lines.push(`    {{${i === 0 ? '#' : 'else '}match url "=" "${parent}"}}`)
        lines.push(`      ${LI_OPEN}<details><summary>{{label}}</summary><ul>${children.map(childHbs).join('')}</ul></details></li>`)
      })
      lines.push('    {{else}}', `      ${GHOST_LI}`, '    {{/match}}')
    }
  } else if (major === '6') {
    // a plain item opens a group when the next item is a `-` child — so does a `-` FIRST item, which has nothing to hang under
    const plainOrOpen = (at: string) => [
      `${at}{{#match ${NEXT} "~^" "-"}}`,
      `${at}  ${LI_OPEN}<details><summary>{{label}}</summary><ul>`,
      `${at}{{else}}`,
      `${at}  ${GHOST_LI}`,
      `${at}{{/match}}`,
    ]
    lines.push(
      '    {{#match label "~^" "+"}}',
      `      ${LI_OPEN}<details><summary>${strippedHbs('+')}</summary><ul>${CLOSE_UNLESS_NEXT_IS_CHILD}`,
      '    {{else match label "~^" "-"}}',
      '      {{#if @first}}',
      ...plainOrOpen('        '),
      '      {{else}}',
      `        ${LI_OPEN}${A_OPEN}${strippedHbs('-')}</a></li>${CLOSE_UNLESS_NEXT_IS_CHILD}`,
      '      {{/if}}',
      '    {{else}}',
      ...plainOrOpen('      '),
      '    {{/match}}',
    )
  } else {
    lines.push(`    ${GHOST_LI}`)
  }
  lines.push('  {{/foreach}}', '</ul>', '{{/if}}')
  return `${lines.join('\n')}\n`
}
