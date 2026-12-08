---
name: Inflozo
description: The visual identity of Inflozo's own interface — "Playful Pro", transcribed from the Claude Design export.
status: final
created: 2026-09-03
updated: 2026-09-05
sources:
  - "{planning_artifacts}/design/claude-design-export/Inflozo/Calibration Set.dc.html"
  - "{planning_artifacts}/design/claude-design-export/Inflozo/Editor Sidebar Kit.dc.html"
  - "{planning_artifacts}/design/claude-design-export/Inflozo/D8 Editor Below 1440.dc.html — D8c, D8e: the corrected focus ring, drawn"
  - "{planning_artifacts}/design/claude-design-prompt-2.md §0.1"
  - "{planning_artifacts}/prds/prd-Inflozo-2026-08-17/prd.md — Appendix C, Appendix D, Appendix H"
  - "{planning_artifacts}/prds/prd-Inflozo-2026-08-17/reconcile-designs-decisions.md — §A10 (R-74, R-75), §A15 (the 2026-09-04 export, verified)"

colors:
  paper: '#F7F5F2'
  paper-raised: '#FBF9F5'
  paper-sunk: '#EFECE7'
  surface: '#FFFFFF'
  ink: '#1C1B1A'
  ink-deep: '#232019'
  ink-hover: '#33312E — the ink button's hover, drawn as its own value by the Kit (:132) and by S1 (:34); until 2026-09-05 the primary button hovered to ink-deep, which is the canvas chrome, not this. Added by Story 1.4'
  ink-soft: '#6E6A64'
  ink-soft-aa: '#6B6459'
  ink-faint: '#A8A29A — rules, dividers and disabled text; never placeholder or hint text, which moved to ink-soft-aa on 2026-09-04 (A7 item 10)'
  line: '#E7E2DB'
  line-faint: '#EFEAE2'
  line-soft: '#F1EDE7'
  line-strong: '#C9C2B8'
  coral: '#FF5941'
  coral-text: '#C2381F'
  coral-text-hover: '#A82D18'
  coral-deep: '#E84B34'
  coral-tint: '#FFEDE8'
  coral-tint-strong: '#FFD9CF'
  coral-wash: 'rgba(255,89,65,.4) — hover and selection only; until 2026-09-04 it was also the focus ring, at 1.55:1 on paper (A7 item 7)'
  marigold: '#FFB100'
  marigold-text: '#8A6100'
  marigold-tint: '#FFF4D6'
  marigold-tint-soft: '#FFFDF6 — softer than tint: D4b's upgrade card (D4 :160). The Kit's notice Banner keeps `marigold-tint`; nothing else reads this one. Added 2026-09-06 by Story 1.5's second Fix run'
  marigold-solid: '#9E6800 — the gold a Go Pro button is FILLED with (D4 :165). The frame fills it #B87A00 and darkens to #9E6800 on hover; white on #B87A00 is 3.61:1 and fails AA, so the frame's own hover shade (4.74:1) is the resting fill and the hover goes one step further to marigold-text (5.54:1). Both values are the frame's. Added 2026-09-06 by Story 1.5's second Fix run and RULED BY THE OWNER the same day (spec question 4, option 1): the deeper gold stays. Whether this becomes the rule for every frame colour that measures below 4.5:1 is a separate decision and is not made'
  mint: '#1FA97A'
  mint-text: '#157A58'
  mint-tint: '#E4F5EE'
  sky: '#4E7FFF'
  sky-text: '#2B5BD7'
  sky-tint: '#EAF0FF — the Editor Sidebar Kit info banner fill; the earlier #E8EEFF occurred nowhere in the export (F-110)'
  danger: '#E5484D — the fill and the glyph; it carries no words, at 3.91:1 on white'
  danger-text: '#C4383C — danger wherever it carries words: the danger button fill under white type, the outline variant label, the Delete menu row (Editor Sidebar Kit :113, :135). Added 2026-09-05 by Story 1.3 — every other hue already had its -text twin and danger did not, so #E5484D was being set in words at 3.91:1 and 3.42:1. Read off the frame, which had it all along'
  danger-text-hover: '#C63A3F — the danger button's hover (Editor Sidebar Kit :135). Added 2026-09-05 by Story 1.3's review'
  danger-tint: '#FDECEC — B Missing Surfaces; the frames more often use #FDEBEC (S12 delete hover), both are export values (F-110)'
  danger-panel-ink: '#8E2C30 — the ink B6 sets its Retrying panel in, title and reassurance sentence alike, deeper than danger-text (B Missing Surfaces :1380-1381). It is the one danger surface in the product that carries a paragraph rather than a line, and the frame chose a deeper ink for it. Added 2026-09-19 by Story 5.8'
  danger-panel-line: '#F0CFD0 — the border of B6 Retry now (B Missing Surfaces :1383). Not danger-line, which is a banner HAIRLINE and is documented as not a button border; this is a 28px control outlined on a tinted ground. Added 2026-09-19 by Story 5.8'
  sky-line: '#D4E0FA — the info banner's hairline (Editor Sidebar Kit :238). The four banner hairlines are drawn as their own solid hexes, never a tinted mix; added 2026-09-05 by Story 1.3's review'
  mint-line: '#BFE7D6 — the success banner's hairline (Editor Sidebar Kit :239)'
  marigold-line: '#F5E3B8 — the notice banner's hairline (Editor Sidebar Kit :240)'
  marigold-ink: '#5C4200 — B18's right-to-left strip: its title and Understood's words (B Missing Surfaces :1797, :1800). Added 2026-10-15 by Story 7.12's review'
  marigold-edge: '#E8D9AE — B18's Understood border (B Missing Surfaces :1800). Added 2026-10-15 by Story 7.12's review'
  marigold-wash: '#FFFAEE — B14a's Review and redeploy, hovered (B Missing Surfaces :1134). Added 2026-11-30 by Story 7.27a's Dev'
  marigold-glyph: '#B87A00 — D2's filled pin and D2b's warning glyph (D2 Deploy History Completed :89, :178). Added 2026-11-25 by Story 7.22's Dev'
  mint-wash: '#F7FDF9 — the Live version's expanded row in History (D2 Deploy History Completed :75, S8 Deploy :300). Added 2026-11-25 by Story 7.23a's Dev'
  sky-wash: '#F7FAFF — D2d's uploaded-not-live row in History (D2 :194). Added 2026-11-25 by Story 7.23a's Dev'
  sky-ink: '#2A448C — the words of D2d's "Uploaded, not live" chip (D2 :197), deeper than sky-text. Added 2026-11-25 by Story 7.23a's Dev'
  danger-line: '#F5C6C9 — the error banner's hairline (Editor Sidebar Kit :241); not a button border, which 1.4.11 puts at 3:1'
  grey-field: '#F2EFEA — a greyed control's fill (P0-0 Greyed Control Pattern :76). The three greyed colours were transcribed by Story 1.3 and named here by its review, 2026-09-05'
  grey-border: '#EAE5DD — a greyed control's border (P0-0 :76)'
  grey-track: '#E2DCD3 — a greyed toggle's track (P0-0, the toggle in the five shapes)'
  scrim: 'rgba(28,27,26,.4)'
  ink-wash: 'rgba(28,27,26,.05) — a quiet button''s hover: the Style Pack dialog''s Cancel (S7 Style Packs.dc.html S7c, S7d). Added 2026-10-04 by Story 6.4 (R-236: a frame value with no token becomes one)'
  canvas-ground: '#EDEAE6 — the ground the editor's page card sits on (S4 Editor.dc.html :62). Added 2026-09-17 by Story 5.1'
  ink-deep-text: '#F4EFE6 — words on the ink-deep surround of a template-surface canvas: the Paywall canvas's bar (C Post Body.dc.html C3a :1375, :1381). Added 2026-09-26 by Story 5.20'
  ink-deep-soft: '#B8B0A4 — the quieter words on that surround: the NOT A PAGE SECTION chip and C3b's MEMBERS OFF chip (C3a :1377, C3b :1662)'
  ink-mid: '#4A453D — the chip's hairline on the ink surround (C3a :1377) and the words of the Paywall canvas's strip and of C3b's card (C3a :1419-1421, C3b :1666)'
  paywall-mat: '#D8D4CE — the ground the Paywall canvas's page card sits on, darker than canvas-ground so a canvas that is not a page reads as one (C3a :1417, C3b :1664)'
  paywall-strip: '#E3DFD8 — the Paywall canvas's strip above the card (C3a :1418)'
  paywall-strip-line: '#C9C4BC — the strip's rule and the hairline of the two pills on it (C3a :1418-1420)'
  paywall-pill: '#F4F1EC — the fill of the strip's Showing pill and design chip (C3a :1419-1420)'

