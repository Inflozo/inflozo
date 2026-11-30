// THE TWO PLACEMENT RULES, AS CODE (Story 5.4). Until now FR-D5 and R-37 stated them in prose and nothing enforced
// them: `SectionRegistryEntry` carries no placeable flag, and A25/A32/A33/A34 are named in `sections-inventory.md`
// § Placeable sections vs non-placeable treatments and nowhere else. Both rules are needed the moment a section can be
// duplicated (this story) and offered (Story 5.10's Section Picker, which calls the same two functions).
//
// Story 5.10 appends the `bindingContext` half below; `GET_FORBIDDEN_TARGETS` is R-7's own set, read from the
// vocabulary rather than repeated, so the two can never disagree. Story 5.11 appends the RING (`ringFor`,
// `samePartition`) at the foot, because "what may be placed here" and "what this section may become" are one rule.
//
// A CATEGORY, NOT A DESIGN, decides both: every design of A33 is a Koenig card treatment and every design of A25 is a
// Post Content layout, so the test is on the `{category}/{n}` id's first half.
//
// THE TWO ANSWERS ARE DIFFERENT SHAPES ON PURPOSE (UX-DR3, absent not greyed):
//   - a non-placeable treatment is ABSENT — `isPlaceable` is false, so the picker's rail never lists it and the editor
//     refuses a doc that names one (`editorData`). There is no sentence to show, because there is nothing to press.
//   - a second Post Content section is a REFUSAL of an action the user really did take, so `placementRefusal` answers
//     with the sentence to show where the action was pressed.

import { GET_FORBIDDEN_TARGETS, isRouteTemplate, PAYWALL_TARGET, ROUTE_TEMPLATE_TARGET } from './vocabulary.ts'
import type { BindingContext } from './vocabulary.ts'
import type { Surface } from './vocabulary.ts'
import { SUPERSEDED } from './changelog.ts'

/** STORY 5.20 — THE PAYWALL'S CATEGORIES: A32 Paywall / Content CTA, and R-158's two stand-ins for it
 *  (`packages/library/fixtures/paywall/`), which prove the choosing half until Story 10.107 brings A32's own designs and
 *  never ship (AD-35). They are the only categories whose designs compile to Ghost's `content-cta` partial
 *  (`validate.ts`'s `paywall-target`), and neither is ever placed on a canvas. */
export const PAYWALL_CATEGORIES = ['a32', 'paywall'] as const

/** The non-placeable treatments (`sections-inventory.md` § Placeable vs non-placeable): A32 Paywall / Content CTA,
 *  chosen in the Paywall Template editor (with its stand-ins, above); A33 Koenig Card Treatments, chosen by the card
 *  design module; A34 Pagination Styles, chosen on the designated main feed. One per project, chosen elsewhere, never
 *  dragged onto a canvas. */
export const NON_PLACEABLE = [...PAYWALL_CATEGORIES, 'a33', 'a34'] as const

/** A25 Post Content Layouts — the section that wraps Ghost's `{{content}}`. At most ONE per layout (R-37, FR-I1): a
 *  template that printed the article twice would print the post's body twice. */
export const POST_CONTENT = 'a25'

/** A24 Post Headers — the post's title and feature image. On `page.hbs` every one sits inside Ghost's page switch,
 *  `{{#if @page.show_title_and_feature_image}}` (Story 7.3, FR-I1: "the A24 designs compiled into it carry the guard"),
 *  so the compiler asks this one name rather than a design asking it of itself. */
export const POST_HEADER = 'a24'

/** `a25/3` → `a25`. Anything that is not a `{category}/{n}` id has no category, and is not placeable. */
export const categoryOf = (designId: string): string => (/^[a-z][a-z0-9]*\/\d+$/.test(designId) ? designId.split('/')[0]! : '')

/** Can this design be dragged onto a canvas at all? False for a treatment, which is chosen outside the canvas — so it
 *  never appears in the Picker rail, in Layers, in Shuffle or in Remix (FR-D5, FR-D12, FR-D13, FR-D17). */
export const isPlaceable = (designId: string): boolean => {
  const category = categoryOf(designId)
  return category !== '' && !(NON_PLACEABLE as readonly string[]).includes(category)
}

