/**
 * FR-C2's FOUR PROBES, AS PURE FUNCTIONS — the parsing half of Story 3.3, kept free of `next/*`,
 * of Supabase and of any client so `node --test` reaches every branch. `server/site-probe.ts`
 * next door does the two Admin calls and the one write; this decides what they mean.
 *
 * THE SHAPE `GET /admin/settings/` ANSWERS WITH, EXECUTED — not assumed. The integration key (no
 * Staff Access Token) read it on T1 6.58.0 and T3 5.130.6 on 2026-09-08 (MEASUREMENTS §39):
 * `{ meta, settings: [{ key, value }, …] }`, 117 rows on 6 and 99 on 5, and all six keys this
 * story needs are in both — `portal_button`, `codeinjection_head`, `codeinjection_foot`,
 * `announcement_content`, `announcement_background`, `announcement_visibility`. §15h item 21 had
 * measured the announcement three with a STAFF token, which is a credential Inflozo does not hold
 * until Epic 7, so the spec made confirming them with the integration key part of this story.
 *
 * `settingsOf` FLATTENS THAT ARRAY ONCE and every reader takes the flat record, so a payload of a
 * hundred rows is walked one time rather than once per reader. Anything that is not the executed
 * shape — an object, a string, a missing `settings` — flattens to `{}`, and every reader below
 * answers its own "could not read" from that: absence and nonsense land in the same place,
 * deliberately.
 *
 * STORY 3.4 ADDED ANOTHER READER, `brandOf`, TO THE SAME PAYLOAD — no second Admin call, no new
 * path — so connect, **Re-check plan** and Story 3.7's cron keep being the same function.
 */

export type Capability = 'full' | 'preview_only'
export type CapabilitySource = 'probe' | 'deploy_error' | 'user_declared'

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

/** Ghost's settings browse payload, flattened to `key → value`. */
export function settingsOf(body: unknown): Record<string, unknown> {
  const rows = (body as { settings?: unknown })?.settings
  if (!Array.isArray(rows)) return {}
  const out: Record<string, unknown> = {}
  for (const row of rows) {
    const key = (row as { key?: unknown })?.key
    if (typeof key === 'string') out[key] = (row as { value?: unknown }).value
  }
  return out
}

/**
 * ONE BOOLEAN, AND THE PAYLOAD DIES HERE. `codeinjection_head` and `codeinjection_foot` are read,
 * OR'd, and neither string is returned, stored, logged or put anywhere a render path could reach
 * it (NFR-3, FR-C2, the spine's Logging rule). The whole reason this is a function rather than an
 * `if` in the caller is that the payload never has to exist outside it.
 *
 * A value that is not a string is not code injection: Ghost answers `""` for an empty box (both
 * majors, §39), and whitespace alone is not code either.
 */
export function injectionFlag(settings: Record<string, unknown>): boolean {
  const set = (value: unknown) => typeof value === 'string' && value.trim() !== ''
  return set(settings.codeinjection_head) || set(settings.codeinjection_foot)
}

/**
 * UNREADABLE IS ASSUMED OFF — GHOST'S OWN DEFAULT (R-215, DW-277) — and the source records whether the value was read
 * or assumed. `default-settings.json` gives `portal_button` the `defaultValue` `"false"` on both majors (5.130.6
 * :338-344, 6.58.0 :409-415), and nothing in `core/server` switches it on at setup or in a migration. Readable →
 * `'probe'` and no question; unreadable (absent, or anything that is not a boolean) → `false` with `'default'`, and
 * `site-notices.tsx` asks the one question — "No, it's off" first, because the recommended answer is this stored
 * assumption — which writes `'declared'`. Story 3.7's daily check re-reads it, so `'probe'` always wins in the end. Until
 * R-215 the assumption was ON, from FR-C2's "on by default on essentially every site", which Ghost's source contradicts.
 *
 * Executed 2026-09-08: both test Ghosts answer a real JSON `false`, so the readable branch is the
 * one the live proof takes and the question is a unit contract until a Ghost that hides it exists.
 *
 * STORY 5.21 — AND THE BUTTON'S LOOK, off the same payload: `portal_button_style` (Ghost's three, validated by
 * Ghost's own `isIn`; anything else is Ghost's default, `icon-and-text`) and `portal_button_signup_text` (a string,
 * the empty one included — an empty label draws none, as Portal does — else Ghost's default "Subscribe"). Both are
 * PUBLIC settings on both majors (MEASUREMENTS §55), and the canvas draws Portal's button from them.
 *
 * STORY 5.24e (DW-278) — AND ITS ICON: `portal_button_icon`, one of Portal's five presets (`ICON_MAPPING` in its
 * `trigger-button`, 2.69.339 and 2.51.5) or the site's own uploaded image, which Ghost reads back as an absolute URL —
 * kept only as `https:`, because Portal draws it as an `<img src>` (`imageUrl`'s rule) — else null, Ghost's default
 * (`defaultValue: null`, both majors), which Portal draws as its person. Public on both majors; read on 2026-10-02: T1
 * `null`, T3 `icon-5`.
 */
export const PORTAL_STYLES = ['icon-and-text', 'icon-only', 'text-only'] as const
export type PortalStyle = (typeof PORTAL_STYLES)[number]
const portalStyle = (value: unknown): PortalStyle => ((PORTAL_STYLES as readonly unknown[]).includes(value) ? (value as PortalStyle) : 'icon-and-text')
const signupText = (value: unknown): string => (typeof value === 'string' ? value : 'Subscribe')
export const PORTAL_ICONS = ['icon-1', 'icon-2', 'icon-3', 'icon-4', 'icon-5'] as const
export type PortalIcon = (typeof PORTAL_ICONS)[number]
/** a preset's id, an `https:` image URL, or null — on the way in and on the way out alike */
const portalIcon = (value: unknown): string | null => ((PORTAL_ICONS as readonly unknown[]).includes(value) ? (value as PortalIcon) : imageUrl(value))

