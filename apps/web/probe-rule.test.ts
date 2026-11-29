import { test } from 'node:test'
import assert from 'node:assert/strict'
import type { CapabilityVerdict } from './lib/probe-rule.ts'
import {
  announcementOf,
  BRAND_COPY,
  brandOf,
  brandPath,
  brandRetry,
  brandTarget,
  capabilityOf,
  hasBrand,
  injectionFlag,
  isAccent,
  navOf,
  PLAN_COPY,
  PORTAL_ICONS,
  PORTAL_STYLES,
  portalState,
  PREVIEW_COPY,
  probePatch,
  settingsOf,
  settingsPatch,
  settingsReadable,
  SIGNUP_ACCESS,
  storedMembers,
  storedSurfaces,
  THEME_PREFIX,
  PORTAL_ANSWERS,
  PORTAL_COPY,
} from './lib/probe-rule.ts'
import { readFileSync } from 'node:fs'
import { brandPopupPath } from './lib/connect-rule.ts'
import { join } from 'node:path'

/* Story 3.3 — the connect-time probes' pure half, and the I/O matrix's rows that are a PARSING
   question. The rest of the matrix — the two Admin calls, the merged write, the four blocks on
   the card and the one-time notice — runs on the DEPLOYED site under
   `tools/probe/run-verify-ghost-admin.py` against T1 and T3 (R-82).

   THE PAYLOADS HERE ARE THE ONES THE REAL SERVERS ANSWERED, on 2026-09-08 with the integration
   key and no Staff Access Token (MEASUREMENTS §39) — `{ meta, settings: [{key, value}] }`, and
   `announcement_visibility` a JSON *string*. One payload in this file is different and its name
   says so: `capabilityOf` cannot be given a real Ghost(Pro) `hostSettings`, because no Ghost(Pro)
   site exists until the launch-gate Starter trial (⛔ §4 T4). */

/** The executed shape, abbreviated to the keys this story reads. */
const payload = (values: Record<string, unknown>) => ({
  meta: {},
  settings: Object.entries(values).map(([key, value]) => ({ key, value })),
})

const T1_LIKE = payload({
  title: 'Ghost6',
  portal_button: false,
  codeinjection_head: '',
  codeinjection_foot: '',
  announcement_content: '<p>Fixture announcement — seeded for VERIFY 21.</p>',
  announcement_background: 'accent',
  announcement_visibility: '["visitors"]',
})

test('the settings payload flattens to a record, and anything else flattens to nothing', () => {
  const flat = settingsOf(T1_LIKE)
  assert.equal(flat.title, 'Ghost6')
  assert.equal(flat.portal_button, false)
  // Absence and nonsense land in the same place — every reader below answers from `{}`.
  for (const junk of [null, undefined, {}, { settings: {} }, { settings: 'no' }, 'nope', 42]) {
    assert.deepEqual(settingsOf(junk), {}, `${JSON.stringify(junk)} should flatten to {}`)
  }
  // A row without a string key is not a setting.
  assert.deepEqual(settingsOf({ settings: [{ value: 'x' }, { key: 7, value: 'y' }] }), {})
})

// ── The matrix's "Code injection set" and "No code injection" rows.

test('code injection is one boolean over head and foot, and whitespace is not code', () => {
  const flag = (values: Record<string, unknown>) => injectionFlag(settingsOf(payload(values)))
  assert.equal(flag({ codeinjection_head: '', codeinjection_foot: '' }), false, 'both empty — T1/T3 at rest')
  assert.equal(flag({}), false, 'neither key present at all')
  assert.equal(flag({ codeinjection_head: '<script>x</script>', codeinjection_foot: '' }), true, 'head alone')
  assert.equal(flag({ codeinjection_head: '', codeinjection_foot: '<!-- inflozo probe -->' }), true, 'foot alone')
  assert.equal(flag({ codeinjection_head: null, codeinjection_foot: null }), false, 'nulls are not code')
  assert.equal(flag({ codeinjection_foot: '   \n ' }), false, 'whitespace alone is not code')
})

test('the payload never leaves injectionFlag — it answers a boolean and nothing else', () => {
  // The shape of the guarantee NFR-3 asks for, asserted rather than trusted: whatever the box
  // held, what comes back out of this function is `true` or `false`.
  const answer = injectionFlag(settingsOf(payload({ codeinjection_head: '<script>secret()</script>' })))
  assert.equal(typeof answer, 'boolean')
  assert.equal(JSON.stringify(answer), 'true')
})

// ── The matrix's "Portal readable" and "Portal unreadable" rows.

test('portal_button is read when Ghost sends a boolean, and is assumed OFF when it does not — Ghost\'s own default (R-215)', () => {
  // the pair alone — Story 5.21's look rides the same reader and is held in its own test below
  const state = (values: Record<string, unknown>) => {
    const { portal_button, portal_button_source } = portalState(settingsOf(payload(values)))
    return { portal_button, portal_button_source }
  }
  // Executed: BOTH test Ghosts answer a real `false`, so this is the branch the live proof takes.
  assert.deepEqual(state({ portal_button: false }), { portal_button: false, portal_button_source: 'probe' })
  assert.deepEqual(state({ portal_button: true }), { portal_button: true, portal_button_source: 'probe' })
  // Unreadable — absent, or any shape that is not a boolean — is OFF, Ghost's own default on a new site
  // (`default-settings.json`, both majors; DW-277), and the source says it was assumed. That is what puts the
  // one question on the card.
  for (const value of [undefined, null, 'true', 1, {}]) {
    assert.deepEqual(
      state({ portal_button: value }),
      { portal_button: false, portal_button_source: 'default' },
      `portal_button = ${JSON.stringify(value)} should be assumed off`,
    )
  }
  assert.deepEqual(state({}), { portal_button: false, portal_button_source: 'default' })
})

test('Story 5.21: the button\'s look is read off the same payload — Ghost\'s three styles, else icon-and-text; any string label, else Subscribe', () => {
  const look = (values: Record<string, unknown>) => {
    const { portal_button_style, portal_button_signup_text } = portalState(settingsOf(payload(values)))
    return { portal_button_style, portal_button_signup_text }
  }
  // Ghost's own three (`default-settings.json`'s isIn, both majors) are readings, each kept as sent
  for (const style of PORTAL_STYLES) assert.equal(look({ portal_button_style: style }).portal_button_style, style)
  // anything else — absent, junk, another case — is Ghost's own default, never a fourth look
  for (const junk of [undefined, null, 'ICON-ONLY', 'neon', 3]) assert.equal(look({ portal_button_style: junk }).portal_button_style, 'icon-and-text', JSON.stringify(junk))
  // the label is ANY string — the empty one included, which draws no label, as Portal does — else Ghost's "Subscribe"
  assert.equal(look({ portal_button_signup_text: 'Join us' }).portal_button_signup_text, 'Join us')
  assert.equal(look({ portal_button_signup_text: '' }).portal_button_signup_text, '')
  for (const junk of [undefined, null, 42, {}]) assert.equal(look({ portal_button_signup_text: junk }).portal_button_signup_text, 'Subscribe', JSON.stringify(junk))
})

