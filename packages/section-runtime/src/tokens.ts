// The token engine — the full custom-property contract, and the one function every pack goes through to fill it.
//
// Why it ships with the runtime and not with Epic 6's packs: a design's CSS consumes pack custom properties
// EXCLUSIVELY (`var(--…)` only, AD-2), so without a token block nothing resolves and the canvas renders blank — three
// epics before any pack existed (step-6 stress finding F2). Story 6.1 made the reference set what every pack is: its
// AUTHORED inputs run through the engine. The contract kept every property and gained the page margin
// (`--site-margin`, DW-155) and the button's label (`--button-text`); every value is now the engine's.
//
// R-32 (Appendix D §D.0, AD-30): every row is COMPUTED from what the pack declared or AUTHORED by the pack's author, and
// there is no third state. A pack answers the authored rows — its colours per mode, two fonts, the scrim's strength,
// the pill radius and one step on each scale — and `packTokens` computes every other value by the rules
// below, so twelve packs cannot answer the contrast ground, the hover surface or the drop cap twelve ways.
//
// The contract is the data below; `reference-tokens.css` is the stylesheet emitted from it, and
// `tools/stress/test-vocabulary.mjs` reads the bytes of both — and of §D.0 — and fails on any drift (a test in a core
// package cannot read a file: AD-1 bans `node:fs` there, and the test-file exemption gives back only `node:test` and
// `node:assert`).
//
// THIS FILE IMPORTS NO LIBRARY (DW-323, Story 6.3): Paper — `REFERENCE_PACK`, `REFERENCE_TOKENS` and the stylesheet
// `referenceTokensCss` emits — reads the library's presets and lives on its own subpath, `./reference.ts`, so the
// package's index carries no preset and no font pool into a client.

import { contrast, darker, isHex, mix, rgba, stepToContrast } from './colour.ts'

export type TokenSource = 'computed' | 'authored'
export type TokenRow = { readonly source: TokenSource; readonly properties: readonly string[] }

/** The rows, named as Appendix D §D.0 names them, each marked and each naming the properties it resolves to. A pack
 *  answers an authored row; the library reads the property. Nothing outside this map may appear in a design's
 *  `var(--…)` without a fallback, and `test-vocabulary.mjs` holds §D.0 to it in both directions. A step row's colours
 *  are computed from the palette, but the row is AUTHORED: the author is asked for the step. */
export const TOKEN_ROWS: Readonly<Record<string, TokenRow>> = {
  // the palette's roles, per mode, hand-paired (FR-E1)
  palette: {
    source: 'authored',
    properties: ['--bg-page', '--bg-surface', '--text-body', '--text-muted', '--border-hairline', '--accent', '--text-on-accent'],
  },
  'border fade': { source: 'computed', properties: ['--border-fade'] },
  'contrast ground': { source: 'computed', properties: ['--bg-contrast'] },
  'on-contrast text': { source: 'computed', properties: ['--text-on-contrast'] },
  'accent-on-contrast': { source: 'computed', properties: ['--accent-on-contrast'] },
  elevation: { source: 'computed', properties: ['--bg-elevated'] },
  'hover surface': { source: 'computed', properties: ['--bg-hover'] },
  negative: { source: 'computed', properties: ['--negative'] },
  plate: { source: 'computed', properties: ['--plate'] },
  'tabular figures': { source: 'computed', properties: ['--figures-tabular'] },
  'drop-cap ratio': { source: 'computed', properties: ['--drop-cap-ratio'] },
  // the two genuine judgements beyond the palette (R-32) — the scrim's COLOUR is computed, its strength is not
  'scrim strength': { source: 'authored', properties: ['--scrim'] },
  'pill radius': { source: 'authored', properties: ['--radius-pill'] },
  fonts: { source: 'authored', properties: ['--font-heading', '--font-body'] },
  // the steps (R-230's values, in SCALES)
  'radius scale': { source: 'authored', properties: ['--radius-card', '--radius-control'] },
  'spacing density': {
    source: 'authored',
    properties: ['--space-section', '--space-section-compact', '--space-section-spacious', '--space-gap'],
  },
  'site width': { source: 'authored', properties: ['--site-width'] },
  // DW-155: the page margin is its own row beside the column gutter — the same for every pack
  'page margin': { source: 'computed', properties: ['--site-margin'] },
  gutters: { source: 'authored', properties: ['--space-gutter'] },
  'button style': { source: 'authored', properties: ['--button-fill', '--button-border', '--button-radius', '--button-text'] },
  'shadow level': { source: 'authored', properties: ['--shadow-card'] },
  'link style': { source: 'authored', properties: ['--link-color', '--link-decoration'] },
  // AD-3's carve-out: the ONE value a stylesheet cannot know when it is authored. `data-bind-style` sets it per element
  // from Ghost; the root default is what an unbound tag reads.
  'tag accent': { source: 'computed', properties: ['--tag-accent'] },
}

