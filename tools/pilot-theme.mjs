// Story 7.1 — THE FIVE-PILOT PROJECT, compiled: the one project `tools/check-snapshots.mjs` holds in CI (with fixed words)
// and `tools/probe/record-theme-assembly.py` uploads to T1 (with words made from its nonce). One builder, so the theme CI
// judges is the theme Ghost renders.
//
//   the site doc   A1 #1 "Header"
//   home.hbs       A4 #13 with its Background set to Contrast in Dark (Story 7.4), A17 #1 as the main feed, A22 #1
//   Home's page 2  A17 #1 (`pageTwo['home.hbs']`, compiled to index.hbs — Story 7.3)
//   post.hbs       A24 #1, and A22 #1 with Home's content, so that it hoists to partials/sections/shared/
//   Tag's page 2   A17 #1 at `per-row: two`; Tag's page 1 is untouched, so it is its Synthesis Default (Story 7.3)
//   author.hbs     A17 #1, hidden — an archive with no visible feed, so its page 2 carries FR-H2's noindex (Story 7.3)
//
// Two words go in. The PAGE word is A4 #13's eyebrow — the page's proof that it is this run's theme. The LAYER word is in
// every layer name, which reaches only the boundary comments, so it must never reach a page. One section's layer name
// is hostile (it tries to end its comment early), and A22 #1's text carries AD-5's hostile shapes. Paper, the English
// strings, no assets. The theme's identity is handed in (Story 7.2): CI's is `PILOT_THEME`, the recorder's its probe name.
// Story 7.4: Paper's pairing and the font pool's own files (read here, the shell — the compile reads none), on a Light + Dark
// project, so the theme carries fonts, licences, AD-18's variables and one section's dark hook; and `cssFailures`, the
// check CI runs on the stripped stylesheet — over the pilots here, and over every design's theme in `pnpm themes`.
// Story 7.5: the module files of `packages/library/modules/` and Ghost's vendored card scripts and licence, read here and
// handed in, so the theme carries `main.js` (core, the pilots' two declared modules having no file yet) and, for CI's cards
// row, `cards.js`; and `textFailures`, the per-file scan CI also holds every module file to.
//
// Story 7.10: `compilePilots(words, { settings: true })` compiles the same project with five settings promoted
// (`pilotSettings`) — A4 #13's Primary action (a switch) and Headline size (a choice shown only while the button is on),
// its Sub, A17 #1's Title on Home (two rich texts) and the accent — the second pilot compile CI gates on both gscans and
// the quality gate, and the recorder uploads to T1 (§78). `cssFailures` reads a promoted root as each value Ghost could
// put there.
//
// Story 7.12: `compilePilots(words, { language: 'de', strings })` compiles the same project in German with overrides
// (`PILOT_DE`: two labels, one with a placeholder) — the third pilot compile CI gates on both gscans: `locales/en.json` and
// `locales/de.json` with equal key sets. The fingerprint scan reads a locale file without its `credit.*` keys, the catalog's
// locked credit (S7), each held equal to the catalog's own words — the only builder words a locale file may carry.
//
// Story 7.28: every pilot compile carries the credit by default (`credit: true` — the site doc places no footer, so default.hbs
// carries its line), and the scans take the theme's `credit`: the credit's marks are exempt only while it shows.
//
// Story 7.13: `compilePilots(words, { cardDesigns })` hands in a `project_treatments.card_designs` record, and `ghostCards()`
// reads Ghost's card stylesheets beside its scripts — the compiler emits `cards.css` on every theme, so §73's scaffold keeps
// only Story 10.79's stand-in `page.hbs`; `CARDS_DESIGNED` is CI's and the recorder's every-panel record.
//
// Story 7.33: `compileProject` is the one compile input, the pilots' and every synthetic theme's
// (`tools/check-library-themes.mjs`).
//
// Node 24 (it imports the packages' TypeScript). Reads the designs, the font pool, the modules and Ghost's card scripts
// from disk; the compile itself is pure.

import { createRequire } from 'node:module'
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { gzipSync } from 'node:zlib'

const REPO = join(dirname(fileURLToPath(import.meta.url)), '..')
const DESIGNS = join(REPO, 'packages/library/designs')
const lib = await import(join(REPO, 'packages/library/src/index.ts'))
const { iconDrawing } = await import(join(REPO, 'packages/library/src/icons.ts'))
const rt = await import(join(REPO, 'packages/section-runtime/src/index.ts'))
const { BUNDLED_PICTURE_RE } = rt
const { REFERENCE_PACK } = await import(join(REPO, 'packages/section-runtime/src/reference.ts'))
const { presetOf } = await import(join(REPO, 'packages/library/src/packs.ts'))
const { checkTripleStashes, compileTheme, CREDIT_MARKS, CSS_BUDGET_BYTES, README_MARK, THEME_MARKS } = await import(join(REPO, 'packages/theme-compiler/src/index.ts'))
const { internalReferences } = await import(join(REPO, 'packages/theme-compiler/src/references.ts'))
// Story 7.8: AD-34's leak assertions have one spelling, the quality gate's `leftovers`
const { leftovers } = await import(join(REPO, 'packages/theme-compiler/gate/index.ts'))
const { JSDOM } = createRequire(join(REPO, 'packages/theme-compiler/package.json'))('jsdom')