// ── The matrix's "Announcement present" row, and its "missing keys stored as null" handling.

test('the announcement is stored verbatim, visibility still a JSON string', () => {
  assert.deepEqual(announcementOf(settingsOf(T1_LIKE)), {
    content: '<p>Fixture announcement — seeded for VERIFY 21.</p>',
    background: 'accent',
    // NOT PARSED. §15h item 21 and §39: Ghost sends a JSON string, and 3.4's seed decides its shape.
    visibility: '["visitors"]',
  })
  assert.deepEqual(announcementOf(settingsOf(payload({}))), {
    content: null,
    background: null,
    visibility: null,
  })
  assert.deepEqual(announcementOf(settingsOf(payload({ announcement_content: 42 }))).content, null)
})

// ── The matrix's four `capabilityOf` rows. The first is executed live; the rest are not, and the
//    two that name a Ghost(Pro) payload say UNOBSERVED in their own names.

test('hostSettings absent is self-hosted and unlimited, flag on or off', () => {
  // Executed on both majors 2026-09-08 (§39) and at §15h item 2: neither T1's nor T3's
  // `GET /admin/config/` carries `hostSettings` at all. This is what the deployed probe writes.
  for (const flagOn of [true, false]) {
    assert.deepEqual(capabilityOf(undefined, flagOn), { capability: 'full', capability_source: 'probe' })
    assert.deepEqual(capabilityOf(null, flagOn), { capability: 'full', capability_source: 'probe' })
  }
})

test('UNOBSERVED, synthesised Ghost(Pro) Starter: an allowlist with no inflozo- entry is preview-only', () => {
  // ⛔ §4 T4 — NO GHOST(PRO) SITE EXISTS. This payload was written here, not received; the day the
  // Starter trial arrives it is `capabilityOf`'s allowlist branch that it confirms or refutes.
  const starter = { limits: { customThemes: ['casper', 'dawn', 'edition', 'source'] } }
  assert.deepEqual(capabilityOf(starter, true), { capability: 'preview_only', capability_source: 'probe' })
  // The limit service's own container shape, same answer.
  assert.deepEqual(
    capabilityOf({ limits: { customThemes: { allowlist: ['casper', 'source'] } } }, true),
    { capability: 'preview_only', capability_source: 'probe' },
  )
  // FR-J10 freezes `inflozo-{project-slug}` at first deploy, so at connect the question is whether
  // the allowlist could EVER admit an Inflozo theme — an entry beginning with the prefix.
  assert.deepEqual(
    capabilityOf({ limits: { customThemes: ['casper', `${THEME_PREFIX}orbit-weekly`] } }, true),
    { capability: 'full', capability_source: 'probe' },
  )
  // Present does not mean blocked: a plan with no customThemes limit at all restricts nothing.
  assert.deepEqual(capabilityOf({ limits: { members: 500 } }, true), {
    capability: 'full',
    capability_source: 'probe',
  })
})

test('UNOBSERVED: hostSettings present whose shape cannot be read is the ONE path that asks', () => {
  // FR-C8 — probes, never questions — has exactly this exception, and the answer is stored with
  // source `user_declared`, never `probe`.
  assert.deepEqual(capabilityOf({ limits: 'nope' }, true), { ask: true })
  assert.deepEqual(capabilityOf({}, true), { ask: true })
  assert.deepEqual(capabilityOf(true, true), { ask: true })
  assert.deepEqual(capabilityOf({ limits: { customThemes: 'all' } }, true), { ask: true })
  assert.deepEqual(capabilityOf({ limits: { customThemes: [1, 2] } }, true), { ask: true })
})

test('the flag off is the production seed: a Ghost(Pro) site is judged by nothing and written by nothing', () => {
  // `capability` UNTOUCHED — not "written as full". No chip, no B15, and no plan question can
  // exist, because `null` writes neither column and `{ ask: true }` is unreachable with the flag
  // off. This is the branch every production connect took before the launch gate.
  assert.equal(capabilityOf({ limits: { customThemes: ['casper'] } }, false), null)
  assert.equal(capabilityOf({ limits: 'nope' }, false), null)
  assert.equal(capabilityOf({}, false), null)
})

// ── B15's copy, and the two rules that bind it.

test('B15 says Publisher or higher, never Creator — and, since Story 7.26 (DW-60), offers the download the frame draws: the body promises it in the action\'s one name (R-297), and the greyed Ship it says why', () => {
  const words = JSON.stringify([PREVIEW_COPY, PLAN_COPY])
  assert.match(PREVIEW_COPY.clears[0], /Publisher or higher/)
  // EXPERIENCE.md:628 — the A9 correction of 2026-09-04. "Creator" is the wording it replaced.
  assert.doesNotMatch(words, /Creator/i)
  assert.match(PREVIEW_COPY.clears[1], /self-hosted/)
  // FLIPPED by Story 7.26 (DW-60): the export exists, so the frame's body sentence and its control are back
  assert.equal(PREVIEW_COPY.body, 'Ghost restricts theme uploads on this plan, so we cannot deploy to this site. You can design and preview everything here, and download your theme whenever you want.')
  // R-297 (the owner, 2026-11-29): one name for the action — never "export" in what the customer reads
  assert.doesNotMatch(JSON.stringify(PREVIEW_COPY), /export/i)
  assert.equal(PREVIEW_COPY.shipBlocked, "This site's plan doesn't accept custom themes, so Inflozo can't ship to it.")
  assert.equal(PREVIEW_COPY.chip, 'Preview-only')
  assert.equal(PREVIEW_COPY.recheck, 'Re-check plan')
})

// ── `probePatch` — THE WHOLE WRITE A PROBE MAKES. Before the review of 2026-09-08 this mapping
//    lived inside `server/site-probe.ts` behind `call()` and `supabaseAdmin()`, where nothing
//    could execute it: T1 and T3 send no `hostSettings`, so the live runs only ever take the pair
//    branch, and the harness SEEDS both questions rather than probing them. The two branches the
//    `ghostpro_preview_probe` flag exists to gate therefore ran in no test and on no server.