typography:
  display:
    fontFamily: "'Bricolage Grotesque', sans-serif"
    fontWeight: '500–800'
    letterSpacing: '-0.01em at 28px and above'
  ui:
    fontFamily: "'Inter', sans-serif"
    fontWeight: '400 / 500 / 600'
  mono:
    fontFamily: "'JetBrains Mono', monospace"
  scale:
    note: 'display and body steps 12 · 13 · 14 · 16 · 20 · 24 · 32 · 44 · 60 · 72; the app frames also set UI text at the half steps 9 · 9.5 · 10 · 10.5 · 11 · 11.5 · 12.5 · 13.5 · 15 — transcribed from the S/B/C/P0 frames and the Editor Sidebar Kit, where 12.5 and 11.5 are the third and fourth most-used sizes (F-111). Follow the frame, never round to the nearest listed step'
  body:
    fontSize: '16px'
  ui-default:
    fontSize: '14px'
  ui-dense:
    fontSize: '13px'
  panel-label:
    fontSize: '13px'
    fontWeight: '600'
    letterSpacing: '0.04em'
  control-label:
    fontSize: '12px'
    fontWeight: '500'
  helper-caption:
    fontSize: '11px'

rounded:
  sm: '8px'
  thumb: '10px'
  DEFAULT: '12px'
  lg: '16px'
  pill: '24px'
  full: '24px — COMPUTED alias of pill; 9999px occurs nowhere in the export (F-110). Prefer {rounded.pill}'

spacing:
  grid: '4px'
  panel-padding-tight: '16px'
  panel-padding: '20px'
  gutter-app: '24px'
  gutter-marketing-max: '120px'
  sidebar-width: '280–320px'
  breakpoint-desktop: '1440px'
  breakpoint-tablet: '834px — the editor is drawn here, D8a (2026-09-04)'
  breakpoint-mobile: '390px — Small Screen Notice is drawn here, D4f'
  app-floor: 'a phone: a COARSE POINTER whose shorter side is under 500px, never a bare width, decided once as a project opens (R-76; amended from 1024 to 834 by R-87, 2026-09-04, and to the short side by R-201, 2026-09-27): a phone gets D4f and every other touch screen the editor as D8a draws it; a desktop at 200% zoom stays in the editor — D8b draws it at 720 to prove it; D8''s rearrangement applies below 1280px on a fine pointer (R-202)'