export function portalState(settings: Record<string, unknown>): {
  portal_button: boolean
  portal_button_source: 'probe' | 'default' | 'declared'
  portal_button_style: PortalStyle
  portal_button_signup_text: string
  portal_button_icon: string | null
} {
  const value = settings.portal_button
  const look = {
    portal_button_style: portalStyle(settings.portal_button_style),
    portal_button_signup_text: signupText(settings.portal_button_signup_text),
    portal_button_icon: portalIcon(settings.portal_button_icon),
  }
  return typeof value === 'boolean'
    ? { portal_button: value, portal_button_source: 'probe', ...look }
    : { portal_button: false, portal_button_source: 'default', ...look }
}

/**
 * THE ANNOUNCEMENT IS READ AND STORED, NOT RENDERED. FR-C4's seed is Story 3.4's; this only puts
 * the three values where 3.4 will find them, VERBATIM — `announcement_visibility` is a JSON
 * *string* (`"[\"visitors\"]"`, §15h item 21 and §39), and parsing it here would be this story
 * deciding a shape 3.4 has to decide anyway. A key Ghost did not send reads as null — and since DW-280
 * `settingsPatch` keeps a stored value over that null, so it is written only where nothing was stored.
 */
const ANNOUNCEMENT_KEYS = { content: 'announcement_content', background: 'announcement_background', visibility: 'announcement_visibility' } as const

export function announcementOf(settings: Record<string, unknown>): {
  content: string | null
  background: string | null
  visibility: string | null
} {
  const text = (value: unknown) => (typeof value === 'string' ? value : null)
  return {
    content: text(settings[ANNOUNCEMENT_KEYS.content]),
    background: text(settings[ANNOUNCEMENT_KEYS.background]),
    visibility: text(settings[ANNOUNCEMENT_KEYS.visibility]),
  }
}

/**
 * FR-C4's BRAND, READ OFF THE SAME PAYLOAD — Story 3.4's reader.
 *
 * NO ORDINAL HERE, and it is not a style choice: three comments in this file and one in
 * `epic-3-context.md` called this "the FIFTH reader" and it is the FOURTH. The readers that take
 * the flat record are `injectionFlag`, `portalState`, `announcementOf` and this one — `settingsOf`
 * BUILDS the record rather than reading it, and `capabilityOf` takes `hostSettings`, a different
 * payload. The header above said "the three readers" before this story, so +1 was always four.
 * Counts are derived, never restated (standing rule 4), and this one was restated wrong in four
 * places at once (review 5, 2026-09-09).
 *
 * THE SHAPE OF EVERY KEY WAS EXECUTED, not assumed (standing rule 1). The integration key's own
 * `GET /admin/settings/` on T1 6.58.0 and T3 5.130.6, 2026-09-08 (MEASUREMENTS §40):
 *
 *   accent_color   a hex STRING on both majors
 *   logo           a STRING, and EMPTY on both test servers at rest — which is why an empty
 *                  string has to mean "no logo" rather than a src of ""
 *   navigation     a JSON **STRING**, exactly as `announcement_visibility` is (§39) — never an
 *                  array. The array container is admitted anyway, because one major changing its
 *                  mind is cheaper to absorb here than to discover on a customer's screen
 *
 * THREE KEYS, BECAUSE THREE HAVE A READER (DW-71, Story 5.24b). It kept seven — `icon`, `cover`,
 * `description` and `title` besides — and nothing anywhere read those four: S2c draws the accent,
 * the logo and the menu, `placeholderFor` and the canvas's surfaces read the accent, and the
 * project a brand makes is named from `sites.title`, never from here. A stored value with no
 * claimant is how a column quietly becomes undeletable, so they are no longer stored; the epic
 * that wants a cover for a hero or an icon for a favicon reads it then, off the same payload.
 * Rows already stored keep the old keys until their next brand read, and nothing reads them.
 *
 * EVERY VALUE IS VALIDATED AT THIS BOUNDARY, because each one crosses into an attribute:
 *
 *   the accent is painted as an inline `style` (`placeholderFor`, and S2c's own swatch), so a
 *   string Ghost sent that is not a colour is a CSS injection into Inflozo's chrome;
 *
 *   the logo becomes an `<img src>`, and `img-src` admits `data:` (`csp.ts:60`) — a `data:`
 *   SVG is script — so only an `https:` URL survives. Ghost's own are absolute https;
 *
 *   nav entries keep their `url` for the epic that turns a menu into a section, but S2c renders
 *   them as TEXT PILLS WITH NO `href`, which is what the frame draws.
 */
export type NavItem = { label: string; url: string }

export type Brand = {
  accent: string | null
  logo: string | null
  nav: NavItem[]
}

/**
 * A colour Inflozo may paint with: `#rgb` or `#rrggbb` and nothing else. Exported because
 * `style-pack.ts` re-validates the accent it reads back out of a stored brand — the linked site's
 * (`siteAccentOf`, "From your site") and the one Use your brand seeds into a pack (`brandPacks`,
 * Story 6.6) — so a value validated on the way in is not thereby validated on the way out, and one
 * rule in one place is the only version of this that cannot drift.
 */
const ACCENT = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/

export const isAccent = (value: unknown): value is string =>
  typeof value === 'string' && ACCENT.test(value)

/**
 * An `https:` URL, or null. Not `isHttpUrl`'s question: this one becomes an `<img src>`.
 *
 * EXPORTED FOR THE SAME REASON `isAccent` IS: `style-pack.ts` re-validates the accent it reads
 * back out of a jsonb column rather than trusting it, and S2c reads the logo back out of one too
 * (review, 2026-09-08). A value that crosses into an attribute is checked where it crosses,
 * every time, not only where it was first stored.
 */