/** The hostile layer name: an early `--}}`, markup and a live expression after it. */
export const HOSTILE_LAYER = 'Newsletter --}}<p id="leak">LEAK</p>{{@site.title}}'
/** AD-5's shapes, as a customer could type them into A22 #1. */
export const HOSTILE_TEXT = {
  heading: 'Write {{title}} or {{#if @member}}yes{{/if}} here',
  blurb: 'A path C:\\{{x}}, a "quote", an \'apostrophe\' and <b>angle brackets</b>',
  note: 'Close it: }} and }}} and {{{ and {{!-- too',
}

/** One design from disk, validated and assembled — loudly. Story 7.10: from `packages/library/fixtures/` too. */
export function entry(id, base = DESIGNS) {
  const [category, n] = id.split('/')
  const dir = join(base, category, n)
  if (!existsSync(dir) || !statSync(dir).isDirectory()) throw new Error(`the pilot ${id} is not in ${base.slice(REPO.length + 1)}/`)
  const read = (f) => readFileSync(join(dir, f), 'utf8')
  const design = JSON.parse(read('design.json'))
  const content = JSON.parse(readFileSync(join(base, category, 'content.json'), 'utf8'))
  const html = read('index.html')
  const css = read('style.css')
  const failures = lib.validateDesign({ html, design, content, icons: iconDrawing, css })
  if (failures.length > 0) throw new Error(`${id} does not validate: ${failures.map((f) => f.code).join(', ')}`)
  const e = lib.assembleEntry({ dir, design, content, html, css })
  if (typeof e === 'string') throw new Error(`${id} does not assemble: ${e}`)
  return e
}

/** Every design on disk, by id — the library the compile is handed. A design that does not validate throws, or, handed
 *  `refused` (Story 7.33's lane, which judges the others), is left out of the library with its sentence there, by id. */
export function library(refused) {
  const ids = readdirSync(DESIGNS).flatMap((c) => (statSync(join(DESIGNS, c)).isDirectory()
    ? readdirSync(join(DESIGNS, c)).filter((n) => /^\d+$/.test(n)).map((n) => `${c}/${n}`) : []))
  const entries = Object.fromEntries(ids.flatMap((id) => {
    try { return [[id, entry(id)]] } catch (e) {
      if (refused === undefined) throw e
      refused[id] = e.message
      return []
    }
  }))
  const find = (id) => (Object.hasOwn(entries, id) ? entries[id] : undefined)
  // Story 7.4: every id too, so AD-37's check knows each library design's root
  find.ids = ids
  return find
}

/** Story 7.4 — Paper: `REFERENCE_PACK` is its pack, and the compile refuses a pack whose fonts are not its pairing's. */
const PAPER = presetOf('paper')
const FONTS = join(REPO, 'packages/library/fonts')
/** The shell's read of the font pool, by its path under `packages/library/fonts/` (AD-1: the compile reads no file). */
export const poolFonts = (path) => readFileSync(join(FONTS, path))

/** Story 7.5 — the module files, by name: every `packages/library/modules/` file named like a registry module (`core.js`,
 *  `nav-drawer.js`), never its tests or types. What `main.js` is bundled from, and what CI holds to the theme's scan. */
const MODULE_DIR = join(REPO, 'packages/library/modules')
export const moduleSources = () => {
  const files = readdirSync(MODULE_DIR).filter((f) => f.endsWith('.js'))
  // review (2026-10-08): a `.js` named outside the grammar would be neither bundled nor scanned, silently — refuse it instead
  const stray = files.filter((f) => !/^[a-z][a-z0-9-]*\.js$/.test(f))
  if (stray.length > 0) throw new Error(`packages/library/modules/ holds ${stray.join(', ')}, which is no module file name (a registry name plus .js) and would ship nowhere`)
  return Object.fromEntries(files.sort().map((f) => [f.slice(0, -'.js'.length), readFileSync(join(MODULE_DIR, f), 'utf8')]))
}

/** Story 7.5 — Ghost's card scripts as `tools/probe/record-cards.py` vendored them, by card name, and Ghost's licence.
 *  Story 7.13 — and its card stylesheets, by chunk name: the directory is the set `card_assets` may exclude. */
const VENDOR = join(REPO, 'packages/library/orbit-weekly/vendor')
const chunksOf = (kind) => Object.fromEntries(readdirSync(join(VENDOR, `cards/${kind}`)).filter((f) => new RegExp(`^[a-z0-9_]+\\.${kind}$`).test(f)).sort()
  .map((f) => [f.slice(0, -kind.length - 1), readFileSync(join(VENDOR, `cards/${kind}`, f), 'utf8')]))