/** Every property in the contract, derived from the rows — never a second list (standing rule 4). */
export const TOKEN_NAMES: readonly string[] = Object.values(TOKEN_ROWS).flatMap((r) => r.properties)

/** One mode's authored colours, `#rrggbb`, and the scrim's strength (0–1). */
export type PackMode = {
  background: string
  surface: string
  text: string
  muted: string
  border: string
  accent: string
  onAccent: string
  scrim: number
}
/** A face, with its cap height as a fraction of the em (the drop cap is computed from the two). */
export type Face = { family: string; capHeight: number }

const TRANSPARENT_BORDER = '1px solid transparent'
type ButtonLook = { fill: string; border: string; text: string }

/** Every step of every scale, and its values — R-230 (owner, 2026-10-03), Story 6.1's Question 2, and nowhere else:
 *  Appendix D names the steps and points here. Section padding is per width band (desktop · tablet · mobile); Compact
 *  and Airy multiply Comfortable's every value by 0.75 and 1.25, to the nearest 0.25rem. A button, shadow or link step
 *  is a rule over the mode's palette. */
const COMFORTABLE = {
  section: ['6rem', '5rem', '4rem'],
  compact: ['4rem', '3.5rem', '3rem'],
  spacious: ['8.25rem', '6.75rem', '5.25rem'],
  gap: ['1.5rem'],
} as const // A4-0 Category Proof's ladder: 96 · 80 · 64, 64 · 56 · 48 and 132 · 108 · 84 px
type Density = { readonly [K in keyof typeof COMFORTABLE]: readonly string[] }
const times = (f: number): Density => {
  const scale = (v: string) => `${String(Math.round((parseFloat(v) * f) / 0.25) * 0.25)}rem`
  return { section: COMFORTABLE.section.map(scale), compact: COMFORTABLE.compact.map(scale), spacious: COMFORTABLE.spacious.map(scale), gap: COMFORTABLE.gap.map(scale) }
}
/** A section sits on the page ground or on the surface (the Background role's two plain values), so a colour drawn
 *  straight on a section must read on both. */
const onGrounds = (colour: string, m: PackMode, target: number) => contrast(colour, m.background) >= target && contrast(colour, m.surface) >= target
const solid = (m: PackMode): ButtonLook => ({ fill: m.accent, border: TRANSPARENT_BORDER, text: m.onAccent })

/** NEVER REMOVE OR RENAME A STEP without migrating `projects.style_pack.packs` first (Story 6.4's review): a project's
 *  own pack stores these keys, a record naming a step that is gone is dropped at read, and the next pack save then
 *  writes the column without it. */
export const SCALES = {
  radius: { sharp: '2px', soft: '8px', round: '16px' },
  density: { compact: times(0.75), comfortable: COMFORTABLE as Density, airy: times(1.25) },
  width: { narrow: '72rem', normal: '81rem', wide: '90rem' },
  gutters: { tight: '1rem', normal: '1.5rem', loose: '2rem' },
  buttons: {
    solid,
    soft: (m: PackMode): ButtonLook => {
      const fill = mix(m.background, m.accent, 0.16)
      return { fill, border: TRANSPARENT_BORDER, text: stepToContrast(m.accent, fill, 4.5) }
    },
    outline: (m: PackMode): ButtonLook => ({
      fill: 'transparent',
      border: `1px solid ${onGrounds(m.accent, m, 3) ? m.accent : m.text}`,
      text: onGrounds(m.accent, m, 4.5) ? m.accent : m.text,
    }),
    // Solid, with `--button-radius` the pill radius (packTokens)
    pill: solid,
  },
  // geometry and the text colour's alpha; dark draws no shadow at any step, as Paper's dark drawing does
  shadow: { none: null, subtle: ['0 4px 16px', 0.08], lifted: ['0 12px 32px', 0.14] },
  links: {
    // R-112: the accent's words where they read on the page ground and the surface, else the text's words with an
    // accent underline
    accent: (m: PackMode) => (onGrounds(m.accent, m, 4.5) ? [m.accent, 'underline'] : [m.text, `underline ${m.accent}`]),
    underline: (m: PackMode) => [m.text, 'underline'],
  },
} as const

/** A pack: what its author is asked for, and nothing else. */
export type Pack = {
  light: PackMode
  dark: PackMode
  pillRadius: string
  fonts: { heading: Face; body: Face & { tabular: boolean } }
  radius: keyof typeof SCALES.radius
  density: keyof typeof SCALES.density
  width: keyof typeof SCALES.width
  gutters: keyof typeof SCALES.gutters
  buttons: keyof typeof SCALES.buttons
  shadow: keyof typeof SCALES.shadow
  links: keyof typeof SCALES.links
}