export function imageUrl(value: unknown): string | null {
  if (typeof value !== 'string' || value === '') return null
  try {
    return new URL(value).protocol === 'https:' ? value : null
  } catch {
    return null
  }
}

/**
 * The menu, out of either container. `allowlistOf` above is the idiom; the JSON string is the
 * one T1 and T3 actually send. An entry without both strings is not a menu item.
 */
export function navOf(value: unknown): NavItem[] {
  let list: unknown = value
  if (typeof list === 'string') {
    try {
      list = JSON.parse(list)
    } catch {
      return []
    }
  }
  if (!Array.isArray(list)) return []
  return list.flatMap((entry) => {
    const label = (entry as { label?: unknown })?.label
    const url = (entry as { url?: unknown })?.url
    return typeof label === 'string' && label.trim() !== '' && typeof url === 'string'
      ? [{ label, url }]
      : []
  })
}

/** the key each field is read from — here once, for the reader and for DW-280's guard in `settingsPatch` */
const BRAND_KEYS = { accent: 'accent_color', logo: 'logo', nav: 'navigation' } as const

export function brandOf(settings: Record<string, unknown>): Brand {
  const accent = settings[BRAND_KEYS.accent]
  // An empty string is Ghost's own "unset" for the logo (executed, §40): `imageUrl` makes it null.
  return {
    accent: isAccent(accent) ? accent : null,
    logo: imageUrl(settings[BRAND_KEYS.logo]),
    nav: navOf(settings[BRAND_KEYS.nav]),
  }
}

/**
 * IS THERE ANYTHING TO OFFER? A card that offers nothing is not drawn (UX-DR3), and the three
 * things S2c actually shows are the accent, the logo and the menu — a TITLE is not a brand,
 * because every Ghost site has one. Three callers ask this question — the connect redirect, the
 * S2c route's own 404 and the Sites card's link — so it is one predicate rather than three.
 *
 * It takes `unknown` because the other two read it back out of a jsonb column.
 */
export function hasBrand(brand: unknown): brand is Brand {
  // IT NARROWS TO `Brand`, SO IT CHECKS EVERY FIELD `Brand` PROMISES — all three, each exactly
  // (DW-71, Story 5.24b). It used to check the `nav` array and then OR the three together, so a
  // record admitted on a good accent carried an unchecked logo and an unchecked menu past it — a
  // valid accent beside a `javascript:` logo answered true. Each field reaches an
  // attribute or a render on S2c — the accent an inline `style`, the logo an `<img src>`, the menu
  // a list of text pills — so each is what `brandOf` would have written or the record is not a
  // brand. `brandOf` is the column's only author and always writes all three; the boundary is the
  // point. AND THEN SOMETHING TO OFFER: a record of three empties is not a card (UX-DR3).
  if (!isRecord(brand) || !Array.isArray(brand.nav)) return false
  const accent = brand.accent === null || isAccent(brand.accent)
  const logo = brand.logo === null || imageUrl(brand.logo) !== null
  const nav = navOf(brand.nav).length === brand.nav.length
  if (!accent || !logo || !nav) return false
  return isAccent(brand.accent) || imageUrl(brand.logo) !== null || brand.nav.length > 0
}

/**
 * S2c's OWN WORDS (`S2 Onboarding.dc.html:150-196`), so the harness and the tests read the app's
 * copy rather than retyping it — `PREVIEW_COPY` above is the pattern.
 *
 * ONE DEPARTURE FROM THE FRAME, and it is a fact Inflozo does not have: the frame captions the
 * swatch with the accent's NAME ("Burnt orange"). Ghost answers a hex and nothing else, so the
 * swatch is captioned with the hex in mono — the card's own idiom for a machine value. Naming a
 * colour would be asserting what was not read.
 *
 * THE SENTENCES THE FRAME DOES NOT DRAW are the offer link on the Sites card and the captions
 * under **Use your brand** — the owner's ruling at Question 1 (2026-09-08) asks the screen to say
 * WHICH project it will brand before the press, not after, and his Question 3 ruling makes a
 * second press ask rather than tell.
 */