export const ghostCards = () => ({ scripts: chunksOf('js'), styles: chunksOf('css'), licence: readFileSync(join(VENDOR, 'LICENSE-ghost.txt'), 'utf8') })

/** Story 7.13 — EVERY CARD THAT HAS A PANEL, designed: each card's first control at its first value that is not its start
 *  (a divider's glyph switched on, its icon the start). CI's "cards" compile and the recorder's §81 both read it, so the
 *  theme gscan judges is the theme T1 renders. Derived from the registry, never listed here. */
export const CARDS_DESIGNED = Object.fromEntries(lib.CARDS.filter((c) => c.controls.length > 0).map((c) => {
  const [first] = c.controls
  return [c.key, { [first.name]: first.values.find((v) => v.value !== first.start).value }]
}))

/** CI's two words (check-snapshots, check-baseline's size row) — fixed, so the compiled theme is the same every run. */
export const CI_WORDS = { pageWord: 'Pageword', layerWord: 'Layerword' }

/** §73's scaffold — new files only, labelled for the story that owns it: a stand-in `page.hbs` reading Ghost's page switch
 *  (Story 10.79's, until A24 sits on `page.hbs`). With it the pilot theme gates clean on both checkers. One copy: CI's
 *  control for the gate's clean verdict (`check-snapshots`, Story 7.7) and the recorder's upload scaffold
 *  (`record-theme-assembly.py`'s `scaffold()`). Story 7.13: D12's two widths left it — the compiler writes `cards.css`. */
export const SCAFFOLD = {
  'page.hbs': '{{!< default}}\n\n{{#post}}\n  {{#if @page.show_title_and_feature_image}}\n    <h1>{{title}}</h1>\n  {{/if}}\n  {{content}}\n{{/post}}\n',
}

/** Story 7.10 — the controls ring's first design (`packages/library/fixtures/controls/1`, Story 4.5's sample, never the
 *  shipped library — AD-35), the one section here with a picture a customer chooses: the recorder places it on Home with
 *  no picture of its own and promotes it, so T1 renders a picture setting (Question 4: built now, proved by machine). */
export const FIXTURE_PICTURE = 'controls/1'
export const FIXTURES = join(REPO, 'packages/library/fixtures')
/** `find`, also resolving the fixture — Story 7.33's control on filled pictures reads it too */
export const withFixture = (find) => {
  // the sample predates DW-349's rule (an emptied typed text hides), so its archive title's authored fallback would ship as
  // English V1 refuses at compile — read here as the library's designs write it, `data-empty="hide"`; the file stays as
  // the harness and /controls draw it
  const raw = entry(FIXTURE_PICTURE, FIXTURES)
  const fixture = { ...raw, html: raw.html.replace('data-bind="title">', 'data-bind="title" data-empty="hide">') }
  if (fixture.html === raw.html) throw new Error(`${FIXTURE_PICTURE}'s archive title no longer reads as it did — re-read the fixture before compiling it`)
  const lookup = (id) => (id === FIXTURE_PICTURE ? fixture : find(id))
  lookup.ids = [...(find.ids ?? []), FIXTURE_PICTURE]
  return lookup
}

/** The project's template docs. Story 7.10: with `fixture`, Home ends with the fixture's feature row (its id made last,
 *  so every pilot keeps its own). */
export function pilotProject({ pageWord, layerWord }, find = library(), { fixture = false } = {}) {
  let n = 0
  const at = (designId, layer, over = {}) => {
    const e = find(designId)
    if (e === undefined) throw new Error(`the pilot ${designId} is not in the library`)
    return rt.parseDoc({ schemaVersion: 1, instances: [{
      instanceId: `pilot-${String(++n).padStart(2, '0')}-x9q`, layerName: `${layer} ${layerWord}`, designId,
      content: { ...rt.defaultContent(e.contentSchema), ...(over.content ?? {}) }, controls: over.controls ?? {}, data: {}, darkOverrides: over.darkOverrides ?? {},
      ...(over.isMainFeed === undefined ? {} : { isMainFeed: over.isMainFeed }), ...(over.hidden === undefined ? {} : { hidden: over.hidden }),
    }] }, designId).instances[0]
  }
  const doc = (...instances) => ({ schemaVersion: 1, instances })
  const newsletter = (layer) => at('a22/1', layer, { content: HOSTILE_TEXT })
  const project = {
    templates: {
      'default.hbs': doc(at('a1/1', 'Header')),
      // Story 7.4: A4 #13's Background is Contrast in Dark, so its root carries the hook and the token block its rules — on
      // Home alone, never the hoisted A22 pair, so the hook names one section in one file
      'home.hbs': doc(at('a4/13', 'Latest post', { content: { eyebrow: pageWord }, darkOverrides: { bg: 'contrast' } }), at('a17/1', 'Post grid', { isMainFeed: true }), newsletter(HOSTILE_LAYER)),
      'post.hbs': doc(at('a24/1', 'Post header'), newsletter('Sign up')),
      'author.hbs': doc(at('a17/1', 'Writer feed', { isMainFeed: true, hidden: true })),
    },
    // page 2's own docs, keyed by their page-1 file (Story 7.3)
    pageTwo: {
      'home.hbs': doc(at('a17/1', 'Post grid', { isMainFeed: true })),
      'tag.hbs': doc(at('a17/1', 'Post grid', { isMainFeed: true, controls: { 'per-row': 'two' } })),
    },
  }
  if (fixture) project.templates['home.hbs'].instances.push(at(FIXTURE_PICTURE, 'Feature row'))
  return project
}

