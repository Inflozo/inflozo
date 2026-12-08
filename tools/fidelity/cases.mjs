// Story 7.34 — THE FIDELITY LANE'S DERIVATIONS, pure: what a run compares, which designs are tonight's, and whether an approval
// still stands. No request, no file, no clock (the date is handed in). The spec, T1's door and the tests read these.

import { createHash } from 'node:crypto'
import { join } from 'node:path'
import { MODES, REPO, VIEWPORTS } from '../matrix/cases.mjs'

const { ROUTE_TEMPLATE_TARGET } = await import(join(REPO, 'packages/library/src/index.ts'))
const { CUSTOM, LISTED_BY } = await import(join(REPO, 'tools/synthetic-project.mjs'))
const { isFeed } = await import(join(REPO, 'packages/section-runtime/src/index.ts'))

// ── the pages ────────────────────────────────────────────────────────────────────────────────────────────────

/** A page Ghost does not have: its own 404 draws `error.hbs`. */
const NOWHERE = '/inflozo-fidelity-no-such-page/'
/** The collection `pnpm fidelity routes` lists the Routes Manager template by; its context is the one the project compiles with. */
export const COLLECTION = `/${LISTED_BY}/`

/**
 * A TARGET'S PAGES ON T1 (the spec's table): the editor's `canvas`, which `page` of it, and its address from what T1 holds (`found`;
 * undefined where it has none). It grows with the category that first needs a row — a design with no page FAILS.
 * A25, A32 and A33 are Stories 10.83's, 10.107's and 10.110's.
 */
function pagesAt(target, feed) {
  const archive = (kind) => [
    { name: kind, canvas: kind, page: 1, path: (found) => found[kind]?.path },
    ...(feed ? [{ name: `${kind}-page-2`, canvas: kind, page: 2, path: (found) => found[kind] && `${found[kind].path}page/2/` }] : []),
  ]
  switch (target) {
    case 'default.hbs':
    case 'home.hbs': return [{ name: 'home', canvas: 'home', page: 1, path: () => '/' }]
    case 'index.hbs': return [{ name: 'home-page-2', canvas: 'home', page: 2, path: () => '/page/2/' }]
    case 'tag.hbs': return archive('tag')
    case 'author.hbs': return archive('author')
    case 'post.hbs': return [{ name: 'post', canvas: 'post', page: 1, path: (found) => found.post?.path }]
    case 'page.hbs': return [{ name: 'page', canvas: 'page', page: 1, path: (found) => found.page?.path }]
    case 'error.hbs': return [{ name: 'error', canvas: 'error', page: 1, path: () => NOWHERE }]
    default: return []
  }
}

/** Every page the design is compared on, its targets in order and each page once. `routes`: the Routes Manager's alone — the
 *  listed template, and Home under the collection. */
export function pagesOf(entry, found, { routes = false } = {}) {
  const at = routes
    ? (entry.compileTarget.includes(ROUTE_TEMPLATE_TARGET) ? [{ name: 'collection', canvas: CUSTOM.replace(/\.hbs$/, ''), page: 1, path: () => COLLECTION }, ...(entry.compileTarget.includes('home.hbs') ? pagesAt('home.hbs').map((p) => ({ ...p, name: 'home-routed' })) : [])] : [])
    : entry.compileTarget.flatMap((t) => pagesAt(t, isFeed(entry)))
  return at.map((p) => ({ ...p, path: p.path(found) })).filter((p, i, all) => p.path !== undefined && all.findIndex((q) => q.name === p.name) === i)
}

/** Does it draw one thing for a visitor and another for a member? */
export const gates = (entry) => /\bdata-members=/.test(entry.html)

/** The matrix's three plain widths; its zoom and reduced-motion cases ask nothing of Ghost. */
export const WIDTHS = VIEWPORTS.filter((v) => v.name === String(v.width))
const PLAIN = { viewport: WIDTHS[0], mode: MODES[0] }

/** A design's cases: its first page at every width in both modes, its other pages at 1440 light, and — where it gates by member —
 *  its first page again as a Free and a Paid member, at 1440 light. A case's id is what the sheet prints and `--approve` takes. */
