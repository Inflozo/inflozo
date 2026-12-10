// The token engine and its contract, checked in memory. An unset custom property fails SILENTLY — the declaration is
// dropped and the element renders with whatever it inherited — so a contract nothing checks is decorative.
//
// This is the half that can run inside a core package. The other half reads bytes off disk (the designs' `style.css`,
// `reference-tokens.css` itself, and Appendix D §D.0) and lives in `tools/stress/test-vocabulary.mjs`, because AD-1 bans
// `node:fs` here and the test-file exemption gives back only `node:test` and `node:assert`. Between them nothing about
// the contract is asserted twice and nothing is unasserted.

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { contrast } from './colour.ts'
import { BASE_CSS, GROUND_LINKS, LINK_RULES, MODE_SELECTORS, SCALES, SCHEME_CLASS, SETTING_ACCENT, SETTING_DARK_ACCENT, SETTING_DARK_LOGO, SITE_LOGO_ATTR, TOKEN_NAMES, TOKEN_ROWS, packTokens, packTokensCss } from './tokens.ts'
import { REFERENCE_PACK, REFERENCE_TOKENS, referenceTokensCss } from './reference.ts'
import { PRESETS } from '@inflozo/library/packs'
import type { Pack, PackMode } from './tokens.ts'

/** The kits' other two drawn packs, as CALIBRATION (`a29-kit.js:13-22`; every kit carries the same values): their
 *  palettes through Paper's faces and steps, so the AA rules are held on more than the one pack they were tuned on. */
const kit = (light: Omit<PackMode, 'scrim'>, dark: Omit<PackMode, 'scrim'>): Pack =>
  ({ ...REFERENCE_PACK, light: { ...light, scrim: 0.45 }, dark: { ...dark, scrim: 0.6 } })
const PACKS: Record<string, Pack> = {
  paper: REFERENCE_PACK,
  tangerine: kit(
    { background: '#FFF4EA', surface: '#FFFFFF', text: '#2A1B12', muted: '#7A6154', border: '#EFD8C3', accent: '#E8541F', onAccent: '#FFFFFF' },
    { background: '#1E1310', surface: '#2A1B15', text: '#FDF3E7', muted: '#AA9B8E', border: '#3A2A21', accent: '#F27C4A', onAccent: '#1E1310' },
  ),
  ink: kit(
    { background: '#F5F5F7', surface: '#FFFFFF', text: '#16161A', muted: '#63636E', border: '#E3E3E8', accent: '#2F6FED', onAccent: '#FFFFFF' },
    { background: '#16161A', surface: '#1F1F25', text: '#F4F4F6', muted: '#9C9CA2', border: '#2E2E34', accent: '#5A8CF5', onAccent: '#16161A' },
  ),
}
const MODES = ['light', 'dark'] as const
const props = (...rows: string[]) => rows.flatMap((r) => TOKEN_ROWS[r]?.properties ?? assert.fail(`no row "${r}"`))

/** The block's own shape (Design Notes): the properties each block of an emitted pack declares, by its head. */
function blocks(css: string): Record<string, string[]> {
  const out: Record<string, string[]> = {}
  for (const chunk of css.split('\n\n')) {
    const declared = [...chunk.matchAll(/^\s*(--[a-z0-9-]+):/gm)].map((m) => m[1] as string)
    if (declared.length > 0) out[(chunk.split('{')[0] as string).trim()] = declared
  }
  return out
}
// what a MODE decides, and what a WIDTH decides — Design Notes' lists, held against what the engine emits
const PER_MODE = [
  ...props('palette', 'border fade', 'contrast ground', 'on-contrast text', 'accent-on-contrast', 'elevation', 'hover surface',
    'negative', 'plate', 'scrim strength', 'shadow level', 'link style'),
  '--button-fill', '--button-border', '--button-text',
]
const RESPONSIVE = ['--site-margin', '--space-section', '--space-section-compact', '--space-section-spacious']

test('every row is COMPUTED or AUTHORED, names at least one property, and no property is named twice (R-32)', () => {
  for (const [row, { source, properties }] of Object.entries(TOKEN_ROWS)) {
    assert.ok(source === 'computed' || source === 'authored', `${row} is neither computed nor authored — the third state R-32 forbids`)
    assert.ok(properties.length > 0, `${row} declares no property`)
    for (const p of properties) assert.match(p, /^--[a-z][a-z0-9-]*$/, `${row}: "${p}" is not a custom property`)
  }
  assert.equal(new Set(TOKEN_NAMES).size, TOKEN_NAMES.length, 'a property is declared by two rows')
})

test('the author is asked for the palette, the fonts, a step on each scale, scrim strength and pill radius — and nothing else', () => {
  // each scale is one authored row, and every other authored row is one of the four non-step judgements
  const STEP_ROW: Record<keyof typeof SCALES, string> = {
    radius: 'radius scale', density: 'spacing density', width: 'site width', gutters: 'gutters',
    buttons: 'button style', shadow: 'shadow level', links: 'link style',
  }
  const authored = Object.entries(TOKEN_ROWS).filter(([, r]) => r.source === 'authored').map(([n]) => n).sort()
  assert.deepEqual(authored, [...Object.values(STEP_ROW), 'palette', 'fonts', 'scrim strength', 'pill radius'].sort())
  // …and the pack type asks exactly that: a step per scale, the faces, the pill, and per mode the palette's colours and a strength
  assert.deepEqual(Object.keys(REFERENCE_PACK).sort(), [...Object.keys(SCALES), 'light', 'dark', 'fonts', 'pillRadius'].sort())
  for (const mode of MODES) {
    assert.deepEqual(Object.keys(REFERENCE_PACK[mode]).sort(), ['accent', 'background', 'border', 'muted', 'onAccent', 'scrim', 'surface', 'text'])
  }
})

