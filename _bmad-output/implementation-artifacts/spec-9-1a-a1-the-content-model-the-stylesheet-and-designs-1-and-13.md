---
title: 'Story 9.1a — A1 Headers: the content model, the stylesheet, and the two free headers, Rail and Centre Nav'
type: 'feature'
created: '2026-12-10'
status: 'done'
owner_test: passed
review_loop_iteration: 1
baseline_commit: '315ea0dffc68e7ba93437aeb5d8b9c01570641d9'
context: ['{project-root}/_bmad-output/implementation-artifacts/epic-9-context.md', '{project-root}/docs/section-authoring.md']
---

## In plain English

You can now put a real header on your site, **Rail** (your logo on the left, the menu beside it) or **Centre Nav** (the menu centred on the page), both free, and swap between them with `[` and `]` without losing anything you set.
Each shows your own uploaded logo (and a second one for dark backgrounds), Ghost's menu with drop-downs you add either in Inflozo or with `+` and `-` in Ghost, Sign in and Subscribe buttons whose words and links you set separately for visitors, free members and paid members, a search button, and, when your project ships both modes, a sun-and-moon button for visitors.
On a phone the menu folds into a drawer, the header can stick to the top and shrink as the page scrolls, and its drop-downs still open on a visitor's browser with JavaScript switched off.

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** the library has one header, the provisional Rail pilot (AD-35). It has Ghost's sealed menu with no drop-downs, the site's own logo only, no drawer, no motion, no search, no visitor dark switch, and fixed English for Sign in, Account and More. No section takes an image a customer uploaded, so the four hand tests moved here from Stories 7.10, 7.29, 8.4 and 8.5 (R-195) cannot run anywhere.

**Approach:** author A1's shared content model once. Re-author Rail and build Centre Nav against it, both on Inflozo's own `partials/navigation.hbs` (R-111), recorded on T1 first. Build the editor pieces A1 is the first to need:
- P0·4's member-aware action cards, behind P0·4a's Actions toggles;
- a capped stepper with Fit to width;
- the standing Search control;
- a Dark mode toggle row that the project's mode decides;
- nested item lists for drop-down children;
- the Nav children row in the Data group.

Write the four behaviour modules the two designs declare beside them. Ship the whole as one library release.

**Story 9.1a (R-341).** The owner split Story 9.1 in three on 2026-12-10. #3 Stacked Masthead, #4 Overlay and R-121's icons belong to Story 9.1b. The compatibility watch (FR-C5, DW-87), the first Redeploy the fix (R-304) and DW-418 belong to Story 9.1c. All six questions are ruled (R-341 … R-346); nothing is open.

## Boundaries & Constraints

**Always:**
- **The frames are the authority (R-74).** Rail is `A1-1 Rail.dc.html` and Centre Nav is `A1-13 Centre Nav.dc.html`, both checked against `A1-0 Category Proof.dc.html` (tokenisation proof, stress frame, roster, field list).
  - The panel pieces are P0's, mounted by name and never redrawn: `P0-3 Item List Controls`, `P0-4 Member Action Editor` with P0·4a's group, `P0-0 Greyed Control Pattern` and `P0-5 Populate From Panel` (the Data group), all inside `Editor Sidebar Kit.dc.html`.
  - Read a narrowing off the drawn panel, never off the spec table (DW-111).
  - Measurements come from A1 spec §0's shared components: logo lockup, nav item, the 248 px drop-down panel, primary button, ghost action, overflow menu, drawer, search affordance and mode toggle.
- **The menu is Inflozo's own `partials/navigation.hbs` (R-111).** The compiler writes it for every theme that carries an A1 header.
  - It is recorded on T1 before anything is built on it (AD-23; T1 only, R-238). The Ghost 5 half is DW-326's, at Story 15.7.
  - It nests both §0·5 sources on the server, and every drop-down is a native `<details>` that opens with no script. The two sources are children authored in Inflozo, and Ghost's `+`/`-` prefixes.
  - **Executed at this Create** against Ghost 6.58.0's own `foreach`, `match` (`~^`), `split` and `concat` helpers, on Handlebars 4.7.9. The look-ahead is `(lookup ../navigation @number)`; the control without it gives different output (Design Notes).
  - So research §2.1 row 29's claim that "Handlebars cannot strip a +/−/| label prefix server-side" is false on Ghost 6, and the export's JavaScript-only ruling (D2) rested on it. The T1 recording is what turns it into a fact.
  - `split` is in gscan's v6 spec only. A theme compiled for a Ghost 5 site (`reads.major`) carries no `split`. There the prefix source prints Ghost's flat list as it stands, which is the export's own sentence for that case (§0·5), and the panel's Nav children row says so on a Ghost 5 site.
- **Current page and parent classes.** The current page comes from Ghost's `current`. `nav-current-parent` is computed exactly as Ghost's `_urlParentMatch` computes it, quirk included: it compares only the item's last path part. Record it on an archive's page 2 on T1. The shim's `navigationItems` draws exactly the partial's classes (DW-231).
- **The canvas draws what the theme ships.** Both emitters render the menu from one description, held by `agreement.test.ts`. The canvas never runs Ghost.
- **The four modules** — `nav-drawer`, `header-scroll`, `accordion` and `mode-toggle` — are written in `packages/library/modules/` the way core's are (`docs/section-authoring.md` § Behaviour modules):
  - one exported function each;
  - edit-safe and `movesByItself` as `registry.json` says;
  - no words of their own (`ctx.t`);
  - each with its no-JS line quoted from research §7;
  - each imported into `apps/web/lib/behaviours.ts`' `FILES`;
  - each with its own `*.test.mjs`.
  A design is not done while a module it declares lacks its no-JS statement.
- **Stylesheets.** Every rule uses tokens only, is root-scoped (`a1-1__…`, `a1-13__…`), meets AD-30's `mode-scoped-rule` (DW-195), and meets FR-G8's floor. Motion is 160 ms ease-out, and none plays under reduced motion.
- **A1 #1 keeps every promise release 1 made (`contract.ts`):**
  - every control and value it offered lands through its `migrations` map;
  - its `bg` narrowing only grows;
  - `compileTarget` and `bindingContext` lose nothing;
  - every content prop keeps its type.

  `ctaLabel` stays `text`. P0·4 draws every action label plain ("the P0·1 toolbar never appears on action labels"), which is the narrowing DW-179's rule allows. A custom setting bound to a control that the map renames or drops is carried through the map where the settings are read (DW-416).
- **Words (R-170).** "Sign in", "Account", "Subscribe", "Upgrade" and "More" are `text` props whose defaults are the catalog's: `member.signin_cta`, `member.account`, `member.signup_cta`, `member.upgrade` and `nav.more`. The three not yet marked `prop` are marked here, in the release's strings unit. "Skip to content", "Dark mode", the drawer's group labels and its search line are catalog strings (§0·7).
- **R-98.** Any control this story adds that starts server work uses `Submit`'s `busy` or `useSubmitting`. `busy.test.ts` walks the tree.
- **R-82.** Review runs on production and T1. Every T1 write is asked of the owner in that session and run in the main session, never through a subagent.

**Ask First:**
- a new package;
- a migration (none is planned, so this story has no Schema phase);
- a new module name, or retiring `nav-transform`;
- any change to a frame's control list beyond what the questions rule;
- reading Ghost's Admin API from the editor.

**Never:**
- #3 Stacked Masthead, #4 Overlay, a button's icon or the canvas icon slot (Story 9.1b, R-341). The compatibility watch or its email (Story 9.1c, R-341).
- Drop-downs built on Ghost's default `{{navigation}}` markup. A search overlay, results panel, search module or ⌘K binding (R-24). A section-level Member visibility on A1 (§0·3).
- Swapping member state in the browser. Every per-audience action is a server-side `{{#if @member…}}` (P0·4).
- Presenting a state only a script reaches as the real one. With no script the header is its resting bar, drop-downs are `<details>`, and the drawer is a stacked list.
- Editing the export. Hand-editing a snapshot, a baseline or a generated board. Running anything against T3.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|---|---|---|---|
| Authored children | Ghost nav is Home · Field Notes · About · Archive. Under About, an Inflozo child Team → `/team/` (description "Who writes here") with a grandchild Alumni → `/alumni/` | About carries a caret. Its `<details>` opens a 248 px panel showing Team, with Alumni indented under it against a hairline. Canvas and theme give the same markup | A child's parent is keyed by the Ghost item's URL. If the parent leaves Ghost's navigation, its children stay stored but are not drawn, and the panel names them: "About is no longer in your Ghost navigation, so its 1 child is not shown." |
| Ghost prefixes | Nav children: From Ghost navigation. Ghost holds `Home · +Topics · -Craft · -Tooling · About` | Topics is a drop-down holding Craft and Tooling, with the prefixes gone. The panel lists the rows read-only (`+ parent`, `- child`) under one "Edit navigation in Ghost" row, never an Add button | A `-` run with no `+` before it hangs under the item before it, as if that item were a `+`. A theme for a Ghost 5 site prints the flat list as it stands (§0·5), and the row says so |
| More | 7 Ghost items, Nav items before More set to 4 | Four in the bar, and More (`moreLabel`) holding three. With 4 items or fewer, More is absent | The stepper runs from 3 to the design's cap, with the cap's reason. Fit to width on greys the stepper, with its reason (P0·0) |
| Empty nav | Ghost navigation empty | Rail: logo and actions at full height, hairline kept. Centre Nav: centre column removed; logo left, actions right | N/A |
| Actions | Sign in On, Subscribe On. Subscribe's Free member state: Show on, "Upgrade" → `account/plans` | Logged out: Sign in → `signin`, Subscribe → `signup`. Free member: Account → `account`, Upgrade → `account/plans`. Paid member: Account. All rendered on the server | Both off is the old None, and siblings close up. Members off in Ghost: each card collapses to one Label + Link with its sentence (P0·4). Self-signup off: Sign in and Subscribe do not render, and Account still does (`a1/1`'s fix) |
| Logo | Content → Logo → an uploaded `harbour.jpg` | The canvas draws it at the lockup's height. The theme ships it under `assets/images/` (7.29) | No logo set: Ghost's `@site.logo`, then the wordmark as text, never a broken image. Image deleted: the slot reads "No image" and Pre-flight blocks (8.4). On a dark ground: `logoLight` where set, else the site's Dark logo (7.11's stamp) |
| Search | Search: Icon · Button · Bar · Off | Each form opens Ghost's own search (`data-ghost-search`). Off leaves no gap | With no script the trigger renders and does nothing (§0·4) |
| Dark switch | Project is Light + Dark; Dark mode toggle On | A 38 px button beside search, `aria-pressed`, named "Dark mode", plus a switch row in the drawer, kept in sync. A saved choice applies before the page is drawn (R-342). A press that would save the mode the device already shows forgets the choice instead (R-343) | Light only project: the row is absent, not greyed. On a page whose body carries `scheme-light` or `scheme-dark`, the module draws nothing and keeps a saved choice (R-239). No script: `prefers-color-scheme` drives Auto |
| Scroll | On scroll: Shrink | It sticks. Past 80 px the bar goes 76 → 56, the wordmark 19 → 16, the hairline becomes a shadow, and Sign in drops | While editing: the resting bar (not edit-safe, R-174). No script: the resting bar, still sticky. Reduced motion: the same states, changed instantly with nothing transitioning (R-347, owner, 2026-12-10) |
| Phone | 390 wide | The nav moves to the drawer: focus trapped, page inert, focus returned to the toggle. Subscribe stays in the bar, using `ctaLabelShort` if set | No script: the items stack under the wordmark, with no hamburger |
| Ring | Rail selected; press `]` | Centre Nav, with every content prop and control value carried, parked or defaulted (FR-D17/D19, R-205), fading in over 180 ms (DW-214) | `[` returns to Rail exactly as it was |
| Home | The home page | The wordmark is the page's `<h1>`; on every other page it is a link, never a heading. The skip link is first in focus order and lands on `#site-main` | N/A |

</frozen-after-approval>

## Code Map