export const BRAND_COPY = {
  title: 'Nice site. Want to keep the vibe?',
  sub: (host: string) => `We pulled these from ${host} — your call.`,
  siteToday: 'Your site today',
  accent: 'Accent color',
  navigation: 'Navigation',
  fonts: 'Fonts stay yours — pick a pairing once you’re in the editor.',
  homepage: 'Your homepage, already wearing your brand.',
  use: 'Use your brand',
  skip: 'Skip',
  /* The busy labels the two buttons wear while their action is in flight (the owner's test,
     finding 1). They are HERE rather than inline because these two are the controls he pressed:
     `app_text()` hands them to the deployed-site harness, so the run asserts the app's own words
     rather than a copy of them. Every other busy label in the app is a literal beside its button
     and is asserted by the mechanism instead — a list of words in one file is the thing that goes
     stale (standing rule 4). */
  using: 'Taking your brand…',
  skipping: 'Skipping…',
  /* The ✕'s accessible name — the owner's ask of 2026-09-10 ("Add a cross button too which will
     close the popup"). It says what it DOES rather than naming the glyph, and it is one word
     because **Skip** beside it writes nothing either: both mean "not now". The other popup's ✕
     says `KEYS.cancel` — "Cancel" — because S11e has a footer Cancel it shares a destination
     with; S2c has no Cancel, so its ✕ is not named after one. The harness reads both words from
     the app (standing rule 4). */
  close: 'Close',
  /** The Sites card's offer — a link, never a Banner: a Banner tells or asks, this offers. */
  offer: 'Use this site’s brand',
  /* What the offer says while the window is on its way (R-98) — `KEYS.opening`'s twin, and the
     same reason: opening the panel is a server round trip and the control used to sit through it
     saying nothing. */
  opening: 'Opening\u2026',
  willCreate: 'We’ll make a project for this site and put your brand on it.',
  /** At the cap the brand goes onto a project that already exists, so the caption NAMES it before
      the press — the owner's Question 1 ruling, and it says so whether or not cards are drawn.

      TWO SENTENCES, AND THE SECOND DOES NOT DEPEND ON THE FIRST (the owner's Question 5 ruling,
      option 1, 2026-09-09). It used to read "You're at your project limit, SO we'll put your brand
      on X", and after his Question 4 ruling that cause was gone: `brandTarget` prefers the project
      for this site on BOTH sides of the cap, so the same row is named with room to spare and the
      limit decides nothing here. He kept the limit — someone at the cap still needs to know why no
      new project appears — and dropped the "so". The sentence states two facts and claims no
      relation between them. */
  willBrand: (name: string) => `You’re at your project limit. We’ll put your brand on “${name}”.`,
  /* THE OWNER'S QUESTION 3 RULING (2026-09-08): a second press SAYS what it already did and ASKS,
     rather than telling — and where there is more than one project it lets the customer pick
     which one, from cards carrying each project's own wireframe.

     THE ASKING IS NOT CONDITIONAL ON THE CARDS. His B1 scoped the CARDS to "more than one
     project"; the sentence he wrote is what a second press says, and a review found the code had
     tied both to the same count, so the one-project customer — the Free customer — was still told
     rather than asked, while his own manual test step 12 expected the question (review,
     2026-09-08). There are now three captions and no fourth: none yet → `willCreate`, at the cap →
     `willBrand` (which NAMES the project, Question 1), otherwise → `alreadyOn`, which asks. */
  alreadyOn: (name: string) => `You already put your brand on “${name}”. Apply it again?`,
  /* AT THE CAP **AND** WITH CARDS TO CHOOSE FROM — the owner's Question 5b ruling, his Question 6,
     option 1 (2026-09-09). ONE state, reachable only by a downgrade (Pro with two projects, then
     Free), and until his ruling it printed `willBrand`: the caption announced the answer and the
     cards underneath then asked the question. Both halves were his — the sentence is the Question 5
     ruling, the cards are the Question 3 ruling — so the review put the collision to him rather
     than choosing between two of his own rulings (standing rule 6, review 4, 2026-09-09).

     IT NAMES NO PROJECT, AND THAT IS THE POINT rather than an omission: the cards name them, one
     per project, with the site's own already ticked, so a name in the caption is the pre-answer he
     ruled against. This is NOT the `atLimitPick` review 2 deleted — that one named no project on a
     screen that DREW NO CARDS, so nothing on it said which project would be branded, and no step
     or criterion ever reached it. This one is reachable, it is asserted by `brand-atcap-picker`,
     and the thing that names the project is on the screen beside it.

     `willBrand` IS UNTOUCHED and still runs at the cap with one project, which is every Free
     customer: there the caption is the only thing that can name the row, so it does (Question 5). */
  atLimitChoose: 'You’re at your project limit, so no new project — pick the one to wear your brand.',
  whichProject: 'Which project?',
  /** The card for the project this site's brand is already on, so the chooser says which is which. */
  thisSite: 'This site’s project',
  /* AND THE MARKER FOR A CARD BOUND TO A DIFFERENT SITE. The chooser lists every project, so a
     project already linked to ANOTHER connected site is on it, and picking it paints this site's
     brand onto that one. That is allowed and deliberate — `linked_site_id` is never touched, so
     the binding does not move (FR-B5) — but it was unlabelled, and a card that says nothing while
     the card beside it says "This site's project" reads as unbound. Two review layers met it
     independently (review 3, 2026-09-08). It is the same marker in the same slot, so no second
     vocabulary: R-74 is satisfied by the frame's own idiom, not by a new one. */
  otherSite: 'Another site’s project',
  /** The matrix's "insert fails → the page says so", in the voice `COULD_NOT` already speaks. */
  failed: 'We couldn’t save that just now. Try again in a moment.',
} as const

/**
 * S2c'S OWN URL, IN ONE PLACE. The Sites card's offer link and the two redirects out of
 * `connectSite`/`useBrand` are the same address, and it was written out at both — one rename and
 * the card's link and the actions' redirects drift apart with nothing failing (review,
 * 2026-09-08; standing rule 7). It lives here rather than in `sites/actions.ts` because a
 * `'use server'` module may export only async functions.
 *
 * It is the BROWSER's path — what `proxy.ts` rewrites onto the internal `/app/sites/brand` — and
 * so it is not `revalidatePath`'s argument.
 *
 * IT MUST KEEP ITS QUERY STRING. `sites/actions.ts` builds the failure URL by APPENDING
 * `&failed=1` to this, so a "tidier" `/sites/brand/${siteId}` would silently produce
 * `/sites/brand/xyz&failed=1` — one path segment, no flag, no sentence, and nothing failing
 * anywhere (review 5, 2026-09-09; standing rule 7 — the coupling is invisible from that end).
 */
export const brandPath = (siteId: string) => `/sites/brand?site=${siteId}`
/* …and S2c as a window over the Sites list is `brandPopupPath`, in `lib/connect-rule.ts` beside
   `keysPopupPath` since Story 5.24b: both windows are built by `sitesPath`, which carries the list's
   own search through them (DW-82), and this module keeps importing nothing. */

/**
 * WHICH PROJECT WEARS THE BRAND — one rule, because S2c prints it in the caption and `useBrand`
 * re-makes it at the press, and two copies of it is how the caption and the write drift apart.
 * `lib/plan.ts`'s own header is the argument: three copies of a paywall predicate disagreed and
 * nothing failed, because nothing executed the comparison.
 *
 * THE PROJECT FOR THIS SITE WINS WHENEVER THERE IS ONE — the owner's **Question 4** ruling
 * (2026-09-08), and it is the same row on both sides of the cap. With room that is what
 * "seeding is idempotent" means when the offer never retires: without it, the second press of a
 * permanently-visible link inserted a SECOND project with the same name for the same site, on
 * every plan with room (review, 2026-09-08). AT THE CAP it is now that row too, where before it
 * was always the most recently updated one — which meant the ticked card and the card marked
 * "This site's project" could be two different cards, against AC 6 and against his Question 3
 * words. He ruled the tick and the label sit together.
 *
 * ONLY WHEN THIS SITE HAS NO PROJECT do the two sides differ, and then Question 1 decides: at the
 * cap the most recently updated project (the dashboard's own order), with room none at all, which
 * is what makes one.
 *
 * It takes the cap as a boolean rather than a plan so this module keeps importing nothing;
 * `atCap` stays the one place the comparison itself lives.
 */