/** Story 7.10 — the pilots' promoted settings, as `custom_settings` would store them, bound to the instances
 *  `pilotProject` made: A4 #13's two controls and its Sub, A17 #1's Title on Home, and the accent. */
export function pilotSettings(templates) {
  const on = (file, designId) => {
    const i = templates[file]?.instances.find((x) => x.designId === designId)
    if (i === undefined) throw new Error(`the pilot project holds no ${designId} on ${file}`)
    return i.instanceId
  }
  const latest = on('home.hbs', 'a4/13')
  const grid = on('home.hbs', 'a17/1')
  const fixture = templates['home.hbs'].instances.find((x) => x.designId === FIXTURE_PICTURE)
  const row = (key, type, bound_to, over = {}) => ({ key, type, group_name: 'homepage', visibility_condition: null, bound_to, ...over })
  return [
    row('show_the_button', 'boolean', { kind: 'control', instanceId: latest, controlKey: 'primary-action' }),
    row('headline_size', 'select', { kind: 'control', instanceId: latest, controlKey: 'headline-size' }, { visibility_condition: { key: 'show_the_button', value: true } }),
    row('sub', 'text', { kind: 'prop', instanceId: latest, path: 'sub' }),
    row('title', 'text', { kind: 'prop', instanceId: grid, path: 'title' }),
    row('accent_colour', 'color', { kind: 'token', token: 'accent' }, { group_name: 'site_wide' }),
    ...(fixture === undefined ? [] : [row('picture', 'image', { kind: 'prop', instanceId: fixture.instanceId, path: 'picture' })]),
  ].map((r, n) => ({ ...r, position: n + 1 }))
}

/** Story 7.12 — the German pilot's two overrides, one carrying its placeholder: what CI's third compile and §80's T1 run
 *  hand `compilePilots` as `{ language: 'de', strings: lib.resolveStrings(PILOT_DE) }`. */
export const PILOT_DE = { 'nav.more': 'Mehr', 'post.reading_time': '{minutes} Min. Lesezeit' }

/** CI's fixed theme identity — `package.json`'s name, version and description. */
export const PILOT_THEME = { name: 'inflozo-pilots', version: '1.0.0', description: 'Pilot sections' }

/** STORY 7.33 — THE ONE COMPILE INPUT: what every project of this file's readers hands `compileTheme` — Paper and its pairing, the
 *  font pool, the module files and Ghost's cards as vendored, Light + Dark, the credit on — so the pilots (CI's and the T1
 *  recorder's) and the library's synthetic themes (`tools/check-library-themes.mjs`) differ in their docs alone. `over` is any
 *  other field of `CompileInput`. Answers everything the compile does, with the project it came from; the instance ids are
 *  read from BOTH maps, since a page 2 is keyed by its page-1 file and the two can share `home.hbs`. */
export function compileProject(project, { theme, postsPerPage = 12, find = library(), modules = moduleSources(), darkEnabled = true, credit = true, ...over } = {}) {
  const { templates, pageTwo } = project
  const compiled = compileTheme(new JSDOM('<body></body>').window.document, {
    templates, pageTwo, library: find, pack: REFERENCE_PACK, postsPerPage, theme, pairing: PAPER.pairing, packName: PAPER.name, fonts: poolFonts, darkEnabled,
    // Story 7.28 — the credit on, as every Free theme and every Pro theme with its switch on: the site doc places no footer, so
    // default.hbs carries the credit's line; `credit: false` compiles it white-labelled, which `textFailures` reads with no exemption
    credit,
    modules, ghostCards: ghostCards(), ...over,
  })
  return { ...compiled, templates, pageTwo, find, credit, instanceIds: [...Object.values(templates), ...Object.values(pageTwo)].flatMap((d) => d.instances.map((i) => i.instanceId)) }
}

/** The pilots' compiled theme — path → text, or a font's bytes — with AD-14's record (`css`), and the project it came from.
 *  Story 7.5: `modules` replaces the files read, for CI's controls. Story 7.13: `cardDesigns` is a stored
 *  `project_treatments.card_designs` record, reaching `package.json`, `cards.css` and `cards.js`.
 *  Story 7.11: `darkEnabled: false` compiles the project Light only — the same three dark built-ins, Color scheme on Light.
 *  Every other option is `CompileInput`'s own, handed straight on (Story 7.33: `compileProject`): `language` and `strings`
 *  (7.12), `routed` (7.16b, §83), `lists` (7.16c, §84), `routes` (7.17, README's routes file), `pictures` and `pictureBytes`
 *  (7.29, §94); and the answer carries `sections`, the fingerprint beside the files (7.21, FR-J16), `pictures` and `iconBytes`,
 *  the facts `themeBudget` weighs (7.29), and `placed` (7.27a). */