/** The red every pack's negative starts from, the page margin every pack shares, and the bands the responsive rows
 *  change at — the category frames' page geometry (`A1 Headers - Spec.md:19`, `A4 Heroes - Spec.md:67`, `A4-0
 *  Category Proof.dc.html:132`): desktop ≥ 1024, tablet 768–1023, mobile ≤ 767. R Responsive System's A.4 margin and
 *  padding numbers are superseded for both (§D.0). */
const ERROR_RED = '#D92D20'
const PAGE_MARGIN = ['4.5rem', '2.5rem', '1.25rem'] // 72 · 40 · 20 px
const BANDS = [
  { name: 'tablet', query: '(max-width: 1023px)' },
  { name: 'mobile', query: '(max-width: 767px)' },
] as const
/** The drop cap spans three body lines in the heading face (`A25 Post Content Layouts - Spec.md:149`); 1.7 is
 *  `THEME_CSS`'s body line height, which its `calc(var(--drop-cap-ratio) * 1.7em)` multiplies back. */
const DROP_CAP_LINES = 3
const BODY_LINE = 1.7

// one family: a quoted name (its quotes balanced — an open one would swallow the next declaration) or bare words
const FAMILY = String.raw`(?:"[\p{L}\p{N}_ .-]+"|'[\p{L}\p{N}_ .-]+'|[\p{L}\p{N}_-]+(?: [\p{L}\p{N}_-]+)*)`
const FAMILY_LIST_RE = new RegExp(`^${FAMILY}(?:, ?${FAMILY})*$`, 'u')

const ROLES = ['background', 'surface', 'text', 'muted', 'border', 'accent', 'onAccent'] as const
/** One of a mode's seven authored colours. */
export type PackRole = (typeof ROLES)[number]

/** A length a pack's pill radius may be — the one grammar, read by `check` below and by the Style Pack editor's record
 *  schema (Story 6.4, `apps/web/lib/pack-edit.ts`), so the client refuses exactly what the engine refuses. */
const LENGTH_RE = /^(0|\d+(\.\d+)?(px|rem|em|%))$/
export const isLength = (v: unknown): v is string => typeof v === 'string' && LENGTH_RE.test(v)

/** STORY 6.4 — 6.2'S AA SHEET AS ONE LIST: the five role pairs every pack is held to at 4.5:1 in each mode — text and
 *  muted on the background and on the surface, on-accent on the accent. The presets' sheet (`packs.test.ts`) and the
 *  Style Pack editor's live warning (`lib/pack-edit.ts`'s `hardToRead`) both read it, so the two can never check
 *  different pairs. */
export const AA_PAIRS: readonly { readonly fg: PackRole; readonly bg: PackRole }[] = [
  { fg: 'text', bg: 'background' },
  { fg: 'text', bg: 'surface' },
  { fg: 'muted', bg: 'background' },
  { fg: 'muted', bg: 'surface' },
  { fg: 'onAccent', bg: 'accent' },
]

/** One pair of `AA_PAIRS` that reads under 4.5:1, its ratio FLOORED to one decimal — so a failing pair never prints 4.5. */
export type HardPair = { mode: 'light' | 'dark'; fg: PackRole; bg: PackRole; ratio: number }

/** THE CONTRAST CHECK (FR-E3, NFR-5, UX-DR8): 6.2's AA sheet over a pack's two modes. A warning in words, never a block.
 *  Story 7.8 moved it here from the Style Pack editor (`lib/pack-edit.ts`, which re-exports it), so the editor's live
 *  warning and the theme quality gate's `contrast_low` are one check. */
export const hardToRead = (record: Pick<Pack, 'light' | 'dark'>): HardPair[] =>
  MODES.flatMap((m) =>
    AA_PAIRS.flatMap(({ fg, bg }) => {
      const ratio = contrast(record[m][fg], record[m][bg])
      return ratio < 4.5 ? [{ mode: m, fg, bg, ratio: Math.floor(ratio * 10) / 10 }] : []
    }),
  )

/** The seven colours per mode, in the record's order: the page's own colour is Base (R-237). Story 7.8 (R-170): with the
 *  mode words and a pair's sentence, beside `AA_PAIRS`, so the editor and the theme quality gate say one thing. */
export const ROLE_WORDS = { background: 'Base', surface: 'Surface', text: 'Text', muted: 'Muted', border: 'Border', accent: 'Accent', onAccent: 'On-accent' } satisfies Record<PackRole, string>
export const MODE_WORDS = { light: 'Light', dark: 'Dark' } as const
/** The two modes, in the editor's order — the one list `hardToRead` and the Style Pack editor both walk. */
export const MODES = ['light', 'dark'] as const satisfies readonly (keyof typeof MODE_WORDS)[]
/** One hard pair, in words: "Text on Base in Light, 1.1:1". */
export const pairWords = (p: HardPair): string => `${ROLE_WORDS[p.fg]} on ${ROLE_WORDS[p.bg]} in ${MODE_WORDS[p.mode]}, ${p.ratio.toFixed(1)}:1`

