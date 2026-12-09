// Story 7.18a — the deploy wizard's one rule (`lib/deploy.ts`), over the spec's I/O matrix: the stages and the rail, the
// version and the name, the staleness hash, Ghost's answers, the compile's refusals in plain words, Pre-flight's rows and
// the words the matrix names.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { CompileRefusal, REFUSAL } from '@inflozo/theme-compiler/refusal'
import type { Finding } from '@inflozo/theme-compiler/gate'
import { SETTING_WORDS } from '@inflozo/section-runtime/custom-settings'
import {
  activateAnswer, activationLost, onward, BACKUP_WORDS, backupOwed, CANCELLABLE, canonical, CHECK_FAILED, checkRows, DEPLOY_WORDS, deployError, endingOf, fileLabel, GHOST_PLANS_HELP, inputsHash,
  isSnapshotError, movedFrom, MOVING, placeOf, refusalWords, SAFETY_PICTURE, SAFETY_WORDS, safetyOffered, SNAPSHOT_CODES, SNAPSHOT_WORDS, snapshotError, STAGE_NAMES, stepNumber, stepOf, STEPS,
  stepsFor, themeNameFor, themeNameOf, thrownCode, UNSTOPPABLE, updatesOwed, uploadAnswer, versionLabel, versionNumber, versionOf, type ShipState,
  editsHash,
  ACCOUNT_COMPILES_PER_HOUR, HOUR_MS, overLimit, SITE_DEPLOYS_PER_HOUR,
  BUDGET_FIRST, EXPORT_WORDS, exportDownloadPath, exportHref, exportPath,
} from './lib/deploy.ts'
import { LOCK_COPY } from './lib/lock.ts'
import { KEYS } from './lib/connect-rule.ts'
import { keysPath } from './lib/connect-rule.ts'
import { REFUSED_COPY } from './lib/journal.ts'

const P = '00000000-0000-4000-8000-0000000000aa'
const answer = (status: number, body: unknown = {}, text = JSON.stringify(body)) => ({ ok: status >= 200 && status < 300, status, body, text })
const ghost = (type: string, extra: Record<string, string> = {}) => ({ errors: [{ type, ...extra }] })

test('the rail is the steps that show, numbered from them; every stage maps to its step (the spec\'s stage table)', () => {
  // Story 7.19: an ordinary deploy is the four (7.18a's pin, kept as the all-false case), a first deploy that offers the Safety
  // net five; Story 7.20a: Backup where it is owed — D1's six-step rail when both show, in D1's order (UX-DR19)
  const none = stepsFor({ safety: false, backup: false })
  const both = stepsFor({ safety: true, backup: true })
  assert.deepEqual(none.map((s) => s.label), ['Destination', 'Check', 'Ship', 'Live'])
  assert.deepEqual(stepsFor({ safety: true, backup: false }).map((s) => s.label), ['Destination', 'Safety net', 'Check', 'Ship', 'Live'])
  assert.deepEqual(stepsFor({ safety: false, backup: true }).map((s) => s.label), ['Destination', 'Backup', 'Check', 'Ship', 'Live'])
  assert.deepEqual(both.map((s) => s.label), ['Destination', 'Safety net', 'Backup', 'Check', 'Ship', 'Live'])
  // Story 7.27a: the Updates step last before Check, only while updates are pending (B14b); every step, all at once, is STEPS
  assert.deepEqual(stepsFor({ safety: false, backup: false, updates: true }).map((s) => s.label), ['Destination', 'Updates', 'Check', 'Ship', 'Live'])
  assert.deepEqual(stepsFor({ safety: true, backup: true, updates: true }), STEPS, 'every step any deploy shows')
  assert.equal(stepNumber('check', stepsFor({ safety: false, backup: false, updates: true })), 3, 'the rail grows: Check is step 3 behind Updates')
  for (const steps of [none, stepsFor({ safety: true, backup: false }), stepsFor({ safety: false, backup: true }), both]) {
    assert.deepEqual(steps.map((s) => stepNumber(s.id, steps)), steps.map((_, i) => i + 1))
  }
  assert.equal(stepNumber('backup', both), 3, 'Backup is step 3 of 6 (D1d\'s caption)')
  assert.equal(stepNumber('check', both), 4)
  assert.equal(stepNumber('check', stepsFor({ safety: true, backup: false })), 3, 'Check is step 3 behind the Safety net')
  assert.equal(stepNumber('check', none), 2)
  for (const stage of ['queued', 'compiling', 'checking', 'awaiting_ship'] as const) assert.equal(stepOf(stage), 'check', stage)
  // Story 7.20a: the capture sits on Ship (B12a); a failure while it ran is S8d′'s, at Ship
  assert.equal(stepOf('snapshotting'), 'ship')
  assert.equal(stepOf('failed', { compiling: { at: 'x' }, snapshotting: { at: 'y' } }), 'ship')
  assert.equal(stepOf('failed', { compiling: { at: 'x' }, snapshotting: { skipped: true } }), 'check', 'a skipped capture entered no stage')
  assert.equal(stepOf('uploading'), 'ship')
  assert.equal(stepOf('activating'), 'ship')
  assert.equal(stepOf('done'), 'live')
  assert.equal(stepOf('cancelled'), 'destination')
  assert.equal(stepOf('failed', { compiling: { at: 'x' } }), 'check', 'blocked at Pre-flight')
  assert.equal(stepOf('failed', { compiling: { at: 'x' }, uploading: { at: 'y' } }), 'ship', 'S8d′')
  // the endings: Live, D2e (asked, not done), D2f (Deploy only)
  assert.equal(endingOf('done', { activated: true }), 'live')
  assert.equal(endingOf('done', { activated: false }, { activating: { at: 'x' } }), 'notLive')
  // Story 7.32 (R-320): asked, and its answer lost — unless it is live after all
  assert.equal(endingOf('done', { activated: false }, { activating: { at: 'x', lost: true } }), 'maybeLive')
  assert.equal(endingOf('done', { activated: true }, { activating: { at: 'x', lost: true } }), 'live')
  assert.equal(endingOf('failed', { activated: false }, { activating: { at: 'x', lost: true } }), null)
  assert.equal(endingOf('done', { activated: false }, {}), 'uploadOnly')
  assert.equal(endingOf('failed', { activated: false }), null)
})

test('the version is n.0.0, shown v{n}; the theme is inflozo-{slug}', () => {
  assert.equal(versionOf(1), '1.0.0')
  assert.equal(versionOf(12), '12.0.0')
  assert.equal(versionLabel(5), 'v5')
  assert.equal(versionNumber('7.0.0'), 7)
  assert.ok(Number.isNaN(versionNumber('1.4.0')), 'a version this rule never writes names no number')
  assert.equal(themeNameOf('field-notes'), 'inflozo-field-notes')
  assert.equal(DEPLOY_WORDS.chip(1, null), 'v1')
  assert.equal(DEPLOY_WORDS.chip(5, 4), 'v4 → v5')
  assert.equal(DEPLOY_WORDS.uploadOnlyCaption(1, null), 'Upload v1, keep your current theme active')
  assert.equal(DEPLOY_WORDS.uploadOnlyCaption(5, 4), 'Upload v5, keep v4 active')
  assert.equal(DEPLOY_WORDS.activateCaption(5), 'Ship v5 and make it live')
})

test('7.24: one rule names the theme — the frozen binding, else inflozo-{slug} or the first free -2, -3 past every other project\'s name on the Ghost', () => {
  const name = (bound: string | null, held: string[]) => themeNameFor({ slug: 'name-test', bound, held })
  assert.equal(name(null, []), 'inflozo-name-test', 'free: the base, unsuffixed')
  assert.equal(name(null, ['inflozo-other']), 'inflozo-name-test', 'the control: another name held changes nothing')
  assert.equal(name(null, ['inflozo-name-test']), 'inflozo-name-test-2', 'held: the first suffix')
  assert.equal(name(null, ['inflozo-name-test', 'inflozo-name-test-2']), 'inflozo-name-test-3', '-2 held too: the next')
  assert.equal(name(null, ['inflozo-name-test-2']), 'inflozo-name-test', '-2 held alone: the base is still free')
  assert.equal(name('inflozo-name-test', ['inflozo-name-test']), 'inflozo-name-test', 'bound beats held: a frozen name never moves')
  assert.equal(name('inflozo-name-test-2', []), 'inflozo-name-test-2', 'bound with nothing held: still the frozen name, never re-derived')
  // D1a's words, as the spec names them (R-170)
  assert.equal(DEPLOY_WORDS.themeNew, 'Theme to be created')
  assert.equal(DEPLOY_WORDS.permanent('ghost6.inflozo.com'), 'This name is permanent for ghost6.inflozo.com. Renaming the project later changes its name in Inflozo only.')
  assert.equal(DEPLOY_WORDS.suffixed('inflozo-name-test', 'ghost6.inflozo.com'), 'inflozo-name-test is already used on ghost6.inflozo.com by another Inflozo project, so this one gets its own name.')
  assert.equal(DEPLOY_WORDS.chipNew(1), 'new theme · v1')
  assert.equal(DEPLOY_WORDS.firstDeployPill, 'first deploy')
})

test('7.24 · R-294: the ending names a theme that landed under another name than D1a\'s box showed — only on a ship that showed "Theme to be created"', () => {
  const shown = { newTheme: true, themeName: 'inflozo-name-test-2' }
  assert.equal(movedFrom(shown, 'inflozo-name-test-3'), 'inflozo-name-test-2', 'claimed meanwhile: the box said -2, -3 landed')
  assert.equal(movedFrom(shown, 'inflozo-name-test-2'), null, 'the control: the name the box showed is the one that landed')
  assert.equal(movedFrom({ newTheme: false, themeName: 'inflozo-name-test' }, 'inflozo-name-test-2'), null, 'a frozen name never moves: no claim over the Theme row')
  assert.equal(movedFrom(shown, null), null, 'no deploy read: nothing said')
  assert.equal(movedFrom(null, 'inflozo-name-test-3'), null)
  assert.equal(DEPLOY_WORDS.themeMoved('inflozo-name-test-3', 'inflozo-name-test-2'), 'It was uploaded as inflozo-name-test-3, because inflozo-name-test-2 was taken by another Inflozo project meanwhile.')
  // Story 7.25's Review (walk 125a, run 2): the page re-read under the wizard knows the landed name — once the ship's own binding
  // is written it says no theme is to be created at all — so the ending compares with the state frozen when Run checks left
  // Destination, never the live prop
  assert.equal(movedFrom({ newTheme: false, themeName: 'inflozo-name-test-3' }, 'inflozo-name-test-3'), null, 'why: the re-read state alone says nothing')
  const wizard = readFileSync('components/editor/deploy-wizard.tsx', 'utf8')
  const runChecks = wizard.slice(wizard.indexOf('const runChecks = async'), wizard.indexOf("setPressed('start')", wizard.indexOf('const runChecks = async')))
  assert.match(runChecks, /shown\.current = ship\n/, 'frozen as Run checks leaves Destination')
  assert.match(wizard, /const shownName = movedFrom\(shown\.current \?\? ship, movedName\)/)
})

test('the staleness hash: the same rows in any key order hash alike; a moved row or another release does not', async () => {
  const rows = { project: { name: 'Notes', slug: 'notes' }, templates: [{ template_key: 'home', doc: { b: 1, a: [1, { z: 2, y: 3 }] } }] }
  const shuffled = { templates: [{ doc: { a: [1, { y: 3, z: 2 }], b: 1 }, template_key: 'home' }], project: { slug: 'notes', name: 'Notes' } }
  assert.equal(canonical(rows), canonical(shuffled))
  const h = await inputsHash(rows, 'abc123')
  assert.match(h, /^[0-9a-f]{64}$/)
  assert.equal(await inputsHash(shuffled, 'abc123'), h)
  assert.notEqual(await inputsHash(rows, 'def456'), h, 'a release moves it')
  assert.notEqual(await inputsHash({ ...rows, project: { name: 'Notes!', slug: 'notes' } }, 'abc123'), h, 'a row moves it')
})

test('uploadAnswer: Ghost\'s answers to the theme upload (F2), each its own code; Ghost\'s text only as detail', () => {
  assert.deepEqual(uploadAnswer(answer(200, { themes: [{ name: 'inflozo-notes' }] })), { ok: true, theme: 'inflozo-notes', active: false })
  assert.deepEqual(uploadAnswer(answer(401, ghost('UnauthorizedError'))), { failed: 'ghost_key_refused' })
  assert.deepEqual(uploadAnswer(answer(500, ghost('InternalServerError', { message: "EEXIST: file already exists, mkdir '/var/x'" }))), { failed: 'deploy_running' })
  assert.deepEqual(uploadAnswer(answer(500, ghost('InternalServerError'))), { failed: 'ghost_unavailable' }, 'a 500 without EEXIST')
  assert.deepEqual(uploadAnswer(answer(422, ghost('ThemeValidationError', { message: 'Theme is not compatible' }))), { failed: 'ghost_theme_refused', detail: 'Theme is not compatible' })
  assert.deepEqual(uploadAnswer(answer(422, ghost('ValidationError'))), { failed: 'ghost_theme_refused' })
  assert.deepEqual(uploadAnswer(answer(403, ghost('HostLimitError'))), { failed: 'ghost_plan_refused' })
  assert.deepEqual(uploadAnswer(answer(413)), { failed: 'theme_too_large' })
  assert.deepEqual(uploadAnswer(answer(415, ghost('UnsupportedMediaTypeError', { code: 'COMPRESSED_TOO_LARGE' }))), { failed: 'theme_too_large' })
  assert.deepEqual(uploadAnswer(answer(422, ghost('ValidationError', { code: 'ENTRY_TOO_LARGE' }))), { failed: 'theme_too_large' })
  assert.deepEqual(uploadAnswer(answer(429)), { failed: 'ghost_unavailable' })
  assert.deepEqual(uploadAnswer(answer(302)), { failed: 'ghost_redirected' })
})