export function brandTarget<T extends { id: string; linked_site_id?: string | null }>(
  capped: boolean,
  projects: T[],
  siteId: string,
): T | undefined {
  return projects.find((row) => row.linked_site_id === siteId) ?? (capped ? projects[0] : undefined)
}

/**
 * WHAT `useBrand` DOES AFTER THE DATABASE REFUSED ITS INSERT WITH `23505` (Story 3.9, DW-69; the
 * shape was fixed at its review, 2026-09-11). The insert sets two unique columns — `slug` and
 * `linked_site_id` — so the refusal does not say which collided, and this re-reads the rows and
 * decides:
 *   - the project for THIS site now exists → it is the one to paint; the other press made it;
 *   - none, and there is room → `'retry'`: the collision was the slug, take the next free one;
 *   - none, and the account is now at the cap → `'refresh'`: a create elsewhere took the last
 *     slot, so re-render S2c with the true cards and write nothing — the stale-decision guard's
 *     own answer. NOT `brandTarget`'s "newest project": that is right for a caption and wrong
 *     for a write the customer never chose.
 * Pure, so the three branches are read in a test; the action walks the answer.
 */
export function brandRetry<T extends { id: string; linked_site_id?: string | null }>(
  capped: boolean,
  projects: T[],
  siteId: string,
): T | 'retry' | 'refresh' {
  return projects.find((row) => row.linked_site_id === siteId) ?? (capped ? 'refresh' : 'retry')
}

/**
 * THE THEME-NAME PREFIX FR-J10 FREEZES AT FIRST DEPLOY — `inflozo-{project-slug}`. At CONNECT
 * there is no project and no name, so "test the frozen name against the allowlist" has nothing to
 * test; the question the rule asks instead is whether the allowlist could EVER admit an Inflozo
 * theme.
 */
export const THEME_PREFIX = 'inflozo-'

const FULL = { capability: 'full', capability_source: 'probe' } as const
const PREVIEW = { capability: 'preview_only', capability_source: 'probe' } as const

export type CapabilityVerdict =
  | { capability: Capability; capability_source: CapabilitySource }
  | { ask: true }
  | null

/**
 * STORY 7.20a — WHICH HOST THE BACKUP STEP IS DRAWN FOR (`sites.hosted_by_ghost`), from the `config` body the probe already
 * parses: `hostSettings` present is Ghost(Pro), absent is self-hosted. Read in source: `public-config/config.js:61`
 * answers `hostSettings: config.get('hostSettings')`, and no self-hosted default sets it — unobserved on a Ghost(Pro) site until
 * the Ghost(Pro) launch gate. A body nobody parsed answers undefined, and the probe then writes nothing (null stays "not yet
 * probed", whose sub line is the address alone — since R-283 the host names the sub line and nothing else).
 */
export const hostedByGhost = (body: { hostSettings?: unknown; [key: string]: unknown } | null | undefined): boolean | undefined =>
  body === null || body === undefined || typeof body !== 'object' ? undefined : body.hostSettings !== undefined && body.hostSettings !== null

/**
 * `customThemes` IS AN ALLOWLIST OF THEME NAMES, NOT A BOOLEAN (read in Ghost's source; EXPERIENCE
 * F5), so "present" does not mean "blocked". The test is whether any entry begins `inflozo-`; a
 * Starter allowlist of Ghost's own themes admits none, which is the answer FR-C2 wants.
 *
 * ⛔ THE GHOST(PRO) PAYLOAD IS UNOBSERVED (§4 T4 — no Ghost(Pro) site exists until the launch-gate
 * Starter trial). So this branch is proved against a SYNTHESISED payload in a test that says so in
 * its own name, and the day a real one arrives THIS is the line it confirms or refutes. Two
 * container shapes are admitted because only one of them has ever been seen in a document: the
 * bare array the spec's matrix names, and the `{ allowlist: [...] }` Ghost's limit service uses.
 *
 * THE THREE ANSWERS:
 *   a pair   — write `capability` and `capability_source`
 *   { ask }  — `hostSettings` is there and its shape cannot be read: the ONE path that asks the
 *              user a question, and it stores `site_settings.plan_ask` rather than guessing
 *   null     — write nothing. A Ghost(Pro) site seen while the flag is off: the probe is not
 *              allowed to judge it, so `capability` is left exactly as it was (the matrix's "Flag
 *              off (production seed) → capability untouched").
 *
 * `hostSettings` ABSENT IS SELF-HOSTED AND UNLIMITED — executed on both majors (§15h item 2, and
 * re-confirmed §39) — and that answer does not depend on the flag: it is a fact about the payload,
 * not a judgement about a plan, which is why T1 and T3 come out `full`/`probe` in production with
 * the flag off.
 */
export function capabilityOf(hostSettings: unknown, flagOn: boolean): CapabilityVerdict {
  if (hostSettings === undefined || hostSettings === null) return FULL
  if (!flagOn) return null
  const limits = (hostSettings as { limits?: unknown })?.limits
  if (!isRecord(limits)) return { ask: true }
  // No `customThemes` limit at all is no restriction — a Publisher plan, not a broken read.
  if (!('customThemes' in limits)) return FULL
  const allowed = allowlistOf(limits.customThemes)
  if (!allowed) return { ask: true }
  return allowed.some((name) => name.startsWith(THEME_PREFIX)) ? FULL : PREVIEW
}