/** Every authored input, refused by name before a value reaches the block. The two free strings are held to what a
 *  declaration can carry, because the block is written into a `<style>`: a family or a radius that could close the
 *  declaration, the rule or the element is refused (Story 6.4 makes packs editable per project). */
function check(pack: Pack): void {
  const isObject = (v: unknown) => typeof v === 'object' && v !== null
  // a stored pack is JSON (Story 6.4): a missing part is refused by name, never by a TypeError
  if (!isObject(pack)) throw new Error('the pack is not an object')
  for (const part of ['light', 'dark', 'fonts'] as const) if (!isObject(pack[part])) throw new Error(`${part}: missing`)
  for (const role of ['heading', 'body'] as const) if (!isObject(pack.fonts[role])) throw new Error(`${role} font: missing`)
  if (typeof pack.fonts.body.tabular !== 'boolean') throw new Error(`body font: tabular ${JSON.stringify(pack.fonts.body.tabular)} is not true or false`)
  for (const mode of ['light', 'dark'] as const) {
    for (const role of ROLES) {
      const v = pack[mode][role]
      if (!isHex(v)) throw new Error(`${mode} ${role}: ${JSON.stringify(v)} is not a #rrggbb colour`)
    }
    const s = pack[mode].scrim
    if (typeof s !== 'number' || !(s >= 0 && s <= 1)) throw new Error(`${mode} scrim: ${JSON.stringify(s)} is not a strength from 0 to 1`)
  }
  for (const row of Object.keys(SCALES) as (keyof typeof SCALES)[]) {
    const steps = Object.keys(SCALES[row])
    if (!steps.includes(pack[row])) throw new Error(`${row}: ${JSON.stringify(pack[row])} is not a step — ${steps.join(' · ')}`)
  }
  if (!isLength(pack.pillRadius)) throw new Error(`pillRadius: ${JSON.stringify(pack.pillRadius)} is not a length`)
  for (const role of ['heading', 'body'] as const) {
    const { family, capHeight } = pack.fonts[role]
    if (typeof family !== 'string' || !FAMILY_LIST_RE.test(family)) throw new Error(`${role} font: ${JSON.stringify(family)} is not a font-family list`)
    if (typeof capHeight !== 'number' || !(capHeight > 0 && capHeight < 1)) throw new Error(`${role} font: cap height ${JSON.stringify(capHeight)} is not a fraction of the em`)
  }
}

/** The error red, stepped to 4.5:1 on the background and then on the surface. Two grounds that straddle mid-grey step in
 *  opposite directions, and the second step can undo the first; there no colour reads on both, so the red gives way to
 *  whichever of black and white reads better on its worse ground. */
function negative(m: PackMode): string {
  const worst = (c: string) => Math.min(contrast(c, m.background), contrast(c, m.surface))
  const red = stepToContrast(stepToContrast(ERROR_RED, m.background, 4.5), m.surface, 4.5)
  if (worst(red) >= 4.5) return red
  return worst('#000000') >= worst('#FFFFFF') ? '#000000' : '#FFFFFF'
}

/** The properties a MODE decides — every colour and everything drawn in one: the palette, the contrast ground and its
 *  words, the hover, plate, elevation and negative, the border fade, scrim and shadow, the link and the button's
 *  colours. These, and only these, are redeclared in the dark blocks. */
function modeTokens(pack: Pack, mode: 'light' | 'dark'): Record<string, string> {
  const m = pack[mode]
  const ground = m.text
  // halfway from whichever ground the border sits nearer, toward the border — the specs make the plate the hover fill
  // (`A18 Post Lists - Spec.md:266`)
  const near = contrast(m.background, m.border) <= contrast(m.surface, m.border) ? m.background : m.surface
  const hover = mix(near, m.border, 0.5)
  const button = SCALES.buttons[pack.buttons](m)
  const shadow = SCALES.shadow[pack.shadow]
  const [linkColor, linkDecoration] = SCALES.links[pack.links](m)
  return {
    '--bg-page': m.background,
    '--bg-surface': m.surface,
    '--text-body': m.text,
    '--text-muted': m.muted,
    '--border-hairline': m.border,
    '--accent': m.accent,
    '--text-on-accent': m.onAccent,
    '--border-fade': rgba(m.text, mode === 'light' ? 0.08 : 0.1),
    '--bg-contrast': ground,
    // a weak authored text/background pair must not make the band's words unreadable: the better of the two, stepped
    '--text-on-contrast': stepToContrast(contrast(m.background, ground) >= contrast(m.text, ground) ? m.background : m.text, ground, 4.5),
    '--accent-on-contrast': stepToContrast(m.accent, ground, 4.5),
    // light lifts with its shadow; dark lifts by a step toward the border
    '--bg-elevated': mode === 'light' ? m.surface : mix(m.surface, m.border, 0.5),
    '--bg-hover': hover,
    '--negative': negative(m),
    '--plate': hover,
    '--scrim': rgba(darker(m.text, m.background), m.scrim),
    '--button-fill': button.fill,
    '--button-border': button.border,
    '--button-text': button.text,
    '--shadow-card': mode === 'dark' || shadow === null ? 'none' : `${shadow[0]} ${rgba(m.text, shadow[1])}`,
    '--link-color': linkColor,
    '--link-decoration': linkDecoration,
  }
}