test('activateAnswer: live, the key or the plan refused (failed), or anything else not live (D2e)', () => {
  assert.deepEqual(activateAnswer(answer(200)), { ok: true })
  assert.deepEqual(activateAnswer(answer(401)), { failed: 'ghost_key_refused' })
  assert.deepEqual(activateAnswer(answer(403, ghost('HostLimitError'))), { failed: 'ghost_plan_refused' })
  assert.deepEqual(activateAnswer(answer(422, ghost('ValidationError', { message: 'missing' }))), { notLive: true, detail: 'missing' })
  assert.deepEqual(activateAnswer(answer(503)), { notLive: true })
  // thrown chokepoint errors
  assert.equal(thrownCode(Object.assign(new Error('x'), { name: 'AdminError', code: 'ghost_unreachable' })), 'ghost_unreachable')
  assert.equal(thrownCode(Object.assign(new Error('x'), { name: 'AdminError', code: 'write_not_allowed' })), 'write_not_allowed')
  assert.equal(thrownCode(Object.assign(new Error('x'), { name: 'AdminError', code: 'credential_store_unavailable' })), 'deploy_infrastructure')
  assert.equal(thrownCode(new Error('plain')), 'deploy_infrastructure')
})

test('7.32 (DW-425) an activation is LOST when its outcome is unknown: the call threw — no answer, or ours — or Ghost answered 5xx; never an answer Ghost gave (2xx, a redirect, 4xx, a 429), and never an off-list write, which was not sent', () => {
  for (const thrown of ['ghost_unreachable', 'deploy_infrastructure'] as const) assert.equal(activationLost({ thrown }), true, thrown)
  assert.equal(activationLost({ thrown: 'write_not_allowed' }), false)
  for (const status of [500, 502, 503, 504, 599]) assert.equal(activationLost(answer(status)), true, String(status))
  for (const status of [200, 204, 301, 302, 400, 401, 403, 404, 422, 429, 499]) assert.equal(activationLost(answer(status)), false, String(status))
})