export function compilePilots(words, { theme, find: given = library(), pageTwo: overTwo, settings = false, fixture = false, edit, ...over } = {}) {
  if (!theme) throw new Error('compilePilots needs a theme { name, version, description } — CI passes PILOT_THEME')
  const find = fixture ? withFixture(given) : given
  const project = pilotProject(words, find, { fixture })
  // Story 7.10: the recorder's redeploys change the canvas (a control's value, a new start) before compiling again
  edit?.(project)
  return compileProject({ templates: project.templates, pageTwo: overTwo ?? project.pageTwo }, {
    ...over, theme, find, ...(settings === false ? {} : { settings: settings === true ? pilotSettings(project.templates) : settings }),
  })
}

/** A compiled theme's text files alone — a font is bytes, and no text check reads it (Story 7.4). */
export const textFiles = (files) => Object.fromEntries(Object.entries(files).filter(([, b]) => typeof b === 'string'))

/** What each page the recorder reads is made of, by the runtime's own functions (AD-27(d)): a page 1 is its doc, or its
 *  Synthesis Default when untouched; a page 2 is `pageTwoStack`'s. Keyed by file, a page 2 as `{file}#2`. */
export function pageStacks(templates, pageTwo, find = library()) {
  const own = (file) => (templates[file]?.instances.length ? templates[file].instances : rt.synthesize(file, find).instances)
  const two = (file) => rt.pageTwoStack(file, templates[file], pageTwo[file], find).instances
  return {
    'default.hbs': templates['default.hbs']?.instances ?? [],
    'home.hbs': own('home.hbs'), 'index.hbs': two('home.hbs'), 'post.hbs': own('post.hbs'),
    'tag.hbs': own('tag.hbs'), 'tag.hbs#2': two('tag.hbs'), 'author.hbs': own('author.hbs'), 'author.hbs#2': two('author.hbs'),
  }
}

/** `package.json` without its three named marks — FR-J10's `name`, the ruled `author` and FR-J13's marker (Story 7.2) —
 *  the only builder marks a theme may carry. Every other byte of the file is scanned like any emitted file. */
export function unmarked(text) {
  const rest = JSON.parse(text)
  if (rest === null || typeof rest !== 'object' || Array.isArray(rest)) throw new Error('package.json is not an object')
  for (const mark of THEME_MARKS) delete rest[mark]
  return JSON.stringify(rest, null, 2)
}

/** Story 7.26 — README.md without its one named mark (`README_MARK`): on the line that opens with its `before` and ends with its
 *  `after`, both removed and the project's name between them kept — so the scan still reads the customer's words, and the
 *  builder's name anywhere else in README is caught. Story 7.28 — read only while the theme's credit shows (`textFailures`). */
export function unreadme(text) {
  return text.split('\n').map((l) => (l.startsWith(README_MARK.before) && l.endsWith(README_MARK.after) ? l.slice(README_MARK.before.length, l.length - README_MARK.after.length) : l)).join('\n')
}

/** Story 7.28 — a file without the credit's whole lines (`CREDIT_MARKS`: README's last line, the footer's link line), each
 *  compared whole after its indent; any other line naming the builder stays and is caught. Read only while the credit shows. */
export function uncreditedLines(text) {
  return text.split('\n').filter((l) => !CREDIT_MARKS.includes(l.trim())).join('\n')
}

/** Story 7.12 — a locale file without its `credit.*` keys: the catalog's locked credit (S7), which every locale file carries
 *  verbatim, each held equal to the catalog's own words here — so the scan exempts those exact strings and nothing else.
 *  Story 7.28 — read only while the theme's credit shows: a white-labelled theme's locale file carries none (R-306). */
export function uncredited(text) {
  const rest = JSON.parse(text)
  if (rest === null || typeof rest !== 'object' || Array.isArray(rest)) throw new Error('a locale file is not an object')
  for (const key of Object.keys(rest).filter((k) => k.startsWith('credit.'))) {
    if (rest[key] !== lib.CATALOG.keys[key]?.en) throw new Error(`"${key}" is not the catalog's own words`)
    delete rest[key]
  }
  return JSON.stringify(rest, null, 2)
}

