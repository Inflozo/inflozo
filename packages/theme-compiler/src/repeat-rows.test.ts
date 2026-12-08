// Story 7.34 (DW-333) — A REPEAT'S ROWS STAND APART ON BOTH SIDES. The theme writes `{{#foreach}}` and its body on lines of
// their own, so Ghost prints whitespace around every row, whatever the design's source wrote there; the canvas must draw the
// same gaps, or inline rows touch in the editor and stand apart on the live site. Rendered by Handlebars 4.7.9 with Ghost's
// own compile option (`preventIndent`, engine.js on both majors), which this package loads for its tests.

import { test } from 'node:test'
import assert from 'node:assert/strict'
import Handlebars from 'handlebars'
import { JSDOM } from 'jsdom'
import { renderCanvas, renderTheme } from '@inflozo/section-runtime'
import type { RenderInput } from '@inflozo/section-runtime'

const doc = () => new JSDOM('<body></body>').window.document

type Row = Record<string, unknown>
type Block = { fn: (ctx: unknown) => string; hash: Record<string, unknown> }

/** The section as Ghost prints it. `{{#foreach}}` joins its rows with nothing; `{{#get}}` runs its block at zero rows too
 *  (MEASUREMENTS §53), and a hand-picked one answers the one post its filter names. Every file ends in a line break, as
 *  the compiler writes it. */
function ghostPrints(src: string, input: RenderInput, rows: readonly Row[]): string {
  const { template, partials } = renderTheme(doc(), src, input)
  const hb = Handlebars.create()
  hb.registerHelper('foreach', (list: unknown, o: Block) =>
    (Array.isArray(list) ? list.slice(0, o.hash.limit === undefined ? undefined : Number(o.hash.limit)).map((r) => o.fn(r)).join('') : ''))
  hb.registerHelper('get', (source: string, o: Block) => {
    const id = /^id:'?([^']+)'?$/.exec(String(o.hash.filter ?? ''))?.[1]
    return o.fn({ [source]: id === undefined ? rows : rows.filter((r) => r.id === id) })
  })
  const files = Object.fromEntries(Object.entries(partials).map(([k, v]) => [k, `${v}\n`]))
  return hb.compile(`${template}\n`, { preventIndent: true })(input.ghost ?? {}, { partials: files })
}

/** What CSS draws under `white-space: normal`, the only kind a design's text has (`white-space-pre`): a run is one space. */
const drawn = (html: string): string => {
  const body = new JSDOM(`<body>${html}</body>`).window.document.body
  return body.innerHTML.replace(/[ \t\n\f\r]+/g, ' ').trim()
}

const POSTS: readonly Row[] = [
  { id: '5f0000000000000000000001', title: 'One', tags: [{ name: 'Essay' }, { name: 'Notes' }] },
  { id: '5f0000000000000000000002', title: 'Two', tags: [] },
  { id: '5f0000000000000000000003', title: 'Three', tags: [{ name: 'Essay' }] },
]
const ITEM = '<a class="i" data-bind="title">t</a>'
const repeat = (source: string, over = ''): string => ITEM.replace('<a ', `<a data-repeat="${source}"${over} `)
const native = (rows: readonly Row[]): RenderInput => ({ ghost: { posts: rows } })

const CASES: { name: string; src: string; input?: (rows: readonly Row[]) => RenderInput }[] = [
  { name: 'on a line of its own', src: `<section><p>\n  ${repeat('posts')}\n</p></section>` },
  { name: 'touching what stands beside it', src: `<section><p><b>Latest</b>${repeat('posts')}<i>more</i></p></section>` },
  { name: 'touching on one side: before', src: `<section><p>\n  <b>Latest</b>${repeat('posts')}\n</p></section>` },
  { name: 'touching on one side: after', src: `<section><p>\n  ${repeat('posts')}<i>more</i>\n</p></section>` },
  { name: 'alone in its parent', src: `<section><p>${repeat('posts')}</p></section>` },
  { name: 'inside a sentence', src: `<section><p>Read ${repeat('posts')} today, or (${repeat('posts')}).</p></section>` },
  { name: 'through a partial', src: `<section><p><b>Latest</b>${repeat('posts', ' data-partial="item"')}<i>more</i></p></section>` },
  { name: 'with a limit', src: `<section><p><b>Latest</b>${repeat('posts', ' data-repeat-limit="2"')}<i>more</i></p></section>` },
  { name: 'nested, the inner one touching', src: '<section><p><span data-repeat="posts"><b data-bind="title">t</b><i data-repeat="tags" data-bind="name">g</i></span></p></section>' },
  {
    name: 'a row its own guard hides',
    src: `<section><p><b>Latest</b>${repeat('posts', ' data-empty="hide"')}<i>more</i></p></section>`,
    input: (rows) => native(rows.map((r, n) => (n === 1 ? { ...r, title: '' } : r))),
  },
  {
    name: 'a {{#get}}',
    src: `<section><p><b>Latest</b>${repeat('latest')}<i>more</i></p></section>`,
    input: (rows) => ({ dataBindings: { latest: { source: 'posts' } }, getRows: { latest: rows } }),
  },
  {
    name: 'a hand-picked {{#get}}',
    src: `<section><p><b>Latest</b>${repeat('picked')}<i>more</i></p></section>`,
    input: (rows) => ({ dataBindings: { picked: { source: 'posts', ids: rows.map((r) => String(r.id)) } }, getRows: { picked: rows } }),
  },
]

test('Story 7.34 (DW-333) — the canvas draws the gaps Ghost prints around a repeat\'s rows: before the first, between two, after the last, nested, and with no row at all', () => {
  for (const { name, src, input = native } of CASES) {
    for (const rows of [POSTS, POSTS.slice(0, 1), []]) {
      const given = input(rows)
      const ghost = drawn(ghostPrints(src, given, rows))
      assert.equal(drawn(renderCanvas(doc(), src, given)), ghost, `${name}, ${rows.length} rows`)
    }
  }
  // the control: Ghost really does print the gaps, where the source wrote none — so a canvas whose rows touch differs
  const [, touching] = CASES
  const src = touching?.src ?? ''
  const ghost = drawn(ghostPrints(src, native(POSTS), POSTS))
  assert.equal(ghost, '<section><p><b>Latest</b> <a class="i">One</a> <a class="i">Two</a> <a class="i">Three</a> <i>more</i></p></section>')
  assert.notEqual(drawn(renderCanvas(doc(), src, native(POSTS)).replace(/>\s+</g, '><')), ghost)
})

test('Story 7.34 (DW-333) — an authored list needs no such gap: its items are baked into the theme touching, as the canvas draws them', () => {
  const schema: RenderInput['schema'] = { tags: { type: 'array', label: 'Tags', item: 'tag' }, 'tags[].name': { type: 'text', label: 'Name' } }
  const input: RenderInput = { schema, content: { tags: [{ name: 'Essay' }, { name: 'Notes' }] } }
  for (const [src, want] of [
    ['<section><p><b>In</b><i data-items="tags" data-prop="tags[].name">g</i><b>.</b></p></section>', '<section><p><b>In</b><i>Essay</i><i>Notes</i><b>.</b></p></section>'],
    ['<section><p>\n  <i data-items="tags" data-prop="tags[].name">g</i>\n</p></section>', '<section><p> <i>Essay</i><i>Notes</i> </p></section>'],
  ] as const) {
    assert.equal(drawn(ghostPrints(src, input, [])), want)
    assert.equal(drawn(renderCanvas(doc(), src, input)), want)
  }
})