**The designs and the contract**
- `packages/library/designs/a1/content.json` — the category union. Today it has four props (`signInUrl`, `accountUrl`, `ctaUrl` and `ctaLabel` with catalog `member.signup_cta`). It becomes A1's whole authored field list (A1 spec §18).
- `packages/library/designs/a1/1/` — the provisional pilot (`"provisional": true`).
  - `index.html:10,13` uses `data-helper="navigation"` twice.
  - The Account/asks wrapper at `:17-22` hard-codes per-state anchors.
  - `style.css` carries the `ponytail` note about Shrink.
  - It is re-authored here and the flag drops.
- `packages/library/designs/a1/13/` — new (Centre Nav).
- `packages/library/src/vocabulary.ts`:
  - `CONTROL_TYPES` `:217` (segmented · stepper · toggle · named-select · swatch-row) and the control cap `:318,:341`;
  - `PROP_TYPES` `:283`;
  - `PORTAL_ACTIONS` `:387`, with `account/plans` = Upgrade;
  - `GHOST_OWN_PARTIALS` `:127`, which lists `navigation` and makes `data-partial` refuse it (`:840`);
  - `data-ghost-search` `:1008`.
- `packages/library/src/registry.ts` — `ControlDef` and `disabledBy` `:31`, the universal narrowing reason `:40`, `AbsentNote` `:44`, `Link` `:50`, `DataBinding` `~:107`, `provisional` `:161,203,268`.
- `packages/library/src/validate.ts`:
  - `disabledBy` `:712-756`;
  - the refusal of a control in group `data` `:685` (the twin is in `tools/check-snapshots.mjs:297`);
  - `ghostCompat` `:822-829`;
  - descriptor slots present `:835` (no cross-design uniqueness);
  - `mode-scoped-rule` `:1010,1176,1225`.
- `packages/library/src/contract.ts` — the rules `:4-18`, prop type kept `:98`, `migratePair` `:37`, `migrateDoc` `:170`. `tools/check-library-release.mjs` runs it.
- `packages/library/CHANGELOG.json` — `a1` and `a1/1` sit in release 1. This story adds the next release, with `modules`, `strings` and `a1` units and a `schema migration` entry if a map changes.
- `packages/library/control-groups.json` — `:16` already files "Fit to width"; `:21` files "Nav children" under data. `check-snapshots.mjs:293-299` requires every new label to be filed here.
- `packages/library/strings/catalog.json`:
  - `member.signup_cta` `:51` and `member.upgrade` `:72` are already marked `prop`;
  - `member.signin_cta` `:53`, `member.account` `:69` and `nav.more` `:143` are not;
  - `nav.menu` `:141`, `nav.close` `:142` and `a11y.*` `:145-150` exist;
  - there are no keys yet for "Dark mode", the drawer's group labels, or the drawer search line.
- `packages/library/modules/` — `core.js` is the only module (its shape: `:6-12`, `:34-59`, `:112-139`). `registry.json` names the four modules. `core.test.mjs` is the test pattern; `run-verify-core.py` is its Chromium twin.
- `packages/library/src/modules.ts` — `bundle` `:127-152`, the shape check `:419-432`, `checkThemeJs` `:244-312`, and the inline-script door `:318-324`, which R-342 opens for `mode-toggle`'s head script alone.

**The runtime and the compiler**
- `packages/section-runtime/src/core.ts`:
  - `data-helper` navigation `:1086-1110` (theme `{{navigation}}`; canvas `<ul class="nav">`);
  - `RENDERED_DIRECTIVES` `:441`;
  - nested `data-items` refused `:1581-1593`;
  - `data-members` `:1787`;
  - the site-logo stamp `:1039`.
- `packages/section-runtime/src/controls.ts`:
  - disabledBy grey `:128-133`;
  - `DataControl` `:234` and `DataRow` `:240-265`;
  - `darkOverridesInForce` `:288`;
  - `dataRows` `:427-500`, `:565`, `:695`.
- `packages/section-runtime/src/doc-edit.ts` — the clear walk `:167-176`, `holdsDarkOverride` `:190` and `darkOverrideCount` `:198` (DW-286, R-344).
- `packages/section-runtime/src/tokens.ts` — `MODE_SELECTORS` `:434`, `SITE_LOGO_ATTR` `:449`, and `packTokensCss` `:474`, where DW-436's `color-scheme` goes beside the tokens.
- `packages/section-runtime/src/custom-settings.ts` — `color_scheme` and `SCHEME_START` `:41-71`; `bound_to` `:289` and the lookups at `:383,:395` (DW-416).
- `packages/ghost-shim/src/index.ts` — `navigationItems` `:478-518` computes `current` alone (DW-231).
- `packages/theme-compiler/src/compile.ts`:
  - section partials `:1250-1266`;
  - root partials and registration `:520-527`, `:1236-1244`;
  - `pictureBytes` `:159,232,1465`;
  - the token block `:1111`;
  - the scheme class `:1367`.

**The app**
- `apps/web/components/controls/sidebar.tsx`:
  - the control rows `:261-312` (a stepper's bounds are only `values`' ends);
  - the image field `:417-418`;
  - the Data group `:583`;
  - Clear dark overrides and "Nothing to clear" `:640-660`.
- `apps/web/components/controls/item-list.tsx` — one level only, keyed `key={i}` `:136`. The Ghost-sourced card was removed in 5.19 (`:33-36`).
- `apps/web/components/controls/data-group.tsx` `:107-168`, `link-picker.tsx` and `image-picker.tsx` `:52`.
- `apps/web/app/(app)/app/(authed)/pilots/review.tsx:279-291` — its `<Sidebar>` gets no `images` (Story 8.2's note). `/controls` passes them (`controls/review.tsx:68,76,387`).
- `apps/web/app/(app)/app/(authed)/projects/[id]/(editor)/editor.tsx`:
  - the `look` effect `:4766-4781`, with its `focus` and `visibilitychange` listeners (DW-441);
  - the PAUSED chips `:5147-5161`;
  - `darkEnabled` `:888`.
- `apps/web/app/(app)/app/(authed)/projects/[id]/settings/theme-settings.tsx:745-800` — "{n} sections carry a dark override" and its Clear (DW-286).
- `apps/web/lib/behaviours.ts` — `FILES` `:26` is empty; a missing file gets a no-op stand-in.
- `apps/web/lib/paywall.ts` — `FACTS` `:85-99`; its comment names DW-305, now Story 10.14's (R-346).
- `apps/web/server/deploy/project-input.ts`:
  - `pictureIdsIn` `:97`, `readPictures` `:140`, `tooBig` `:175`;
  - `compileInputOf` `:314`, with `reads.major` `:419`.
  
  DW-422's test lives in `apps/web/deploy-input.test.ts`.

**The checks and the walks**
- `tools/tuple-check.py` reads the export only, so library descriptors need their own check.
- The render matrix: `tools/matrix/cases.mjs:131,160-190`, with `onContrast` and DW-330.
- Baselines: `packages/library/baselines/a1/…` (`docs/render-matrix.md:133-154`).
- Fidelity: `tools/fidelity/cases.mjs:23-40` and `approved.json`.
- The keyboard gate: `tools/keyboard/journey.spec.mjs` names `a1/1` ten times.
- The editor walk: `tools/probe/run-verify-editor.cjs`, last step 134; its plant pattern is at `:50`.
- Other walks: `run-verify-pilots.cjs` and `run-verify-live-content.cjs` (DW-251).

## Tasks & Acceptance

**Execution:**
- [x] `tools/probe/record-navigation-partial.py` (new; it gets a catalogue row in `tools/doc-audit.py`) — on the owner's in-session go:
  - upload a probe theme carrying a `partials/navigation.hbs` that nests authored children and Ghost's `+`/`-` prefixes, with `current` and `nav-current-parent`;
  - set T1's navigation to a prefixed list;
  - read Home, a post, a tag page and a tag's page 2, each behind its control (the default partial's flat markup);
  - put T1's navigation and theme back and read them back;
  - write MEASUREMENTS §100.
  
  This is the fact everything below is built on (R-111, AD-23).
- [x] `packages/library/src/vocabulary.ts`, `registry.ts`, `validate.ts` — add the declaration pieces A1 needs, each refused when malformed and each documented in `docs/section-authoring.md`:
  - the compiler's own `navigation` partial (a design still never authors `data-partial="navigation"`);
  - a labelled group of toggles, where both off is None;
  - a stepper's cap with its reason;
  - Fit to width through `disabledBy`;
  - a standing control outside the cap (Search);
  - a control offered only on a Light + Dark project, absent otherwise;
  - a non-`{{#get}}` Data row (Nav children: Authored · From Ghost navigation);
  - per-audience action records (P0·4: Show · Label · Link for Logged out · Free · Paid);
  - authored children keyed to a Ghost item's URL, two levels deep.
- [x] `packages/section-runtime/src/` (core, controls, marks) and `packages/ghost-shim/src/index.ts` — make both emitters render one menu description:
  - the canvas draws the partial's markup, the theme invokes the partial;
  - the per-audience actions are server-side member blocks;
  - nested children are allowed under the menu alone;
  - the shim's classes include `nav-current-parent` as recorded.
  
  `agreement.test.ts` and `ad36.test.ts` gain the cases, including a label carrying markup inert in both emitters and an authored child URL through `safeUrl`.
- [x] `packages/theme-compiler/src/compile.ts` — write `partials/navigation.hbs` for a theme with an A1 header:
  - the authored children are compiled in, keyed by their parent's URL;
  - the `+`/`-` source is nested with `match`/`lookup`/`split`/`concat` on Ghost 6 and printed flat on Ghost 5 (`reads.major`);
  - gscan stays 0 · 0 on both specs (`pnpm themes`).
- [x] `packages/library/modules/{nav-drawer,header-scroll,accordion,mode-toggle}.js` and `.test.mjs` — the four modules, written to research §2.1/§7 and A1 spec §0, then imported into `apps/web/lib/behaviours.ts`:
  - **`header-scroll`**: Sticky and Shrink fire once at 80 px.
  - **`accordion`**: drives `<details>` with `aria-expanded`, Escape, click-outside and hover intent.
  - **`nav-drawer`**: focus trap, inert page, scroll lock, focus returned to the toggle.
  - **`mode-toggle`**: R-239's rule word for word. R-342's inline head script goes through `modules.ts`' door, for exactly that script, and only on a theme whose header has the switch on. R-343's two states: a press that would save the device's own mode forgets the choice.
- [x] `packages/library/strings/catalog.json` — mark `member.signin_cta`, `member.account` and `nav.more` as `prop`. Add "Dark mode", the drawer's group labels and its search line ("Search {site}"), in every catalog language the file carries.
- [x] `packages/library/designs/a1/content.json` — A1's whole authored field list from spec §18:
  - `logo` and `logoLight` (image);
  - `tagline` and `customDate`, for 9.1b's #3;
  - the per-audience action records, `ctaLabelShort`, `moreLabel`, `menuLabel`/`closeLabel`;
  - the headings 9.2 draws;
  - authored children with `description`;
  - `stripNote`/`stripItems[]`;
  - no social prop: R-345 reads Ghost's social accounts, each with its platform's own glyph.
  
  Every existing prop keeps its type. Ghost-owned lists and the post queries arrive with their designs as `dataBindings`.
- [x] `packages/library/designs/a1/1/` (re-authored) and `packages/library/designs/a1/13/` (new):
  - `index.html`, `style.css` and `design.json` per their frames;
  - each with descriptor, `bindingContext` `["none"]`, `compileTarget` `["default.hbs"]`, `ghostCompat`, derived `darkCapabilities`, and `previewSeed`;
  - `a1/1` gets its `migrations` map for any control renamed or re-valued since release 1, and `"provisional"` drops.
- [x] `apps/web/components/controls/` — the panel pieces, as P0 draws them:
  - the member action card (new);
  - the Actions group;
  - the capped stepper with Fit to width;
  - Search;
  - the Dark mode row (absent on a Light only project);
  - the nested item list (P0·3, two levels, Remove never greyed, the floor sentence "A dropdown needs at least one child. Remove the parent instead, or point it at a page.");
  - the Ghost-sourced read-only card with "Edit navigation in Ghost";
  - the Data group's Nav children row.
  
  Also: `/pilots`' `<Sidebar>` gets the image library, as `/controls` has.