/** One text file's fingerprint scan — `[]` when it holds: no C0 character, no builder's name (outside `package.json`'s named
 *  marks, which must parse), no instance id, no internal reference, no generator line, and a template Handlebars 4.7.9
 *  parses. Every file of a compiled theme passes it, and since Story 7.5 every module file too, since its comments ship
 *  inside every theme's `main.js`.
 *  STORY 7.28 — `credit` is the theme's own (`compilePilots`' default, on): while it shows, the credit's marks are exempt as
 *  `package.json`'s are — a locale file's `credit.*`, README's `README_MARK` and each whole line of `CREDIT_MARKS` in README and
 *  `default.hbs`, the two files they are written to; with it
 *  false nothing but `package.json`'s three is, so a stray credit in a white-labelled theme fails here. */
export function textFailures(path, raw, instanceIds = [], { credit = true } = {}) {
  const out = []
  if (/[\u0000-\u0009\u000b-\u001f]/.test(raw)) out.push(`${path}: a control character`)
  let body = raw
  if (path === 'package.json') {
    try { body = unmarked(raw) } catch (e) { return [...out, `package.json: it does not parse — ${e.message}`] }
  } else if (credit && /^locales\/[^/]+\.json$/.test(path)) {
    try { body = uncredited(raw) } catch (e) { return [...out, `${path}: ${e.message}`] }
  } else if (credit && (path === 'README.md' || path === 'default.hbs')) {
    // the two files the credit's lines are written to, and no other: README's last line and default.hbs's link line
    body = uncreditedLines(path === 'README.md' ? unreadme(raw) : raw)
  }
  if (/inflozo/i.test(body)) out.push(`${path}: the builder's name`)
  for (const id of instanceIds) if (body.includes(id)) out.push(`${path}: the instance id ${id}`)
  // DW-339 (Story 7.33): the one scan, anchored to where a note of ours could be — a customer's "Story 3" is theirs
  const notes = internalReferences(path, body)
  if (notes.length > 0) out.push(`${path}: an internal reference (${notes.join(', ')})`)
  if (/generated by|built with/i.test(body)) out.push(`${path}: a generator line`)
  if (path.endsWith('.hbs')) {
    const Handlebars = createRequire(join(REPO, 'packages/theme-compiler/package.json'))('handlebars')
    try { Handlebars.parse(body) } catch (e) { out.push(`${path}: Handlebars 4.7.9 does not parse it — ${String(e.message).split('\n')[0]}`) }
  }
  return out
}

/** What CI and the recorder hold every compiled theme to — `[]` when it holds. Every text file passes `textFailures`; one
 *  `{{{body}}}` and no other triple-stash but `{{{html}}}` as the paywall's first line (the compiler's own
 *  `checkTripleStashes`, called rather than spelled again); a package.json; and AD-34's leak assertions — no consumed
 *  directive, no expression token or user-text marker, every partial referenced but the paywall, which Ghost's
 *  `{{content}}` runs — through the quality gate's `leftovers` (Story 7.8), never spelled again here. Story 7.28: `credit` is
 *  the theme's, handed to `textFailures` (on, as `compilePilots` compiles by default). */
export function themeFailures(all, instanceIds, { credit = true } = {}) {
  const out = []
  // Story 7.4: a font's bytes are no text to scan — only a woff2 under assets/fonts/ may be bytes; Story 7.29: and a bundled
  // picture under assets/images/, by the one name the runtime admits (`BUNDLED_PICTURE_RE`)
  for (const [path, b] of Object.entries(all)) if (typeof b !== 'string' && !/^assets\/fonts\/[a-z0-9-]+\.woff2$/.test(path) && !(path.startsWith('assets/') && BUNDLED_PICTURE_RE.test(path.slice('assets/'.length)))) out.push(`${path}: bytes where a text file belongs`)
  const files = textFiles(all)
  if (files['package.json'] === undefined) out.push('package.json: missing')
  for (const [path, raw] of Object.entries(files)) out.push(...textFailures(path, raw, instanceIds, { credit }))
  // AD-5's ONE spelling (Story 7.3's review): the compiler's check refuses any triple-stash but the two allowed, opens and
  // closes counted apart; the positive half — default.hbs DOES carry {{{body}}} — is this file's
  try { checkTripleStashes(files) } catch (e) { out.push(e.message) }
  if (!/^ *\{\{\{body\}\}\}$/m.test(files['default.hbs'] ?? '')) out.push('default.hbs carries no {{{body}}}')
  out.push(...leftovers(files))
  return out
}

// ── Story 7.4 — FR-G7's strip, measured: `cssFailures` (the spec's Design Notes § The record, and what CI measures) ─────
//
// AN INDEPENDENT ORACLE, never the strip's own code: each placed design's original and emitted sheets are read through
// jsdom's CSSOM into entries — (the `@media` condition, one selector, the declarations) — with selector lists split by this
// file's own splitter; an entry is REACHABLE unless its leading compound begins with the design's root class and no placed
// root matches it (`Element.matches`, its pseudo-classes taken out, since a root can be hovered or focused). The roots are
// the first elements of the compiled section partials, parsed by jsdom — what the theme ships, not what the compiler meant.