const patchOf = (args: {
  previous?: Record<string, unknown>
  previousSource?: string | null
  settings?: Record<string, unknown>
  verdict?: CapabilityVerdict
}) =>
  probePatch({
    previous: args.previous ?? {},
    previousSource: args.previousSource ?? null,
    settings: settingsOf(payload(args.settings ?? {})),
    verdict: args.verdict ?? null,
  })

test('the browse shape is checked before anything is read from it', () => {
  assert.equal(settingsReadable(T1_LIKE), true)
  assert.equal(settingsReadable({ settings: [] }), true, 'an empty browse is still a browse')
  // A 200 carrying anything else is a read that did not happen: writing from it would flatten to
  // `{}` and wipe every value while stamping "Checked just now" over it.
  for (const junk of [null, undefined, {}, { settings: {} }, { settings: 'no' }, 'nope', 42]) {
    assert.equal(settingsReadable(junk), false, `${JSON.stringify(junk)} is not the browse shape`)
  }
})

test('the patch gains keys and loses none — public_url survives every probe', () => {
  // Story 3.2 wrote `public_url` and this story knows nothing about it. The matrix's first row.
  const { site_settings } = patchOf({
    previous: { public_url: 'https://ghost6.inflozo.com/', something_later: 7 },
    settings: { portal_button: false, announcement_content: 'hi' },
  })
  assert.equal(site_settings.public_url, 'https://ghost6.inflozo.com/')
  assert.equal(site_settings.something_later, 7)
  assert.equal(site_settings.code_injection, false)
  assert.equal(site_settings.portal_button, false)
  assert.equal(site_settings.portal_button_source, 'probe')
  assert.deepEqual(site_settings.announcement, { content: 'hi', background: null, visibility: null })
})

test('a probe overwrites a declared Portal answer with a READING, never with an assumption', () => {
  const answered = { portal_button: false, portal_button_source: 'declared' }
  // Ghost still hides it: the user's "No, it's off" STANDS, and the question does not come back.
  // Without this, every Re-check and every one of Story 3.7's cron runs put `true`/`default` back.
  const kept = patchOf({ previous: answered, settings: {} }).site_settings
  assert.equal(kept.portal_button, false)
  assert.equal(kept.portal_button_source, 'declared')
  // Ghost answers a real boolean again: the READING wins, which is what "3.7 re-reads it, so
  // 'probe' always wins later" means.
  const read = patchOf({ previous: answered, settings: { portal_button: true } }).site_settings
  assert.equal(read.portal_button, true)
  assert.equal(read.portal_button_source, 'probe')
  // And a default over a default is still a default — nothing to preserve — and it is OFF (R-215).
  const fresh = patchOf({ previous: {}, settings: {} }).site_settings
  assert.equal(fresh.portal_button, false)
  assert.equal(fresh.portal_button_source, 'default')
  // Since R-215 the assumption is off, so the answer it must never overwrite is "Yes, it shows".
  const yes = patchOf({ previous: { portal_button: true, portal_button_source: 'declared' }, settings: {} }).site_settings
  assert.deepEqual([yes.portal_button, yes.portal_button_source], [true, 'declared'])
})

test('the ask verdict raises plan_ask, and never re-asks a question already answered', () => {
  const ask = { ask: true } as const
  // First time: `hostSettings` present, shape unreadable — the ONE question FR-C8 allows.
  const asked = patchOf({ verdict: ask }).site_settings
  assert.equal(asked.plan_ask, true)
  // The user answered, so `capability_source` is `user_declared`. The payload is just as
  // unreadable on the next probe, and the question must NOT come back.
  const answered = patchOf({ verdict: ask, previousSource: 'user_declared' }).site_settings
  assert.equal(answered.plan_ask, undefined)
  // A real verdict still clears it — B15's Re-check plan on a site that has since been upgraded.
  const cleared = patchOf({
    previous: { plan_ask: true },
    previousSource: 'user_declared',
    verdict: { capability: 'full', capability_source: 'probe' },
  })
  assert.equal(cleared.site_settings.plan_ask, undefined)
  assert.equal(cleared.capability, 'full')
  assert.equal(cleared.capability_source, 'probe')
})

test('a null verdict writes NEITHER capability column — the flag-off production seed', () => {
  // `capabilityOf` answers null for a Ghost(Pro) payload with the flag off, and the patch must
  // carry no capability at all: untouched, not "written as full".
  const patch = patchOf({ verdict: capabilityOf({ limits: { customThemes: ['casper'] } }, false) })
  assert.equal('capability' in patch, false)
  assert.equal('capability_source' in patch, false)
  assert.equal(patch.site_settings.plan_ask, undefined)
})

test('the preview_only pair is carried onto the row with its source', () => {
  const patch = patchOf({ verdict: capabilityOf({ limits: { customThemes: ['casper'] } }, true) })
  assert.equal(patch.capability, 'preview_only')
  assert.equal(patch.capability_source, 'probe')
})

/* ───────── STORY 3.4 — FR-C4's brand, and every I/O matrix row that is a PARSING or VALIDATION
   question. The payloads are what T1 6.58.0 and T3 5.130.6 really answered on 2026-09-08 with the
   INTEGRATION key (MEASUREMENTS §40): `navigation` is a JSON STRING on both, `logo` and `icon` are
   EMPTY STRINGS, `description` is null on T1 and a string on T3. The rest — the screen, the seed,
   the cap and the redirect — runs on the deployed site under `run-verify-ghost-admin.py` (R-82). */

const BRAND_LIKE = payload({
  accent_color: '#FF1A75',
  logo: '',
  icon: '',
  cover_image: 'https://static.ghost.org/v5.0.0/images/publication-cover.jpg',
  navigation: '[{"label":"Home","url":"/"},{"label":"About","url":"/about/"}]',
  title: 'Ghost6',
  description: null,
})

const brand = (values: Record<string, unknown>) => brandOf(settingsOf(payload(values)))

test('the brand is read off the payload T1 and T3 really answered', () => {
  const read = brandOf(settingsOf(BRAND_LIKE))
  assert.equal(read.accent, '#FF1A75')
  // An empty string is Ghost's "unset" — never an <img src="">.
  assert.equal(read.logo, null)
  assert.deepEqual(read.nav, [
    { label: 'Home', url: '/' },
    { label: 'About', url: '/about/' },
  ])
  // DW-71, STORY 5.24b: THREE KEYS, THE THREE WITH A READER. The payload carries the icon, the cover, the title and
  // the description too (BRAND_LIKE does), and none of them is stored: nothing read them.
  assert.deepEqual(Object.keys(read).sort(), ['accent', 'logo', 'nav'])
})