/** The names in a `customThemes` limit, or null when its shape is not one we can read. */
function allowlistOf(limit: unknown): string[] | null {
  const list = Array.isArray(limit) ? limit : isRecord(limit) ? limit.allowlist : undefined
  if (!Array.isArray(list)) return null
  return list.every((name) => typeof name === 'string') ? (list as string[]) : null
}

/**
 * B15's OWN WORDS (`B Missing Surfaces.dc.html:1188-1225`), so the harness and the tests read the
 * app's copy rather than retyping it — `connect-rule.ts`'s `SITES_EMPTY` is the pattern.
 *
 * STORY 7.26 (DW-60) — THE FRAME AS DRAWN, ITS TWO DEPARTURES ENDED. B15 shipped without the frame's **Export theme zip** and its
 * greyed **Ship it**, and with the body's export half cut, because neither path existed yet (UX-DR3). Both exist now, so the
 * control row is the frame's: **Export theme zip** (ink primary — `exportZip`, the export's door for this card's linked project,
 * which opens its editor with the export asked), Re-check plan, and **Ship it** greyed with its reason under it (P0-0,
 * `shipBlocked`); the body promises the export again. The rest is the frame: the sky panel, the cause attributed to GHOST
 * rather than to us, the two named routes out.
 *
 * "PUBLISHER OR HIGHER", never "Creator" (EXPERIENCE.md:628 — the A9 correction of 2026-09-04).
 * The tier the site is ON is not named: `customThemes` says what the plan forbids, not what it is
 * called, and this story reads nothing that would make "Starter" a fact.
 */
export const PREVIEW_COPY = {
  chip: 'Preview-only',
  title: 'This site’s Ghost(Pro) plan does not allow custom themes',
  body: 'Ghost restricts theme uploads on this plan, so we cannot deploy to this site. You can design and preview everything here, and export a theme zip whenever you want.',
  clearsTitle: 'What clears this',
  clears: [
    'Upgrade the site to Ghost(Pro) Publisher or higher, then re-check here',
    'Or move the site to self-hosted Ghost, where theme upload is always available',
  ],
  recheck: 'Re-check plan',
  /** STORY 7.26 — the frame's primary (`:1221`): the export, for the linked project (or a menu of them when several link the site) */
  exportZip: 'Export theme zip',
  /** STORY 7.26 — the reason under the frame's greyed Ship it (P0-0; the button says `DEPLOY_WORDS.ship`) */
  shipBlocked: "This site's plan doesn't accept custom themes, so Inflozo can't ship to it.",
  /** The banner the card shows when a re-check could not reach Ghost. */
  recheckFailed: 'We couldn’t re-check that plan just now. Try again in a moment.',
} as const

/** STORY 7.26 — where B15's Export theme zip goes: the project's editor with the export asked (`?export`, which the editor reads once
 *  on mount and removes) — the export needs the edit lock, which lives in the editor, so it is never built from the Sites page */
export const exportAsk = (projectId: string): string => `/projects/${projectId}?export=1`

/** STORY 7.26 — B15's EXPORT CONTROL for the projects that link the site (`projects.linked_site_id`): none → no control (nothing to
 *  export from this card); one → a link to its editor with the export asked; several → one link per project by its name, in a menu
 *  (`sites/export-menu.tsx`). Story 7.26's Review: SEVERAL NEVER HAPPENS — `projects_linked_site_id_key` (DW-69) lets one project link
 *  a site (walk 126c: a second link refused 23505), so the menu is unreachable; whether it goes is the spec's Question 3 */
export type ExportDoor = { href: string } | { links: readonly { id: string; name: string; href: string }[] } | null
export function exportDoor(projects: readonly { id: string; name: string }[]): ExportDoor {
  if (projects.length === 0) return null
  if (projects.length === 1) return { href: exportAsk((projects[0] as { id: string }).id) }
  return { links: projects.map((p) => ({ id: p.id, name: p.name, href: exportAsk(p.id) })) }
}

/**
 * THE ONE-TIME NOTICE. It merely TELLS, so it keeps the Banner's sentence and one button rather
 * than the owner's two-button exception. The words are his, from the story's own manual test.
 */
export const INJECTION_COPY = {
  body: 'This site has code injection set in Ghost. Your live pages can legitimately look different from the canvas — Inflozo doesn’t control that code.',
  dismiss: 'Got it',
} as const

/**
 * THE TWO QUESTIONS, and there are only two paths in the whole story that reach one (FR-C8:
 * probes, never questions). Each is a Banner with the Kit's two 32px buttons — the owner's ruled
 * exception for a banner that ASKS (`banner.tsx:9-13`) — and the recommended answer is the
 * primary, which is also the value a form submitted with no scripts sends.
 */
export const PORTAL_COPY = {
  body: 'We couldn’t tell whether Ghost’s subscribe button shows on this site. It’s the floating button in the corner that opens the sign-up window.',
  yes: 'Yes, it shows',
  no: 'No, it’s off',
} as const

/** The question's two answers IN ORDER, the primary first (R-215): "No, it's off", the stored assumption — what an
 *  unreadable button already reads as (`portalState`), so the recommended answer changes nothing. */
export const PORTAL_ANSWERS = {
  primary: { value: 'no', label: PORTAL_COPY.no },
  secondary: { value: 'yes', label: PORTAL_COPY.yes },
} as const

export const PLAN_COPY = {
  body: 'We couldn’t read what this site’s Ghost(Pro) plan allows. Does it let you upload a custom theme?',
  full: 'Yes — custom themes allowed',
  preview: 'No — themes are restricted',
} as const