/** The properties a WIDTH decides, per band — the page margin and the section paddings. */
function bandTokens(pack: Pack, band: number): Record<string, string> {
  const d = SCALES.density[pack.density]
  return {
    '--site-margin': PAGE_MARGIN[band] as string,
    '--space-section': d.section[band] as string,
    '--space-section-compact': d.compact[band] as string,
    '--space-section-spacious': d.spacious[band] as string,
  }
}

/** In the contract's order, and every property exactly once — a value the engine forgot is a thrown error, never a
 *  declaration silently missing from one mode. */
function ordered(values: Record<string, string>): Record<string, string> {
  const missing = TOKEN_NAMES.filter((n) => !Object.hasOwn(values, n))
  const extra = Object.keys(values).filter((n) => !TOKEN_NAMES.includes(n))
  if (missing.length + extra.length > 0) throw new Error(`the engine and TOKEN_ROWS disagree — missing ${missing.join(', ') || 'none'}, extra ${extra.join(', ') || 'none'}`)
  return Object.fromEntries(TOKEN_NAMES.map((n) => [n, values[n] as string]))
}

/** THE ENGINE. A pack's authored inputs in; every property of the contract out. `light` and `dark` are COMPLETE — a
 *  shared value in both — so a reader of either finds every property; `tablet` and `mobile` carry the width-band
 *  values of the responsive properties alone. */
export function packTokens(pack: Pack): {
  light: Record<string, string>
  dark: Record<string, string>
  tablet: Record<string, string>
  mobile: Record<string, string>
} {
  check(pack)
  const { heading, body } = pack.fonts
  const radius = SCALES.radius[pack.radius]
  const d = SCALES.density[pack.density]
  const shared: Record<string, string> = {
    '--figures-tabular': body.tabular ? '"tnum" 1' : 'normal',
    // the heading-face initial spans three body lines: (lines − 1) × line height + the body's cap, in heading caps
    '--drop-cap-ratio': String(Math.round((((DROP_CAP_LINES - 1) * BODY_LINE + body.capHeight) / heading.capHeight / BODY_LINE) * 1000) / 1000),
    '--radius-pill': pack.pillRadius,
    '--font-heading': heading.family,
    '--font-body': body.family,
    '--radius-card': radius,
    '--radius-control': radius,
    '--space-gap': d.gap[0] as string,
    '--site-width': SCALES.width[pack.width],
    '--space-gutter': SCALES.gutters[pack.gutters],
    '--button-radius': pack.buttons === 'pill' ? pack.pillRadius : radius,
    '--tag-accent': 'var(--border-hairline)',
    ...bandTokens(pack, 0),
  }
  return {
    light: ordered({ ...shared, ...modeTokens(pack, 'light') }),
    dark: ordered({ ...shared, ...modeTokens(pack, 'dark') }),
    tablet: bandTokens(pack, 1),
    mobile: bandTokens(pack, 2),
  }
}

const block = (selector: string, values: Readonly<Record<string, string>>) =>
  `${selector} {\n${Object.entries(values)
    .map(([k, v]) => `  ${k}: ${v};`)
    .join('\n')}\n}`
const indent = (css: string) => css.split('\n').map((l) => `  ${l}`).join('\n')

