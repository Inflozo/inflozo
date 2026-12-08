// Story 7.34 — THE CANVAS HALF: one page as the editor's canvas draws it, from T1's own content. Every step is the function the
// editor's `paint()` calls, in its order — `stackOf`, `queriesFor`, `sitePage`, `renderSection` — over the project the theme is
// compiled from. Nothing here knows how a section is drawn.

import { createRequire } from 'node:module'
import { join } from 'node:path'
import { REPO } from '../matrix/cases.mjs'

const at = (path) => import(join(REPO, path))
const rt = await at('packages/section-runtime/src/index.ts')
const { orbitWeekly, NONE_LISTED } = await at('packages/library/src/index.ts')
const { iconDrawing } = await at('packages/library/src/icons.ts')
const { canvasAssets, ownImages, renderSection, rowsFor, sitePage } = await at('apps/web/lib/canvas.ts')
const { CANVASES, fileOf, fileOfKey, isRouteCanvas, pageTwoOfCanvas, routeCanvasOf, SITE, templateKeyOf } = await at('apps/web/lib/editor.ts')
const { pageFileOf, stackOf } = await at('apps/web/lib/page-two.ts')
const { liveStore } = await at('apps/web/lib/live-client.ts')
const { queriesFor } = await at('apps/web/lib/preflight.ts')
const { JSDOM } = createRequire(join(REPO, 'packages/section-runtime/package.json'))('jsdom')

/** The project's docs by key, as the editor opens them: the stored ones, an untouched canvas on its Synthesis Default, each feed
 *  designated (`read.ts`, whose own copy of these lines is server code no tool can import). */
export function docsOf({ templates, pageTwo }, find, listed = NONE_LISTED) {
  const docs = { [SITE.key]: templates[SITE.file] ?? { schemaVersion: 1, instances: [] } }
  for (const canvas of [...Object.keys(CANVASES), ...Object.keys(templates).map(routeCanvasOf).filter(Boolean)]) {
    const file = fileOf(canvas)
    if (templates[file] !== undefined) docs[templateKeyOf(canvas)] = templates[file]
    else if (!isRouteCanvas(canvas) && rt.isSynthesizable(file)) docs[templateKeyOf(canvas)] = { schemaVersion: 1, instances: rt.synthesize(file, find).instances }
    const two = pageTwoOfCanvas(canvas)
    if (two !== undefined && pageTwo[file] !== undefined) docs[two.key] = pageTwo[file]
  }
  return Object.fromEntries(Object.entries(docs).map(([key, doc]) => [key, rt.designate(doc, fileOfKey(key), find, undefined, listed)]))
}

/** T1 read as the editor reads a customer's site. One per design: a store stops at the editor's ceiling of reads a session. */
export const readsOf = (origin, key) => liveStore(origin, key, Date.now, (html) => new JSDOM(html).window.document.body.textContent ?? '')

/**
 * ONE PAGE'S SECTIONS, as markup for `#canvas`. `subject` is the post, page, tag or author T1's page is about; `pictures` the rows
 * the theme was compiled with; `lists` and `listed` the routes' (none: Ghost's own lists).
 */
export async function drawn({ docs, find, reads, page: { canvas, page }, subject, member, perPage, pictures, lists, listed = NONE_LISTED }) {
  const pageFile = pageFileOf(canvas, page)
  const stack = stackOf(docs, canvas, page, find)
  const queries = stack.map((i) => queriesFor(find(i.designId), i, i.target, perPage, listed))
  const look = () => sitePage(reads.peek, {
    file: fileOf(canvas), stored: subject === undefined ? undefined : { ...subject, source: 'site' }, page, pageFile,
    targets: [...new Set([pageFile, ...stack.map((i) => i.target)])],
    queries: Object.fromEntries(queries.map((q, n) => [n, q])), perPage, lists, visitor: member,
  })
  let view = look()
  for (let round = 0; 'need' in view; round++) {
    if (round === 8 || reads.reading().stopped !== null) throw new Error(`the canvas could not read T1 (${reads.reading().stopped ?? 'it never had every read'})`)
    await reads.ensure(view.need)
    view = look()
  }
  if ('nothing' in view) throw new Error(`T1 has no ${view.nothing} to draw`)
  const live = view.ready
  if (subject !== undefined && live.subject?.slug !== subject.slug) throw new Error(`the canvas drew ${live.subject?.slug} where T1's page is ${subject.slug}`)
  const { currentUrl, pagination } = live.contexts[pageFile].site
  const doc = new JSDOM('<body></body>').window.document
  const assets = canvasAssets([], ownImages(Object.entries(pictures).map(([id, row]) => ({ id, ...row }))))
  return stack.map((i, n) => renderSection(doc, find(i.designId), i, {
    target: i.target, rows: live.rows[n], feed: page === 2 ? 'second' : 'first', url: currentUrl, page: page === 2 ? pagination?.page : undefined,
    member, visitor: member, visibility: i.memberVisibility, assets, icons: iconDrawing, subject: orbitWeekly.resolveSubject(fileOf(canvas)).subject,
    perPage, lists, listed, live: { context: live.contexts[i.target], rows: live.rows[n] },
    secondary: queries[n][rt.FEED_KEY] === undefined ? undefined : { query: queries[n][rt.FEED_KEY], rows: rowsFor(queries[n][rt.FEED_KEY], live.rows[n]?.[rt.FEED_KEY]) },
  })).join('')
}