/**
 * IS THIS THE SHAPE GHOST ACTUALLY ANSWERS WITH? `settings/` is a browse and answers
 * `{ meta, settings: [{key, value}] }` on both majors (§39). A 200 carrying anything else is a
 * read that did not happen: `settingsOf` would flatten it to `{}` and every reader below would
 * then answer its "could not read" — `code_injection` false, Portal back to `default`, the
 * announcement nulled — about a payload nobody parsed. That is a WIPE wearing a probe's clothes,
 * so the caller checks this first and writes nothing (review, 2026-09-08).
 */
export function settingsReadable(body: unknown): boolean {
  return Array.isArray((body as { settings?: unknown })?.settings)
}

/**
 * STORY 5.20 — FR-H6's ONE RECORD OF THE MEMBER SWITCHES: `site_settings.members`, copied from the Admin `settings/`
 * payload the probe already reads (connect, the daily check and the editor's Re-check), and read by every warning — the
 * Paywall canvas's members-off card, the Sites notice and a placed member ask's line.
 *
 * EXACTLY TWO FIELDS, AND NEVER A STRIPE KEY. The same payload carries every Stripe setting, secrets included
 * (executed read-only on T1 6.58.0 and T3 5.130.6 at the story's Create, and recorded as MEASUREMENTS §54), so the record
 * is BUILT from two named keys rather than filtered from the payload: `members_signup_access` — the stored switch, one of
 * Ghost's four values (`default-settings.json`) — and `paid_members_enabled`, Ghost's own calculation (members on AND
 * Stripe connected, `SettingsHelpers.js` :79-81). Anything else, or either missing, is no reading: the record is left as
 * it was, because a probe may overwrite an answer with a reading, never with an assumption (`probePatch`'s rule).
 */
export const SIGNUP_ACCESS = ['all', 'paid', 'invite', 'none'] as const
export type Members = { signup_access: (typeof SIGNUP_ACCESS)[number]; paid_enabled: boolean }

const membersFrom = (signupAccess: unknown, paidEnabled: unknown): Members | null =>
  (SIGNUP_ACCESS as readonly unknown[]).includes(signupAccess) && typeof paidEnabled === 'boolean'
    ? { signup_access: signupAccess as Members['signup_access'], paid_enabled: paidEnabled }
    : null

/** The record, from Ghost's flattened Admin settings — or null where the payload does not carry both, well-formed. */
export const membersOf = (settings: Record<string, unknown>): Members | null =>
  membersFrom(settings.members_signup_access, settings.paid_members_enabled)

/** The record AS STORED (`sites.site_settings.members`), re-checked on the way out — or null for a site with no record
 *  yet, which warns nothing anywhere (the spec's "No record yet" row). */
export const storedMembers = (siteSettings: unknown): Members | null => {
  const members = isRecord(siteSettings) ? siteSettings.members : undefined
  return isRecord(members) ? membersFrom(members.signup_access, members.paid_enabled) : null
}

/**
 * STORY 5.21 — WHAT THE CANVAS DRAWS GHOST'S TWO SURFACES FROM (FR-H5): the connection's snapshot, AS STORED, re-checked
 * on the way out exactly as `storedMembers` is — the announcement bar Story 3.3 keeps verbatim, the Portal keys and the
 * brand's accent. Never null: a site whose snapshot is missing or junk has nothing to draw, which is the same answer
 * (no words, an empty audience, the button off).
 *
 *   `announcement.visibility` is Ghost's JSON STRING (`"[\"visitors\"]"`, §39) parsed HERE, the one reader that needs it
 *   as a list; an array is admitted too (`navOf`'s idiom), and anything that is not a string inside it is dropped.
 *   `portal.button` is the stored boolean whatever its source — a `'default'` or `'declared'` answer is drawn as stored,
 *   and since R-215 an assumed one is stored `false`.
 *   `portal.icon` is a preset's id or an `https:` URL, re-checked exactly as it was checked on the way in (DW-278).
 *   `accent` is `isAccent`'s, or null, because it is painted into CSS (NFR-3).
 */
export type Surfaces = {
  announcement: { content: string; background: string; visibility: readonly string[] }
  portal: { button: boolean; style: PortalStyle; label: string; icon: string | null }
  accent: string | null
}

const visibilityOf = (value: unknown): string[] => {
  let list: unknown = value
  if (typeof list === 'string') {
    try {
      list = JSON.parse(list)
    } catch {
      return []
    }
  }
  return Array.isArray(list) ? list.filter((v): v is string => typeof v === 'string') : []
}

export const storedSurfaces = (siteSettings: unknown): Surfaces => {
  const s = isRecord(siteSettings) ? siteSettings : {}
  const announcement = isRecord(s.announcement) ? s.announcement : {}
  const brand = isRecord(s.brand) ? s.brand : {}
  return {
    announcement: {
      content: typeof announcement.content === 'string' ? announcement.content : '',
      background: typeof announcement.background === 'string' ? announcement.background : '',
      visibility: visibilityOf(announcement.visibility),
    },
    portal: { button: s.portal_button === true, style: portalStyle(s.portal_button_style), label: signupText(s.portal_button_signup_text), icon: portalIcon(s.portal_button_icon) },
    accent: isAccent(brand.accent) ? brand.accent : null,
  }
}

