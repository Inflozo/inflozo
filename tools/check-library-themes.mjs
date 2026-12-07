// Story 7.33 — COMPILE CI (NFR-6(b)): one synthetic theme per design, judged by every check the compiler's own stories built,
// so a design or a shared primitive that would break a customer's deploy is red here first. One sheet: a line per design,
// under its category — what each category's owner gate reads.
//
//     pnpm themes                 every design                                        (Node 24: it imports the packages' TypeScript)
//     pnpm themes a17 a4/13       these categories and designs; the controls still run
//
// Its own workflow runs it (`.github/workflows/themes.yml`: nightly, on a push that touches its inputs, on demand), and
// `ci.yml`'s `check` only when the gscan pin moves. It is never in `pnpm check`, which `vercel build` runs again, and `deploy`
// never waits for it (R-116). No Ghost host and no network: gscan is the one Ghost code it runs.
//
// One copy of each thing, and this file restates none of them:
// - the DESIGN LIST is the directory `packages/library/designs/{category}/{n}/`; every total is printed, never stored;
// - the COMPILE INPUT is `tools/pilot-theme.mjs`' `compileProject`, the pilots' own: Paper, English, dark on, the credit on;
// - each CHECK is called where it lives (the table `CHECKS`); the one written here is `guards`.
//
// THE THEME. The design's section, at its starting values with every content field filled (`filled`), on every file it
// targets (a feed twice, main and secondary): `index.hbs` is handed in as Home's page 2, and `custom-{name}.hbs` as one Routes Manager template — listed by a
// collection when the design is a feed. Then a second compile on its first target, one copy of the section per other control
// value, read by the stylesheet's check alone: at its starting values a design's other rules are the ones the strip removes.
//
// THE CONTROLS RUN FIRST: each is a broken copy of a passing theme handed to the one `judge`, and one that is not caught fails
// the run; a check with no control fails it too. `WARNING FR-G7` and `WARNING NFR-2` lines never fail it.

import { appendFileSync, mkdtempSync, rmSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { gzipSync } from 'node:zlib'

const REPO = join(dirname(fileURLToPath(import.meta.url)), '..')
process.chdir(REPO) // stylelint's config and the pin are read from the working directory (tools/theme-floor.mjs)

const pilots = await import(join(REPO, 'tools/pilot-theme.mjs'))
const floor = await import(join(REPO, 'tools/theme-floor.mjs'))
const lib = await import(join(REPO, 'packages/library/src/index.ts'))
const rt = await import(join(REPO, 'packages/section-runtime/src/index.ts'))
const gate = await import(join(REPO, 'packages/theme-compiler/gate/index.ts'))
const { checkSizes } = await import(join(REPO, 'packages/theme-compiler/src/compile.ts'))
const { REFERENCE_PACK } = await import(join(REPO, 'packages/section-runtime/src/reference.ts'))
const Handlebars = createRequire(join(REPO, 'packages/theme-compiler/package.json'))('handlebars')

/** The sheet, printed as it is written and, on GitHub, kept for the run's summary page. */
const sheet = []
const say = (line) => {
  sheet.push(line)
  console.log(line)
}

// ── the synthetic theme ──────────────────────────────────────────────────────────────────────────────────────────

const THEME = { name: 'inflozo-synthetic', version: '1.0.0', description: 'Synthetic section' }
/** The one Routes Manager template a design's `custom-{name}.hbs` is compiled as, and the collection that lists it. */
const CUSTOM = 'custom-synthetic.hbs'
const LISTED_BY = 'synthetic'

/** What an unset field is filled with, by `PROP_TYPES`' type; an unset list is given its floor of new items, at least one. */
const SAMPLE = { text: 'Sample words', richtext: 'Sample words', url: 'https://example.com/sample/', image: 'synthetic-picture', icon: 'star', date: '2030-01-31' }
const sample = (path, def) => {
  if (!Object.hasOwn(SAMPLE, def.type)) throw new Error(`"${path}" is a ${def.type} field, and this lane has no sample of one (tools/check-library-themes.mjs, SAMPLE)`)
  // one picture per field, so one field's picture is never read as another's
  if (def.type === 'image') return `${SAMPLE.image}-${path}`
  return def.maxChars === undefined ? SAMPLE[def.type] : SAMPLE[def.type].slice(0, def.maxChars)
}
const unset = (v) => v === undefined || v === '' || (Array.isArray(v) && v.length === 0)
const read = (o, path) => path.split('.').reduce((at, k) => at?.[k], o)
/** A list's item fields, `[path inside an item, its definition]`. */
const itemFields = (entry, list) => Object.entries(entry.contentSchema).filter(([p]) => p.startsWith(`${list}[].`)).map(([p, d]) => [p.slice(list.length + 3), d])

/** THE DESIGNED STATE: the category's starting content, with every field that has no start filled — an unset picture or link
 *  ships no markup at all, and no check would ever read it. A catalog label keeps the catalog's own words. */
function filled(entry) {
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
      for (const [at, d] of itemFields(entry, path)) if (d.catalog === undefined && unset(read(items()[i], at))) write(rt.setContent(entry, state, `${path}[].${at}`, sample(`${path}[].${at}`, d), i))
    }
  }
  return state.content
}