test('navigation is admitted as the JSON STRING Ghost sends AND as an already-parsed array', () => {
  const parsed = [{ label: 'Essays', url: '/essays/' }]
  // The matrix's "`navigation` as a JSON string" row — the container both majors actually use.
  assert.deepEqual(navOf('[{"label":"Essays","url":"/essays/"}]'), parsed)
  // And the container neither has ever sent, admitted so one major changing its mind is absorbed.
  assert.deepEqual(navOf(parsed), parsed)
  // Unparseable, or not a list, or not menu items: an EMPTY menu, never a throw.
  for (const junk of ['[{', 'null', '"a string"', '{}', 42, null, undefined, [1, 2], [{ label: 'x' }], [{ url: '/' }]]) {
    assert.deepEqual(navOf(junk), [], `${JSON.stringify(junk)} is not a menu`)
  }
  // A blank label is not a pill.
  assert.deepEqual(navOf([{ label: '  ', url: '/' }]), [])
})

test('a hostile accent never reaches an inline style', () => {
  // The matrix's "Hostile accent" row: the swatch is painted as `style`, so anything that is not
  // a hex is dropped and no swatch is drawn.
  for (const hostile of [
    'red;background:url(x)',
    'red',
    '#FF1A7',
    '#GGGGGG',
    'rgb(255,0,0)',
    '#FF1A75; }',
    123,
    null,
  ]) {
    assert.equal(brand({ accent_color: hostile }).accent, null, `${JSON.stringify(hostile)} is not a colour`)
    assert.equal(isAccent(hostile), false)
  }
  // Both lengths the rule admits, either case.
  for (const good of ['#fff', '#FFF', '#FF1A75', '#ff1a75']) assert.equal(isAccent(good), true, good)
})

test('a hostile logo never reaches an <img src> — https only, because img-src admits data:', () => {
  // The matrix's "Hostile logo" row. A `data:` SVG is script, and `img-src 'self' data: https:`
  // would have loaded it (csp.ts:60).
  for (const hostile of [
    'data:image/svg+xml,<svg onload=alert(1)>',
    'javascript:alert(1)',
    'http://example.com/logo.png',
    '/content/images/logo.png',
    '',
    null,
    42,
  ]) {
    assert.equal(brand({ logo: hostile }).logo, null, `${JSON.stringify(hostile)} is not an image URL`)
  }
  assert.equal(brand({ logo: 'https://ghost6.inflozo.com/content/images/logo.png' }).logo,
    'https://ghost6.inflozo.com/content/images/logo.png')
})

test('a card that offers nothing is not drawn — a TITLE is not a brand', () => {
  // The matrix's "Nothing readable" row: connect redirects to /sites, S2c 404s, no card link.
  assert.equal(hasBrand(brandOf(settingsOf(payload({ title: 'Ghost6', description: 'A blog' })))), false)
  assert.equal(hasBrand(brandOf(settingsOf({}))), false)
  // Any ONE of the three S2c actually shows is enough to offer.
  assert.equal(hasBrand(brand({ accent_color: '#FF1A75' })), true, 'an accent alone')
  assert.equal(hasBrand(brand({ logo: 'https://x.example/l.png' })), true, 'a logo alone')
  assert.equal(hasBrand(brand({ navigation: '[{"label":"Home","url":"/"}]' })), true, 'a menu alone')
  // And it is asked of a jsonb column, so it survives whatever is in one. IT NARROWS TO `Brand`,
  // so it refuses anything S2c would then dereference: a record with no `nav` ARRAY (the page maps
  // over it), and a `logo` that is a string but not an `https:` URL (the page puts it in an
  // `<img src>`) — review, 2026-09-08.
  for (const junk of [null, undefined, 'brand', 42, [], {}, { accent: 'red' }, { nav: 'x' }]) {
    assert.equal(hasBrand(junk), false, `${JSON.stringify(junk)} offers nothing`)
  }
  assert.equal(hasBrand({ accent: '#fff' }), false, 'no nav array: S2c would throw on brand.nav')
  assert.equal(hasBrand({ accent: '#fff', logo: null, nav: [] }), true, 'an accent with the other two what brandOf writes')
  // DW-71, STORY 5.24b: EVERY FIELD `Brand` PROMISES IS CHECKED, NOT ONE OF THEM. Each of these three answered TRUE
  // before — a good field vouched for a bad one — and each bad field reaches S2c's render.
  assert.equal(hasBrand({ accent: '#fff', logo: 'javascript:alert(1)', nav: [] }), false, 'a good accent does not vouch for a hostile logo')
  assert.equal(hasBrand({ accent: 42, logo: 'https://x.example/l.png', nav: [] }), false, 'a good logo does not vouch for a hostile accent')
  assert.equal(hasBrand({ accent: '#fff', logo: null, nav: [{ label: 42, url: '/' }] }), false, 'a good accent does not vouch for a broken menu')
  assert.equal(
    hasBrand({ accent: null, logo: 'javascript:alert(1)', nav: [] }),
    false,
    'a logo that is a string but not an https: URL offers nothing and reaches no src',
  )
  assert.equal(hasBrand({ accent: null, logo: '', nav: [] }), false, "Ghost's own unset logo (§40)")
})