- [x] `apps/web/…/(editor)/editor.tsx` — the image look runs once per return to the tab or window, never when focus moves between the canvas and the panel (DW-441).
- [x] `packages/section-runtime/src/tokens.ts` — a dark page declares `color-scheme: dark` beside the tokens, a light one `light`, on canvas and theme alike (DW-436).
- [x] `packages/section-runtime/src/custom-settings.ts` (+ `contract.ts`) — carry `bound_to.controlKey` through the design's map wherever custom settings are read (DW-416), with a red-first test.
- [x] `apps/web/components/controls/sidebar.tsx`, `theme-settings.tsx`, `doc-edit.ts` — R-344 (DW-286): count every section holding a dark override, live or remembered (`holdsDarkOverride`); D6a reads "1 section carries a dark override (1 kept for another design)"; both Clears are offered whenever the count is above zero and empty every record's dark map; a control row's moon still marks only what is in force.
- [x] `apps/web/lib/paywall.ts` — R-346 (DW-305): `FACTS` is unchanged, and the comment names Story 10.14 and Portal's evidence. Done at the Create's Record.
- [x] `apps/web/deploy-input.test.ts` — DW-422's `compileInputOf` test over Story 9.1's logo header, each assertion red under its planted reversion.
- [x] `tools/matrix/cases.mjs` — one case per Background value each design offers (DW-330).
  - `a1/13` gets its first baselines with `--update`.
  - `a1/1`'s re-baseline is its own baselines-only commit, after the owner's sampled side-by-side approval (`docs/render-matrix.md` § The rebaseline rule).
  - `tools/fidelity/approved.json` gains only what the owner approves.
- [x] `tools/check-snapshots.mjs` — snapshots for `a1/1` and `a1/13` (`--update`). Add a library check that each design's `descriptor` equals the export's tuple and that no two designs in a category share one.
- [x] `tools/keyboard/journey.spec.mjs` (and `floor.spec.mjs` for pointer rows) — the drawer's trap and return, a drop-down opened and closed by keyboard, the per-audience card's tabs, the stepper and Fit to width, the ring's `[`/`]` with the 180 ms mark. Each behind a control.
- [x] `tools/probe/run-verify-editor.cjs` (new steps from 135), `run-verify-pilots.cjs` and `run-verify-live-content.cjs`:
  - the deployed walk places Rail and Centre Nav, sets every new control, ships to T1, and reads the live page (T1 writes on the owner's go);
  - the live-content walk reads a ring tile under a selected A1 section drawing the linked site's own title and menu. DW-251's "newest post" is no A1 9.1 design's; the tile is the same `SectionPreview` handed the same `live`.
  
  Deploy's plant (Owner's manual test) is a `STEP135_PLANT` cut copy.

  Written and `node --check`ed at Dev; they run at Review on the deployed sha (`## Verification`), because they need the deployment.
- [x] Documents:
  - `docs/section-authoring.md` — the menu partial, the action records, standing controls, the absent-by-mode row, nested children;
  - research §2.1 row 29 — corrected with MEASUREMENTS §100;
  - `epic-9-context.md` — sub-bullets;
  - DW-150, DW-165, DW-178, DW-214, DW-231, DW-251, DW-286, DW-328, DW-330, DW-416, DW-422, DW-436 and DW-441 — each closed with its evidence, or its remaining half given a named owner.

**Acceptance Criteria:**
- **Frames.** Given each design's frame, when Rail and Centre Nav are drawn at 1440, 834 and 390 in light and dark, then each matches its frame: `A1-1 Rail.dc.html` and `A1-13 Centre Nav.dc.html`. Each also matches `A1-0 Category Proof.dc.html`'s tokenisation proof, stress frame and roster, with no horizontal overflow. The panels match P0-3, P0-4, P0-0, P0-5 and the Editor Sidebar Kit (R-74).
- **Free pair.** Given the export's `**[Free] designs:** 1 Rail · 13 Centre Nav`, when the library is read, then both are `free`, and `tools/doc-audit.py` holds this story to the export (R-212).
- **No script.** Given JavaScript off on a deployed page, when a visitor uses the header, then:
  - every drop-down and More opens as a `<details>`;
  - the nav stacks under the wordmark below 767 px;
  - the bar rests at its height with `position: sticky` intact;
  - the Search trigger and Portal asks render and do nothing.
  
  Each declared module carries its research §7 sentence (`python3 tools/derive-module-reach.py --check`).