/** Why this design cannot be placed beside the designs already on the template, or `null` when it can. `present` is
 *  every design id the template already holds, in any order.
 *
 *  ONE RULE LIVES HERE TODAY — R-37's Post Content singleton. A non-placeable treatment answers `null`, because it is
 *  never offered in the first place: `isPlaceable` is the filter, and a sentence for a control that is absent would be
 *  a sentence nobody can reach. */
export function placementRefusal(designId: string, present: readonly string[]): string | null {
  if (categoryOf(designId) !== POST_CONTENT) return null
  return present.some((id) => categoryOf(id) === POST_CONTENT) ? 'this layout already prints the article' : null
}

// ─── Story 5.10 — the other half of "only what can work is offered" (FR-D12, FR-H7) ──────────────────────────────
//
// Until this story `compileTarget` was the whole filter, and `bindingContext` had NO RUNTIME READER anywhere. The
// two questions are different: `compileTarget` is "may this design be placed on this FILE", `bindingContext` is
// "does the resource this design binds EXIST there". On every design in the repo today they answer the same, which
// is exactly why a mistake in the table below would hide a design SILENTLY — the worst failure this surface has.
// So the table is paired with a VALIDATOR rule (`validate.ts`, `contextRefusal`): a design whose contexts fit none
// of its own targets is refused at assembly with a sentence. A wrong table then breaks a build for a real design
// instead of quietly shrinking a rail.

/** The `{{#get}}` resources of `appendix-b1-template-contexts.md` §5, as `bindingContext` values. §5's fifth
 *  resource, `newsletters`, is not a binding context, so it is not here. R-7 keeps the whole set off `error.hbs`
 *  and `private.hbs`: an error page that queries the database compounds the outage it is reporting. */
const GETTABLE: readonly BindingContext[] = ['posts', 'tags', 'authors', 'tiers']

/** What each template carries NATIVELY — `appendix-b1-template-contexts.md` §3's master matrix, one row per
 *  template, read through §3a's wrapper rule (a single-resource template renders `{post: {…}}`, a list template
 *  renders `posts` flat at the root). `none` is on every row: a design that binds no resource fits anywhere. */
const NATIVE: Readonly<Record<string, readonly BindingContext[]>> = {
  // §3: "Universal set only. Inherits the child render's root" — no resource of its own, ever
  'default.hbs': ['none'],
  'home.hbs': ['none', 'posts'],
  'index.hbs': ['none', 'posts'],
  // §3a: the post is the wrapper's `post` key, not the root
  'post.hbs': ['none', 'post'],
  // §3: identical to `post`, and the difference between them is the PRODUCT, which `compileTarget` expresses (§4.2)
  'page.hbs': ['none', 'post'],
  'tag.hbs': ['none', 'tag', 'posts'],
  'author.hbs': ['none', 'author', 'posts'],
  'error.hbs': ['none', 'error'],
  'private.hbs': ['none', 'private'],
  // Story 5.20: `{{content}}` executes the partial with the POST as `this` (`content.js:28`), so the post is at the ROOT
  // here, not inside a `{{#post}}` block — and the gettable resources join it below, as on any target a get may run on
  [PAYWALL_TARGET]: ['none', 'post'],
}

/** The files `NATIVE` has a row for — so a walk over "every template" reads the table and never a list beside it. */
export const NATIVE_FILES: readonly string[] = Object.keys(NATIVE)

/** Every binding context a design may reach on one template: its native set (§3) plus §5's `{{#get}}` resources,
 *  which R-7 withholds from `error.hbs` and `private.hbs`. A `custom-{name}.hbs` route renders through the list
 *  path with a flat root and only the data keys Inflozo itself declared (§3, the custom-route row), so it carries
 *  no resource natively and reaches the rest through a get. STORY 7.16c — one a collection or channel LISTS carries the
 *  route's `posts` natively (F3, the matrix's list row), so a feed there is its main feed; `posts` is in the answer either
 *  way (a get reaches it), so the set a design is offered by is the same, listed or not, and a route change never strands
 *  a feed (routine call 3). */
export const CONTEXTS_BY_TARGET = (file: string): readonly BindingContext[] => {
  const native = NATIVE[file] ?? ['none']
  return GET_FORBIDDEN_TARGETS.has(file) ? native : [...new Set([...native, ...GETTABLE])]
}