components:
  button-primary:
    background: '{colors.ink}'
    color: '{colors.surface}'
    rounded: '{rounded.DEFAULT}'
    heights: '44 / 36 / 32'
  button-coral:
    background: '{colors.coral-text}'
    hover: '{colors.coral-text-hover}'
    color: '{colors.surface}'
    rounded: '{rounded.DEFAULT}'
    note: 'one per surface — THE action'
  button-secondary:
    background: '{colors.surface}'
    border: '1px solid {colors.line}'
    color: '{colors.ink}'
  button-danger:
    background: '{colors.danger-text}'
    hover: '{colors.danger-text-hover}'
    color: '{colors.surface}'
    note: 'the frame fills #C4383C, not {colors.danger} — white type on {colors.danger} reads at 3.91:1 (Editor Sidebar Kit :135)'
  input:
    rounded: '{rounded.sm}'
    border: '1px solid {colors.line}'
    caretColor: '{colors.coral}'
    placeholderColor: '{colors.ink-soft-aa} — was {colors.ink-faint} until 2026-09-04'
    focusBorder: '1px solid {colors.coral-text} — was {colors.coral} until 2026-09-04'
    focusRing: '{elevation.focus} — was 0 0 0 2px rgba(255,89,65,.4) until 2026-09-04'
  segmented:
    track: '{colors.paper-sunk} — the frame draws #EFECE7 (Editor Sidebar Kit :63); this row said paper until Story 1.3's review, 2026-09-05'
    activeBackground: '{colors.surface}'
    activeShadow: '{elevation.sm}'
    rounded: '{rounded.sm}'
  design-picker-thumb:
    size: '64×44'
    rounded: '{rounded.thumb}'
    activeRing: '0 0 0 2px {colors.coral}'
  toggle:
    size: '36×20'
    on: '{colors.coral}'
  card:
    background: '{colors.surface}'
    rounded: '{rounded.DEFAULT}'
    shadow: '{elevation.sm}'
    hover: '{elevation.md} + 1px lift'
  badge-pro:
    background: '{colors.marigold-tint}'
    color: '{colors.marigold-text}'
    glyph: '✦'
    label: 'Pro — the word is part of the badge, never the glyph alone'
    rounded: '{rounded.pill}'
  badge-free:
    border: '1px solid {colors.line}'
    color: '{colors.ink-soft-aa}'
  badge-live:
    dot: '{colors.mint}'
  chip-version:
    fontFamily: '{typography.mono.fontFamily}'
  modal:
    rounded: '{rounded.lg}'
    shadow: '{elevation.modal} — the frames draw every modal and sheet at .25, not lg's .14 (D4a, D4b, S12c). This row said {elevation.lg} until Story 1.5, 2026-09-05'
    scrim: '{colors.scrim}'
  toast:
    rounded: '{rounded.pill}'
    position: 'bottom-centre'
  canvas-pill:
    rounded: '{rounded.thumb}'
    padding: '4px'
    shadow: '{elevation.lg}'
    background: '{colors.ink}'
    target: '30px'
  moon-badge:
    size: '12px'
    label: 'Dark override — an accessible label, always'
    note: 'marks any control carrying a dark-mode override'

elevation:
  sm: '0 1px 2px rgba(28,27,26,.06)'
  md: '0 4px 16px rgba(28,27,26,.08)'
  lg: '0 12px 40px rgba(28,27,26,.14)'
  modal: '0 12px 40px rgba(28,27,26,.25) — lg's geometry at .25: every modal and sheet in the export is drawn at this alpha (D4a, D4b, S12c), and the token layer had no name for it. Added 2026-09-05 by Story 1.5'
  hairline-inset: 'inset 0 0 0 1px rgba(28,27,26,.12)'
  swatch: 'inset 0 0 0 1px rgba(28,27,26,.14) — the Style Pack dialog''s 36px colour swatches, a step firmer than hairline-inset (S7 Style Packs.dc.html S7c, S7d). Added 2026-10-04 by Story 6.4 (R-236)'
  thumb: '0 1px 3px rgba(0,0,0,.4) — the colour picker square''s thumb (S7d). Added 2026-10-04 by Story 6.4 (R-236)'
  hue-thumb: '0 1px 3px rgba(0,0,0,.35) — the colour picker hue strip''s thumb (S7d). Added 2026-10-04 by Story 6.4 (R-236)'
  canvas-page: '0 4px 16px rgba(28,27,26,.10) — the editor's page card on the canvas ground (S4 Editor.dc.html :63): md's geometry at .10. Added 2026-09-17 by Story 5.1'
  panel-overlay: '-12px 0 40px rgba(28,27,26,.18) — the Controls panel as an overlay below 1280, cast leftward over the canvas (D8 Editor Below 1440.dc.html :121, verbatim). Added 2026-09-27 by Story 5.22'
  popover: '0 12px 40px rgba(28,27,26,.2) — lg''s geometry at .2: the History drawer''s pin refusal, a note over the rows (D2 Deploy History Completed.dc.html :177, verbatim). Added 2026-11-25 by Story 7.22''s Review'
  sketch-menu: '0 4px 16px rgba(28,27,26,.12) — md''s geometry at .12: the open Template dropdown inside B19''s sketch of Ghost''s page settings (B Missing Surfaces.dc.html :1880, verbatim). Added 2026-12-01 by Story 7.30'
  focus: '0 0 0 2px #C2381F — the one ring, everywhere: 7.9:1 on paper, past 3:1 on white; was 0 0 0 2px rgba(255,89,65,.4) until 2026-09-04 (A7 item 7)'
---

# Inflozo — Design Spine

## What this document is, and which way a conflict resolves

**This is a transcription of a design system that already exists.** Every token above was read out
of the Claude Design export — `Calibration Set.dc.html` for the section system, `Editor Sidebar
Kit.dc.html` for every control the app draws, and `claude-design-prompt-2.md` §0.1, which is the
brief that restates the whole system in words. Nothing here was chosen in this pass.

**Where this file and the export disagree, the export is right and this file is the bug.** That is
the opposite of the usual precedence, and it is deliberate. This spine outranks a mock or an import
the way a typed-up contract outranks the handwritten draft it was copied from: it wins *because it
is a faithful copy*. The moment it stops being one it has no authority at all. So a disagreement is
not a decision, not a refinement, and not resolved by preferring this document — go back to
`Calibration Set.dc.html` and the `Editor Sidebar Kit`, and correct the spine.