- **Accessibility.** Given the axe scan and the keyboard gate, when they run over both designs in every pack and mode, then there are zero violations. There is one `<header>` and one `<nav aria-label>`. The skip link comes first and lands on `#site-main`. The focus ring is a 2 px accent at 2 px offset.
- **Descriptors.** Given the two designs' descriptor tuples, when the library check runs, then each equals the export's §19 row, and no two A1 designs share one.
- **Gates.** Given the release, when `node tools/check-library-release.mjs`, `pnpm themes a1` and the matrix run, then all are green: `a1/1`'s map is total and not live, gscan is 0 · 0 on both specs per design, and every Background value has a case.
- **Busy.** Given any new control that starts work, when it is pressed, then it swaps to its present-tense label and goes `aria-busy` + `aria-disabled` until the work lands (R-98).
- **Owner's test.** Given the deployed story, when the owner runs `## Owner's manual test` on production and T1, then every step shows what it says. That includes the four hand tests moved word for word from Stories 7.10, 7.29, 8.4 and 8.5, and his approval of the ring's 180 ms settle (DW-214).

## Spec Change Log

- **2026-12-10 (Dev) — the Scroll row, renegotiated by the owner (R-347).** The row read "No script, or reduced motion: the resting bar, still sticky", which contradicted the export's A1 spec §0 *Motion* ("the states still change, instantly") and `header-scroll`'s registry row (`animates: false`). Question 7 put it to the owner, who ruled option 1: under reduced motion the header still shrinks, instantly. The row now says so; no script still rests.
- **2026-12-10 (Dev) — the canvas draws Ghost's `+`/`-` menu by the linked site's major.** Writing the I/O audit's checks found the editor's canvas printing a Ghost 6 site's prefixed menu flat while the compiled theme nests it. `lib/canvas.ts` now hands the linked site's major to the menu (`site.major`): Ghost 6 nests, Ghost 5 or an unknown version stays flat, as the theme does.
- **2026-12-10 (Dev) — a departure from the Design Notes' partial.** Ghost's `concat` returns a SafeString, so the note's `{{concat (split …)}}` would print a label's markup unescaped; the shipped partial prints each `split` piece with `{{this}}` (MEASUREMENTS §100 records it rendered on T1). A `+` item with no `-` after it is an empty drop-down; a `-` first item is plain.
- **2026-12-10 (Dev) — the PAUSED chip follows On scroll.** A Static Rail moves nothing, so `header-scroll`'s registry row carries `stillWhen: {"data-on-scroll": "static"}` and the chip and its said line drop there (R-175's sentence would otherwise be false). A routine judgement, not a question.
- **2026-12-10 (Review) — Ghost's `+`/`-` menu nests from Ghost 6.5, not from 6.0.** `split` is absent from the npm tarballs of ghost 6.0.0 and 6.4.0 and present in 6.5.0 (read 2026-12-10), so a 6.0–6.4 site would have shipped a partial calling a helper it lacks. One function, `menuMajor` (`apps/web/lib/connect-rule.ts`), answers the menu's major from the site's version for the deploy and the editor alike: 6.5 and later nest, Ghost 5 and 6.0–6.4 print the flat list and the panel's caption names the version, an unknown version or Ghost 7 prints flat until a release is recorded (DW-445). Where the Boundaries say "`reads.major`", read "the site's version, 6.5 and later".
- **2026-12-10 (Review) — the phone bar and drawer follow the 390 frames.** At ≤767 with scripts on, the closed bar is the logo, Subscribe (`ctaLabelShort` where set) and the menu button; search is a "Search {site}" row after the items for every form, as A1-13's 390 frame draws it, where A1 spec §0 puts Bar's row at the drawer's head (the drawn frame decides, DW-111's rule); Sign in (Account for members) and Subscribe are the drawer's foot, in reading order so focus follows sight (the frames stack Subscribe first; WCAG 2.4.3); the toggle crosses into × and is named "Close menu"; the drawer slides in over 160 ms, at once under reduced motion. Rail's frames draw no search at all, so Rail's drawer is Centre Nav's, the nearest drawn. Every menu item is listed at ≤767, scripts on or off: the phone rule had lost to the fold's specificity. No script is unchanged.
- **2026-12-10 (Review) — the menu partial marks the current page and leaves Ghost's second menu alone.** `aria-current="page"` rides `link_class`'s `nav-current` on both emitters (A1-13's accessibility frame), and the partial prints Ghost's own default markup when `isSecondary` is set — both majors' `navigation` helper runs one template for both menus (`helpers/navigation.js`, read in 6.58.0 and 5.130.6) — so A3's footers find Ghost's secondary menu as it was. Re-recorded on T1 at this Review (MEASUREMENTS §100).
- **2026-12-10 (Review) — routine calls in the panel.** The P0·4 cards keep the titles "Sign in" and "Subscribe" where P0-4's frame says "Ghost action" and "Primary action" (R-170: one name per thing); the Actions group is P0·4a's bordered card; the selected tab carries View as's dot and "Not viewed" while View as shows another visitor. In a read-only editor a card's fold and tabs and a child's opener stay live and only the editing controls are disabled (R-192, EXPERIENCE.md). A drop-down holds eight children ("≤ 8 per parent"), Add greyed at the cap with "A dropdown holds eight links. Remove one to add another.", the pattern of the strip's own sentence.
- **2026-12-10 (Deploy) — the plant links Harbour Notes alone.** The plant written at Dev linked Harbour Notes, Field Notes and Too big all to T1, which
  one-project-per-site refuses (DW-69, `projects_linked_site_id_key`; run 1's 409). Harbour Notes is linked; Field Notes and Too big are not. Too big's Deploy in
  step 15 moves the site on the picker's confirm, and Harbour Notes' Deploy in step 16 moves it back. A routine call, recorded under Verification's Deploy.
- **2026-12-10 (Dev) — the Actions caption is not drawn.** A1-1's frame annotates its Actions group "Each is a P0·4 member-aware card. Both off is the old None…", a builder's note naming a primitive and a retired option; P0-4's own sidebar frame, the authority for the piece, draws the group with no caption.

## Design Notes

**What the split puts where (R-341, ruled 2026-12-10).**

| Part | Carries |
|---|---|
| 9.1a (this spec) | A1's content model and stylesheet convention. #1 Rail and #13 Centre Nav. The menu partial (R-111, DW-150, DW-231). The editor pieces above, with the Nav children Data row (DW-165). The four modules, with DW-328 per R-342 and R-343. The authored logo and `logoLight` (DW-150). The hand tests of 7.10, 7.29, 8.4 and 8.5. DW-214, DW-251, DW-286 (R-344), DW-178 (R-345), DW-330, DW-195, DW-416, DW-422, DW-436, DW-441 |
| Story 9.1b, straight after | #3 Stacked Masthead: `carousel`, `reading-progress`, the written-out date (DW-106; Ghost's `{{date format="dddd, D MMMM"}}` takes `@site.timezone` and `@site.locale`, read in 6.58.0's `date.js:29-63`). #4 Overlay: the below-facing `ADJACENCY_NEEDS` value, answered nowhere today (`core.ts:441,472-477`), so the whole path, compiler and canvas, is built (DW-110). R-121's button icons and canvas icon slot (DW-115) |
| Story 9.1c, after it | FR-C5's watch (DW-87). There is no release detection, no broadcast path and no `ghost_compat` data shape today: `ghost_compat` is in the enum (`20260904120000_complete_schema.sql:674`), and AD-33's cron set is closed. Its Create asks how a release is learned and who presses send. Also R-304's first Redeploy the fix, and DW-418 |

**The menu, as executed at this Create** (a scratch run over `ghost@6.58.0`'s own helper files, not kept; its `<li>` is Ghost's own default `helpers/tpl/navigation.hbs`; the T1 recording is the fact):

```hbs
{{#foreach navigation}}
  {{#match label "~^" "+"}}<li><details><summary>{{concat (split label separator="+") separator="+"}}</summary><ul>
  {{else}}<li class="{{link_class for=(url) class=(concat "nav-" slug)}}"><a href="{{url absolute="true"}}">{{label}}</a></li>{{/match}}
  {{!-- close a group when the NEXT item is not a "-" child: @number is the next item's 0-based index --}}
  {{#with (lookup ../navigation @number)}}{{#match label "~^" "-"}}{{else}}</ul></details></li>{{/match}}{{else}}</ul></details></li>{{/with}}
{{/foreach}}
```

The real partial guards the close so that it runs only inside a group. `split` drops empty pieces, so `-Long--form` prints `Long-form`; record that. Authored children need no look-ahead: the compiler writes each parent's `<details>` behind `{{#match url "=" "/about/"}}`.

**The dark switch's pin, which the editor cannot see (DW-442).** A Light + Dark project starts Ghost's `color_scheme` on Auto (`SCHEME_START`), and a pin is chosen later in Ghost Admin. Nothing in `apps/web` reads it. So the panel draws the row as the frame's Auto state, and the module hides the button on a pinned page (R-239). Drawing the frame's pinned panel state needs the linked site's settings read through the Admin API, which is Ask First. Story 9.4 asks the owner.

**Per-audience actions are content, not controls.** Show, Label and Link per audience are what the customer writes, so they live in `content.json` as action records. The Actions toggles are controls (one attribute each). Both off renders nothing, and the record is kept.

**Sizing.** This is the calibration point the epic names. If 9.1a still overruns its session, the board says so. The later A1 stories reuse every piece built here and keep four designs each.

**Questions, as ruled.** All six were ruled option 1 by the owner on 2026-12-10: R-341 (the split), R-342 (the head script), R-343 (two states that can return to the device), R-344 (remembered overrides counted), R-345 (Ghost's own social glyphs) and R-346 (no line on Upgrade; DW-305 to Story 10.14). The spec already builds each one.

## Verification

**Commands:**
- `pnpm check` — expected: lint, typecheck and every package test green, including:
  - `agreement.test.ts`, `ad36.test.ts` and the modules' `*.test.mjs`;
  - `check-snapshots.mjs` and `check-baseline.mjs` (NFR-2's bundle);
  - `derive-module-reach.py --check`.
- `node tools/check-library-release.mjs` — expected: the new release passes; `a1/1`'s map is total and not live; no prop changed type.
- `python3 tools/doc-audit.py --check` (twice) — expected: green, including `tuple-check.py` and `inventory-gen.py --check`.
- `python3 tools/verify-design-pass.py` — expected: green.
- `pnpm themes a1` (Node 24) — expected: every A1 design's sample theme 0 errors / 0 warnings on both gscan specs.
- `pnpm matrix` with `MATRIX_DESIGNS=a1` — expected: green, including a case per Background value. New `a1/13` baselines; `a1/1` re-baselined only after the owner's sampled approval.
- `pnpm keyboard` — expected: the new journeys pass, each behind its control.
- `pnpm fidelity a1` — on the owner's go (T1 writes). Expected: canvas against real Ghost green under the stated exclusions.

**Real infrastructure (R-82; T1 only, R-238):**
- `tools/probe/record-navigation-partial.py` on T1 (owner's go) — expected: §100 recorded, the control red, and T1 put back.
- The deployed walk (`run-verify-editor.cjs` steps 135+, `T1_WRITES=1`, owner's go) on `app.inflozo.com` — expected: 0 FAIL, with each ship's theme read on `ghost6.inflozo.com`.
- `run-verify-pilots.cjs` and `run-verify-live-content.cjs` on production — expected: 0 FAIL, including the ring tile (DW-251).

**Dev results (2026-12-10), on the tree the Dev commit pushes** (Node 24):
- `pnpm check`: exit 0 — library 332, ghost-shim 47, section-runtime 456, theme-compiler 262, apps/web 1517 passing, 0 failing; the vocabulary sweep's 33 checks pass. Its first run failed one: `dark-image`, a refusal code with no test firing it; `validate.test.ts` now fires it four ways behind a clean control.
- `node tools/check-library-release.mjs`: PASS — the library equals release 3 (29 units, 6 designs). No control map was needed: release 1's controls are all still offered; `a1/1` is no longer provisional.
- `python3 tools/verify-design-pass.py`: every structural check passes. `python3 tools/derive-module-reach.py --check`: PASS.
- `pnpm themes a1`: both designs 0 errors / 0 warnings on gscan 4.49.7 (v5) and 6.4.2 (v6); the heaviest `main.js`, `a1/1`'s, 5621 B gzipped.
- The render matrix: `--update` in the image, then the gate: 686 passed, 0 axe violations, 0 of 504 drawn cases scrolling sideways. A first `--update` showed three layout defects against the frames (the search button over More at 834, the menu button wrapping to a second row at 390, a chevron for the frames' 9 px triangle); fixed, with `headers.spec.mjs`' "9.1a The bar holds together" red under each planted overlap and wrap. Baselines: `a1/1` 90 changed and 2 new, `a1/13` 92 new, 16 new Background cases (`a4/13`, `a17/1`, `a22/1`, `a24/1`, 4 each), `a22/1` two Neon dark photographs one pixel apart (DW-436). The owner approved them (Question 8).
- `pnpm keyboard`, the whole gate, run by the main session on the final tree: 528 passed and 3 failed (49.9 min). None touches a header, and each passed 3 of 3 run alone with `--repeat-each 3`:
  - `assets.spec.mjs` "the search: on Enter, …": `next dev` fetched its own `__nextjs_font/geist-latin.woff2` during the journey's no-request window;
  - `floor.spec.mjs` "7.19 · the Safety net … D1b at 820" and `journey.spec.mjs` "6.3 · Remix where no ring moves": the canvas was not drawn within 5 s, the cold start.
  - The implementation run's own passes: the full gate 528 passed, 1 failed (`floor.spec.mjs` D8a, the same cold start, passed warm), and after the layout fixes `--grep "9\.1a"` 29 passed, 0 failed; R-347's Scroll check 1 of 1.
- `python3 tools/doc-audit.py --check`, twice: PASS.

**Real infrastructure at Dev (R-82; T1 only, R-238).** Supabase, Vercel, Resend and Dodo were not touched at Dev: the story has no migration, and the deployed walks run at Review.
- **T1 `ghost6.inflozo.com` (6.58.0), `tools/probe/record-navigation-partial.py`, on the owner's in-session go** (asked twice: the second ask named the third probe theme). Keys by name: `GHOST6_URL`, `GHOST6_STAFF_ACCESS_TOKEN`, `GHOST6_CONTENT_API_KEY`.
  - Run 1 voided before any write: T1's busiest tag (`craft`) held 9 posts, under the fixed `posts_per_page` of 12. The recorder now reads the tag first and compiles with its count less one.
  - Run 2 uploaded, read and put T1 back (navigation byte for byte, `casper` active, every probe theme deleted), then voided on a byte-for-byte comparison of the authored menu with the canvas. The comparison is node for node since, through one DOM serialiser, and the run keeps its reads (`NAV_DUMP`).
  - Run 3: PASS. The control (Ghost's default partial) printed the flat list with its prefixes on all four pages; AUTHORED and GHOST equalled the canvas on `/`, `/probe-gated-post/`, `/tag/craft/` and `/tag/craft/page/2/`; `nav-current-parent` on the tag's page 2; T1 put back and read back. MEASUREMENTS §100.
- **T1, `pnpm fidelity a1`, on the owner's in-session go:** the planted control caught; `a1/1` 8 compared, `a1/13` 8 compared, 0 failed (1.8 min); T1 wears `casper`, read back. PASS on the first run.
- Read-only before the runs: `GET settings/` (`GHOST6_ADMIN_API_KEY`) and `GET themes/` (`GHOST6_STAFF_ACCESS_TOKEN`): `casper` active, no probe theme installed.

**The I/O matrix, row by row** (every check below ran and passed in the runs above, each behind its control):

| Row / criterion | Clause | Check | Control |
|---|---|---|---|
| Authored children | caret, the 248 px panel, the same markup on both emitters | `packages/theme-compiler/src/navigation.test.ts`; journey "9.1a: a drop-down added from the panel opens by keyboard…"; MEASUREMENTS §100 | the `#` and authored-off cases |
| Authored children (error) | the orphan sentence, by the item's words | `apps/web/controls.test.ts` "9.1a: a child whose Ghost item has left the navigation…" | a child under an item still in the navigation shows no sentence |
| Ghost prefixes | Topics holds Craft and Tooling; rows read-only `+ parent` / `- child` under one "Edit navigation in Ghost"; no Add | journey "9.1a: Nav children from Ghost — …"; §100 on T1 | the authored source first: every item has its Add |
| Ghost prefixes (error) | an orphan `-` run; Ghost 5 prints the flat list and the row says so | `navigation.test.ts`; journey "9.1a: Nav children from Ghost on a Ghost 5 site…" | the Ghost 6 nesting |
| More | 7 at 4 → four in the bar, three in More; 4 or fewer → no More | `headers.spec.mjs` "9.1a More…" | the stylesheet withheld → all 7 in the bar |
| More (error) | the stepper 3 to the cap with its reason; Fit to width greys it | journey "9.1a: Fit to width greys Nav items before More…" | the stepper live first |
| Empty nav | Rail at full height with its hairline; Centre Nav's centre column gone | `headers.spec.mjs` "9.1a Empty nav…" | five items: the nav takes room |
| Actions | Logged out / Free / Paid on the server | journey "9.1a (P0·4): the member action card…"; `agreement.test.ts` "a per-audience action is a server-side member block…"; the matrix's visitor rows | the first tab |
| Actions (error) | members off → one Label + Link with its sentence; self-signup off → no Sign in or Subscribe, Account still | journey "9.1a (P0·4): members off in Ghost…"; `headers.spec.mjs` "9.1a Actions…" | members on → the tabs; self-signup on → both asks |
| Logo | the canvas draws it; none → `@site.logo`, then the wordmark, never a broken image; the theme ships it | `headers.spec.mjs` "9.1a Logo…"; `apps/web/headers-theme.test.ts`; `deploy-input.test.ts` (DW-422) | Ghost's logo set → its picture |
| Logo (error) | deleted → "No image" and Pre-flight blocks; a dark ground → `logoLight`, else the site's Dark logo | `assets.spec.mjs` "an open editor: an image deleted elsewhere…"; `agreement.test.ts` "the authored logo on a dark ground…"; `tokens.test.ts` | — |
| Search | Icon · Button · Bar open Ghost's search; Off leaves no gap; on a phone the drawer's "Search {site}" row after the items, for every form (Review: A1-13's 390 frame) | `headers.spec.mjs` "9.1a Search…", "9.1a Search on a phone", "9.1a The phone bar and drawer are the frames'" | each form leads, the parts packed |
| Dark switch | 38 px, `aria-pressed`, named "Dark mode", the drawer row in sync; R-342 before paint; R-343; R-239 | `headers.spec.mjs` "9.1a Dark switch: On…", "9.1a Dark switch (R-342)…"; `compile.test.ts` "9.1a (R-342)…"; `mode-toggle.test.mjs` | Off → no switch; no head script where the switch is off or the project Light only |
| Dark switch (error) | Light-only → the row absent, and a stored On stamps Off on both emitters (Review); a pinned page draws no switch, bar or drawer (Review: the design's display rule had beaten `[hidden]`); no script → `prefers-color-scheme`; the canvas switch changes neither the editor's mode nor its storage | journey "9.1a: a Light-only project draws no Dark mode toggle row…"; `headers.spec.mjs` "9.1a Dark switch: On…" (the pinned rows); `mode-toggle.test.mjs`; `deploy-input.test.ts` (Light-only stamps Off); `headers.spec.mjs` "9.1a Dark switch, scripts off…"; `floor.spec.mjs` "9.1a: a press on the canvas's Dark mode switch…" | Light + Dark → the row |
| Scroll | sticky; past 80 px 76 → 56 | `headers.spec.mjs` "9.1a Scroll…"; `header-scroll.test.mjs` | — |
| Scroll (error) | while editing, the resting bar; no script, the resting bar, sticky; reduced motion, the shrink at once (R-347); Static carries no PAUSED chip | journey "R-174 · FR-G7(4)…"; `headers.spec.mjs` "9.1a Scroll…"; journey "9.1a: a Static Rail carries no PAUSED chip…" | scripts on → the bar shrinks; Shrink → the chip |
| Phone | the drawer: trap, inert page, focus returned; Subscribe in the bar with `ctaLabelShort`; one row; every item listed past the fold, scripts on or off; Sign in (Account for members) and Subscribe at the drawer's foot; the × named "Close menu" (Review) | journey "9.1a: on a phone in Preview the menu button opens the drawer…"; `nav-drawer.test.mjs`; `headers.spec.mjs` "9.1a Phone…", "9.1a The bar holds together" | 1440 → the full words; a planted wrap |
| Phone (error) | no script → stacked under the wordmark, no hamburger | `headers.spec.mjs` "9.1a Phone…" (`javaScriptEnabled: false`) | scripted 390 → the menu button |
| Ring | `]` Centre Nav with everything carried, the 180 ms settle; `[` back exactly | journey "9.1a (DW-214): `]` on Rail is Centre Nav…" | Rail before |
| Home | `<h1>` on Home, a link elsewhere; the skip link first, landing on `#site-main` | `headers.spec.mjs` "9.1a Home…"; `agreement.test.ts` / `ad36.test.ts` `data-is` cases | Tab without the skip link stays in the header |
| AC No script | every drop-down and More a `<details>`; Search and Portal asks render and do nothing | `headers.spec.mjs` "9.1a No script…" | the page's own inline script would void it |
| AC Accessibility | one `<header>`, one `<nav aria-label>` (drawer open too); the 2 px accent ring at 2 px; axe zero | `headers.spec.mjs` "9.1a Accessibility…"; the render matrix | unfocused → no ring |
| R-344 | both Clears offered when the count > 0, remembered included; they empty every record; the moon only on what is in force | journey "9.1a (R-344)…"; `dark-mode.test.ts`; `doc-edit.test.ts` "darkOverrideTally…" | left alone, `]` restores Surface and its moon |


**Review (2026-12-10), on the tree the Review commit pushes.** Five layers ran: a blind hunter, an edge-case hunter, a verification-gap reviewer, an acceptance auditor against this spec and the export, and a real-infrastructure verifier, read-only on T1. Triage: the patches below, five deferred with named owners (DW-443 to DW-447), two asked and ruled (Questions 9 and 10), and the rest dismissed with reasons. The patches:
- **Bugs a visitor would have met:**
  - the Dark mode switch stayed drawn, dead, on a page whose owner pinned the colour scheme (`.js-enabled`'s `display` beat `[hidden]`), so the module now returns its mount to the no-JS branch;
  - at ≤767 every menu item past the fold vanished, scripts on or off (the phone rule lost to the fold's specificity);
  - Sign in and Account vanished on a phone with scripts on, never reaching the drawer;
  - a Ghost 6.0–6.4 site's "From Ghost navigation" theme called `split`, which arrives in 6.5.0;
  - hover-opened drop-downs closed on the click that followed and could not be dismissed with Escape (WCAG 1.4.13);
  - a click inside an open panel closed it;
  - the drawer's Shift+Tab skipped its last stop, its width query disagreed with the stylesheet's, and Ghost's search opened behind its inert page;
  - the logo could not shrink at ≤767;
  - the caret glyph was read aloud.
- **Frames:** the phone bar and drawer (Spec Change Log), `aria-current="page"`, Centre Nav's Centring caption, the Shrink logo 26 → 22, P0·3's child cap of eight and its range line, P0·4a's bordered Actions card, and P0·4's dot.
- **The editor:**
  - the canvas's in-place restamp now hands `bothModes`;
  - R-344's Clear could offer itself and then do nothing, and the tally misnamed a live override "kept";
  - DW-441 missed a return from inside the canvas's frame and from a tab first opened behind;
  - nested children's open row jumped on Remove, Move or Duplicate, and two items with one URL collided;
  - the Ghost-source list showed roles on a flat site;
  - `logoLight` had no row;
  - the panel offered the site's menu while the canvas drew the sample's;
  - R-192 had disabled the card's fold and tabs;
  - Question 9's sentence.
- **CI's red on the Dev head** (`journey.spec.mjs` "the nested list's Remove…", so 40ca9c1f never deployed): `openMenu`, and the Kit Select's twin, moved focus to the first row a frame late. On a slow machine that frame landed after the journey had focused Remove, so Enter pressed Duplicate. Each opener now leaves focus that is already inside its menu. The journey holds that frame to walk the slow order every time: red before, 5 of 5 after.
- **CI's red on the first Review head** (019028c1, `pnpm keyboard` 546 passed and 1 failed, so it never deployed): the review's own R-344 journey pressed Clear again the moment its confirm closed. The panel, a render behind the Clear just made, still held the key, so it called the editor's Clear, which counted nothing and returned silently: no confirm and no "Nothing to clear". That is the same silent press the review set out to remove, reached by timing. The editor's Clear now answers whether it opened the confirm, and the panel says "Nothing to clear" whenever it did not.
- **Partial:** the menu partial prints Ghost's own default for `{{navigation type="secondary"}}` (`isSecondary`, read in 6.58.0 and 5.130.6).
- **Gaps closed:** `asksIn`'s two R-346 rules pinned; the deploy's `ghostMajor` pinned through `compileInputOf` (6.58.0 and 6.5.0 nest; 6.4.0, 6.0.0 and 5.130.6 do not).

Every new check went red against the code before it, or a planted reversion, then green. Dismissed, with reasons:
- the stepper's "holds four" sentence against its 3–6 (the frame's own);
- a `+` item with no `-` after it (the Dev's recorded choice);
- Search defaulting to Icon (the frame's);
- Upgrade's payment gate (Story 5.20's Portal-ask gate already holds it, `agreement.test.ts`);
- Centre Nav's 1024 (A1-13's stated range);
- Account dropping in the Shrink bar (the frame's "the ghost action drops");
- paid members' Account link (P0·4's per-audience records);
- the nav's name "Main navigation" (the catalog's existing word);
- Ghost 7 printing flat until recorded (DW-445);
- the remaining tooling, style and speculative notes.

**Review gates (2026-12-10), Node 24, main session:**
- `pnpm check`: exit 0. library 339, ghost-shim 47, section-runtime 456, theme-compiler 264, apps/web 1521 passing, 0 failing; the vocabulary sweep's 33 checks pass; `check-catalog` PASS; `check-library-release` PASS, the library equals **release 4** (`design update` for a1, a1/1, a1/13 and the modules; `catalog key` for `nav.menu` and `nav.close`, now props).
- `pnpm keyboard`, the whole gate: 546 passed, 1 failed (58.6 min). The one, `journey.spec.mjs` "choosing a Layers row scrolls the canvas…" (2026-09-20's), failed in `open()`: the canvas was not drawn in time, the cold start the Dev also met. Run alone, `--repeat-each 3`: 3 of 3 passed. Both runs stated plainly.
- The implementers' own runs:
  - `pnpm themes a1`: 0 errors / 0 warnings on gscan 4.49.7 and 6.4.2; the heaviest `main.js` 6141 B gzipped.
  - `derive-module-reach --check`: PASS. `check-snapshots` (a1/1 and a1/13 re-taken with `--update`): PASS.
  - `MATRIX_DESIGNS=a1` matrix: 160 passed, 26 failed before the update (a1/13 at 1440, the drawn caret about 1 px); after `--update`, 186 passed, 0 axe violations, 0 of 184 cases scrolling sideways. All 184 A1 photographs changed, approved by the owner by sample (Question 10).

**Real infrastructure at Review (R-82; T1 only, R-238).**
- **The real-infrastructure verifier, read-only.**
  - T1 answered 6.58.0 (`GET admin/config/`, `GHOST6_ADMIN_API_KEY`).
  - `casper` active and no probe theme (`GET admin/themes/`, `GHOST6_STAFF_ACCESS_TOKEN`).
  - The navigation put back (`GET admin/settings/`; the Content API's `settings/` with `GHOST6_CONTENT_API_KEY`).
  - Negative controls: a forged token and a wrong key both 401.
  - MEASUREMENTS §100's uploaded partials equal the Dev head's compile, with a mutated block unequal as the control.
  - Every Ghost helper claim §100 makes was read in ghost 6.58.0's npm tarball: `split` drops empty pieces; `match` `~^` is `startsWith`; `concat` returns a SafeString; `foreach`'s `@number` is the index plus one; `_urlParentMatch` reads only the last path part.
  - No migration in the diff (R-99 holds without a query).
  - Production still served 315ea0df: CI's `check` had failed, see above.
- **T1, `tools/probe/record-navigation-partial.py`, on the owner's in-session go** (the Review changed the partial: `aria-current`, the `isSecondary` branch).
  - `LOCAL_ONLY=1` first: every tree passes both gscans, the Ghost 5 tree carries no `split`.
  - Then the T1 run: PASS on the first run. The control printed Ghost's flat list; AUTHORED and GHOST equalled the canvas, node for node, on all four pages.
  - T1 put back and read back: `casper` active, every probe theme deleted, the navigation the original.
  - MEASUREMENTS §100 rewritten in place. Keys by name: `GHOST6_URL`, `GHOST6_STAFF_ACCESS_TOKEN`, `GHOST6_CONTENT_API_KEY`.
- **The deployed walks, on `app.inflozo.com` serving a83c365f** (`dpl_CsVJvsWF2ZweJXcagwbTjYcEN3LC` READY; CI's check, rls, deploy, matrix and themes all green). Each ran from a detached worktree at that commit, with its keys read in-process by name (`SUPABASE_URL`, `SUPABASE_SECRET_KEY`, `VERCEL_TOKEN`, `VERCEL_TEAM_ID`, `GHOST6_*`).
  - **`run-verify-editor.cjs`, steps 1–5 and 135, `T1_WRITES=1`, on the owner's in-session go (two of the three runs he allowed).**
    - Run 1: 3 FAIL, 55 PASS. All three failures were the walk's, written at Dev and never run before.
      - Step 4 compared the Post canvas's Rail with /pilots' drawn at `/`. Only Ghost's `nav-current` was taken off, but this story's `aria-current` and its wordmark (`<h1>` on Home, a link elsewhere) differ by the same address. The 6-character gap is exactly that.
      - Steps 135d and 135e: the editor half adds its child under the sample's first item, before T1 is linked, and T1's menu holds no such address. So the live theme rightly drew no drop-down: the I/O row's "parent left the navigation" rule.
      - T1 was put back by that run's `finally` (read back).
    - The walk now takes `aria-current` and the wordmark off both sides, with their own check, and adds the child under T1's own first item (Essay) through the panel once linked.
    - Run 2, the same deployment: **0 FAIL, 60 PASS.**
      - Ship it went "Live!" with R-326's one warning.
      - T1's `/`: one `<header>`, one labelled `<nav>`, Search Button, the toggle On, the fold at 5, sticky, Essay a `<details>` holding its child; the wordmark the `<h1>` on Home and a link on a post.
      - At 390 the drawer opened with the page inert (5) and Escape shut it onto the button. Scripts off, the list stacked with its `<details>` and no menu button.
      - The sun-and-moon stored Dark, the head script set it again before paint on a reload (R-342), and the press back forgot it (R-343).
      - Finally: `casper` active, every `inflozo-pilot-sections*` theme deleted, read back; no object left; T1 disconnected; users 29 → 29.
  - **`run-verify-pilots.cjs`.**
    - Run 1: 1 FAIL, 129 PASS, then a harness error. R-113's accordion-order read counted P0·4's two member cards, which fold open inside Content, as panel groups, and then tried to open "Sign in" as one. The walk now leaves `[data-member-action]` out.
    - Run 2: **0 FAIL, 183 PASS**, Rail and Centre Nav included, with 9.1a's image-library row.
  - **`run-verify-live-content.cjs`, `MAJORS=6 NO_429=1`, on the owner's in-session go.** **0 FAIL, 95 PASS.**
    - DW-251: the Centre Nav tile under the selected header draws T1's own title ("Ghost6") and menu (Essay, Notes, Inflozo), not the sample's.
    - T1's Portal button and announcement visibility were switched for the walk's own steps, then put back and read back from Ghost.
  - Not run at this Review: the editor walk's steps 6–134. The story's surfaces are steps 1–5 and 135; the whole keyboard gate covered the rest locally.

### Deploy — what ran (2026-12-10)

**Deployment: `dpl_CsVJvsWF2ZweJXcagwbTjYcEN3LC`** (`a83c365f`), READY, target production, and what `app.inflozo.com` and `inflozo.com` both serve
(Vercel's `GET v13/deployments/<host>` for each host, and `v6/deployments?target=production`; `VERCEL_TOKEN`, `VERCEL_TEAM_ID`, `VERCEL_PROJECT`, none printed).
- The head of `main` before this commit, `d4bfd044` (the Review's last), changes no file under `apps/` or `packages/` since `a83c365f`: only this spec, the board
  and two walks under `tools/probe/`. So this deployment serves every line of the story's app code. `https://app.inflozo.com/sign-in` 200, `https://inflozo.com/` 200.
- **CI** (`GITHUB_TOKEN`, read only): run 48554694199 on `a83c365f` green: `check`, `rls` and `deploy`, and the Render matrix. Run 48565451317 on `d4bfd044` went red
  in `check`'s `playwright install --with-deps chromium`, before any of our code ran. That runner's apt read only Microsoft's package list, not Ubuntu's mirror, so
  seven font packages were "Unable to locate". The same image (`ubuntu26/20261207.23`) installed them on `a83c365f`'s run an hour earlier, after reading
  `file:/etc/apt/apt-mirrors.txt`. It was a runner fault, not this story's. `deploy` was skipped, so production stayed on `a83c365f`. This commit's push runs CI
  again over the same app code.
- **Schema:** none. No file under `supabase/` changed since the baseline `315ea0df`, so there is no Schema phase (R-99) and no RLS run is owed.

**The owner's test plant, on his in-session go, twice** (run 1 "Yes, plant it (RECOMMENDED)"; run 2 "Yes, run it again (RECOMMENDED)", asked with the fix below):
- **Before the ask, read only:** production held 29 users and not `umngkmr+headers91a@gmail.com` (Auth Admin `GET /admin/users`; `SUPABASE_URL`, `SUPABASE_SECRET_KEY`).
  T1 was at rest: `casper` active (`GET admin/themes/`, `GHOST6_STAFF_ACCESS_TOKEN`), with the navigation Essay · Notes · Inflozo (Content API `settings/`,
  `GHOST6_CONTENT_API_KEY`). `harbour.jpg` and `lighthouse.jpg` were in `~/Downloads/inflozo-images/`.
- **How:** a cut copy of `run-verify-editor.cjs` (steps 1–5 and 135, then `finally`; the Review's cut builder) built from this commit's walk into `tools/probe-debug/`
  of a detached worktree at the deployed `a83c365f`. Its `node_modules` were hard-linked and `tools/probe/.env` symlinked. Run as
  `STEP135_PLANT=umngkmr+headers91a@gmail.com T1_WRITES=1` on Node 24, with keys read in-process by name (`SUPABASE_URL`, `SUPABASE_SECRET_KEY`, `VERCEL_TOKEN`,
  `VERCEL_TEAM_ID`, `GHOST6_URL`, `GHOST6_ADMIN_API_KEY`, `GHOST6_CONTENT_API_KEY`, `GHOST6_STAFF_ACCESS_TOKEN`). The cut is not committed.
- **Run 1: 2 FAIL, 47 PASS, and both FAILs were the plant's own, written at Dev and never run before.**
  - Steps 1–5 and 135's editor half passed. The plant stopped at "a row was not set (HTTP 409)": it linked Harbour Notes, Field Notes and Too big all to T1's one
    site, and `projects_linked_site_id_key` (`20260911100000_sweep_constraints.sql`) holds one project per site (DW-69).
  - Its `finally` closed the browser before disconnecting T1 through it, so the account went with T1 still connected. Deleting the account cascaded the site
    row, and `site_credentials_drop_vault_secrets` dropped its Vault secrets. Read back: no site row without its user.
  - It also emptied the pictures' folder one level deep, while every picture is a folder of renditions, so 8 files were left under the deleted account's id.
    They were found by listing `assets` against production's user ids, deleted (8 × 200), and read back: no folder without its user.
  - Nothing was written to T1.
- **The walk, fixed** (this commit):
  - The plant links Harbour Notes alone; Field Notes and Too big are unlinked, and its check demands exactly that.
  - The step's `finally` closes its browsers last.
  - A failed plant's pictures are emptied through a walk down every folder (`tree135`), which the leftover count reads too. Run 1's eight files are its control.
- **Run 2: 0 FAIL, 48 PASS**, ended about 7:56 PM his time. `umngkmr+headers91a@gmail.com` (Pro) holds:
  - T1 connected, with its staff token stored and its Backup confirmed;
  - **Harbour Notes** `9a476159-e5f2-4d3b-81cc-7dbb59e7ecef`, linked to T1;
  - **Field Notes** `4fa1c78c-59e0-443e-83ff-5b6dedff6b49`, not linked;
  - **Too big** `47378b75-8351-4582-a57f-d5f62405d8ee`, not linked, its Rail's Logo the 46 MiB "Huge logo" row, named through the app's own `/sync` (200, applied);
  - `harbour.jpg` and `lighthouse.jpg`, uploaded through Assets.

  Nothing was uploaded to T1. The walk's own accounts were deleted, and the counts went from 29 to 30 users and from 22 to 25 projects (only the plant's kept).
- **The owner's test text, routine calls made at Deploy:**
  - "Before you start" names the plant and the Switch that one-project-per-site asks for in steps 15 and 16.
  - Step 13's address is `#/settings/design/edit`, the Theme tab, where Ghost 6 shows Color scheme (Story 7.35's step; `#/settings/design` is the settings list).
  - Step 16 names `lighthouse.jpg` as the image deleted. Step 17's Replace with `lighthouse.jpg` is otherwise refused as "already in your library"
    (`upload-queue.ts:320`, `ASSET_WORDS.alreadyAs`), because the plant uploads it.
  - Step 17 adds Rail to Field Notes first. The moved tables are unchanged apart from their addresses.
  - Step 4 (after the owner asked how): the list is at the head of Content, and its Link takes the full address
    `https://ghost6.inflozo.com/team/`. The Link Picker offers "Link to …" only for an `http(s)://`, `mailto:` or `tel:` address or an email
    (`outside()`, `link-picker.tsx:58`), and T1 has no Team page to find, so `/team/` alone gave nothing to choose.
- **Owed after the owner's test, on his go:**
  - T1 back on `casper`, with every `inflozo-*` theme his ships leave deleted and read back;
  - T1's navigation as found (Essay · Notes · Inflozo; the test's own step 13 removes About and Archive) and Color scheme on Auto;
  - the account deleted through the Auth Admin API, its `assets` folder emptied first, every level (AD-32).

## Questions for the owner

Questions 1–6 were ruled option 1 by the owner on 2026-12-10 at the Create, in his words *"1, 1, 1, 1, 1, 1 - All option 1 for all 6 ques"*; Questions 7 and 8 were asked and ruled at Dev, and 9 and 10 at Review. The spec builds each ruling.

### Question 1 — This story is three stories. May I split it?

**In plain English.** The card asks for four headers and everything around them. Almost every piece is new; only the Rail pilot exists today. Among the new pieces:
- the menu file with drop-downs;
- the button editor that differs for visitors and members;
- the search control and the dark switch;
- drop-down children in the panel's lists;
- four of the six small scripts headers use.

#3 Stacked Masthead adds two more scripts and a written-out date. #4 Overlay needs Inflozo to look at the section below it when it builds the theme, and nothing does that yet. The button icons and the Ghost release email are two more projects. As one story it would be the largest yet by far, and the epic itself says to measure exactly this here.

**An example.** After 9.1a you place Rail or Centre Nav, with your own logo and drop-downs, and ship it to your site. After 9.1b you can also choose Stacked Masthead or Overlay, and give any header button an icon. After 9.1c, when Ghost releases a new version, every customer gets one email saying the designs were checked against it.

1. **(RECOMMENDED) Split it in three, run in order.**
   - **9.1a** (this spec): the content model, Rail and Centre Nav (your two free picks), the menu file, the editor pieces, four scripts, your logo, and the four hand tests that need a logo.
   - **9.1b**, straight after: #3 Stacked Masthead and #4 Overlay with their scripts, the date and the look at the section below, plus the button icons and clicking an icon on the page (R-121).
   - **9.1c**, after it: the Ghost release watch and its email, your first press of Redeploy the fix (its Create asks where that test goes if no real fix exists yet, R-304), and the Re-activate fix (DW-418).

   Every moved sentence goes word for word to its new story. Stories 9.2–9.4 keep four designs each.
2. **Split it in two.** 9.1a as above; 9.1b takes #3, #4, the icons and the watch.
3. **Keep one story**, as the card says. The watch alone may still move to Story 9.4 if the story overruns, as the epic allows. I re-plan this spec for all four headers first.

**Ruled: option 1 (owner, 2026-12-10).** R-341: Story 9.1 is split in three, run in order — 9.1a (this spec), 9.1b straight after, 9.1c after it.

### Question 2 — When a visitor has chosen Dark, should your pages avoid flashing light first?

**In plain English.** The sun-and-moon button remembers a visitor's choice in their browser. Every Inflozo theme script runs after the page first appears, so that no script ever holds a page up. The cost is that a visitor who picked Dark on a phone set to Light sees the light page for a split second before it turns dark. A tiny script at the very top of the page can apply the choice before anything is drawn. It would be the only script that runs that early.

**An example.** Priya reads your site at night and pressed the moon last week. With option 1, each page opens dark. With option 2, each page shows white for about a tenth of a second, then turns dark.

1. **(RECOMMENDED) Add the tiny script** (a few lines, nothing downloaded) at the top of each page of a site whose header has the switch on, so the choice applies before the page is drawn. Sites without the switch carry nothing.
2. **Accept the brief flash.** Every script stays as it is: run after the page appears.

**Ruled: option 1 (owner, 2026-12-10).** R-342: one tiny inline head script applies a visitor's saved choice before the page is drawn, on a site whose header has the switch on.

### Question 3 — Should visitors get two choices (Light, Dark) or three (also "match my device")?

**In plain English.** The designs draw the switch as one button that is on or off. The research for this script suggested three choices instead. With two plain choices, a visitor who has pressed the button can never get back to simply following their device. Option 1 keeps the drawn button and fixes that: choosing the mode the device already shows forgets the choice.

**An example.** Tom's laptop turns dark at sunset. At noon he presses the button for Dark, then presses it again for Light. With option 1, Light is what his laptop shows at noon, so his choice is forgotten, and at sunset your site turns dark with his laptop. With option 2, your site stays Light for Tom until he presses again. With option 3, he picks Auto from a small menu.

1. **(RECOMMENDED) Two states, as drawn.** Picking the mode the device already shows forgets the choice, so the site follows the device again.
2. **Two states, as drawn.** The choice is kept until the visitor presses again.
3. **Three states** (Auto · Light · Dark) as a small menu. No frame draws it, so Claude Design draws it first (R-74), and the switch waits for that.

**Ruled: option 1 (owner, 2026-12-10).** R-343: two states, as drawn; a press that would save the device's own mode forgets the choice.

### Question 4 — Dark settings a section only remembers: should they count?

**In plain English.** Since R-205 a section remembers each design's settings when you switch it to another design, and that includes its dark ones. Suppose every dark setting is remembered that way and none is on the design in use. Then:
- Theme settings says "No sections carry a dark override";
- the section's Clear dark overrides button says "Nothing to clear";
- switching back brings the dark setting back.

Rail and Centre Nav are the first pair where you can do this.

**An example.** You set Rail's dark Background to Surface, then press `]` for Centre Nav, which has no dark setting. Theme settings says no section carries a dark override. You press `[`, and Rail's Surface is back.

1. **(RECOMMENDED) Count them.** Theme settings says "1 section carries a dark override (1 kept for another design)". Both Clear buttons are offered and clear it, so nothing comes back afterwards.
2. **Count only what is in use.** When the count is zero but something is remembered, a sentence says so under it: "1 section remembers a dark override for a design it is not using. Clear removes it." Clear is offered.
3. **Leave it as it is.** A remembered setting stays out of sight until the section goes back to that design.

**Ruled: option 1 (owner, 2026-12-10).** R-344: remembered dark overrides are counted, "(1 kept for another design)", and both Clears remove them.

### Question 5 — Social icons in headers: always the platform's own logo, or chosen per row?

**In plain English.** A few header designs in later stories show social icons. The header notes say each icon can be swapped in the Icon Picker, and that you can add rows Ghost does not have. The footer notes say the opposite, by your ruling of 29 August: one source, Ghost, with each platform's own logo and nothing picked per row. The header's list of fields is written in this story, so it needs your answer now. Contact (Story 10.50) will build the same answer.

**An example.** Your Ghost site lists Facebook, X and Instagram. With option 1, the header shows those three logos, always the brands' own; to add Bluesky you add it in Ghost. With option 2, you could also swap X's logo for another icon, and add a row for your podcast page.

1. **(RECOMMENDED) Follow the footers' rule everywhere.** Each platform's own logo, from Ghost's social accounts. Nothing is picked per row, and there are no extra rows.
2. **Each row's icon can be swapped** (it starts as the platform's), and you can add rows of your own with any icon.
3. **Platform logos from Ghost**, not swappable, but you can add rows of your own with an icon you pick.

**Ruled: option 1 (owner, 2026-12-10).** R-345: every design shows each platform's own logo from Ghost's social accounts; nothing is picked per row and there are no rows of Inflozo's own.

### Question 6 — The Upgrade button for free members, on a site that lets in only people you invite

**In plain English.** When your site lets in only people you invite, Ghost refuses every sign-up, and the panel already warns on a free sign-up section (R-216). The card asked me to word a warning for a paid ask on such a site. A1's only paid ask is the Upgrade button shown to free members, and they are members already. Ghost's upgrade window lets them pay on an invite-only site. I read this in Ghost's Portal source, versions 2.69.339 (what Ghost 6.58 loads) and 2.72.58: the plan page checks only that a member is signed in. So a warning would be wrong here. A stranger's paid sign-up is still blocked, and the first design with one is a pricing table (Story 10.14).

**An example.** Your site is invite-only. A free member clicks Upgrade in your header: Ghost shows your plans and takes payment. A stranger clicking "Choose Pro" on a pricing table gets Ghost's invite-only message instead.

1. **(RECOMMENDED) No warning on the Upgrade button.** The warning for a stranger's paid sign-up on an invite-only site moves word for word to Story 10.14, which asks you for its words.
2. **Warn on the Upgrade button anyway**, with a sentence you give me.

**Ruled: option 1 (owner, 2026-12-10).** R-346: no line on A1's Upgrade; a stranger's paid sign-up on an invite-only site moves word for word to Story 10.14 (DW-305).

### Question 7 — Under "reduce motion", should a shrinking header still shrink? (asked at Dev)

**In plain English.** Some visitors set their computer to "reduce motion". When such a visitor scrolls down a page with a shrinking header (Rail on "On scroll: Shrink"), two of your documents disagreed: this spec said the header stays full height, still stuck to the top; the design export (A1 Headers spec, Motion) says it still shrinks, just instantly with no animation.

**An example.** Priya has reduce-motion on and scrolls 200 px down an article. Option 1: the header snaps from 76 px to 56 px tall with no animation. Option 2: it stays 76 px tall at the top of her screen.

1. **(RECOMMENDED) Shrink instantly.** Follow the design export and the module list: no animation, but the header still gets slimmer. The spec's line is corrected to say so.
2. **Stay full height.** Follow the spec's line: under reduce-motion the header never shrinks, only sticks. Both headers' stylesheets get a reduce-motion rule.

**Ruled: option 1 (owner, 2026-12-10).** R-347: under reduced motion a header still changes state, instantly; with no script it rests.

### Question 8 — The new test photographs of the two headers (asked at Dev)

**In plain English.** A private page showed the render-matrix photographs this story makes the baselines: Rail before and after (release 1 above each new picture, at 1440, 834 and 390, light and dark, three packs), Centre Nav's first photographs beside the A1-1 and A1-13 frames, and DW-330's new Background cases for A4 #13, A17 #1, A22 #1 and A24 #1. It also noted something already there before this story: on the test seed the dark wordmark is the light logo picture, because the seed sets no Dark logo.

**An example.** If a later story moves Rail's search button by mistake, the matrix goes red against these photographs.

1. **(RECOMMENDED) Approve.** Commit every new and changed photograph as the baselines (Rail, Centre Nav, the Background cases, A22 #1's one-pixel change from DW-436).
2. **Reject.** Say what looks wrong; it is fixed and shown again before anything is committed.

**Ruled: option 1 (owner, 2026-12-10).** The baselines are committed on their own, after the Dev commit (`docs/render-matrix.md` § The rebaseline rule).

### Question 9 — What the Sign in and Subscribe cards say when members are switched off in Ghost (asked at Review)

**In plain English.** When a site switches members off in Ghost, Rail and Centre Nav hide both buttons: nobody sees Sign in, Subscribe, Account or Upgrade. The design notes say so ("Members off in Ghost → both actions hidden"). The editor's cards then collapse to one Label and one Link, as designed, but their sentence reads "Members are switched off in Ghost, so every reader sees one version of this action." For a header that is not true, because no reader sees the button at all. The design export asks for "a sentence saying why" and gives no words, so the words are yours. Only headers carry these cards today.

**An example.** Your site has members switched off in Ghost. You open Rail's Subscribe card. It says every reader sees one version of it, but your live header shows no Subscribe button.

1. **(RECOMMENDED)** "Members are switched off in Ghost, so this button is hidden on your site. What you set here shows again once members are switched on."
2. "Members are switched off in Ghost, so this button is hidden on your site." (the first sentence only)
3. Keep today's sentence.

**Ruled: option 1 (owner, 2026-12-10).** The card reads "Members are switched off in Ghost, so this button is hidden on your site. What you set here shows again once members are switched on."

### Question 10 — The new test photographs after the review's fixes (asked at Review)

**In plain English.** The review moved the phone's search into the menu drawer, as Centre Nav's frame draws it, so at 390 px the closed bar is the logo, Subscribe and the menu button. On desktop and tablet only the small triangle beside More is redrawn (drawn, not a typed character, so a screen reader no longer reads it aloud). Every A1 photograph changes, 184 in all; a sheet of before and after went to the owner in the session.

**An example.** If a later story puts the search icon back in the phone bar by mistake, the matrix goes red against these photographs.

1. **(RECOMMENDED) Approve.** Commit every changed A1 photograph as the baselines, in their own commit beside the review.
2. **Reject.** Say what looks wrong; it is fixed and shown again before anything is committed.

**Ruled: option 1 (owner, 2026-12-10).** The baselines are committed on their own, beside the Review commit (`docs/render-matrix.md` § The rebaseline rule).

## Owner's manual test

**Before you start.** Deploy made this on your go (2026-12-10, about 7:56 PM your time). The story is live at `https://app.inflozo.com` (`dpl_CsVJvsWF2ZweJXcagwbTjYcEN3LC`).
- the test account `umngkmr+headers91a@gmail.com` (on Pro), whose sign-in email comes to your own inbox. It is connected to the test site `ghost6.inflozo.com`, with its Staff Access Token stored and its backup confirmed;
- **Harbour Notes** (Light + Dark), linked to `ghost6.inflozo.com`: `https://app.inflozo.com/projects/9a476159-e5f2-4d3b-81cc-7dbb59e7ecef`;
- **Field Notes**, not linked to a site: `https://app.inflozo.com/projects/4fa1c78c-59e0-443e-83ff-5b6dedff6b49`;
- `harbour.jpg` and `lighthouse.jpg`, uploaded through the app (the same files are in `~/Downloads/inflozo-images/` on this computer);
- **Too big**, not linked to a site, whose Rail's logo is a planted 46 MB image named "Huge logo": `https://app.inflozo.com/projects/47378b75-8351-4582-a57f-d5f62405d8ee`.

**A site belongs to one project at a time** (DW-69). So when Too big's Deploy (step 15) and Harbour Notes' next Deploy (step 16) choose `ghost6.inflozo.com`, Inflozo first asks "Switch to ghost6.inflozo.com?", saying the site is the other project's now. Press **Switch** each time.

**One change to the test site first** (found at Review: `ghost6.inflozo.com`'s menu is only Essay, Notes and Inflozo, too short for More, and it has no About). Open `https://ghost6.inflozo.com/ghost/#/settings/navigation` (Ghost Admin, Navigation), add two items at the end — `About` (link `/about/`) and `Archive` (link `/tag/craft/`) — and save. Step 13 takes them out again.

Use a laptop at full width unless a step says otherwise. Steps 11–13 change the test site in Ghost Admin and put it back. The words in step 9 are R-344's, and step 10's sun-and-moon follows R-343.

1. **URL:** `https://app.inflozo.com/sign-in`. **Screen:** Sign in.
   - **Do:** sign out of your own account first, then sign in and open the link that arrives. **Type:** `umngkmr+headers91a@gmail.com`.
   - **See:** Projects, with Harbour Notes, Field Notes and Too big.
2. **URL:** `https://app.inflozo.com/projects/9a476159-e5f2-4d3b-81cc-7dbb59e7ecef`. **Screen:** Editor.
   - **Do:** press **Add section** and open **Headers**.
   - **See:** two cards, **Rail** and **Centre Nav**, neither marked Pro.
   - **Then do:** click **Rail**.
   - **See:**
     - a header with the test site's title, its first four menu items (Essay, Notes, Inflozo, About) and **More** holding Archive, plus **Sign in** and **Subscribe**;
     - the right-hand panel showing an **Actions** group with two switches, **Nav items before More** (3 to 6) with **Fit to width** above it, **Search**, and **Dark mode toggle**.
3. **URL:** `https://app.inflozo.com/projects/9a476159-e5f2-4d3b-81cc-7dbb59e7ecef`. **Screen:** Editor.
   - **Do:** set **Nav items before More** to 3. Then turn **Fit to width** on.
   - **See:** three items before More. With Fit to width on, the number greys out with a sentence saying why.
4. **URL:** `https://app.inflozo.com/projects/9a476159-e5f2-4d3b-81cc-7dbb59e7ecef`. **Screen:** Editor.
   - **Do:** with Rail selected, leave **Nav children** (the panel's Data group) on *Authored in Inflozo*. At the top of the **Content** group is the list of your Ghost menu items. Under **About**, press **+ Add child**.
   - **See:** About gets a small caret in the header, and a row **New link** appears under About.
   - **Then do:** click **New link** to open it. In **Label**, replace the words with `Team`. Click **Link**, paste `https://ghost6.inflozo.com/team/` into its search box, choose **Link to https://ghost6.inflozo.com/team/**, turn **Open in new tab** off, and press **Done**.
   - **See:** the row reads **Team**. (The Link box takes a full address: a bare `/team/` finds nothing to choose, since the test site has no Team page.)
5. **URL:** `https://app.inflozo.com/projects/9a476159-e5f2-4d3b-81cc-7dbb59e7ecef`. **Screen:** Editor.
   - **Do:** open the **Subscribe** card and choose its **Free** tab. Turn **Show** on; it reads "Upgrade" → Portal · Upgrade. Then in the top bar choose **View as → Free member**.
   - **See:** the header shows **Account** and **Upgrade**. With **View as → Logged out** it shows **Sign in** and **Subscribe** again.
6. **URL:** `https://app.inflozo.com/projects/9a476159-e5f2-4d3b-81cc-7dbb59e7ecef`. **Screen:** Editor.
   - **Do:** in **Content → Logo** press **Choose** and pick the harbour.
   - **Pick:** `harbour.jpg`.
   - **See:** the header's logo is the harbour at the wordmark's height.
7. **URL:** `https://app.inflozo.com/projects/9a476159-e5f2-4d3b-81cc-7dbb59e7ecef`. **Screen:** Editor.
   - **Do:** set **Search** to *Button* and **Dark mode toggle** to *On*.
   - **See:** a labelled Search button, and a sun-and-moon button beside it.
8. **URL:** `https://app.inflozo.com/projects/9a476159-e5f2-4d3b-81cc-7dbb59e7ecef`. **Screen:** Editor.
   - **Do:** with the header selected, press `]`, wait, then press `[`.
   - **See:** Centre Nav fades in over about a fifth of a second, with the same menu, Team child, logo and buttons, and its menu centred on the page. `[` brings Rail back exactly as it was.
   - **Tell me** whether you approve the fade (DW-214).
9. **URL:** `https://app.inflozo.com/projects/9a476159-e5f2-4d3b-81cc-7dbb59e7ecef`, then `https://app.inflozo.com/projects/9a476159-e5f2-4d3b-81cc-7dbb59e7ecef/settings`. **Screen:** Editor, then Theme settings.
   - **Do:** switch the canvas to **Dark**. On Rail set **Background** to *Surface*, press `]` for Centre Nav, then open Theme settings.
   - **See:** "1 section carries a dark override (1 kept for another design)". Go back and press `[`: Rail is Surface again.
10. **URL:** `https://app.inflozo.com/projects/9a476159-e5f2-4d3b-81cc-7dbb59e7ecef`. **Screen:** Deploy.
    - **Do:** go back to Rail, then press **Deploy**, choose `ghost6.inflozo.com`, press **Run checks**, then **Ship it**. Open `https://ghost6.inflozo.com`.
    - **See:**
      - the harbour logo and the menu;
      - **About** opens a drop-down holding **Team**;
      - **Search** opens Ghost's own search;
      - the sun-and-moon switches the page between dark and light; pressing it back to the mode your computer shows makes the site follow your computer again (R-343);
      - scrolling down, the header stays at the top and gets slimmer;
      - narrowing the window to phone width turns the menu into a button that opens a drawer listing every menu item, with **Search** after them and **Sign in** and **Subscribe** at its foot; the button becomes an ×, and **Esc** closes it.
11. **URL:** `https://ghost6.inflozo.com/ghost/#/settings/navigation`. **Screen:** Ghost Admin, Navigation.
    - **Do:** add three items at the end and save.
    - **Type:** `+Topics` (link `#`), `-Craft` (link `/tag/craft/`), `-Tooling` (link `/tag/tooling/`).
    - **Then:** in the editor, set **Nav children** to *From Ghost navigation*.
    - **See:** the panel lists Ghost's rows as read-only, marked `+ parent` and `- child`, under **Edit navigation in Ghost**, and the header shows a **Topics** drop-down.
12. **URL:** `https://app.inflozo.com/projects/9a476159-e5f2-4d3b-81cc-7dbb59e7ecef`. **Screen:** Deploy, then the live site.
    - **Do:** **Run checks**, **Ship it**, then open `https://ghost6.inflozo.com`.
    - **See:** **Topics** opens a drop-down holding **Craft** and **Tooling**, with no `+` or `-` anywhere.
    - **Then:** remove the three items in Ghost Admin and set Nav children back to *Authored in Inflozo*.
13. **URL:** `https://ghost6.inflozo.com/ghost/#/settings/design/edit`. **Screen:** Ghost's design settings, the **Theme** tab.
    - **Do:** set **Color scheme** to *Dark* and save. Open `https://ghost6.inflozo.com`.
    - **See:** the page is dark and the sun-and-moon button is gone.
    - **Then:** set it back to *Auto*, and in `https://ghost6.inflozo.com/ghost/#/settings/navigation` remove **About** and **Archive** (added before step 1) and save.
14. **The hand test moved from Story 7.10** (R-195), word for word. It runs on Rail, the header from this story that shows its own logo:

| # | URL | Screen | What to do | Dummy data | What you should see |
|---|-----|--------|------------|------------|---------------------|
| 1 | `https://app.inflozo.com/projects/9a476159-e5f2-4d3b-81cc-7dbb59e7ecef` | Editor | Click a header from this story that shows its own logo. In the right-hand panel's **Content** group find **Logo**; beside its name is a small ↗ button. Hover it, then click it. | — | The hover reads "Let your site's owner change Logo in Ghost". Clicking opens **Theme settings** with **Promote a control** already on Logo (that header): Label "Logo", Key `logo`, Group **Site wide**, and the box saying your site's owner will see "Logo", an empty picture slot, and that until they choose one the section shows its own picture. |
| 2 | the same page | Theme settings | Press **Promote**. | — | A row **Logo · {the header} · Logo → logo · image**, with no "starts" — a picture setting starts empty in Ghost. |
| 3 | `https://app.inflozo.com/projects/9a476159-e5f2-4d3b-81cc-7dbb59e7ecef` | Editor | Click the header again. | — | Logo shows the small grey **In Ghost** tag where the ↗ was, and the canvas still shows the header's own logo. |
| 4 | `https://app.inflozo.com/projects/9a476159-e5f2-4d3b-81cc-7dbb59e7ecef/settings` | Theme settings | Delete **Logo** (it asks first), then go back to the editor and click the header. | — | Logo shows its ↗ button again. |

15. **The hand test moved from Story 7.29** (R-309, R-195), word for word, on Rail. "Your project" is Harbour Notes. In row 3, choosing `ghost6.inflozo.com` asks to move it from Harbour Notes: press **Switch**.

| # | URL | Screen | What to do | Dummy data | What you should see |
|---|-----|--------|------------|------------|---------------------|
| 1 | `https://app.inflozo.com/projects/9a476159-e5f2-4d3b-81cc-7dbb59e7ecef` | Editor | Click a header from Story 9.1 that shows its own logo, and choose one of your uploaded images as its **Logo**. | any image you uploaded | The canvas shows your image at once. |
| 2 | the same page | Deploy | Press **Deploy**, choose the test site `ghost6.inflozo.com`, press **Run checks**, then **Ship it**. Open the live site, right-click the logo and choose **Open image in new tab**. | — | Pre-flight passes, and **Theme compiled** shows a size under 45.0 MB. The new tab's address is on `ghost6.inflozo.com` and contains `/assets/images/`: the image travels inside your theme, not from Inflozo. |
| 3 | `https://app.inflozo.com/projects/47378b75-8351-4582-a57f-d5f62405d8ee` | Deploy | Open the planted project **Too big**, press **Deploy**, choose `ghost6.inflozo.com`, press **Run checks**. | — | Pre-flight stops on a red row: "Your theme is 46.0 MB, and a theme can be at most 45.0 MB." Under it: "These take the most room: Huge logo — 46.0 MB. Use smaller or fewer images, then run the checks again." **Fix in editor** sits on the row, and **Ship it** is greyed. |
| 4 | the same | Editor | Press **Fix in editor**, remove the header's logo, then **Deploy** → **Run checks** again. | — | The editor opens on the page with that header. After the logo is gone, Pre-flight passes. |

16. **The hand test moved from Story 8.4** (R-328, R-195), word for word, on Rail. "Your project" is Harbour Notes. **In row 1 choose `lighthouse.jpg`** (that is the image you delete in row 2), and in row 5 pick `harbour.jpg`: step 17 replaces the harbour with `lighthouse.jpg` from your computer, and Inflozo refuses a replacement that is already in your library. In row 4, choosing `ghost6.inflozo.com` asks to move it back from Too big: press **Switch**.

| # | URL | Screen | What to do | Dummy data | What you should see |
|---|-----|--------|------------|------------|---------------------|
| 1 | `https://app.inflozo.com/projects/9a476159-e5f2-4d3b-81cc-7dbb59e7ecef` | Editor | Click a header from Story 9.1 that shows its own logo, and choose an image you uploaded as its **Logo**. | any image you uploaded | The canvas shows your image. |
| 2 | `https://app.inflozo.com/assets` | Assets | In a second tab, move the mouse over that image. Press its **⋯**, then **Delete**, then **Delete image**. | — | The window lists this project before you delete. The image then leaves the page. |
| 3 | the editor's tab | Editor | Click back into the first tab. | — | The logo spot is empty. In the right-hand panel, **Logo** says "No image". |
| 4 | the same page | Deploy | Press **Deploy**, choose `ghost6.inflozo.com`, and press **Run checks**. | — | Pre-flight stops on a red row: "An image your site uses was deleted from your library." **Fix in editor** sits on the row, and **Ship it** is greyed. |
| 5 | the same page | Editor | Press **Fix in editor**. At **Logo** press **Choose** and pick another image, then press **Run checks** again. | another image you uploaded | The red row is gone. |

17. **The hand test moved from Story 8.5** (R-331, R-195), word for word, on Rail in Harbour Notes (project A) and Field Notes (project B). Field Notes has no header yet: first press **Add section** there, open **Headers** and click **Rail**.

| # | URL | Screen | What to do | Dummy data | What you should see |
|---|-----|--------|------------|------------|---------------------|
| 1 | `https://app.inflozo.com/projects/9a476159-e5f2-4d3b-81cc-7dbb59e7ecef`, then `https://app.inflozo.com/projects/4fa1c78c-59e0-443e-83ff-5b6dedff6b49` | Editor | In two projects, click a header from Story 9.1 that shows its own logo, and choose the same uploaded image as its **Logo**. | `harbour.jpg` | Both canvases show the harbour. |
| 2 | `https://app.inflozo.com/assets` | Assets | In another tab, click the harbour. Press **Replace file** and pick another image. | `lighthouse.jpg` | The details list both projects. The picture becomes the lighthouse. |
| 3 | each editor's tab | Editor | Click back into each tab. | — | Both logos are the lighthouse. |
| 4 | `https://app.inflozo.com/projects/9a476159-e5f2-4d3b-81cc-7dbb59e7ecef` (project A) | Deploy | Press **Deploy**, choose `ghost6.inflozo.com`, then **Run checks** and **Ship it**. Open the live site. | — | The live site's logo is the lighthouse. |

## Owner's test findings

**Owner's test (owner, 2026-12-10): passed.** The owner replied *"passed"* on the deployed site, `https://app.inflozo.com`
(`dpl_CsVJvsWF2ZweJXcagwbTjYcEN3LC`). No findings. **Step 8's fade (DW-214): approved** — asked whether "passed" included it, he
chose *"Yes, I approve it"*.

**What the test site showed before the record** (T1's public home page, `https://ghost6.inflozo.com/`, read at 14:45 UTC; no
production read was made): Rail (`a1-1`) is live with Fit to width on, Search as a button, the Dark mode toggle, Sign in and
Subscribe, About's drop-down holding Team (`https://ghost6.inflozo.com/team/`), and the logo shipped inside the theme as
`/assets/images/e39ee4d772d630fd.webp` — the harbour. So steps 3, 4, 6, 7 and 10 left their mark. Steps 12–17 did not: the logo is
not the lighthouse step 17 ships, and Ghost's menu still carries About and Archive, which step 13 removes. Asked in R-83's shape
(walk the rest / read production / record anyway), **he chose "Record passed anyway"**, so it is recorded on his word.

**Left on T1 for the next walk:** Rail is the live theme, and Ghost's menu still has About and Archive. Both need putting back
(Casper, and the menu Essay, Notes, Inflozo) before a walk that expects T1's own state; each is a T1 write that needs his go. The
plant account `umngkmr+headers91a@gmail.com` and its three projects are still on production.