/** THE SINGULAR RESOURCE this template carries natively, or null where it carries none — Story 5.13's one export
 *  over the SAME `NATIVE` table above (FR-D22).
 *
 *  It exists because `CONTEXTS_BY_TARGET` folds `GETTABLE` into its answer, so it can no longer say what a template
 *  carries of its OWN: every gettable target would claim `posts`, `tags` and `authors`. "Which canvases have a
 *  preview subject" is exactly "which templates carry a singular resource", so the two questions read one table and
 *  a template added later is right by construction rather than by a list of four written down (standing rule 3, and
 *  standing rule 4 on the count).
 *
 *  `error` and `private` are not resources anything is previewed AS, and they are not in the returned set for the
 *  same reason they are not in `GETTABLE`: there is no row to choose. */
export const nativeResourceOf = (file: string): 'post' | 'tag' | 'author' | null =>
  (NATIVE[file] ?? []).find((c) => c === 'post' || c === 'tag' || c === 'author') as 'post' | 'tag' | 'author' | undefined ?? null

/** STORY 5.16 — MAY A DESIGN SIT ON THIS FILE? Its `compileTarget` answers, with ONE widening: a design that may sit
 *  on `home.hbs` may sit on `index.hbs`. Ghost hands the two files THE SAME POSTS AND PAGINATION — `/` renders
 *  `home.hbs` and `/page/N/` renders `index.hbs` off one collection router (`templates.js:67` puts `home` first only
 *  at exactly `/`), and `index.hbs` differs only in that `home` is not in its context, which no design reads. Home's
 *  page 2 is an exact copy of its page 1 until it is changed (R-179), so without this rule the copy of a Home holding
 *  a design that lists `home.hbs` alone would be refused on the next load. ONE rule for the three places that ask it:
 *  `offeredOn` below, `read.ts`'s stored-doc refusal and `synthesize`'s drop.
 *
 *  STORY 7.16b (DW-126) — AND A SECOND WIDENING: a design listing `ROUTE_TEMPLATE_TARGET` may sit on EVERY Routes Manager
 *  template (`isRouteTemplate`), whatever the user named it, and never on a membership file. The compiler asks this too. */
export const compilesTo = (compileTarget: readonly string[], file: string): boolean =>
  compileTarget.includes(file) ||
  (file === 'index.hbs' && compileTarget.includes('home.hbs')) ||
  (isRouteTemplate(file) && compileTarget.includes(ROUTE_TEMPLATE_TARGET))

/** DW-187 (Story 5.24e): the one spelling of "a site-wide section the page draws LAST" — A3's footers. Moved here from
 *  `apps/web/lib/editor.ts` by Story 7.1, so the canvas (`canvasStack`) and the compiler (`default.hbs`, footers after
 *  `{{{body}}}`) split the site doc by one rule. */
export const isSiteFooter = (designId: string): boolean => designId.startsWith('a3/')

/** THE ONE QUERY THE PICKER READS — the rail, the grid, the counts and every empty state (FR-D12).
 *
 *  Three conditions, all of them absences rather than refusals (UX-DR3): the design must be placeable at all, it
 *  must compile to this file, and the resources it binds must exist there. A design that fails any of them is never
 *  drawn and never counted, because the question is *could this ever do anything here* and the answer is no.
 *
 *  STORY 7.27b — AND IT IS NOT SUPERSEDED (FR-J14: "hidden from the Picker, placed instances keep rendering"). `superseded`
 *  is the changelog's set (`SUPERSEDED`), handed in by a test; nothing that draws or compiles a placed section asks this. */
export const offeredOn = (
  entry: { id: string; compileTarget: readonly string[]; bindingContext: readonly BindingContext[] },
  file: string,
  superseded: ReadonlySet<string> = SUPERSEDED,
): boolean => {
  if (superseded.has(entry.id) || !isPlaceable(entry.id) || !compilesTo(entry.compileTarget, file)) return false
  const here = CONTEXTS_BY_TARGET(file) as readonly string[]
  return entry.bindingContext.some((c) => here.includes(c))
}

/** Category order, NUMERICALLY — `a17` sorts after `a4`, which a string sort gets wrong. Anything that is not
 *  `a{n}` sorts after everything that is, by its own name, so a malformed id is last rather than first. */
export const byCategory = (a: string, b: string): number => {
  const n = (c: string) => (/^a\d+$/.test(c) ? Number(c.slice(1)) : Number.POSITIVE_INFINITY)
  return n(a) - n(b) || (a < b ? -1 : a > b ? 1 : 0)
}