test('one rule decides which project wears the brand, and the second press makes no second project', () => {
  // THE CAPTION AND THE WRITE READ THE SAME FUNCTION. `S2c` prints what `brandTarget` returns and
  // `useBrand` re-makes the same call at the press; two copies of it disagreeing is how the page
  // promised a new project and rebranded an old one.
  const site = 'site-1'
  const made = { id: 'p1', name: 'Ghost6', linked_site_id: site }
  const mine = { id: 'p2', name: 'Field Notes', linked_site_id: null }

  // WITH ROOM AND NOTHING LINKED: one is made. The matrix's "Use your brand, no project".
  assert.equal(brandTarget(false, [], site), undefined)
  assert.equal(brandTarget(false, [mine], site), undefined, 'a project of mine is not this site’s')

  // WITH ROOM AND THE OFFER PRESSED AGAIN: the project already made for this site, never a second
  // one. The offer link never retires, so this is the whole of "seeding is idempotent" — and
  // without it a Pro account collected one "Ghost6" per press (review, 2026-09-08).
  assert.equal(brandTarget(false, [mine, made], site)?.id, 'p1')
  assert.equal(brandTarget(false, [made], 'another-site'), undefined, 'linked elsewhere is not linked here')

  // AT THE CAP, WITH A PROJECT FOR THIS SITE: that one — the owner's QUESTION 4 ruling
  // (option 1, 2026-09-08). `mine` is first here, which is what `updated_at desc` gives after the
  // customer worked on it most recently, and the ruling says the tick belongs on the card marked
  // "This site's project" rather than on that one. Before the ruling this returned `p2`.
  assert.equal(brandTarget(true, [mine, made], site)?.id, 'p1')
  // AT THE CAP WITH NOTHING LINKED TO THIS SITE: the most recently updated, which is the owner's
  // Question 1 ruling and the only branch where the two sides of the cap still differ.
  assert.equal(brandTarget(true, [mine], site)?.id, 'p2')
  assert.equal(brandTarget(true, [], site), undefined, 'no projects is never at a cap worth naming')
  // ONE ROW ON BOTH SIDES OF THE CAP whenever this site has a project: the cap decides only what
  // happens when it does NOT, so a downgrade can never move the brand to a different project.
  assert.equal(brandTarget(true, [mine, made], site)?.id, brandTarget(false, [mine, made], site)?.id)
})

test('the patch carries the brand beside everything Story 3.3 wrote, and loses none of it', () => {
  // The matrix's first row, one story on: `brand` joins `public_url`, `announcement`,
  // `code_injection` and `portal_button` rather than replacing any of them.
  const { site_settings } = patchOf({
    previous: { public_url: 'https://ghost6.inflozo.com/' },
    settings: settingsOf(BRAND_LIKE),
  })
  assert.equal(site_settings.public_url, 'https://ghost6.inflozo.com/')
  assert.equal(site_settings.code_injection, false)
  assert.equal(site_settings.portal_button_source, 'default')
  assert.deepEqual(site_settings.announcement, { content: null, background: null, visibility: null })
  assert.deepEqual(site_settings.brand, brandOf(settingsOf(BRAND_LIKE)))
})

test('S2c reads its every sentence from the app, and the swatch is captioned with a hex', () => {
  // The frame's own words (`S2 Onboarding.dc.html:150-196`), so the harness cannot drift from them.
  assert.equal(BRAND_COPY.title, 'Nice site. Want to keep the vibe?')
  assert.equal(BRAND_COPY.sub('orbitweekly.com'), 'We pulled these from orbitweekly.com — your call.')
  assert.equal(BRAND_COPY.siteToday, 'Your site today')
  assert.equal(BRAND_COPY.accent, 'Accent color')
  assert.equal(BRAND_COPY.navigation, 'Navigation')
  assert.equal(BRAND_COPY.use, 'Use your brand')
  assert.equal(BRAND_COPY.skip, 'Skip')
  assert.ok(BRAND_COPY.fonts.startsWith('Fonts stay yours'))
  assert.ok(BRAND_COPY.homepage.endsWith('wearing your brand.'))
  // THE ONE DEPARTURE: the frame prints the accent's NAME. Ghost answers a hex and nothing else,
  // so no sentence in the app may name a colour — naming one would assert what was not read.
  for (const [key, value] of Object.entries(BRAND_COPY)) {
    if (typeof value !== 'string') continue
    assert.ok(!/burnt orange/i.test(value), `BRAND_COPY.${key} names a colour Ghost never said`)
  }
  // The owner's Question 1 ruling: at the cap the caption NAMES the project before the press, and
  // it is the only sentence that mentions the limit.
  assert.ok(BRAND_COPY.willBrand('Field Notes').includes('Field Notes'))
  assert.ok(BRAND_COPY.willBrand('Field Notes').includes('limit'))
  // THE OWNER'S QUESTION 3 RULING: a second press SAYS what it already did, and ASKS — and it is
  // the sentence for EVERY second press with room, not only the ones that draw cards, because his
  // B1 scoped the cards and not the question (review, 2026-09-08).
  assert.ok(BRAND_COPY.alreadyOn('Ghost6').includes('Ghost6'))
  assert.ok(BRAND_COPY.alreadyOn('Ghost6').trimEnd().endsWith('?'), 'it asks rather than tells')
  assert.ok(!BRAND_COPY.alreadyOn('Ghost6').includes('limit'), 'room to spare is not a limit')
  assert.ok(BRAND_COPY.whichProject.endsWith('?'))
  assert.ok(BRAND_COPY.thisSite.length > 0)
  // FOUR CAPTIONS NOW, AND THE FOURTH IS THE OWNER'S QUESTION 6 RULING (option 1, 2026-09-09).
  // `atLimitPick` was deleted at review 2 because a sentence nothing prints is a sentence nothing
  // can be wrong about: it rendered at the cap WITH cards, and no step and no criterion reached
  // that state. THAT REASON NO LONGER HOLDS — `brand-atcap-picker` reaches it, AC 7 describes it,
  // and the owner has ruled what it says. So the state has a caption again, deliberately, and the
  // two dead names stay dead so the deletion cannot be undone by accident.
  assert.ok(!('atLimitPick' in BRAND_COPY) && !('willRebrand' in BRAND_COPY))
  // IT KEEPS THE LIMIT AND NAMES NO PROJECT — the cards name them, one each, and a name here is
  // the pre-answer he ruled against. Both halves asserted, because dropping either would satisfy
  // the other: `willBrand` keeps the limit AND names one, and that is the sentence this replaced.
  assert.ok(BRAND_COPY.atLimitChoose.includes('limit'), 'the customer still learns about the cap')
  assert.ok(!BRAND_COPY.atLimitChoose.includes('“'), 'it names no project — the cards do')
  assert.notEqual(BRAND_COPY.atLimitChoose, BRAND_COPY.willBrand('Ghost6'))
  // …and the naming sentence is untouched, because at the cap with ONE project it is the only
  // thing on the screen that can say which row wears the brand (his Question 5, 2026-09-09).
  assert.ok(BRAND_COPY.willBrand('Ghost6').includes('Ghost6') && BRAND_COPY.willBrand('Ghost6').includes('limit'))
  // The matrix's "insert fails → the page says so" has a sentence to say it with.
  assert.ok(BRAND_COPY.failed.length > 0)
  // ONE OFFER URL. The Sites card's link and the two redirects are the same address, and it was
  // typed out in both places (review, 2026-09-08).
  assert.equal(brandPath('abc'), '/sites/brand?site=abc')
  // THE POPUP'S ADDRESS is a parameter on the Sites list — the path never leaves the one the
  // shell's top bar belongs to (the owner's finding 1 of 2026-09-10).
  assert.equal(brandPopupPath('abc'), '/sites?brand=abc')
  // …and over a filtered list it keeps the list's search (DW-82, Story 5.24b; `sitesPath` builds both windows).
  assert.equal(brandPopupPath('abc', 'ghost5'), '/sites?q=ghost5&brand=abc')
  // The two words this story's Fix added: the ✕ says what it does, and the offer says it is
  // working while the window loads (R-98) — an ellipsis, as every busy label in the app ends.
  assert.equal(BRAND_COPY.close, 'Close')
  assert.ok(BRAND_COPY.opening.endsWith('…'), 'a busy label ends in an ellipsis')
  assert.notEqual(BRAND_COPY.opening, BRAND_COPY.offer)
})