This is ruling **R-74** (`reconcile-designs-decisions.md` §A10, owner, 2026-09-02), binding until
the project finishes: **the export is the design authority for every surface.** A surface with no
frame is extrapolated from the nearest frame that exists — same components, same tokens — and drawn
in the same Claude Design project, never invented in prose beside it.

**Re-derived on 2026-09-04 against the Appendix A export.** The Calibration Set and the Editor Sidebar
Kit changed in exactly two tokens — the keyboard focus ring and the placeholder-and-hint colour (A7
items 7 and 10) — and every other value transcribed here was checked again against both frames and
against the whole export, and holds. Where a value moved, the old value is recorded beside the new
one, in the front matter and in the section that carries it. One disagreement inside the first export was
recorded rather than smoothed over: the Kit's inputs caption read "focus ring 2px @40%" while
the focused input it captions carried the solid ring — the drawing governed, and A9 item 2 corrected
the caption the same day (`reconcile-designs-decisions.md` §A15).

**Scope.** This spine governs **Inflozo's own interface** — the app chrome and the marketing site.
It does **not** govern the sites Inflozo builds. Those are the section library's business: their
colours come from the twelve Style Packs (PRD Appendix D), their responsive behaviour from the
fifteen archetypes in `R Responsive System.dc.html`, and neither is transcribed here. The one place
the two meet is the canvas, which renders the user's site inside Inflozo's chrome.

---

## Brand & Style

**"Playful Pro."** The polish, precision and spatial confidence of Framer, warmed with the
friendliness of Canva. Professional enough that a founder trusts it with their brand; playful
enough that choosing a section feels like a slot machine you always win.

**The promise the design has to radiate:** *building a beautiful site feels like play, and nothing
you do can make it ugly.*

Five principles, and they are load-bearing rather than aspirational:

1. **The canvas is sacred.** It renders a real website — zero grids, outlines or badges at rest.
   Editing affordances appear on hover and selection, and vanish on exit.
2. **Chrome recedes.** App chrome is quiet so the user's own site is the most colourful thing on
   screen. This is why in-app coral is buttons, selection outlines and small fills — never a field.
3. **Direct manipulation first.** Click text to type, drag to reorder, switch designs on the section
   itself. The sidebar is the second way to do everything, never the only way.
4. **Named values, visual choices.** Diagrams, swatches and words — Compact / Comfortable /
   Spacious. **Never px, hex or CSS anywhere in the section-level UI** (PRD Appendix C).
5. **Every state designed.** Empty, loading, error and success are first-class. Loading is
   **skeletons, not spinners**.

**Restraint check, run before any frame is called finished:** one coral action per surface ·
marigold only on Pro and celebration · canvas free of chrome at rest · hairlines, not heavy borders
· warm shadows only.

---

## Colors

Warm throughout. `{colors.paper}` is a warm off-white and the app background — **never pure white**;
`{colors.surface}` is the white that cards, panels and bars sit on, so depth reads as a card lifting
off paper rather than as a box drawn on a page.

**One accent per view. Coral leads.** `{colors.coral}` is *the* accent: primary actions, selection,
focus. Marigold is Pro-and-celebration seasoning only. A view with two accents has one too many.

**Coral has two values, and the difference is contrast, not taste.** `{colors.coral}` is the fill,
the selection outline and the caret — it appears on paper and on surface, where its job is to be
seen, not read. `{colors.coral-text}` is coral as **text and as a filled button's background**,
where AA contrast against white type is the constraint; `{colors.coral-text-hover}` is its pressed
state. The frames use both throughout and they are not interchangeable: coral-as-text at
`{colors.coral}` fails contrast, and a filled button at `{colors.coral}` fails it against white
type. The same pattern governs the three status hues — each has a fill value and a darker text
value, and the text value is what carries a sentence.

| Token | Role |
|---|---|
| `{colors.paper}` | app background |
| `{colors.paper-raised}` · `{colors.paper-sunk}` | a step lighter and a step darker, for nested panels and wells |
| `{colors.surface}` | cards, panels, bars |
| `{colors.ink}` | primary text, primary buttons. `{colors.ink-deep}` for dark chrome and inverted surfaces |
| `{colors.ink-soft}` | secondary text and labels. `{colors.ink-soft-aa}` where it carries a sentence |
| `{colors.ink-faint}` | disabled text, rules and dividers — **never words a user must read**: placeholder and hint text take `{colors.ink-soft-aa}` (Calibration Set, 2026-09-04) |
| `{colors.line}` | hairlines and dividers. `{colors.line-faint}` inside a card, `{colors.line-soft}` between the rows of a list inside one (S12a), `{colors.line-strong}` where a border must separate two lit surfaces |
| `{colors.coral}` / `{colors.coral-text}` | THE accent — see above |
| `{colors.coral-tint}` · `{colors.coral-tint-strong}` | selected backgrounds and accent washes |
| `{colors.marigold}` / `{colors.marigold-text}` / `{colors.marigold-tint}` | Pro badges, celebration, a nudge that does not block |
| `{colors.mint}` / `{colors.mint-text}` / `{colors.mint-tint}` | success, "Live" states |
| `{colors.sky}` / `{colors.sky-text}` | informational chips and docs links. **Links in an info banner take sky, not coral** |
| `{colors.danger}` | destructive fills and glyphs, deploy failures; `{colors.danger-text}` wherever danger carries words |

**Two token rules, added to the Calibration Set on 2026-09-04, and they hold in every frame, app and
section alike.** Keyboard focus is **one ring, everywhere** — 2px solid `{colors.coral-text}`, 7.9:1
on paper and past 3:1 on white, so it clears WCAG 2.1 1.4.11 on both grounds; the old 2px coral wash
at 40% composited to 1.55:1 and indicated nothing to anyone who needed it, and it stays only as
`{colors.coral-wash}`, for hover and selection. **Placeholders, hints and mono line numbers are
`{colors.ink-soft-aa}`** (5.85:1), never faint ink, which read at 2.53:1 on white and 2.32:1 on paper.