/** FR-E1's LINK STYLE, APPLIED (R-173, the owner, 2026-09-21: "Fix it inside this story now"). R-112 gave the two link
 *  tokens their values and nothing read them, so a link a customer typed into a section's text with P0-1's toolbar
 *  drew the browser's default blue — on the canvas, and in any theme built from these sections.
 *
 *  A PLAIN LINK — an `<a>` with no class, which is every link the `a` mark writes (`marks.ts`'s `openTag`) and each
 *  link of the navigation partial `core.ts` builds (A1-1 styles those itself), and never one a design authors (every
 *  design anchor carries its class) — takes the pack's link colour and decoration. AT ZERO SPECIFICITY (`:where`), so
 *  a design that draws its own links keeps them with any selector at all (A4-13's `.a4-13__sub a`), and Epic 6's
 *  packs restyle every link by changing two tokens.
 *
 *  DOCUMENT-WIDE, A POST'S BODY INCLUDED (R-229, owner, 2026-10-03, Story 6.1's Question 1): one link look on the whole
 *  site, so a plain link `{{content}}` prints takes it too. Ghost's own card links all carry a class and keep Ghost's
 *  look. `tokens.test.ts` refuses a selector here that scopes the rule out of a post (a `:not(…)` of its own, or one
 *  naming `.gh-content`), so a later narrowing cannot land unnoticed.
 *
 *  AND NEVER INVISIBLE: on a ground a section recolours — contrast, accent, image — the page-ground link colour would
 *  be the wrong ink (Paper's ink link on its ink contrast ground), so there the words keep the ground's own text
 *  colour, which the section already set, and the underline takes the contrast accent on contrast and the words' own
 *  colour elsewhere. `data-bg` is the one attribute both emitters stamp on every section root for its Background role
 *  (the BACKGROUND_ROLES vocabulary), and the only ground this rule can see: a design drawn on a ground of its own
 *  locks the role there or writes its own link rule (`docs/section-authoring.md`). There the words ARE the ground's
 *  words, so the underline is the link's only sign (WCAG 1.4.1) and is forced, whatever `--link-decoration` a pack sets
 *  (DW-224). A plain link is also `class=""`, which `:not([class])` alone lets escape. No mode is named: the tokens
 *  carry it (AD-30).
 *
 *  STORY 6.5 — ONE SET OF STRINGS, TWO READERS: the rules below and `GROUND_LINKS` (what a section's dark override of
 *  its Background declares for a plain link, `dark-override.ts`) are built from the same declarations, so the two can
 *  never draw a link two ways. The bytes of `LINK_RULES` did not change (`tokens.test.ts`). */
const PLAIN_LINK = ':where(a:not([class]), a[class=""])'
const PACK_LINK = 'color: var(--link-color); text-decoration: var(--link-decoration);'
const GROUND_WORDS = 'color: inherit; text-decoration-line: underline;'
const underlineIn = (colour: string) => `text-decoration-color: ${colour};`
const CONTRAST_UNDERLINE = underlineIn('var(--accent-on-contrast)')
export const LINK_RULES = [
  `${PLAIN_LINK} { ${PACK_LINK} text-underline-offset: 0.15em; }`,
  `:where([data-bg="contrast"], [data-bg="accent"], [data-bg="image"]) ${PLAIN_LINK} { ${GROUND_WORDS} ${underlineIn('currentcolor')} }`,
  `:where([data-bg="contrast"]) ${PLAIN_LINK} { ${CONTRAST_UNDERLINE} }`,
].join('\n')

/** STORY 6.5 — A PLAIN LINK'S DECLARATIONS PER BACKGROUND VALUE: what `LINK_RULES` gives a plain link on each ground,
 *  as one declaration list. `darkOverrideCss` writes the dark value's list for a section whose Background is
 *  overridden in dark, because `LINK_RULES`' ground rules key on the root's `data-bg`, which in a shipped theme is the
 *  LIGHT value. Keyed by the Background role's values (`BACKGROUND_ROLES`, which this file cannot import — DW-323;
 *  `dark-override.test.ts` holds the two equal). */
export const GROUND_LINKS: Readonly<Record<string, string>> = {
  base: PACK_LINK,
  surface: PACK_LINK,
  accent: `${GROUND_WORDS} ${underlineIn('currentcolor')}`,
  contrast: `${GROUND_WORDS} ${CONTRAST_UNDERLINE}`,
  image: `${GROUND_WORDS} ${underlineIn('currentcolor')}`,
}

/** STORY 6.5 — FR-E4'S THREE INPUTS AS ONE DECLARED LIST OF MODE CONDITIONS, in the precedence the owner ruled (R-239,
 *  2026-10-05, Story 6.5's Question 1, option 1): THE OWNER'S PIN — Ghost's `color_scheme` setting as the body class
 *  `scheme-light` / `scheme-dark` (AD-17; Auto emits none); then, ON AUTO, THE VISITOR'S CHOICE — `data-mode` on
 *  `<html>`, written by Epic 9's `mode-toggle` module (Story 9.1a); then THE DEVICE — `prefers-color-scheme`, pure CSS,
 *  so Auto works with JavaScript off. A visitor's choice saved under Auto waits while the site is pinned and applies
 *  again once it is back on Auto: the token block, not the module, makes the pin win.
 *
 *  The pin is read on `:root` through `:has(> body.scheme-…)` (Tier 1 at FR-G8's pin, `tools/check-baseline.mjs`), so
 *  every declaration stays on `:root` and `<html>`'s own background is the mode's. A media query cannot sit in a
 *  selector list, so the dark values are written twice from this one list: under `media` with the `system` selector,
 *  and under the `explicit` selector list. THIS IS THE ONLY PLACE THE PRECEDENCE IS WRITTEN — `packTokensCss` and
 *  `darkOverrideCss` build every mode-naming selector from it, and `tokens.test.ts` refuses any other.
 *
 *  The canvas — `data-mode` always set on its `<html>`, a bare `<body>` — resolves exactly as before Story 6.5.
 *
 *  STORY 7.11 — the pin's two class names are `SCHEME_CLASS`, the one constant `default.hbs`'s `<body>` writes them from
 *  (`schemeClassChain`, `custom-settings.ts`) and these selectors read; the bytes are Story 6.5's (`tokens.test.ts`). */