/* STORY 3.9 (review, 2026-09-11) — the decision `useBrand` makes after a `23505`. */
test('brandRetry: paint the project the other press made, retry the slug with room, refresh at the cap', () => {
  const site = 'site-1'
  const mine = { id: 'p1', linked_site_id: site }
  const other = { id: 'p2', linked_site_id: null }
  // the race was two brand presses: the winner's project is the one to paint, cap or no cap
  assert.equal(brandRetry(false, [other, mine], site), mine)
  assert.equal(brandRetry(true, [other, mine], site), mine)
  // the race was a slug collision with room left: take the next free slug
  assert.equal(brandRetry(false, [other], site), 'retry')
  assert.equal(brandRetry(false, [], site), 'retry')
  // a create elsewhere filled the cap: never paint onto a project nobody chose — re-render instead
  assert.equal(brandRetry(true, [other], site), 'refresh')
  // …which is exactly where brandTarget answers differently, and why this is not brandTarget
  assert.equal(brandTarget(true, [other], site), other)
})


// ── Story 5.20 — FR-H6's record of the member switches, from the payload the probe already reads ──

/** The Admin settings T3 answered at the recording (MEASUREMENTS §54), before and during Subscription access "Nobody" —
 *  the member keys only: the recorder never kept a Stripe value, and the Stripe keys below are this test's own. */
const recorded = JSON.parse(readFileSync(join(import.meta.dirname, '..', '..', 'packages', 'ghost-shim', 'fixtures', 'ghost5', 'members-long-nobody.json'), 'utf8')) as {
  input: { admin_settings: Record<string, unknown>; admin_settings_nobody: Record<string, unknown> }
}
const STRIPE = { stripe_secret_key: 'sk_test_X', stripe_publishable_key: 'pk_test_X', stripe_connect_secret_key: 'sk_test_Y', stripe_connect_account_id: 'acct_X', stripe_plans: '[]' }

test('Story 5.20: the record copies exactly two keys from the recorded payload, and never a Stripe one', () => {
  const on = patchOf({ settings: { ...recorded.input.admin_settings, ...STRIPE } }).site_settings
  assert.deepEqual(on.members, { signup_access: 'all', paid_enabled: true })
  const off = patchOf({ settings: { ...recorded.input.admin_settings_nobody, ...STRIPE } }).site_settings
  assert.deepEqual(off.members, { signup_access: 'none', paid_enabled: false })
  // nothing of Stripe's reaches the row, by name or by value
  for (const row of [on, off]) assert.doesNotMatch(JSON.stringify(row), /stripe|sk_test|pk_test|acct_/i)
  assert.deepEqual(Object.keys(off.members as object).sort(), ['paid_enabled', 'signup_access'])
})

test('Story 5.20: each of Ghost\'s four access values is a reading; anything else leaves the record as it was', () => {
  for (const access of SIGNUP_ACCESS) {
    assert.deepEqual(patchOf({ settings: { members_signup_access: access, paid_members_enabled: false } }).site_settings.members, { signup_access: access, paid_enabled: false })
  }
  const previous = { members: { signup_access: 'invite', paid_enabled: true } }
  for (const junk of [{}, { members_signup_access: 'everyone', paid_members_enabled: true }, { members_signup_access: 'all' }, { members_signup_access: 'all', paid_members_enabled: 'yes' }]) {
    assert.deepEqual(patchOf({ previous, settings: junk }).site_settings.members, previous.members, JSON.stringify(junk))
  }
  // a site with no record and no reading gains none
  assert.equal(patchOf({ settings: {} }).site_settings.members, undefined)
})

test('Story 5.20: the stored record is re-checked on the way out, and a site with no record reads as none', () => {
  assert.deepEqual(storedMembers({ public_url: 'x', members: { signup_access: 'none', paid_enabled: false, extra: 1 } }), { signup_access: 'none', paid_enabled: false })
  for (const junk of [null, undefined, 'x', {}, { members: null }, { members: [] }, { members: { signup_access: 'nobody', paid_enabled: false } }, { members: { signup_access: 'all' } }]) {
    assert.equal(storedMembers(junk), null, JSON.stringify(junk))
  }
})

/* ───────── STORY 5.21 — ONE MAPPING FOR EVERY KEY THE SETTINGS PAYLOAD DECIDES, and the snapshot the canvas draws Ghost's
   two surfaces from. The payload here is what T1 answered at the recording (MEASUREMENTS §55, `surfaces.json`'s
   `settings`), with this test's own Stripe keys fed in to prove none comes out. */

const surfacesRecording = (major: '5' | '6') =>
  JSON.parse(readFileSync(join(import.meta.dirname, '..', '..', 'packages', 'ghost-shim', 'fixtures', `ghost${major}`, 'surfaces.json'), 'utf8')) as {
    settings: Record<string, unknown>
  }

