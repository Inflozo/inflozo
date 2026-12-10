import { orbitWeekly } from '@inflozo/library'
import type { EditorData } from '@/app/(app)/app/(authed)/projects/[id]/(editor)/read'
import { siteWith } from '@/lib/live-content'
import { storedSurfaces, type Surfaces } from '@/lib/probe-rule'

/* ────────────────────────────── THE KEYBOARD HARNESS'S FIXTURES — the project and the linked sites its headers pick.
 *
 * In a module of their own because two files read them: the layout hands one to the editor, and since DW-279 the
 * harness's own re-read (`actions.ts`, a `'use server'` file, which may export only async functions) answers from them.
 *
 * Every site's address is `https://127.0.0.1:9` — port 9 is `discard`, so nothing answers it. The harness's policy is
 * `connect-src 'self' https:`, so the editor's Content API reads ARE made, and fail — which is a site that is not
 * answering (5.18), and why the canvas paints the sample — and a journey's `page.route` can answer them instead (DW-257). */

export const HARNESS_PROJECT = { id: '00000000-0000-4000-8000-000000000009', name: 'Pilot sections' }

/** STORY 7.30 — the live deploy whose checklist `x-inflozo-harness-binding` plants (the switcher's row and dialog), and the only one
 *  the harness's two writes answer for (`actions.ts`' `harnessMark`, `harnessSaw`). The journey's canned Live ending names the same
 *  id, so a tick there reaches the switcher's count as on production */
export const HARNESS_BINDING_DEPLOY = '00000000-0000-4000-8000-000000000730'

/** Story 5.20 — the linked site the members-off walk previews: readable in shape, answering nothing, with a record whose
 *  Subscription access is Nobody */
export const MEMBERS_OFF_SITE: EditorData['site'] = {
  title: 'Harness site',
  origin: 'https://127.0.0.1:9',
  key: 'harness',
  members: { signup_access: 'none', paid_enabled: false },
}

/** Story 5.21 — the snapshot carrying Ghost's announcement bar and Portal's button (FR-H5): the recorded fixture's words
 *  plus a bold word and a link, on the sample's accent, to logged-out visitors and free members, and the button on in its
 *  default look. Through `storedSurfaces`, the one reader `read.ts` uses, so the harness can only hold a snapshot the
 *  product could have read. No members record, so the button is not checked against one. */
export const SURFACES: Surfaces = storedSurfaces({
  announcement: {
    content: '<p>Fixture announcement — <strong>seeded</strong> for <a href="https://ghost.org/">VERIFY 21</a>.</p>',
    background: 'accent',
    visibility: '["visitors","free_members"]',
  },
  portal_button: true,
  portal_button_source: 'probe',
  portal_button_style: 'icon-and-text',
  portal_button_signup_text: 'Subscribe',
  // the sample's own accent, so the harness names no colour of its own (`tokens.test.ts`)
  brand: { accent: orbitWeekly.site().accent_color, nav: [] },
})

/** Story 5.21 — the linked site whose stored snapshot is `SURFACES` (`x-inflozo-harness-site: surfaces`) */
export const SURFACES_SITE: EditorData['site'] = { title: 'Harness site', origin: 'https://127.0.0.1:9', key: 'harness', surfaces: SURFACES }

/** DW-279 — the same site whose STORED snapshot is empty (`x-inflozo-harness-site: surfaces-later`): it opens drawing
 *  neither surface, and the re-read on open answers `SURFACES` (`actions.ts`), so a journey sees a landed answer redraw
 *  them — the one thing a database-less harness could not see before. */
export const SURFACES_LATER_SITE: EditorData['site'] = { title: 'Harness site', origin: 'https://127.0.0.1:9', key: 'harness', surfaces: storedSurfaces({}) }

/** DW-273 — a linked site on Ghost 5 (`x-inflozo-harness-site: ghost-5`), THROUGH `siteWith`, the one rule `read.ts` hands
 *  the editor its site by: a stored `ghost_version` of T3's shape and no snapshot, so the journey sees the major reach the
 *  Paywall canvas's box — the wiring neither `siteWith`'s unit test nor `paywallPage`'s can see. */
export const GHOST_5_SITE: EditorData['site'] = siteWith({ title: 'Harness site', origin: 'https://127.0.0.1:9', key: 'harness' }, null, '5.130.6')

/** Story 9.1a — the same on Ghost 6 (`x-inflozo-harness-site: ghost-6`), T1's version, so a header's menu nests Ghost's + and - */
export const GHOST_6_SITE: EditorData['site'] = siteWith({ title: 'Harness site', origin: 'https://127.0.0.1:9', key: 'harness' }, null, '6.58.0')

/** Story 9.1a's review — a Ghost 6 from before `split` (`x-inflozo-harness-site: ghost-6.4`), so its menu prints Ghost's flat list */
export const GHOST_6_EARLY_SITE: EditorData['site'] = siteWith({ title: 'Harness site', origin: 'https://127.0.0.1:9', key: 'harness' }, null, '6.4.0')

/** Story 7.18b — the picker's other two sites and the project that holds one (ids of the harness's own, never the database's) */
export const HARNESS_SITES = {
  /** the linked site of every Ship it shape (`layout.tsx`' `shipOf`) — Story 7.22's history rows name it */
  linked: '00000000-0000-4000-8000-000000000718',
  held: '00000000-0000-4000-8000-000000000719',
  german: '00000000-0000-4000-8000-000000000720',
  holder: '00000000-0000-4000-8000-000000000721',
  /** the project `x-inflozo-harness-switch: confirm-held` says took the held site meanwhile */
  other: '00000000-0000-4000-8000-000000000722',
} as const
