# Epic 9 Context: The Shell Block

<!-- Compiled from planning artifacts. Edit freely. Regenerate with compile-epic-context if planning docs change. -->
<!-- HOW THIS FILE GROWS (DW-73, Story 3.9, 2026-09-11): the bullet is the REQUIREMENT and it stays
     one or two sentences. Everything a story settles goes in an INDENTED SUB-BULLET under it, led in
     bold by the story or ruling that decided it. Append a sub-bullet; never lengthen the lead. -->

## Goal

Every site-wide chrome design ships: Headers & Navigation (A1), Announcement Bars (A2) and Footers (A3), each category built against a shared content model of its own. **Not a minimal shell.** Nothing renders on a real Ghost site without a header and a footer, so this epic is the prerequisite for every later gate. It also establishes the parts every later category reuses: nav, drawer, logo, button, link column, social row and inline newsletter form. These are the first designs a customer places for real, and A1's authored logo is the first design field that takes the customer's own image. So the epic also carries the hand tests Epics 7 and 8 proved by machine but could not run live. **Exit:** three owner gates pass, one per category, in turn, each blocking the next. The epic exits when its third gate does, never on a shell-wide sign-off.

## Stories

- Story 9.1: A1 — the content model, the stylesheet and designs #1, #3, #4 and #13
- Story 9.2: A1 — designs #5–8
- Story 9.3: A1 — designs #9–12
- Story 9.4: A1 — designs #2, #14, #15 and #16 (owner gate)
- Story 9.5: A2 — the content model, the stylesheet and designs #1–4
- Story 9.6: A2 — designs #5–8
- Story 9.7: A2 — designs #9–11
- Story 9.8: A2 — designs #12, #14 and #15 (owner gate)
- Story 9.9: A3 — the content model, the stylesheet and designs #1, #3, #4 and #16
- Story 9.10: A3 — designs #5–8
- Story 9.11: A3 — designs #9–12
- Story 9.12: A3 — designs #2, #13, #14 and #15 (owner gate)

## Requirements & Constraints

- **The bar for every design, in every story.**
  - It is built against its category's shared content model, with its own per-design control schema.
  - It collapses by its archetype at 1440 / 834 / 390, with no horizontal overflow.
  - It is token-driven only, works fully with JavaScript off (the server-rendered state is the real one), and passes WCAG 2.1 AA with zero axe violations.
  - It renders in the matrix, compiles into a sample theme passing gscan 0/0, holds a screenshot baseline, and passes the Baseline floor in CSS and JS.
  - It matches its frame and the category's `-0 Category Proof`.
- **Each design declares its facts.** Its structural descriptor tuple has five closed slots, and no two designs in a category share a tuple (`tools/tuple-check.py`). It also declares `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`. `compileTarget` is a refusal, not a hint.
- **A design's behaviour modules are written in the same story.** These are the modules its own *Behaviour module* line names, never `core`. Each takes its edit-safe value from `registry.json`. A story is not done while a declared module lacks its no-JS degradation statement.
- **Every setting sits in the accordion its role names** (`packages/library/control-groups.json`, R-113). Pills are only for short choices (R-114). Every visible word the customer authors is `richtext` with the four marks (DW-179).
- **Sizing and tiers (R-85; R-212).** Each story carries four designs, except a final one that takes the remainder.
  - A category's first story carries its content model, its stylesheet, the two `[Free]` designs and two Pro designs.
  - The Free pair is the owner's pick, from the export's `**[Free] designs:**` line, not #1 and #2. `tools/doc-audit.py` checks it.
  - Every other design is Pro.
- **The owner gate closes each category.** It has two halves, and neither substitutes for the other.
  - **The automated sheet must be green across every design in the category:**
    - deployed to a real Ghost and rendered live;
    - the canvas-vs-real-Ghost comparison, under its stated exclusions;
    - the axe scan, compile CI and the emitted-theme quality gate;
    - the render matrix;
    - the full design ring cycled with `[` and `]`, losing no content prop and no control value (carry, park, default; every design remembers itself, R-205).
  - **Then the owner composes, deploys, views live, exercises the controls and approves.** He also takes the member-state pass as Logged out user, Free member and Paid member (R-222).
- **Compatibility watch (FR-C5; moved from 3.7, DW-87).** On each Ghost release, one broadcast goes to every account on every plan.
  - Normally it confirms that the library was verified against the release, using each design's `ghostCompat`.
  - Where the release affects shipped designs, it names the affected categories and recommends a redeploy. Only that notice may reach email; the routine confirmation stays in-app.
  - It rides Story 3.7's "Reconnect needed" channel. It adds a trigger and a template, and no new mechanism.