test('light and dark are COMPLETE and declare the same property set — the contract — for every pack', () => {
  for (const [name, pack] of Object.entries(PACKS)) {
    const t = packTokens(pack)
    for (const mode of MODES) assert.deepEqual(Object.keys(t[mode]), [...TOKEN_NAMES], `${name} ${mode} is not the contract, in its order`)
    for (const band of ['tablet', 'mobile'] as const) assert.deepEqual(Object.keys(t[band]).sort(), [...RESPONSIVE].sort(), `${name} ${band}`)
  }
  assert.deepEqual(Object.keys(REFERENCE_TOKENS.dark), Object.keys(REFERENCE_TOKENS.light), 'the reference maps disagree')
})

test('every value is non-empty, and every var(--…) inside one names a declared property', () => {
  const declared = new Set(TOKEN_NAMES)
  for (const mode of MODES) {
    for (const [k, v] of Object.entries(REFERENCE_TOKENS[mode])) {
      assert.ok(v.trim() !== '', `${mode} ${k} has no value`)
      for (const m of v.matchAll(/var\(\s*(--[a-zA-Z0-9-]+)/g)) {
        assert.ok(declared.has(m[1] as string), `${mode} ${k} reads undeclared ${m[1] as string}`)
      }
    }
  }
})

test('Paper as drawn: every computed row takes Design Notes\' value, R-110 and R-112 exactly', () => {
  const want: Record<string, [string, string]> = {
    '--bg-contrast': ['#232019', '#F2EDE4'],
    '--text-on-contrast': ['#FBF9F5', '#171511'],
    '--accent-on-contrast': ['#D96C3F', '#AC512B'],
    '--bg-hover': ['#F3EFE8', '#2A261F'],
    '--plate': ['#F3EFE8', '#2A261F'],
    '--bg-elevated': ['#FFFFFF', '#2A261F'],
    '--negative': ['#D92D20', '#F04737'],
    '--border-fade': ['rgba(35, 32, 25, 0.08)', 'rgba(242, 237, 228, 0.1)'],
    '--scrim': ['rgba(35, 32, 25, 0.45)', 'rgba(23, 21, 17, 0.6)'],
    '--tag-accent': ['var(--border-hairline)', 'var(--border-hairline)'],
    '--figures-tabular': ['"tnum" 1', '"tnum" 1'],
    // Story 6.2 (R-231): Fraunces (cap .7) over Inter (cap .7275), each read off the pool's own file — it was Georgia's 3.504
    '--drop-cap-ratio': ['3.468', '3.468'],
    // R-110 (owner, 2026-09-15): the ink on the accent, both modes, as authored
    '--text-on-accent': ['#232019', '#171511'],
    '--button-text': ['#232019', '#171511'],
    // R-112 (owner, 2026-09-15): Light ink words with the accent underline, Dark the accent's own words
    '--link-color': ['#232019', '#E0805A'],
    '--link-decoration': ['underline #D96C3F', 'underline'],
    '--shadow-card': ['0 4px 16px rgba(35, 32, 25, 0.08)', 'none'],
  }
  for (const [property, [light, dark]] of Object.entries(want)) {
    assert.equal(REFERENCE_TOKENS.light[property], light, `light ${property}`)
    assert.equal(REFERENCE_TOKENS.dark[property], dark, `dark ${property}`)
  }
  assert.equal(contrast('#232019', '#D96C3F').toFixed(2), '4.77', "R-110's light ink on the accent")
  assert.equal(contrast('#171511', '#E0805A').toFixed(2), '6.43', "R-110's dark ink on the accent")
})

test('the width bands are the frames\' geometry: margins 72 · 40 · 20 px and Comfortable sections 96 · 80 · 64 px', () => {
  const t = packTokens(REFERENCE_PACK)
  const px = (rem: string | undefined) => parseFloat(rem ?? 'NaN') * 16
  assert.deepEqual([t.light, t.tablet, t.mobile].map((b) => px(b['--site-margin'])), [72, 40, 20])
  assert.deepEqual([t.light, t.tablet, t.mobile].map((b) => px(b['--space-section'])), [96, 80, 64])
  // A4-0's ladder for the two neighbours, and the frames' 1,296 px content at Normal
  assert.deepEqual([t.light, t.tablet, t.mobile].map((b) => px(b['--space-section-compact'])), [64, 56, 48])
  assert.deepEqual([t.light, t.tablet, t.mobile].map((b) => px(b['--space-section-spacious'])), [132, 108, 84])
  assert.equal(px(t.light['--site-width']), 1296)
})

test('every colour the engine computes for text holds 4.5:1 on its ground — Paper, and the kits\' Tangerine and Ink', () => {
  for (const [name, base] of Object.entries(PACKS)) {
    for (const buttons of ['soft', 'outline'] as const) {
      const t = packTokens({ ...base, buttons })
      for (const mode of MODES) {
        const v = t[mode]
        const on = (fg: string | undefined, bg: string | undefined, what: string) => {
          const r = contrast(fg as string, bg as string)
          assert.ok(r >= 4.5, `${name} ${mode} (${buttons}): ${what} ${fg} on ${bg} is ${r.toFixed(2)}:1`)
        }
        on(v['--text-on-contrast'], v['--bg-contrast'], 'on-contrast text')
        on(v['--accent-on-contrast'], v['--bg-contrast'], 'accent-on-contrast')
        on(v['--negative'], v['--bg-page'], 'negative on the page')
        on(v['--negative'], v['--bg-surface'], 'negative on the surface')
        // a section sits on the page ground or the surface, so a plain link and an Outline label read on both
        on(v['--link-color'], v['--bg-page'], 'the Accent link')
        on(v['--link-color'], v['--bg-surface'], 'the Accent link on the surface')
        // a Soft label sits on its own fill
        on(v['--button-text'], buttons === 'soft' ? v['--button-fill'] : v['--bg-page'], `the ${buttons} button's label`)
        if (buttons === 'outline') on(v['--button-text'], v['--bg-surface'], 'the outline button\'s label on the surface')
      }
    }
  }
})

test('review: the rules hold on packs Paper never exercises — a weak accent on the surface, weak text, grounds that straddle grey', () => {
  const dark = (over: Partial<PackMode>, rest: Partial<Pack> = {}) => packTokens({ ...REFERENCE_PACK, ...rest, dark: { ...REFERENCE_PACK.dark, ...over } }).dark
  // an accent that reads on the page (4.5:1 or more) and not on the lighter surface is not the link's or the label's words
  const weak = { background: '#121212', surface: '#3A3A3A', accent: '#8C8C8C' }
  assert.ok(contrast(weak.accent, weak.background) >= 4.5 && contrast(weak.accent, weak.surface) < 4.5, 'the control: the accent splits the two grounds')
  assert.equal(dark(weak)['--link-color'], REFERENCE_PACK.dark.text)
  assert.equal(dark(weak, { buttons: 'outline' })['--button-text'], REFERENCE_PACK.dark.text)
  // the band's words are stepped where even the better of background and text falls short on it
  const band = packTokens({ ...REFERENCE_PACK, light: { ...REFERENCE_PACK.light, text: '#999999' } }).light
  assert.ok(contrast(REFERENCE_PACK.light.background, '#999999') < 4.5, 'the control: the authored pair is weak')
  assert.ok(contrast(band['--text-on-contrast'] as string, band['--bg-contrast'] as string) >= 4.5)
  // grounds on either side of mid-grey: stepping for one undoes the other, so the red gives way to the better of black and white
  const grey = dark({ background: '#8A8A8A', surface: '#606060' })['--negative'] as string
  assert.ok(Math.min(contrast(grey, '#8A8A8A'), contrast(grey, '#606060')) >= 3.4, `${grey} is the best there is on both`)
  // the width bands carry a real value at every density step
  for (const density of Object.keys(SCALES.density) as Pack['density'][]) {
    const t = packTokens({ ...REFERENCE_PACK, density })
    for (const b of [t.tablet, t.mobile]) for (const [k, v] of Object.entries(b)) assert.match(String(v), /^\d+(\.\d+)?rem$/, `${density} ${k}`)
  }
})

test('the steps the drawings do not show take R-230\'s rules', () => {
  const p = REFERENCE_PACK
  const at = (over: Partial<Pack>, mode: 'light' | 'dark' = 'light') => packTokens({ ...p, ...over })[mode]
  assert.equal(at({ buttons: 'pill' })['--button-radius'], p.pillRadius, 'Pill is Solid with fully round ends')
  assert.equal(at({ buttons: 'pill' })['--button-fill'], p.light.accent)
  assert.equal(at({ radius: 'round' })['--button-radius'], '16px', 'every other button takes the radius step')
  assert.equal(at({ buttons: 'outline' })['--button-fill'], 'transparent')
  assert.equal(at({ links: 'underline' }, 'dark')['--link-color'], p.dark.text)
  assert.equal(at({ links: 'underline' }, 'dark')['--link-decoration'], 'underline')
  assert.equal(at({ shadow: 'lifted' })['--shadow-card'], '0 12px 32px rgba(35, 32, 25, 0.14)')
  assert.equal(at({ shadow: 'lifted' }, 'dark')['--shadow-card'], 'none', 'no shadow in dark at any step')
  // Compact and Airy are Comfortable × 0.75 and × 1.25, to the nearest 0.25rem
  assert.equal(at({ density: 'compact' })['--space-section'], '4.5rem')
  assert.equal(at({ density: 'airy' })['--space-section'], '7.5rem')
  assert.equal(packTokens({ ...p, density: 'airy' }).mobile['--space-section-spacious'], '6.5rem')
  // a body face without tabular figures computes `normal`
  assert.equal(at({ fonts: { ...p.fonts, body: { ...p.fonts.body, tabular: false } } })['--figures-tabular'], 'normal')
})

test('a step that does not exist, or a colour that is not #rrggbb, is refused by name', () => {
  // refused at the type (the typecheck fails the day `huge` becomes a step) and at run time
  // @ts-expect-error — 'huge' is not a width step
  assert.throws(() => packTokens({ ...REFERENCE_PACK, width: 'huge' }), /width: "huge" is not a step — narrow · normal · wide/)
  assert.throws(() => packTokens({ ...REFERENCE_PACK, light: { ...REFERENCE_PACK.light, accent: 'orange' } }), /light accent: "orange" is not a #rrggbb colour/)
  assert.throws(() => packTokens({ ...REFERENCE_PACK, dark: { ...REFERENCE_PACK.dark, scrim: 2 } }), /dark scrim/)
  // the free strings cannot close the declaration, the rule or the <style> the block is written into
  assert.throws(() => packTokens({ ...REFERENCE_PACK, pillRadius: '9px; } body { color: red' }), /pillRadius/)
  const family = (f: string): Pack => ({ ...REFERENCE_PACK, fonts: { ...REFERENCE_PACK.fonts, heading: { family: f, capHeight: 0.7 } } })
  assert.throws(() => packTokens(family('Georgia</style><script>x()</script>')), /heading font/)
  assert.throws(() => packTokens(family('Georgia; } :root { --bg-page: red')), /heading font/)
  assert.doesNotThrow(() => packTokens(family('"Libre Caslon Text", Georgia, serif')))
  assert.doesNotThrow(() => packTokens(family("'Señor Sans v2.0', serif")))
  // an open quote would swallow the declaration after it; a newline has no place in one
  for (const f of ['"Georgia', "Georgia', serif", 'Georgia,\nserif', ' ', ',']) assert.throws(() => packTokens(family(f)), /heading font/, JSON.stringify(f))
  assert.doesNotThrow(() => packTokens({ ...REFERENCE_PACK, pillRadius: '0' }))
  // a stored pack is JSON (Story 6.4): a missing part or a wrong type is refused by name, never by a TypeError
  const broken = (over: object) => () => packTokens({ ...REFERENCE_PACK, ...over } as unknown as Pack)
  assert.throws(broken({ fonts: undefined }), /^Error: fonts: missing/)
  assert.throws(broken({ dark: null }), /^Error: dark: missing/)
  assert.throws(broken({ fonts: { heading: REFERENCE_PACK.fonts.heading } }), /^Error: body font: missing/)
  assert.throws(broken({ fonts: { ...REFERENCE_PACK.fonts, body: { ...REFERENCE_PACK.fonts.body, tabular: 'false' } } }), /body font: tabular "false"/)
})

test('the block: :root declares every property, the dark blocks exactly the per-mode set, each width band exactly the responsive set', () => {
  // Story 6.5: the two dark blocks are MODE_SELECTORS' two conditions — the media block, and the one explicit rule
  const DARK = [`@media ${MODE_SELECTORS.media}`, MODE_SELECTORS.explicit.join(', ')]
  const BANDS = ['@media (max-width: 1023px)', '@media (max-width: 767px)']
  for (const [name, pack] of Object.entries(PACKS)) {
    const b = blocks(packTokensCss(pack))
    assert.deepEqual(Object.keys(b).sort(), [':root', ...DARK, ...BANDS].sort(), `${name}: the blocks are not the block's shape`)
    assert.deepEqual(b[':root'], [...TOKEN_NAMES], `${name}: :root is not the whole contract`)
    for (const head of DARK) assert.deepEqual([...(b[head] ?? [])].sort(), [...PER_MODE].sort(), `${name}: ${head} is not the per-mode set`)
    for (const head of BANDS) assert.deepEqual([...(b[head] ?? [])].sort(), [...RESPONSIVE].sort(), `${name}: ${head} is not the responsive set`)
    // WHAT THE NARROWING MAY DROP: a property the dark blocks leave out must have the same value in both modes, or dark
    // would silently draw the light one
    const t = packTokens(pack)
    for (const p of TOKEN_NAMES.filter((n) => !PER_MODE.includes(n))) assert.equal(t.dark[p], t.light[p], `${name}: ${p} differs by mode and is not redeclared in dark`)
  }
  // and the reference stylesheet is Paper through the same door, under its header
  assert.ok(referenceTokensCss().endsWith(packTokensCss(REFERENCE_PACK)))
})

/* STORY 6.5 — FR-E4'S THREE INPUTS, ONE DECLARED LIST (R-239). The ruled precedence lives in MODE_SELECTORS alone; the
   block writes the dark map twice from it and names a mode nowhere else. The browser half — every combination of device,
   pin and visitor resolving as the ruled table says — is the keyboard gate's (`tools/keyboard/mode.spec.mjs`). */
test('Story 6.5 — the dark map appears exactly twice, under MODE_SELECTORS\' two conditions, and every selector that names a mode is one of theirs', () => {
  const modeNamed = /data-mode|scheme-(?:light|dark)|prefers-color-scheme/
  const allowed = new Set([`@media ${MODE_SELECTORS.media}`, MODE_SELECTORS.system, MODE_SELECTORS.explicit.join(', ')])
  for (const [name, pack] of Object.entries(PACKS)) {
    const css = packTokensCss(pack)
    // every head in the block, the media block's inner one included
    const heads = [...css.matchAll(/^\s*([^{}\n]+?)\s*\{/gm)].map((m) => (m[1] as string).trim())
    const named = heads.filter((h) => modeNamed.test(h))
    // Story 9.1a: and the design's own dark-ground picture (A1's logoLight), under the same two conditions, built from them
    const own = (conditions: readonly string[]) => conditions.map((c) => `${c} [data-logo-dark]`).join(', ')
    assert.deepEqual(named, [`@media ${MODE_SELECTORS.media}`, MODE_SELECTORS.system, own([MODE_SELECTORS.system]), MODE_SELECTORS.explicit.join(', '), own(MODE_SELECTORS.explicit)], `${name}: the mode-naming heads`)
    for (const h of named) assert.ok(allowed.has(h) || h === own([MODE_SELECTORS.system]) || h === own(MODE_SELECTORS.explicit), `${name}: ${h} is not one of MODE_SELECTORS'`)
    // the one map, twice: the inner system rule and the explicit rule declare exactly the per-mode set, the same values
    const declared = (head: string) => {
      const at = css.indexOf(`${head} {`)
      assert.notEqual(at, -1, `${name}: no ${head}`)
      return css.slice(at, css.indexOf('}', at))
    }
    const system = declared(MODE_SELECTORS.system)
    const explicit = declared(MODE_SELECTORS.explicit.join(', '))
    assert.equal(system.slice(system.indexOf('{')).replace(/\s+/g, ' '), explicit.slice(explicit.indexOf('{')).replace(/\s+/g, ' '), `${name}: the two dark copies differ`)
    const dark = packTokens(pack).dark
    for (const p of PER_MODE) assert.ok(explicit.includes(`  ${p}: ${dark[p]};`), `${name}: ${p} is not the dark map's in the explicit rule`)
    // nothing names the old bare heads any more (standing rule 7)
    assert.doesNotMatch(css, /^\s*:root\[data-mode="dark"\] \{|^\s*:root:not\(\[data-mode="light"\]\) \{/m)
  }
  // THE RULED ORDER (R-239), as written: the pin wins both ways, and the visitor's choice applies only where no pin says
  // the other — the system selector steps aside for an explicit Light, the explicit list never reads data-mode under a
  // Light pin. (Swap `explicit` to option 3's and the keyboard gate's truth table goes red; this pins the words.)
  assert.equal(MODE_SELECTORS.system, ':root:not([data-mode="light"]):not(:has(> body.scheme-light))')
  assert.deepEqual([...MODE_SELECTORS.explicit], [':root:has(> body.scheme-dark)', ':root[data-mode="dark"]:not(:has(> body.scheme-light))'])
})

test('Story 6.5 — LINK_RULES keeps its bytes, and GROUND_LINKS says the same declarations per Background value from the same strings', () => {
  assert.equal(LINK_RULES, [
    ':where(a:not([class]), a[class=""]) { color: var(--link-color); text-decoration: var(--link-decoration); text-underline-offset: 0.15em; }',
    ':where([data-bg="contrast"], [data-bg="accent"], [data-bg="image"]) :where(a:not([class]), a[class=""]) { color: inherit; text-decoration-line: underline; text-decoration-color: currentcolor; }',
    ':where([data-bg="contrast"]) :where(a:not([class]), a[class=""]) { text-decoration-color: var(--accent-on-contrast); }',
  ].join('\n'), 'the bytes R-173, R-229 and MEASUREMENTS §68 proved')
  const [plain, ground, contrast] = LINK_RULES.split('\n').map((r) => r.slice(r.indexOf('{') + 1, r.lastIndexOf('}')).trim()) as [string, string, string]
  // a plain link on a page ground is the pack's link; on a coloured ground the ground's words, underlined
  for (const v of ['base', 'surface']) assert.ok(plain.startsWith(GROUND_LINKS[v] as string), `${v}: ${GROUND_LINKS[v]}`)
  for (const v of ['accent', 'image']) assert.equal(GROUND_LINKS[v], ground, v)
  // contrast: the ground's words, the underline in the contrast accent — LINK_RULES' second rule overridden by its third
  assert.equal(GROUND_LINKS['contrast'], ground.replace('text-decoration-color: currentcolor;', contrast))
})

test('every pack\'s block ends with R-173\'s link rule — there is no other way to emit one', () => {
  for (const [name, pack] of Object.entries(PACKS)) {
    for (const links of Object.keys(SCALES.links) as Pack['links'][]) {
      assert.ok(packTokensCss({ ...pack, links }).trimEnd().endsWith(LINK_RULES), `${name} (${links}) does not end with LINK_RULES`)
    }
  }
})

test('R-173: a plain link reads the pack\'s two link tokens, at zero specificity, and keeps its ground\'s words where a section recolours', () => {
  const rules = LINK_RULES.split('\n')
  assert.ok(rules.length > 0 && rules.every((l) => l.includes('a:not([class])')), 'no rule for a plain link')
  // ZERO SPECIFICITY: strip every balanced `:where(…)` and nothing but spaces may be left, so any design selector wins
  const unwhere = (selector: string) => {
    let out = ''
    for (let i = 0; i < selector.length; i++) {
      if (selector.startsWith(':where(', i)) {
        let depth = 0
        let j = i + ':where'.length
        for (; j < selector.length; j++) {
          if (selector[j] === '(') depth++
          else if (selector[j] === ')' && --depth === 0) break
        }
        i = j
      } else out += selector[i]
    }
    return out.trim()
  }
  for (const rule of rules) assert.equal(unwhere(rule.slice(0, rule.indexOf('{'))), '', `not zero-specificity: ${rule}`)
  // THE TOKENS, never a colour: the link row's own two names, read from the contract rather than written here
  const [color, decoration] = props('link style') as [string, string]
  const plain = rules.find((r) => r.startsWith(':where(a:not([class]), a[class=""])'))
  assert.ok(plain?.includes(`color: var(${color})`) && plain.includes(`text-decoration: var(${decoration})`), plain)
  assert.ok(!rules.some((r) => /#[0-9a-f]{3,8}\b|rgb\(/i.test(r)), 'a link rule writes a colour instead of reading a token')
  // NEVER INVISIBLE: on each ground a section recolours, the words keep the ground's own colour
  for (const ground of ['contrast', 'accent', 'image']) {
    assert.ok(rules.some((r) => r.includes(`[data-bg="${ground}"]`) && r.includes('color: inherit')), `a link on ${ground} keeps the page's link colour`)
    // DW-224: there the words take the ground's colour, so the underline is the link's only sign — forced, whatever
    // `--link-decoration` a pack sets (WCAG 1.4.1)
    assert.ok(rules.some((r) => r.includes(`[data-bg="${ground}"]`) && r.includes('text-decoration-line: underline')), `a link on ${ground} can lose its underline`)
  }
  // DW-224: an anchor with `class=""` is a plain link too, and every rule reaches it
  for (const r of rules) assert.ok(r.slice(0, r.indexOf('{')).includes('a[class=""]'), `class="" escapes: ${r}`)
  // and every var(--…) the rules read is a declared token
  for (const name of LINK_RULES.match(/var\((--[a-z-]+)\)/g) ?? []) {
    assert.ok(TOKEN_NAMES.includes(name.slice(4, -1)), `${name} is not a token`)
  }
})

test('R-229: the link rule stays DOCUMENT-WIDE, so a plain link in a post\'s body takes the pack\'s look too', () => {
  // DW-224, built as the owner ruled (2026-10-03): no selector scopes the rule out of `{{content}}` — none names the post
  // body, and none carries a `:not(…)` beyond the one that says what a plain link is
  for (const rule of LINK_RULES.split('\n')) {
    const selector = rule.slice(0, rule.indexOf('{'))
    assert.doesNotMatch(selector, /gh-content/, `a link rule names the post body: ${rule}`)
    assert.doesNotMatch(selector.replaceAll('a:not([class])', ''), /:not\(/, `a link rule scopes itself with a :not(…): ${rule}`)
  }
})

test('Story 7.4 — AD-18 in the theme only: ghostFonts writes Ghost\'s two font variables first, the pack\'s lists as their fallbacks; with no option the bytes stand', () => {
  for (const [name, pack] of Object.entries(PACKS)) {
    const plain = packTokensCss(pack)
    assert.equal(packTokensCss(pack, {}), plain, name)
    assert.equal(packTokensCss(pack, { ghostFonts: false }), plain, name)
    const ghost = packTokensCss(pack, { ghostFonts: true })
    const { heading, body } = pack.fonts
    // exactly the two declarations change, each once, in :root alone
    assert.equal(ghost, plain
      .replace(`  --font-heading: ${heading.family};`, `  --font-heading: var(--gh-font-heading, ${heading.family});`)
      .replace(`  --font-body: ${body.family};`, `  --font-body: var(--gh-font-body, ${body.family});`), name)
    // the control: the option changed something
    assert.notEqual(ghost, plain, name)
    assert.equal((ghost.match(/--gh-font-heading/g) ?? []).length, 1, name)
    assert.equal((ghost.match(/--gh-font-body/g) ?? []).length, 1, name)
  }
})

test('Story 7.10 — a promoted accent in the theme only: every light value the accent feeds that is or holds it reads var(--setting-accent, <hex>); the shades, the dark blocks and the canvas\'s bytes stand', () => {
  // every preset too (the review, 2026-10-10): Mono's accent is also its text
  for (const [name, pack] of [...Object.entries(PACKS), ...PRESETS.map((p) => [p.id, p.pack as Pack] as const)]) {
    const plain = packTokensCss(pack, { ghostFonts: true })
    const themed = packTokensCss(pack, { ghostFonts: true, settingAccent: true })
    assert.equal(packTokensCss(pack, { settingAccent: false }), packTokensCss(pack), `${name}: the canvas's call is unchanged`)
    assert.notEqual(themed, plain, `${name}: the control — the option changed something`)
    // :root is the first block; everything after it — both dark blocks, the width bands, the link rule — is byte-identical
    const cut = (css: string) => css.indexOf('\n}\n') + 3
    assert.equal(themed.slice(cut(themed)), plain.slice(cut(plain)), `${name}: only :root changes`)
    const decls = (css: string) => Object.fromEntries([...css.slice(0, cut(css)).matchAll(/^ {2}(--[\w-]+): (.*);$/gm)].map((m) => [m[1], m[2]]))
    const [before, after] = [decls(plain), decls(themed)]
    const hex = pack.light.accent.toLowerCase()
    assert.equal(after['--accent'], `var(${SETTING_ACCENT}, ${pack.light.accent})`, name)
    for (const [k, v] of Object.entries(before)) {
      // a value either stands or is the pack's own with its accent read through the setting — nothing else ever changes
      if (after[k] !== v) assert.equal(after[k], (v as string).replace(new RegExp(hex, 'i'), (h) => `var(${SETTING_ACCENT}, ${h})`), `${name}: ${k}`)
      // and none of the pack's other roles ever follows it, whatever hex it shares with the accent
      if (['--text-body', '--text-muted', '--bg-page', '--bg-surface', '--bg-contrast', '--border-hairline', '--negative'].includes(k)) assert.equal(after[k], v, `${name}: ${k} is not the accent's`)
    }
  }
})

test('Story 7.10\'s review — Mono, whose accent IS its text (#000000): the promoted accent takes the accent\'s roles and never the body text or the contrast ground', () => {
  const mono = PRESETS.find((p) => p.id === 'mono')?.pack as Pack
  assert.ok(mono, 'the preset exists')
  assert.equal(mono.light.text.toLowerCase(), mono.light.accent.toLowerCase(), 'the control: Mono\'s text really is its accent')
  const decls = (css: string) => Object.fromEntries([...css.slice(0, css.indexOf('\n}\n')).matchAll(/^ {2}(--[\w-]+): (.*);$/gm)].map((m) => [m[1], m[2]]))
  const [plain, themed] = [decls(packTokensCss(mono, { ghostFonts: true })), decls(packTokensCss(mono, { ghostFonts: true, settingAccent: true }))]
  assert.equal(plain['--text-body'], mono.light.text, 'the control: the body text holds the shared hex')
  assert.equal(themed['--text-body'], plain['--text-body'], 'the body text stays the pack\'s')
  assert.equal(themed['--bg-contrast'], plain['--bg-contrast'], 'the contrast ground stays the pack\'s')
  assert.equal(themed['--accent'], `var(${SETTING_ACCENT}, ${mono.light.accent})`, 'the accent follows the setting')
})

test('Story 7.4 — the base: no browser margin and the pack\'s page ground, a token the dark map redeclares', () => {
  assert.equal(BASE_CSS, 'html, body { margin: 0; background: var(--bg-page); }')
  assert.ok(TOKEN_NAMES.includes('--bg-page'))
  assert.match(packTokensCss(REFERENCE_PACK).split(MODE_SELECTORS.explicit.join(', '))[1] ?? '', /--bg-page:/, 'dark redeclares the page ground')
})

/* STORY 7.11 — THE DARK BUILT-INS FEED THE TOKEN BLOCK (AD-17), inside AD-30's one file. The pin's class names are one
   constant; with `darkSettings` the dark blocks read the dark accent where the pack's dark accent feeds, and one rule per
   dark condition draws the dark logo; with no option the bytes are the canvas's. The browser half — every input, the
   computed values and the picture's pixels — is the keyboard gate's (`tools/keyboard/mode.spec.mjs`). */
test('Story 7.11 — the pin\'s two class names are SCHEME_CLASS, and MODE_SELECTORS is built from it with Story 6.5\'s bytes', () => {
  assert.deepEqual({ ...SCHEME_CLASS }, { light: 'scheme-light', dark: 'scheme-dark' })
  const named = [MODE_SELECTORS.system, ...MODE_SELECTORS.explicit].flatMap((sel) => sel.match(/scheme-[a-z]+/g) ?? [])
  assert.deepEqual([...new Set(named)].sort(), Object.values(SCHEME_CLASS).sort(), 'every class a selector names is one of SCHEME_CLASS\'s')
})

const ALL_PACKS = (): [string, Pack][] => [...Object.entries(PACKS), ...PRESETS.map((p) => [p.id, p.pack as Pack] as [string, Pack])]
/** a block's declarations by its head, from the first line equal to `head {` to its close */
const declsUnder = (css: string, head: string): Record<string, string> => {
  const at = css.indexOf(`${head} {\n`)
  assert.notEqual(at, -1, `no ${head}`)
  return Object.fromEntries([...css.slice(at, css.indexOf('}', at)).matchAll(/^\s*(--[\w-]+): (.*);$/gm)].map((m) => [m[1] as string, m[2] as string]))
}
const EXPLICIT = MODE_SELECTORS.explicit.join(', ')

test('Story 7.11 — darkSettings in the theme only: the canvas\'s call and every non-dark byte stand; both dark blocks read the dark accent wherever the pack\'s dark accent feeds, for every preset and Mono', () => {
  for (const [name, pack] of ALL_PACKS()) {
    assert.equal(packTokensCss(pack, { darkSettings: false }), packTokensCss(pack), `${name}: the canvas's call is unchanged`)
    for (const settingAccent of [false, true]) {
      const plain = packTokensCss(pack, { ghostFonts: true, settingAccent })
      const themed = packTokensCss(pack, { ghostFonts: true, settingAccent, darkSettings: true })
      assert.notEqual(themed, plain, `${name}: the control — the option changed something`)
      // the light block, the width bands and the link rule are byte-identical
      const head = (css: string) => css.slice(0, css.indexOf('\n}\n') + 3)
      const tail = (css: string) => css.slice(css.indexOf('@media (max-width: 1023px)'))
      assert.equal(head(themed), head(plain), `${name}: the light block is untouched`)
      assert.equal(tail(themed), tail(plain), `${name}: the bands and the link rule are untouched`)
      const hex = pack.dark.accent
      for (const where of [MODE_SELECTORS.system, EXPLICIT]) {
        const [before, after] = [declsUnder(plain, where), declsUnder(themed, where)]
        assert.deepEqual(Object.keys(after), Object.keys(before), `${name}: ${where} declares the same set`)
        assert.equal(after['--accent'], `var(${SETTING_DARK_ACCENT}, ${hex})`, `${name}: ${where}`)
        for (const [k, v] of Object.entries(before)) {
          // a value either stands or is the pack's own with its dark accent read through the setting — nothing else changes
          if (after[k] !== v) assert.equal(after[k], v.replace(new RegExp(hex, 'i'), (h) => `var(${SETTING_DARK_ACCENT}, ${h})`), `${name}: ${where} ${k}`)
          // none of the pack's other roles ever follows it, whatever hex it shares with the accent (Mono: text = accent)
          if (['--text-body', '--text-muted', '--bg-page', '--bg-surface', '--bg-contrast', '--border-hairline', '--negative'].includes(k)) assert.equal(after[k], v, `${name}: ${where} ${k} is not the accent's`)
        }
        // and the light accent's property never reaches a dark block
        assert.ok(!Object.values(after).some((v) => v.includes(SETTING_ACCENT + ',')), `${name}: ${where}`)
      }
    }
  }
})

test('Story 7.11\'s review — the values that follow each setting are derived here, not read off the block: exactly the tokens whose value moves when the pack\'s accent is nudged and holds its hex, light and dark, every preset and Mono; Paper\'s are the accent, the button fill and the link', () => {
  const nudged = (hex: string) => `${hex.slice(0, -1)}${(parseInt(hex.slice(-1), 16) ^ 1).toString(16)}`
  const reading = (decls: Record<string, string>, property: string) => Object.keys(decls).filter((k) => decls[k]?.includes(`var(${property}, `)).sort()
  const rootOf = (css: string) => declsUnder(css, ':root')
  let paper: Record<string, string[]> = {}
  for (const [name, pack] of ALL_PACKS()) {
    const sets: Record<string, string[]> = {}
    for (const [mode, property, option, block] of [['light', SETTING_ACCENT, 'settingAccent', rootOf], ['dark', SETTING_DARK_ACCENT, 'darkSettings', (css: string) => declsUnder(css, EXPLICIT)]] as const) {
      const hex = pack[mode].accent
      const plain = block(packTokensCss(pack, { ghostFonts: true }))
      const moved = block(packTokensCss({ ...pack, [mode]: { ...pack[mode], accent: nudged(hex) } }, { ghostFonts: true }))
      // the oracle: a token follows when the pack's own accent moves it AND its value carries the hex to read through var()
      const want = Object.keys(plain).filter((k) => plain[k] !== moved[k] && new RegExp(hex.replace('#', '#?'), 'i').test(plain[k] ?? '')).sort()
      const got = reading(block(packTokensCss(pack, { ghostFonts: true, [option]: true })), property)
      assert.ok(want.includes('--accent'), `${name} ${mode}: the control — the oracle finds the accent itself`)
      assert.deepEqual(got, want, `${name} ${mode}`)
      sets[mode] = got
    }
    if (pack === REFERENCE_PACK) paper = sets
  }
  // the floor, by name, so a fed value that stops carrying the hex (a contrast step) cannot leave both sets in silence:
  // Paper's light link is ink with an accent underline, and its light accent already clears the contrast ground
  assert.deepEqual(paper['dark'], ['--accent', '--button-fill', '--link-color'], 'Paper, dark')
  assert.deepEqual(paper['light'], ['--accent', '--accent-on-contrast', '--button-fill', '--link-decoration'], 'Paper, light')
})

test('Story 7.11 — Mono, whose dark accent IS its dark text (#FFFFFF): the dark accent takes the accent\'s roles and never the body text', () => {
  const mono = PRESETS.find((p) => p.id === 'mono')?.pack as Pack
  assert.equal(mono.dark.text.toLowerCase(), mono.dark.accent.toLowerCase(), 'the control: Mono\'s dark text really is its dark accent')
  const dark = declsUnder(packTokensCss(mono, { ghostFonts: true, darkSettings: true }), EXPLICIT)
  assert.equal(dark['--text-body'], mono.dark.text, 'the body text stays the pack\'s')
  assert.equal(dark['--accent'], `var(${SETTING_DARK_ACCENT}, ${mono.dark.accent})`, 'the accent follows the setting')
})

test('Story 7.11 — the dark logo: one rule under each of MODE_SELECTORS\' two dark conditions, content from the dark logo\'s property, and nowhere else', () => {
  const rule = (conditions: readonly string[]) => `${conditions.map((c) => `${c} [${SITE_LOGO_ATTR}]`).join(', ')} { content: var(${SETTING_DARK_LOGO}); }`
  for (const [name, pack] of ALL_PACKS()) {
    const css = packTokensCss(pack, { ghostFonts: true, darkSettings: true })
    // under the media query, beside the system block — and the explicit list's own rule after the explicit block
    const media = css.slice(css.indexOf(`@media ${MODE_SELECTORS.media} {`), css.indexOf('\n}\n', css.indexOf(`@media ${MODE_SELECTORS.media} {`)) + 2)
    assert.ok(media.includes(`\n  ${rule([MODE_SELECTORS.system])}\n`), `${name}: the system condition's rule sits inside the media query`)
    assert.ok(css.includes(`\n\n${rule(MODE_SELECTORS.explicit)}\n\n`), `${name}: the explicit conditions' rule`)
    // the stamp is selected three times — once per condition — and every selector reaching it is one of those conditions
    assert.equal((css.match(new RegExp(`\\[${SITE_LOGO_ATTR}\\]`, 'g')) ?? []).length, 1 + MODE_SELECTORS.explicit.length, name)
    // two rules for the site's Dark logo, and (Story 9.1a) two for a design's own dark-ground picture
    assert.equal((css.match(/content: var\(--setting-dark-logo\)/g) ?? []).length, 2, `${name}: two rules`)
    // no option, no rule: the canvas's block never names the stamp or either property
    assert.doesNotMatch(packTokensCss(pack), new RegExp(`${SITE_LOGO_ATTR}|${SETTING_DARK_ACCENT}|${SETTING_DARK_LOGO}`), name)
  }
})

test('Story 9.1a (DW-436) — a page declares its mode beside its tokens: color-scheme light on :root, dark under both dark conditions', () => {
  const css = packTokensCss(REFERENCE_PACK)
  const rootBlock = css.slice(0, css.indexOf('}'))
  assert.match(rootBlock, /^:root \{[\s\S]*\n  color-scheme: light;$/m)
  const media = css.slice(css.indexOf(`@media ${MODE_SELECTORS.media}`))
  assert.match(media.slice(0, media.indexOf('\n}\n')), /color-scheme: dark;/, 'the device\'s dark, on Auto')
  const explicit = css.slice(css.indexOf(MODE_SELECTORS.explicit.join(', ')))
  assert.match(explicit.slice(0, explicit.indexOf('}')), /color-scheme: dark;/, 'the pin and the visitor\'s choice')
  // the width bands redeclare widths alone, never a mode
  for (const band of css.split('@media').slice(2)) if (!band.includes('prefers-color-scheme')) assert.doesNotMatch(band.slice(0, band.indexOf('}\n}')), /color-scheme/)
})

test('Story 9.1a — a design\'s own dark-ground picture is drawn by the token block under both dark conditions, canvas and theme alike', () => {
  for (const css of [packTokensCss(REFERENCE_PACK), packTokensCss(REFERENCE_PACK, { darkSettings: true })]) {
    assert.ok(css.includes(`${MODE_SELECTORS.system} [data-logo-dark]`), 'under the device\'s dark, on Auto')
    for (const c of MODE_SELECTORS.explicit) assert.ok(css.includes(`${c} [data-logo-dark]`), c)
    assert.match(css, /\[data-logo-dark\][^{]*\{ content: var\(--logo-dark\); \}/)
  }
  // the control: no light block names it, so a light page draws the picture's own src
  assert.doesNotMatch(packTokensCss(REFERENCE_PACK).split('@media')[0], /data-logo-dark/)
})
