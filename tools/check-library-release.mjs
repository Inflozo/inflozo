// Story 7.27a — FR-J14's library release, checked by execution on every `pnpm check`: controls first (a result whose control
// did not pass is not a result), then the record, then the totals — `tools/check-catalog.mjs`'s shape.
//
// One copy of each thing, and this file restates none of them:
// - the RECORD is packages/library/CHANGELOG.json: numbered releases, each its entries and the digest of every unit it changed;
// - the SHAPE and COVERAGE rules, the fold and the kinds are packages/library/src/changelog.ts's;
// - the UNITS are the library on disk — AD-2's data plus the gscan pin — each named exactly as an entry names it:
//     a design `a17/1`             every file in packages/library/designs/a17/1/
//     a category `a17`             designs/a17/content.json
//     a preset by its id `paper`   its entry in packs/packs.json, as canonical JSON
//     `packs`                      the rest of packs.json, minus `presets` and `about`
//     `strings`                    strings/catalog.json
//     `modules`                    modules/, tests excluded
//     `icons`                      icons/tabler.json
//     `fonts`                      fonts/pool.json and fonts/files/
//     `gscan`                      `GSCAN` (@inflozo/theme-compiler/gate), as canonical JSON
//   What is not the library — generated files, sample data, editor-only data, code, licence texts — is `NOT_THE_LIBRARY`'s list,
//   each with its reason: a product fix rides every redeploy;
// - the TOTALS are printed here and stored nowhere.
//
// What it does:
//  1. runs changelog.ts's shape and coverage rules, both ways (`changelogFailures`), and holds every file git lists under
//     packages/library to a unit or to `NOT_THE_LIBRARY` — a new kind of library file cannot slip past the units (the review);
//  2. computes every unit's digest — SHA-256 over its files' sorted relative paths, lengths and bytes, a JSON unit over its
//     canonical JSON — and holds them equal to the fold of the releases, both ways: a unit changed, added or gone with no
//     release fails naming it and its digest now (and `--draft` prints the next release's skeleton);
//  3. holds every id an entry names to a unit the library has (a `catalog key` entry names catalog keys);
//  4. reads every committed CHANGELOG.json from git (a shallow clone only what it holds, said) and holds EACH to the record, failing
//     on a release edited or removed since and naming the commit that held it, so an edit that was itself committed is caught by
//     the commit before it — the fold proves the library equals what the releases say; only history proves a release nobody may
//     edit was not edited to hide a change;
//  5. STORY 7.27b — holds the library's SCHEMAS to every release (FR-J14's backward-compatibility contract; the rules are
//     packages/library/src/contract.ts's): each release's state is the `design.json` and `content.json` of the designs and
//     categories it recorded, read at the commit that first holds that release (the disk, for a release not yet committed —
//     every commit on main deploys, so those states are what production served). Against each, the library now: targets,
//     contexts and content props only grow, a universal narrowing only grows, and a control or a value leaves only through the
//     design's own `migrations` map — held total and not live, and named by a `schema migration` entry in the release it
//     changed in. Release 1 is the baseline; history before it is not compared;
//  6. STORY 7.27c (R-305, DW-414) — holds that NO RELEASE SUPERSEDES THE LAST DESIGN OF A CATEGORY OFFERED ON A FILE: for every
//     category and every file a design may sit on (`NATIVE_FILES`, the membership files and a Routes Manager template), when one
//     of its designs is offered there with nothing superseded (`offeredOn`), one is still offered there with the releases'
//     supersede set — else a stored section of that category on that file has no nearest design and `docRefusal` stops the
//     editor, the export and Ship it ("Nothing fits"). Each failure names the category, the file and the release that emptied it;
//  7. prints the totals.
//
//     node tools/check-library-release.mjs           (Node 24: it imports the packages' TypeScript)
//     node tools/check-library-release.mjs --draft   prints the next release's skeleton and exits 0

import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const REPO = join(dirname(fileURLToPath(import.meta.url)), '..')
const LIBRARY = join(REPO, 'packages/library')
const CHANGELOG_PATH = 'packages/library/CHANGELOG.json'
const DRAFT = process.argv.includes('--draft')
const { changelogFailures, foldDigests, CATEGORY_ID, DESIGN_ID, ENTRY_KINDS, SHARED_UNITS } = await import(join(LIBRARY, 'src/changelog.ts'))
const { mapEntryFailures, mapFailures, schemaFailures } = await import(join(LIBRARY, 'src/contract.ts'))
const { GSCAN } = await import(join(REPO, 'packages/theme-compiler/gate/gscan.ts'))
const { NATIVE_FILES, offeredOn } = await import(join(LIBRARY, 'src/placement.ts'))
const { MEMBERSHIP_FILES } = await import(join(LIBRARY, 'src/vocabulary.ts'))
const TEXT = readFileSync(join(REPO, CHANGELOG_PATH), 'utf8')
const CHANGELOG = JSON.parse(TEXT)

