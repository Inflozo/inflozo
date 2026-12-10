// THE SYNTHETIC PROJECT (Story 7.33; a file of its own since Story 7.34): one design's section on the files it targets, every
// content field filled. Two lanes read it and neither spells it again: `pnpm themes` (tools/check-library-themes.mjs) judges the
// theme it compiles to, and `pnpm fidelity` (tools/fidelity/) compares that theme on a real Ghost with the canvas. It runs nothing
// on import. Node 24: it imports the packages' TypeScript.

import { createHash } from 'node:crypto'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const REPO = join(dirname(fileURLToPath(import.meta.url)), '..')
const lib = await import(join(REPO, 'packages/library/src/index.ts'))
const rt = await import(join(REPO, 'packages/section-runtime/src/index.ts'))

/** The one Routes Manager template a design's `custom-{name}.hbs` is compiled as, and the collection that lists it. */
export const CUSTOM = 'custom-synthetic.hbs'
export const LISTED_BY = 'synthetic'

/** What an unset field is filled with, by `PROP_TYPES`' type; an unset list is given its floor of new items, at least one. */
const SAMPLE = { text: 'Sample words', richtext: 'Sample words', url: 'https://example.com/sample/', image: 'synthetic-picture', icon: 'star', date: '2030-01-31' }
const sample = (path, def) => {
  if (!Object.hasOwn(SAMPLE, def.type)) throw new Error(`"${path}" is a ${def.type} field, and this lane has no sample of one (tools/synthetic-project.mjs, SAMPLE)`)
  // one picture per field, so one field's picture is never read as another's
  if (def.type === 'image') return `${SAMPLE.image}-${path}`
  return def.maxChars === undefined ? SAMPLE[def.type] : SAMPLE[def.type].slice(0, def.maxChars)
}
export const unset = (v) => v === undefined || v === '' || (Array.isArray(v) && v.length === 0)
const read = (o, path) => path.split('.').reduce((at, k) => at?.[k], o)
/** A list's item fields, `[path inside an item, its definition]`. */
// Story 9.1a — an item's own fields only: a list inside an item (a menu child's own links) stays as its start, and a field
// deeper than one item is that list's
const itemFields = (entry, list) => Object.entries(entry.contentSchema).filter(([p, d]) => p.startsWith(`${list}[].`) && !p.slice(list.length + 3).includes('[]') && d.type !== 'array').map(([p, d]) => [p.slice(list.length + 3), d])

/** THE DESIGNED STATE: the category's starting content, with every field that has no start filled — an unset picture or link
 *  ships no markup at all, and no check would ever read it. A catalog label keeps the catalog's own words. */
export function filled(entry) {
  let state = { content: rt.defaultContent(entry.contentSchema) }
  const write = (next) => { if (typeof next === 'string') throw new Error(next); state = next }
  for (const [path, def] of Object.entries(entry.contentSchema)) {
    if (path.includes('[]') || def.catalog !== undefined) continue
    if (def.type !== 'array') {
      if (unset(def.default)) write(rt.setContent(entry, state, path, sample(path, def)))
      continue
    }
    const items = () => read(state.content, path) ?? []
    while (items().length < Math.max(1, def.min ?? 1)) write(rt.addItem(entry, state, path))
    for (let i = 0; i < items().length; i++) {
      for (const [at, d] of itemFields(entry, path)) {
        if (d.catalog !== undefined || !unset(read(items()[i], at))) continue
        // Story 9.1a — a menu child hangs under a Ghost item by its URL: the sample's is the site's home, `/`, so the theme's
        // partial carries its drop-down (`menu.ts`)
        const value = entry.navigation?.children === path && at === 'parent' ? '/' : sample(`${path}[].${at}`, d)
        write(rt.setContent(entry, state, `${path}[].${at}`, value, i))
      }
    }
  }
  return state.content
}

/** Every field of `content` a customer fills (no list itself, no catalog label), with its values: one, or one per item. */
export const fieldsIn = (entry, content) => Object.entries(entry.contentSchema).filter(([, d]) => d.type !== 'array' && d.catalog === undefined).map(([path, { type }]) => {
  const [base, at] = path.split('[].')
  const v = read(content, base)
  return { path, type, values: at === undefined ? [v] : (v ?? []).map((item) => read(item, at)) }
})
/** One synthetic `assets` row per picture id (Story 8.1's contract), each with every rendition. */
export const rowsFor = (ids) => Object.fromEntries(ids.map((id) => [id, {
  name: id, mime: 'image/webp', w: 2400, hash: createHash('sha256').update(id).digest('hex'),
  renditions: Object.fromEntries([...rt.RENDITION_KEYS, 'original'].map((k) => [k, `${id}/${k}`])),
}]))

/** The theme file a design's target is compiled as. */
export const fileOf = (target) => (target === lib.ROUTE_TEMPLATE_TARGET ? CUSTOM : target)

/** The design's section on `targets`, one copy per stored `controls`: the project, and where each instance must be placed. */
export function projectOf(entry, content, targets, copies) {
  const templates = {}
  const pageTwo = {}
  const want = []
  for (const target of targets) {
    const file = fileOf(target)
    const doc = rt.parseDoc({ schemaVersion: 1, instances: copies.map((controls, i) => ({
      instanceId: `synthetic-${want.length + i}-x9q`, layerName: 'Synthetic', designId: entry.id, content, controls, data: {}, darkOverrides: {},
    })) }, entry.id)
    // Home's page 2 is `index.hbs`, and it is handed in under its page-1 file
    if (file === 'index.hbs') pageTwo['home.hbs'] = doc
    else templates[file] = doc
    want.push(...doc.instances.map((i) => ({ file, id: i.instanceId })))
  }
  return { templates, pageTwo, want, lists: rt.isFeed(entry) && CUSTOM in templates ? { [CUSTOM]: [LISTED_BY] } : {} }
}

/** The section's copies on each file. A feed stands twice: a page's first is its main feed, and only a second one is the form a
 *  customer's second list ships, a `{{#get}}` of its own. */
export const copiesOf = (entry) => (rt.isFeed(entry) ? [{}, {}] : [{}])