/** NFR-2's per-template budget: each template's reachable CSS, gzipped at level 9, at most 50 KB. */
export const CSS_BUDGET = CSS_BUDGET_BYTES   // the package's figure, never a second literal (review, 2026-10-08)

/** `text` split on its top-level commas — outside (), [] and strings. */
function splitList(text) {
  const out = []
  let depth = 0
  let quote = null
  let from = 0
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (c === '\\') { i++; continue }
    if (quote !== null) { if (c === quote) quote = null; continue }
    if (c === '"' || c === "'") quote = c
    else if (c === '(' || c === '[') depth++
    else if (c === ')' || c === ']') depth--
    else if (c === ',' && depth === 0) { out.push(text.slice(from, i)); from = i + 1 }
  }
  return [...out, text.slice(from)].map((s) => s.replace(/\s+/g, ' ').trim()).filter((s) => s !== '')
}

/** A selector's leading compound — the text before its first top-level combinator. */
function leadingCompound(selector) {
  let depth = 0
  for (let i = 0; i < selector.length; i++) {
    const c = selector[i]
    if (c === '\\') { i++; continue }
    if (c === '(' || c === '[') depth++
    else if (c === ')' || c === ']') depth--
    else if (depth === 0 && /[\s>+~]/.test(c)) return selector.slice(0, i)
  }
  return selector
}

/** A compound with its pseudo-classes and pseudo-elements taken out, arguments and all — the state a root could be put in. */
function withoutPseudo(compound) {
  let out = ''
  for (let i = 0; i < compound.length; i++) {
    const c = compound[i]
    if (c === '[') {
      // an unclosed `[` keeps the rest whole — never `i = -1`, which would restart the loop for ever (review, 2026-10-08)
      const end = compound.indexOf(']', i)
      if (end === -1) return out + compound.slice(i)
      out += compound.slice(i, end + 1); i = end; continue
    }
    if (c !== ':') { out += c; continue }
    while (compound[i + 1] === ':') i++
    while (i + 1 < compound.length && /[\w-]/.test(compound[i + 1])) i++
    if (compound[i + 1] === '(') {
      let depth = 0
      for (i++; i < compound.length; i++) { if (compound[i] === '(') depth++; else if (compound[i] === ')' && --depth === 0) break }
    }
  }
  return out
}

/** Does a compound begin with `.root`, and not with a longer name that starts the same way? */
const beginsWith = (compound, root) => compound.startsWith(`.${root}`) && !/^[\w\\-]/.test(compound.slice(root.length + 1))

/** A sheet's entries through jsdom's CSSOM: `{ media, selector, body }`, one per selector; another at-rule is one entry. */
function entriesOf(css) {
  const sheet = new JSDOM(`<style>${css.replace(/<\/style/gi, '<\\/style')}</style>`).window.document.styleSheets[0]
  const out = []
  const walk = (rules, media) => {
    for (const r of rules) {
      if (r.type === 1) for (const selector of splitList(r.selectorText)) out.push({ media, selector, body: r.style.cssText })
      else if (r.type === 4) walk(r.cssRules, media === '' ? r.media.mediaText : `${media} and ${r.media.mediaText}`)
      else out.push({ media, selector: `@rule ${r.type}`, body: r.cssText })
    }
  }
  walk(sheet.cssRules, '')
  return out
}
const shown = (e) => `${e.media === '' ? '' : `@media ${e.media} `}${e.selector} { ${e.body} }`

/** The first element of every compiled section partial — the roots the theme ships. Story 7.10: a promoted control's
 *  attribute holds its setting's `{{#match}}` reader, so the root is read as each value Ghost could put there — one copy
 *  per combination of the literal values between its branches — never as the reader's own text, which no rule names. */
const sectionRoots = (files) => Object.entries(files)
  .filter(([p, b]) => p.startsWith('partials/sections/') && typeof b === 'string')
  // a mustache's own quotes (`"=" "Medium"`) would end the attribute for an HTML parser — Handlebars consumes them first
  .map(([, b]) => new JSDOM(`<body>${b.replace(/\{\{[^}]*\}\}/g, (m) => m.replaceAll('"', "'"))}</body>`).window.document.body.firstElementChild)
  .filter((el) => el !== null)
  .flatMap((el) => {
    let copies = [el]
    for (const { name, value } of [...el.attributes].filter((a) => a.value.includes('{{'))) {
      const values = [...new Set([...value.matchAll(/\}\}([^{}]+)\{\{/g)].map((m) => m[1]))]
      if (values.length === 0) continue   // an expression with no literal branch (`{{url}}`) is no control value
      copies = copies.flatMap((c) => values.map((v) => { const x = c.cloneNode(false); x.setAttribute(name, v); return x }))
    }
    return copies
  })