**Colour classifies, and the four feedback banners are where that is most visible** (Editor Sidebar
Kit): **sky** for information · **mint** for success · **marigold** for a notice that never blocks a
deploy · **danger** for an error, in a serious voice with no wit in it. A user should be able to
tell what kind of thing happened before reading the sentence.

**Dark surfaces appear in the app in exactly two places, and both are deliberate.** Inside the
canvas when previewing dark mode, and on the **template-surface canvases** — the Paywall editor
draws its chrome in `{colors.ink-deep}` rather than paper, which is how a canvas that is not a page
announces itself (`C Post Body.dc.html` C3a). Everywhere else app chrome is light. There is no app
dark mode in v1.

**The three canvas pills are ink.** The design counter, the content-source pill and the Pro mark
float over the user's site, so they are ink fills rather than surface cards — a white card over a
white page disappears. **Two things over the canvas are not pills and are not ink:** P0-1's inline
text toolbar and its lock pill are surface cards with the hairline border and the `md` shadow, as
`P0-1 Inline Text Toolbar.dc.html` draws them (Story 5.3) — the toolbar is a control the user presses,
and the lock pill is its plain-text counterpart in the same place.

---

## Typography

**Display and headings: Bricolage Grotesque**, 28–72px, tracking tightened as it grows. **UI and
body: Inter** — 13px dense, 14px default, 16px body. **Mono: JetBrains Mono**, and it has a job
rather than a mood: URLs, version chips, YAML, API keys, keyboard chips (its line numbers in `{colors.ink-soft-aa}`, never faint — S9, 2026-09-04), and **every number that
must not shift width as it changes** — the design counter reads "7 of 18" in mono so the 7 does not
jump when it becomes 17, and the stepper's value uses tabular figures for the same reason.

Scale: **12 · 13 · 14 · 16 · 20 · 24 · 32 · 44 · 60 · 72** for display and body. **The app frames
also set UI text at half steps — 9 · 9.5 · 10 · 10.5 · 11 · 11.5 · 12.5 · 13.5 · 15** — and use
them heavily: counted across the S, B, C and P0 frames and the Editor Sidebar Kit on 2026-09-03,
12.5px and 11.5px are the third and fourth most common sizes after 12 and 13, and the export's own
buttons are 13.5 / 12.5 / 14 (B13a, S12, S1a). **A story reads the size off the frame and never
rounds it to the nearest listed step** (F-111). Weights: Inter 400/500/600, Bricolage 500–800.

Three sidebar roles are fixed and appear on every panel (Editor Sidebar Kit):

- **Panel label** — 13px / 600 / 0.04em, uppercase, `{colors.ink-soft}`.
- **Control label** — 12px / 500.
- **Helper caption** — 11px, one line of guidance under a control. **Never jargon.** This is the
  line that carries a greyed control's reason, so it is a designed slot, not a tooltip.

Georgia and the other serifs that appear in the frames belong to the **user's site**, not to
Inflozo — they are the fixture publication wearing a Style Pack, and they never style app chrome.
**One exception, and the export is why** (R-74): the inline toolbar's **B, I and U are Georgia
letterforms**, as P0-1 draws them, so they read as text marks rather than as app icons. It is the one
place a serif styles Inflozo's own chrome, and it is named here so it stays one.

---

## Layout & Spacing

**A 4px grid.** Panel padding 16 or 20. App gutters 24; marketing gutters open up to 120. Hairlines,
not heavy borders — a 1px `{colors.line}` rule does the work a 2px border would do elsewhere.

**The editor is one shape and it does not fold** (FR-D1): a slim top bar, a collapsible left Layers
panel, the centre canvas, and the right Controls sidebar at **280–320px**. Every control in the kit
is drawn to fit that width, which is why the vocabulary has no free-form inputs in it.

**Three breakpoints for Inflozo's own surfaces: 1440 · 834 · 390.** They are the same three numbers
the generated sites use, and that is a convenience rather than a shared system — `R Responsive
System.dc.html` describes the *sites*, not this app.