export const SCHEME_CLASS = { light: 'scheme-light', dark: 'scheme-dark' } as const
export const MODE_SELECTORS = {
  media: '(prefers-color-scheme: dark)',
  system: `:root:not([data-mode="light"]):not(:has(> body.${SCHEME_CLASS.light}))`,
  explicit: [`:root:has(> body.${SCHEME_CLASS.dark})`, `:root[data-mode="dark"]:not(:has(> body.${SCHEME_CLASS.light}))`],
} as const

/** Story 7.10 — the custom property a promoted accent sets in `default.hbs`'s head, and the light block reads. */
export const SETTING_ACCENT = '--setting-accent'
/** Story 7.11 — the two custom properties the dark built-ins set in `default.hbs`'s head (AD-17): the dark accent, which
 *  the dark blocks read wherever the pack's dark accent feeds, and the dark logo as a `url()`, which the dark logo rule
 *  reads as `content` on every picture the runtime stamps `data-site-logo`. */
export const SETTING_DARK_ACCENT = '--setting-dark-accent'
export const SETTING_DARK_LOGO = '--setting-dark-logo'
/** The stamp both emitters write on an `<img>` whose `src` binds Ghost's `@site.logo` (`core.ts`) — the one hook the dark
 *  logo rule selects. The validator refuses a design that writes it (`site-logo-attribute`). */
export const SITE_LOGO_ATTR = 'data-site-logo'
/** Story 9.1a — the stamp both emitters write on a design's OWN picture whose image prop names a dark-ground picture that is
 *  set (A1's `logo` → `logoLight`), beside `--logo-dark: url(…)` on the same element; the token block draws that url as `content`
 *  in dark, on the canvas and in the theme alike. A design never writes or selects on it (`site-logo-attribute`). */
export const LOGO_DARK_ATTR = 'data-logo-dark'

/** Story 7.10's review — the values that follow a setting's accent: only a token the mode's accent FEEDS, one whose value
 *  moves when the accent does (found by nudging its last digit, never a list of names), so a pack whose accent is also
 *  another of its colours — Mono: accent and text both `#000000` — never hands the site's owner its body text, its
 *  contrast ground or its error colour; in each, the accent itself reads `var(<property>, <hex>)`. Story 7.11 generalised
 *  it to a mode: the light accent through `--setting-accent` (7.10), the dark accent through `--setting-dark-accent`. */
function followAccent(pack: Pack, mode: 'light' | 'dark', property: string, tokens: Readonly<Record<string, string>>): Record<string, string> {
  const hex = pack[mode].accent
  const still = modeTokens(pack, mode)
  const moved = modeTokens({ ...pack, [mode]: { ...pack[mode], accent: `${hex.slice(0, -1)}${(parseInt(hex.slice(-1), 16) ^ 1).toString(16)}` } }, mode)
  const accent = new RegExp(`${hex.replace(/[^#0-9a-f]/gi, '')}(?![0-9a-f])`, 'gi')
  return Object.fromEntries(Object.entries(tokens).map(([k, v]) => [k, still[k] !== moved[k] ? v.replace(accent, (h) => `var(${property}, ${h})`) : v]))
}

/** A pack's token block — the only way a pack is emitted, so every block ends with R-173's link rule. `:root` declares
 *  every property (desktop values, light colours); the dark blocks redeclare the per-mode properties and nothing else,
 *  because a dark block (0,2,0) redeclaring a width value would beat the width band's `:root` (0,1,0) in dark; then the
 *  two width bands, each with the responsive properties alone; then the link rule.
 *
 *  STORY 6.5 — FR-E4'S THREE INPUTS, LANDED: the dark map is written under `MODE_SELECTORS`' two conditions and
 *  nowhere else — the owner's pin (the `scheme-*` body class), on Auto the visitor's `data-mode`, then the device. The
 *  canvas reuses `data-mode` to preview a mode, deliberately, so no fourth mode signal exists. AD-30: the token block is
 *  THE ONE FILE in a generated theme whose style rules name a mode — this block, then `darkOverrideCss`' per-section
 *  rules (since Story 7.11 `default.hbs`'s `<body>` writes the pin's two class names, the signal these rules read). */