test('Story 5.21: connect, the daily check and the editor\'s re-read write the SAME keys the same way — probePatch is settingsPatch plus config\'s own', () => {
  for (const major of ['5', '6'] as const) {
    const settings = settingsOf(payload({ ...surfacesRecording(major).settings, ...STRIPE, codeinjection_head: '' }))
    const previous = { public_url: 'https://x.example/', plan_ask: true, something_later: 7 }
    const reread = settingsPatch(previous, settings)
    const { site_settings } = probePatch({ previous, previousSource: null, settings, verdict: null })
    // config's key is the only difference: the probe clears an unasked plan question, the re-read never touches it
    const { plan_ask: kept, ...rest } = reread
    assert.equal(kept, true, 'the re-read leaves plan_ask alone — it is config\'s, never the settings payload\'s')
    assert.deepEqual(site_settings, rest, `ghost${major}: the probe's patch is the shared mapping's`)
    // every key the payload decides, from named keys: the flag, the Portal four, the announcement verbatim, the brand
    assert.equal(reread.code_injection, false)
    assert.equal(reread.portal_button, false)
    assert.equal(reread.portal_button_source, 'probe')
    assert.equal(reread.portal_button_style, 'icon-and-text')
    assert.equal(reread.portal_button_signup_text, 'Subscribe')
    assert.deepEqual(reread.announcement, { content: '<p>Fixture announcement — seeded for VERIFY 21.</p>', background: 'accent', visibility: '["visitors"]' })
    assert.equal((reread.brand as { accent: string }).accent, surfacesRecording(major).settings.accent_color)
    // and it gains keys and loses none
    assert.equal(reread.public_url, 'https://x.example/')
    assert.equal(reread.something_later, 7)
    assert.doesNotMatch(JSON.stringify(reread), /stripe|sk_test|pk_test|acct_/i, 'a Stripe key or value reached the snapshot')
  }
})

test('Story 5.21: the re-read keeps a declared Portal answer over an assumption, and a reading still wins', () => {
  const answered = { portal_button: false, portal_button_source: 'declared' }
  const kept = settingsPatch(answered, settingsOf(payload({})))
  assert.equal(kept.portal_button, false)
  assert.equal(kept.portal_button_source, 'declared')
  // …while the LOOK is still the payload's: a declared on/off answer says nothing about the style or the label (review, 2026-09-26)
  const keptLook = settingsPatch(answered, settingsOf(payload({ portal_button_style: 'text-only', portal_button_signup_text: 'Join' })))
  assert.deepEqual([keptLook.portal_button, keptLook.portal_button_source, keptLook.portal_button_style, keptLook.portal_button_signup_text], [false, 'declared', 'text-only', 'Join'])
  const read = settingsPatch(answered, settingsOf(payload({ portal_button: true, portal_button_style: 'icon-only' })))
  assert.equal(read.portal_button, true)
  assert.equal(read.portal_button_source, 'probe')
  assert.equal(read.portal_button_style, 'icon-only')
})

test('Story 5.21: the snapshot the canvas draws from is re-checked on the way out, and junk draws nothing', () => {
  const stored = storedSurfaces({
    public_url: 'x',
    announcement: { content: '<p>Hi</p>', background: 'accent', visibility: '["visitors","free_members",7]' },
    portal_button: true,
    portal_button_source: 'probe',
    portal_button_style: 'text-only',
    portal_button_signup_text: '',
    brand: { accent: '#3832e5', nav: [] },
  })
  assert.deepEqual(stored, {
    announcement: { content: '<p>Hi</p>', background: 'accent', visibility: ['visitors', 'free_members'] },
    portal: { button: true, style: 'text-only', label: '', icon: null },
    accent: '#3832e5',
  })
  // Ghost's JSON string, or an array as `navOf` admits — never anything else
  assert.deepEqual(storedSurfaces({ announcement: { visibility: ['paid_members'] } }).announcement.visibility, ['paid_members'])
  for (const junk of [null, 'visitors', '{"a":1}', 'not json', 42]) assert.deepEqual(storedSurfaces({ announcement: { visibility: junk } }).announcement.visibility, [], JSON.stringify(junk))
  // a hostile accent never reaches CSS, and a button that is not `true` is off
  assert.equal(storedSurfaces({ brand: { accent: 'red;}body{display:none' } }).accent, null)
  for (const junk of ['true', 1, null, undefined]) assert.equal(storedSurfaces({ portal_button: junk }).portal.button, false, JSON.stringify(junk))
  // a snapshot written before this story carries no look: Ghost's own defaults
  assert.deepEqual(storedSurfaces({ portal_button: true }).portal, { button: true, style: 'icon-and-text', label: 'Subscribe', icon: null })
  // nothing at all — never probed, or junk — has nothing to draw
  for (const junk of [null, undefined, 'x', [], {}]) {
    assert.deepEqual(storedSurfaces(junk), { announcement: { content: '', background: '', visibility: [] }, portal: { button: false, style: 'icon-and-text', label: 'Subscribe', icon: null }, accent: null }, JSON.stringify(junk))
  }
})

/* ───────── STORY 5.24e — DW-278: the icon the site chose for Portal's button, and DW-280: a key Ghost left out. */

test('DW-278: portal_button_icon is stored — one of Portal\'s five presets, or the site\'s own image as an https URL, else none — and re-checked on the way out', () => {
  const icon = (value: unknown) => portalState(settingsOf(payload({ portal_button_icon: value }))).portal_button_icon
  // Portal's five (`trigger-button` ICON_MAPPING, 2.69.339 and 2.51.5) are readings, kept as sent
  for (const preset of PORTAL_ICONS) assert.equal(icon(preset), preset)
  // any other value is an image Portal draws as `<img src>`: https only, `imageUrl`'s rule (img-src admits data:)
  assert.equal(icon('https://ghost5.inflozo.com/content/images/2026/09/icon.png'), 'https://ghost5.inflozo.com/content/images/2026/09/icon.png')
  // Ghost's own default (null), an empty one, another case, and every hostile value: none — Portal's person
  for (const junk of [undefined, null, '', 'icon-6', 'ICON-1', 'icon', 'data:image/svg+xml,<svg onload=alert(1)>', 'javascript:alert(1)', 'http://x.example/i.png', '/content/images/i.png', 5]) {
    assert.equal(icon(junk), null, JSON.stringify(junk))
  }
  // the snapshot carries it, and the canvas's reader re-checks it exactly as it was checked on the way in
  assert.equal(settingsPatch({}, settingsOf(payload({ portal_button_icon: 'icon-5' }))).portal_button_icon, 'icon-5')
  assert.equal(storedSurfaces({ portal_button: true, portal_button_icon: 'icon-5' }).portal.icon, 'icon-5')
  assert.equal(storedSurfaces({ portal_button: true, portal_button_icon: 'https://x.example/i.png' }).portal.icon, 'https://x.example/i.png')
  for (const junk of ['javascript:alert(1)', 'data:image/png;base64,AAAA', 'icon-9', 7, {}]) {
    assert.equal(storedSurfaces({ portal_button: true, portal_button_icon: junk }).portal.icon, null, JSON.stringify(junk))
  }
})