export function casesOf(entry, found, o) {
  const [first, ...rest] = pagesOf(entry, found, o)
  if (first === undefined) return []
  const list = [
    ...WIDTHS.flatMap((viewport) => MODES.map((mode) => ({ page: first, viewport, mode, member: 'anonymous' }))),
    ...rest.map((page) => ({ page, ...PLAIN, member: 'anonymous' })),
    ...(gates(entry) ? ['free', 'paid'].map((member) => ({ page: first, ...PLAIN, member })) : []),
  ]
  return list.map((c) => ({ ...c, id: [entry.id, c.page.name, c.viewport.name, c.mode, ...(c.member === 'anonymous' ? [] : [c.member])].join('/') }))
}

/** Posts per page, low enough that every page 2 exists: below the shortest of the lists compared. */
export const perPageFor = (found) => Math.max(1, Math.min(4, ...[found.posts, found.tag?.posts, found.author?.posts].filter((n) => n !== undefined).map((n) => n - 1)))

// ── tonight's batch ──────────────────────────────────────────────────────────────────────────────────────────

/** RISKY: what a live page is likeliest to draw otherwise, read off the design's own files (PRD §4's list). */
export const risky = (entry) => /position\s*:\s*(?:-webkit-)?(?:sticky|fixed)/.test(entry.css) || gates(entry) || /announcement|koenig/i.test(entry.categoryTitle) || /^edge.rail$/i.test(entry.descriptor.archetype)

/** THE DATE'S DESIGNS. A design's night is one of fourteen, by its own id, and a risky one's is every seventh; a night with fewer
 *  than ten takes the next nights' too. So any thirty nights bring every design up at least twice, HOWEVER THE LIBRARY GROWS
 *  between them: one design's night never depends on the others. Nothing is stored, and a night GitHub drops comes round again
 *  in a fortnight. A night is noon to noon, UTC: GitHub has begun one ten hours late. */
export function tonight(entries, date) {
  const night = Math.floor(date.getTime() / 86_400_000 - 0.5) % 14
  const own = (id) => createHash('sha256').update(id).digest().readUInt32BE() % 14
  const turns = entries.flatMap((e) => (risky(e) ? [0, 7] : [0]).map((week) => ({ id: e.id, ahead: (own(e.id) + week - night + 14) % 14 })))
  const ids = new Set()
  for (const { id, ahead } of turns.toSorted((a, b) => a.ahead - b.ahead)) if (ahead === 0 || ids.size < 10) ids.add(id)
  return [...ids]
}

// ── the command line ─────────────────────────────────────────────────────────────────────────────────────────

/** What `pnpm fidelity …` asks for: `{ ids, routes, tonight, fixtures }`, or `{ unknown }` — names that are no design or category.
 *  A fixture (`packages/library/fixtures/`) is compared only when named whole. */
export function asked(argv, ids, fixtures = []) {
  const args = argv.map((a) => a.toLowerCase()) // the documents write A17
  const names = args.filter((a) => a !== '--tonight' && a !== 'routes')
  const matches = (a, id) => a === id || a === id.split('/')[0]
  const unknown = names.filter((a) => !ids.some((id) => matches(a, id)) && !fixtures.includes(a))
  return unknown.length > 0 ? { unknown } : {
    routes: args.includes('routes'), tonight: args.includes('--tonight'), fixtures: names.filter((a) => fixtures.includes(a)),
    ids: ids.filter((id) => names.length === 0 || names.some((a) => matches(a, id))),
  }
}

// ── approvals (R-323) ────────────────────────────────────────────────────────────────────────────────────────

/** A design's fingerprint: every file of its folder, by name. */
export function fingerprint(files) {
  const h = createHash('sha256')
  for (const name of Object.keys(files).sort()) h.update(`${name}\0${files[name].length}\0`).update(files[name])
  return h.digest('hex')
}

/** The approval in force for a case, or null: `approved` maps a case to `{ why, date, design }`, and an edited design asks again. */
export const standing = (approved, id, design) => (approved[id]?.design === design ? approved[id] : null)