/**
 * STORY 5.21 — EVERY KEY THE ADMIN `settings/` PAYLOAD DECIDES, AS ONE MAPPING: the code-injection flag, the Portal keys
 * under the declared rule, the announcement, the brand and the members record. Connect, the daily check (`probePatch`,
 * below) and the editor's re-read on open (`readSettings`) all write through this one function, so the three can never
 * disagree about a key — before it, the re-read was a second mapping of one key (5.20's `readMembers`).
 *
 * It GAINS keys and loses none: `previous` is spread first, so `public_url`, `plan_ask` and anything a later story puts
 * there survive. `plan_ask` and the capability pair are config's (`hostSettings`), not this payload's — `probePatch` owns
 * them. NEVER A STRIPE KEY: every value is built from a named key, never filtered from the payload (MEASUREMENTS §54).
 *
 * THE PORTAL RULE — A PROBE MAY OVERWRITE AN ANSWER WITH A READING, NEVER WITH AN ASSUMPTION. `portalState` cannot see
 * that the user already answered, so on a Ghost that keeps hiding `portal_button` every re-read would put `false`/`default`
 * back over the user's "Yes, it shows" and ask again, for ever. A real read (`'probe'`) still wins.
 *
 * DW-280 — THE SAME RULE, PER KEY: a key Ghost sent is a reading (junk included, which reads as the reader's own null or
 * default); a key it LEFT OUT is no reading, so the stored field stands — the announcement's three, the brand's three, the
 * button's look and the code-injection flag. `members` (below) was the first to have this guard. Where nothing is stored
 * the reader's own answer is written, nulls and all, as before. NOT `portal_button` itself: a payload without it reads
 * as Ghost's own default (`false`, source `'default'`, R-215) and REPLACES a stored reading of `true` — only a DECLARED
 * answer is kept over it (the Portal rule above).
 */
export function settingsPatch(previous: Record<string, unknown>, settings: Record<string, unknown>): Record<string, unknown> {
  const portal = portalState(settings)
  // An assumption does not overwrite an answer; a reading does.
  const declared = portal.portal_button_source === 'default' && previous.portal_button_source === 'declared'
  const sent = (key: string) => Object.hasOwn(settings, key)
  /** the reader's record, each field whose key Ghost left out kept from the stored record where it has one (a field
   *  named as Ghost names its key needs no `keys`) */
  const kept = <T extends Record<string, unknown>>(read: T, stored: unknown, keys?: Readonly<Record<keyof T, string>>): T => {
    const was = isRecord(stored) ? stored : {}
    return Object.fromEntries(Object.entries(read).map(([field, value]) => [field, sent(keys?.[field] ?? field) || !Object.hasOwn(was, field) ? value : was[field]])) as T
  }
  const { portal_button_style, portal_button_signup_text, portal_button_icon } = portal
  // ONE stored boolean over two keys: a reading when either half carries code, or when both halves were sent
  const injection = injectionFlag(settings)
  const injectionRead = injection || (sent('codeinjection_head') && sent('codeinjection_foot')) || typeof previous.code_injection !== 'boolean'
  const next: Record<string, unknown> = {
    ...previous,
    code_injection: injectionRead ? injection : previous.code_injection,
    ...portal,
    ...kept({ portal_button_style, portal_button_signup_text, portal_button_icon }, previous),
    ...(declared ? { portal_button: previous.portal_button, portal_button_source: 'declared' } : {}),
    announcement: kept(announcementOf(settings), previous.announcement, ANNOUNCEMENT_KEYS),
    // FR-C4, Story 3.4: the brand, on the payload that was already read.
    brand: kept(brandOf(settings), previous.brand, BRAND_KEYS),
  }
  // STORY 5.20 — FR-H6's record of the member switches, only where the payload carries both halves well-formed; an
  // unreadable pair leaves the previous record standing (the spread above), never an assumption over a reading
  const members = membersOf(settings)
  if (members !== null) next.members = members
  // STORY 7.12 — Ghost's Publication Language (`locale`), the code its theme i18n names `locales/<locale>.json` after, read
  // where every other Ghost setting is read: a string is a reading and is kept exactly as Ghost holds it; anything else
  // leaves the stored one standing (the spread above). Translations compares it with the project's language, and a
  // project first linked to the site takes it (`languageAtLink`).
  if (typeof settings.locale === 'string') next.locale = settings.locale
  return next
}

/**
 * THE WHOLE WRITE A PROBE MAKES, AS A PURE FUNCTION — verdict and payload in, the row's patch out.
 * It lives here rather than in `server/site-probe.ts` because the mapping is where the story's
 * rules actually are, and behind `call()` and `supabaseAdmin()` nothing could reach it: the
 * `{ ask: true }` and `null` verdicts are unreachable on T1 and T3 (neither sends `hostSettings`)
 * and unreachable in the harness (the question is SEEDED, never probed), so before this the two
 * branches the `ghostpro_preview_probe` flag exists to gate ran in no test and on no server —
 * and the flag would have been flipped at the §4 T4 gate with them never once executed (review,
 * 2026-09-08, Verification Gap).
 *
 * TWO PRESERVATION RULES, and both are the same rule: A PROBE MAY OVERWRITE AN ANSWER WITH A
 * READING, NEVER WITH AN ASSUMPTION.
 *
 *   PORTAL — `settingsPatch`'s, above: since Story 5.21 every key the settings payload decides is
 *   that ONE mapping, which the editor's re-read on open writes through too.
 *
 *   THE PLAN QUESTION — `answerPlan` clears `plan_ask` so the question does not come back, and
 *   an unreadable `hostSettings` is unreadable every time, so the next probe would re-raise the
 *   question the user has already answered. A site whose `capability_source` is `'user_declared'`
 *   is not asked twice; a real verdict pair still overwrites it, because that is B15's
 *   "Re-check plan" clearing a site that has since been upgraded.
 */
export function probePatch(args: {
  previous: Record<string, unknown>
  previousSource: string | null
  settings: Record<string, unknown>
  verdict: CapabilityVerdict
}): {
  site_settings: Record<string, unknown>
  capability?: Capability
  capability_source?: CapabilitySource
} {
  const { previous, previousSource, settings, verdict } = args
  // STORY 5.21 — the settings payload's keys are the shared mapping's; what follows is config's alone
  const site_settings = settingsPatch(previous, settings)

  const asked = verdict !== null && 'ask' in verdict
  if (asked && previousSource !== 'user_declared') site_settings.plan_ask = true
  else delete site_settings.plan_ask

  const pair = verdict && 'capability' in verdict ? verdict : null
  return { site_settings, ...(pair ?? {}) }
}