test('7.32 (R-320) the window\'s words for a lost switch, the owner\'s own — and none of D2e\'s claims that the site did not change', () => {
  assert.equal(DEPLOY_WORDS.maybeLiveTitle, 'Your theme is on your site and may already be live.')
  assert.equal(DEPLOY_WORDS.maybeLiveBody(5, 'mayachen.example.com'), "v5 uploaded cleanly, but we lost Ghost's answer when we asked it to switch, so mayachen.example.com may already be showing it. Re-activate v5 to be sure.")
  assert.equal(DEPLOY_WORDS.activatingLost(5), 'Activating v5 · No answer')
  for (const words of [DEPLOY_WORDS.maybeLiveTitle, DEPLOY_WORDS.maybeLiveBody(5, 'x')]) assert.doesNotMatch(words, /nothing on your site changed|isn't live yet|still serving/)
})

test('deployError: each code its sentence and fix (S8d′), the host named; the key\'s fix is Reconnect site at Manage keys', () => {
  const ctx = { host: 'ghost6.inflozo.com', siteId: 'site-1', version: '4.48.9' }
  assert.deepEqual(deployError('ghost_key_refused', ctx), { code: 'ghost_key_refused', message: DEPLOY_WORDS.keyRefused, detail: DEPLOY_WORDS.keyRefusedBody, action: 'Reconnect site', href: keysPath('site-1') })
  assert.equal(deployError('deploy_running', ctx).message, 'Another deploy to this site is already running — try again in a moment.')
  assert.deepEqual(deployError('ghost_plan_refused', ctx), { code: 'ghost_plan_refused', message: DEPLOY_WORDS.plan, action: DEPLOY_WORDS.plans, href: GHOST_PLANS_HELP })
  assert.equal(deployError('ghost_unavailable', ctx).message, 'ghost6.inflozo.com is busy or down right now. Try again in a few minutes.')
  assert.equal(deployError('ghost_unreachable', ctx).message, "We couldn't reach ghost6.inflozo.com. Check it's online, then try again.")
  assert.equal(deployError('ghost_redirected', ctx).message, 'ghost6.inflozo.com now answers at a different address. Reconnect it in Sites.')
  assert.equal(deployError('theme_too_large', ctx).message, 'Your theme is larger than ghost6.inflozo.com accepts.')
  assert.equal(deployError('ghost_version_unsupported', ctx).message, 'Inflozo ships to Ghost 5 and 6. ghost6.inflozo.com runs Ghost 4.48.9.')
  assert.equal(deployError('ghost_theme_refused', { ...ctx, detail: 'Theme is not compatible' }).detail, 'Theme is not compatible')
  for (const code of ['deploy_infrastructure', 'write_not_allowed'] as const) assert.equal(deployError(code, ctx).message, DEPLOY_WORDS.infrastructure, code)
  // Story 7.31 (R-316): once an upload began, never "before anything reached your site" — the site named, or "your site"
  assert.deepEqual(deployError('deploy_lost', ctx), { code: 'deploy_lost', message: "We lost track of this deploy part-way, so your new theme may already be on ghost6.inflozo.com. Check your site, and ship again if it isn't there." })
  assert.equal(deployError('deploy_lost', { host: '' }).message, "We lost track of this deploy part-way, so your new theme may already be on your site. Check your site, and ship again if it isn't there.")
})

test('refusalWords: every REFUSAL class in its plain words with its link; anything else our fault, the compile\'s words only as detail', () => {
  const ctx = { projectId: P, english: (key: string) => (key === 'nav.more' ? 'More' : undefined), names: { 'custom-tutorials-list': 'Tutorials List' } }
  const reached = new Set<string>()
  const said = (kind: keyof typeof REFUSAL, message: string, parts: Record<string, string> = {}) => (reached.add(kind), refusalWords(new CompileRefusal(kind, message, parts), ctx))
  const cases: [ReturnType<typeof said>, string, string | undefined][] = [
    [said('cardDesigns', 'card designs: x'), DEPLOY_WORDS.cardDesigns, `/projects/${P}/cards`],
    [said('language', 'language "xx": no', { code: 'xx' }), 'Your project\'s language "xx" isn\'t one Ghost accepts. Choose it again in Translations.', `/projects/${P}/settings/translations`],
    [said('translation', 'locales/en.json: …', { key: 'nav.more', sentence: 'The “{” in “Más {” is a placeholder.' }), 'The translation of "More" can\'t be used: The “{” in “Más {” is a placeholder. Fix it in Translations.', `/projects/${P}/settings/translations`],
    [said('settingCap', SETTING_WORDS.cap), SETTING_WORDS.cap, `/projects/${P}/settings`],
    [said('settingDeleted', 'x', { setting: 'Sub' }), SETTING_WORDS.deleted('Sub'), `/projects/${P}/settings`],
    [said('settingHidden', 'x', { setting: 'Sub' }), SETTING_WORDS.hidden('Sub'), `/projects/${P}/settings`],
    [said('settingChanged', 'x', { setting: 'Sub' }), SETTING_WORDS.changed('Sub'), `/projects/${P}/settings`],
    [said('settingChanged', 'x', { setting: 'Headline size', section: 'Latest post' }), 'Headline size is in Theme settings, but nothing on your site shows it any more — Latest post now uses a design where it works differently. Delete it in Theme settings, or put back what it controlled.', `/projects/${P}/settings`],
    [said('settingUnread', 'x', { setting: 'Per row', why: 'unpicked' }), DEPLOY_WORDS.unreadSetting('Per row', 'its hand-picked list has nothing picked'), `/projects/${P}/settings`],
    [said('settingUnread', 'x', { setting: 'Alt', why: 'noPicture' }), DEPLOY_WORDS.unreadSetting('Alt', 'its section has no picture to describe'), `/projects/${P}/settings`],
    [said('settingUnread', 'x', { setting: 'Sub', why: 'twice' }), DEPLOY_WORDS.unreadSetting('Sub', 'two settings were made for it at the same moment'), `/projects/${P}/settings`],
    [said('staleDesign', 'x', { file: 'home.hbs', layer: 'Mystery' }), 'Mystery on Home uses a design Inflozo no longer has. Replace it, then ship.', `/projects/${P}`],
    [said('staleDesign', 'x', { file: 'custom-tutorials-list.hbs', layer: 'Grid' }), 'Grid on Tutorials List uses a design Inflozo no longer has. Replace it, then ship.', `/projects/${P}/custom-tutorials-list`],
    [said('darkHook', 'Two sections share a hidden name, so …', { file: 'post.hbs' }), 'Post: Two sections share a hidden name, so …', `/projects/${P}/post`],
  ]
  for (const [error, message, href] of cases) {
    assert.equal(error.code, 'compile_refused', message)
    assert.equal(error.message, message)
    assert.equal(error.href, href, message)
    assert.equal(error.detail, undefined, 'a customer-caused refusal carries no compile words')
  }
  // every class is said by a case above — read off the cases themselves (the review, 2026-10-19: a hand-typed list was
  // compared with REFUSAL's own keys, so a class with no case passed) — and the list cannot grow one this test does not word
  assert.deepEqual([...reached].sort(), Object.keys(REFUSAL).sort())
  // the control: an unclassified throw is our fault; the compile's own words go to detail, never the message
  const ours = refusalWords(new Error('partials/x.hbs: two bodies'), ctx)
  assert.deepEqual(ours, { code: 'compile_failed', message: DEPLOY_WORDS.ourFault, detail: 'partials/x.hbs: two bodies' })
})

test('placeOf: a template or a section partial is its canvas label and the canvas Fix in editor opens; a shared partial or a non-template is none', () => {
  assert.deepEqual(placeOf('home.hbs'), { label: 'Home', canvas: 'home' })
  assert.deepEqual(placeOf('partials/sections/post/sign-up.hbs'), { label: 'Post', canvas: 'post' })
  assert.deepEqual(placeOf('default.hbs'), { label: 'Every page', canvas: 'home' })
  assert.deepEqual(placeOf('partials/sections/default/header.hbs'), { label: 'Every page', canvas: 'home' })
  assert.deepEqual(placeOf('index.hbs'), { label: 'Home page 2', canvas: 'home' })
  assert.deepEqual(placeOf('partials/content-cta.hbs'), { label: 'Paywall', canvas: 'paywall' })
  assert.deepEqual(placeOf('partials/sections/content-cta/box.hbs'), { label: 'Paywall', canvas: 'paywall' })
  assert.deepEqual(placeOf('custom-signup.hbs'), { label: 'Signup', canvas: 'custom-signup' })
  assert.deepEqual(placeOf('custom-tutorials-list.hbs', { 'custom-tutorials-list': 'Tutorials List' }), { label: 'Tutorials List', canvas: 'custom-tutorials-list' })
  for (const none of ['partials/sections/shared/grid.hbs', 'package.json', 'assets/css/screen.css', 'locales/en.json', 'styles']) assert.equal(placeOf(none), null, none)
  assert.equal(fileLabel('tag.hbs'), 'Tag')
  assert.equal(fileLabel('package.json'), null)
})

test('checkRows: counts over BOTH gates, the three pass lines only where they hold, each finding a row with its place and canvas', () => {
  const f = (over: Partial<Finding>): Finding => ({ code: 'x', message: 'm', level: 'warning', fatal: false, refs: [], ...over })
  const gscan = { major: 6 as const, gscan: '6.4.2', blocked: false, errors: [], warnings: [f({ code: 'page_switch_unused', rule: 'GS110-NO-MISSING-PAGE-BUILDER-USAGE', refs: ['page.hbs'] })] }
  const quality = { blocked: false, errors: [], warnings: [f({ code: 'contrast_low', message: 'low', detail: 'd', action: 'a', refs: ['partials/sections/home/hero.hbs'] }), f({ code: 'heading_skip', refs: ['partials/sections/shared/grid.hbs'] })] }
  const clean = checkRows({ gscan, quality }, 6, ['author.hbs', 'default.hbs', 'index.hbs', 'post.hbs', 'tag.hbs'])
  assert.equal(clean.errors, 0)
  assert.equal(clean.warnings, 3)
  assert.equal(clean.blocked, false)
  assert.deepEqual(clean.passes, ['Ghost 6.x compatible', 'Required templates present (author, default, index, post, tag)', 'No deprecated helpers'])
  assert.deepEqual(clean.rows.map((r) => [r.code, r.place, r.canvas]), [['page_switch_unused', 'Page', 'page'], ['contrast_low', 'Home', 'home'], ['heading_skip', null, null]])
  assert.equal(clean.rows[1]?.detail, 'd')
  assert.equal(DEPLOY_WORDS.checkedMeta(clean.errors, clean.warnings), '0 errors · 3 warnings')
  // the control: a blocking error removes the major's pass line, a deprecated helper its own, a missing template its own
  const blocked = checkRows({
    gscan: { ...gscan, blocked: true, errors: [f({ level: 'error', code: 'theme_check_rule', rule: 'GS001-DEPR-USER-GET', refs: ['post.hbs'] })] },
    quality: { blocked: true, errors: [f({ level: 'error', code: 'template_missing', refs: ['tag.hbs'] })], warnings: [] },
  }, 5, ['default.hbs'])
  assert.deepEqual(blocked.passes, [])
  assert.equal(blocked.errors, 2)
  assert.equal(blocked.blocked, true)
  assert.equal(blocked.rows[0]?.level, 'error')
  assert.equal(DEPLOY_WORDS.fixErrors(1), 'Fix the error above to ship.')
  assert.equal(DEPLOY_WORDS.fixErrors(2), 'Fix the 2 errors above to ship.')
  // a checker that could not run checked nothing (the review, 2026-10-19 — production's first Pre-flight showed two passes
  // beside "We couldn't check your theme"): its finding is the one row, and no pass line is drawn
  const couldNot = checkRows({ gscan: { ...gscan, blocked: true, errors: [f({ level: 'error', code: CHECK_FAILED, message: 'We couldn\'t check your theme, so nothing was sent to your site.' })], warnings: [] }, quality }, 6, ['default.hbs'])
  assert.deepEqual(couldNot.passes, [])
  assert.equal(couldNot.rows[0]?.code, CHECK_FAILED)
})

test('R-260\'s row and the other sentences the matrix quotes', () => {
  assert.equal(DEPLOY_WORDS.unlistedOne('Office hours'), '“Office hours” appears on no page — not on Home, not in any collection. Its own address still works.')
  const seven = ['a', 'b', 'c', 'd', 'e', 'f', 'g']
  assert.equal(DEPLOY_WORDS.unlistedMany(seven), '7 posts appear on no page — not on Home, not in any collection: “a”, “b”, “c”, “d”, “e”, and 2 more. Their own addresses still work.')
  assert.equal(DEPLOY_WORDS.unlistedMany(['a', 'b']), '2 posts appear on no page — not on Home, not in any collection: “a”, “b”. Their own addresses still work.')
  assert.equal(DEPLOY_WORDS.unlistedUnread('ghost6.inflozo.com'), "We couldn't read your posts from ghost6.inflozo.com, so we couldn't check that every one appears on a page.")
  assert.equal(DEPLOY_WORDS.compiledMeta(2340, 1536), '2.3s · 1.5 KB')
  assert.equal(DEPLOY_WORDS.notLiveBody(5, null, 'ghost6.inflozo.com'), "v5 uploaded cleanly. Ghost didn't switch to it, so ghost6.inflozo.com is still serving its current theme — nothing on your site changed.")
  assert.equal(DEPLOY_WORDS.uploadOnlyBody(2, 1, 'ghost6.inflozo.com'), 'v2 is on ghost6.inflozo.com and v1 is still what readers see. Make it live whenever you are ready.')
  assert.equal(DEPLOY_WORDS.uploadOnlyTitle, 'Uploaded. Not live yet.')
  assert.equal(DEPLOY_WORDS.sayChecked(1, 0), 'Checks finished: 1 error, 0 warnings.')
})

test('a theme\'s size as the frames draw it: bytes, then KB, then MB, one place', async () => {
  const { themeSize } = await import('./lib/deploy.ts')
  assert.equal(themeSize(900), '900 bytes')
  assert.equal(themeSize(1536), '1.5 KB')
  assert.equal(themeSize(Math.round(2.4 * 1024 * 1024)), '2.4 MB')
  assert.equal(DEPLOY_WORDS.uploadedRow(Math.round(2.4 * 1024 * 1024), 3100), 'Uploaded to Ghost · 2.4 MB · 3.1s')
})

test('R-264: Deploy only\'s guard — greyed with the ruled sentence while this project\'s theme is the live one, free otherwise; Ghost\'s upload answer read for `active`', async () => {
  const { uploadOnlyBlock } = await import('./lib/deploy.ts')
  const site = { id: 's', host: 'ghost6.inflozo.com', url: 'https://ghost6.inflozo.com', version: '6.58.0', capability: 'full' as const, source: null, locale: null, staff: false, declined: false, backupConfirmed: true, hosting: 'self' as const }
  assert.equal(uploadOnlyBlock({ liveHere: true, prev: 1, n: 2, site }), 'v1 is already live on ghost6.inflozo.com, so Ghost would switch to v2 the moment it uploads. Use Deploy & activate.')
  // the controls: another theme live (or none), no site, no state at all
  assert.equal(uploadOnlyBlock({ liveHere: false, prev: 1, n: 2, site }), null)
  assert.equal(uploadOnlyBlock({ liveHere: true, prev: 1, n: 2, site: null }), null)
  assert.equal(uploadOnlyBlock(undefined), null)
  // (b): only an explicit `active: true` reads as live
  assert.deepEqual(uploadAnswer(answer(200, { themes: [{ name: 'inflozo-notes', active: true }] })), { ok: true, theme: 'inflozo-notes', active: true })
  assert.deepEqual(uploadAnswer(answer(200, { themes: [{ name: 'inflozo-notes', active: false }] })), { ok: true, theme: 'inflozo-notes', active: false })
  assert.deepEqual(uploadAnswer(answer(200, { themes: [{ name: 'inflozo-notes', active: 'true' }] })), { ok: true, theme: 'inflozo-notes', active: false })
})

test('7.18b: the new codes, each its sentence and fix — DW-374\'s two name the sites (R-269), the RTL block links to Translations', () => {
  assert.deepEqual(deployError('site_changed', { host: 'ghost6.inflozo.com', to: 'blog.example.com' }), {
    code: 'site_changed', message: 'This project now ships to blog.example.com, not ghost6.inflozo.com, so nothing was sent. Go back and run the checks again.',
  })
  assert.deepEqual(deployError('site_unlinked', { host: 'ghost6.inflozo.com' }), { code: 'site_unlinked', message: 'This project is no longer linked to ghost6.inflozo.com, so nothing was sent.' })
  assert.deepEqual(deployError('rtl_unacknowledged', { host: 'x', projectId: 'p1' }), {
    code: 'rtl_unacknowledged', message: 'Acknowledge it in Translations to ship.', action: 'Open Translations', href: '/projects/p1/settings/translations',
  })
  // Destination's new words (the spec's Words)
  assert.equal(DEPLOY_WORDS.switchSite, 'Switch')
  assert.equal(DEPLOY_WORDS.chooseSite, 'Choose a site')
  assert.equal(DEPLOY_WORDS.planRefused('ghost6.inflozo.com'),
    "Ghost(Pro) refused a custom theme on ghost6.inflozo.com when you last shipped. If you've upgraded the plan since, run the checks and ship — Ghost's answer clears this.")
})

test('R-274 (owner, 2026-10-20): one shorter sentence for edits that have not reached Inflozo — Run checks\' refusal and a switch\'s alike', () => {
  assert.equal(DEPLOY_WORDS.editsUnsent, "Your latest edits haven't reached Inflozo yet. Try again once they're saved.")
})

test('R-275 (Story 7.18c, DW-304): Run checks and Switch say the refusal\'s own sentence, word for word; R-274\'s stays for edits merely unsent', () => {
  const editor = readFileSync('app/(app)/app/(authed)/projects/[id]/(editor)/editor.tsx', 'utf8')
  // the editor's one answer: null (all sent), Can't sync's sentence, or R-274's
  assert.match(editor, /if \(!unsynced\(latest\.current\.journal\)\) return null\n\s*return refused\.current === null \? DEPLOY_WORDS\.editsUnsent : REFUSED_COPY\[refused\.current\]/)
  assert.match(editor, /const unsent = await flushForShip\(\)\n\s*if \(unsent !== null\) return \{ refused: unsent \}/, 'a switch is refused with it, and switchSite is never called')
  const wizard = readFileSync('components/editor/deploy-wizard.tsx', 'utf8')
  assert.match(wizard, /const answer = unsent === null \? await post\(/, 'Run checks starts no job over a refusal')
  assert.match(wizard, /const why = answer === null \? \(unsent \?\? W\.editsUnsent\)/)
  for (const why of ['gone', 'change'] as const) assert.notEqual(REFUSED_COPY[why], DEPLOY_WORDS.editsUnsent)
})


/* ── STORY 7.19 — the first deploy's Safety net (FR-C1, R-278–R-280) ── */

test('7.19: the Safety net is OFFERED on a first deploy to a site with no token and no recorded decline, where Run checks shows — and nowhere else', () => {
  const site = (over: Partial<NonNullable<ShipState['site']>> = {}): NonNullable<ShipState['site']> => ({
    id: 's', host: 'ghost6.inflozo.com', url: 'https://ghost6.inflozo.com', version: '6.58.0', capability: 'full', source: null, locale: 'en', staff: false, declined: false,
    backupConfirmed: false, hosting: 'self', ...over,
  })
  assert.equal(safetyOffered({ site: site(), firstDeploy: true }), true, 'Offered')
  // first deploy × token × declined × capability, each flipped alone
  assert.equal(safetyOffered({ site: site(), firstDeploy: false }), false, 'not the first deploy: a binding exists')
  assert.equal(safetyOffered({ site: site({ staff: true }), firstDeploy: true }), false, 'a token already stored')
  assert.equal(safetyOffered({ site: site({ declined: true }), firstDeploy: true }), false, 'declined before')
  assert.equal(safetyOffered({ site: site({ capability: 'preview_only', source: 'probe' }), firstDeploy: true }), false, 'probed Preview-only: no Run checks')
  assert.equal(safetyOffered({ site: site({ capability: 'preview_only', source: 'deploy_error' }), firstDeploy: true }), true, 'R-270: a refused upload keeps Run checks, so it is offered')
  assert.equal(safetyOffered({ site: null, firstDeploy: true }), false, 'no site')
  assert.equal(safetyOffered(undefined), false)
})

test('7.19: D1b\'s and D1c\'s words — the frame\'s, with the disclosure and the action Manage keys\' own (R-170)', () => {
  assert.equal(DEPLOY_WORDS.next, 'Next')
  assert.equal(SAFETY_WORDS.rail, 'Safety net')
  assert.equal(SAFETY_WORDS.rail, STEPS.find((s) => s.id === 'safety')?.label, 'the rail says the step\'s own name')
  assert.equal(SAFETY_WORDS.title, 'One more step unlocks a safety net')
  assert.equal(SAFETY_WORDS.full, KEYS.staff.full, 'one disclosure, read by both surfaces')
  assert.match(SAFETY_WORDS.full, /^It is a full-Administrator credential: anything that user can do in Ghost Admin, this token can do\.$/)
  assert.ok(KEYS.staff.enables.includes(KEYS.staff.full), 'Manage keys\' row is built from it')
  assert.match(SAFETY_WORDS.who, /an Administrator's is enough/)
  assert.equal(SAFETY_WORDS.add, 'Add token', 'one name for the action: Manage keys\' (D1b draws "Add the token")')
  assert.equal(SAFETY_WORDS.add, KEYS.staff.add)
  assert.equal(SAFETY_WORDS.adding, 'Adding…')
  assert.equal(SAFETY_WORDS.label, KEYS.staff.name)
  assert.equal(SAFETY_WORDS.back, DEPLOY_WORDS.back)
  assert.equal(SAFETY_WORDS.note('ghost6.inflozo.com'), 'Stored encrypted, and only ever sent to ghost6.inflozo.com.')
  assert.deepEqual(SAFETY_WORDS.lost, [
    'No copy of your current theme before we replace it',
    'No check that the live theme changed since we last shipped',
    'routes.yaml uploads by hand, with a guided card',
  ])
  assert.equal(`${SAFETY_WORDS.footBefore}${SAFETY_WORDS.footKeys}${SAFETY_WORDS.footAfter}`, 'You can add it any time from Manage keys.')
  // R-279: the owner's screenshot, its real size (the `<img>`'s width/height), served from `public/`
  const png = readFileSync(`public${SAFETY_PICTURE.src}`)
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [SAFETY_PICTURE.width, SAFETY_PICTURE.height])
  assert.ok(png.equals(readFileSync('../../_bmad-output/planning-artifacts/user-provided-assets/Staff-access-token-screen.png')), 'byte for byte the owner\'s file')
})

test('7.19: the token is never asked at connect — the connect wizard draws no token field and names no KEYS.staff word', () => {
  const wizard = readFileSync('app/(app)/app/(authed)/sites/connect-wizard.tsx', 'utf8')
  assert.doesNotMatch(wizard, /staff_token/)
  assert.doesNotMatch(wizard, /KEYS\.staff/)
  // the control: the same read finds the field where it IS drawn
  assert.match(readFileSync('app/(app)/app/(authed)/sites/keys-panel.tsx', 'utf8'), /name="staff_token"/)
})


/* ── STORY 7.20a — the backup gate and the pre-Inflozo snapshot (FR-J13, F7, D1d/D1d′/D1e, B12a/B12b) ── */

const gateSite = (over: Partial<NonNullable<ShipState['site']>> = {}): NonNullable<ShipState['site']> => ({
  id: 's', host: 'ghost6.inflozo.com', url: 'https://ghost6.inflozo.com', version: '6.58.0', capability: 'full', source: null, locale: 'en', staff: false, declined: false,
  backupConfirmed: false, hosting: 'self', ...over,
})

test('7.20a: the Backup step is OWED where Run checks shows and the site has no recorded confirmation — first deploy or not — and nowhere else', () => {
  assert.equal(backupOwed({ site: gateSite() }), true, 'Owed')
  assert.equal(backupOwed({ site: gateSite({ backupConfirmed: true }) }), false, 'confirmed once for the site')
  assert.equal(backupOwed({ site: gateSite({ staff: true, declined: true }) }), true, 'a token or a decline answers the Safety net, not the gate')
  assert.equal(backupOwed({ site: gateSite({ capability: 'preview_only', source: 'probe' }) }), false, 'probed Preview-only: no Run checks')
  assert.equal(backupOwed({ site: gateSite({ capability: 'preview_only', source: 'deploy_error' }) }), true, 'R-270: Run checks stays')
  assert.equal(backupOwed({ site: null }), false)
  assert.equal(backupOwed(undefined), false)
  // D1c's Continue and a kept Add token go on to Backup while it is owed and unconfirmed — one rule
  assert.equal(onward({ backup: true, confirmed: false }), 'backup')
  assert.equal(onward({ backup: true, confirmed: true }), 'checks')
  assert.equal(onward({ backup: false, confirmed: false }), 'checks')
  // Story 7.27a — the ONE onward rule: Backup first while owed, then Updates while pending and not consented, else the checks
  assert.equal(onward({ backup: true, confirmed: false, updates: true, consented: false }), 'backup', 'Backup before Updates')
  assert.equal(onward({ backup: true, confirmed: true, updates: true, consented: false }), 'updates')
  assert.equal(onward({ backup: false, confirmed: false, updates: true, consented: false }), 'updates')
  assert.equal(onward({ backup: false, confirmed: false, updates: true, consented: true }), 'checks', 'consented once in the mount: straight to the checks')
  assert.equal(onward({ backup: false, confirmed: false, updates: false, consented: false }), 'checks')
})

test('7.20a: shipStateOf reads the gate\'s two columns — a confirmation that could not be read counts as owed, and the host is null until probed', async () => {
  const { shipStateOf } = await import('./lib/deploy.ts')
  const of = (site: Record<string, unknown>) => shipStateOf({
    projectId: P, slug: 'notes', language: 'en', rtlAckAt: null, overridden: false, sites: [], linking: [], siteId: 's',
    site: { url: 'https://ghost6.inflozo.com', ghost_version: '6.58.0', capability: 'full', disconnected_at: null, ...site },
    deploys: [], bindings: [], held: [], liveHere: false, required: [],
  }).site
  assert.equal(of({ backup_confirmed_at: '2026-10-26T10:00:00Z' })?.backupConfirmed, true)
  assert.equal(of({ backup_confirmed_at: null })?.backupConfirmed, false)
  assert.equal(of({})?.backupConfirmed, false, 'a value the read did not carry is owed')
  assert.equal(of({ hosted_by_ghost: true })?.hosting, 'ghost_pro')
  assert.equal(of({ hosted_by_ghost: false })?.hosting, 'self')
  assert.equal(of({ hosted_by_ghost: null })?.hosting, null)
  assert.equal(of({})?.hosting, null)
})

test('7.20a: the capture stage — cancellable and moving (B12a\'s live Cancel), never unstoppable; its failure named from B12a\'s own title', () => {
  assert.ok(CANCELLABLE.includes('snapshotting'))
  assert.ok(MOVING.includes('snapshotting'))
  assert.ok(!UNSTOPPABLE.includes('snapshotting'), 'Esc closes the wizard but not the job, as during Check')
  assert.ok(!CANCELLABLE.includes('uploading'), 'the control: the lever ends where Ghost\'s writes begin')
  assert.equal(STAGE_NAMES.snapshotting, 'Archiving your current theme')
})

test('7.20a: B12b\'s three causes — one code for an unreadable list, each body by cause, the request and Ghost\'s status kept', () => {
  assert.deepEqual([...SNAPSHOT_CODES], ['snapshot_needs_token', 'snapshot_token_refused', 'snapshot_failed'])
  const needs = deployError('snapshot_needs_token', { host: 'ghost6.inflozo.com', request: 'GET /ghost/api/admin/themes/', status: 403 })
  assert.deepEqual(needs, { code: 'snapshot_needs_token', message: SNAPSHOT_WORDS.noToken, request: 'GET /ghost/api/admin/themes/', status: 403 })
  assert.equal(snapshotError('snapshot_token_refused', 'GET /ghost/api/admin/themes/', 401).message, SNAPSHOT_WORDS.tokenRefused)
  // our store's refusal is ours (the review, 2026-10-26): the infrastructure sentence, never "Ghost didn't hand over"
  assert.deepEqual(snapshotError('snapshot_failed', 'Storage'), { code: 'snapshot_failed', message: DEPLOY_WORDS.infrastructure, request: 'Storage' }, 'no status where Ghost did not answer')
  assert.equal(snapshotError('snapshot_failed', 'GET /ghost/api/admin/themes/casper/download/', 503).message, SNAPSHOT_WORDS.other, 'the control: Ghost\'s refusal is Ghost\'s')
  assert.equal(SNAPSHOT_WORDS.request('GET /ghost/api/admin/themes/', 501), 'GET /ghost/api/admin/themes/ → 501')
  assert.equal(SNAPSHOT_WORDS.request('Storage'), 'Storage')
  assert.ok(isSnapshotError(needs))
  assert.ok(!isSnapshotError({ code: 'ghost_unavailable', message: 'x' }), 'the control: another envelope is not B12b\'s')
  assert.ok(!isSnapshotError({ code: 'snapshot_failed', message: 'x', level: 'error', fatal: false, refs: [] }), 'nor a gate finding')
  assert.ok(!isSnapshotError(null))
  // "this site", not "this project" (R-278's grain); Ghost's own label, never "Settings → Design" alone
  assert.match(SNAPSHOT_WORDS.noToken, /this site doesn't have one/)
  assert.equal(`${SNAPSHOT_WORDS.placeBefore}${SNAPSHOT_WORDS.placeLink}${SNAPSHOT_WORDS.placeAfter}`,
    'Ghost keeps your previous theme under Settings → Design & branding, so you can put it back yourself if you need to.')
  assert.equal(SNAPSHOT_WORDS.addToken, KEYS.staff.add, 'R-170: one name for the action (B12b draws "Add the token")')
  assert.equal(SNAPSHOT_WORDS.checking, DEPLOY_WORDS.checked)
})

test('7.20a: the gate\'s words — the frame\'s own, the reason singular at one, the rail the step\'s own name', () => {
  assert.equal(BACKUP_WORDS.rail, STEPS.find((s) => s.id === 'backup')?.label)
  assert.equal(BACKUP_WORDS.title, 'Back your site up before we replace the theme')
  assert.equal(BACKUP_WORDS.sub.self('orbitweekly.com'), 'Self-hosted Ghost · orbitweekly.com')
  assert.equal(BACKUP_WORDS.sub.ghost_pro('orbitweekly.com'), 'Ghost(Pro) · orbitweekly.com')
  assert.equal(BACKUP_WORDS.sub.unknown('orbitweekly.com'), 'orbitweekly.com')
  assert.equal(BACKUP_WORDS.remaining(2), '2 rows still to tick, then the confirmation above.')
  assert.equal(BACKUP_WORDS.remaining(1), '1 row still to tick, then the confirmation above.')
  // R-283 (owner, 2026-10-26): the friendly advice and its lead-in in the owner's words (Question 4), and the confirm reworded to
  // the two files (Question 3); the shortcut, the Ghost(Pro) block and the five rows Inflozo never writes are gone
  assert.equal(BACKUP_WORDS.advice.eyebrow, 'OPTIONAL, BUT RECOMMENDED')
  assert.equal(BACKUP_WORDS.advice.body, 'We recommend keeping a backup of your Ghost site. In Ghost Admin you can download your content, members, redirects and post analytics at any time. Inflozo never changes any of these, so this is up to you.')
  assert.equal(BACKUP_WORDS.advice.help, "Ghost's help on exports ↗")
  assert.equal(BACKUP_WORDS.leadIn, 'To continue, save a copy of the two things Inflozo writes:')
  assert.equal(BACKUP_WORDS.confirm, 'I have a copy of my theme and routes.yaml, and I understand Inflozo will replace my theme.')
  assert.deepEqual(Object.keys(BACKUP_WORDS.rows), ['theme', 'routes'])
  for (const gone of ['lead', 'shortcutChip', 'shortcutHolds', 'shortcut', 'shortcutNote', 'shortcutTicked', 'inArchive', 'pro', 'proInk']) {
    assert.ok(!(gone in BACKUP_WORDS), `${gone}: dropped by R-283`)
  }
  assert.equal(BACKUP_WORDS.oneLeft, 'One confirmation left.')
  assert.equal(BACKUP_WORDS.downloadFailed(403), "Ghost didn't hand over the file (403). Use the help link on this row to download it from Ghost Admin.")
  assert.equal(BACKUP_WORDS.runChecks, DEPLOY_WORDS.runChecks)
  assert.equal(BACKUP_WORDS.back, DEPLOY_WORDS.back)
})

test('7.20a: the Download glyph is Tabler\'s own `download` outline, path for path (R-130)', () => {
  const tabler = JSON.parse(readFileSync('../../packages/library/icons/tabler.json', 'utf8'))
  const want = (tabler.icons.download.outline as [string, { d: string }][]).map(([, a]) => a.d)
  const icons = readFileSync('components/kit/icons.tsx', 'utf8')
  const glyph = icons.slice(icons.indexOf('export const Download'), icons.indexOf(')\n', icons.indexOf('export const Download')))
  assert.deepEqual([...glyph.matchAll(/<path d="([^"]+)" \/>/g)].map((m) => m[1]), want)
})

// ── Story 7.21 — the one door's drift rules, read from the route's own source (`lock.test.ts`' way: no request is made here) ──

const DEPLOY_ROUTE = readFileSync('app/(app)/app/(authed)/projects/[id]/deploy/route.ts', 'utf8')
const LIVE_ROUTE = readFileSync('app/(app)/app/(authed)/projects/[id]/deploy/live/route.ts', 'utf8')
const sliceOf = (source: string, from: string, to: string) => {
  const at = source.indexOf(from)
  assert.ok(at > -1, `the route still has ${from}`)
  const end = source.indexOf(to, at)
  assert.ok(end > at, `…and ${to} after it`)
  return source.slice(at, end)
}

test('7.21: POST takes `overwrite` as a boolean or absent, and `ship` answers 409 "Drift found" over a found drift without it — BEFORE any work is handed on — then hands the word to `ship()`', () => {
  // RE-EXPECTED by Story 7.27a: the body also takes `library`
  assert.match(DEPLOY_ROUTE, /const \{ intent, session, job, mode, withoutSnapshot, overwrite, library \} = body/)
  assert.match(DEPLOY_ROUTE, /if \(overwrite !== undefined && typeof overwrite !== 'boolean'\) return no\(400, 'Bad overwrite'\)/)
  const shipArm = sliceOf(DEPLOY_ROUTE, "if (act === 'ship') {", '\n  }\n')
  const refuse = shipArm.indexOf("if (row.stage_timings?.drift?.kind === 'found' && overwrite !== true) return no(409, 'Drift found')")
  assert.ok(refuse > -1, 'the 409')
  assert.ok(refuse < shipArm.indexOf('after(() => ship('), 'refused before the ship is handed on')
  assert.match(shipArm, /ship\(\{ jobId: row\.id, userId: user\.id, mode: mode as Mode, withoutSnapshot: withoutSnapshot === true, overwrite: overwrite === true \}, DEPLOY_IO\)/)
})

test('7.21: the live copy\'s route — the job read on the caller\'s own session, this project\'s with a FOUND drift or a 404; a 60-second signed URL named {theme}-live.zip and a 303 (AD-13); NoSuchKey a 404, any other signing failure a 502', () => {
  assert.match(LIVE_ROUTE, /\(await supabaseServer\(\)\)\.from\('deploy_jobs'\)/, 'whose job it is is RLS\'s to answer')
  assert.match(LIVE_ROUTE, /job\.project_id !== projectId \|\| drift\?\.kind !== 'found'/)
  assert.match(LIVE_ROUTE, /const SIGNED_URL_TTL_S = 60\n/)
  assert.match(LIVE_ROUTE, /createSignedUrl\(liveCopyPath\(projectId, job\.site_id\), SIGNED_URL_TTL_S, \{ download: liveFileName\(theme\)/)
  assert.match(LIVE_ROUTE, /code === 'NoSuchKey'\) \{[\s\S]*?return no\(404, 'Not found'\)/)
  assert.match(LIVE_ROUTE, /return no\(502, 'Could not prepare that download'\)/)
  // RE-EXPECTED by Story 7.23b (DW-391): the 303 — or, to the editor's follower, `200 { url }` — is the one helper's
  assert.match(LIVE_ROUTE, /return signedAnswer\(request, signed\.signedUrl\)/)
  assert.doesNotMatch(LIVE_ROUTE, /\.download\(/, 'no bytes through a function body')
})

test('R-291: the Roll back confirm\'s Download — `history/live` reads the project and its link on the CALLER\'S session (RLS: another account\'s is a 404), signs the check\'s OWN copy (`historyCopyPath`, never Ship it\'s) for 60 seconds named {theme}-live.zip with `?theme=` a plain name or "theme", and answers a 303 (AD-13); signed-out a 303 to sign in; NoSuchKey a 404, any other signing failure a 502', () => {
  const route = readFileSync('app/(app)/app/(authed)/projects/[id]/history/live/route.ts', 'utf8')
  // RE-EXPECTED by Story 7.23b (DW-391): signed out is the one helper's — the 303 to sign in, or `401` to the editor's follower
  assert.match(route, /if \(!\(await currentUser\(\)\)\) return signInAnswer\(request\)/)
  assert.match(route, /if \(!isUuid\(projectId\)\) return no\(404, 'Not found'\)/)
  assert.match(route, /\(await supabaseServer\(\)\)\.from\('projects'\)\.select\('linked_site_id'\)\.eq\('id', projectId\)\.maybeSingle\(\)/, 'whose project it is is RLS\'s to answer')
  assert.match(route, /if \(!project \|\| typeof project\.linked_site_id !== 'string'\) return no\(404, 'Not found'\)/)
  assert.match(route, /const SIGNED_URL_TTL_S = 60\n/)
  assert.match(route, /createSignedUrl\(historyCopyPath\(projectId, project\.linked_site_id\), SIGNED_URL_TTL_S, \{ download: liveFileName\(theme\) \}\)/)
  assert.doesNotMatch(flatOf(route), /liveCopyPath/, 'never Ship it\'s copy')
  assert.match(route, /const PLAIN = \/\^\[\\w\.-\]\{1,120\}\$\/\n/)
  assert.match(route, /const theme = PLAIN\.test\(asked\) \? asked : 'theme'/)
  assert.match(route, /code === 'NoSuchKey'\) \{[\s\S]*?return no\(404, 'Not found'\)/)
  assert.match(route, /return no\(502, 'Could not prepare that download'\)/)
  assert.match(route, /return signedAnswer\(request, signed\.signedUrl\)/)
  assert.doesNotMatch(route, /\.download\(/, 'no bytes through a function body')
})

test('7.23b (DW-391): the three signed-download routes answer through ONE helper — signed out `signInAnswer`, signed `signedAnswer` — and nothing else redirects; their 404s and 502s are unchanged (the helper\'s JSON and 303 answers are `signed-download.test.ts`\')', () => {
  const routes = {
    snapshot: readFileSync('app/(app)/app/snapshots/[id]/download/route.ts', 'utf8'),
    deployLive: LIVE_ROUTE,
    historyLive: readFileSync('app/(app)/app/(authed)/projects/[id]/history/live/route.ts', 'utf8'),
    // Story 7.26 (DW-405): the export's Download joins them
    exportDownload: readFileSync('app/(app)/app/(authed)/projects/[id]/export/download/route.ts', 'utf8'),
  }
  for (const [name, source] of Object.entries(routes)) {
    const flat = flatOf(source)
    assert.match(flat, /import \{ signedAnswer, signInAnswer \} from '@\/lib\/signed-download'/, name)
    assert.match(flat, /if \(!\(await currentUser\(\)\)\) return signInAnswer\(request\)/, `${name}: signed out`)
    assert.match(flat, /return signedAnswer\(request, signed\.signedUrl\)/, `${name}: signed`)
    assert.doesNotMatch(flat, /NextResponse\.redirect|Response\.redirect/, `${name}: no redirect of its own`)
    assert.equal((flat.match(/createSignedUrl\(/g) ?? []).length, 1, `${name}: one signed URL`)
    assert.ok(flat.indexOf('signInAnswer(request)') < flat.indexOf('createSignedUrl('), `${name}: signed out before anything is read`)
  }
  assert.match(flatOf(routes.snapshot), /if \(!snapshot\?\.storage_path\) return notFound/, 'Story 2.5\'s 404 unchanged')
})

// ── Story 7.22 — the History drawer's door, the number that goes on, the immutable put — read from the files' own source ──

const HISTORY_ROUTE = readFileSync('app/(app)/app/(authed)/projects/[id]/history/route.ts', 'utf8')
const flatOf = (source: string) => source.replace(/\/\*[^]*?\*\/|\/\/[^\n]*/g, ' ').replace(/\s+/g, ' ')

test('7.22: the history route — GET lists the stored versions on the CALLER\'S session (RLS), every site, newest first; POST pins through pin_version with the plan\'s number from resolveEntitlement (409 cap, 404 gone) and unpins with a plain update scoped by user and project; no-store on every answer', () => {
  const flat = flatOf(HISTORY_ROUTE)
  assert.match(flat, /export const dynamic = 'force-dynamic'/)
  const get = sliceOf(flat, 'export async function GET', 'export async function POST')
  assert.ok(get.indexOf('currentUser()') < get.indexOf('supabaseServer()') && get.includes("if (!isUuid(projectId)) return no(404, 'Not found')"))
  assert.match(get, /const sb = await supabaseServer\(\)/, 'the list is the caller\'s, read through RLS')
  assert.doesNotMatch(get, /supabaseAdmin/, 'never the service role for the list')
  // RE-EXPECTED by Story 7.23a (DW-400): newest ACCEPTED first — `historyAnswer` orders the rows by `accepted_at`, no longer the query
  assert.match(get, /\.in\('status', \['uploaded', 'live'\]\) \.not\('artifact_path', 'is', null\)/, 'stored versions only (isStoredVersion) — a pruned one is absent, never greyed')
  assert.match(get, /const answer = historyAnswer\(\{/, 'newest accepted first (`lib/retention.ts`)')
  assert.doesNotMatch(get, /\.eq\('site_id'/, 'every site: one list per project')
  const post = flat.slice(flat.indexOf('export async function POST'))
  assert.ok(post.indexOf('currentUser()') < post.indexOf("isUuid(projectId)") && post.indexOf("isUuid(deploy)") < post.indexOf('resolveEntitlement'))
  assert.match(post, /if \(typeof pinned !== 'boolean'\) return no\(400, 'Bad pinned'\)/)
  assert.match(post, /const \{ caps \} = await resolveEntitlement\(user\.id\)/, 'AD-28: the plan from the one resolver')
  assert.match(post, /rpc\('pin_version', \{ p_deploy: deploy, p_user: user\.id, p_cap: caps\.history \}\)/, 'FR-J7: the database counts and pins, with the server\'s number')
  assert.match(post, /if \(data === 'cap'\) return no\(409, /)
  assert.match(post, /if \(data === 'gone'\) return no\(404, 'Not found'\)/)
  const unpin = sliceOf(post, 'if (!pinned) {', 'const { caps }')
  assert.match(unpin, /\.update\(\{ pinned: false \}\) \.eq\('id', deploy\) \.eq\('user_id', user\.id\) \.eq\('project_id', projectId\)/, 'unpinning is a plain update, never refused, scoped by user and project')
  assert.doesNotMatch(unpin, /rpc|resolveEntitlement/)
  assert.doesNotMatch(flat, /holdsLock|edit_locks/, 'a history control needs no edit lock (R-192)')
  assert.equal((HISTORY_ROUTE.match(/new NextResponse\(body, \{ status, headers: NO_STORE \}\)|NextResponse\.json\(body, \{ status, headers: NO_STORE \}\)/g) ?? []).length, 2, 'both answer shapes carry no-store')
})

test('7.23a: the history route\'s act branch — POST `{ deploy, act: \'live\' }` is the put-back over its real io, answered 200 `{ outcome }`, 404 gone, 409 `{ code }`, 422 Ghost\'s check with its detail, 502 the code and message, every answer no-store, inside `maxDuration = 300`; the GET reads the manifests of only the rows `heavyIds` names, on the caller\'s session', () => {
  const flat = flatOf(HISTORY_ROUTE)
  assert.match(flat, /export const maxDuration = 300/)
  const act = sliceOf(flat, 'if (act !== undefined) {', "if (typeof pinned !== 'boolean')")
  assert.ok(flat.indexOf("isUuid(deploy)") < flat.indexOf('if (act !== undefined) {'), 'the deploy id is judged first')
  // RE-EXPECTED by R-291: the act is `live` (the put-back) or `check` (the drift check before a Roll back), answered alike
  assert.match(act, /if \(act !== 'live' && act !== 'check'\) return no\(400, 'Bad act'\)/)
  assert.match(act, /const asked = \{ userId: user\.id, projectId, deployId: deploy, now: new Date\(\) \}/)
  assert.match(act, /const outcome = act === 'check' \? await checkBeforePutBack\(PUT_BACK_IO, asked\) : await putBack\(PUT_BACK_IO, asked\)/)
  assert.match(act, /if \(typeof outcome === 'object' && 'drift' in outcome\) return json\(200, \{ drift: outcome\.drift \}\)/, 'R-291: the check\'s record, 200')
  // RE-EXPECTED by Story 7.23b: the answers are one function, `answered`, which the restore answers through too
  assert.match(act, /return answered\(outcome\)/)
  const answeredFn = sliceOf(flat, 'function answered(', 'export async function GET')
  for (const line of [/if \(outcome === 'live' \|\| outcome === 'uploaded'\) return json\(200, \{ outcome \}\)/]) assert.match(answeredFn, line)
  assert.match(answeredFn, /if \(outcome === 'gone'\) return no\(404, 'Not found'\)/)
  assert.match(answeredFn, /if \(outcome === 'live-already'\) return json\(409, \{ code: 'live' \}\)/)
  assert.match(answeredFn, /if \(typeof outcome === 'string'\) return json\(409, \{ code: outcome \}\)/)
  assert.match(answeredFn, /if \(code === 'ghost_theme_refused'\) return json\(422, \{ code, \.\.\.\(detail === undefined \? \{\} : \{ detail \}\) \}\)/)
  assert.match(answeredFn, /return json\(502, \{ code, message \}\)/)
  const get = sliceOf(flat, 'export async function GET', 'export async function POST')
  assert.match(get, /const ids = heavyIds\(rows\)/)
  assert.match(get, /sb\.from\('deploys'\)\.select\('id, content_manifest, preflight'\)\.in\('id', ids\)/, 'the manifests of the named rows alone, through RLS')
  assert.doesNotMatch(get, /supabaseAdmin/)
})

test('7.23b: the history route — GET carries the LINKED site\'s saved original, read on the caller\'s session (RLS), never another site\'s; POST `{ act: \'restore\', snapshot, captured }` is checked before `deploy`, its id a uuid and its capture a time, `restoreOriginal` over the put-back\'s io, answered as the act branch is', () => {
  const flat = flatOf(HISTORY_ROUTE)
  const get = sliceOf(flat, 'export async function GET', 'export async function POST')
  assert.match(get, /sb\.from\('site_snapshots'\)\.select\('id, site_id, theme_name, theme_version, captured_at, sites\(url\)'\)/, 'the user\'s own rows, through RLS')
  // the linked site's alone, and none with no link: `historyAnswer`'s pick (`originalOf`, `retention.test.ts` holds it), handed every row read
  assert.match(get, /historyAnswer\(\{ linkedSiteId, saved: \(originals\.data \?\? \[\]\) as unknown as SavedOriginal\[\],/)
  assert.match(get, /originals\.error\)/, 'a failed read is the history\'s failure, never a missing row')
  assert.doesNotMatch(get, /supabaseAdmin/)
  const post = flat.slice(flat.indexOf('export async function POST'))
  const restore = sliceOf(post, "if (act === 'restore') {", "if (typeof deploy !== 'string'")
  // Story 7.23b's review: the row History drew is its id AND its capture (a later capture keeps the id)
  assert.match(restore, /if \(typeof snapshot !== 'string' \|\| !isUuid\(snapshot\) \|\| typeof captured !== 'string' \|\| Number\.isNaN\(Date\.parse\(captured\)\)\) return no\(400, 'Bad snapshot'\)/)
  assert.match(restore, /return answered\(await restoreOriginal\(PUT_BACK_IO, \{ userId: user\.id, projectId, snapshotId: snapshot, captured, now: new Date\(\) \}\)\)/)
  // …and the editor sends exactly that: the drawn row's id and `capturedAt`, to this route (the harness seam aside) — through History's
  // one set of requests since Story 7.23c (`history-requests.ts`, which the editor and the phone's card both use)
  const requests = flatOf(readFileSync('components/editor/history-requests.ts', 'utf8'))
  assert.match(requests, /const url = `\$\{prefix\}\$\{historyPath\(projectId\)\}`/)
  assert.match(requests, /const answer = await fetch\(url, \{ method: 'POST', headers: \{ 'content-type': 'application\/json' \}, body: JSON\.stringify\(body\) \}\)/)
  assert.match(requests, /restore: async \(snapshot, captured\) => \{ if \(seams\.historyRestore\) return seams\.historyRestore\(projectId, snapshot, captured\) const \{ status, body \} = await post\(\{ snapshot, captured, act: 'restore' \}\)/)
  assert.match(flatOf(readFileSync('app/(app)/app/(authed)/projects/[id]/(editor)/editor.tsx', 'utf8')), /restore=\{async \(snapshot, captured\) => landed\(await historyCalls\.restore\(snapshot, captured\)\)\}/)
  assert.match(flatOf(readFileSync('components/editor/deploy-history.tsx', 'utf8')), /await restore\(original\.id, original\.capturedAt\)/)
  assert.ok(post.indexOf('currentUser()') < post.indexOf("if (act === 'restore')") && post.indexOf("isUuid(projectId)") < post.indexOf("if (act === 'restore')"))
})

test('7.22 (DW-372): the next version is ONE function — `project-input.ts` and `shipStateOf` both read `nextVersion`, and nothing counts rows any more', () => {
  const input = readFileSync('server/deploy/project-input.ts', 'utf8')
  const deploy = readFileSync('lib/deploy.ts', 'utf8')
  // RE-EXPECTED by Story 7.26: the export numbers from its own `exports` rows, through the same function
  assert.match(input, /const n = siteId === null \? nextVersion\(\(must\(exported, 'the exports'\) \?\? \[\]\) as \{ version: string \}\[\]\) : nextVersion\(uploads\)/)
  assert.match(deploy, /n: nextVersion\(rows\),/)
  for (const [name, source] of [['project-input.ts', input], ['lib/deploy.ts', deploy]] as const) {
    assert.doesNotMatch(flatOf(source), /uploads\.length \+ 1|rows\.length \+ 1/, `${name} counts rows`)
  }
})

test('7.22 (NFR-4): an artefact\'s put never overwrites — `upsert` only for the live copy\'s `replace`; and DW-396\'s live copy is refused for a job whose record says it was not kept', () => {
  const io = flatOf(readFileSync('server/deploy/deploy-io.ts', 'utf8'))
  assert.match(io, /async put\(path, bytes, opts\) \{ ok\(await supabaseAdmin\(\)\.storage\.from\(BUCKET\)\.upload\(path, bytes, \{ contentType: 'application\/zip', upsert: opts\?\.replace === true \}\)/)
  assert.doesNotMatch(io, /upsert: true/)
  const run = flatOf(readFileSync('server/deploy/run.ts', 'utf8'))
  assert.match(run, /io\.artifacts\.put\(liveCopyPath\(job\.project_id, job\.site_id\), answer\.bytes, \{ replace: true \}\)/, 'the live copy alone overwrites')
  assert.match(run, /io\.artifacts\.put\(path, zip\)\)/, 'the artefact asks no overwrite')
  assert.match(LIVE_ROUTE, /drift\.kept === false/, 'an earlier check\'s copy is never served for a check that kept none')
})

// ── Story 7.25 — the two counts' one rule, their words, and the route's two doors ──

test('7.25 — `overLimit`: none, and cap − 1, go (null); at cap, the minutes until the oldest counted one leaves the hour; one outside the hour is not counted; the minutes round UP, never below 1 nor above 60; past cap, the one whose leaving brings the count under it', () => {
  const now = new Date('2026-11-27T12:00:00.000Z')
  const ago = (ms: number) => new Date(now.getTime() - ms).toISOString()
  const min = 60_000
  assert.equal(overLimit([], 10, now), null)
  assert.equal(overLimit(Array.from({ length: 9 }, (_, i) => ago(i * min)), 10, now), null, 'cap − 1')
  assert.equal(overLimit(Array.from({ length: 10 }, (_, i) => ago((48 - i) * min)), 10, now), 12, 'the oldest 48 min ago: 12 minutes')
  assert.equal(overLimit([...Array.from({ length: 9 }, (_, i) => ago(i * min)), ago(HOUR_MS + 1)], 10, now), null, 'one just outside the hour is not counted')
  assert.equal(overLimit(Array.from({ length: 10 }, (_, i) => ago(48 * min + 1 - i)), 10, now), 12, 'rounded up: 11 min 59.999 s is 12')
  assert.equal(overLimit(Array.from({ length: 10 }, () => ago(HOUR_MS - 1000)), 10, now), 1, 'a second to go is 1 minute, never 0')
  assert.equal(overLimit(Array.from({ length: 10 }, () => new Date(now.getTime() + 5000).toISOString()), 10, now), 60, 'a stamp a moment ahead of this clock counts, at most 60')
  // past the cap (Roll backs are never refused): 12 in the hour, the 3rd oldest's leaving brings it to 9
  assert.equal(overLimit([ago(50 * min), ago(40 * min), ago(30 * min), ...Array.from({ length: 9 }, () => ago(min))], 10, now), 30)
  assert.equal(overLimit(['not a time', ...Array.from({ length: 9 }, () => ago(min))], 10, now), null, 'an unreadable stamp is not counted')
})

test('7.25 — the two sentences, from the constants: 10 a site, 60 an account (R-295), "1 minute" else "{n} minutes", the host named; each is its code\'s envelope', () => {
  assert.equal(SITE_DEPLOYS_PER_HOUR, 10)
  assert.equal(ACCOUNT_COMPILES_PER_HOUR, 60)
  assert.equal(DEPLOY_WORDS.siteLimit('ghost6.inflozo.com', 12), 'Inflozo ships to one site at most 10 times an hour. You can ship to ghost6.inflozo.com again in 12 minutes.')
  assert.equal(DEPLOY_WORDS.siteLimit('a.example', 1), 'Inflozo ships to one site at most 10 times an hour. You can ship to a.example again in 1 minute.')
  assert.equal(DEPLOY_WORDS.budget(10), 'Your account has built 60 themes in the last hour, the most Inflozo builds in an hour. You can run checks again in 10 minutes.')
  assert.equal(DEPLOY_WORDS.budget(1), 'Your account has built 60 themes in the last hour, the most Inflozo builds in an hour. You can run checks again in 1 minute.')
  const lib = readFileSync('lib/deploy.ts', 'utf8')
  const words = lib.slice(lib.indexOf('  siteLimit: (host'), lib.indexOf('\n', lib.indexOf('  budget: (minutes')))
  assert.match(words, /\$\{SITE_DEPLOYS_PER_HOUR\}/)
  // RE-EXPECTED by Story 7.26 (R-170): the budget opens with `BUDGET_FIRST`, the one sentence the export's refusal shares — and
  // that constant is the one carrying the number
  assert.match(words, /\$\{BUDGET_FIRST\}/)
  assert.match(lib, /export const BUDGET_FIRST = `Your account has built \$\{ACCOUNT_COMPILES_PER_HOUR\} themes in the last hour/)
  assert.doesNotMatch(words, /\b10 times|\b60 themes/, 'the numbers are the constants\' alone')
  assert.deepEqual(deployError('deploy_rate_limited', { host: 'ghost6.inflozo.com', minutes: 12 }), { code: 'deploy_rate_limited', message: DEPLOY_WORDS.siteLimit('ghost6.inflozo.com', 12) })
  assert.deepEqual(deployError('compile_budget', { host: '', minutes: 7 }), { code: 'compile_budget', message: DEPLOY_WORDS.budget(7) })
})

test('7.25 — the one door: Run checks asks `compileBudget` before `start(` and Ship it asks `siteLimit` before `after(() => ship(` — after its own refusals — each a 429 with the envelope as JSON and a 502 when the count cannot be read; Re-activate and Cancel ask neither', () => {
  const preflightArm = sliceOf(DEPLOY_ROUTE, "if (act === 'preflight') {", '\n  }\n')
  const budget = preflightArm.indexOf('await compileBudget({ userId: user.id }, DEPLOY_IO)')
  assert.ok(budget > -1, 'the budget asked')
  assert.ok(budget < preflightArm.indexOf('start('), 'before the row is inserted')
  assert.match(preflightArm, /if \(budget === undefined\) return no\(502, /)
  assert.match(preflightArm, /if \(budget !== null\) return json\(429, budget\)/)
  const shipArm = sliceOf(DEPLOY_ROUTE, "if (act === 'ship') {", '\n  }\n')
  const limit = shipArm.indexOf('await siteLimit({ siteId: row.site_id, userId: user.id }, DEPLOY_IO)')
  assert.ok(limit > -1, 'the limit asked')
  assert.ok(limit > shipArm.indexOf("return no(409, 'Drift found')"), 'after the arm\'s own refusals')
  assert.ok(limit < shipArm.indexOf('after(() => ship('), 'before the ship is handed on')
  assert.match(shipArm, /if \(limited === undefined\) return no\(502, /)
  assert.match(shipArm, /if \(limited !== null\) return json\(429, limited\)/)
  const rest = DEPLOY_ROUTE.slice(DEPLOY_ROUTE.indexOf("if (act === 'cancel')"), DEPLOY_ROUTE.indexOf('export async function GET'))
  const reactivate = rest.slice(rest.indexOf('// re-activate'))
  assert.doesNotMatch(reactivate, /siteLimit|compileBudget/, 'Re-activate is never limited')
  assert.doesNotMatch(DEPLOY_ROUTE.slice(DEPLOY_ROUTE.indexOf("if (act === 'cancel')"), DEPLOY_ROUTE.indexOf("if (act === 'ship')")), /siteLimit|compileBudget/, 'nor Cancel')
})

test('7.25 — the wizard keeps a 429\'s message and says it where a refusal is said: `post` reads the envelope, `runChecks` and `press` put it in their refusal line', () => {
  const wizard = readFileSync('components/editor/deploy-wizard.tsx', 'utf8')
  const post = wizard.slice(wizard.indexOf('const post = async'), wizard.indexOf('const back = () =>'))
  assert.match(post, /if \(answer\.status === 429\) \{/)
  assert.match(post, /\.message/)
  const runChecks = wizard.slice(wizard.indexOf('const runChecks = async'), wizard.indexOf('setPressed(null)\n    setView(null)', wizard.indexOf('const runChecks = async')))
  assert.match(runChecks, /\(answer\.message \?\? W\.infrastructure\)/)
  assert.match(runChecks, /setRefused\(why\)/)
  const press = wizard.slice(wizard.indexOf('const press = async'), wizard.indexOf('const unstoppable ='))
  assert.match(press, /\(answer\.message \?\? W\.infrastructure\)/)
  assert.match(press, /setRefused\(why\)/)
  // the Review (2026-11-27): only OUR two codes' sentence is kept — a 429 from anything in front of the route is never said
  assert.match(post, /body\?\.code === 'deploy_rate_limited' \|\| body\?\.code === 'compile_budget'/)
  assert.match(post, /\.\.\.\(ours \? \{ message: body\.message as string \} : \{\}\)/)
})

test('7.25 (the Review) — the reads the limits and DW-373 rest on, as `deploy-io.ts` writes them: `resting` returns the three moving Pre-flight stages beside `awaiting_ship`; each count is scoped by `user_id` (the site\'s also by `site_id`) over the right column; a failed count is logged by code at the route', () => {
  const io = readFileSync('server/deploy/deploy-io.ts', 'utf8')
  const member = (head: string) => io.slice(io.indexOf(head), io.indexOf('\n    },\n', io.indexOf(head)))
  assert.match(member('async resting('), /\.in\('stage', \['awaiting_ship', 'queued', 'compiling', 'checking'\]\)/)
  assert.match(member('async resting('), /\.eq\('project_id', projectId\)\.eq\('site_id', siteId\)\.eq\('user_id', userId\)/)
  const site = member('async site({ siteId, userId })')
  assert.match(site, /from\('sites'\)\.select\('url, deploy_rate_limit_exempt'\)\.eq\('id', siteId\)\.eq\('user_id', userId\)/)
  const accepted = member('async accepted({ siteId, userId, since })')
  assert.match(accepted, /from\('deploys'\)\.select\('accepted_at'\)\.eq\('site_id', siteId\)\.eq\('user_id', userId\)\.gte\('accepted_at', since\)/)
  const started = member('async started({ userId, since })')
  assert.match(started, /from\('deploy_jobs'\)\.select\('started_at'\)\.eq\('user_id', userId\)\.gte\('started_at', since\)/)
  assert.doesNotMatch(started, /site_id/, 'any site or none: Story 7.26\'s export rides a row with a null site_id')
  assert.match(DEPLOY_ROUTE, /console\.error\('projects\/deploy: the compile budget could not be read', \{ code:/)
  assert.match(DEPLOY_ROUTE, /console\.error\('projects\/deploy: the deploy limit could not be read', \{ code:/)
})

// ── Story 7.26 — the export's door, its download, and its words ──

const EXPORT_ROUTE = readFileSync('app/(app)/app/(authed)/projects/[id]/export/route.ts', 'utf8')
const EXPORT_DOWNLOAD = readFileSync('app/(app)/app/(authed)/projects/[id]/export/download/route.ts', 'utf8')

test('7.26 — the export\'s door: the lock (`holdsLock`) answers 423 BEFORE the budget is asked, and the budget — the same count, asked for the export\'s sentence — before `startExport(`; a 429 is the envelope as JSON, a failed count a 502; the work in `after()`; GET answers only this project\'s export row (site_id null)', () => {
  const post = sliceOf(EXPORT_ROUTE, 'export async function POST', 'export async function GET')
  const lock = post.indexOf("if (!(await holdsLock(projectId, session))) return no(423, ")
  const budget = post.indexOf("await compileBudget({ userId: user.id, for: 'export' }, DEPLOY_IO)")
  const insert = post.indexOf('startExport(')
  assert.ok(lock > -1 && budget > -1 && insert > -1, 'the lock, the budget and the insert')
  assert.ok(lock < budget && budget < insert, 'the lock, then the budget, then the row')
  assert.match(post, /if \(budget === undefined\) return no\(502, /)
  assert.match(post, /if \(budget !== null\) return json\(429, budget\)/)
  assert.match(post, /after\(\(\) => exportTheme\(\{ jobId: made\.id, userId: user\.id \}, DEPLOY_IO\)\)/)
  assert.match(post, /return json\(202, \{ job: made\.id \}\)/)
  assert.match(EXPORT_ROUTE, /export const maxDuration = 300\n/)
  assert.doesNotMatch(post, /plan|entitle|linked_site_id/, 'no plan, entitlement or site is asked: every plan exports, a project with no site too')
  const get = sliceOf(EXPORT_ROUTE, 'export async function GET', '\n}\n')
  assert.match(get, /row\.project_id !== projectId \|\| row\.site_id !== null\) return no\(404, 'Not found'\)/)
  assert.match(get, /exportView\(\{ jobId, userId: user\.id \}, DEPLOY_IO\)/)
  assert.match(get, /if \(row === undefined\) return no\(502, /, 'a failed read is a 502, never a 404')
  // and the deploy route never moves an export's row (RE-EXPECTED by Story 7.27c: a session without the lock is answered 423 there)
  assert.match(DEPLOY_ROUTE, /row\.project_id !== projectId \|\| row\.site_id === null\) return held \? no\(404, 'Not found'\) : locked\(\)/)
})

test('7.26 — the export\'s download: signed out `signInAnswer`; the project and its newest `exports` row on the caller\'s OWN session (RLS), none a 404; the project\'s one object signed for 60 seconds as inflozo-{slug}.zip; NoSuchKey a 404, any other failure a 502; `signedAnswer`; no bytes through the function', () => {
  const flat = flatOf(EXPORT_DOWNLOAD)
  assert.match(flat, /if \(!\(await currentUser\(\)\)\) return signInAnswer\(request\)/)
  assert.match(flat, /db\.from\('exports'\)\.select\('version'\)\.eq\('project_id', projectId\)\.order\('created_at', \{ ascending: false \}\)\.limit\(1\)/)
  assert.match(flat, /const db = await supabaseServer\(\)/, 'whose export it is is RLS\'s to answer')
  assert.match(flat, /\(exported\.data \?\? \[\]\)\.length === 0\) return no\(404, 'Not found'\)/)
  assert.match(flat, /const SIGNED_URL_TTL_S = 60 /)
  assert.match(flat, /createSignedUrl\(exportPath\(projectId\), SIGNED_URL_TTL_S, \{ download: `\$\{name\}\.zip` \}\)/)
  assert.match(flat, /themeNameFor\(\{ slug: String\(project\.data\.slug\), bound: null, held: \[\] \}\)/)
  assert.match(flat, /code === 'NoSuchKey'\) \{[\s\S]*?return no\(404, 'Not found'\)/)
  assert.match(flat, /return no\(502, 'Could not prepare that download'\)/)
  assert.match(flat, /return signedAnswer\(request, signed\.signedUrl\)/)
  assert.doesNotMatch(flat, /\.download\(/, 'no bytes through a function body')
})

test('7.26 — the export\'s one object and its two addresses', () => {
  assert.equal(exportPath(P), `${P}/export.zip`)
  assert.equal(exportHref(P), `/projects/${P}/export`)
  assert.equal(exportDownloadPath(P), `/projects/${P}/export/download`)
})

test('7.26 (R-170) — the words: the two budget sentences share their first (`BUDGET_FIRST`, from the constant) and part at when; EXPORT_WORDS as the spec writes them, its rows S8b\'s own; S8a′\'s sentence; `compile_budget` said in the export\'s words when it asks', () => {
  assert.equal(BUDGET_FIRST, `Your account has built ${ACCOUNT_COMPILES_PER_HOUR} themes in the last hour, the most Inflozo builds in an hour.`)
  assert.ok(DEPLOY_WORDS.budget(3).startsWith(`${BUDGET_FIRST} `) && EXPORT_WORDS.budget(3).startsWith(`${BUDGET_FIRST} `))
  assert.equal(EXPORT_WORDS.budget(12), 'Your account has built 60 themes in the last hour, the most Inflozo builds in an hour. You can download your theme again in 12 minutes.')
  assert.equal(EXPORT_WORDS.budget(1), 'Your account has built 60 themes in the last hour, the most Inflozo builds in an hour. You can download your theme again in 1 minute.')
  const lib = readFileSync('lib/deploy.ts', 'utf8')
  const exportWords = lib.slice(lib.indexOf('export const EXPORT_WORDS = {'), lib.indexOf('} as const', lib.indexOf('export const EXPORT_WORDS = {')))
  assert.doesNotMatch(exportWords, /60 themes|Compiling your theme|Ghost will love it/, 'derived from the constants and S8b\'s own rows, never restated')
  assert.equal(EXPORT_WORDS.row, 'Download theme')
  assert.equal(EXPORT_WORDS.title, EXPORT_WORDS.row)
  assert.equal(EXPORT_WORDS.caption, 'Zip of the compiled Ghost theme')
  assert.equal(EXPORT_WORDS.body, 'We compile and check your theme, then your browser downloads it as a zip.')
  assert.equal(EXPORT_WORDS.compilingRow, DEPLOY_WORDS.compilingRow)
  assert.equal(EXPORT_WORDS.checkingRow, DEPLOY_WORDS.checkingRow)
  assert.equal(EXPORT_WORDS.compiled, DEPLOY_WORDS.compiled)
  assert.equal(EXPORT_WORDS.checked, DEPLOY_WORDS.checked)
  assert.equal(EXPORT_WORDS.checkedMeta(2), DEPLOY_WORDS.checkedMeta(0, 2))
  assert.equal(EXPORT_WORDS.ready, 'Your theme is downloading. The README inside says how to install it.')
  assert.equal(EXPORT_WORDS.again, 'Download again')
  assert.equal(EXPORT_WORDS.infrastructure, 'Something went wrong on our side while building your theme. Try again.')
  assert.equal(DEPLOY_WORDS.previewOnly, "This site's Ghost(Pro) plan doesn't accept custom themes at all — not over the API, and not in Ghost Admin. Download your theme — it installs on a self-hosted Ghost, or on a Ghost(Pro) plan that allows custom themes.")
  assert.deepEqual(deployError('compile_budget', { host: '', minutes: 7, for: 'export' }), { code: 'compile_budget', message: EXPORT_WORDS.budget(7) })
  assert.deepEqual(deployError('compile_budget', { host: '', minutes: 7 }), { code: 'compile_budget', message: DEPLOY_WORDS.budget(7) }, 'the control: Run checks\' words')
  // R-297 (the owner, 2026-11-29): ONE NAME for the action — the ▾ row's "Download theme" — in D8g and the budget, never "export"
  assert.equal(LOCK_COPY.exportTitle, 'Take over to download your theme?')
  assert.equal(LOCK_COPY.exportBody, 'Downloading your theme needs the edit lock, and your other session is holding it.')
  assert.equal(LOCK_COPY.exportConfirm, 'Take over and download')
  assert.doesNotMatch(JSON.stringify([LOCK_COPY.exportTitle, LOCK_COPY.exportBody, LOCK_COPY.exportConfirm, EXPORT_WORDS.budget(3), EXPORT_WORDS.ready, EXPORT_WORDS.body, EXPORT_WORDS.row]), /export/i)
})

// ── Story 7.27a — the customer's consent at Run checks (FR-J14), read from the route's own source ──────────────────────────

test('7.27a: Run checks takes `library` as a string or absent (else 400); with updates pending it answers 409 `library_update` with the step\'s title and the rows unless `library` names the release, a pending set it cannot read is a 502 that starts nothing, and the job carries its kind (202)', () => {
  assert.match(DEPLOY_ROUTE, /const \{ intent, session, job, mode, withoutSnapshot, overwrite, library \} = body/)
  assert.match(DEPLOY_ROUTE, /if \(library !== undefined && typeof library !== 'string'\) return no\(400, 'Bad library'\)/)
  const arm = sliceOf(DEPLOY_ROUTE, "if (act === 'preflight') {", 'return json(202, { job: made.id })')
  assert.match(arm, /\.select\('linked_site_id, style_pack'\)/, 'the preset the touch rule asks, on the caller\'s session')
  // RE-EXPECTED by Story 7.27c: the pending set is read BEFORE the budget — a session without the lock learns from it whether its
  // request is a compatibility redeploy — and the 409 and the kind know the compat arm (Story 7.27c's own test, below)
  const read = arm.indexOf('pendingFor({ projectId, siteId, userId: user.id, preset: presetIdIn(data.style_pack), connected, edits: () => editsNow(sb, { projectId, userId: user.id }) }, DEPLOY_IO)')
  const unread = arm.indexOf("if (pending === undefined) return held ? no(502, 'The library updates could not be read') : locked()")
  const refuse = arm.indexOf("if (!compat && pending !== null && library !== pending.version) return json(409, { code: 'library_update', message: updatesTitle(pending.rows), detail: pending })")
  const started = arm.indexOf("start({ projectId, siteId, userId: user.id, kind: compat ? 'compat_redeploy' : pending === null ? 'normal' : 'library_update' }, DEPLOY_IO)")
  assert.ok(read > -1 && unread > read && refuse > unread && started > refuse, 'read, 502, 409, then start with the kind — in that order')
  assert.ok(arm.indexOf('compileBudget(') > unread && arm.indexOf('compileBudget(') < refuse, 'the budget between the read and the consent: a refused consent spends nothing either way')
  assert.ok(arm.indexOf("after(() => preflight(") > started, 'nothing handed on before the consent')
  // the other intents never ask: Ship it's own refusal is the stale re-make's (`run.ts`), and the export takes no consent
  assert.equal(DEPLOY_ROUTE.match(/pendingFor\(/g)?.length, 1)
  const exportRoute = readFileSync('app/(app)/app/(authed)/projects/[id]/export/route.ts', 'utf8')
  assert.doesNotMatch(exportRoute, /pendingFor|library_update/, 'the export changes no live site, so it asks no consent')
  // the matrix's Roll back (and Re-activate, Restore original): History's doors replay a stored artefact, so they ask no consent
  const historyRoute = readFileSync('app/(app)/app/(authed)/projects/[id]/history/route.ts', 'utf8')
  const putBack = readFileSync('server/deploy/put-back.ts', 'utf8')
  for (const [name, source] of [['history route', historyRoute], ['put-back', putBack]] as const) {
    assert.doesNotMatch(source, /pendingFor|libraryMoved|library_update/, `${name} replays a stored artefact, so it asks no consent`)
  }
})

test('7.27a: Ship it\'s stale re-make that a touching release refused is `library_update`, said with its sentence — "Run checks again", on Check', () => {
  assert.deepEqual(deployError('library_update', { host: 'ghost6.inflozo.com' }), { code: 'library_update', message: DEPLOY_WORDS.libraryMoved })
  assert.equal(DEPLOY_WORDS.libraryMoved, "Inflozo's library was updated after your checks ran. Run checks again to review what changed.")
  assert.equal(stepOf('failed', { compiling: { at: 'x', ms: 1 }, checking: { at: 'y', ms: 1 } }), 'check', 'no shipping stage was entered')
})

test('7.27a: the real io reads what FR-J14 needs — each job\'s and deploy\'s kind and a deploy\'s release on every read, and the baseline\'s release and manifest, its `except` only when one is handed (the route reads before any row of its own)', () => {
  const io = readFileSync('server/deploy/deploy-io.ts', 'utf8')
  // the two lists stand in `run.ts` since Story 7.31's Review: the nightly sweep reads the same rows
  const run = readFileSync('server/deploy/run.ts', 'utf8')
  assert.match(run, /const JOB_COLUMNS = '[^']*\bkind\b/)
  assert.match(run, /const DEPLOY_COLUMNS = '[^']*\bkind\b[^']*\blibrary_version\b/)
  assert.doesNotMatch(run, /const DEPLOY_COLUMNS = '[^']*variant_manifest/, 'the manifest is written with the artefact, never read back by the poll')
  const baseline = sliceOf(io, 'async baseline({ projectId, siteId, userId, except }) {', '\n    },')
  // RE-EXPECTED by Story 7.27c: and the baseline's fingerprint of what the customer edits (`compatOn`)
  assert.match(baseline, /\.select\('version, content_manifest, library_version, variant_manifest, edits_sha256'\)/)
  assert.match(baseline, /edits_sha256: row\.edits_sha256 \?\? null/)
  assert.match(baseline, /except === undefined \? q : q\.neq\('id', except\)/)
  assert.match(baseline, /library_version: row\.library_version \?\? null, variant_manifest: row\.variant_manifest \?\? null/)
})

// ── Story 7.27c — FR-C5's compatibility redeploy: the rail, the onward rule, the fingerprint and the route's compat arm ──────────

test('7.27c: a compatibility redeploy\'s updates owe nothing — no Updates step on the rail, the onward rule goes straight to the checks; plain rows (and a 409\'s) still owe the step', () => {
  const rows = { version: '2', rows: [{ kind: 'design' as const, title: 'Three Up', lines: ['Photos line up again.'], from: 1, to: 2 }] }
  const compat = { ...rows, compat: true as const }
  assert.equal(updatesOwed(compat), false)
  assert.equal(updatesOwed(rows), true)
  assert.equal(updatesOwed(true), true)
  assert.equal(updatesOwed(null), false)
  assert.equal(updatesOwed(undefined), false)
  assert.deepEqual(stepsFor({ safety: false, backup: false, updates: compat }).map((s) => s.label), ['Destination', 'Check', 'Ship', 'Live'])
  assert.deepEqual(stepsFor({ safety: false, backup: false, updates: rows }).map((s) => s.label), ['Destination', 'Updates', 'Check', 'Ship', 'Live'], 'the control: the rows owe it')
  assert.equal(onward({ backup: false, confirmed: false, updates: compat, consented: false }), 'checks')
  assert.equal(onward({ backup: false, confirmed: false, updates: rows, consented: false }), 'updates', 'the control')
  assert.equal(onward({ backup: true, confirmed: false, updates: compat }), 'backup', 'Backup still comes first while owed')
})

test('7.27c: the fingerprint — `editsHash` is SHA-256 over the canonical JSON alone (no release, so it survives an app deploy), jsonb key order ignored; `compat_changed` is said in its words, on Check', async () => {
  const a = { project: { name: 'Notes', style_pack: { preset: 'paper', fonts: 'x' } }, templates: [] }
  const b = { templates: [], project: { style_pack: { fonts: 'x', preset: 'paper' }, name: 'Notes' } }
  assert.equal(await editsHash(a), await editsHash(b), 'jsonb reorders keys: canonical JSON hashes them alike')
  const { createHash } = await import('node:crypto')
  assert.equal(await editsHash(a), createHash('sha256').update(canonical(a)).digest('hex'))
  assert.notEqual(await editsHash(a), await inputsHash(a, 'release'), 'the staleness test hashes the release in; this does not')
  assert.notEqual(await editsHash({ ...a, project: { ...a.project, name: 'Notes!' } }), await editsHash(a), 'the control: an edit moves it')
  assert.deepEqual(deployError('compat_changed', { host: 'ghost6.inflozo.com' }), { code: 'compat_changed', message: DEPLOY_WORDS.compatChanged })
  assert.equal(DEPLOY_WORDS.compatChanged, 'Your project changed after the checks, so this is no longer only the fix. Run the checks again.')
  assert.equal(stepOf('failed', { compiling: { at: 'x', ms: 1 }, checking: { at: 'y', ms: 1 } }), 'check', 'no shipping stage was entered')
})

test('7.27c: the route\'s compat arm — the lock asked once (Cancel never); Run checks reads the pending set (with the site\'s connection and the fingerprint on the user\'s session) before the budget, a session without the lock is 423 unless it is a compatibility redeploy, which starts as `compat_redeploy` with no `library` asked; Ship it and re-activate of a `compat_redeploy` job need no lock, every other job\'s 423 as before', () => {
  assert.match(DEPLOY_ROUTE, /const held = act === 'cancel' \|\| \(await holdsLock\(projectId, session\)\)/)
  assert.doesNotMatch(DEPLOY_ROUTE, /if \(act !== 'cancel' && !\(await holdsLock/, 'the 423 is no longer answered before the compat arm')
  assert.equal(DEPLOY_ROUTE.match(/holdsLock\(/g)?.length, 1, 'asked once')
  const arm = sliceOf(DEPLOY_ROUTE, "if (act === 'preflight') {", 'return json(202, { job: made.id })')
  assert.match(arm, /sb\.from\('sites'\)\.select\('id'\)\.is\('disconnected_at', null\)/, 'the connected sites, on the caller\'s session')
  assert.match(arm, /const connected = \(connectedSites\.data \?\? \[\]\)\.some\(\(site\) => site\.id === siteId\)/)
  const pending = arm.indexOf('pendingFor(')
  const verdict = arm.indexOf('if (!held && !compat) return locked()')
  const budget = arm.indexOf('compileBudget(')
  assert.ok(pending > -1 && verdict > pending && budget > verdict, 'read, then the 423 for a session without the lock and no compatibility redeploy, then the budget')
  assert.match(arm, /const compat = pending\?\.compat === true/)
  assert.match(arm, /if \(!compat && pending !== null && library !== pending\.version\) return json\(409/, 'no consent asked of the fix alone')
  assert.match(arm, /kind: compat \? 'compat_redeploy' : pending === null \? 'normal' : 'library_update'/)
  // every refusal before the verdict is a 423 to a session without the lock: it learns nothing more than whether it may go on
  for (const line of ["if (error) return held ? no(502, 'The project could not be read') : locked()", "if (!data) return held ? no(404, 'Not found') : locked()", "if (typeof data.linked_site_id !== 'string') return held ? no(409, 'No site to ship to') : locked()"]) assert.ok(arm.includes(line), line)
  // Ship it and re-activate: by the job's own kind, after its read and before either arm
  const rest = DEPLOY_ROUTE.slice(DEPLOY_ROUTE.indexOf('const row = await DEPLOY_IO.jobs.read('), DEPLOY_ROUTE.indexOf('export async function GET'))
  const door = rest.indexOf("if (!held && row.kind !== 'compat_redeploy') return locked()")
  assert.ok(door > -1 && door < rest.indexOf("if (act === 'cancel')") && door < rest.indexOf("if (act === 'ship')"), 'the job\'s kind decides, before Ship it and re-activate')
  // the export is never exempt
  const exportRoute = readFileSync('app/(app)/app/(authed)/projects/[id]/export/route.ts', 'utf8')
  assert.match(exportRoute, /if \(!\(await holdsLock\(projectId, session\)\)\) return no\(423, /)
  assert.doesNotMatch(exportRoute, /compat/)
})

// ── Story 7.29 — the theme-size budget's row: its words (one list, R-170), its sizes `themeSize`'s, and its place ─────────
test('7.29 budgetFinding: the zip, one file and unpacked sentences; the detail naming what takes the room — images by name, then Icons, Fonts, Everything else; refs[0] the template that places the largest image, so checkRows gives Fix in editor', async () => {
  const { budgetFinding, checkRows, themeSize, DEPLOY_WORDS: W } = await import('./lib/deploy.ts')
  const { THEME_BUDGET } = await import('@inflozo/theme-compiler/budget')
  const MIB = 1024 * 1024
  const zip = budgetFinding({ over: 'zip', size: 46.3 * MIB, limit: THEME_BUDGET.zip, top: [{ kind: 'image', bytes: 46 * MIB, name: 'Huge logo', file: 'default.hbs' }] })
  assert.deepEqual(zip, {
    code: 'theme-too-big',
    message: 'Your theme is 46.3 MB, and a theme can be at most 45.0 MB.',
    detail: 'These take the most room: Huge logo — 46.0 MB. Use smaller or fewer images, then run the checks again.',
    level: 'error', fatal: false, refs: ['default.hbs'],
  })
  // the frame's row through the check rows' own path: an error, placed on "Every page", whose Fix in editor opens Home
  const rows = checkRows({ gscan: null, quality: { blocked: true, errors: [zip], warnings: [] } }, 6, [])
  assert.equal(rows.blocked, true)
  assert.deepEqual(rows.rows[0], { level: 'error', code: 'theme-too-big', message: zip.message, detail: zip.detail, place: 'Every page', canvas: 'home' })
  assert.equal(W.fixErrors(rows.errors), 'Fix the error above to ship.')
  // one file over, by its image's name, or its path where it is no image
  assert.equal(budgetFinding({ over: 'entry', size: 231 * MIB, limit: THEME_BUDGET.entry, file: 'assets/images/0123456789abcdef.webp', name: 'Huge logo', top: [] }).message, 'Huge logo is 231.0 MB, and one file in a theme can be at most 230.0 MB.')
  assert.equal(budgetFinding({ over: 'entry', size: 231 * MIB, limit: THEME_BUDGET.entry, file: 'assets/js/main.js', top: [] }).message, 'assets/js/main.js is 231.0 MB, and one file in a theme can be at most 230.0 MB.')
  assert.equal(budgetFinding({ over: 'unpacked', size: 231 * MIB, limit: THEME_BUDGET.unpacked, top: [] }).message, 'Unpacked, your theme is 231.0 MB, and it can be at most 230.0 MB.')
  // the other parts in their words, and with no image there is nothing to open — no ref, no Fix in editor
  const rest = budgetFinding({ over: 'zip', size: 46 * MIB, limit: THEME_BUDGET.zip, top: [{ kind: 'fonts', bytes: 30 * MIB }, { kind: 'icons', bytes: 300 * 1024 }, { kind: 'other', bytes: 2048 }] })
  assert.equal(rest.detail, 'These take the most room: Fonts — 30.0 MB · Icons — 300.0 KB · Everything else — 2.0 KB. Use smaller or fewer images, then run the checks again.')
  assert.deepEqual(rest.refs, [])
  // every size is themeSize's, the limit's "45.0 MB" included
  assert.equal(themeSize(THEME_BUDGET.zip), '45.0 MB')
  // a shared partial has no canvas: its row names no place, as every shared file's
  const shared = budgetFinding({ over: 'zip', size: 46 * MIB, limit: THEME_BUDGET.zip, top: [{ kind: 'image', bytes: 46 * MIB, name: 'Logo', file: 'partials/sections/shared/header.hbs' }] })
  assert.equal(checkRows({ gscan: null, quality: { blocked: true, errors: [shared], warnings: [] } }, 6, []).rows[0]?.canvas, null)
})

// ── Story 8.4 — a page that names a deleted image: its row through the check rows' own path ─────────
test('8.4 imageGoneFinding through checkRows: a red row whose Fix in editor opens the canvas that places the image, and Ship it greyed', async () => {
  const { checkRows, imageGoneFinding, DEPLOY_WORDS: W } = await import('./lib/deploy.ts')
  const gone = imageGoneFinding([{ id: '11111111-1111-4111-8111-111111111111', file: 'default.hbs' }])
  const rows = checkRows({ gscan: null, quality: { blocked: true, errors: [gone], warnings: [] } }, 6, [])
  assert.equal(rows.blocked, true, 'Ship it greyed')
  assert.deepEqual(rows.rows[0], { level: 'error', code: 'image-deleted', message: 'An image your site uses was deleted from your library.', detail: gone.detail, place: 'Every page', canvas: 'home' })
  assert.equal(W.fixErrors(rows.errors), 'Fix the error above to ship.')
})

// AD-12 (Story 7.29): the compile never decodes an image — read here, since the compiler's own tests may not read files (AD-1)
test('7.29 AD-12: packages/theme-compiler imports no image codec — its dependencies and its sources name none', () => {
  const root = new URL('../../packages/theme-compiler/', import.meta.url)
  const pkg = JSON.parse(readFileSync(new URL('package.json', root), 'utf8')) as Record<string, Record<string, string> | undefined>
  const deps = [...Object.keys(pkg['dependencies'] ?? {}), ...Object.keys(pkg['devDependencies'] ?? {})]
  // one list for both reads (the Review): a codec's package name, as a dependency and as any import's specifier
  const CODEC = String.raw`sharp|jimp|canvas|@napi-rs/canvas|skia-canvas|pngjs|jpeg-js|gifwrap|omggif|image-js|@squoosh/[^'"]+|wasm-vips|imagescript|upng-js`
  assert.deepEqual(deps.filter((d) => new RegExp(`^(${CODEC})$`).test(d)), [])
  assert.ok(deps.includes('gscan6'), 'the control: the dependency list was read')
  // every source below src/ and gate/, however deep, and every way a module is loaded — `from`, `import()`, `require()`
  const imports = new RegExp(String.raw`(?:from\s*|import\s*\(\s*|require\s*\(\s*)['"](?:${CODEC})['"]`)
  const sources = ['src', 'gate'].flatMap((dir) => (readdirSync(new URL(`${dir}/`, root), { recursive: true }) as string[])
    .filter((n) => /\.(ts|mjs|js)$/.test(n) && !/\.test\.ts$/.test(n)).map((n) => `${dir}/${n}`))
  assert.ok(sources.includes('src/compile.ts') && sources.includes('src/budget.ts'), `the control: the sources were read (${sources.length})`)
  for (const f of sources) assert.doesNotMatch(readFileSync(new URL(f, root), 'utf8'), imports, f)
  // …and the matcher finds a codec where one is loaded (its own control)
  for (const planted of [`import sharp from 'sharp'`, `await import('wasm-vips')`, `require("@squoosh/lib")`]) assert.match(planted, imports, planted)
})