/** Every field of `content` a customer fills (no list itself, no catalog label), with its values: one, or one per item. */
const fieldsIn = (entry, content) => Object.entries(entry.contentSchema).filter(([, d]) => d.type !== 'array' && d.catalog === undefined).map(([path, { type }]) => {
  const [base, at] = path.split('[].')
  const v = read(content, base)
  return { path, type, values: at === undefined ? [v] : (v ?? []).map((item) => read(item, at)) }
})
/** One synthetic `assets` row per picture id (Story 8.1's contract), each with every rendition. */
const rowsFor = (ids) => Object.fromEntries(ids.map((id) => [id, {
  name: id, mime: 'image/webp', w: 2400, hash: createHash('sha256').update(id).digest('hex'),
  renditions: Object.fromEntries([...rt.RENDITION_KEYS, 'original'].map((k) => [k, `${id}/${k}`])),
}]))

/** One copy of the section's stored controls per value that is not its start: the design's own controls and the universals it
 *  offers. A value greyed at the start is reached by moving the control that greys it.
 *  ponytail: one control moved at a time, so a rule on two controls both off their start (`[data-a="x"][data-b="y"]`) is placed
 *  by no copy; add a copy per such pair a sheet names if the strip (`strip.ts`, tested there) ever cuts one. */
function otherValues(entry) {
  const offered = new Map([
    ...entry.controlSchema.map((c) => [c.name, c.values]),
    ...lib.UNIVERSALS.map((u) => [u.name, (entry.universals[u.name]?.values ?? u.values).filter((v) => u.values.includes(v))]),
  ])
  const start = rt.resolveControls(entry)
  const put = (controls, name, value) => {
    const next = { ...controls, [name]: value }
    const by = entry.controlSchema.find((c) => c.name === name)?.disabledBy
    if (by === undefined || rt.resolveControls(entry, next)[by.control] !== by.whenValue) return next
    return put(next, by.control, offered.get(by.control).find((v) => v !== by.whenValue))
  }
  return [...offered].flatMap(([name, values]) => values.filter((v) => v !== start[name]).map((v) => {
    const controls = put({}, name, v)
    if (rt.resolveControls(entry, controls)[name] !== v) throw new Error(`no copy of the section could be put at ${name} = ${v}, so its rules are unread`)
    return controls
  }))
}

/** The theme file a design's target is compiled as. */
const fileOf = (target) => (target === lib.ROUTE_TEMPLATE_TARGET ? CUSTOM : target)