// ─── the units ───────────────────────────────────────────────────────────────────────────────────────────────

const byCode = (a, b) => (a < b ? -1 : a > b ? 1 : 0)
/** EVERY FILE OF THE LIBRARY, as git sees the tree (the review, 2026-11-30): tracked, plus untracked and not ignored — so a stray
 *  ignored file on one machine (an editor's swap file) never moves a digest CI cannot see, and a new design not yet added still
 *  counts. Paths relative to packages/library, `/`-separated, sorted */
const LISTED = execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard', '--', 'packages/library'], { cwd: REPO, encoding: 'utf8' })
  .split('\0').filter(Boolean).map((p) => p.slice('packages/library/'.length)).filter((rel) => existsSync(join(LIBRARY, rel))).sort(byCode)
/** every listed file under `dir`, as its path relative to `dir` */
const filesUnder = (dir) => LISTED.filter((rel) => rel.startsWith(`${dir}/`)).map((rel) => rel.slice(dir.length + 1))
/** WHAT IS NOT THE LIBRARY, each with its reason — every listed file is in a unit or matches one of these, or the guard fails
 *  naming it, so a new kind of library file cannot reach a site outside a release (the review, 2026-11-30) */
const NOT_THE_LIBRARY = [
  [/^(CHANGELOG\.json|package\.json|tsconfig\.json)$/, 'the record and the package'],
  [/^(snapshots|baselines)\/|^baseline\.json$/, 'generated'],
  [/^orbit-weekly\//, 'sample data'],
  [/^(control-groups\.json|contexts\/|fixtures\/)/, 'editor-only data'],
  [/^src\/|^icons\/tabler\.d\.json\.ts$|^modules\/.*\.test\./, 'code and tests'],
  [/^fonts\/licences\/|^icons\/LICENSE-tabler\.txt$/, 'licence texts, shipped verbatim beside what they license'],
]
/** canonical JSON: keys sorted at every depth, so a unit's digest never depends on the order its keys were written in */
const canonical = (v) =>
  v === null || typeof v !== 'object' ? JSON.stringify(v)
  : Array.isArray(v) ? `[${v.map(canonical).join(',')}]`
  : `{${Object.keys(v).filter((k) => v[k] !== undefined).sort(byCode).map((k) => `${JSON.stringify(k)}:${canonical(v[k])}`).join(',')}}`
/** a unit of files: each relative path, its length and its bytes, in path order */
function filesDigest(files) {
  const h = createHash('sha256')
  for (const [rel, bytes] of [...files].sort((a, b) => byCode(a[0], b[0]))) {
    h.update(`${rel}\0${bytes.length}\0`)
    h.update(bytes)
  }
  return h.digest('hex')
}
const jsonDigest = (value) => createHash('sha256').update(canonical(value)).digest('hex')
const read = (path) => readFileSync(join(LIBRARY, path))
const dirUnit = (dir, keep = () => true) => filesDigest(filesUnder(dir).filter(keep).map((rel) => [rel, read(`${dir}/${rel}`)]))

/** EVERY UNIT ON DISK, by its name — the designs and categories from the listing, the presets from packs.json */
function computeUnits() {
  const units = {}
  for (const category of [...new Set(LISTED.flatMap((rel) => /^designs\/(a\d+)\//.exec(rel)?.[1] ?? []))].sort(byCode)) {
    if (LISTED.includes(`designs/${category}/content.json`)) units[category] = filesDigest([['content.json', read(`designs/${category}/content.json`)]])
    for (const n of [...new Set(LISTED.flatMap((rel) => new RegExp(`^designs/${category}/(\\d+)/`).exec(rel)?.[1] ?? []))]) {
      units[`${category}/${n}`] = dirUnit(`designs/${category}/${n}`)
    }
  }
  const packs = JSON.parse(read('packs/packs.json').toString('utf8'))
  for (const preset of packs.presets) units[preset.id] = jsonDigest(preset)
  const { presets: _presets, about: _about, ...rest } = packs
  units.packs = jsonDigest(rest)
  units.strings = filesDigest([['catalog.json', read('strings/catalog.json')]])
  units.modules = dirUnit('modules', (rel) => !/\.test\./.test(rel))
  units.icons = filesDigest([['tabler.json', read('icons/tabler.json')]])
  units.fonts = filesDigest([['pool.json', read('fonts/pool.json')], ...filesUnder('fonts/files').map((rel) => [`files/${rel}`, read(`fonts/files/${rel}`)])])
  units.gscan = jsonDigest(GSCAN)
  return units
}

/** which unit a listed file is in, or null — the same paths `computeUnits` reads */
const unitOfFile = (rel) =>
  /^designs\/(a\d+)\/content\.json$/.exec(rel)?.[1]
  ?? /^designs\/(a\d+\/\d+)\//.exec(rel)?.[1]
  ?? (rel === 'packs/packs.json' ? 'packs' : rel === 'strings/catalog.json' ? 'strings' : rel === 'icons/tabler.json' ? 'icons'
    : rel === 'fonts/pool.json' || rel.startsWith('fonts/files/') ? 'fonts' : rel.startsWith('modules/') && !/\.test\./.test(rel) ? 'modules' : null)

/** 1b — every file of the library is in a unit or named as not the library */
const coverageFailures = (listed) =>
  listed.filter((rel) => unitOfFile(rel) === null && !NOT_THE_LIBRARY.some(([pattern]) => pattern.test(rel)))
    .map((rel) => `packages/library/${rel} — in no unit and not named as outside the library; give it a unit or a reason in NOT_THE_LIBRARY`)

// ─── the checks, each a list of sentences ────────────────────────────────────────────────────────────────────

/** 2 — the fold against the disk, both ways */
function unitFailures(fold, units) {
  const out = []
  for (const [unit, digest] of Object.entries(units)) {
    if (!Object.hasOwn(fold, unit)) out.push(`${unit} — in the library with no release (digest ${digest}); add a release: node tools/check-library-release.mjs --draft`)
    else if (fold[unit] !== digest) out.push(`${unit} — changed since the release that last recorded it (digest now ${digest}); add a release: node tools/check-library-release.mjs --draft`)
  }
  for (const unit of Object.keys(fold)) if (!Object.hasOwn(units, unit)) out.push(`${unit} — recorded by a release and gone from the library; a unit is never removed (designs are superseded, never deleted)`)
  return out
}

/** 3 — every id an entry names is a unit the library has; a `catalog key` entry's ids are catalog keys */
function idFailures(changelog, units) {
  const out = []
  for (const r of changelog.releases) {
    for (const [j, e] of r.entries.entries()) {
      if (e.kind === 'catalog key') continue
      for (const id of e.ids) if (!Object.hasOwn(units, id)) out.push(`release ${r.version}, entry ${j + 1} — "${id}" is no unit of the library`)
    }
  }
  return out
}

/** 4 — a release once committed never changes and never leaves. `previous` is [{ commit, releases }], newest first. EVERY commit
 *  is held to the record as it stands, not only the newest holding a release (the review, 2026-11-30: comparing the newest alone
 *  passed an edit that had itself been committed, since the newest commit IS the edit); each release is named once, at the newest
 *  commit that disagrees with it */
function historyFailures(previous, current) {
  const out = []
  const now = new Map(current.releases.map((r) => [r.version, canonical(r)]))
  const named = new Set()
  for (const { commit, releases } of previous) {
    for (const r of releases) {
      if (typeof r?.version !== 'number' || named.has(r.version)) continue
      if (!now.has(r.version)) out.push(`release ${r.version} — committed at ${commit} and gone now; a committed release is never removed`)
      else if (now.get(r.version) !== canonical(r)) out.push(`release ${r.version} — edited since ${commit} held it; a committed release is immutable — record the change as a new release`)
      else continue
      named.add(r.version)
    }
  }
  return out
}

/** Every committed CHANGELOG.json, newest first. A shallow clone sees only what it holds, and says so: `deploy`'s `vercel build`
 *  runs `pnpm -w check` again on a shallow checkout (`ci.yml`), and CI's check job — full, `fetch-depth: 0`, which `deploy` needs —
 *  is the proof (`check-catalog.mjs`' rule; the review's first push refused a shallow clone and stopped the deploy) */
const SHALLOW = (() => {
  try { return execFileSync('git', ['rev-parse', '--is-shallow-repository'], { cwd: REPO, encoding: 'utf8' }).trim() === 'true' } catch { return false }
})()
const committedChangelogs = () => {
  let commits
  try {
    commits = execFileSync('git', ['log', '--format=%h', '--', CHANGELOG_PATH], { cwd: REPO, encoding: 'utf8' }).split('\n').filter(Boolean)
  } catch (err) {
    throw new Error(`git history unreadable (${err.message.split('\n')[0]}) — the immutable-release check needs a checkout with history`)
  }
  return commits.map((commit) => {
    let text
    try { text = execFileSync('git', ['show', `${commit}:${CHANGELOG_PATH}`], { cwd: REPO, encoding: 'utf8' }) } catch { return null }
    try { return { commit, releases: JSON.parse(text).releases ?? [] } } catch { return { commit, releases: [] } }
  }).filter(Boolean)
}

// ─── 5 · Story 7.27b — the schemas, against each release's state ─────────────────────────────────────────────

/** A unit's `design.json` or `content.json`, as the library holds it now or at a commit (null where that commit holds none) */
const unitJson = (unit, commit) => {
  const rel = DESIGN_ID.test(unit) ? `designs/${unit}/design.json` : `designs/${unit}/content.json`
  try {
    return JSON.parse(commit === null ? read(rel).toString('utf8') : execFileSync('git', ['show', `${commit}:packages/library/${rel}`], { cwd: REPO, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }))
  } catch {
    return null
  }
}
/** the designs and categories among `units`, as `contract.ts`' LibraryState, read at `commit` (null: the disk) — and `unread`, every
 *  one of them that could not be read there. THE REVIEW: an unread unit is a failure, never a unit left out, because `schemaFailures`
 *  skips what a state does not hold — a reader that broke would otherwise pass the contract with nothing compared */
const stateOf = (units, commit) => {
  const state = { designs: {}, categories: {}, unread: [] }
  for (const unit of units) {
    if (!DESIGN_ID.test(unit) && !CATEGORY_ID.test(unit)) continue
    const json = unitJson(unit, commit)
    if (json === null) state.unread.push(`${unit} — its ${DESIGN_ID.test(unit) ? 'design.json' : 'content.json'} could not be read at ${commit ?? 'the disk'}, so no rule could be held against it`)
    else (DESIGN_ID.test(unit) ? state.designs : state.categories)[unit] = json
  }
  return state
}
/** Every release's state, oldest first: the units it recorded, at the commit that FIRST holds it — the oldest of `previous`
 *  (newest first) holding that version — or the disk while no commit holds it */
const releaseStates = (previous) =>
  CHANGELOG.releases.map((release) => {
    const commit = previous.filter((p) => p.releases.some((r) => r?.version === release.version)).at(-1)?.commit ?? null
    return { release, commit, state: stateOf(Object.keys(release.digests ?? {}), commit) }
  })
/** 5 — every rule of the contract over the states: the library now against each, each map total and not live, and each map
 *  that changed at a release named by that release's `schema migration` entry */
function contractFailures(states, now) {
  const out = [...(now.unread ?? []), ...states.flatMap(({ state }) => state.unread ?? [])]
  out.push(...states.flatMap(({ release, state }) => schemaFailures(state, now, release.version)))
  out.push(...mapFailures(now))
  // what each design last stood at, release by release — a map that changed at a release is that release's to name
  const last = { designs: {}, categories: {} }
  for (const [i, { release, state }] of states.entries()) {
    if (i > 0) out.push(...mapEntryFailures(last, state, release))
    Object.assign(last.designs, state.designs)
  }
  return out
}

// ─── 6 · Story 7.27c (R-305) — no release supersedes the last design of a category offered on a file ─────────────

/** every file a design may sit on: the native templates, the membership canvases and one Routes Manager template (a design
 *  listing `custom-{name}.hbs` sits on every one of them alike, `compilesTo`) */
const PLACED_ON = [...NATIVE_FILES, ...MEMBERSHIP_FILES, 'custom-any-route.hbs']
/** 6 — over `designs` (id → design.json) and a changelog's releases, oldest first: each category × file a design is offered on
 *  with nothing superseded and, from some release on, none with what the releases up to it supersede — named once, at that
 *  release. `offered` is `offeredOn`, handed in so a control can take the supersede set out of it */
function lastDesignFailures(designs, changelog, offered = offeredOn) {
  const entries = Object.entries(designs).map(([id, d]) => ({ id, compileTarget: d.compileTarget ?? [], bindingContext: d.bindingContext ?? [] }))
  const categories = [...new Set(entries.map((e) => e.id.split('/')[0]))]
  const out = []
  const named = new Set()
  const superseded = new Set()
  for (const release of changelog.releases ?? []) {
    for (const e of release.entries ?? []) if (e?.kind === 'superseded design') for (const id of e.ids ?? []) superseded.add(id)
    for (const category of categories) {
      const mine = entries.filter((e) => e.id.startsWith(`${category}/`))
      for (const file of PLACED_ON) {
        const key = `${category} · ${file}`
        if (named.has(key) || !mine.some((e) => offered(e, file, new Set()))) continue
        if (mine.some((e) => offered(e, file, superseded))) continue
        named.add(key)
        out.push(`${category} · ${file} — release ${release.version} supersedes the last design of this category offered on this file; a stored section of it there would have no design to fall back to (R-305): keep one, or add its successor first`)
      }
    }
  }
  return out
}

// ─── --draft: the next release's skeleton ────────────────────────────────────────────────────────────────────

const UNITS = computeUnits()
const FOLD = foldDigests(CHANGELOG.releases ?? [])
if (DRAFT) {
  const changed = Object.fromEntries(Object.entries(UNITS).filter(([u, d]) => FOLD[u] !== d))
  const next = (CHANGELOG.releases?.at(-1)?.version ?? 0) + 1
  const ids = Object.keys(changed)
  console.log(ids.length === 0
    ? '\ncheck-library-release: nothing changed since the newest release — no release to cut\n'
    : `\nThe next release, to append to ${CHANGELOG_PATH} (one entry per change; kinds: ${ENTRY_KINDS.join(', ')}):\n\n${JSON.stringify({ version: next, date: new Date().toISOString().slice(0, 10), entries: [{ kind: '…', ids, prose: '…' }], digests: changed }, null, 2)}\n`)
  process.exit(0)
}

let failed = 0
const check = (label, fn) => {
  try {
    const note = fn()
    console.log(`  ok  ${label}${note ? ` — ${note}` : ''}`)
  } catch (e) {
    failed++
    console.log(`  FAIL ${label}\n       ${String(e.message).split('\n').join('\n       ')}`)
  }
}
const mustFail = (failures, pattern, what) => {
  if (!failures.some((f) => pattern.test(f))) throw new Error(`${what} was not caught — got ${JSON.stringify(failures)}`)
  return failures.find((f) => pattern.test(f))
}
const mustPass = (failures, pattern, what) => {
  if (failures.some((f) => pattern.test(f))) throw new Error(`${what} was caught with its check removed — the catch is not the check's: ${JSON.stringify(failures)}`)
}
const clone = () => JSON.parse(TEXT)
/** the record with one more release after its newest, changing `a17/1` to a digest no release holds — so a control whose subject
 *  is a later release has a clean one whatever the record holds */
const withLater = () => {
  const c = clone()
  c.releases.push({ version: c.releases.length + 1, date: '2026-12-01', entries: [{ kind: 'design update', ids: ['a17/1'], prose: 'x' }], digests: { 'a17/1': createHash('sha256').update('a later release').digest('hex') } })
  return c
}

console.log('\nStory 7.27a — the library release\n')

// ── controls: each check, handed its broken subject, fails naming it — and, with the check removed, does not ─────
check('control — a design file edited in memory is named with its new digest, and not with the comparison removed', () => {
  const edited = { ...UNITS, 'a17/1': createHash('sha256').update(`${UNITS['a17/1']}+one byte`).digest('hex') }
  const caught = mustFail(unitFailures(FOLD, edited), /^a17\/1 — changed since .*digest now [0-9a-f]{64}/, 'an edited design')
  // the rest of the subject, the comparison taken out: nothing else sees the edit
  mustPass([...changelogFailures(CHANGELOG), ...idFailures(CHANGELOG, edited)], /a17\/1/, 'an edited design')
  return caught
})
check('control — a unit added with no release, and a unit gone, are each named', () => {
  const { 'a4/13': _gone, ...rest } = UNITS
  mustFail(unitFailures(FOLD, rest), /^a4\/13 — recorded by a release and gone/, 'a removed design')
  return mustFail(unitFailures(FOLD, { ...UNITS, 'a17/9': 'f'.repeat(64) }), /^a17\/9 — in the library with no release/, 'an unreleased design')
})
check('control — a committed release edited in memory to hide a change is named with the commit that held it, also when the edit is itself committed, and not with the history check removed', () => {
  // release 1's digest of a unit a later release recorded again: the fold is unchanged, so only history can see it
  const committed = clone()
  const edited = structuredClone(committed)
  const hidden = Object.keys(edited.releases[0].digests).find((u) => edited.releases.slice(1).some((r) => Object.hasOwn(r.digests, u)))
  if (hidden === undefined) throw new Error('no unit recorded twice to hide a change behind — the control has no subject')
  edited.releases[0].digests[hidden] = '0'.repeat(64)
  const previous = [{ commit: 'abc1234', releases: committed.releases }]
  const caught = mustFail(historyFailures(previous, edited), /^release 1 — edited since abc1234 held it/, 'an edited release')
  // …held to the committed fold, not the disk, so a library edited on disk leaves this control its own result
  mustPass([...changelogFailures(edited), ...unitFailures(foldDigests(edited.releases), FOLD), ...idFailures(edited, UNITS)], /./, 'an edited release')
  // the edit committed: the newest commit holding release 1 IS the edit, and the one before it is what gives it away
  mustFail(historyFailures([{ commit: 'def5678', releases: edited.releases }, ...previous], edited), /^release 1 — edited since abc1234 held it/, 'an edited release, committed')
  mustFail(historyFailures(previous, { releases: edited.releases.slice(1) }), /^release 1 — committed at abc1234 and gone now/, 'a removed release')
  return caught
})
check('control — an uncovered change is named: a release whose digests hold a unit no entry names', () => {
  const c = withLater()
  const last = c.releases.at(-1)
  last.digests = { ...last.digests, icons: 'a'.repeat(64) }
  return mustFail(changelogFailures(c), new RegExp(`^release ${last.version} — icons changed and no entry names it`), 'an uncovered unit')
})
check('control — a strings change is covered by any catalog key entry, and by nothing else', () => {
  const c = withLater()
  c.releases.at(-1).digests = { ...c.releases.at(-1).digests, strings: 'b'.repeat(64) }
  mustFail(changelogFailures(c), /— strings changed and no entry names it/, 'strings with no catalog key entry')
  c.releases.at(-1).entries.push({ kind: 'catalog key', ids: ['nav.menu'], prose: 'y' })
  mustPass(changelogFailures(c), /strings changed/, 'strings with a catalog key entry')
})
for (const [label, mutate, pattern] of [
  ['non-consecutive numbers', (c) => { c.releases.at(-1).version += 1 }, /is at position/],
  ['release 1 with an entry', (c) => { c.releases[0].entries = [{ kind: 'design update', ids: ['a17/1'], prose: 'x' }] }, /^release 1 — release 1 is the baseline/],
  ['an unknown kind', (c) => { c.releases.at(-1).entries[0].kind = 'tweak' }, /"tweak" is not a kind/],
  ['empty prose', (c) => { c.releases.at(-1).entries[0].prose = ' ' }, /its prose is not one line/],
  ['multi-line prose', (c) => { c.releases.at(-1).entries[0].prose = 'one\ntwo' }, /its prose is not one line/],
  ['empty ids', (c) => { c.releases.at(-1).entries[0].ids = [] }, /its ids are empty/],
]) {
  check(`control — bad shape: ${label} is named with its release`, () => {
    const c = withLater()
    mutate(c)
    return mustFail(changelogFailures(c), pattern, label)
  })
}
check('control — the reverse: an unchanged digest re-recorded, an entry naming a unit its release did not change, and a change filed as a new design are each named', () => {
  const same = withLater()
  same.releases.at(-1).digests = { ...same.releases.at(-1).digests, 'a4/13': FOLD['a4/13'] }
  same.releases.at(-1).entries.push({ kind: 'design update', ids: ['a4/13'], prose: 'x' })
  mustFail(changelogFailures(same), /— a4\/13's digest is the one it already had/, 'an unchanged digest re-recorded')
  const unchanged = withLater()
  unchanged.releases.at(-1).entries.push({ kind: 'design update', ids: ['a4/13'], prose: 'x' })
  mustFail(changelogFailures(unchanged), /— names a4\/13, which this release did not change/, 'an entry naming an unchanged unit')
  const filed = withLater()
  filed.releases.at(-1).entries[0].kind = 'new design'
  return mustFail(changelogFailures(filed), /— a17\/1 is not new/, 'a change filed as a new design')
})
check('control — a file in no unit and not named as outside the library is named, and the library\'s own files are each placed', () => {
  mustFail(coverageFailures([...LISTED, 'designs/a17/shared.css', 'presets/new.json']), /^packages\/library\/designs\/a17\/shared\.css — in no unit/, 'a file in no unit')
  mustPass(coverageFailures(['designs/a17/1/index.html', 'designs/a17/content.json', 'packs/packs.json', 'fonts/files/x.woff2', 'modules/core.js', 'src/index.ts', 'modules/core.test.mjs']), /./, 'the units\' own files')
})
check('control — an entry naming no unit of the library is named', () =>
  mustFail(idFailures({ releases: [{ version: 2, entries: [{ kind: 'design update', ids: ['a17/99'], prose: 'x' }] }] }, UNITS), /"a17\/99" is no unit/, 'an id with no unit'))

// Story 7.27b — the contract's controls, in memory, over A17 #1's and A17's shapes as release 1 recorded them (the parts the rules
// read). Held here rather than read from disk, so a library edited on disk leaves the controls their own result (the review of
// 7.27a's rule): the subject on disk is the check below
const NOW = stateOf(Object.keys(UNITS), null)
const SUBJECT = {
  designs: { 'a17/1': { compileTarget: ['home.hbs', 'index.hbs', 'tag.hbs', 'author.hbs', 'custom-{name}.hbs'], bindingContext: ['posts'], controlSchema: [{ name: 'per-row', values: ['two', 'three', 'four'] }, { name: 'first-cell', values: ['off', 'span'] }], universals: { bg: { values: ['base', 'surface', 'contrast'] } } } },
  categories: { a17: { category: 'a17', props: { eyebrow: { type: 'text' }, title: { type: 'richtext', marks: ['strong', 'em', 'u', 'a'] } } } },
}
const AS_RELEASE = [{ release: { version: 1, entries: [], digests: {} }, state: SUBJECT }]
/** the subject with one design or category changed, and a release after it whose state that is */
const changed = (mutate, entries = [{ kind: 'design update', ids: ['a17/1'], prose: 'x' }]) => {
  const next = structuredClone(SUBJECT)
  mutate(next)
  return { next, states: [...AS_RELEASE, { release: { version: 2, entries, digests: {} }, state: next }] }
}
const perRow = (s) => s.designs['a17/1'].controlSchema.find((c) => c.name === 'per-row')
check('control — 7.27b: a value a release offered, gone with no map, is named — and not by the map rules', () => {
  const { next, states } = changed((s) => { perRow(s).values = perRow(s).values.filter((v) => v !== 'four') })
  const caught = mustFail(contractFailures(AS_RELEASE, next), /^a17\/1 · per-row: four — offered at release 1 and gone; keep it or map it/, 'a dropped value')
  mustPass([...mapFailures(next), ...states.slice(1).flatMap(({ release, state }) => mapEntryFailures(SUBJECT, state, release))], /per-row/, 'a dropped value')
  return caught
})
check('control — 7.27b: a compile target lost is named — and not by the map rules', () => {
  const { next } = changed((s) => { s.designs['a17/1'].compileTarget = s.designs['a17/1'].compileTarget.filter((t) => t !== 'tag.hbs') })
  const caught = mustFail(contractFailures(AS_RELEASE, next), /^a17\/1 · compileTarget: tag\.hbs — held at release 1 and gone/, 'a shrunk target')
  mustPass(mapFailures(next), /compileTarget/, 'a shrunk target')
  return caught
})
check('control — 7.27b: a content prop retyped is named — and not by the map rules', () => {
  const { next } = changed((s) => { s.categories.a17.props.eyebrow.type = 'richtext' })
  const caught = mustFail(contractFailures(AS_RELEASE, next), /^a17 · eyebrow: a text at release 1 and a richtext now/, 'a retyped prop')
  mustPass(mapFailures(next), /eyebrow/, 'a retyped prop')
  return caught
})
check('control — 7.27b: a map with no schema migration entry is named — and the same map, total and named, passes', () => {
  const map = (s) => { perRow(s).values = perRow(s).values.filter((v) => v !== 'four'); s.designs['a17/1'].migrations = [{ control: 'per-row', values: { four: 'three' } }] }
  const bare = changed(map)
  const caught = mustFail(contractFailures(bare.states, bare.next), /^a17\/1 · migrations — its map changed at release 2 and no "schema migration" entry names it/, 'a map with no entry')
  // the rest of the contract holds the subject: the map is total and not live
  mustPass([...bare.states.flatMap(({ release, state }) => schemaFailures(state, bare.next, release.version)), ...mapFailures(bare.next)], /./, 'a map with no entry')
  const named = changed(map, [{ kind: 'schema migration', ids: ['a17/1'], prose: 'x' }])
  mustPass(contractFailures(named.states, named.next), /./, 'a total map named by its entry')
  return caught
})
check('control — 7.27b: a map whose source is still offered is named — and not by the schema or entry rules', () => {
  const { next, states } = changed((s) => { s.designs['a17/1'].migrations = [{ control: 'per-row', values: { four: 'three' } }] }, [{ kind: 'schema migration', ids: ['a17/1'], prose: 'x' }])
  // through the subject's own check, so the map rule taken out of it is caught here
  const caught = mustFail(contractFailures(AS_RELEASE, next), /four is still offered — a map's source is never live/, 'a live source')
  mustPass([...schemaFailures(SUBJECT, next, 1), ...states.slice(1).flatMap(({ release, state }) => mapEntryFailures(SUBJECT, state, release))], /./, 'a live source')
  return caught
})
// Story 7.27c (R-305) — over A17 #1's shape again: superseded alone, it is the last of its category offered on its files; beside a
// second design offered where it is, superseding it leaves one. In memory, so a library edited on disk leaves the control its result
const SUPERSEDING = { releases: [{ version: 1, entries: [], digests: {} }, { version: 2, entries: [{ kind: 'superseded design', ids: ['a17/1'], prose: 'x' }], digests: {} }] }
check('control — 7.27c (R-305): a release superseding the last design of a category offered on a file is named with the category, the file and the release — and not with the supersede set taken out of the rule; a second design offered there passes', () => {
  const caught = mustFail(lastDesignFailures(SUBJECT.designs, SUPERSEDING), /^a17 · home\.hbs — release 2 supersedes the last design of this category offered on this file/, 'the last design superseded')
  mustFail(lastDesignFailures(SUBJECT.designs, SUPERSEDING), /^a17 · custom-any-route\.hbs — release 2/, 'the last design superseded, on a Routes Manager template')
  mustPass(lastDesignFailures(SUBJECT.designs, SUPERSEDING, (e, file) => offeredOn(e, file, new Set())), /./, 'the supersede set taken out of the rule')
  mustPass(lastDesignFailures({ ...SUBJECT.designs, 'a17/2': SUBJECT.designs['a17/1'] }, SUPERSEDING), /./, 'a successor beside it')
  return caught
})
check('control — the Review: a unit a release recorded that cannot be read is named, never left out', () => {
  // the reader's own path, at a commit that holds no such design: the state says it was not read, and the contract fails
  const state = stateOf(['a17/1', 'a17/98'], null)
  if (state.designs['a17/1'] === undefined) throw new Error('the reader did not read a17/1 from the disk')
  return mustFail(contractFailures([{ release: { version: 1, entries: [], digests: {} }, state }], NOW), /^a17\/98 — its design\.json could not be read at the disk/, 'an unread unit')
})

// ── the subject ───────────────────────────────────────────────────────────────────────────────────────────────
check(`${CHANGELOG_PATH} has the shape, and every change a release recorded is named by one of its entries`, () => {
  const f = changelogFailures(CHANGELOG)
  if (f.length) throw new Error(f.join('\n'))
})
check('the library on disk equals the fold of the releases, unit by unit, both ways', () => {
  const f = unitFailures(FOLD, UNITS)
  if (f.length) throw new Error(f.join('\n'))
})
check('every file of packages/library is in a unit, or named as outside the library with its reason', () => {
  const f = coverageFailures(LISTED)
  if (f.length) throw new Error(f.join('\n'))
  return `${LISTED.length} files listed by git`
})
check('every id an entry names is a unit of the library', () => {
  const f = idFailures(CHANGELOG, UNITS)
  if (f.length) throw new Error(f.join('\n'))
})
// read once, inside the checks that use it, so an unreadable history fails as a named check rather than a crash (the Review)
let PREVIOUS_READ = null
const previous = () => (PREVIOUS_READ ??= committedChangelogs())
check(`every release of every committed ${CHANGELOG_PATH} is still here, unedited`, () => {
  const PREVIOUS = previous()
  const f = historyFailures(PREVIOUS, CHANGELOG)
  if (f.length) throw new Error(f.join('\n'))
  return `${PREVIOUS.length} committed changelog(s) read${SHALLOW ? ' — a SHALLOW clone, so only what it holds; CI\'s check job reads the whole history' : ''}`
})
check('Story 7.27b — every schema a release held still holds now, or a total map carries it (FR-J14\'s contract)', () => {
  const states = releaseStates(previous())
  const f = contractFailures(states, NOW)
  if (f.length) throw new Error(f.join('\n'))
  const fromDisk = states.filter((s) => s.commit === null).map((s) => s.release.version)
  return `each release read at the commit that first holds it${fromDisk.length > 0 ? `, release ${fromDisk.join(', ')} from the disk (not committed yet)` : ''}${SHALLOW ? ' — a SHALLOW clone, so only what it holds' : ''}`
})

check('Story 7.27c (R-305) — no release supersedes the last design of a category offered on a file', () => {
  const f = lastDesignFailures(NOW.designs, CHANGELOG)
  if (f.length) throw new Error(f.join('\n'))
})

// ── the totals, printed and stored nowhere ────────────────────────────────────────────────────────────────────
const names = Object.keys(UNITS)
const kinds = {
  designs: names.filter((u) => DESIGN_ID.test(u)).length,
  categories: names.filter((u) => CATEGORY_ID.test(u)).length,
  shared: names.filter((u) => SHARED_UNITS.includes(u)).length,
}
const presets = names.length - kinds.designs - kinds.categories - kinds.shared
const version = CHANGELOG.releases?.at(-1)?.version
const entries = (CHANGELOG.releases ?? []).reduce((n, r) => n + (r.entries?.length ?? 0), 0)

if (failed) {
  console.log(`\ncheck-library-release: FAIL — ${failed} check(s) failed\n`)
  process.exit(1)
}
console.log(`\ncheck-library-release: PASS — the library equals release ${version}: ${names.length} units (${kinds.designs} designs, ${kinds.categories} categories, ${presets} presets, ${kinds.shared} shared parts), ${CHANGELOG.releases.length} releases, ${entries} entries\n`)