export function packTokensCss(pack: Pack, options: { ghostFonts?: boolean; settingAccent?: boolean; darkSettings?: boolean } = {}): string {
  const { light: tokens, tablet, mobile } = packTokens(pack)
  // AD-18, in the theme only (Story 7.4): a font chosen in Ghost Admin wins, the pack's family list is the fallback, and
  // one file holding both names is what gscan's GS051 asks for. The canvas calls with no option, so its bytes stand.
  const fonts = options.ghostFonts === true
    ? { ...tokens, '--font-heading': `var(--gh-font-heading, ${tokens['--font-heading']})`, '--font-body': `var(--gh-font-body, ${tokens['--font-body']})` }
    : tokens
  // STORY 7.10 (FR-Q3, AD-30), in the theme only: with the accent promoted, every light value the accent feeds that IS or
  // CONTAINS it (`followAccent`) — `--accent`, a solid button's fill, an outline's border and words, the accent link style — reads the
  // site owner's colour through `var()`, the pack's own value its fallback; `default.hbs`'s inline block sets the one
  // property from `{{@custom.*}}` and names no mode, so this block stays the one that does. The computed shades (the
  // tint, `--accent-on-contrast`) are new colours and keep the pack's — which is why the caution says contrast is in the
  // site owner's hands.
  const light = options.settingAccent === true ? followAccent(pack, 'light', SETTING_ACCENT, fonts) : fonts
  const dark = modeTokens(pack, 'dark')
  const plainDark = Object.fromEntries(TOKEN_NAMES.filter((n) => Object.hasOwn(dark, n)).map((n) => [n, dark[n] as string]))
  // STORY 7.11 (AD-17, AD-30), in the theme only: the dark built-ins feed this block. In both dark blocks every value the
  // DARK accent feeds that is or contains it reads `--setting-dark-accent` (7.10's rule, generalised to a mode), and under
  // each dark condition one rule draws the dark logo as `content` on the stamped picture. With the property unset the
  // `var()` has no fallback, so `content` is invalid at computed-value time and falls back to `normal`: the picture's own
  // `src`, Ghost's logo. Every mode-naming selector is `MODE_SELECTORS`'; `default.hbs` sets the two properties and names
  // no mode.
  const darkSettings = options.darkSettings === true
  const perMode = darkSettings ? followAccent(pack, 'dark', SETTING_DARK_ACCENT, plainDark) : plainDark
  const logo = (conditions: readonly string[]) => `${conditions.map((c) => `${c} [${SITE_LOGO_ATTR}]`).join(', ')} { content: var(${SETTING_DARK_LOGO}); }`
  // Story 9.1a — a design's own dark-ground picture (A1's `logoLight`), its url on the element itself, under each dark condition
  const ownDark = (conditions: readonly string[]) => `${conditions.map((c) => `${c} [${LOGO_DARK_ATTR}]`).join(', ')} { content: var(--logo-dark); }`
  const bands = { tablet, mobile }
  // STORY 9.1a (DW-436) — a page declares its mode beside its tokens, `color-scheme`, under the same conditions that make it
  // dark: the browser then draws its own parts (a scrollbar, a form control, a <details> marker) in the page's mode, on the
  // canvas and in the theme alike. The token block is the one file that names a mode (AD-30), so it is written here alone
  const darkBlock = { ...perMode, 'color-scheme': 'dark' }
  return [
    block(':root', { ...light, 'color-scheme': 'light' }),
    `@media ${MODE_SELECTORS.media} {\n${indent([block(MODE_SELECTORS.system, darkBlock), ...(darkSettings ? [logo([MODE_SELECTORS.system])] : []), ownDark([MODE_SELECTORS.system])].join('\n'))}\n}`,
    block(MODE_SELECTORS.explicit.join(', '), darkBlock),
    ...(darkSettings ? [logo(MODE_SELECTORS.explicit)] : []),
    ownDark(MODE_SELECTORS.explicit),
    ...BANDS.map((b) => `@media ${b.query} {\n${indent(block(':root', bands[b.name]))}\n}`),
    `/* FR-E1 · link style, applied: a plain link reads the two link tokens (R-112, R-173), a post's body included (R-229) */\n${LINK_RULES}`,
    '',
  ].join('\n\n')
}

/** THE BASE (Story 7.4, FR-J3): the page behind the sections — no browser margin, and the pack's page ground in either
 *  mode, since `--bg-page` is a token the dark map redeclares. The canvas document's `2-document` style opens with it
 *  (`apps/web/lib/pilots.ts`) and the theme's `screen.css` carries it after the token block, so the two draw one page. */
export const BASE_CSS = 'html, body { margin: 0; background: var(--bg-page); }'