// ─── Story 5.11 — THE RING: what this instance may BECOME (FR-D19, FR-D13) ───────────────────────────────────────
//
// The ring and the Picker answer the same question from two directions — what may be placed HERE, and what this
// section may become — and both are `bindingContext` ∧ `compileTarget` ∧ (A30's) `surface`. Two implementations of
// that rule is precisely the drift standing rule 3 forbids, so `ringFor` sits beside `offeredOn` and 5.12's Remix
// and Epic 8's "swap to a Free design" call it rather than writing it again.
//
// EQUAL SETS, NOT AN INTERSECTION, and that is the difference from `offeredOn`. The Picker asks whether a design
// fits ONE file; the ring asks whether two designs fit the SAME PLACES — A29's tag design and its author design
// are one category and two rings, and so are A31's error, private and custom-page designs. A swap that narrowed the
// set would silently take a section off a template it is already on.

/** What the ring reads of a design. A `SectionRegistryEntry` satisfies it; so does anything that carries the four. */
export type RingEntry = {
  id: string
  bindingContext: readonly BindingContext[]
  compileTarget: readonly string[]
  /** A30's declared surface — signup · signin · member home. Undefined on every design that is not one of A30's. */
  surface?: Surface
}

const sameSet = (a: readonly string[], b: readonly string[]): boolean => {
  const x = new Set(a)
  const y = new Set(b)
  return x.size === y.size && [...x].every((v) => y.has(v))
}

/** Could a section drawn as `a` be drawn as `b` and still work everywhere it already is? Same category, the same
 *  binding contexts, the same compile targets and the same declared surface. ONE comparison, so the ring, Shuffle
 *  and Remix cannot disagree about what a partition is. */
export const samePartition = (a: RingEntry, b: RingEntry): boolean =>
  categoryOf(a.id) !== '' &&
  categoryOf(a.id) === categoryOf(b.id) &&
  sameSet(a.bindingContext, b.bindingContext) &&
  sameSet(a.compileTarget, b.compileTarget) &&
  a.surface === b.surface

/** Every design this instance may become, INCLUDING the one it is, in `{n}` order — the strip's order, the
 *  counter's order and the order `[` and `]` step through. A non-placeable treatment is never in a ring, for the
 *  same reason it is never in the Picker: it is chosen somewhere else entirely (FR-D13, FR-D17).
 *
 *  A design outside the partition is not refused, it is ABSENT (UX-DR3) — there is nothing to press and nothing to
 *  explain. `switchDesign` is the one place a refusal is worded, and only a caller that reached past the ring can
 *  get one.
 *
 *  STORY 7.27b — A SUPERSEDED DESIGN IS ABSENT TOO, but for the instance's own: a section placed as one keeps it in its ring,
 *  so it is drawn, counted and returned to like any other (FR-J14's "placed instances keep rendering"). */
export function ringFor<T extends RingEntry>(entries: Iterable<T>, entry: RingEntry, superseded: ReadonlySet<string> = SUPERSEDED): T[] {
  if (!isPlaceable(entry.id)) return []
  const n = (id: string) => Number(id.split('/')[1] ?? 0)
  return [...entries].filter((e) => isPlaceable(e.id) && samePartition(entry, e) && (e.id === entry.id || !superseded.has(e.id))).sort((a, b) => n(a.id) - n(b.id))
}

// ─── Story 5.20 — THE PAYWALL'S RING: chosen on its own canvas, never placed (FR-H6, R-197) ──────────────────────

/** Is this a paywall design? Known by its one target, which `paywall-target` holds to the paywall's own categories. */
export const isPaywallDesign = (entry: { compileTarget: readonly string[] }): boolean => entry.compileTarget.includes(PAYWALL_TARGET)

/** Every paywall design the library holds, in `{n}` order — the Paywall canvas's ring. `ringFor` answers nothing for a
 *  treatment (it is never placed), so this is the one door a paywall design is chosen through: A32's designs from Story
 *  10.107, and today nothing at all, which is why the ring is ABSENT on the canvas (UX-DR3). STORY 7.27b's Review — and, as
 *  `ringFor`, no superseded design but the one the canvas holds (`current`). */
export function paywallRing<T extends RingEntry>(entries: Iterable<T>, current?: string, superseded: ReadonlySet<string> = SUPERSEDED): T[] {
  const n = (id: string) => Number(id.split('/')[1] ?? 0)
  return [...entries].filter((e) => isPaywallDesign(e) && (e.id === current || !superseded.has(e.id))).sort((a, b) => n(a.id) - n(b.id))
}