test('DW-280: a key Ghost left out is no reading — the stored announcement, brand, code-injection flag and button look stand; a first read still writes nulls', () => {
  const full = {
    codeinjection_head: '<script>x()</script>',
    codeinjection_foot: '',
    announcement_content: '<p>Hi</p>',
    announcement_background: 'dark',
    announcement_visibility: '["visitors"]',
    accent_color: '#3832e5',
    logo: 'https://x.example/l.png',
    navigation: '[{"label":"Home","url":"/"}]',
    portal_button: true,
    portal_button_style: 'text-only',
    portal_button_signup_text: 'Join',
    portal_button_icon: 'icon-5',
  }
  const stored = settingsPatch({}, settingsOf(payload(full)))
  // the right shape, carrying none of those keys: every stored field stands
  const kept = settingsPatch(stored, settingsOf(payload({ title: 'Ghost6' })))
  assert.deepEqual(kept.announcement, { content: '<p>Hi</p>', background: 'dark', visibility: '["visitors"]' })
  assert.deepEqual(kept.brand, { accent: '#3832e5', logo: 'https://x.example/l.png', nav: [{ label: 'Home', url: '/' }] })
  assert.equal(kept.code_injection, true)
  assert.deepEqual([kept.portal_button_style, kept.portal_button_signup_text, kept.portal_button_icon], ['text-only', 'Join', 'icon-5'])
  // PER FIELD: a key sent is a reading — junk included, which reads as the reader's own null — and its siblings stand
  const one = settingsPatch(stored, settingsOf(payload({ announcement_content: '<p>New</p>', accent_color: 'red', portal_button_icon: null })))
  assert.deepEqual(one.announcement, { content: '<p>New</p>', background: 'dark', visibility: '["visitors"]' })
  assert.deepEqual(one.brand, { accent: null, logo: 'https://x.example/l.png', nav: [{ label: 'Home', url: '/' }] })
  assert.equal(one.portal_button_icon, null, 'the site went back to Ghost\'s person: a reading')
  // the code-injection flag is ONE boolean over two keys: decided when either half carries code, or both halves were sent
  assert.equal(settingsPatch(stored, settingsOf(payload({ codeinjection_head: '', codeinjection_foot: '' }))).code_injection, false)
  assert.equal(settingsPatch({ code_injection: false }, settingsOf(payload({ codeinjection_foot: '<!-- x -->' }))).code_injection, true)
  assert.equal(settingsPatch(stored, settingsOf(payload({ codeinjection_foot: '' }))).code_injection, true, 'one empty half says nothing of the other')
  // a brand stored before DW-71 loses its readerless keys at its next read, as before
  assert.deepEqual(Object.keys(settingsPatch({ brand: { ...(stored.brand as object), cover: 'https://x.example/c.png' } }, settingsOf(payload({}))).brand as object).sort(), ['accent', 'logo', 'nav'])
  // NOTHING STORED: the readers' own answers, nulls and all, as before
  const first = settingsPatch({}, settingsOf(payload({ title: 'Ghost6' })))
  assert.deepEqual(first.announcement, { content: null, background: null, visibility: null })
  assert.deepEqual(first.brand, { accent: null, logo: null, nav: [] })
  assert.equal(first.code_injection, false)
  assert.deepEqual([first.portal_button_style, first.portal_button_signup_text, first.portal_button_icon], ['icon-and-text', 'Subscribe', null])
})

test('R-215: the Sites question asks "No, it\'s off" FIRST — the primary is the stored assumption, so it changes nothing', () => {
  assert.equal(PORTAL_ANSWERS.primary.label, PORTAL_COPY.no)
  assert.equal(PORTAL_ANSWERS.secondary.label, PORTAL_COPY.yes)
  assert.deepEqual(Object.keys(PORTAL_ANSWERS), ['primary', 'secondary'], 'two answers, the primary first')
  // what an unreadable button already reads as is exactly what the primary answers
  const [primary, secondary]: string[] = [PORTAL_ANSWERS.primary.value, PORTAL_ANSWERS.secondary.value]
  assert.equal(portalState({}).portal_button, primary === 'yes')
  assert.notEqual(primary, secondary)
})

test('Story 7.12: the site\'s language (`locale`) is kept as Ghost holds it — a string is a reading, anything else leaves the stored one', () => {
  assert.equal(settingsPatch({}, settingsOf(payload({ locale: 'pt-BR' }))).locale, 'pt-BR', 'exactly, case included')
  assert.equal(settingsPatch({ locale: 'de' }, settingsOf(payload({ locale: 'es' }))).locale, 'es', 'a new reading replaces the stored one')
  assert.equal(settingsPatch({ locale: 'de' }, settingsOf(payload({ title: 'x' }))).locale, 'de', 'a payload without it keeps the stored one')
  assert.equal(settingsPatch({ locale: 'de' }, settingsOf(payload({ locale: 7 }))).locale, 'de', 'junk is no reading')
  assert.equal(Object.hasOwn(settingsPatch({}, settingsOf(payload({ title: 'x' }))), 'locale'), false, 'nothing stored and nothing read: no key')
})


test('Story 7.20a: the host the Backup step is drawn for — `hostSettings` present is Ghost(Pro), absent self-hosted, an unparsed body nothing', async () => {
  const { hostedByGhost } = await import('./lib/probe-rule.ts')
  assert.equal(hostedByGhost({ version: '6.58.0', hostSettings: { limits: {} } }), true)
  assert.equal(hostedByGhost({ version: '6.58.0', hostSettings: {} }), true, 'present, whatever it holds')
  assert.equal(hostedByGhost({ version: '6.58.0' }), false, 'a self-hosted config carries none (public-config/config.js:61)')
  assert.equal(hostedByGhost({ version: '6.58.0', hostSettings: null }), false)
  assert.equal(hostedByGhost(undefined), undefined, 'a body nobody parsed writes nothing')
  assert.equal(hostedByGhost(null), undefined)
  // the probe writes it in the same patch, only when the body was parsed
  const probe = readFileSync(join(import.meta.dirname, 'server', 'site-probe.ts'), 'utf8')
  assert.match(probe, /const hosted = hostedByGhost\(body\)/)
  assert.match(probe, /\.\.\.\(hosted === undefined \? \{\} : \{ hosted_by_ghost: hosted \}\)/)
  // and disconnect sets the gate back to owed in its one stamp (F7)
  const sites = readFileSync(join(import.meta.dirname, 'app', '(app)', 'app', '(authed)', 'sites', 'actions.ts'), 'utf8')
  assert.match(sites, /\{ disconnected_at: stampedAt, content_key: null, credentials_present: \{ content: false, admin: false, staff: false \}, backup_confirmed_at: null \}/)
})