**On a phone — a coarse pointer whose shorter side is under 500px, decided once as a project opens — the editor is
not offered** *(ruling R-76, owner, 2026-09-03, refined by step 5's stress test; its width amended from 1024 to 834 by
R-87, owner, 2026-09-04, and to the short side by R-201, owner, 2026-09-27, because 834 sent most tablets held upright
to the notice — every other touch screen gets the editor as D8a draws it)*. **It is a device test, not a width test:** a desktop at 200%
browser zoom presents roughly a 720px viewport and keeps the editor, because browser zoom is the
reader's accessibility setting and is not the canvas scale FR-D14 refuses. Sign In, the
Dashboard, Deploy history, Sites and Billing are drawn and usable at 390; the editor, the Section
Picker, Style Packs, Deploy, Routes, Assets, Editor Cards and the template surfaces are desktop and
tablet shapes (Assets' library answers 390 too since Story 8.1, 2026-12-08, undrawn and extrapolated). Opening a project below the floor lands on a designed surface that says so and
offers what does work — it is a state, not a broken layout. **All three widths are drawn since
2026-09-04**: the editor at 834 (`D8 Editor Below 1440.dc.html` D8a, touch) and at 720 (D8b, a 1440
display at 200% zoom), the notice at 390 (`D4 Dashboard Sheets and Blocks.dc.html` D4f). **D8's one
rearrangement — the Layers icon rail, the Controls overlay, the bar's cluster in one ⋯ menu — applies on every touch
screen that is not a phone and on a fine pointer below 1280px** (R-202, owner, 2026-09-27); the pointer changes only
the target sizes, 44px on touch (D8a) and 28–32px on a mouse (D8b). See `EXPERIENCE.md` § Responsive & Platform.

---

## Elevation & Depth

**Warm shadows, never grey-blue.** Every shadow is cast in `rgba(28,27,26, …)` — the ink colour at
low alpha — because a neutral-grey shadow on warm paper reads as dirt.

| Level | Value | Where |
|---|---|---|
| `sm` | `0 1px 2px rgba(28,27,26,.06)` | cards at rest, the active segment of a segmented control |
| `md` | `0 4px 16px rgba(28,27,26,.08)` | card hover, popovers, the account and notifications menus |
| `lg` | `0 12px 40px rgba(28,27,26,.14)` | popovers at their heaviest, and the pills that float over the canvas |
| `modal` | `0 12px 40px rgba(28,27,26,.25)` | modals and sheets — `lg`'s geometry at a heavier alpha, which is how the export draws every one of them (D4a, D4b, S12c). Named 2026-09-05 by Story 1.5 |
| hairline inset | `inset 0 0 0 1px rgba(28,27,26,.12)` | a border that must not add to the box's size |
| focus | `0 0 0 2px #C2381F` | **the focus ring, everywhere** — solid coral-text since 2026-09-04; was `0 0 0 2px rgba(255,89,65,.4)` |

Hover on a card is `md` **plus a 1–2px lift**. The lift is what makes it feel physical; the shadow
alone reads as a glow.

**One focus treatment, and it is never removed.** A 2px solid ring in `{colors.coral-text}` — 7.9:1
on paper, past 3:1 on white (WCAG 2.1 1.4.11) — on every focusable thing including inside the canvas
iframe (NFR-5). *Until 2026-09-04 it was coral at 40%, which composited to 1.55:1 on paper and 1.59:1
on white and indicated nothing to anyone who needed it; A7 item 7 replaced it, the Calibration Set
now carries the rule, and D8c and D8e draw it. The 40% wash stays for hover and selection only.* The
tab order crosses that boundary by design, with
its ladder specified in `EXPERIENCE.md` § Accessibility Floor (PRD §7.3 assigns it to the UX pass). A design that runs to a bleed edge inverts it to an
inset offset, because an outward ring is clipped at the viewport (ruling R-70) — that is a section
rule, recorded here so the app never copies it.

---

## Shapes

| Radius | Applies to |
|---|---|
| 8px | inputs, chips, small controls |
| 10px | thumbnails, and the pills that float over the canvas |
| 12px | buttons, cards |
| 16px | panels, modals, sheets |
| 24px | floating pill bars |

The ladder is the aesthetic argument: small things are barely rounded, so they read as precise;
large things are rounded enough to feel soft. Nothing in the app is square and nothing is a capsule
except a pill bar and a badge.

**A section's radius is not this ladder.** Inside the canvas, corners come from the Style Pack's
radius token (Sharp / Soft / Round), and per-card corners are declined (ruling R-64).

---

## Components

Every component below is drawn in `Editor Sidebar Kit.dc.html` or in one of the S / B / C frames.
This section is the visual spec; **the behaviour is `EXPERIENCE.md` § Component Patterns**, and
where a component's behaviour and its look could drift, that file governs the behaviour and this one
governs the look.

**Buttons** — three heights, 44 / 36 / 32. **Primary** is an ink fill. **Coral is reserved for THE
action of a surface** and appears once: Ship it on the deploy wizard, Remix on the remix sheet,
Connect on the connect step. **Secondary** is surface plus a hairline. **Ghost** is text only.
**Danger** is a `{colors.danger-text}` fill under white type (`{colors.danger}` reads at 3.91:1), with an outline variant for the less final of two
destructive choices. A **split button** carries a primary action and a `▾` that opens its menu —
that is the Ship it control, and the `▾` is named "Deploy options" (A7 item 8).

**Inputs** — 8px radius, hairline border, coral caret, placeholder in `{colors.ink-soft-aa}`, and on focus a coral-text border with the ring above. A **mono value**
variant holds keys, URLs and YAML. A **search** variant carries a keyboard hint chip on its right.

**Segmented control** — 2 to 4 segments on a `{colors.paper}` track; the active segment is
`{colors.surface}` plus `sm`. **Named values only, never numbers** (Appendix C). A segment carrying
a dark-mode override shows a **moon badge**. **Pills are for short choices** (the owner's ruling R-114, 2026-09-15):
every value short enough to fit its pill on one line with room either side — the validator measures it in this
type — and a longer choice ("Spans two columns") is a **select** instead.

**Design picker** — a grid of **64×44 wireframe mini-diagrams**, ink lines with a coral highlight on
paper, active gets a coral ring. The strip shows twelve and then a `+N` tile rather than scrolling,
because a scrollbar 44px tall is a worse target than a tile (B1a). Above it, the counter — "7 of
18", mono, under a label reading **Design**, never "Layout".

**Swatch row** — seven colour roles as 24px circles: Background · Surface · Text · Muted · Border ·
Accent · Contrast. Active takes a coral ring. **Never a raw colour picker** — that lives only in the
Style Pack editor.

**Stepper** — `− n +` with tabular numerals. **Toggle** — 36×20, coral when on. **Visibility eye**
— shown and hidden. **Drag grip** — six dots.

**Select rows and menus** — a closed select may carry a mini thumbnail; a font row renders a live
"Aa" in the face itself; a dropdown marks the active row with a check.

**Radio cards** — the selected card takes a coral border and a `{colors.coral-tint}` wash, and each
card carries **one line of consequence, plainly said**. Hover firms up the hairline. Inline radios
inside a list are a 13px circle with a coral dot.

**Badges and chips** — Pro is a marigold-tint pill carrying **✦ and the word Pro**, as the kit and
B10 both draw it; Free is line-bordered and says Free; Live is a mint dot beside the word Live;
version chips are mono; a gscan result reads `0 · 2` in mono.

**Tooltips** — ink fill, white 12px, 6px radius, with a variant that carries a mono keyboard chip.

**Feedback banners** — one icon, one plain sentence, in the four colours above. A banner that
merely TELLS keeps the sentence, with `BannerLink` for a link inside it. **A banner that ASKS FOR AN
ANSWER may carry the Kit's own 32px buttons** — a primary for the way on, a secondary for the way
out — the owner's ruling on his test of story 2.1, for the passkey nudge (2026-09-06).

**Toast** — a bottom-centre pill: icon, message, action.

**Layers rows** — grip, mini-thumbnail, name at the caption size, and a `⋯` as the row's only control (R-126, 2026-09-18: the eye moved into that menu so the name has the width). Four states: rest, hover (the 40% wash), selected
(`{colors.coral-tint}`), and keyboard focus — the solid ring drawn over whichever state the row is
already in, so focused-and-selected reads as both (D8e). The **site-wide group** is drawn exactly as the page group
— heading, right-aligned mono template count, rows — with one hairline under it; the export's white card, drag icon
and footed note were retired by R-126 (the owner's ruling against B7, recorded in `reconcile-designs-decisions.md`).

**Composite cards** — the **quick-controls card** holds three to five most-used controls on a
surface card, and **the settings panel no longer uses it** (R-113, 2026-09-15: every setting sits in the accordion
its role names — Section Settings, Content, Layout, Style, Data — with nothing pinned above them); the **pack cell** shows a glyph in the pack's own heading font, its palette as dots, a
pencil to edit, and a coral ring when active; the **variant thumb** pairs a name with one line.

**Empty panel** — "Nothing selected. Click any section on the canvas — its controls appear here."
Every empty state in the product is designed like this one: a sentence that says what to do, not an
apology.

**Loading** — skeletons matching the shape that is coming, and coral progress bars where a real
byte count exists. Never a spinner. **"The shape that is coming" means the cards of the route being
opened, not of the route beside it**: a skeleton lives with the surface it stands in for, and one
shared with a sibling draws the sibling's cards over yours (the owner's test of Story 3.4, ruling
**R-98**).

**Busy** — a control that has been pressed says what it is doing until the work lands: the label
swaps to the present tense ("Use your brand" → "Taking your brand…"), and the control carries
`aria-disabled` with `aria-busy` rather than `disabled`, so it keeps focus and stays announced
while it is the thing being waited on. There is no busy *colour* and no spinner beside the word —
the label and the cursor are the whole treatment, because the export draws no third state for a
button and inventing one would be a value R-74 never gave us.

**The placeholder menu — read this before building anything with a placeholder in it.** A dynamic
placeholder is a `{word}` a user types into a field that the product replaces at render:
`{page_number}`, `{members}`, and every one added later. **There is exactly one way to reach them,
and it holds for placeholders nobody has thought of yet** (ruling **R-185**, owner, 2026-09-23 —
*"This should be done for all future placeholders and existing ones"*):

- **A small `{}` button beside the field's LABEL**, on every field that accepts any placeholder, and
  **nothing under the field** — no caption, no chip row, no sentence. This **withdraws**
  `P0-1 Inline Text Toolbar.dc.html:174-204`, whose chip row would otherwise repeat under every text
  box in a panel once `{page_number}` became the token every field accepts (R-182).
- **The menu is S4d's and D5b's menu** (R-171), not a new one: the same card at radius 12 with 6px
  padding and `shadow-lg`, the same uppercase heading, the same list scrolling inside the card, and
  rows that are a name at 13/500 over **one line at 11px muted**. It is built from
  `components/editor/bar-menu.tsx`, so Template, View as and this can never drift apart.
- **A row is the placeholder's code, its one-line description under it, and Copy + Insert on the
  right — and the card holds nothing else.** No footer and no explanatory sentence: the line about
  other words in braces, drawn at `P0-1:193`, is withdrawn with the chip row and **appears nowhere in
  the product** (owner, 2026-09-23 — *"It is understood"*).
- **The row's own behaviour, from the owner's test of it** (ruling **R-188**, 2026-09-23). **Copy and
  Insert are minimal Tabler glyphs with no words** — `copy` and `text-plus` — each saying its name on
  hover and to a screen reader, which is what leaves the description room. **Copy answers with a tick**
  (Tabler `check`) **for two seconds and is Copy again.** **Insert closes the menu**, because you press
  it to get back to the words. **The description is never cropped** — it wraps to as many lines as it
  needs, since half a sentence explains nothing and these lines are the whole reason the menu exists.
  **Every row answers the pointer** with `BarMenuRow`'s own hover. The last two live in `PlaceholderRow`
  itself, so the two menus still cannot drift apart.
- **A placeholder with no description cannot ship.** Its one-liner lives beside its declaration in
  `vocabulary.ts`'s `PLACEHOLDERS`, and `validate.ts` refuses a declared placeholder that has none —
  the mechanism that keeps this rule true rather than remembered. Built at Story 5.16a.
- **A placeholder may be offered in some places and not others, and the menu is where that shows.**
  `{page_number}` is offered only while the canvas shows **page 2**, and never in a **site-wide**
  section — a header or footer, which is one object on every page (rulings **R-186**, **R-187**). So
  the `{}` button is **absent** from every field on page 1 but the one that has a token of its own,
  and absent from every field of the header and footer on every page. **Absent, never greyed**
  (UX-DR3). One exported function answers "which placeholders does this field offer, here", and every
  field kind asks it — a rule with two implementations is a rule with one bug.
- **Offering is not accepting.** A customer may type any placeholder into any text field by hand, and
  it is kept and substituted by the same one rule everywhere. The menu restricts what the product
  *proposes*, never what a field may hold; the alternative — a token that printed a number in one
  section and shipped as literal `{page_number}` to a visitor in another — is worse than the hole it
  would avoid.

---

## Do's and Don'ts

**Do**

- Keep one coral action per surface, and let everything else be ink or secondary.
- Use the darker text value of a hue whenever it carries words. Contrast is not negotiable (NFR-5,
  zero axe-core violations, WCAG 2.1 AA).
- Show a **greyed control with its reason** in the helper-caption slot when the control exists here
  but cannot act right now. **Omit it entirely, with the panel saying why, when it could never act
  here.** The two mean different things and a user must be able to tell them apart (Appendix C,
  rulings R-33, R-68, `P0-0 Greyed Control Pattern`).
- Put mono on any number that changes in place.
- Design the empty state. Every surface has one and it is a first-class frame.
- Keep the canvas free of chrome at rest — outlines and name tags arrive on hover and leave on exit.

**Don't**

- Don't put px, hex, rem, percentages, font pickers, custom CSS or class names into a section
  control. They exist only in the Style Pack editor, the Routes Manager and Theme Settings.
- Don't use marigold for anything but Pro and celebration, and never for an error.
- **Don't let a shape carry a signal on its own, any more than a colour may.** A moon badge, a
  hollow-versus-filled dot, a ✦ — each carries its word, or an accessible label where the layout
  genuinely cannot hold one. Same rule, same reason (`EXPERIENCE.md` § Accessibility Floor). Where the
  owner has ruled the word off the screen — View as's not-viewed dot (R-169) and the Template list's
  state marks (R-171), 2026-09-21 — it is still carried, as the mark's hover title and a screen reader's text.
- Don't use coral in a banner's link — that is sky. (A banner that asks for an answer may carry the
  Kit's 32px primary and secondary buttons instead of a link; the owner ruled that for the passkey
  nudge on 2026-09-06. The sky rule still governs anything that is a link.)
- **Don't use the 40% coral wash as a focus ring.** It is hover and selection only; keyboard focus is
  the solid coral-text ring, everywhere (Calibration Set, 2026-09-04).
- **Don't set words in faint ink.** `{colors.ink-faint}` is for rules and dividers; a placeholder, a
  hint or a mono line number takes `{colors.ink-soft-aa}` (Calibration Set, 2026-09-04).
- Don't put wit into a billing, delete or takeover surface. Those stay serious (Appendix H).
- Don't add a second confetti moment. There is exactly one in the product — the first successful
  deploy — and it respects reduced-motion.
- Don't invent a component. If a surface needs something the kit does not have, extrapolate from the
  nearest frame and write a Claude Design prompt (`EXPERIENCE.md` Appendix A) so it is drawn in the
  same project.
- **Don't print a library total anywhere in product copy.** "Hundreds of gorgeous sections" is the
  canonical phrasing. Product *limits* — 10 stored versions on Pro and 3 on Free, 1 project · 1 site
  on Free, 10 MB per upload — are requirements and must be shown (Appendix H, FR-J14).

---

## Motion

Fast and springy, never floaty. Standard **160ms ease-out**. Overlays **200ms**, scale 0.98 → 1 with
a fade. Drag carries a slight spring and a 2° tilt. Hover lifts 1–2px. **Design switching: 180ms
horizontal slide-fade. Style Pack switch: 300ms crossfade** — long enough to see the site change its
mind, which is the moment the product is selling.

**One confetti moment exists**: the first successful deploy, and it respects `prefers-reduced-motion`
(Appendix H). Every motion rule above degrades to no motion under the same query.

---

## Icons & Illustration

**Tabler** — **every Tabler icon, outline and filled**, grouped by Tabler's own categories, with
Outline · Filled · Both deciding which styles the picker shows (ruling R-104, 2026-09-13, widening D1's
curated set); MIT-licensed, and the licence text ships inside the emitted theme (PRD Appendix C,
decision D1). The drawn P0-2 picker's "curated" header and its Social group of nine stand as drawn
(R-74) and are superseded in the build: Tabler's categories replace the drawn chips, and the
nine-platform rule stays with the social-link rows that read Ghost's nine fields. A section's icon is
Tabler's drawing verbatim — stroke 2 on its 24 grid with round caps, or its fill for a filled icon
(`P0 Editor Primitives - Spec.md:228`); the app's own glyphs are the frames' drawings at the frames'
strokes (R-92). *This line said "1.5px stroke at 16 and 20px", the Lucide brief's figure, until Story
4.5 found it disagreeing with the export.* **Icons are drawn inline, once per use**
(ruling R-26) — no sprite file, no icon font: the markup is written where the icon appears, inherits
`currentColor` with no extra rule, costs no request, and survives with everything switched off.

> **Correction, recorded rather than smoothed over.** `claude-design-prompt-2.md` §0.1 names
> **Lucide**. Decision D1 chose **Tabler** afterwards and Appendix C carries it. The later decision
> wins; the prompt is a dated `record` and is not edited. The `Editor Sidebar Kit` names no icon
> library at all, which is `reconcile-designs.md`'s E4 finding and stands.

**Scope, ruled 2026-09-05 (R-92).** Tabler is the **sections'** set — the Icon Picker and every glyph
inside the sites customers build — and its licence ships in the emitted theme for that reason.
**Inflozo's own chrome draws the frames' icons as drawn**: Story 1.3's review compared the app kit's
paths with Tabler's and found them to be Claude Design's own, Feather-like drawings, copied verbatim
under R-74. The owner kept them and ruled the scope; `apps/web/components/kit/icons.tsx` states its
provenance and carries no Tabler notice, which returns with the first Tabler path — in the library.

**Empty states and 404s**: simple ink line drawings with one coral or marigold accent shape — never
corporate blob-people. **Section thumbnails**: abstract wireframe mini-diagrams, ink lines with a
coral highlight on paper.