/** The design's section on `targets`, one copy per stored `controls`: the project, and where each instance must be placed. */
function projectOf(entry, content, targets, copies) {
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

/** The design's synthetic theme, as `judge` reads it. `content` and `rows` replace what it is filled with and its pictures'
 *  rows (the `filled` controls'). A feed stands twice on each file: a page's first is its main feed, and only a second one is
 *  the form a customer's second list ships, a `{{#get}}` of its own. */
function synthetic(entry, find, { content = filled(entry), rows } = {}) {
  const drawn = rt.markupProps(entry.html)
  const fields = fieldsIn(entry, content)
  const ids = fields.filter((f) => f.type === 'image').flatMap((f) => f.values).filter((id) => typeof id === 'string')
  const compile = (targets, copies) => {
    const project = projectOf(entry, content, targets, copies)
    return { ...pilots.compileProject(project, {
      theme: THEME, find, lists: project.lists, pictures: rows ?? rowsFor(ids), pictureBytes: () => new Uint8Array([0]),
    }), want: project.want, lists: project.lists }
  }
  /** The second compile, or its refusal, which is the `values` check's to say: it hides nothing about the first. */
  const values = () => { try { return compile(entry.compileTarget.slice(0, 1), otherValues(entry)) } catch (e) { return e } }
  return {
    ...compile(entry.compileTarget, rt.isFeed(entry) ? [{}, {}] : [{}]), id: entry.id, targets: entry.compileTarget.map(fileOf),
    // the fields THIS design draws: the schema is the whole category's
    fields: fields.filter((f) => drawn.includes(f.path)),
    values: values(),
  }
}

// ── the judge ────────────────────────────────────────────────────────────────────────────────────────────────

/** EVERY EMITTED GUARD NAMES A REAL FIELD: Ghost compiles a theme without strict mode, so an `{{#if}}` on an identifier that
 *  does not exist passes gscan and renders nothing. Each root template and the paywall, its partials followed in place, parsed
 *  with Handlebars 4.7.9; a path is asked of the template context matrix (`resolve`) at the place it stands. */
function guardFailures({ files, lists }) {
  const settings = JSON.parse(files['package.json']).config?.custom ?? {}
  const listed = { has: (file) => Object.hasOwn(lists, file) }
  const out = new Set()
  const bodies = new Map()
  const bodyOf = (path) => bodies.get(path) ?? bodies.set(path, Handlebars.parse(files[path]).body).get(path)
  for (const target of Object.keys(files).filter((p) => p.endsWith('.hbs') && (!p.includes('/') || p === lib.PAYWALL_TARGET))) {
    /** Why a guard on `param` is on no field, or null: `get` is the source of a `{{#get}}` whose `{{#foreach}}` is not open yet. */
    const why = (param, scope, get) => {
      if (param?.type !== 'PathExpression') return 'it tests no field'
      const path = param.original
      if (path.startsWith('@custom.')) return Object.hasOwn(settings, path.slice('@custom.'.length)) ? null : 'package.json declares no such setting'
      if (path === '@member' || path === '@member.paid' || path === get) return null
      const found = lib.resolve(path, { target, scope, listed })
      return typeof found === 'string' ? found : null
    }
    const walk = (nodes, file, scope, get) => {
      for (const n of nodes) {
        if (n.type === 'PartialStatement' && Object.hasOwn(files, `partials/${n.name.original}.hbs`)) walk(bodyOf(`partials/${n.name.original}.hbs`), `partials/${n.name.original}.hbs`, scope, get)
        if (n.type !== 'BlockStatement') continue
        const [param] = n.params
        const name = n.path.original
        const bad = name === 'if' || name === 'unless' ? why(param, scope, get) : null
        if (bad !== null) out.add(`${file}: {{#${name} ${param?.original ?? ''}}} — ${bad}`)
        // the block a template opens (`{{#post}}`) adds nothing: `rootScope` already holds it
        const inside = name === 'get' ? [scope, param?.value] : name === 'foreach' ? [[...scope, get === null ? param?.original : { get }], null] : [scope, get]
        walk(n.program?.body ?? [], file, ...inside)
        walk(n.inverse?.body ?? [], file, scope, get)
      }
    }
    walk(bodyOf(target), target, [], null)
  }
  return [...out]
}

const MODULES = pilots.moduleSources()
const CARD_SCRIPTS = pilots.ghostCards().scripts
const MAJORS = Object.keys(gate.GSCAN).map(Number)
const AXE_IDS = pilots.axeIds(gate.QUALITY_RULES)
const hbs = (files) => Object.fromEntries(Object.entries(files).filter(([p, b]) => p.endsWith('.hbs') && typeof b === 'string'))

/** GS110 fires on every theme while no design reads Ghost's page switch (Story 10.79's): then gscan, and gscan alone, is also
 *  handed a stand-in that does, at a name the compiler never writes, so it can hide no compiled `page.hbs`. */
const STAND_IN = 'page-switch.hbs'
const standsIn = ({ files }) => !Object.values(hbs(files)).some((b) => b.includes('@page.show_title_and_feature_image'))

/** `cssFailures`, each failure under the file it is about. */
const sheetFailures = (theme) => {
  const { failures, warnings } = pilots.cssFailures(theme, theme.find)
  return { failures: failures.map((f) => `assets/css/screen.css: ${f}`), warnings }
}

/** What a theme is held to, by name: each answers its findings, or `{ failures, warnings }`; a throw is a finding. */
const CHECKS = {
  // coverage, by the compile's own record: every file the design targets carries the lane's own section, every copy of it
  placed: ({ id, targets, want, placed }) => targets.filter((file) => {
    const copies = want.filter((w) => w.file === file)
    return copies.length === 0 || copies.some((w) => !placed.some((p) => p.sectionId === w.id && p.template === file))
  }).map((file) => `${file}: ${id} draws nothing here`),
  // the designed state: every field the design draws holds a value, and a picture's ships (one of a list's, whose later items may wait)
  filled: ({ fields, pictures }) => fields.flatMap(({ path, type, values }) => (values.length === 0 || values.some(unset) ? [`"${path}" holds no value`]
    : type === 'image' && !values.some((id) => Object.hasOwn(pictures, id)) ? [`"${path}" ships no picture`] : [])).map((bad) => `${bad}, so nothing below reads its markup`),
  // the text scan, the triple-stashes and AD-34's leaks
  text: ({ files, instanceIds, credit }) => pilots.themeFailures(files, instanceIds, { credit }),
  // assets/js/ is Inflozo's, Ghost's cards.js the one exception, and a template carries those two tags alone
  scripts: ({ files }) => [...lib.checkThemeJs(pilots.textFiles(files), MODULES, CARD_SCRIPTS), ...lib.checkThemeScripts(pilots.textFiles(files))],
  // every `size=` is an image size, and the sizes are the ones package.json declares
  sizes: ({ files }) => {
    checkSizes(pilots.textFiles(files))
    const declared = JSON.parse(files['package.json']).config?.image_sizes ?? {}
    return Object.keys(lib.IMAGE_SIZES).filter((k) => !Object.hasOwn(declared, k)).map((k) => `package.json: image_sizes declares no "${k}"`)
  },
  guards: guardFailures,
  // the strip's soundness and its gap, AD-37 (no stylesheet carries another design's rule), the 50 KB budget
  css: (theme) => sheetFailures(theme),
  // …and again with one copy of the section at every other control value
  values: ({ values }) => {
    if (values instanceof Error) throw values
    return sheetFailures(values)
  },
  // each major's own checker (AD-34): nothing at all, errors or warnings
  gscan: async (theme) => {
    const files = standsIn(theme) ? { ...theme.files, [STAND_IN]: pilots.SCAFFOLD['page.hbs'] } : theme.files
    const found = await Promise.all(MAJORS.map(async (m) => (await gate.runGscan(files, m)).results.map((r) =>
      `${[...new Set(r.failures.map((f) => f.ref))].join(', ')}: gscan ${gate.GSCAN[m].version} at ${gate.GSCAN[m].checkVersion}, ${r.level} ${r.code} — ${gate.plain(r.rule)}`)))
    return found.flat()
  },
  // FR-J17 at either level: a warning here is a library defect, since no customer chose anything
  quality: ({ files, find }) => {
    const v = gate.qualityGate(files, { pack: REFERENCE_PACK, library: find })
    return [...v.errors, ...v.warnings].map((f) => `${f.refs.join(', ')}: ${f.level} ${f.code} — ${f.message}${f.detail ? ` ${f.detail}` : ''}`)
  },
  // …and axe-core agrees, at the version the gate follows, over every page the gate reads
  axe: async ({ files }) => {
    if (pilots.AXE_VERSION !== gate.AXE_CORE) throw new Error(`axe-core ${pilots.AXE_VERSION} is installed where QUALITY_RULES follows ${gate.AXE_CORE}`)
    const out = []
    for (const page of gate.readPages(files)) {
      // Ghost runs the paywall inside a post's page, so it is read inside one: the gate asks no `lang` of that fragment either
      const text = page.file === lib.PAYWALL_TARGET ? `<!doctype html><html lang="en"><body>${page.text}</body></html>` : page.text
      for (const id of await pilots.axeOn(text, AXE_IDS)) out.push(`${page.file}: axe-core ${gate.AXE_CORE}, ${id}`)
    }
    return out
  },
  // the Baseline floor, by the rows tools/check-baseline.mjs runs on the pilots
  markup: ({ files }) => floor.judgeMarkup(hbs(files)).refused.map((r) => `${r} is below the Baseline floor, and no Tier-2 entry names it`),
  styles: ({ files }) => floor.lintSheets(floor.emitted(files)),
}

/** THE ONE FUNCTION THAT JUDGES A THEME: `{ failures: [{ check, text }], warnings }`. */
async function judge(theme) {
  const failures = []
  const warnings = []
  for (const [check, run] of Object.entries(CHECKS)) {
    let found
    try { found = await run(theme) } catch (e) { found = [e.message] }
    const { failures: bad, warnings: soft = [] } = Array.isArray(found) ? { failures: found } : found
    failures.push(...bad.map((text) => ({ check, text })))
    warnings.push(...soft)
  }
  return { failures, warnings: [...new Set(warnings)] }
}

/** One design, compiled and judged; a compile that refuses is its one failure, in the compile's own sentence. */
async function examine(entry, find) {
  let theme
  try { theme = synthetic(entry, find) } catch (e) { return { failures: [{ check: 'compile', text: e.message }], warnings: [] } }
  return { theme, ...await judge(theme) }
}

// ── the run ─────────────────────────────────────────────────────────────────────────────────────────────────

async function run(argv) {
  const args = argv.map((a) => a.toLowerCase()) // the documents write A17
  const refused = {}
  const find = pilots.library(refused)
  const ids = find.ids.toSorted((a, b) => lib.byCategory(a.split('/')[0], b.split('/')[0]) || Number(a.split('/')[1]) - Number(b.split('/')[1]))
  const asked = (id) => args.length === 0 || args.some((a) => a === id || a === id.split('/')[0])
  const unknown = args.filter((a) => !ids.some((id) => a === id || a === id.split('/')[0]))
  if (unknown.length > 0) return [`no design or category is named ${unknown.join(', ')} in packages/library/designs/`]
  if (ids.length === 0) return ['packages/library/designs/ holds no design, so this lane would prove nothing']

  /** Each design judged once: the controls' passing theme is one of these, and the sheet reads the rest. */
  const judged = new Map()
  const result = async (id) => judged.get(id) ?? judged.set(id, find(id) === undefined ? { failures: [{ check: 'library', text: refused[id] }], warnings: [] } : await examine(find(id), find)).get(id)
  const failed = []

  // ── the controls ─────────────────────────────────────────────────────────────────────────────────────────────
  say(`Compile CI — one synthetic theme per design · ${MAJORS.map((m) => `gscan ${gate.GSCAN[m].version} at ${gate.GSCAN[m].checkVersion}`).join(' · ')} · axe-core ${gate.AXE_CORE}`)
  say('\ncontrols')
  let base
  for (const id of ids) {
    const r = await result(id)
    if (r.theme !== undefined && r.failures.length === 0) { base = r.theme; break }
  }
  if (base === undefined) failed.push('no design passes, so there is no passing theme for a control to break')
  else for (const c of controls(base, find)) {
    // a control that throws is one that caught nothing, and the designs below are still judged
    const r = await c.judged().catch((e) => ({ failures: [{ check: 'threw', text: e.message }], warnings: [] }))
    const caught = c.warns ? r.failures.length === 0 && r.warnings.some((w) => c.caught.test(w)) : r.failures.some((f) => f.check === c.check && c.caught.test(f.text))
    say(`  ${caught ? 'ok  ' : 'FAIL'} ${c.check}: ${c.what}`)
    if (!caught) failed.push(`the ${c.check} control was not caught (${c.what})`)
  }

  // ── the designs ──────────────────────────────────────────────────────────────────────────────────────────────
  const warnings = []
  let heaviest = { bytes: -1 }
  let stoodIn = 0
  let themes = 0
  const subject = ids.filter(asked)
  for (const [i, id] of subject.entries()) {
    const category = id.split('/')[0]
    if (i === 0 || subject[i - 1].split('/')[0] !== category) say(`\n${category}${find(id) === undefined ? '' : ` ${find(id).categoryTitle}`}`)
    const { theme, failures, warnings: soft } = await result(id)
    judged.delete(id) // a theme carries its fonts: only the base outlives its line
    say(`  ${failures.length === 0 ? 'ok  ' : 'FAIL'} ${id}${find(id) === undefined ? '' : ` ${find(id).name} — ${find(id).compileTarget.join(', ')}`}`)
    for (const f of failures) say(`         ${f.check} · ${f.text.split('\n').join('\n         ')}`)
    if (failures.length > 0) failed.push(id)
    warnings.push(...soft.filter((w) => !warnings.includes(w)))
    if (theme === undefined) continue
    themes++
    if (standsIn(theme)) stoodIn++
    const bytes = gzipSync(theme.files['assets/js/main.js'], { level: 9 }).length
    if (bytes > heaviest.bytes) heaviest = { id, bytes, text: theme.files['assets/js/main.js'] }
  }

  // ── NFR-2: the run's heaviest main.js — a warning, never a failure ────────────────────────────────────────────────────
  let size = 'no theme compiled, so no main.js was measured'
  if (heaviest.text !== undefined) {
    const tmp = mkdtempSync(join(tmpdir(), 'check-library-themes-'))
    try {
      const at = floor.measured(join(tmp, 'js'), { 'main.js': heaviest.text })
      const { said, warning } = floor.sizeRow(at, `the heaviest main.js, ${heaviest.id}'s,`)
      size = said
      if (warning !== null) warnings.push(warning)
    } catch (e) {
      failed.push(e.message) // size-limit did not run: red, and the sheet's totals below still stand
    } finally {
      rmSync(tmp, { recursive: true, force: true })
    }
  }

  say('')
  for (const w of warnings) say(w)
  const bad = subject.filter((id) => failed.includes(id)).length
  say(`${subject.length} design${subject.length === 1 ? '' : 's'}: ${subject.length - bad} ok, ${bad} failed · ${warnings.length} warning${warnings.length === 1 ? '' : 's'} · ${size}`)
  say(`${STAND_IN}, the stand-in for Ghost's page switch (Story 10.79), was handed to gscan for ${stoodIn} of ${themes} theme${themes === 1 ? '' : 's'}`)
  return failed
}

/** Every control: the passing theme broken one way, the check that must catch it, and what it must say. */
function controls(base, find) {
  /** `base` with one file changed. */
  const file = (path, change) => ({ ...base, files: { ...base.files, [path]: change(base.files[path]) } })
  const append = (text) => file('index.hbs', (b) => `${b}${text}\n`)
  const none = { failures: [], warnings: [] }
  const sheetOf = (css, change) => ({ ...css, sheets: { ...css.sheets, [base.id]: change(css.sheets[base.id]) } })
  const heading = (css) => css.split('\n')[0]
  const root = lib.rootClassOf(find(base.id).html)
  const other = find.ids.map((id) => lib.rootClassOf(find(id)?.html ?? '')).find((r) => r !== null && r !== root)
  const { 'assets/css/cards.css': _, ...noCards } = base.files
  const fixtures = pilots.withFixture(find)
  const fixture = fixtures(pilots.FIXTURE_PICTURE)
  /** The controls fixture, whose filled theme holds, compiled another way: it draws an owner's picture, as no library design does
   *  yet, and a link with no start. */
  const unfilled = async (how) => {
    const shipped = await examine(fixture, fixtures)
    return shipped.theme !== undefined && !shipped.failures.some((f) => f.check === 'filled') ? judge(synthetic(fixture, fixtures, how)) : none
  }
  const list = [
    { check: 'compile', what: 'a design whose target is no Ghost template', caught: /writes no such template/, judged: () => examine({ ...find(base.id), compileTarget: ['nowhere.hbs'] }, find) },
    { check: 'placed', what: 'a section the compile never placed', caught: /draws nothing here/, theme: { ...base, placed: [] } },
    { check: 'placed', what: 'a target no copy of the section was put on', caught: /draws nothing here/, theme: { ...base, want: [] } },
    { check: 'filled', what: 'the controls fixture with no row for its picture', caught: /"picture" ships no picture/, judged: () => unfilled({ rows: {} }) },
    { check: 'filled', what: 'the controls fixture at its start, a link unset', caught: /"archive\.link" holds no value/, judged: () => unfilled({ content: rt.defaultContent(fixture.contentSchema) }) },
    { check: 'text', what: '{{!-- Story 7.1 --}} in a template', caught: /^index\.hbs: an internal reference/, theme: append('{{!-- Story 7.1 --}}') },
    { check: 'text', what: '/* FR-G7(4) */ in screen.css', caught: /^assets\/css\/screen\.css: an internal reference/, theme: file('assets/css/screen.css', (b) => `${b}/* FR-G7(4) */\n`) },
    { check: 'scripts', what: 'a script that is not Inflozo\'s', caught: /^assets\/js\/extra\.js is not repo-authored/, theme: file('assets/js/extra.js', () => 'let a\n') },
    { check: 'scripts', what: 'a <script> in a template', caught: /is no script a theme may carry/, theme: append('<script>let a</script>') },
    { check: 'sizes', what: 'a size= that is no image size', caught: /is no image size/, theme: append('<img src="{{img_url feature_image size="zz"}}" alt="">') },
    { check: 'sizes', what: 'a package.json that declares no image sizes', caught: /image_sizes declares no/, theme: file('package.json', (b) => JSON.stringify({ ...JSON.parse(b), config: {} })) },
    { check: 'guards', what: '{{#if YYYY}} in a template', caught: /^index\.hbs: \{\{#if YYYY\}\} — .*"YYYY" is not a field/, theme: append('{{#if YYYY}}x{{/if}}') },
    { check: 'guards', what: '{{#if YYYY}} in an {{else}}', caught: /^index\.hbs: \{\{#if YYYY\}\} — .*"YYYY" is not a field/, theme: append('{{#if @site.title}}x{{else}}{{#if YYYY}}x{{/if}}{{/if}}') },
    { check: 'guards', what: '{{#unless YYYY}} in a partial', caught: /^partials\/.*\{\{#unless YYYY\}\} — .*"YYYY" is not a field/, theme: file(Object.keys(base.files).find((p) => p.startsWith('partials/')), (b) => `${b}{{#unless YYYY}}x{{/unless}}\n`) },
    { check: 'css', what: 'a stylesheet that lost its rules', caught: /lost a rule a placed root reaches/, theme: { ...base, css: sheetOf(base.css, heading) } },
    { check: 'css', what: "another design's rule", caught: /: AD-37: /, theme: { ...base, css: sheetOf(base.css, (c) => `${c}\n.${other} { color: red; }\n`) } },
    { check: 'css', what: 'a dead rule, which warns and never fails', warns: true, caught: /^WARNING FR-G7: /, theme: { ...base, css: sheetOf(base.css, (c) => `${c}\n.${root}[data-bg="nowhere"] { color: red; }\n`) } },
    // the sheet of its starting values: only a copy at another value can miss anything in it
    { check: 'values', what: "a stylesheet that lost its other control values' rules", caught: /lost a rule a placed root reaches/, theme: { ...base, values: { ...base.values, css: sheetOf(base.values.css, () => base.css.sheets[base.id]) } } },
    ...MAJORS.map((m) => ({ check: 'gscan', what: `no cards.css, at gscan ${gate.GSCAN[m].version}`, caught: new RegExp(`gscan ${gate.GSCAN[m].version} at ${gate.GSCAN[m].checkVersion}, error GS050`), theme: { ...base, files: noCards } })),
    ...MAJORS.map((m) => ({ check: 'gscan', what: `no --gh-font-* in screen.css, a warning at gscan ${gate.GSCAN[m].version}`, caught: new RegExp(`gscan ${gate.GSCAN[m].version} at ${gate.GSCAN[m].checkVersion}, warning GS051`), theme: file('assets/css/screen.css', (b) => b.replace(/var\(--gh-font-(?:heading|body), ([^;]+)\);/g, '$1;')) })),
    { check: 'quality', what: 'a picture with no alt, an error', caught: /error alt_missing/, theme: append('<img src="/x.png">') },
    { check: 'quality', what: 'a skipped heading level, a warning', caught: /warning heading_skip/, theme: append('<h1>One</h1>\n<h4>Four</h4>') },
    { check: 'axe', what: 'the same skipped heading level', caught: /^index\.hbs: axe-core .*heading-order/, theme: append('<h1>One</h1>\n<h4>Four</h4>') },
    { check: 'axe', what: 'the same in the paywall, which is no page of its own', caught: /^partials\/content-cta\.hbs: axe-core .*heading-order/, judged: async () => {
      const r = await judge(file(lib.PAYWALL_TARGET, () => '<h1>One</h1>\n<h4>Four</h4>\n'))
      return r.failures.some((f) => /html-has-lang/.test(f.text)) ? none : r
    } },
    { check: 'markup', what: 'an attribute below the Baseline floor', caught: /^index\.hbs: html\.global_attributes\.popover/, theme: append('<p popover>x</p>') },
    { check: 'styles', what: 'a stylesheet feature below the Baseline floor', caught: /^assets\/css\/screen\.css:.*inflozo\/tier3-by-name/, theme: file('assets/css/screen.css', (b) => `${b}@container style(--x: 1) {}\n`) },
  ].map((c) => ({ judged: async () => judge(c.theme), ...c }))
  // a check nothing breaks proves nothing
  const bare = Object.keys(CHECKS).filter((check) => !list.some((c) => c.check === check))
  return [...list, ...bare.map((check) => ({ check, what: 'it has no control', caught: /^$/, judged: async () => none }))]
}

let failed
try {
  failed = await run(process.argv.slice(2))
} catch (e) {
  failed = [e.stack]
}
say(failed.length === 0 ? 'check-library-themes: PASS' : `check-library-themes: FAIL — ${failed.join(', ')}`)
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `\`\`\`\n${sheet.join('\n').trim()}\n\`\`\`\n`)
process.exitCode = failed.length === 0 ? 0 : 1