/**
 * What CI holds the pilot theme's stylesheet to, over `compilePilots`' `{ files, css }`:
 *   1. SOUNDNESS — a reachable entry of a design's original sheet missing from its emitted chunk is a failure;
 *   2. THE GAP — emitted entries no placed root reaches, with their bytes, as a `WARNING FR-G7` line: the check passes;
 *   3. AD-37 — every chunk is a placed design's, and every emitted selector beginning with a library design's root class
 *      begins with its own design's;
 *   4. THE BUDGET — each `reach` template's `css.global` plus its designs' chunks, gzipped at level 9, within `CSS_BUDGET`;
 *      the whole `screen.css` is reported beside it, not gated.
 * Returns `{ failures, warnings, report }`.
 */
export function cssFailures({ files, css }, find = library()) {
  const failures = []
  const warnings = []
  const report = []
  const roots = sectionRoots(files)
  const rootOf = (id) => lib.rootClassOf(find(id)?.html ?? '')
  const libraryRoots = (find.ids ?? []).map((id) => [id, rootOf(id)]).filter(([, r]) => r !== null)
  for (const [id, chunk] of Object.entries(css.sheets)) {
    const entry = find(id)
    if (entry === undefined) { failures.push(`AD-37: screen.css carries a chunk for ${id}, which the library does not hold`); continue }
    const root = rootOf(id)
    const placed = roots.filter((el) => el.classList[0] === root)
    if (placed.length === 0) failures.push(`AD-37: screen.css carries ${id}'s rules, and no compiled section is ${id}`)
    const reachable = (e) => {
      const lead = leadingCompound(e.selector)
      if (root === null || !beginsWith(lead, root)) return true
      try { return placed.some((el) => el.matches(withoutPseudo(lead))) } catch { return true }
    }
    const emitted = entriesOf(chunk)
    const has = new Set(emitted.map(shown))
    for (const e of entriesOf(entry.css)) if (reachable(e) && !has.has(shown(e))) failures.push(`FR-G7: ${id}'s sheet lost a rule a placed root reaches — ${shown(e)}`)
    const dead = emitted.filter((e) => !reachable(e))
    if (dead.length > 0) {
      const bytes = dead.reduce((n, e) => n + Buffer.byteLength(shown(e)), 0)
      warnings.push(`WARNING FR-G7: ${id} ships ${dead.length} rule(s), ${bytes} B, that no placed root reaches — ${dead.map(shown).join(' · ')}`)
    }
    for (const e of emitted) {
      const other = libraryRoots.find(([, r]) => beginsWith(leadingCompound(e.selector), r))
      if (other !== undefined && other[1] !== root) failures.push(`AD-37: ${id}'s chunk carries ${e.selector}, which belongs to ${other[0]}`)
    }
  }
  const gzipped = (text) => gzipSync(Buffer.from(text), { level: 9 }).length
  for (const [file, ids] of Object.entries(css.reach)) {
    const size = gzipped([css.global, ...ids.map((id) => css.sheets[id] ?? '')].join('\n\n'))
    report.push(`${file} ${size} B`)
    if (size > CSS_BUDGET) failures.push(`NFR-2: ${file}'s reachable CSS is ${size} B at gzip level 9, past the ${CSS_BUDGET} B budget`)
  }
  report.push(`screen.css whole ${gzipped(files['assets/css/screen.css'] ?? '')} B (reported, not gated)`)
  return { failures, warnings, report }
}

// ── Story 7.8 — axe-core over a page, as the quality gate follows it ───────────────────────────────────────────────
// QUALITY_RULES names the axe-core rule each of its rules follows; CI (`check-snapshots`, over the pages `readPages`
// assembles) and the T1 recorder (over the pages Ghost renders) run exactly those, in jsdom, with axe-core's own source —
// the root's devDependency, the version the render matrix runs. One spelling, so the two agree on what "axe agrees" means.
const rootRequire = createRequire(join(REPO, 'package.json'))
export const AXE_VERSION = rootRequire('axe-core/package.json').version
const AXE_SOURCE = readFileSync(rootRequire.resolve('axe-core/axe.js'), 'utf8')
/** The axe ids QUALITY_RULES follows, read from the table — never a list of this file's. */
export const axeIds = (rules) => Object.values(rules).flatMap((r) => (r.axe === undefined ? [] : [r.axe]))
/** axe-core's violations of `ids` on one page's HTML, by rule id, sorted; page scripts never run. */
export async function axeOn(page, ids) {
  const dom = new JSDOM(page, { runScripts: 'outside-only', pretendToBeVisual: true })
  try {
    dom.window.eval(AXE_SOURCE)
    const r = await dom.window.axe.run(dom.window.document, { runOnly: { type: 'rule', values: ids }, resultTypes: ['violations'] })
    return r.violations.map((v) => v.id).sort()
  } finally {
    dom.window.close()
  }
}

/** An incompressible chunk of `bytes` characters, the same every run — the budget's control. */
export const incompressible = (bytes) => {
  let out = ''
  for (let h = 'seed'; out.length < bytes;) { h = createHash('sha256').update(h).digest('base64'); out += h }
  return `/* control */\n.zz-1 { content: "${out.slice(0, bytes).replace(/["\\]/g, 'x')}"; }`
}