- **A compatibility redeploy carries only the fix.** It skips the edit lock, the library-update consent and the lapsed-Pro exit rule. If unshipped edits would ride along, it is an ordinary deploy.
- **A design may cap its Ghost-sourced Count below the global cap, and the panel states why (R-195).** The first story to meet a cap builds how a design declares it.
- **Verification runs on real infrastructure (R-82), on T1 only (R-238).** The cards still say "T1 and T3"; each Ghost 5 half waits for DW-326 (Story 15.7). The owner tests every story on the deployed site (R-80).

## Technical Decisions

- **A design is data (AD-2).** Each design is `packages/library/designs/{category}/{n}/` with `index.html`, `style.css` and `design.json`, plus one `content.json` per category. The registry entry is assembled, never authored, and the path is the design's identity for ever. `docs/section-authoring.md` is the contract.
  - `contentSchema` is the category's union. Carry, park and default work over it.
  - A content prop never crosses a category boundary (R-102).
- **Shell designs are site-wide singletons compiled into `default.hbs` once.** A Ghost list inside one (nav children, post columns, A2's posts source, A3's post and author lists) is a declared query in `dataBindings`, drawn in the Data group. It is never a binding context.
- **Controls (AD-3).** Each control is one closed-valued `data-{name}` on the root.
  - The universal trio (Background role, Vertical spacing, Top divider) is declared once, never per design. A design narrows it by name and gives a reason.
  - A design whose look *is* what lies behind it locks Background role with no value (R-103, A1 #4).
  - Read a narrowing off the drawn panel, never off the spec table (DW-111).
- **Category stylesheets** are plain CSS reading Style Pack custom properties only, outside the app's build and Tailwind.
  - Classes are `{category}-{n}` or start with `{root}__` / `{root}--`.
  - No `!important`, no colour literal, and no mode named anywhere. `darkCapabilities` is derived from the stylesheet and checked.
- **AD-30's `mode-scoped-rule` (DW-195).** It applies to any selector that names `bg` or a design's own `darkOverride` control.
  - That selector is exactly `.<root>[data-<name>="<value>"]`, at the top level, declaring only `--<root>-…` properties.
  - Every value declares the same set, and every other rule reads it.
  - The token block is the only file in a theme that names a mode.
- **Behaviour modules are registry code only (FR-G7).**
  - A design declares one with `data-module="name"`, or `name:N` for a module that runs below a width (R-38). The no-JS line must cover both sides of that width; A2 #15 and A3's footer accordions need it.
  - Each module is written once, in `packages/library/modules/`, by the first story that declares it. Only `core` exists today.
  - A module writes no words of its own (`ctx.t`). A module that is not edit-safe rests at its no-JS state on the canvas (R-174).
- **Search is Ghost's own.** The trigger opens Ghost's native search and nothing else. No design declares a search module or binds ⌘K.
- **`mode-toggle`** is offered only when the project ships both modes.
  - When the owner has pinned the colour scheme, the switch is not drawn and its reason stands in its place.
  - A choice saved under Auto waits; the token block makes the pin win (R-239).
  - With JavaScript off, `prefers-color-scheme` drives Auto.
- **Header menus use Inflozo's own `partials/navigation.hbs` (R-111).** No header builds dropdowns on Ghost's default `{{navigation}}` markup, which the A1 pilot still uses.
  - Record it on T1 first (AD-23).
  - It carries both dropdown sources: children authored in Inflozo, and Ghost's `+`/`-` prefixes.
  - Every dropdown is a native `<details>` that opens without JavaScript, and the current page is marked from Ghost's `current`.
  - Record its classes on an archive's page 2 too (`nav-current-parent`). The shim's `navigationItems` draws exactly those classes (DW-231).
- **The build decides the page (AD-37, R-8, R-19).** A placed design is the design that renders. A1 #4's "is there a loadable image below?" is a new below-facing `ADJACENCY_NEEDS` value, answered by the compiler from the placement list (DW-110).
- **Untrusted values are parsed and rebuilt, never interpolated (AD-36).** Use `safeUrl`, `safeCssColor` and the attribute allowlist. Any new sink gets the paired test: the attack is inert *and* the legitimate case works.
- **The core is pure (AD-1).** No `Intl` and no host locale. A written-out date (A1 #3) is one rule both emitters share, with the site's locale and timezone handed in (DW-106).
- **Images.** An `image` prop stores an asset id, resolved only through the render input's assets. Image focus is P0·9's: a compiler hint, never an inline style (R-51).
- **`a1/1` is a provisional pilot (AD-35).** Story 9.1 re-authors it, and its snapshot changes once under the mass-rebaseline rule.
- **A library change is a numbered release (`CHANGELOG.json`).** A control or a value leaves only through a `migrations` map. A compatibility fix is a release of its own.
- **Social rows read Ghost's social `@site` keys from 6.36.0** (DW-123), not the 6.38.0 the A1 spec names.
- **Member swaps are server-side `{{#if @member}}`.** A1 carries no section-level member visibility; each action has its own per-state editor (P0·4).

## UX & Interaction Patterns

- **Frames.** Each design's frame is `A1-<n>`, `A2-<n>` or `A3-<n> <Name>.dc.html`, plus each category's `-0 Category Proof`. Reuse the editor primitives by name, never redrawn: P0-0 (greyed control), P0-1 (inline toolbar), P0-2 (icon slot), P0-3 (item lists), P0-4 (member action editor), P0-5 (the Data group), P0-6 (state switcher) and P0-9 (image focus). Ghost-owned text shows the plain-text lock pill.
- **Site-wide singletons.**
  - Every template's Layers shows them in the Site-wide group with a template count.
  - They cannot be duplicated. Deleting or hiding one confirms that it affects every template.
  - The Section Picker offers them on every canvas.
  - Placing a second design from the same category replaces the first as one edit, so ⌘Z restores it.
  - Picker cards carry the Kit's Globe (R-152).
- **Icons (R-121, DW-115).**
  - Any button takes an icon before or after its words, always Small and in the label's colour.
  - Clicking an icon slot on the canvas, filled or empty, opens Story 4.5's Icon Picker anchored to it.
  - An empty slot is dashed only while its section is selected.
  - Icons are Tabler (R-104), drawn inline.
- **Ghost's own surfaces.** The canvas draws Ghost's announcement strip at the top and Portal's button bottom-right (DW-276).
- **Layers pictures.** Each category's first story adds its Layers picture, extrapolated from S4 and D8. A2's nearest is B7's glyph (DW-281).
- **Greyed and absent controls.**
  - A switched-off control is greyed with its reason (R-33).
  - A control the design can never use is absent, with a note (R-68).
  - Under a pin, the dark-mode switch is the one control not drawn.
  - A list keeps Remove active at its floor and answers with the floor's sentence.
- **Wording.** One name per concept (R-170). Every owner question takes R-83's shape.

## Cross-Story Dependencies

- **Order (R-85).** Stories open in order, each only after the previous one is done.
  - A category's run opens only once `tools/inventory-gen.py --check` prints "current".
  - A1 is the calibration point: if 9.1 overruns, resize the *later* stories and say so on the board.
- **What 9.1 leaves 9.2–9.4.**
  - A1's content model, including the authored `logo` and `logoLight` (DW-150, R-195);
  - the stylesheet, the navigation partial and the modules it writes;
  - the icon-slot work;
  - the compatibility watch, the one piece that moves to 9.4 if 9.1 overruns.
  - **Hand tests moved into 9.1, word for word (R-195).** Each runs on a 9.1 header that prints its authored `logo`, or travels with that header to the story that does:
    - picture promotion (7.10);
    - the first **Redeploy the fix**, with the end-to-end compatibility redeploy (7.27c, R-304). If no real fix exists yet, 9.1's Create asks the owner where it goes;
    - the logo served from inside the theme, and **Too big** stopped in Pre-flight (7.29, R-309);
    - a deleted image's empty spot and the blocked Pre-flight (8.4, R-328);
    - a replaced logo reaching two projects and the live site (8.5, R-331).
  - **9.1 also inherits:**
    - DW-422 (`compileInputOf` over a planted asset);
    - DW-441 (re-check images only on return to the tab);
    - DW-416 (control maps vs bound settings);
    - DW-418 (refuse a Re-activate of a deploy that is not the newest);
    - DW-436 (`color-scheme` on dark pages);
    - DW-214, DW-286 and DW-251 (the ring's settle, remembered overrides, the live tile);
    - DW-305 and DW-328 (asked of the owner at Create);
    - DW-330 (photograph every Background value);
    - the skip link onto `#site-main`.
  - **From 8.2's Review:** hand `/pilots` an image library, and key list items when an image sits in a list.
  - **From 9.1's Create (2026-12-10):** planned as 9.1a, with six questions open for the owner. Q1 recommends a split: 9.1a is the content model, Rail and Centre Nav, the menu partial, the editor pieces and four modules; 9.1b is #3, #4 and R-121's icons; 9.1c is the watch, R-304 and DW-418.
    - Nesting `-` under `+` on the server ran against Ghost 6.58.0's own helpers (`match "~^"`, `lookup ../navigation @number`, `split`/`concat`), so research §2.1 row 29 and the export's D2 are wrong on Ghost 6. `split` is Ghost 6 only, so a Ghost 5 theme prints the flat list. The T1 recording (§100) is the fact.
    - P0·4 draws action labels as plain text, so `ctaLabel` stays `text` and the release contract holds.
    - Ghost's Portal (2.69.339 and 2.72.58) lets a free member upgrade on an invite-only site (Q6).
    - The editor cannot see a colour-scheme pin set in Ghost (DW-442, Story 9.4).
  - **Ruled by the owner, 2026-12-10 (all option 1):**
    - **R-341:** Story 9.1 is split in three, run in order. **9.1a** has the content model, #1 Rail and #13 Centre Nav, the menu, the editor pieces, four modules and the logo hand tests. **9.1b** has #3, #4 and R-121's icons (DW-106, DW-110, DW-115). **9.1c** has the watch (DW-87), R-304's first Redeploy the fix and DW-418. Each criterion moved word for word. A library story that builds no design carries no module line (`tools/doc-audit.py`).
    - **R-342:** one inline head script applies a saved Dark before first paint. It is NFR-2 (3)'s one exception, through `modules.ts`' door.
    - **R-343:** the switch has two states, as drawn. A press that would save the device's own mode forgets the choice instead.
    - **R-344:** a dark override a section only remembers is counted ("1 kept for another design"), and Clear removes it.
    - **R-345:** social icons are the platform's own, from Ghost, in every library design. A1's and A16's content models carry no social prop.
    - **R-346:** A1's Upgrade carries no invite-only line. DW-305, a stranger's paid sign-up, moves to Story 10.14.
  - **Story 9.1a's Dev (2026-12-10) — what later A1 stories reuse:**
    - The menu: `design.json`'s `navigation` and `section-runtime/src/menu.ts` (one description; the compiler's `partials/navigation.hbs`; `CompileInput.ghostMajor`). Executed on Handlebars in `theme-compiler/src/navigation.test.ts`; T1's §100 is `tools/probe/record-navigation-partial.py`'s.
    - The action record (`content.json`'s `actions`, the `switch` prop type, `data-show`) and P0·4's card (`apps/web/components/controls/member-action.tsx`).
    - The control pieces `set`, `cap`, `standing`, `modes` (`docs/section-authoring.md` §2), and the Nav children Data row.
    - The four modules `nav-drawer`, `header-scroll` (the root's own `--scrolled` class past 80 px), `accordion`, `mode-toggle` (key `site-mode`; `MODE_HEAD_SCRIPT` in `modules.ts`).
    - `split` arrives in Ghost 6.5.0 (absent from 5.130.6's and 6.4.0's `core/frontend/helpers/`, read in the npm tarballs), so a Ghost 5 site has no `split` at render and its theme prints the flat list. gscan 4.49.7 refuses `split` in a template (GS005-TPL-ERR, executed) but never lints `partials/navigation.hbs`, which only `{{navigation}}` reaches — so the gate cannot catch a Ghost 6 partial on a Ghost 5 theme, and `ghostMajor` is what keeps it off one.
- **Social glyphs (DW-178).** The owner rules before A1's social rows: do they follow Ghost's platform, or are they picked per row? Story 10.50 builds the same answer.
- **Data group (from 5.19, R-195).**
  - 9.2: #6 uses single-post mode. #7 is the first design with several queries; it names each one (DW-165) and declares its cap.
  - 9.5: the authored-or-Ghost switch and A2's cap.
  - 9.11: A3 #9's cap.
  - Pagination and load-more are Stories 10.112, 10.58 and 10.62.
- **A2.**
  - 9.5: FR-C4's bar seed and the consented switch that turns Ghost's own bar off (DW-66).
  - 9.5: Member visibility's categories (DW-185), and whether a bar may sit below the header (DW-306).
  - 9.6: `countdown`'s singulars (DW-144), and the editor fetching designs it lacks (DW-200).
  - 9.7: Toast's corner (DW-276; A22 #14's half is 10.78's).
  - 9.8: writes image focus's emission rule into AD-3 (DW-107).
- **A3.**
  - 9.9: builds the synthesized A1 #1 Rail + A3 #1 Minimal Line pair, in the editor and the theme together (DW-342). Until then a theme ships only what was placed.
  - 9.9: the footer's credit switch is `projects.credit_enabled`, surfaced in context. It is Pro-gated and locked on for Free with its reason (R-308). A visible A3 footer draws the credit itself, and 7.28's `site-credit` line steps aside. The Create picks one name for Attribution and Credits (R-170).
  - 9.10: `count.posts` (DW-124).
  - 9.12: the all-tags and all-authors routes, emitted only when a linking design is placed, after the owner rules FR-F8 against FR-I5 (R-256).
- **Titles name their designs; sprint keys stay unchanged (R-225).**
- **Later epics.** Epic 10 reuses the shell's parts. Story 13.4 reads the `ghost_compat` rows. DW-357 is Story 15.1's.
