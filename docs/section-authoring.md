# Authoring a section

**The contract every one of the library's designs is written against.** A section is **annotated
HTML** — plain, valid HTML carrying `data-*` directives — plus its own flat stylesheet, the behaviour
modules it declares from FR-G7's registry, and two schemas. One source, two renderers: the canvas DOM and the `.hbs` text.
They agree **by construction**, not by comparison, which is the whole reason the source is HTML and
not Handlebars (PRD §7.3).

A section file **opens directly in a browser during authoring and renders as plain HTML**. That is
most of why annotated HTML won, and it is a property to preserve: if a directive would stop a file
rendering on its own, it is the wrong directive.

- The contract as data and code: `packages/library/src/` — `vocabulary.ts` (the closed directive
  set, the control vocabulary and the allow-lists), `registry.ts` (the types and the assembly),
  `validate.ts` (the refusals), `icons.ts` (the vendored Tabler set, its own `@inflozo/library/icons`
  subpath), `modules.ts` (FR-G7's registry as code reads it, `bundle` and `checkThemeJs` — Story 4.7).
- The behaviour modules: `packages/library/modules/` — `core.js`, `registry.json`, and one file per
  feature module as its first category writes it *(Story 4.7)*.
- The browser floor: the pin in the root `package.json`, the Tier-2 allowlist in
  `packages/library/baseline.json`, the stylesheet rules in the root `stylelint.config.mjs`, and
  `tools/check-baseline.mjs`, which proves them against each other *(Story 4.8)*.
- The controls engine: `packages/section-runtime/src/controls.ts` — the sidebar, the edits and the one
  resolution both emitters stamp *(Story 4.5)*.
- The runnable reference: `packages/library/fixtures/reference-design/` — every directive, once. The
  controls sample, `packages/library/fixtures/controls/`, is the section the internal controls review
  page renders beside its panel.
- **The designs** *(Story 4.10)*: `packages/library/designs/{category}/content.json` and
  `packages/library/designs/{category}/{n}/` — `index.html`, `style.css`, `design.json`. **The directory is the
  design list**; nothing else names the designs. The first five are the pilots (PRD §8), each `"provisional": true`
  (AD-35): authored ahead of its category's gate, its snapshot expected to change once more when its category story
  re-authors it, and never edited by another epic — a defect found in one is raised against its category. The
  internal `/pilots` review page draws them beside the panel.
- **The snapshots** *(Story 4.10, NFR-6(c1))*: `packages/library/snapshots/{category}/{n}/template.hbs` and
  `partials/{name}.hbs` — each design's compiled theme text with its content and controls at their defaults,
  **generated, never edited**: `node tools/check-snapshots.mjs --update` writes them, and the same check without
  the flag (last in `pnpm test`, so in CI) fails on any drift, naming the file and its first differing line. They
  sit beside the designs, not inside, because Epic 7's formatting (Story 7.1) re-baselines them without touching a
  design. One snapshot per design: a section never opens `{{#post}}`, so its text does not vary by target, and the
  check renders every `compileTarget` against the one file — and runs `checkBindings` at each (DW-130).
- The controls: `node --test` in `packages/library`, and `node test-vocabulary.mjs` in `tools/stress`;
  the engine's proofs are `controls.test.ts`, `agreement.test.ts` and `ad36.test.ts` in
  `packages/section-runtime`.

> **⚠ Writing a literal Handlebars expression into an example.** The design export's kits carry this
> warning and it applies to any file Claude Design renders: a bare `{{ … }}` is a value hole and
> renders **empty**. Write it with zero-width entities — `{&#8203;{` — inside a `.dc.html` frame.
> In this document and in a `.hbs` snippet inside a fenced code block it is safe as it stands.

---

## 1 · The registry entry

FR-G3's entry is

```
{ id, category, name, tier, bindingContext, compileTarget, contentSchema, controlSchema,
  html, css, js?, dataBindings?, ghostCompat, darkCapabilities, previewSeed }
```

**An entry is ASSEMBLED, never authored.** Nothing in the tree is a file shaped like the list above.
It is built — `assembleEntry()` in `registry.ts` — from four inputs:

| Input | What it contributes |
|---|---|
| the design's directory path, `designs/{category}/{n}` | `id`, `category` |
| the design's `design.json` | `name`, `tier`, `bindingContext`, `compileTarget`, `controlSchema`, `universals`, `absent`, `dataBindings`, `ghostCompat`, `darkCapabilities`, `previewSeed`, and AD-35's `provisional` |
| the **category's** `content.json`, at `designs/{category}/content.json` | `contentSchema` |
| the design's `index.html` and `style.css` | `html`, `css` |
| recovered from `index.html`'s `data-module` names, in registry order, omitted when there are none *(Story 4.7)* | `js` |

(`design.json` is the third authored file and has its own row. The entry also carries the structural
descriptor tuple, so FR-G5's "no two designs in a category share one" has something in the registry
to read.)

So **"registry entry" and "`design.json`" are different lists**, and reading one as the other is the
mistake this section exists to remove. `design.json` carries no `id` — identity is the path, and an
authored id is a second source that can disagree with it.

**Identity is `{categoryId}/{n}` and is stable forever.** `a17/1` is that design for the life of the
product; renaming it, re-tiering it or redrawing it does not move it.

**`contentSchema` is the category's union. `controlSchema`, `universals` and `absent` are per
design** — the assembly carries `universals` as `{}` and `absent` as `[]`
when a design declares none. A registry entry therefore describes **one design against its category's
shared content model**. The category's **control** union is the other direction and is **generated,
never authored**: `categoryControlUnion(designs)` in `registry.ts` builds it from the designs' own
lists and refuses one control name with two types, carrying two value sets, or sitting in two groups, naming both designs
(FR-F7, R-53, R-113) — where two designs genuinely differ, they differ by name. The row title a customer reads sits
where the register files it for that design (§2).

**Nothing is pinned above the settings groups** *(the owner's ruling R-113, Story 4.10's test, 2026-09-15)*. FR-G3
once carried `quickControls[]`, recovered from the first three to five entries of a design's control list and drawn
as a card above the accordions. It is withdrawn: a control's place in the panel is its `group` (§2), and its place
inside that group is its place in `controlSchema`.

### The rule of the content model — R-102

> **A content prop never crosses a category boundary.** The category's union is the widest a prop
> ever reaches.

Owner's ruling, 2026-09-11 (Story 4.1 Question 1, option 1: *"each section keeps its own words"*).
Two categories that ask for the same thing each carry their **own** prop. A Newsletter section's
signup heading and a Footer's signup heading are two props with two values; a customer who wants the
same words in both types them twice.

There is **no shared prop, no shared namespace to hang one on, and no cross-category carry.** The
refusal is the load-bearing half: a shared prop would mean editing a footer silently rewrites a
section on another page, and it would leave a customer who wants the footer's signup to read more
tersely no way to separate them at all. When `email*` or `newsletter*` turns up in a second
category's union, the answer is to declare it again there — not to reach for a shared namespace.

---

## 2 · The two authored files

### `design.json` — one per design

```json
{
  "name": "Three-up cards",
  "tier": "free",
  "bindingContext": ["posts", "tags"],
  "compileTarget": ["home.hbs", "index.hbs", "tag.hbs", "author.hbs"],
  "controlSchema": [
    { "name": "cols",  "type": "stepper",      "label": "Columns",             "group": "layout",
      "values": ["2", "3", "4"], "default": "3" },
    { "name": "card",  "type": "segmented",    "label": "Card style",          "group": "style",
      "values": ["flat", "outlined", "raised"], "default": "raised" },
    { "name": "post-details", "type": "named-select", "label": "Post details", "group": "content",
      "values": ["none", "date", "author-date"], "default": "author-date",
      "valueLabels": { "author-date": "Author and date" } },
    { "name": "align", "type": "segmented",    "label": "Alignment",           "group": "layout",
      "values": ["start", "center"], "default": "start",
      "valueLabels": { "start": "Left", "center": "Centre" } },
    { "name": "badge", "type": "toggle",       "label": "Editor's pick badge", "group": "content",
      "values": ["on", "off"], "default": "on" },
    { "name": "rule",  "type": "segmented",    "label": "Rule under heading",  "group": "style",
      "values": ["none", "line"], "default": "none",
      "disabledBy": { "control": "align", "whenValue": "center", "inForce": "none",
                      "reason": "Not available while the heading is centred." } }
  ],
  "universals": {
    "bg": { "values": ["base", "surface", "contrast"],
            "reason": "This design is drawn for plain grounds, so accent and image are not offered." }
  },
  "absent": [
    { "group": "style",
      "note": "There is no image focus here. This design places your photograph at its own shape, so nothing is cropped and there is nothing for focus to choose." }
  ],
  "dataBindings": {
    "latest": { "source": "posts", "filter": "featured:true", "limit": 9, "order": "published_at desc" }
  },
  "ghostCompat": { "minVersion": "5.0.0", "helpers": ["foreach", "get", "img_url", "date"] },
  "darkCapabilities": ["tokens", "background"],
  "previewSeed": "orbit-weekly",
  "provisional": false,
  "descriptor": {
    "archetype": "feed", "containment": "none", "ground": "surface",
    "itemCount": "many", "mediaPlacement": "top",
    "emphasis": "the first card is flagged, and nothing else is emphasised"
  }
}
```

**`bindingContext` and `compileTarget` are sets, not scalars.** `sections-inventory.md` already
declares them as sets in its own normative prose — *"`bindingContext: tags` (+ `posts` on the
designs that show them)"* — and FR-D12 / FR-D13 filter by **intersection**, which a set answers and
a scalar cannot. Both are written in **every** `design.json` — a category's designs usually share
the set, and FR-G3's "per design where a category's designs differ" is answered by each design
carrying its own; there is no category-level field to declare them once.

**`bindingContext` takes ten values and there is no `page`:**
`none · post · posts · tag · tags · author · authors · tiers · error · private`.
A page and a post are the **same resource** — on `page.hbs` Ghost's root carries `post` and `page`
as two keys onto one object. What genuinely differs is the **product**, and that is `compileTarget`.
`@site` and `@member` are universal and narrow nothing.

**`compileTarget` is a refusal, not a hint (R-7).** `any` is withdrawn wherever it was a lie. Legal
targets are `default.hbs · home.hbs · index.hbs · post.hbs · page.hbs · tag.hbs · author.hbs ·
error.hbs · private.hbs`, plus two kinds of custom template *(Story 7.16b, DW-126)*:
- **`custom-{name}.hbs`, written literally, braces and all**, means **every Routes Manager template**, whatever the user
  names it (R-7's own spelling, `ROUTE_TEMPLATE_TARGET`). Such a template is the route form — a flat root with no `post`
  and no `@page`, offered `none` and the gettable resources — so list it only on a design that binds no post field (a
  hero, a newsletter row, a get's rows); a post field there is refused at render by both emitters (FR-H7's
  `bindingRefusals`).
- **A membership page is named by its own file** — `custom-signup.hbs` · `custom-signin.hbs` · `custom-member-home.hbs`
  — never by the brace, and keeps the entry form (`{{#post}}`, A30). The context matrix calls that row
  `custom-{name}.hbs (entry)`.
Two restrictions are enforced at validation, not left to render:

- a design emitting **pagination** is restricted to paginated targets (`home` · `index` · `tag` ·
  `author`, and — Story 7.16c, R-7's "A29" — the brace `custom-{name}.hbs`: a Routes Manager template a collection or
  channel lists paginates, and on one no route lists a feed is a secondary feed whose pager is never rendered). Outside
  them `{{pagination}}` is a **fatal render**, not a warning; a membership file, named by its own file, never paginates.
- a design performing a **`{{#get}}`** excludes `error.hbs` and `private.hbs`. An error page that
  queries the database compounds the outage it is reporting.

**`darkCapabilities` says what the design does in dark, and the build checks every word** *(Story 6.1, DW-196)*.
Its words are each DERIVED from the design itself — `validateDesign` works the set out and refuses a declaration that
differs from it in either direction, or carries any other word, with one code, `dark-capabilities`, naming what is
missing, unearned or unknown:

- **`tokens`** — the stylesheet reads the pack's tokens alone: it writes **no colour literal** (a hex, or an `rgb`,
  `hsl`, `hwb`, `lab`, `lch`, `oklab`, `oklch` or `color()` call — anywhere in a value, a `var()` fallback included;
  `color-mix` over tokens and `transparent`, `currentcolor`, `inherit` are fine, and so is a `url(#fragment)`) and
  **names no mode** (`prefers-color-scheme`, `data-mode`, `scheme-light`, `scheme-dark`, `light-dark()`,
  `color-scheme`). The pack's dark palette is then the design's dark look, which is why every design must earn it
  (FR-G4, AD-30) — a stylesheet that does not is refused whether or not the word is declared. Handed no stylesheet, the
  validator asks only that it is declared. **A named colour (`white`, `red`) or a system colour (`CanvasText`) is NOT
  caught** — do not write one; the reader gains the list the day a design does.
- **`background`** — the design offers two or more Background-role values, so its ground can differ in dark (FR-D7). A
  design narrowed to one value, or locked with none (R-103), does not earn it.
- **`override`** — one of the design's own controls declares `darkOverride` (FR-F7).

The example above earns `tokens` and `background`. A per-mode image swap is not a word yet: nothing in the library
draws one, so nothing could falsify it, and the word arrives with the first design that does.

**A control is one attribute on the section root, and it is closed-valued.** Every control writes
`data-{name}="{named-value}"` on the root and the design's stylesheet selects on it — a mode-scoped one on the root
alone, declaring the root's own properties (§ `style.css`, Story 6.5). No free text,
no units, no hex outside the Style Pack, and no per-section width. A control that declares a
dependency carries **the reason** in the schema (R-33), so the sidebar greys it and prints that one
sentence, the validator refuses the value and the compiler never emits it — from one source.

#### Controls — the closed half *(Story 4.5)*

**Controls and content are two halves of one vocabulary.** The control **types** below are the only
things that write the root, and each is held to a closed value grammar. Everything a customer
types, links, picks or lists is a **content prop** in `content.json`, edited by one of the content
editors in the next part and held to its own value shape. Nothing else is a control: a text, a link, a
picture, an icon, a date or a list declared in `controlSchema` is refused as `control-type`.

The vocabulary is data in `packages/library/src/vocabulary.ts` — `CONTROL_TYPES`, `CONTROL_GROUPS`,
`UNIVERSALS`, `BACKGROUND_ROLES`, `CSS_WIDE_KEYWORDS`, `CONTROL_CAP` — and **one engine reads it for
the sidebar, the validator and both emitters** (FR-F7): `packages/section-runtime/src/controls.ts`'s
`resolveControls` is the only thing either emitter stamps on a root.

| `type` | Panel control | Value grammar |
|---|---|---|
| `segmented` | Segmented Control — pills | lowercase kebab words — `start`, `author-date` — and **two to four of them, each short enough for its pill** (R-114, below) |
| `named-select` | Named Select — a dropdown | lowercase kebab words; every choice too long for pills is one, and a short one may be |
| `stepper` | Stepper | ascending **consecutive** integers, as strings — `"2" · "3" · "4"`; never a unit and never a gap |
| `toggle` | Toggle | exactly `on` and `off` |
| `swatch-row` | Swatch Row | the pack's roles only — `base · surface · accent · contrast · image` (`BACKGROUND_ROLES`); never a colour |

Every control declares:

- **`name`** — kebab-case, because it becomes `data-{name}`. A name whose attribute is already a
  directive (`items`, `prop`) or Ghost's own `data-portal` is refused: the attribute must mean nothing
  but the control.
- **`label`** — the row title the panel prints, in words.
- **`group`** — the accordion its **role** names (R-113): `settings` · `content` · `layout` · `style`. The
  panel draws Section Settings, Content, Layout, Style and Data in that order; *Which group a setting sits in*,
  below, is the decision. **Data** is not a control group: a declared query's rows fill it.
- **`values`** and a **`default`** among them. **No CSS-wide word anywhere in a declaration** —
  `inherit`, `initial`, `unset`, `revert`, in a value, a default, a `valueLabels` key or a dependency
  — and so no `Inherit` (FR-F2, R-23).
- **`valueLabels`**, optional — the words the panel prints where a value is not already its own word
  (`start` → "Left"). An unlabelled value prints as itself with its first letter raised and hyphens as
  spaces, which is why `post-details` above labels only `author-date`. A label for a value the control does not
  have is refused as a typo.
- **`darkOverride`**, optional — the control is mode-scoped and accepts a second value in dark mode
  (FR-D7); the panel draws the moon badge with the words "Dark override" only once one is stored
  (FR-F5).

**A dependency greys, and names the value that renders while it does.** `disabledBy` is `{ control,
whenValue, reason, inForce }`: while the named control's value in force is `whenValue`, this control is
greyed with `reason` in its caption slot (P0-0, R-33), **`inForce` is the value both emitters stamp**,
and the customer's own stored value is kept and returns when the other control changes back. Setting a
greyed control answers with its reason and changes nothing. `inForce` is always one of the control's
own values; a dependency on itself, on a control the design does not declare, on a value the other
control does not have, or round a circle of two or more is refused.

**The cap is one design's own controls.** More than `CONTROL_CAP` in one `controlSchema` is refused
(FR-F3's ≈15); the universal trio, a standing control and the Data group are not counted.

**Five declaration pieces a control may carry** *(Story 9.1a, A1 spec §0·4–§0·9, P0·4a)*, each refused malformed
(`validateDesignJson`) and each read by the panel off the engine's row (`ControlRow`):

- **`set`** — the labelled group a **toggle** is drawn in: one toggle per thing (P0·4a's Actions: Sign in · Subscribe), the
  group's name above its switches, and every one of them off is the old None. A set's toggles are declared together
  (`control-set`).
- **`cap`** — a **stepper's** cap, with its reason: the stepper's last value is the design's own cap, and the sentence prints
  under it ("This bar holds four before More."), under the greyed reason too, as A1-1's panel draws the two (`control-cap-reason`).
  "Fit to width" is a toggle declared above the stepper that greys it through `disabledBy` — a measured threshold and a chosen
  number cannot both be in force.
- **`standing`** — a control outside the design's own count, like the Design picker (A1's Search: Off · Icon · Button ·
  Bar). Its value is the tag the frame draws beside the label, saying where the control stands (A1's `"ALL HEADERS"`); it
  is an ordinary closed-valued control in every other way (`control-standing`).
- **`note`** — the sentence the frame draws under the row, printed there (A1's Search: "All three forms do one thing: open Ghost's
  own search. …"); a word the frame sets in bold sits between `**` (A1's Dark mode toggle: "Site colour scheme **Auto** — the
  visitor switch is offered.") (`control-note`).
- **`modes: "both"`** — offered only when the project ships Light and Dark (A1's Dark mode toggle). On a Light-only project the
  row is ABSENT, not greyed, and both emitters stamp the control's default (`ControlEntry.bothModes`, `RenderInput.bothModes`,
  `resolveControls`); a value stored while the project shipped both is never drawn (`control-modes`). Under an owner's pinned
  colour scheme the switch is not drawn either, and the module answers that on the page (R-239) — the editor cannot see a pin
  set in Ghost yet (DW-442).

**The three universal controls — `bg`, `spacing`, `divider` — are declared once, never per design,
and in full** (`UNIVERSALS`). They sit on every section root — R-103's no-value lock below is the one
absence — are exempt from the cap, and each names its `group` like any control: all three are how a section
looks, so the panel draws them as one block at the foot of Style (R-113, whose ruled example names them there).

| `name` | Label | Type | Values | Default |
|---|---|---|---|---|
| `bg` | Background role — mode-scoped | Swatch Row | Base · Surface · Accent · Contrast · Image — **five, and no sixth** (R-103) | Base |
| `spacing` | Vertical spacing | Segmented | Compact · Comfortable · Spacious | Comfortable |
| `divider` | Top divider | Segmented | None · Line · Fade | None |

A `controlSchema` never lists one; one there is refused as a redeclaration. A design **narrows** a universal in `universals`, by name — `{
values, default?, reason }`: `values` is a subset of the universal's own, `reason` is the sentence the
panel prints, and a `default` is needed only when the narrowing drops the universal's own. Renaming,
inventing and an `Inherit` value are all refused (R-23). In the panel the values a design does not
offer are **greyed inside the live row** with its sentence; a narrowing to one value locks the whole
row at that value.

**Read a design's narrowing off its drawn panel, never off its spec's table** *(DW-111, Story 5.24a)*. R-74 makes the
export the design authority, and the drawn panel is its most specific statement of what a design offers; a spec table
written earlier in the same session can lag it. A22·14's table offers Background role as Background · Surface ·
Contrast, where `A22-14 Slide-in Card.dc.html` draws the row **locked** — a card that is its own plane (R-103's no-value
lock) — and the R-103 sweep found the same disagreement in A19, A22, A24, A25 and A31. Where the two disagree the drawing
wins, the table is not copied, and the export is never edited to agree.

**The no-value lock (R-103).** A design whose look *is* what is behind it — a header drawn over the
hero, a card that floats over scrolling content — narrows Background role to **`"values": []`** with
its reason and no default:

```json
"universals": { "bg": { "values": [], "reason": "Transparent over the hero is this design." } }
```

The row is drawn locked with **no role marked** and the sentence under it (`A1-4 Overlay.dc.html`),
`resolveControls` returns no entry for it, and **its root carries no `data-bg`** — the validator
refuses one written on the root, and neither emitter handed the schema stamps one. A design that
merely paints no ground of its own in the normal stack may lock at a value instead (`"values":
["base"]`), which looks the same on the page. Never a "None" and never a sixth role: a word in the value slot reads as a value.

**Absent, not greyed.** A control this design could **never** use is not drawn, and its group carries
one note where it would have been (P0-0, R-68): `absent` is a list of `{ group, note }`, the group one
of `settings · content · layout · style · data`, the note a sentence. The panel prints it after the group's
own controls and before the trio. It does not grey, because nothing switched it off and nothing brings
it back.

**A query is declared here and referenced by key from the markup** — never written into an
attribute. That is what makes AD-36's "validated, never interpolated" hold by construction: there is
nowhere in the markup a filter could be composed. A key is a lowercase identifier and never a source
name (`posts`), which a `data-repeat` would read as a context path; every declared query must be
referenced by a `data-repeat`, so a misspelt key (`latst`) fails as an unreferenced declaration. The
query's `limit` is the only limit: a `data-repeat-limit` on the same element is refused as a second
copy of one number. **Rows are a space apart where they are inline** *(Story 7.34, DW-333)*: Ghost prints a line break before each
row and after the last, however the source touches, and since 7.34 the canvas writes the same. It shows only between inline
rows; where a design wants none, its rows are flex or grid items. **R-20's hand-picked order** is `"ids": ["…", "…"]` in place of `filter`,
`limit` and `order` — one single-id get per entry, in that order, with no cap; the panel warns
past 25 (Story 5.19's Source panel), the validator does not.

**R-108's fixed query** *(Story 4.10)* is `"fixed": true` beside a declared `limit` **and** `order` — a hero
that always shows exactly one post: `{ "source": "posts", "limit": 1, "order": "published_at desc", "fixed":
true }`. A `filter` may sit beside it — `fixed` fixes the number and the order, nothing else — so the panel offers no Show
and no Order for it, and a
Count or Order stored under the same key (another design's, carried back by Story 5.11's shuffle) is never
folded in — `withData` treats it exactly as it treats `ids`. The theme's `{{#get}}` is the ordinary one; `fixed`
is the editor's, never Ghost's. Refused (`bad-get-fixed`): `fixed` that is not `true`, `fixed` beside `ids`, and
`fixed` without both `limit` and `order`.

#### Which group a setting sits in — R-113 *(Story 4.10, the owner's test)*

**Every setting sits in the accordion its role names, and nothing is pinned above them.** The panel draws Section
Settings, Content, Layout, Style and Data, in that order, each only when it holds something. The owner's words:
Content is "any content changes", Style "any visual/design changes", Layout "any layout changes", Data "controls to
choose source of data", and Section Settings holds only a setting that fits none of those. His ruled example is the
reading every other decision follows: Three Up puts its words, **Excerpt**, **Meta** and **Tag** in Content, **Per
row** and **First cell** in Layout, and **Image ratio** with the three universal controls in Style; Rail puts **On
scroll** alone in Section Settings, "which is how the header behaves, not its content, look or layout".

**Decide by asking, in this order — the first yes wins.** A behaviour is none of the first four, even when it draws
something (a close button, a lightbox), because the owner's own example sets it apart as "how the header behaves, not
its content, look or layout" — so each question below is about a setting that is not a behaviour.

1. **Data** — does it choose *which* Ghost content fills a list or a slot, how many or in what order? Where a list of
   items comes from (posts, tags, authors, staff, tiers, the site's navigation), a filter, the tag or author a list
   draws from, hand-picked posts, a count or order of Ghost items, what a query does when it finds nothing. A
   declared query's rows are the Data group; a design's own control never is (`control-group` says so).
2. **Content** — does it change *what* the visitor reads, sees or can press? A part shown or hidden, how much of a
   text shows (lines), which details or words appear, where one value comes from (typed, or the site's own
   description or member count; "From the excerpt · Off"), how many of the items already there show, and every
   authored text, link, picture and list.
3. **Layout** — does it change *where* things sit, or how far the section reaches, with the same content and the same
   look? Columns and items per row, alignment, which side a picture or a column sits on, the order and position of
   parts, splits, a cell spanning columns, the width or height of the section or of a region in it — a band, a bar, a
   cover, a tile, a card, a column — whatever its values are called, bleed against contained, how much one part
   overlaps another, how many items stay in view before the rest fold into another place in the section.
4. **Style** — does it change *how it looks*? The size of a thing inside the section (type, icons, avatars,
   thumbnails), image ratio and crop and focus, the treatment of cards and planes, rules, dividers, markers,
   shadows, scrims and tints — and where such a decoration sits (Rule: None · Above the tag · Below the meta) — the
   form a part takes (Button · Text link; Dots · Numbers; Outline · Solid), hover appearance, a picker of a design
   for a part, and **all spacing** — padding, gaps, insets, density, and a row's height or a band's inner depth that
   is its padding — because the ruled example puts Vertical spacing here.
5. **Section Settings** — none of the four: how the section *behaves*. What happens over time, while scrolling or on
   interaction, or who and where it is shown to: sticky or shrink on scroll, autoplay, loop, speed, count-up and
   reveal motion, a lightbox on click, dismissible, open on load, where a form sends what it collects, what one member
   state is shown, what the section does when the site has members or commenting switched off, member visibility
   wherever a panel carries it (the Layers panel or this one is Story 5.4's to settle).

**The tie-breakers.**

- **A setting that mixes Off, None or Hide with other values takes the role of what its other values change.**
  Avatar: Off · Small · Medium · Large is Style; Excerpt: Off · One line · Two · Three is Content; First cell: Off ·
  Spans two columns is Layout. A plain On · Off or Show · Hide of a part is Content — unless the part is a
  decoration (a rule, a scrim, a shadow), which is Style, or a behaviour, which is Section Settings.
- **Judge by the values and what the setting does, never by its title.** The export gives one title different
  settings in different categories — "Order: Newest · Oldest" chooses Ghost's rows (Data), "Order: Value first ·
  Label above" arranges a stat (Layout) — so **a title holds one group within its category**, except on a design the
  register names, and nothing holds a title across categories. **A control's `name` is the author's own word, and it
  holds one type, value set and group across the whole library** (R-53 as ruled, `categoryControlUnion` handed every
  design): two settings that differ take two names, as Centred's author line is `byline` beside Three Up's `meta`.
  The words a value prints are each design's own, from its frame — the export prints `center` as Centred on A22 #1
  and as Centre on A24 #1 — so R-53 compares values, never their words.
- **A region's size is Layout; the space inside or between is Style.** A band's, bar's, tile's or cover's height is
  Layout even on the Compact · Comfortable · Spacious ladder; a row's height that is its padding, a band's inner
  depth, a card's padding and a gap are Style.
- **A pressable part is Content; a decoration beside words is Style.** Dots and arrows that move a carousel are
  Content; an arrow or glyph after a link's words is Style. A different thing to press (a button, or a form with a
  field) is Content; the same thing drawn two ways (Button · Text link) is Style.
- **A list's source is Data; one value's source is Content.** "Source: Authored · From posts" is Data; "Value source:
  Typed · Member count" is Content. How many Ghost items a query fetches is Data; how many of what is already there
  shows ("Tags shown", "Quotes shown") is Content.
- **Who is reading, and what the site allows, is Section Settings; an empty query is Data.** "When members are
  disabled" and "Free members: the prompt only" are Section Settings; "When nothing matches" is Data.
- **Hover appearance is Style; what a click does is Section Settings.**
- **Inside a group, a design's controls keep their declared order**, and a control greyed by another in the same
  group is declared after it (`dependency-order`), so the reason under a grey row points up at a row already read.
  Across groups the panel's group order decides and a dependency is legal — the export's Three Up greys "Three lines"
  at Per row Four, a Layout row below Content — so its reason names the setting that greys it, as every drawn reason
  does.
  A design's root carries its controls in the same order, so declaring them in a new order re-baselines its snapshot.

**The kinds of setting the library has, and where each goes.** Swept from every category of the design export —
the examples are its own titles:

| Group | What it holds | Titles from the export |
|---|---|---|
| **Section Settings** | how the section behaves: over time, on scroll, on interaction, for whom and where | On scroll · Dismissible · Shows on · Speed · Interval · Transition · Count up · Lightbox · Open on load · Sticky head · Collapses to Menu · Member visibility · When a member is signed in · When members are disabled · Where it goes |
| **Content** | what the visitor reads, sees or can press, and where a single value comes from | Eyebrow · Description · Blurb · Excerpt · Meta · Tag · Label · Attribution · Numbering · Controls (Dots · Arrows) · Rail contents · Show date · Rows shown · Value source · Caption (From Ghost · Hide) · Group by · Back to top |
| **Layout** | where things sit and how far the section reaches | Alignment · Columns · Per row · Split · Division · Image side · Rail side · Text position · Head column · Foot · Overlap · Card width · Band width · Band edges · Measure · Height · Band height · Bar height · Nav items before More |
| **Style** | how it looks, and every kind of spacing | Title size · Name size · Image ratio · Crop · Image focus · Scrim · Rules · Divider · Separator · Marker · Cards · Plane · Button · Action (Button · Text link) · Link style · Pagination style · Card padding · Band padding · Inset · Gap · Density · Row height |
| **Data** | which Ghost content fills a list or a slot, how many, in what order, and what the query does when it finds nothing | Source · Content source · Filter · Tag or author · Hand-picked posts · Which post · Count · How many · Batch size · Order · Tiers · Nav children · When nothing matches |

**The register — `packages/library/control-groups.json`.** Every setting the export declares is filed there under its
category and the title the panel prints, with its group; where one design's setting of a title does something else
(A21's "Portrait" is Circle · Rounded square, and on 10 Directory Show · Hide), the entry names that design. It was
made on 2026-09-15 by two independent passes over the whole export against this rule, each disagreement settled into
the rule's words above, and one more sweep for one group per kind across categories (Story 4.10's `## Verification`
records the run). **A category story reads its designs' groups from it.** `tools/check-snapshots.mjs` holds every
built design's control to the entry its title names, and **fails a control whose title has no entry, or whose title
its own frame does not draw** (R-74): the story that gives a setting a title the register does not carry adds it, with
its group, so a setting cannot leave its group by being renamed in the same edit. A title filed under Data is a
query's setting, declared in `dataBindings`, never a control. **"Member visibility" is filed under Section
Settings and is not a control either** (R-124, 2026-09-18): who a section is shown to is stored on the placed instance
(`memberVisibility`) and handed to the render door as `RenderInput.visibility`, which gates the root on both emitters;
declaring it in a `controlSchema` would stamp a second, inert `data-member-visibility` on the root through
`stampControls` and give the value two homes that can disagree. Each title is the one the design's drawn panel prints
(DW-111) — the check reads the frame's own row, the title with one of the setting's values beside it (a toggle's
switch), so relabelling a setting to another row's title fails unless the two rows share a value's words or are both
switches, when the group change shows in `design.json` — and a labelled group's rows are filed under the titles
the panel prints ("Actions › Sign in" is "Sign in"); a few entries are fields (an icon slot, an authored list), which
are Content wherever they sit.

**When the export's titles would repeat in one panel** (R-13: one panel prints one title once, its accordions'
titles included), the export's usual practice decides which gives way:
- **A setting and a field** — the setting keeps its title and the field takes one of its own, as the export does in
  A27–A31 ("Heading text", "Description text", "Eyebrow text") and A22 #1 does ("Blurb text"). A17's "Title: Large ·
  Display" therefore stays "Title", and A17's Title field gives way when a design with that setting is built. Where a
  frame draws the pair apart another way, its words stand (A4-10's "Show how long it runs" beside its "How long it
  runs" field; A10-12's "Show marker" beside "Marker").
- **Two settings, or a setting and its accordion** — one takes the export's own other title for that setting: A4 #9's
  button style, drawn "Primary action" beside its Primary action toggle, is filed as "Action style" (A6's word), and A34
  #9's "Content" has A34's "Contents". With no other title in the export (A24 #15's and A34 #3's "Layout"), the story
  that builds the design names it. The register files a rename per design —
  `"Action style": { "group": "style", "renames": { "9": "Primary action" } }` — and the frame check reads the drawn row
  it replaces.
- Every such title is the owner's to see, under Questions for the owner (R-83), in the story that builds it. DW-166
  lists the repeats the export draws, category by category.

**Data appears when a design declares a query — or is a feed.** The ruled example also listed "Data — Show, Order" for
Three Up; its feed declares none, so since Story 5.19 its Data group is the ENGINE's and never a declaration: the main
feed's is its Count alone, greyed at the project's Posts per page (D5c), and a secondary feed's is P0·5's whole group —
Source · the tag or writer · the picked list · Count · Order (*A feed design, and what a secondary feed does to it*,
below). "Show" is **Count** everywhere (R-170).

#### Pills or a dropdown — R-114 *(Story 4.10, the owner's test)*

**Pills are for short choices.** The owner's words: "Any property where the values are larger … we should show a
dropdown. With these large values, the pill design looks bad." A `segmented` control draws its values as pills of
equal width across the 280-wide panel, so it offers **two to four values, each at most `PILL_CHARS` characters, each
fitting its pill on one line with 2 px to spare either side**; anything else is a `named-select`. The validator
refuses the rest as `pill-words`, naming the value.

- **Characters, as he measures it:** "Spans two columns" is too long for pills (his example); "Flush left · Centred"
  and "Full bleed · Inset" are not — short phrases stay pills. The measure below also refuses his example, but by a
  pixel and a half: the cap is what keeps it a dropdown whatever the panel's width.
- **And a measure, because a word never wraps:** it widens its pill and squeezes the others. Eleven letters fit one
  of three pills as "Comfortable" (73 px, and 2 px either side, in 77.7) and do not as "Wholesomely" (80 px). `pillWidth` sums each
  character's width in the pill's own type, measured on the deployed panel, against the narrowest track the panel
  draws — with its own scrollbar showing. The deployed harness (`tools/probe/run-verify-pilots.cjs`) compares those
  widths with what the browser draws, so a font or size change is caught.
- **Checked against the whole export on 2026-09-15:** of the value sets it draws as pills, only the long phrases
  become dropdowns ("Spans two columns", "Above and below", "Comfortable 44"); the universal controls keep their pills.
- A short choice may still be a dropdown where its drawn panel draws one (DW-111); only a long one must be.
- A stepper, a toggle, a swatch row and a dropdown are never measured.

### `content.json` — one per **category**

```json
{
  "category": "a17",
  "props": {
    "title":      { "label": "Heading", "type": "richtext", "marks": ["strong", "em"], "default": "Latest posts" },
    "subtitle":   { "label": "Subheading", "type": "richtext", "marks": ["strong", "em", "u", "a"],
                    "tokens": ["members"], "default": "Read by {members} people." },
    "nextIssue":  { "label": "Next issue", "type": "date", "default": "2026-10-01" },
    "cta.label":  { "label": "Link text", "type": "text", "default": "View all" },
    "cta.url":    { "label": "Link", "type": "url",  "default": "/archive/" },
    "logos":        { "label": "Logos", "type": "array", "item": "logo", "min": 2, "max": 12,
                      "atMin": "A logo wall needs at least 2 logos.",
                      "atMax": "The wall holds 12 logos. Remove one to add another.",
                      "default": [{ "name": "Harbour Press" }, { "name": "Northline" }] },
    "logos[].src":  { "label": "Logo", "type": "image" },
    "logos[].alt":  { "label": "Logo description", "type": "text", "default": "" },
    "logos[].name": { "label": "Partner name", "type": "text", "default": "A partner" },
    "logos[].icon": { "label": "Icon", "type": "icon", "default": "star" }
  }
}
```

Every prop carries a **`label`**, the field title the panel prints, and a **`type`** — one of the
content editors below (`PROP_TYPES`).

`props` is **flat and keyed by dotted path**. A prop inside an authored repeat is written **in full**
— `logos[].name`, never a relative `name` — which is what lets the markup be read without a tree
walk, and what makes the directive readable on its own line.

**A prop declares which inline binding tokens it accepts, and nothing else in braces is substituted**
(R-27). `subtitle` above accepts `{members}` and only `{members}`; the editor shows exactly that set,
and `{anythingElse}` a customer types stays **literal text**. The token set is closed —
`members · term · n` — and free-form substitution is refused: an untrusted string reaching a
substitution pass is AD-36's subject, and an allow-list by construction is the only shape that
closes it rather than filtering it. A `richtext` prop also carries a per-prop **mark** allow-list
over the four permitted marks — `strong · em · u · a` (AD-4) — and a `url` prop's authored default
must pass the scheme rule as written, since a default is the author's text and not a visitor's.

**There is exactly one token that is not per-prop, and a design never declares it** (R-182, Story
5.16a). `{page_number}` is accepted by **every** `text` and `richtext` prop, because it is about the
page rather than about the section: a design that lists it in `tokens` is refused by name
(`bad-inline-token`), since it has it already. Where the *editor offers* it is narrower than where it
is accepted — only while the canvas shows page 2, and never in a site-wide section (R-186, R-187) —
but a customer may type it anywhere, and it substitutes by one rule everywhere. Nothing an author
does turns it on or off; nothing a design ships contains it.

**Every token a prop declares must carry a one-line description** (R-185). The panel reaches every
placeholder from one `{}` button beside the field's label, whose menu prints that line under the code,
so a token with no line is a row that explains nothing. The lines live in one map — `PLACEHOLDERS` in
`packages/library/src/vocabulary.ts` — and a declared token missing from it is refused
(`no-placeholder-description`). Add the line in the same change as the token.

**Where `{page_number}` does not reach, and it is the one place:** the text of a prop that sits
**inside a `data-repeat`**. On the theme a repeat becomes `{{#foreach}}`, which changes the Handlebars
context, and the emitted constant reads `pagination` off the page rather than off the row — so it
prints empty there while the canvas would print the number, and the two emitters would disagree. No
design does this today (an authored array's props are expanded by `expandItems` on **both** emitters
and never become `{{#foreach}}`; a `data-repeat` is for Ghost's own rows, whose text is `data-bind`).
The `@root`-qualified form would survive the block, and gscan refuses it as an **error** on both
majors — `GS120-NO-UNKNOWN-GLOBALS`, measured in `MEASUREMENTS.md` §49 — so the constant cannot spell
it. **If you need editable text inside a Ghost repeat, do not put a page number in it.**

**And this note has a check behind it** (ruling **R-188**, the owner, 2026-09-23): `tools/stress/test-vocabulary.mjs` sweeps every design on disk and fails the day an editable prop appears inside a `data-repeat`, naming the design and pointing back here. It forbids nothing — it makes sure the decision is made on purpose rather than discovered by a customer. If the shape you need is legitimate and never wanted a page number, change the check with the design and say so here.

**Two brace grammars, deliberately.** R-27's tokens are for the **customer's** text in a content
prop: the prop's own declared names from `INLINE_TOKENS`, plus `{page_number}`, which every text prop accepts
undeclared (R-182). A `{…}` in a **design-authored** directive value — `data-text`,
`data-bind-attr` — is a **binding path** under AD-36's path grammar, because the author is naming a
Ghost value, not typing prose. They share a spelling and nothing else.

#### The content editors — the other half *(Story 4.5)*

A content prop's `type` selects the editor the panel draws for it and the **value shape** it stores.
The controls' closed-value rule is not theirs — a heading is free text, a link is a record, a picture
is an id — and each shape has its own rule instead, enforced where the value is rendered.

| `type` | Editor | What it stores | How it renders, on both emitters |
|---|---|---|---|
| `text` | Text Field | a string | `data-prop` — text; into an attribute through `data-prop-attr` |
| `richtext` | Text Area | a string, or `{ text, marks? }` over the prop's own mark allow-list (AD-4) | `data-prop` — through `marks.ts`'s serializer; since Story 5.3 the panel's Text Area is a rich field run by the same controller as the canvas (`apps/web/lib/inline.ts`), so an edit moves the marks with the text rather than dropping them, and a `\n` in the value is a `<br>` on both emitters. A `text` prop's one-line field still edits through `editText` |
| `url` | Link Picker | a **link record** — a bare string is `{ href }` | `data-prop-attr="href:…"` — through `linkAttributes`, below |
| `image` | Image Picker | an **asset id** — `feature-03`, never a URL | `data-prop-attr="src:…"` — the id resolved **only** through `RenderInput.assets` (AD-27(b)); an id with no entry, or a URL stored in its place, is unset |
| `icon` | Icon Picker | a **Tabler icon name** — `rocket`, or `heart-filled` for the filled drawing | `data-prop` on an empty element — drawn inline, below |
| `date` | Date Picker | **`YYYY-MM-DD`**, the site's wall-clock day, stored unconverted (a real calendar day, checked by arithmetic — `isIsoDate`) | `data-prop` prints it as text and `data-prop-attr="datetime:…"` writes it, both unconverted; anything else is unset. A written-out, localised date is a later story's |
| `array` | Item List | a list of item objects | `data-items` — one copy per item (§3, row 1) |
| `switch` *(9.1a)* | P0·4's Show, inside its action card | `true` or `false` | `data-show` — off, the element is left out on both emitters |

`data-prop` takes `text`, `richtext`, `icon` and `date` props; `data-items` takes an `array`; `data-show` takes a `switch`.

**A member-aware action is flat props grouped by one record** *(Story 9.1a, P0·4)*. Show, Label and Link per audience — Logged
out · Free · Paid — are what the customer writes, so they are content: a `switch`, a `text` (P0·4 draws every action label
plain, which is DW-179's narrowing) and a `url` prop per audience, and `content.json`'s `actions` names them, one record per
action, with the Actions toggle that switches the whole slot:

```json
"actions": { "subscribe": { "title": "Subscribe", "control": "subscribe",
  "anonymous": { "show": "ctaShow", "label": "ctaLabel", "link": "ctaUrl" },
  "free": { "show": "ctaFreeShow", "label": "ctaFreeLabel", "link": "ctaFreeUrl" },
  "paid": { "show": "ctaPaidShow", "label": "ctaPaidLabel", "link": "ctaPaidUrl" } } }
```

The markup draws one element per audience, each behind its server-side gate and its Show:

```html
<a class="x__cta" data-members="free" data-show="ctaFreeShow" data-prop="ctaFreeLabel" data-prop-attr="href:ctaFreeUrl">Upgrade</a>
```

Every per-audience action is a `{{#if @member…}}` block on the theme and the handed visitor on the canvas — nothing reaches a
browser to swap. The panel draws the record as P0·4's card under its toggle and never as rows (`ActionModel`); a record naming
a prop of the wrong type is refused (`action-record`). An authored list inside an item — a menu child's own links — is
declared path by path (`children[].children[].label`), every list on the path an `array` (`orphan-item-prop`).

**Every word a visitor reads that the customer writes is `richtext` with the four marks** *(DW-179, Story 5.24a)*. P0's
rule is that a text field takes bold, italic, underline and link unless its spec says otherwise, and that *"silence is
not a narrowing"* (`P0 Editor Primitives - Spec.md:131-149`); every category spec gives its visible authored words the
P0·1 toolbar. So a category's content model declares a heading, an eyebrow, a standfirst, a button's or a link's words,
a proof line and every other visible authored string as `richtext` over `strong · em · u · a` — a `text` prop shows no
toolbar on the canvas and holds no mark — and narrows the list only where its spec narrows it. **A label that is itself a
link narrows `a` away**, because an `<a>` cannot hold another. `text` stays for words a visitor never reads as prose: an
image's `alt`, a value written only into an attribute, a label the page never prints. The pilots were written before
inline editing and declare some visible words `text` (A1 `ctaLabel`; A4 `eyebrow`, `headline` and both action labels;
A17 `eyebrow`, `linkLabel`; A22 `buttonLabel`, `proofLine`, `subscribedText`, `manageLabel`); each category's own
content-model story puts its pilot right (AD-35).

**A Text Field is one line; a Text Area takes line breaks** *(Story 5.3)*. A `text` prop's editor is an
`<input>`, which cannot hold a `\n`, so a line break typed on the canvas would be lost at its next panel
edit; a `richtext` prop's is a rich Text Area, where Enter and Shift+Enter store a `\n` that both emitters
write as `<br>`. A `text` or `richtext` prop may also declare **`maxChars`**, a whole number of at least 1
that no authored `default` — nor, on a catalog-linked prop, the catalog's own string — may exceed: typing and
paste stop there, on the canvas and in the panel, and the field says which — "{Label} holds {n} characters." It
counts UTF-16 code units, as `String.length` does, so an emoji counts two. A token chip that would not fit whole
is refused whole, never cut. And `data-inflozo-*` is the editor's own prefix — its editing stamps and the state
marks its chrome is keyed on — so a design never writes one.

**An `a` mark whose record names no destination writes no anchor** *(Story 5.3, DW-120)*: its words stay and
the mark is dropped, which is the `url` prop sink's rule for an unset link (FR-F8) at the other sink.

**A typed link is drawn by the pack, unless the design draws it** *(Story 5.14, R-173)*. The anchor an `a` mark
writes has no class, and the token block gives every such plain link the pack's `--link-color` and
`--link-decoration`. On a contrast, accent or image ground the link keeps that ground's words, so it never
disappears. The rule sits at zero specificity (`:where`), so a design that wants its own link look writes it with
any selector at all (A4-13's `.a4-13__sub a`) and wins. It must then draw that look on every ground it offers,
because the token block's ground rule no longer reaches it. A design that writes nothing gets the pack's link.

**The ground is read from `data-bg`**, the Background role in force, and from nothing else. So a design whose own
ground is not the page's (a Contrast Band, a Cover or Full Bleed over a photograph, a bar on the accent) must do
one of two things. It locks the Background role at that ground, as the export's specs do ("the locked Background
roles make the ground claims real"). Or it writes its own link rule. With the role left at Base, a typed link on
an inverted ground takes the page's link colour, and in Paper's light mode that is ink on ink. A panel inside the
section with a fill of its own is the same case: the token block knows only the section's ground.

**A section whose Background differs in dark keeps its link look too** *(Story 6.5)*. In a shipped theme its root
still carries the LIGHT `data-bg`, so the token block's ground rules would draw its links for the light ground. The
section's per-instance rules therefore add a plain link's look for the dark ground (`GROUND_LINKS`, the same
declarations those ground rules write) at specificity (0,0,1): above the token block's zero, and below any link rule a
design writes for itself, which keeps winning. A design that draws its own links already reads its ground from its
own properties, so nothing more is asked of it.

**A link is one record, and a `url` prop and an `a` mark hold the same one** (AD-4, FR-F6):

```json
{ "href": "https://orbit-weekly.example/the-night-shift-at-the-port-of-algeciras/",
  "ref": { "kind": "post", "id": "905700000000000000000001" }, "newTab": false, "rel": ["sponsored"] }
{ "portal": "account/plans" }
{ "search": true }
```

Exactly one of `href`, `portal` and `search` is the destination. `portal` is one of the Portal
actions in `PORTAL_ACTIONS` — `signup · signin · account · account/plans`, offered as Sign up · Sign in
· Account · **Upgrade**, which is `account/plans` and never `upgrade`. `search` is exactly
`true`. `ref` is the internal resource the link was picked from, kept for Epic 7's compile-time
re-validation; the render reads `href`. `newTab` and `rel` are part of the **stored** record, `rel`
from `nofollow · noreferrer · sponsored` (`LINK_RELS`), and both act only on an `href` — they could
never act on a Portal modal or the search popup (R-68).

**A link becomes attributes in exactly one place** — `linkAttributes` in
`packages/section-runtime/src/marks.ts`, which the `a` mark and `data-prop-attr="href:…"` both call. *(Story 5.20)* A
Portal record that asks to join is also gated there, by its destination (`linkGate`, R-4 — see row 4's member asks):

| Record | Emitted |
|---|---|
| `{ "portal": "account/plans" }` | `href="#" data-portal="account/plans"` |
| `{ "search": true }` | `href="#" data-ghost-search` |
| `{ "href": "https://x.example/", "newTab": true, "rel": ["sponsored"] }` | `href` through the scheme rule, `target="_blank"`, `rel="noreferrer sponsored"` — `noreferrer` is added for a new tab, and the list is sorted |
| a Portal action outside `PORTAL_ACTIONS`, a `search` that is not `true`, an empty `href` | **nothing — an unset link** |

`href="#"` is right for Portal and search because both scripts cancel the click themselves (read in
source, `MEASUREMENTS.md` §29c); with JavaScript off nothing happens. `javascript:` and every other
unsafe scheme is `#` (AD-36 1), and a rel outside the list is dropped. **An unset link is an unset
prop**: give a link a customer may leave empty `data-empty="hide"`, and it is absent on the canvas and
in the theme until a destination is set — FR-F8's "renders nothing until a destination is set".

```html
<a class="cx__link" data-prop="archive.label" data-prop-attr="href:archive.link" data-empty="hide">Browse the archive</a>
```

**An icon is Tabler's drawing, inline where it is used, once per use** (R-26, R-104) — no sprite and
no icon font. The runtime is **handed** the lookup — `iconDrawing` from `@inflozo/library/icons`, as
`RenderInput.icons` — and never imports the drawings; a design with an `icon` prop rendered without it
**refuses by name**. The element's content becomes an `<svg>` in Tabler's own wrapper — for an outline
a 24 viewBox, `fill="none"`, `stroke="currentColor"`, stroke 2 with round caps and joins; for a
`-filled` key `fill="currentColor"` — with `aria-hidden="true"`, because a section's icon is decoration
beside its words. **Every `<path>` is rebuilt from attributes that pass their grammar**, so a drawing
carrying anything else is not emitted (AD-36); a name not in the set is an empty slot, removed with
`data-empty="hide"`.

```html
<span class="cx__icon" data-prop="features[].icon"></span>
```

**The set is every Tabler icon, outline and filled** (R-104), each under the category Tabler files it
in. It is vendored data, not a dependency: `packages/library/icons/tabler.json`, written by `python3
tools/vendor-icons.py` from the pinned `@tabler/icons` tarball after checking its integrity and its MIT
licence, with **Tabler's licence verbatim beside it in `packages/library/icons/LICENSE-tabler.txt`**
(and exported as `TABLER_LICENSE`). `packages/library/src/icons.ts` is the code half — `iconDrawing`,
`ICONS` (names, categories and tags, without the drawings), `ICON_CATEGORIES` (derived from the set)
and `filledKey` — on its own `exports` subpath, so importing the vocabulary never pulls the drawings.
An icon prop's authored `default` must be a name in the set.

**An authored list declares its bounds, and says each in a sentence.** On an `array` prop: `item`,
the noun the panel uses ("+ Add logo"); `min` and `max`, whole numbers with the floor at or under the
ceiling and the starting items between them; `atMin`, the sentence Remove answers with at the floor,
and `atMax`, the sentence Add greys with at the ceiling — **each in the category's own words, never
written in code**. A floor above zero needs `atMin`, and a ceiling needs `atMax`; bounds on a prop
that is not an array are refused. At the ceiling Add and Duplicate are refused with `atMax`. **Remove
never greys** (R-12): at the floor it stays active, removes nothing and answers with `atMin`. A new item
lands last carrying its item props' defaults — `logos[].name`'s "A partner" — never an empty shell.
Reorder is drag or `⌥↑`/`⌥↓`, announced as "Moved to position n of N".

**A Ghost-bound repeat is never an Item List** (FR-F1): a `data-repeat` over a declared query gets the
Data group instead — a Count from 1 to 100 (FR-H2) and, for posts, an Order of Newest · Oldest — and
a hand-picked `ids` query has neither, nor has a `fixed` one *(Story 4.10, R-108)*. Both fold into the query
through `withData`, so the canvas rows and the theme's `{{#get}}` read the same numbers.

### `style.css`

Plain CSS consuming **Style Pack custom properties only** — `var(--…)`, flat, no nesting, no
generated class names, no CSS-in-JS, and **explicitly outside any Tailwind processing**: utility
classes are structurally incompatible with token-only styling. Every control appears as an attribute
selector on the root (`.feed[data-cols="3"] .feed__grid { … }`) — **except a mode-scoped one, which is
written as the next section says.**

**Every class a design writes is its own** *(Story 7.1)*: the root is `{category}-{n}` (`a22-1`), and every other class
begins with `{root}__` or `{root}--` (`a22-1__field`, `a4-13__action--primary`). The compiler concatenates every placed
design's stylesheet into one `assets/css/screen.css` and never rewrites a class name (AD-3 — no generated classes), so
this rule is what keeps two designs' rules from ever meeting; `tools/check-snapshots.mjs` holds both halves over every
design, beside a control — every class `index.html` authors, and every selector in `style.css`, which must name the
root (`.a22-1`, `.a22-1__field`, never a bare `p` or another design's class). A class a renderer writes at compile
(an icon's, a members class) is the runtime's and is held by its own tests. A comment in `style.css` is the author's and ships to no one: the compile strips every one
(`stripCssComments`), so the theme's stylesheet carries no comment but `/* Tokens */` at its top and a header `/* {Category} · {Design} */`
over each design.

**A card's interior is never a design's** *(Story 7.13, FR-Q7)*. The Ghost cards inside `{{content}}` are styled by the
theme's `assets/css/cards.css`, which every theme carries: D12's two width rules, then Ghost's own stylesheet for each
card the customer designed in **Editor cards**, then that card's settings. A design may style the column a card sits in
(A25's half of the PRD's ownership line); the card's interior is A33's, through the card module. `default.hbs` links
`css/cards.css` **before** `css/screen.css`, both before `{{ghost_head}}` (AD-18), so a design's rule on a `.kg-*` class
it legitimately styles comes after both and wins — without `!important`, which the compiler refuses anywhere but inside
Ghost's own block, and which the validator therefore refuses in a design's `style.css` (`stylesheet-important`), so an
author meets it in `pnpm check` rather than at a customer's deploy.

#### A mode-scoped control: one root rule per value, declaring the root's own properties *(Story 6.5, AD-30, DW-195)*

A **mode-scoped** control is one that takes a dark override (FR-D7): the Background role (`bg`), and any control
of a design's own that declares `"darkOverride": true`. The DECLARATION decides, never the name. A shipped theme has
**one markup for both modes** — the editor previews dark by re-stamping the root, but a visitor's browser decides the
mode, so a section whose Background is Contrast in dark still carries its light `data-bg` there. A rule keyed on
`[data-bg="contrast"]` can never fire for it. So a design states **each value as custom properties on its root**, and
the token block writes the dark value's set for that one section (`darkOverrideCss`, on its `data-instance` hook,
under the same conditions that make the page dark).

**The rule** (`validateDesign`'s `mode-scoped-rule`, which refuses anything else, naming the selector or the value):

- A selector that names a mode-scoped control's attribute is **exactly** `.<root>[data-<name>="<value>"]` — the root's
  class (the markup's first element's first class) and that one attribute, nothing before or after, one compound per
  rule, at the top level (never inside `@media` or another rule).
- It declares **custom properties only**, each named `--<root>-…`. It can never re-point a pack token, which would
  recolour every panel and field that sits on its own fill; its values are token expressions (`var(--…)`,
  `color-mix(…)`, `transparent`, `initial`).
- Where two or more values are offered, **each has exactly one such rule, and all declare the same property names**,
  so an override replaces the whole set. A value that paints nothing declares its property `initial`, and the reader
  falls back: `background: var(--cx-tint-bg, var(--bg-elevated))` keeps `tint: none` under the card style's look.
- **Every other rule reads those properties and names no mode-scoped value.** A descendant rule on the ground
  (`.x[data-bg="contrast"] .x__title`) is refused. **And no other rule DECLARES one** — not `.x:hover`, not a
  descendant — and two mode-scoped controls never share a property: the canvas would settle the clash by the cascade
  and a visitor's per-section rule by its higher specificity, so the two could draw different looks *(Story 6.5's
  Review)*. A state's own look is a second property the root rules declare (`--x-hover-mark`), read under `:hover`.
- **As written:** the value in double quotes (`[data-bg="contrast"]`, the form the reader matches), each value's
  parentheses closed (an unclosed `var(` would swallow the token block it is copied into, so it is refused), and a
  long value may wrap over lines. A control that offers **one** value needs no root rule at all. A stored override
  whose value the stylesheet states no rule for is refused when the theme's block is written (`darkOverrideCss`
  throws, naming design and value) — never drawn as the light value.

A22 #1 (Base, Surface, Contrast), abridged:

```css
.a22-1 { background: var(--a22-1-ground); color: var(--a22-1-ink); }
.a22-1[data-bg="base"] { --a22-1-ground: var(--bg-page); --a22-1-ink: var(--text-body); --a22-1-quiet: var(--text-muted); --a22-1-field: var(--bg-surface); --a22-1-cta: var(--button-fill); --a22-1-cta-text: var(--button-text); }
.a22-1[data-bg="surface"] { --a22-1-ground: var(--bg-surface); --a22-1-ink: var(--text-body); --a22-1-quiet: var(--text-muted); --a22-1-field: var(--bg-page); --a22-1-cta: var(--button-fill); --a22-1-cta-text: var(--button-text); }
.a22-1[data-bg="contrast"] { --a22-1-ground: var(--bg-contrast); --a22-1-ink: var(--text-on-contrast); --a22-1-quiet: var(--text-on-contrast); --a22-1-field: var(--bg-surface); --a22-1-cta: var(--text-on-contrast); --a22-1-cta-text: var(--bg-contrast); }
.a22-1__eyebrow, .a22-1__blurb, .a22-1__note, .a22-1__proof { color: var(--a22-1-quiet); }
.a22-1__field { background: var(--a22-1-field); }
.a22-1__button { background: var(--a22-1-cta); color: var(--a22-1-cta-text); }
```

A property read with no fallback is declared by construction, so `tools/stress/test-vocabulary.mjs` accepts a
`var(--a22-1-ground)` the way it accepts a pack token. **Mind the cascade when a value's rule sets a property only on
one ground**: a hover rule that also set `outline-color` on Contrast becomes a hover rule reading a property that is
`initial` elsewhere — and an `initial` read with no fallback is the property's initial value, which overrides any
lower rule. A24 #1 keeps its focused link's underline colour in a rule BEFORE its hover rules for that reason. The
refactor that moved the library to this rule was proven to move no pixel by comparing every element's computed style,
both modes, every reference pack, hover and focus forced (Story 6.5's Verification).

**The hook is the emitters' alone.** `data-instance` is stamped by both emitters on a root whose dark override is in
force (`darkHook`: a hash of the section's `template_key:instanceId`); a design never writes it in its markup or
selects on it (`instance-attribute`), and no control may be named `instance` (`bad-control-name`). The same holds for
`data-site-logo`, the stamp on a picture of Ghost's logo that the dark logo rule selects *(Story 7.11,
`site-logo-attribute`; § the binding example under `data-if`)*.

#### The browser floor — what a stylesheet may use *(Story 4.8, FR-G8)*

**The floor is a date, not a version list.** It is the root `package.json`'s
`"browserslist-config-baseline": { "widelyAvailableOnDate": "2026-08-18" }` — the one place every tool reads
it, because `browserslist-config-baseline` reads the pin from the working directory's `package.json`. The
browsers it resolves to are printed by `node tools/check-baseline.mjs` and written down nowhere, so no
version list here can go stale. The `browserslist` key itself lives in `packages/library/package.json` only:
browserslist walks up from a file, and a root key would reach the app's `next build`.

**Three tiers.**

- **Tier 1 — Baseline Widely on the pin: unrestricted**, load-bearing, anywhere. `mask-image` is Tier 1
  (`masks` became Widely on 2026-06-07), as are `:has()`, container queries, `color-mix()` and `subgrid` — each a
  legal row `tools/check-baseline.mjs` executes.
- **Tier 2 — the allowlist in `packages/library/baseline.json`.** Baseline **Newly** features, each with the
  date it becomes Widely, recomputed by the check from `web-features`: when the pin passes that date the
  check says "Tier 1, remove it". **One entry is not Baseline at all: `text-wrap: pretty`, kept by name by
  R-105** (no Firefox; ordinary line breaks are the unstyled state). It carries no date, and the day it
  becomes Baseline the check asks for its date. A second feature that is not Baseline needs its own ruling —
  the check refuses one.
- **Tier 3 — everything else.** `pnpm lint` refuses a Tier-3 **property or value** — `scrollbar-gutter`,
  `text-wrap: nowrap`, `animation-timeline`, `anchor-name`, `field-sizing`, `mask-mode` (the stylelint plugin's own
  data passes it; Safari lacks it, so it is refused by name) — and the check diffs the plugin against the pin over
  those rows. **A Tier-3 function or at-rule form is refused by name too** *(Story 7.8, DW-139)*:
  `inflozo/tier3-by-name` derives, from `web-features` at the pin, every function (`if()`, `sibling-index()`,
  `random()`, …) and every at-rule prelude form or descriptor (`@container style(…)`, `@import … supports(…)`,
  `@font-face { ascent-override }`, …) below Widely, and `pnpm lint` refuses each unless `baseline.json` names it; the
  check diffs the config against the pin over `css.properties`, `css.types`, `css.at-rules` and `css.selectors`, one
  probe form per family. **Its ceiling, which review still reads by hand** — keys a probe form cannot express, each
  printed by name by the check: relative colour syntax (`rgb(from …)`), typed `attr()` and `type()`, a gradient's
  `in <colorspace>`, `superellipse()`, `dynamic-range-limit-mix()`, `env()`'s viewport-segment and titlebar names,
  `@container anchored()`, `@keyframes`' named ranges, `:lang()` lists and wildcards, and the `[a=b s]` modifier.
- **Markup is held to the pin as well** *(Story 7.8, DW-137)*: `check-baseline` maps every element and attribute in
  each design's `index.html`, and in the compiled pilot theme's templates, to its `web-features` key (`html.` or
  `svg.elements.<el>[.<attr>]`, or `.global_attributes.<attr>`) and refuses one below Widely on the pin unless
  `baseline.json`'s `tier2` names it — and a named one only on the element its entry names (`fetchpriority` on an
  `<img>`, `name` on a `<details>`). An attribute `web-features` does not map (`class`, `id`, `type`) is not judged.

**Tier 2's conditions are review rules, not lint** — the linter cannot see what a declaration *does*:

- the fallback is the design's **own unstyled state**, and the section is complete and readable without it;
- a Tier-2 declaration carries **no layout, no contrast and no interaction** — nothing is positioned, sized,
  hidden, revealed or made legible by it;
- `backdrop-filter` sits **behind a scrim** that is legible on its own: where the blur is missing, the ground
  goes fully opaque (A3-16's Mini Bar).

**`@supports` may test a Tier-2 property and nothing else** (`inflozo/supports-tier-2`). Tier 1 never needs
a test, and a Tier-3 feature may not hide behind one — the plugin exempts whatever a condition tests. The
one shape it exists for:

```css
.minibar { background: var(--bg-surface); }
@supports (backdrop-filter: blur(1px)) {
  .minibar { background: color-mix(in srgb, var(--bg-surface) 80%, transparent); backdrop-filter: blur(12px); }
}
```

A selector test (`selector(:popover-open)`) or a Tier-3 property (`(animation-timeline: view())`) is refused.

**No nesting** (`max-nesting-depth: 0`, §7.1). CSS Nesting is Widely and still forbidden: the output is flat
and hand-editable. `.a { & .b {} }`, `.a { .b {} }` and `.a { @media (…) {} }` are all refused; write the
`@media` at the root with the rule inside it.

**Vendor prefixes: research §6.6's three, in their complete forms, and nothing else.**

| Need | Write exactly |
|---|---|
| excerpt truncation | `display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: N; overflow: hidden;` — all three prefixed declarations in one rule (`inflozo/prefix-pairs`); `overflow: hidden` is what makes the clamp visible, and review holds it, not lint |
| iOS text inflation | `-webkit-text-size-adjust: 100%` — no other value |
| non-selectable chrome | `-webkit-user-select: none; user-select: none;` — both, with one value; either alone is refused |

Any other prefix, in any position — a property (`-webkit-font-smoothing`, `-webkit-mask-image`), a value
(`display: -moz-box`), a function (`-webkit-linear-gradient()`), a pseudo-element (`::-webkit-scrollbar`), a
media feature or an at-rule (`@-webkit-keyframes`) — is refused by the rule that owns that position. A font-stack
keyword that starts with a dash is not a prefix: `font-family: 'Inter', -apple-system, sans-serif` — the export's
stack — passes, and the check keeps it passing.

**Run `pnpm lint`** — it runs ESLint and then `stylelint "packages/**/*.css"` with the root
`stylelint.config.mjs`. Ghost's vendored card CSS under `packages/library/orbit-weekly/vendor/` is not
linted: it is Ghost's, as `cards.js` is. *(Story 7.13)* The same split holds in the theme: `compileTheme` writes
`assets/css/cards.css` on every theme, and `tools/check-baseline.mjs` item 8 lints its own half (`ownCardsCss`) and
skips Ghost's block, behind a planted prefixed-rule control. `pnpm check` also runs `tools/check-baseline.mjs`, which diffs the
plugin against the pin row by row and proves each tool's control.

**Moving the pin is an owner decision, and it needs a render-matrix re-run** (FR-G8, NFR-6(a)): a later date
widens what every stylesheet may use. Since Story 4.11 the matrix enforces it: `tools/matrix/manifest.json` records the
pin the baselines were taken under, and the gate fails until they are re-taken (`docs/render-matrix.md`). So is bumping `stylelint-plugin-use-baseline` or `web-features` —
the check turns either into a named list of rows to review.

### Behaviour modules — `data-module` *(Story 4.7)*

**A design ships no script of its own.** FR-G7 lets a generated theme run registry code only, so a design
**declares** the modules it needs and the compiler bundles them. There is no `behaviour.js`: a module is
written once, in `packages/library/modules/`, by the first category story that declares it (FR-G7(2)),
and every later design that declares it reuses that file.

**Declaring.** `data-module` on the element the module works on — one name per element:

```html
<section class="gal" data-module="lightbox"> … </section>
<div class="foot__cols" data-module="accordion:768"> … </div>
```

The name is a row of research §2.1, whose machine half is `packages/library/modules/registry.json`.
`core` is refused — it is the platform runtime, runs on every page and is never declared — and so is a
retired name (`search-overlay`, `command-palette`, `sort` …), with the ruling that retired it. A name
outside the registry is refused and pointed at the behaviours that need **no** module (FR-G7(5), §2.2):
`<details>`, an in-page anchor with `scroll-behavior`, CSS `columns`, `:has()`, `position: sticky`,
server-side member gating, CSS transitions, `<audio controls>` and Ghost's own pagination.

**A width** *(R-38)*. `name:N` runs the script only while `(width < Npx)` matches — `accordion:768` is
"collapses into sections under 768". N is a whole number of CSS pixels above zero. The module's no-JS
line must describe the state on **both** sides of that width, because above it the no-JS state and the
JavaScript state are the same thing. The stylesheet uses the same query, `@media (width < 768px)`, so CSS
and script flip at the same pixel.

**The union and `js`.** The entry's `js` is the declared names, recovered from the markup in registry
order and omitted when there are none. A theme's `main.js` carries the union of every placed design's
`js` (`moduleUnion`), so removing a design removes its names — unless another placed design declares them
too.

**What a module is handed.** A module file's top level is exactly **one exported function declaration**,
named for the module in camelCase (`nav-drawer` → `navDrawer`), called once per mount as `(el, ctx)`. It is
exported because the editor imports it and runs it on the canvas (Story 5.15); `bundle` removes the keyword as it
pastes the file into the theme's classic `main.js`, so no theme ever carries one:

```js
// packages/library/modules/lightbox.js — a future module's shape
export function lightbox(el, ctx) {
  const dialog = el.querySelector('dialog')
  el.querySelector('.gal__close').setAttribute('aria-label', ctx.t('close'))
  el.addEventListener('click', (e) => { if (e.target.closest('a.gal__img')) { e.preventDefault(); dialog.showModal() } }, { signal: ctx.signal })
}
```

| `ctx` | What it is |
|---|---|
| `signal` | aborts when the mount stops — pass it to every listener, and nothing leaks |
| `t(key, params)` | the mount element's `data-i18n-<key>`, with `{name}` filled from `params`; `''` when absent, and a placeholder with no param left as written (appendix H1 S5) |
| `observe(target, callback, { root, rootMargin, threshold })` | one shared `IntersectionObserver` per root, `rootMargin` and `threshold`; the target is unobserved when the mount stops |
| `reducedMotion` | true while `(prefers-reduced-motion: reduce)` matches — for motion that is incidental, such as a carousel's smooth scroll |

**A module writes no words of its own** *(Story 7.5, DW-146)*. Every word a visitor reads comes off the mount through
`ctx.t('key')`, from the `data-i18n-*` both emitters stamp from the module's registry row (S5) — so a translation reaches
it. Two halves hold it. **Lint**, in `eslint.config.js`'s modules block: a letter-bearing string literal, or a template
literal's static text, written to `textContent`, `innerText`, `innerHTML`, `outerHTML`, `title`, `alt`, `placeholder`,
`label` or an aria text property (`ariaLabel` …), passed as `setAttribute`'s value for a text attribute (`title`, `alt`,
`aria-label` …), as `insertAdjacentText`'s or `insertAdjacentHTML`'s text, or to `createTextNode`, `write`, `alert`,
`confirm`, `prompt`, `prepend`, `before`, `after`, `replaceWith`, `replaceChildren`, `new Text` or `new Option`, is
refused — as a plain literal, as either branch of a `?:` or a `||`, and through `el['textContent']` too; so is a `t()`
whose key is no string literal, `ctx['t'](…)` included. Markup is refused with it — a module builds elements with
`createElement`. No comment switches it off (`noInlineConfig`). The sink lists are exported from `eslint.config.js`, and
`check-baseline` plants one line per entry, so the control cannot drift from the rule.
**The registry half**, `moduleKeyRefusals`, in CI: every `t('…')` key a module calls must be `i18nAttr(k)` without
`data-i18n-` for some `k` in its row's `strings` — `countdown.time_remaining` is read as `ctx.t('time-remaining')`. So
the example above needs `lightbox`'s row to declare a `….close` key first. It reads the raw text, so a `t('…')` inside
a comment or a string is held to the row too: write the key you mean there, or none. The lint's ceiling, which review
holds: a literal parked in a variable, or joined by `+`, evades it, as does a sink outside the lists (`value`, `data`);
`append` and `set` are left out, because `FormData` and `URLSearchParams` share those names.

Nothing reaches a global it was not handed: `el.ownerDocument`, never `document`. Lint enforces the
letter of it — `no-undef` over `packages/library/modules/*.js` refuses a bare `window`, `document` or
`setTimeout` — and review holds the rest, since `el.ownerDocument.defaultView` is the window by another
road. `bundle` refuses a file whose top level is anything
but its one exported declaration — an `import`, a second declaration, a second `export` or a statement — and a
bare declaration too, which the editor could not import.

**The floor reaches a module only partly by lint** *(Story 4.8)*. `compat/compat` (eslint-plugin-compat)
runs over the same files against the pin — from the repo root only: started anywhere else, ESLint refuses to run,
because the pin is read from the working directory — and it sees **bare globals only** (`lintAllEsApis: true`
changes nothing; executed): it refuses `requestIdleCallback`
and `window.ImageCapture` at Safari 17.2, and misses `win.ImageCapture`, `Object.groupBy`,
`Promise.withResolvers`, `AbortSignal.any()` and every instance method — so it never sees what `core` hands a
module as `win`. **Every other platform API a module uses is read against `web-features` at the pin before it
is used**, and the reading is recorded with the module, as MEASUREMENTS §42 did for `core` — which is how
`AbortSignal.any()` was found Newly, so Tier 3, and never used. On a module, `no-undef` already refuses the same
bare global; what `compat/compat` adds is the browser's name, and its real job is the check's control that the pin
reached the toolchain.

**`js-enabled` is on the mount, never on the page.** `core` sets the class on the element whose module
it mounts, **before** the module runs, and removes it when that mount stops or throws. JavaScript off,
suppression while editing, a reduced-motion stop and a width outside the declaration therefore all leave
that element in its no-JS CSS branch. Select on it in `style.css` (`.gal.js-enabled .gal__close { … }`),
and never write it into markup — the validator refuses it.

**Editing** *(R-21)*. A module whose `editSafe` is **no** in research §7 is not mounted on the canvas, and
its section renders at rest — its mount in its no-JS state, so write that state to be designed in, because it is
what the customer edits. The values are §7's, transcribed into the registry, never decided per design; R-174
confirmed `header-scroll`, `reveal`, `tabs` and `accordion` hold still with the rest. **The editor runs `core`
itself** (Story 5.15, `apps/web/lib/behaviours.ts`), from its own bundle against the canvas window, with
`{ editing: true }` while designing and without it in Preview, and it hands `core` two things a theme never does:

| option | What it does |
|---|---|
| `report(error)` | every error — a malformed or unknown declaration, a mount's throw, an `observe` callback's throw — goes here instead of being thrown from a timer, so the editor logs it and never shows it (DW-136) |
| `paused` *(on the handle `core` returns)* | the mount elements the editing rule held still, in document order — what the editor's PAUSED chip reads |

**`movesByItself`** *(R-175)*. Every registry row says whether the module moves **by itself**: true when it changes
the page on a timer or as the page scrolls, with nothing pressed (a ticker, a rotating headline), false when it waits
for a press or a submit (a phone menu, a sign-up form, a carousel's arrows) or rewrites itself once as the page loads
(a table of contents). A held-still mount whose module moves by itself carries B3a's PAUSED chip while its section is
pointed at or selected, and never at rest — **unless the section is set not to move** *(Story 9.1a)*: a row's
`stillWhen` names the section root's attribute values under which the module holds still on the site too
(`header-scroll` under `data-on-scroll="static"`), and a mount there carries no chip. **A new module's row takes the value by that one sentence** —
`registry.json`'s `about` carries it, and the values live there alone: read the file, never a list of names in prose.
**No design offers a carousel autoplay** *(DW-227, Story 5.24a, 2026-09-28 — R-175's one open case, closed)*. `carousel`
waits for a press, so an autoplaying one would hold still while designing and carry no chip; and no carousel in the
export offers it — A14's and A19 #15's refusals of autoplay are owner-ratified, and the only Interval row any spec draws
is A2's rotating bar, which is not a carousel. The validator holds it: a design whose markup declares `carousel` and
whose `controlSchema` has an autoplay or interval control is refused (`carousel-autoplay`). A design that wants one is
the owner's to rule first, and brings its own module row with it.

**The motion gate** *(FR-G4)*. `core` holds one `(prefers-reduced-motion: reduce)` query. A module whose
registry row `animates` is not started while it matches, mounts when the preference clears and stops when
it returns — because for each of those modules its reduced-motion state **is** its no-JS state. A module
whose reduced-motion state would differ from its no-JS state cannot use the gate; raise it before writing it.
*(Story 7.6)* **Both halves are lints.** No module file but `core.js` names `prefers-reduced-motion` — a module
reads `ctx.reducedMotion` for incidental motion and declares `animates` for the rest (`eslint.config.js`, FR-G4's
message; no comment switches it off). And in a stylesheet, an animation that repeats for ever — `infinite` in
`animation` or `animation-iteration-count` — sits inside `@media (prefers-reduced-motion: no-preference)`, alone or
with a width (`stylelint.config.mjs`'s `inflozo/motion-gated`); a finite animation and `transition` are left alone,
and an iteration count like `1000` is review's to catch.

**`main.js`.** `bundle(names, sources)` writes it: a header naming `core` and the modules — `// This file's
scripts, one function each, started together at the end of this file: core · lightbox`, which names no builder, since it ships
(FR-J1) — then one wrapping function with `'use strict'` holding each file with exactly its one `export` removed and not a
byte else, `core` first, then `core(window, rows)`. **A module's comments ship with it** *(Story 7.5)*: nothing strips them,
because a lexical stripper would share `bundle`'s own scanner's ceiling and could cut code. So write them for the theme's
reader — no ruling or story id, no repo path, no builder's name, no `ponytail:` marker — and CI holds every module file to
the theme's own text scan (`textFailures`), letter-bearing ids such as `FR-G7(4)` included (DW-339, Story 7.33). It is a
**classic** script loaded `defer` (FR-J4) — never an ES module, because an `export` left in it would be a SyntaxError that
silently turns every site to its no-JS state — and nothing in it lands on `window`. `checkThemeJs` compares a theme's `main.js` with `bundle`'s
bytes over the same sources, so the keyword can never reach a theme. A module that appends markup carrying `data-module`
(`load-more` is the first) must add a rescan of what it inserted to `core`; today `core` scans once.

**What the theme carries** *(Story 7.5)*. `compileTheme` writes `main.js` on every theme, from `core` and each module a
placed, visible design declares **that has a file** — in registry order, so a design deleted or hidden everywhere takes
its names with it. **A declared module with no file yet ships at rest:** it is left out of `main.js`, its mount keeps
`data-module`, and it stays in its no-JS state, which FR-G7(3) calls the real one; `core` reports the name in the
browser console, and CI prints it as a `WARNING FR-G7` line until the file lands. It is never stubbed — a no-op would let
`core` set `js-enabled`, and the section's CSS would then hide content behind a control that does nothing (A1 #1's phone
nav, before Story 9.1a wrote `nav-drawer`). The canvas runs a no-op for such a module instead (`apps/web/lib/behaviours.ts`), so Preview draws the JavaScript
branch where the theme draws the no-JS one. `pnpm fidelity` (Story 7.34, DW-347) compares the two at rest, by running the
theme's own `main.js` on its canvas, and its sheet says `nav-drawer has no file yet`. `compileTheme` returns the two
lists beside AD-14's record — `js.bundled` and `js.atRest`, in registry order — and CI's warning reads them. Both tags sit in
`default.hbs`'s head after the stylesheet, `defer`, in Ghost's own attribute order: `MAIN_JS_TAG`, then `CARDS_JS_TAG`
when `cards.js` ships.

**`assets/js/`.** `checkThemeJs(files, sources, cardScripts?)` is FR-G7(1) as one check: a theme's `assets/js/` holds
`main.js`, byte-identical to `bundle` of the names its header lists over the repo's own sources, and
Ghost's `cards.js`, and **nothing else**. `cards.js` is the one declared exception — Ghost's MIT card
behaviour shipped back to a Ghost site (FR-J4) — and it has its own row in research §7: with JavaScript
off the audio and video cards show no working player, the toggle stays closed and gallery rows lose
their proportions; it is edit-safe. *(Story 7.5, DW-135)* `cardsJs(names, scripts)` writes it — one header naming
Ghost, its version, the cards and `LICENSE-ghost.txt`, then each designed card's chunk exactly as Ghost wrote it, with
`record-cards.py`'s head cut — and only for designed cards Ghost has a script for, with Ghost's licence beside it.
`checkThemeJs` compares it byte for byte to `cardsJs` of the scripted cards `package.json` excludes; a scripted card
excluded with no `cards.js` is a sentence too, because excluding a card switches Ghost's own copy of its script off.

**Templates carry no other script** *(Story 7.5, DW-134)*. `checkThemeScripts(files, inline = {})` reads every emitted
`.hbs`, its Handlebars comments removed first, and refuses any `<script>` but the two tags in `default.hbs` — `main.js`'s
once, `cards.js`'s once exactly when `cards.js` ships — or, in `default.hbs` alone, a bare inline `<script>` whose bytes
equal a repo source handed to it by name. R-342 (owner, 2026-12-10, DW-328) opens that door for `mode-toggle`'s head script alone — `MODE_HEAD_SCRIPT` in
`modules.ts`, checkThemeScripts' default `inline` — which the compiler writes in `default.hbs`'s head only where a placed header's
Dark mode toggle is On on a project shipping both modes (Story 9.1a). A head script is the shell's, so no other template may carry one. The compile runs both checks over its own output and throws on any sentence; CI and the stress fixture run
the same two functions.

**The licence filter**, for any future proposal to bundle code Inflozo did not write: **MIT,
BSD-2-Clause, BSD-3-Clause, Apache-2.0 or ISC only**, re-verified **at the pinned version** rather than
trusted from the package's reputation — `typed.js` relicensed MIT → GPL-3.0 at 3.0.0 (research §5). The
answer today is zero: every module is vanilla, and the check above makes that literal.

## 3 · The directive vocabulary

Every directive, its grammar, what each emitter does with it, and an example. The set is **closed**:
a `data-*` attribute that is not below and is not a declared control on the root is refused by name.

### The proven eight

**`data-empty` is an OVERRIDE, not a switch** *(Story 4.2)*. FR-H8 says the unguarded state is
unreachable, so **every** Ghost binding compiles inside a guard whether or not a design writes
`data-empty`, and the behaviour **defaults by kind**: a text binding defaults to `fallback` (the
static value the prop held), and a binding into a URL-valued attribute — `href`, `src`, `poster` —
defaults to `hide`, guarding the **element** and never the attribute. On a **text** binding, writing
`data-empty` picks the other; a **media** binding always hides, and `data-empty="fallback"` on one
is refused *(Story 4.6)* — see *The media rule* below. The guard is always the **bound field**, never a
helper argument, and a field the context matrix types `number` guards as `{{#if f includeZero=true}}`
when the render names its template *(Story 4.6)*. On a list-form
`data-bind-attr` the media case is **any** entry into a URL attribute, and the element is guarded on
that entry's field. A **content** prop into a URL attribute (`data-prop-attr="src:hero"`) is not a
binding and keeps the authored placeholder when unset; `data-empty="hide"` hides it. The canvas falls
back wherever Handlebars' `{{#if}}` would — `''`, `0`, `false` and `[]` are all empty — and a
`data-empty` value outside `hide`/`fallback` is refused, not ignored.

**Not every directive below is rendered yet, and the rest REFUSE rather than leak.** Story 4.2's
runtime emits the proven eight plus `data-bind-style` and `data-module`; **Story 4.3 added
`data-bind-srcset`, `data-helper` and `data-pagination`**, the three the Ghost helper shim owns; and
**Story 4.5 added `data-items`**, the authored list (row 1 below); **Story 4.6 added
`data-initials`**, the typed avatar (see *The avatar's two forms*); **Story 4.9 added `data-t` and
`data-t-attr`**, the catalog's strings (exit 3); **Story 4.10 added `data-if` / `data-else` and
`data-members`**, rows 3 and 4 (exit 2); and **Story 5.11 added `data-items-limit`**, the per-design cap on an
authored list (FR-D13). Everything else in the set throws
with a sentence naming the directive, until the story that owns it lands. The partition is derived from this vocabulary and asserted by a test, so a directive added
here cannot be silently forgotten by the runtime.

These were executed in the stress harness and keep their names and grammar unchanged; since Story 4.2 the implementation is `packages/section-runtime` and `tools/stress/compile.js` is a thin adapter over it.

| Directive | Grammar | Canvas | Theme |
|---|---|---|---|
| `data-prop` | a content prop path | the customer's literal text into the DOM; an `icon` prop's inline `<svg>` *(4.5)*; an EMPTY `text` or `richtext` prop removes its element whatever its `data-empty` *(7.18a, DW-349 — a catalog-linked prop keeps its catalog string)* | a marker, spliced into the emitted string after serialization; the same `<svg>` for an `icon` prop; an empty `text` or `richtext` prop's element left out, as on the canvas *(7.18a)* |
| `data-initials` *(4.6)* | a content prop path to a **`text`** prop the user types | the first letter of the first and of the last word — "Jane Doe" → JD, "Madonna" → M — through `data-prop`'s user-text path; an empty name keeps the authored text, or hides with `data-empty="hide"` | the same initials, baked at compile as a marker; refused inside a `data-repeat` |
| `data-prop-attr` | `attr:path` list, `;`-separated | the value onto the attribute; on `href` a link record through `linkAttributes`, on an `image` prop the asset id through `assets` *(4.5)* | the same, through the marker path |
| `data-bind` | `path` or `path\|helper:arg` — a helper always takes its argument | the Ghost value, resolved | `{{path}}` / `{{helper path param="arg"}}` |
| `data-bind-attr` | `attr:spec` list, `;`-separated | the resolved value onto the attribute | the mustache, carried through serialization as an opaque token |
| `data-empty` | `hide` · `fallback` — `fallback` on a text binding only | `hide` removes the element; `fallback` keeps the authored text or attribute — except an emptied `text`/`richtext` `data-prop`, which is removed either way *(7.18a, DW-349)* | `hide` wraps the element in `{{#if field}}`; `fallback` emits `{{#if field}}…{{else}}<authored>{{/if}}`; a `number` field adds `includeZero=true` |
| `data-repeat` | a Ghost context path, or a `dataBindings` key | expands against real rows | `{{#foreach …}}` / `{{#get …}}` |
| `data-repeat-limit` | 1–100 | slices the rows | `limit="n"` on the block |
| `data-items-limit` *(5.11)* | 1–100 | draws at most that many of the authored list's items | the same number of static blocks — one shared function, so the two cannot disagree |
| `data-partial` | a partial name — **unique across the library**, and never one of Ghost's own partials (`content-cta` · `gift-toast` · `navigation` · `pagination` · `recommendations`) *(Story 7.1)* | ignored | extracts the body to a parameterless partial, written once at the theme's `partials/{name}.hbs` however many placements — a theme file of one of Ghost's names would replace Ghost's own template site-wide |
| `data-bind-style` | `--custom-property:spec` | the value through `safeCssColor` — hex, `rgb()`/`hsl()` or the pack's accent token; a **named** colour is not parsed and falls back too | `style="{{#if field}}--prop: {{path}}{{/if}}"` — the value is Ghost's at render |
| `data-is` *(9.1a)* | `home` · `not-home` | keeps the element when the page drawn is the front page, `/` (a render naming no page draws the front page) — `home` there, `not-home` everywhere else, page 2 included | `{{#is "home"}}…{{/is}}`, and `{{#is "home"}}{{else}}…{{/is}}` for `not-home` — Ghost's `home` context is the front page alone. A1's wordmark is the front page's `<h1>` and a link on every other page |
| `data-module` *(4.7)* | a registry module name, optionally `:N` — the width in CSS pixels below which it runs | **kept** on the element, parsed; a bad value refuses | **kept** on the same element — `core` mounts on it on the live page |

**The three the shim owns** *(Story 4.3)*. Each is asserted against **recorded real-Ghost output**
from both majors — `packages/ghost-shim/fixtures/`, captured by `python3 tools/probe/record-shim.py`
— so the canvas column below is a recording and not a description.

| Directive | Grammar | Canvas | Theme |
|---|---|---|---|
| `data-bind-srcset` | `path\|img_url` — the size list is the shim's | one candidate per `image_sizes` key, at the recorded sized URLs, each asking a linked site's Ghost for WebP *(Story 7.6)*; an external or unlinked picture passes through | `srcset="{{img_url path size="xs" format="webp"}} 150w, …"`, one candidate per key from the one map (`srcsetExpr`); the element must carry the design's own `sizes` |
| `data-helper` | one of the bare helpers | the shim's resolved value, as a **text node**; `navigation` builds Ghost's own `<ul class="nav">` — or, for a design that declares `navigation` *(Story 9.1a)*, the markup Inflozo's own `partials/navigation.hbs` prints, from the one description the compiler writes it from; `content`/`comments` render Story 4.4's fixture and **refuse** without one (FR-H3); `content_api_key` is an inert placeholder; `total_paid_members` is a sample on an unlinked project, as `total_members` is; `content_api_url` is the linked site's own address and nothing on an unlinked one *(Story 5.24c, DW-99)* | the helper's own mustache — `{{content}}`, `{{total_members}}`, `{{content_api_key}}`; double braces, never triple *(Story 7.11)* A helper takes **no argument** — `comments mode=dark` is refused by the grammar — so every theme ships `{{comments}}` bare: Ghost's comments box reads the computed colour of the words around it and draws itself light or dark to match the page (FR-Q5, R-34). **Its parent must compute its colour as `rgb()`** — comments-ui parses it so — so the element holding `data-helper="comments"` takes its `color` from a token and never from `color-mix()` or another function that computes to a `color(…)` or `oklab(…)` form. |
| `data-pagination` | `prev` · `next` · `numbers` | `prev`/`next` get the resolved `page_url` and the element is removed where the page does not exist; `numbers` shows `page / pages` | `prev`/`next` emit `href="{{page_url pagination.prev}}"` inside `{{#if pagination.prev}}`; `numbers` emits `{{pagination.page}} / {{pagination.pages}}` |

Three things the review of Story 4.3 settled about those rows, each read in Ghost's own source
(`helpers/excerpt.js` at both target versions, `meta/generate-excerpt.js`): **`data-bind="excerpt"`
is Ghost's helper, not the field** — it prefers `custom_excerpt`, escapes the text (a `<em>` in a
custom excerpt prints literally, on the site and on the canvas), never truncates a custom excerpt and
cuts a computed one to 50 words; `data-bind="custom_excerpt"` is the plain field, and so is any
**dotted** form (`post.excerpt`, `../excerpt`), because Handlebars only calls a helper for a bare
name. `words=`/`characters=` cannot be passed through `data-bind` — the helper takes no argument in
the binding grammar. **`data-bind-srcset`
refuses `data-empty="fallback"`** *(refused since Story 4.6; it used to be swallowed)* — a candidate list
is the media case, so the guard always encloses the element, and an `<img>` carrying both `src:…|img_url:l` and `data-bind-srcset` on the
same field gets **one** guard. **A `dataBindings` entry with `ids`** compiles to one `{{#get}}` per
id, in the picked order (R-20), each around its own `{{#foreach}}` — use `data-partial` so the body
is emitted once and referenced from each.

**`data-pagination` restricts the design to a paginated target and the runtime refuses otherwise**
(R-7): a `{{pagination}}` outside a paginated context is a FATAL render, not a warning, so a render
that does not name a paginated target is refused rather than compiled. **`numbers` emits the page
indicator, not a list of numbered page links**, and the reason is Ghost's: the pagination context
carries `page` and `pages` and Handlebars has no way to loop a range, so numbered links would have
to be an Inflozo partial counting something Ghost does not expose. **R-109 (owner, 2026-09-15) settled
it: there is no row of clickable page numbers.** `numbers` stays the "5 / 11" indicator — exactly what Ghost
prints, the same on both majors and on the canvas — and A34's category story redraws A34 #1 Numbers to it
(DW-97 closed). `{{#match}}` compares numbers and `{{page_url n}}` takes one, so a short row is buildable but
inexact with no arithmetic; that is the option R-109 declined.

### A feed design, and what a secondary feed does to it *(Story 5.19, FR-H2, AD-27(d))*

**A feed is a design whose `bindingContext` includes `posts`**: its markup repeats the page's NATIVE list —
`data-repeat="posts"` over the render context, never a declared `dataBindings` key (a declared key named `posts` is
refused, `bad-get-key`). It holds its pager in **one element** — the smallest element holding every `data-pagination`
element, Row 6's `<nav class="pager">` — and its empty state is a `data-if="posts"` (with its `data-else`), which reads
whichever `posts` is in scope. Its `posts` repeat sits at the top of its markup, never inside another repeat — a
hand-picked secondary feed is refused by name otherwise (review, 2026-09-25), because the theme could walk only the
existence get's one row there while the canvas expanded every pick. Nothing more is asked of it, and nothing about it
is declared twice.

**On a paginated page exactly one feed is the MAIN FEED** — `home`, `index`, `tag` and `author`, both pages of each,
and *(Story 7.16c)* a Routes Manager template a collection or channel LISTS (`isPaginated`, `listsOf`): there the main feed
renders the route's native posts, sized by the route's own `limit:` where it sets one, and lists exactly what the route's
address lists — its filter, with the posts an earlier collection owns dropped from the window. A feed on a Routes Manager
template no route lists is a SECONDARY feed (below), so a route added or removed later never strands it; list the brace
`custom-{name}.hbs` LAST in a feed's `compileTarget`, after the four files, so the render matrix's axis stays `home.hbs`.
`packages/section-runtime/src/main-feed.ts`'s `designate` is the one rule that keeps it so: the first feed placed is
main; a deleted or hidden main feed hands the flag to the next visible feed below, else the nearest above; a duplicate's
copy is never main; and a doc that breaks the rule is REPAIRED, never refused. The main feed renders exactly as authored:
the native `{{#foreach posts}}`, its pager and its empty state, sized by the project's Posts per page.

**Every other feed on that page is a SECONDARY feed** — the same markup, rendered through a query of its own built from
the instance's Data values (`feedQuery`: posts, the page size, newest first, folded with `data.posts` by `withData`):

- **The theme** wraps the WHOLE section: `{{#get "posts" … include="tags,authors"}}{{#if posts}} … {{/if}}{{/get}}`.
  Ghost's get shadows `posts` inside its block (recorded, MEASUREMENTS §53), so the design's own repeat and its
  `data-if="posts"` read the query's rows without a word changed — and at zero NOTHING renders, heading and container
  together (FR-H4). Hand-picked is one existence get over `filter="id:[…]" limit="1"` around the section — it decides
  only whether anything is there, so it asks for no relations — with R-20's single-id gets inside it in the dragged
  order, each with `include="tags,authors"`.
- **The canvas** renders the same section against the page's context with `posts` replaced by the query's rows and no
  `pagination` — the mirror of the get's scope. At zero the section is left off the canvas and its Layers row stays.
- **Both leave the pager out.** Inside a get `pagination` is the query's, and `{{page_url pagination.next}}` there links
  to the ROUTE's `/page/2/` (§53): a wrong page, not a missing one. So a feed must keep its pager in the one element,
  and must not read `pagination` anywhere else.
- **The fold is AD-36's door.** A stored tag or writer reaches the hash only as Ghost's own slug grammar, `GHOST_SLUG_RE` — `^[a-z0-9_×ß-þ-]+$` since DW-258 (Story 5.24e: Ghost's slugify keeps × and ß–þ, MEASUREMENTS §63; `^[a-z0-9_-]+$` until then) — quoted —
  `tag:'…'`, and `authors:'…'` for a writer: the singular `author:` answers the same posts but gscan refuses it as
  deprecated on both majors (GS001-DEPR-AUTH-FILT, §53). A pick reaches it only as Ghost's 24-hex id. Anything else is
  ignored and the base query stands.

**A declared posts query offers Source too** (P0·5) unless it declares a `filter` or `ids` of its own; a FIXED one
(R-108) offers Source alone, and its Hand-picked holds at most its own `limit`. Tags, authors and tiers queries offer
no Source. *(Story 5.20)* **A tiers query carries `type:paid+visibility:public` at its top level** (FR-H6,
`tiers-unfiltered`): Ghost's Content API returns a tier the owner hid and the free tier with the rest (recorded on both
majors, §54), and a plan card must offer only what Portal would sell. **Every posts query is emitted with `include="tags,authors"`**: without it Ghost's `{{#get}}` carries no
`primary_tag` or `primary_author` (recorded on both majors, §53).

**`img_url`'s size argument is one of FR-J2's five `image_sizes` keys — `xs` · `s` · `m` · `l` ·
`xl`** — and anything else is refused **by name at bind time**. This is not strictness for its own
sake: Ghost generates a rendition per declared key and returns the **original** image for any other
`size=`, reporting nothing (gscan does not validate `image_sizes` at all), so a card would serve a
4000-pixel photograph behind a 300-pixel slot on the customer's site with nothing reporting it.
Recorded on both majors: `size="800"` returned exactly what `size=` omitted entirely. The widths
live in `packages/library`'s `IMAGE_SIZES` and are read by the shim, the probe theme and the gscan
harness — never restated.

**Every directive value is validated by this table's grammar before the runtime reads it** *(Story 4.2
review)*: a `data-repeat`, `data-repeat-limit` or `data-partial` value that is not its grammar is
refused by name, never interpolated into `{{#foreach}}`, and a `data-partial` or `data-repeat-limit`
with no `data-repeat` on the element is refused rather than shipped.

```html
<a class="card__link" data-bind-attr="href:url">
  <img class="card__img" data-bind-attr="src:feature_image|img_url:m" data-empty="hide"
       src="/placeholder.jpg" alt="">
  <h3 class="card__title" data-bind="title">A sample post title</h3>
  <time class="card__date" data-bind="published_at|date:D MMM YYYY">14 Mar 2026</time>
</a>
<a class="feed__all" data-prop="cta.label" data-prop-attr="href:cta.url;title:cta.title">View all</a>
```

**`data-prop-attr2` is retired.** It was never normative — FR-G3 and §7.3 name eight directives and
it was not among them; it existed only because an HTML attribute cannot repeat. Both attribute
directives now take a **semicolon-separated list**, which removes a numbered wart from a vocabulary
466 designs are written in. It is refused **by name**, so the message says what to write instead.

**A guard is derived from the bound FIELD, never from a helper argument.** `data-empty="hide"` on
`data-bind="published_at|date:YYYY"` guards on `published_at`. On a list-form `data-bind-attr` the
element is guarded on its **URL entry's** field — `alt:title;src:feature_image` guards on
`feature_image` — and on the first binding's field only when no entry binds `href`, `src` or `poster`;
a guard entry that is a token template is refused, because a template has no single field to guard on. The spike parsed the field back out
of the built expression and took the last token, which is the **format string** — so it emitted a
guard on an identifier that does not exist, the block never rendered, and the content was silently
and permanently lost. A garbage guard is *present*, which is why "is there a guard?" passes while
the page is empty. `guardField()` is the derivation, and it is one function both emitters call.

### Where a binding is legal — the context matrix *(Story 4.6)*

Ghost compiles themes without strict mode, so a binding used where its field does not exist prints an
**empty string** — no error at build, deploy or runtime, and gscan passes it (appendix B.1 §0). FR-H7
makes that a refusal. The rules are one data file, `packages/library/contexts/matrix.json`, proved
against what T1 and T3 printed and against Ghost's own source by `packages/library/src/contexts.test.ts`
(recorded by `python3 tools/probe/record-contexts.py`).

**The scope a design's markup is evaluated in** is its template's, then each enclosing `data-repeat`'s:

| Target | A section's top level is | So at the top level… |
|---|---|---|
| `post.hbs` · `page.hbs` · a membership `custom-{name}.hbs` | **inside the post block the TEMPLATE opens** — `{{#post}}`, never `{{#page}}` | `title`, `url`, `feature_image`, `tags` (a repeat)… |
| a Routes Manager `custom-{name}.hbs` *(Story 7.16b)* | a **flat** route root — no post, no `@page` | the universal set and a get's rows alone |
| a LISTED Routes Manager `custom-{name}.hbs` — a collection or channel names it *(Story 7.16c)* | the list root, as Home's (F3) — no post, no `@page` | `posts` (a repeat) and `pagination.*` |
| `index.hbs` · `home.hbs` | the list root | `posts` (a repeat) and `pagination.*` — **not** `title` |
| `tag.hbs` · `author.hbs` | the archive root | `tag.*` / `author.*`, `posts`, `pagination.*` |
| `error.hbs` | the error root | `data-helper="statusCode"` / `"message"` |
| `default.hbs` | nothing of its own | the universal set only |

The universal set — `@site.*`, `@config.posts_per_page`, and `navigation`, `total_members`, `total_paid_members`,
`content_api_key`, `content_api_url` as bare helpers — works everywhere, and an `@` path reads the root from any depth.
`@page.show_title_and_feature_image` is legal on the post-block templates and offered only on `page.hbs`
and a membership `custom-{name}.hbs` — never on a Routes Manager one, whose route sets no page (Story 7.16b). A `data-repeat` over a `dataBindings` key opens its source's row scope (a query
over `posts` holds post fields on any template); a context-path repeat opens the list it names; a
`data-items` list opens no Ghost scope. `../` reads one scope up. **`@custom.*` refuses** (theme settings
are FR-Q3's, Epic 7) and **`@member` refuses** (R-28: a member's details are never printed), each with
its own sentence.

**A bare `url` inside `data-repeat="@site.navigation"` is not the item's address** *(recorded on both majors,
Story 4.10)*. `{{label}}` there is the item's field, but `{{url}}` is Ghost's url HELPER, which recognises a
navigation item only when it carries `slug` and `current` — which only `{{navigation}}`'s own partial adds — and
printed `/` for every item. The matrix types it `helper`, so a design binding it is refused by name; link a nav
item through `data-helper="navigation"`, which renders Ghost's own `<ul class="nav">`, and fold or style it in the
stylesheet.

**A header's menu is Inflozo's own navigation partial** *(Story 9.1a, R-111, DW-150, DW-231)*. A design declares it in
`design.json` — `"navigation": { "children": "children" }`, naming the category's array of authored children — and draws it with
`data-helper="navigation"` (`navigation-helper`, `navigation-children`). It still never writes `data-partial="navigation"`: the
compiler writes `partials/navigation.hbs` itself for a theme whose header declares it, and Ghost's `{{navigation}}` renders a
theme's `navigation` partial in place of its default. ONE description (`section-runtime/src/menu.ts`'s `menuDescription`) is
drawn by the canvas (`menuNodes`, `menuDom`) and written for the theme (`navigationPartial`), and
`theme-compiler/src/navigation.test.ts` executes the partial on Handlebars against the canvas, markup for markup:

- **Two drop-down sources**, the Data group's **Nav children** row (`data.navigation.children`): *Authored in Inflozo* — children
  and their own links, two levels, each child keyed by its Ghost item's stored URL (`children[].parent`), compiled in behind
  `{{#match url "=" "…"}}` (a key outside `NAV_PARENT_RE` is never drawn, AD-36); or *From Ghost navigation* — a `+` label opens
  a drop-down and the `-` labels after it are its children, nested on the server with `match` (`~^`), `lookup ../navigation
  @number` and `split` (a `-` run with no `+` hangs under the item before it). `split` is Ghost 6's, so a theme compiled for a
  Ghost 5 site (`CompileInput.ghostMajor`, the deploy's `reads.major`) prints Ghost's flat list there instead.
- **Every drop-down is a native `<details>`**, so it opens with no script; the `accordion` module adds the rest.
- **A label's words are printed escaped**: Ghost's through `{{label}}` and `split`'s pieces one by one, never through `concat`,
  whose SafeString would print markup raw; an authored one through the compile's `UserText`, so V1 tells it from typed English.
- **The current page** is Ghost's `link_class` — `nav-current`, and `nav-current-parent` by Ghost's own quirk (only the item's
  last path part is compared) — which the shim's `linkState` and `navigationItems` draw exactly. The link `link_class` marks
  `nav-current` also carries `aria-current="page"` (A1-13's accessibility frame), on both emitters from that one condition: the
  theme reads it as `{{#match (link_class for=(url)) "nav-current"}}` *(the review, 2026-12-10)*.
- **The secondary menu stays Ghost's.** Ghost runs ONE `navigation` template for `{{navigation}}` and `{{navigation
  type="secondary"}}`, merging `isSecondary` into its context (`helpers/navigation.js`, 6.58.0 and 5.130.6 alike), so the partial
  prints Ghost's own default markup, byte for byte, when `isSecondary` is true *(the review, 2026-12-10)*.
- **The children list counts per parent.** `navigation.children` is one array keyed by `children[].parent`, so its `max`/`atMax`
  and `atMin` are each drop-down's: A1's is eight per parent (A1-1's content fields), and the panel greys Add at a parent's
  ceiling with `atMax`.
- A design with no `navigation` keeps Ghost's own default markup on both emitters, as before.

**A section never writes `{{#post}}`.** The template opens it once around every section, because FR-J5's
article needs post context; a section opening a second would look up `post` inside the post and print nothing. So
one design is one byte-identical text on `post.hbs` and `page.hbs`. *(Story 7.6)* The compiler writes the article —
`POST_ARTICLE`, Ghost's `{{post_class}}` and Casper's `post-access-*` class for a visitor without access, and no class
of Inflozo's — as the block's first line, with every section one level inside it. The canvas draws no article, so no
design selects on it, and a card in a list carries no Ghost class (Story 7.6's Question 1, ruled option 1):

```hbs
{{#post}}
  <article class="{{post_class}}{{#unless access}} post-access-{{visibility}}{{/unless}}">
    {{!-- Post header · Post Headers · Centred --}}
    {{> "sections/post/post-header"}}
  </article>
{{/post}}
```

**Two functions answer, and the runtime asks one of them at every render that names its target:**

- `bindable(path, { target, scope, version?, use? })` → `null`, or the refusal sentence. `scope` is the
  enclosing repeats, outer first; `use` is `value` (the default), `repeat`, `condition` or `helper`. A list
  as a value is refused (*a list is a repeat source*), and so is a boolean (*a boolean is a condition*).
- `offerBindings({ target, scope, version? })` → `{ values, repeats, conditions, refused? }` — what Epic 5's binding
  surface may present; `refused` is set, and the three lists are empty, when the place itself cannot be built
  (an unknown target, an enclosing repeat that is not legal there). A list of plain values (`@site.portal_plans`,
  a tier's `benefits`) opens no scope and is offered as nothing. A key newer than the site's `version` is left out (an absent or unparseable version
  is the floor, 5.0.0), and nothing it returns is refused by `bindable` at the same place. **The version
  axis is the offer's:** a design already binding a newer key is not refused at render — on an older
  server the key is absent and the always-present guard hides it.

When `RenderInput.target` is named, both emitters walk the tree, give every Ghost path its scope —
`data-bind`, each `data-bind-attr` entry and each `{path}` of a token template, `data-bind-srcset`,
`data-bind-style`, a context-path `data-repeat`, `data-helper` — and **throw one error naming every
refused binding**. A render naming no target is not checked, as R-7's query refusal already accepts.
`checkBindings(doc, src, { target, dataBindings })` returns the same list without rendering — R-7's two target
refusals first (`data-pagination` off a paginated target, a `{{#get}}` on an error template), then every binding
the matrix refuses — and is the gate a move or duplicate onto another template must pass before it completes
(appendix B.1 §1); it throws without a target. **Pass the design's `dataBindings`:** a `data-repeat` not declared
there is read as a context path, so a query repeat handed no declaration is refused as a field that does not
exist. A `../` path climbs one scope per enclosing repeat, and a `{{#get}}` counts as a frame of its own around
its rows; `../@site.x` is refused — a `@` path reads the root wherever it sits and needs no `../`. No story
offers the move action yet. **Pass `version` too, and it is the oldest Ghost the design claims** *(Story 5.24c,
DW-168)*: every binding Ghost added after the 5.0.0 floor carries the release it arrived in (`since` in
`contexts/matrix.json`, read in Ghost's npm releases, MEASUREMENTS §41e and §59) and is refused below it — the
author social handles (5.117.0), a tier's `trial_days` (5.8.0), and the bare helpers `comments` (5.3.0),
`total_members` and `total_paid_members` (5.4.0), `content_api_key` (5.96.0) and `content_api_url` (5.98.0).
`check-snapshots.mjs` passes each design's `ghostCompat.minVersion` (the validator itself does not hold the claim: it checks the version's shape only), so a design reading one of them claims that
release or later. A render takes no version: it is guarded, never refused, on one.

**Which directives the walk reads is derived** *(Story 4.10, DW-131)*: every directive whose value names a Ghost
path carries `ghostPath: true` in `vocabulary.ts`, and `contexts.test.ts` fails if a rendered one is not walked —
so `data-if`'s condition, `data-text`'s tokens and every later path-carrying directive are checked like a binding.

**Two recorded facts the matrix encodes.** Inside a post, tag or author, `{{meta_title}}` and
`{{meta_description}}` are Ghost's *page* meta helpers — the site title on a feed — whatever the resource
carries, so neither is a bindable field. And `reading_time` is Ghost's helper over the field: it prints
the rounded "1 min read" (an API value of 0 included, hence the number guard) and, on a post the visitor
may not read, the **whole** post's time — the field is computed from the whole body before Ghost withholds
it. It prints **nothing** only where the visitor was sent no body at all *and* the field is 0
(`!post.html && !post.reading_time` in `@tryghost/helpers`; recorded on both majors, MEASUREMENTS §54 —
DW-128 as Ghost does it, Story 5.20). The field inside `{{t … minutes=reading_time}}` is the whole post's for
everyone.

### The media rule, and the zero *(Story 4.6)*

**A binding into `href`, `src`, `poster` or `srcset` hides its element, and `data-empty="fallback"` on one
is refused** — by the validator (`media-fallback`) and by the runtime, with the same sentence. The only
fallback an attribute can carry is the design's authored placeholder, `/placeholder.jpg`, a relative URL
that 404s on the customer's site. A picture that falls back to the customer's *other* picture is a second
element — `data-if` / `data-else` once that directive renders. So FR-H8's "chosen per binding" is a text
binding's choice.

**Zero is a value.** Handlebars takes `{{#if}}`'s else branch for `0` unless `includeZero=true`, while
`{{f}}` prints `0`, so a count of zero would show the design's placeholder. When the render names its
target, a field the matrix types `number` guards as `{{#if f includeZero=true}}` on the theme and counts
`0` as present on the canvas. Both majors took the hash at upload and gscan 0/0 (its one-argument rule
counts positional parameters only).

```html
<span class="card__read" data-bind="reading_time">5 min</span>
<!-- post.hbs: {{#if reading_time includeZero=true}}{{reading_time}}{{else}}5 min{{/if}} -->
```

### The avatar's two forms *(Story 4.6, R-2)*

A person with no photograph shows initials, and the two sources of a person get two forms that never
meet in one list (`P0-5 Populate From Panel.dc.html`, rule 4 of `P0 Editor Primitives - Spec.md`):

- **A list the user typed** bakes **two** initials at compile through `data-initials` on a `text` prop:

  ```html
  <li class="people__item" data-items="people">
    <img class="people__photo" data-prop-attr="src:people[].photo;alt:people[].name" data-empty="hide" alt="">
    <span class="people__initials" data-initials="people[].name" aria-hidden="true">AB</span>
    <span class="people__name" data-prop="people[].name">A name</span>
  </li>
  ```

- **A person from Ghost** shows **one** letter through the design's own stylesheet over the bound name —
  the photograph's media guard removes the image, and the name stays:

  ```html
  <li class="byline" data-repeat="authors">
    <img class="byline__photo" data-bind-attr="src:profile_image|img_url:xs" alt="">
    <span class="byline__name" data-bind="name">A writer</span>
  </li>
  ```

  Two letters from Ghost would need `{{split}}`, which is Ghost 6.5+ and a gscan error below it *(read and executed at
  Story 9.1a's Dev: Ghost registers one helper per file of `core/frontend/helpers/`, and `split.js` is absent from 5.130.6 and
  6.4.0 and present from 6.5.0 — so a Ghost 5 site has no `split` at render; gscan 4.49.7, whose v5 spec does not list it,
  refuses a template calling it as GS005-TPL-ERR where 6.4.2 says nothing. gscan lints only templates and the partials they
  invoke with `{{> }}`, so it never reads `partials/navigation.hbs`, which Ghost's `{{navigation}}` alone reaches — which is
  why that partial carries `split` only in a theme compiled for Ghost 6)*. So
  `data-initials` on anything but a declared `text` prop is refused by the validator, and inside a
  `data-repeat` by the runtime, whatever the target — a list of Ghost people can never carry two letters.

### §7.3's gap table, row by row

| § | Construct | Directive |
|---|---|---|
| 1 | repeat over an **authored array**, baked at compile as N blocks | `data-items="logos"` — rendered since 4.5, on both emitters |
| 2 | `{{#get}}` with filter / limit / order | `data-repeat="<key>"`, the key declared in `dataBindings` |
| 3 | two-armed conditional | `data-if="path"` + `data-else` on the sibling |
| 4 | member state over four closed values | `data-members="everyone\|anonymous\|free\|paid"` |
| 5 | positional helpers | `data-when="first\|last\|even\|odd"`, `data-index="number\|index"` |
| 6 | pagination | `data-pagination="prev\|next\|numbers"` — rendered since 4.3; paginated targets only (R-7) |
| 7 | nested repeats | **no directive** — deepest-first ordering, already executed |
| 8 | ~~group-by / change detection~~ | **STRUCK (R-1)** — a header on a key change is not a compiler construct, it is the `group-headings` **behaviour module**. The row is kept struck because "add a group-by directive" is a proposal that would otherwise be made again. |
| 9 | bare-helper binding, no path | `data-helper="content\|comments\|navigation\|total_members\|total_paid_members\|statusCode\|message\|content_api_key\|content_api_url"` — rendered since 4.3, by the shim; the paid count and the API address reachable since 5.24c (DW-99) |
| 10 | compile-target-conditional wrapper | `data-target="page.hbs"` on the subtree |
| 11 | mixed literal-and-bound attribute value | `data-bind-attr` gains R-27's `{token}` form |
| 12 | bound value into an inline custom property | `data-bind-style="--tag-accent:accent_color"` |
| 13 | bound tokens in one node, with no words of its own | `data-text="{pagination.page} / {pagination.pages}"` — its literal words are refused (`chrome-literal`, Story 4.9): English is a `data-t` key with the value as a param |
| 14 | adjacency as a compile-time **input** | `data-needs="section-above\|image-above\|last-before-footer\|share-emitted\|duplicate-post"` |

**Row 1 · `data-items`** — the largest single gap in the library, and named nowhere else. It is
distinct from `data-repeat`, which names a **Ghost** source; an authored array is *user* data and is
baked at compile as N static blocks. Per-item props are written in full.

**Rendered since Story 4.5, identically on both emitters.** The element is copied once per item, in
the array's order, and each copy's props are read from that item — `logos[].name` in copy *i* is item
*i*'s `name`; the theme bakes the N copies as static markup, and each item's text is parked and
serialized like any other user text, its mark allow-list looked up by the `[]` path. **Zero items
renders nothing.** A Ghost binding inside an item keeps its own guard. **A list renders at one level:**
a `data-items` inside another `data-items`, or inside or on a `data-repeat`, refuses by name — a
per-item path resolves against exactly one enclosing array. The panel's side of the same array is the
Item List (§2).

```html
<ul class="logos">
  <li class="logos__item" data-items="logos">
    <img class="logos__img" data-prop-attr="src:logos[].src;alt:logos[].alt" src="/logo.svg" alt="">
    <span class="logos__name" data-prop="logos[].name">A partner</span>
  </li>
</ul>
```

**`data-items-limit` caps what THIS design draws** *(Story 5.11, FR-D13)*. "A design renders only as
many list items as its structure fits — eight items shuffled into a three-card layout shows three."
Nothing can derive that number: how many a design fits is decided by its own CSS
(`grid-template-columns`), which no parser reads back, and `PropDef.max` is the **category union's**
ceiling and cannot narrow per design. So the design declares it where it declares everything else
about its list — on the `data-items` element, with `data-repeat-limit`'s own 1–100 grammar and its
own guard: a `data-items-limit` with no `data-items` on the same element is refused (`orphan-items-limit`
at assembly, and by name at render), because a modifier with nothing to modify would ship verbatim.

**The items past the cap are not gone.** They stay in the instance and are drawn again by any design
whose cap fits them (FR-D19); the settings panel says which is which — *"3 items · 2 shown in this
design"*. The cap is applied inside the one function both emitters share, so the canvas and the
shipped theme bake the same number of blocks by construction.

```html
<ul class="logos">
  <li class="logos__item" data-items="logos" data-items-limit="3">…</li>
</ul>
```

**Row 2 · a declared query.** A filter, a limit and an order live in `design.json` and are referenced
by key. There is no attribute in which one can be composed, so AD-36 holds by construction.

```html
<article class="card" data-repeat="latest" data-partial="post-card">…</article>
```
```json
"dataBindings": { "latest": { "source": "posts", "filter": "featured:true", "limit": 9,
                              "order": "published_at desc" } }
```

**Row 3 · the two arms.** `data-empty` stays the **one**-armed guard; `data-if` / `data-else` is the
two-armed form.

```html
<p class="card__excerpt" data-if="custom_excerpt" data-bind="custom_excerpt">The excerpt the author wrote.</p>
<p class="card__excerpt" data-else data-bind="excerpt">The excerpt Ghost generated.</p>
```

**Rendered since Story 4.10, on both emitters.** The theme is `{{#if path}}<the if arm>{{else}}<the else
arm>{{/if}}` — `{{#if}}` only, and a field the matrix types `number` adds `includeZero=true`; with no
`data-else` it is `{{#if path}}…{{/if}}`. The canvas keeps **exactly one** arm, by Handlebars' own `{{#if}}` test
(`''`, `0` without `includeZero`, `false`, `null` and `[]` take the else arm). Every guard a binding on either arm
adds nests **inside** the arm, and a media guard on the same field as the condition **is** the condition **on the
same element** — one `{{#if}}`, not two (a child guarding the same field still adds its own; harmless, DW-153):

```html
<img class="brand__logo" data-if="@site.logo" data-bind-attr="src:@site.logo" alt="">
<span class="brand__name" data-else data-bind="@site.title">Orbit Weekly</span>
```
```hbs
{{#if @site.logo}}<img class="brand__logo" alt="" src="{{@site.logo}}" data-site-logo="">{{else}}<span class="brand__name">…</span>{{/if}}
```

**Ghost's logo carries a stamp you never write** *(Story 7.11, FR-Q5, AD-17)*. Both emitters add `data-site-logo` to
every `<img>` whose `src` binds `@site.logo`, and the token block draws the site's **Dark logo** there in dark — `content`
from Ghost's Dark logo setting, under each of `MODE_SELECTORS`' dark conditions — so every design that prints Ghost's
logo gets the dark swap with nothing of its own. Unset, the picture draws its own `src`; with no logo at all, the
`data-else` wordmark shows in both modes. A design never writes the attribute or selects on it
(`site-logo-attribute`), and no control may be named `site-logo`. A header's own authored logo (A1's
`logo`/`logoLight`) is Epic 9's, not this stamp's (DW-150, R-240).

**A design's own picture on a dark ground** *(Story 9.1a, A1's Logo row)*. An `image` prop may name the image prop drawn in its
place in dark — `"logo": { "type": "image", "dark": "logoLight" }`. Where that picture is set, both emitters stamp the element
`data-logo-dark` with `style="--logo-dark: url(…)"` (the bundled file through `{{asset}}` in the theme, the canvas's own address
there) and the token block draws it as `content` under each dark condition, on the canvas and in the theme alike; unset, the
element takes 7.11's `data-site-logo`, so the site's Dark logo is drawn there instead, and with none of those the picture keeps its
own `src`. A design never writes or selects on either stamp (`site-logo-attribute`), a `dark` naming anything but another image
prop is refused (`dark-image`), and no control may be named `logo-dark`.

**What a condition may name.** `{{#if}}` tests truthiness, so a condition is legal wherever the context matrix
allows the path as a **condition** (a boolean — `@site.allow_self_signup`), as a **value** (`@site.logo`,
`custom_excerpt`, a count) or as a **repeat source** (`posts`: an empty list takes the else arm). `@member`, an
object, a helper and a misspelt field stay refused with `bindable`'s sentence; a value failing the path grammar is
AD-36's. Refused by name on both emitters: a `data-else` that is not the **next element sibling** of a `data-if`
(text and comments between them are fine), `data-if` and `data-else` on one element, and either arm of a pair on a
`data-repeat` or `data-items` element — the else arm would sit outside the copies the if arm makes, so put the
repeat inside the arm.

**Row 4 · member visibility.** Server-rendered on both emitters — client-side member gating would be
both slower and a flash-of-wrong-content bug. Every Portal fragment inside a member ask carries
register 45(c)'s sentence: **with JavaScript off, nothing happens** (R-5).

```html
<div class="band__gate" data-members="anonymous">…the ask…</div>
<p class="band__thanks" data-members="paid" data-prop="paidNote">Thank you for subscribing.</p>
```

**Rendered since Story 4.10 — exit construct 2.** Ghost's own member test, read in both releases
(`update-local-template-options.js`): `@member` is `null` signed out, and `@member.paid` is `status !== 'free'`,
so a **comped** member is paid — and so is a **gift** member, Ghost 6's fourth status (`MEASUREMENTS.md` §46, Story 5.14).

| `data-members` | Theme | Canvas keeps it when `RenderInput.member` is |
|---|---|---|
| `everyone` | no wrapper | always |
| `anonymous` | `{{#if @member}}{{else}}…{{/if}}` | `anonymous` (the default) |
| `free` | `{{#if @member}}{{#if @member.paid}}{{else}}…{{/if}}{{/if}}` | `free` |
| `paid` | `{{#if @member.paid}}…{{/if}}` | `paid` (comped, and Ghost 6's gift, preview as paid) |

`{{#if}}` only — never `{{#unless}}`, never `{{#has}}` (FR-D16) — and no member field is ever printed (R-28). The
gate is the **outermost** wrapper of its element. Refused by name: a `data-members` inside another, and one
sharing its element with `data-repeat`, `data-items`, `data-if` or `data-else` — wrap it instead.

**A section's show-to** is `RenderInput.visibility` (one of the four states, default `everyone`) — Layers' Member
visibility, whose control is Story 5.4's. The section root is gated exactly as if it carried `data-members` with
that value, on both emitters, and on the canvas a visitor outside it gets `""`. A root carrying `data-members`
itself while `visibility` is not `everyone` is refused: one audience per section — and so is a root `data-if` whose
`data-else` sits beside it, outside the root the show-to gates; put both arms inside the root. **A member ask the markup itself
makes** — a subscribe form, a Sign in action — sits inside `data-if="@site.allow_self_signup"` (R-4): self-signup
implies members, so one condition hides every ask on an invite-only site. *(Story 5.20)* **The flag is the ask's own**:
a free ask — a subscribe or sign-up form, `data-portal="signup"` or `signup/free` — sits inside
`@site.allow_self_signup`; a paid ask — `signup/<tier>…`, `offers/…`, `account/plans`, or a bound
`data-bind-attr="data-portal:signup/{id}…"` — inside `@site.paid_members_enabled`. *(Story 7.6)* Every `data-portal`
value must name a page both majors' Portal opens — `PORTAL_PAGE` in the library's vocabulary, Portal's own grammar
read in source: `signup` (with `free`, `monthly`, `yearly`, a tier id and a cadence), `offers/<id>`, `signin`,
`account` and its `plans`, `profile` and `newsletters` pages, `support` and `recommendations`. Anything else —
Ghost 6's `share` and `gift` included, which Ghost 5's Portal lacks — opens Portal's default page, and the compiler
refuses it naming the file and the value. The gate may be on the element or
on any element around it, never on an else arm; `members_enabled`, a tier count or the other flag never satisfies it
(`member-ask-ungated`, `memberAsks` in `validate.ts` is the one reader of which asks a design makes). Sign in and
Account ask nobody to join and are never gated. **A link whose destination the customer picks is gated by that
destination, in `linkAttributes`' one place** (`linkGate` in `marks.ts`): a Portal record that asks to join is wrapped
in `{{#if <flag>}}` in the theme — a link mark keeps its words in `{{else}}` — and on the canvas the ask is absent
where the connected site's flag is off (UX-DR3). A link already inside a `data-if` on its flag is not wrapped twice.

**Row 5 · position.** `@first` spans, and "featured" reaches a grid through `Source: Featured`
— cross-iteration state is not expressible and is not attempted (R-1). Numbering **restarts on every
page**, and the specs say so.

```html
<span class="card__rank" data-index="number">1</span>
<span class="card__flag" data-when="first" data-t="card.featured">Featured</span>
```

**Row 6 · pagination.** Ghost's own. It restricts the design's `compileTarget` (R-7), and that
restriction is checked when the design is validated, not when it renders.

```html
<nav class="pager" data-t-attr="aria-label:pagination.label">
  <a class="pager__prev" data-pagination="prev" data-t="pagination.newer" href="#">Newer posts</a>
  <span class="pager__numbers" data-pagination="numbers">1 / 1</span>
  <a class="pager__next" data-pagination="next" data-t="pagination.older" href="#">Older posts</a>
</nav>
```

**Row 7 · nesting** needs nothing new. Repeats are processed **deepest-first** so an inner repeat's
tokens exist before the outer replacement carries them into the string; forward order ships them
raw. Executed, and the reason is written beside the code in `compile.js`.

**Row 9 · a bare helper.** `data-bind` requires a path and these have none.

```html
<div class="article__body kg-canvas" data-helper="content"></div>
```

**Row 10 · per-target markup.** A26–A28 aside, the case this exists for is A24's
`@page.show_title_and_feature_image` guard, which belongs on `page.hbs` and nowhere else. A
`data-target` may name only a template the design's `compileTarget` includes.

```html
<header class="post__head" data-target="page.hbs" data-if="@page.show_title_and_feature_image">
  <h1 class="post__title" data-bind="title">Page title</h1>
</header>
```

**Row 11 and row 13 · the token form.** Any value mixing static and bound text uses one mechanism:
each `{…}` run is a binding path, everything else is literal, and a stray brace is refused rather
than guessed at. *(Story 4.9)* In `data-text` the literal part may carry **no letter or digit**: a word
there is English no customer can translate, refused as `chrome-literal` — write the sentence as a
catalog key with the value as a param (`data-t="post.reading_time minutes=reading_time"`).

```html
<a class="tier__cta" data-bind-attr="data-portal:signup/{id}" data-prop="tierCta">Choose this plan</a>  <!-- inside a tiers repeat: id is the tier's; a paid ask, so inside data-if="@site.paid_members_enabled" (R-4) -->
<p class="pager__of" data-text="{pagination.page} / {pagination.pages}">1 / 3</p>
```

**Row 12 · the inline custom property.** AD-3's one carve-out, made machine-checkable **by
construction**: the directive can write nothing but a single custom property, so there is no inline
declaration left for a gate to police. It exists because a tag's accent colour is set by its owner
in Ghost and is unknowable when the stylesheet is authored; the stylesheet still does all the
styling and only **reads** the variable.

```html
<li class="card__tag" data-bind-style="--tag-accent:accent_color">…</li>
```
```css
.card__tag { border-inline-start: 3px solid var(--tag-accent, var(--border-hairline)); }
```

**Row 14 · adjacency is an input, not a lookup.** Inflozo knows the whole page at compile — every
placed section, its order, its neighbours. Ghost's render knows far less, and not what the editor
saw. A design therefore **states what it needs to know** and the compiler answers it from the
placement list and bakes the answer in. There is no runtime `{{#if}}` for it and no probe (AD-37,
R-8, R-19).

```html
<section class="band" data-bg="surface" data-spacing="comfortable" data-divider="line"
         data-needs="section-above">…</section>
```

### The five exit constructs

| Exit | Construct | Directive |
|---|---|---|
| 1 | `{{#get}}` blocks | row 2 above — `data-repeat` + `dataBindings` (and R-108's `fixed`) |
| 2 | member visibility | row 4 above — `data-members`, rendered since 4.10, with the section's show-to |
| 3 | chrome strings | `data-t="key name=path"`, `data-t-attr="attr:key name=path"` — rendered since 4.9 |
| 4 | `srcset` / `sizes` | `data-bind-srcset="path\|img_url"` |
| 5 | control → `data-{control}` on the root | **not a directive** — generated from `controlSchema` |

**Exit 3 · strings** *(Story 4.9, FR-Q6)*. Every visitor-facing phrase a design prints — "Older posts", a
skip link, a button's accessible name — is a **catalog string**: a permanent `namespace.name` key with an
English default, in `packages/library/strings/catalog.json`, whose normative table is appendix-h1 §3. A
design never carries an English literal where a visitor reads it; the key must exist **before** the design
is authored (S9), and adding, rewording or retiring one is the owner's call. Keys are grouped by function,
not by category — one `card.read_more` for every card — and `node tools/check-catalog.mjs` holds the two
copies equal and prints the totals.

**The grammar.** `data-t` is the key, then one `name=path` param per placeholder in its default, separated by
spaces. A path is `data-bind`'s grammar, helper included; a helper's argument **runs to the end of the
value**, so a param written after it becomes part of the argument and is refused.

```html
<button class="hdr__search" type="button" data-ghost-search data-t="search.trigger_label">Search</button>
<p class="post__by" data-t="post.by author=primary_author.name">By Ana Lee</p>
<time class="post__updated" data-t="post.updated_on date=updated_at|date:D MMM YYYY">Updated 20 Aug 2026</time>
```

| Canvas | Theme |
|---|---|
| the shim's `t()` over the project's strings (`RenderInput.strings`, the catalog's English when none are handed): "Search", "By Ana Lee" | `{{t "search.trigger_label"}}` · `{{#if primary_author.name}}<p class="post__by">{{t "post.by" author=primary_author.name}}</p>{{/if}}` · `{{t "post.updated_on" date=(date updated_at format="D MMM YYYY")}}`, guarded on `updated_at` |

**The guard.** Each param is guarded on `guardField(path)` — with `includeZero=true` for a field the matrix
types `number` — and the element **hides** when one is empty, on both emitters. Recorded on both majors
(MEASUREMENTS §44): an empty param leaves a hole ("Page 1 of "), an omitted one renders "An error occurred",
so a call supplies **exactly** its key's placeholder set; and the only static fallback a `data-t` element
could have is its English sample, which V1 refuses. `data-empty` on a `data-t` element is therefore
refused, and so is a second text directive beside it. A plain param is the **field**, never the helper of
the same name: `minutes=reading_time` printed "0 min read" where `{{reading_time}}` prints "1 min read".

**The four attributes.** `data-t-attr` writes `alt`, `title`, `placeholder` and `aria-label` — the
attributes that hold visitor-facing text — in `data-t`'s grammar, entries split on `;`:

```html
<nav class="pager" data-t-attr="aria-label:pagination.label"> … </nav>
<input class="form__email" type="email" data-t-attr="aria-label:member.email_placeholder;placeholder:member.email_placeholder">
```

A key marked **js** (written by a module), **canvas** (the editor's own stand-in), retired or superseded is
refused in `data-t` and `data-t-attr`, each with its reason.

**A catalog string a customer may edit — S6.** A category's `text` prop may take its initial value from a
catalog key appendix-h1 marks **prop**. It declares `catalog` and **no** `default`:

```json
"submitLabel": { "label": "Button text", "type": "text", "catalog": "member.signup_cta" }
```

While the value is **empty** the theme emits `{{t "member.signup_cta"}}` and the canvas the handed string
("Subscribe"); the moment the customer types, the value is user text like any other. So the editor keeps a
catalog-linked prop empty until someone types into it, and a reset empties it again. `catalog` on a prop
that is not `text`, on a key not marked prop, or beside a `default` is refused (`catalog-prop`). The same prop
through `data-prop-attr` writes `alt`, `title`, `placeholder` or `aria-label` — the four `data-t-attr` writes —
and both emitters refuse it into `href`, `src` or `poster`, because neither a catalog string nor an override
passes `safeUrl` (AD-36).

**Strings a module writes — S5.** `{{t}}` cannot reach text JavaScript writes, so a module's row in
`packages/library/modules/registry.json` lists the js keys it writes as `strings`, and **both emitters stamp
one attribute per key on every mount of that module**, from the project's strings: strip the namespace,
`.` and `_` become `-`, prefix `data-i18n-` — `countdown.days` → `data-i18n-days`. The module reads it with
`ctx.t('days', { count })`. The canvas carries `data-i18n-days="{count} days"`; the theme carries the same
value with its braces as numeric entities, because an override is user text and Handlebars parses attribute
values (AD-5) — the browser decodes them, and `core` reads `{count}` intact. Every entry must be a live js
key, two keys may not derive one attribute, and a design never writes `data-i18n-*` itself. Only `countdown`
carries `strings` today, because appendix-h1 §3.3a names it; each other module's keys are declared by the
story that writes the module.

**Overrides.** `resolveStrings(overrides)` in `packages/library/src/catalog.ts` is the one door an override
passes: it returns every key's string, carries an override forward along the catalog's `migrations`, refuses a
blank one (R-106: Ghost prints the key for an empty value, so the build stops naming the phrase), and
**throws** — never drops — on a `credit.*` override (S7) or an unknown key. A render re-runs what it is
handed through it, so a tampered map fails at the canvas as it will at the compiler. Validating an
override's own text (V9, V10) and writing `locales/` are Epic 7's.

**Exit 4 · `srcset`.** The binding grammar produces exactly one expression per attribute, which is
not enough for a responsive image set, so it gets its own directive. The sizes are the shim's, not
the design's. A media guard must **enclose** it — the guard hides the element, never the attribute:
an unguarded `srcset` renders a malformed attribute the browser resolves as a relative URL, which is
a live 404 on the customer's site.

**`sizes` is NOT emitted and is not bindable** *(Story 4.3)*. `srcset` says what files exist;
`sizes` says how much of the viewport the image occupies, which is a fact about the **design's own
layout** — the design knows it and the runtime cannot. So a design writes `sizes` as an ordinary
static attribute in its markup, and `data-bind-srcset` emits the candidate list beside it. **It is
required** *(Story 7.6)*: the compiler's `checkGhostMarkup` refuses a `srcset` on a tag with no `sizes`,
since without one the browser assumes the full viewport width and fetches the largest file (NFR-2 (1)).

```html
<img class="hero__img" data-bind-attr="src:feature_image|img_url:l"
     data-bind-srcset="feature_image|img_url" sizes="(max-width: 72rem) 100vw, 72rem"
     data-empty="hide" src="/cover.jpg" alt="">
```

*(Story 7.6)* **Every candidate asks Ghost for WebP** — `{{img_url path size="…" format="webp"}}`, a
constant, never the design's value — as Ghost's own Source theme does; `src` keeps the picture's own format, a
Ghost that cannot convert serves the original, and an early Ghost 5 ignores the format. **`loading` is the
design's own attribute**, set from its spec in the design export (`lazy` below the fold, `eager` with
`fetchpriority="high"` for a hero's picture): the compiler cannot see the fold without making a section's text
depend on where it sits. **A picture drawn at one small fixed size** — an author photo — takes one rendition
(`src:…|img_url:xs`) and no `srcset`.

*(Story 7.29)* **A picture of the customer's own** — an `image` prop, bound with `data-prop-attr="src:<path>"` — is
bundled into the theme, and **its `srcset` needs the design's `sizes` too**. On a tag that carries `sizes`, both emitters
write the picture's fixed rendition set — 400, 800 and 1600 px wide and the original at its own width, ascending — the
theme through `{{asset "images/…"}}`, the canvas through its signed addresses; on a tag with no `sizes` the picture is
`src` alone and only its original ships. It is never `image_sizes` (FR-J3, AD-12). So write `sizes` on every `<img>` that
draws an image prop at more than one width, from the design's own layout, exactly as for a Ghost picture:

```html
<img class="hero__logo" data-prop-attr="src:logo" data-empty="hide" sizes="(max-width: 40rem) 50vw, 20rem" alt="">
```

**Exit 5 · controls.** There is no directive, and there must not be one: the root's control
attributes are **generated from `controlSchema`**, and the validator asserts the two match in **both
directions** — an attribute the schema does not declare is refused, and a control the root does not
carry is refused. That is what stops a stylesheet selecting on an attribute the design does not own.

**Since Story 4.5 the runtime generates them.** A render handed `controlSchema` (with the design's
`universals` and the instance's stored `controls`) removes every control attribute the author wrote on
the root and stamps `resolveControls`' output instead — each declared control and universal at its
value in force, a greyed control at its `inForce`, a stored value outside the offered set at the
default, an unknown stored name nowhere, and a no-value-locked universal not at all — with every name
and value re-checked against the vocabulary's grammar, so neither emitter can write a value the engine
did not resolve. A render with no schema keeps the authored root. The authored root is therefore what
the file shows when it is opened on its own: write the defaults there, and the validator checks each
value is one the design offers.

### The directives that survive into the theme

| Directive | Why it stays |
|---|---|
| `data-module="lightbox"` | *(Story 4.7)* `core` scans the live page for it and mounts the module on that element, so both emitters keep it where it was written. FR-G3's `js` is read from it. |
| `data-members-form="subscribe"` | Portal reads `form[data-members-form]` **itself** and applies the `loading` / `success` / `error` classes; executed against both majors. The designed states are real; the no-JS promise is not, so the library ships a designed `<noscript>` notice beside it — the reference fixture carries one; A22 #1's pilot does not until A22's category story brings R-5's key (DW-152). |
| `data-members-email` · `data-members-error` | *(Story 4.10)* Portal's own form attributes, read in `@tryghost/portal` 2.51.5 and 2.69.339 (the builds Ghost 5.130.6 and 6.58.0 pin): Portal submits `input[data-members-email]`'s value — a form without it **submits nothing** — and writes its message into `[data-members-error]`. Both take **no value** (a value on either is refused) and both emitters keep them where they were written. |

`data-ghost-search` survives too, and is Ghost's, not Inflozo's: opening Ghost's native search is a
single attribute on any button or link (R-24, FR-F6), which is what makes deleting A23 a
simplification rather than a loss of capability.

**Only the directives something on the live site reads SURVIVE into the emitted theme** — `core`
reads `data-module`, Portal reads `data-members-form`, sodo-search reads `data-ghost-search`, and Portal
parses `data-portal`. Every other directive is **consumed** by the compiler and must be
gone from every emitted file (Portal also reads `data-members-email` and `data-members-error`); AD-34's leak assertion checks exactly that, over
`vocabulary.ts`'s `CONSUMED_DIRECTIVES` rather than over a list restated in prose. A directive
added to the set without a `emitted: true` marker joins the assertion automatically.

**A comment in a design's markup is dropped by both emitters** *(Story 5.24c, DW-159)* — a designer's `<!-- … -->`
note reaches no visitor, removed from the parsed tree before the runtime writes its own markers.

**How the theme writes a design — the formatting contract** *(Story 7.1)*. The theme emitter does not ship
`innerHTML`: it writes each section to the contract in Story 7.1's spec (§ The formatting contract), over the DOM while
every expression is still a token (`packages/section-runtime/src/format.ts`). Two spaces a level; a start tag whose line
passes **120** columns, measured on its final text, one attribute per line; a block helper on its own line with what it
wraps one level in; and an element laid out one child per line **only where your own whitespace already fills every gap
between its children** — everywhere else it is written exactly as the serializer writes it. So the whitespace you
author is what decides the layout, and formatting never adds whitespace between two nodes you wrote touching: write
`<span>a</span><span>b</span>` and it ships touching. The one exception is a `data-repeat`'s rows, which Ghost prints apart (DW-333, above). At a section's top level — always one node per line — two nodes
you wrote touching would be separated, so `check-snapshots` refuses a design whose top-level nodes touch. `pre`, `textarea`, `script`, `style` and `title` ship verbatim,
and so does every element whose content the serializer writes raw or not at all (`template`, `iframe`, `noscript`,
`xmp`, `noembed`, `noframes`, `plaintext`), since walking their children would not be the serializer. The long-tag rule
applies in block layout; a tag inside inline content ships as written, however long.
The render-neutral claim rests on every design's text sitting under `white-space: normal` or `nowrap`, so a stylesheet
setting `white-space: pre`, `pre-wrap`, `pre-line` or `break-spaces` on anything but a `pre` or `textarea` is refused
(`white-space-pre`); a design that needs one is a question for the owner before it is built.

**What a design is promoted from, and how the theme reads it** *(Story 7.10, FR-Q3)*. A customer can hand a section's
switch or choice, a text or rich text it prints, a picture it prints, or the pack's accent to their site's owner as a Ghost
theme setting (Theme settings, or the ↗ beside the row in the panel). Nothing in a design declares this — the rules are
`packages/section-runtime/src/custom-settings.ts`'s, one module — but what you author decides what can be promoted:

- **A toggle, segmented or named select** becomes Ghost's `boolean` or `select`. In the theme its root attribute becomes
  ONE `{{#match}}` reader — `data-x="{{#match @custom.k true}}on{{else match @custom.k false}}off{{else}}on{{/match}}"`, a
  choice's branches `{{#match @custom.k "=" "Label"}}value` over every value label (the three-argument form, which both
  pinned gscans hold to the select's own options) — its `{{else}}` the value the canvas stamped. Your stylesheet is
  unchanged (AD-3), and the strip keeps a rule for every value of a promoted control. **Write `valueLabels` with no
  quote, apostrophe, backslash or brace** — such a control is never offered, because a label is a quoted `{{#match}}`
  argument (AD-36). A stepper and a swatch row are never promoted. **A `disabledBy` holds on the live site too:** a
  control another greys follows that control's setting there — a4/13's secondary action reads the promoted primary's
  setting, `off` wherever it is `off` — so the rule you wrote is never broken by a value Ghost holds, and the strip keeps
  every value of the follower as well.
- **A `text` or `richtext` prop** becomes Ghost's plain `text`: the theme prints `{{@custom.k}}` wherever the design prints
  the prop, inside `{{#if @custom.k}}` so an emptied value takes the prop's own empty behaviour — a catalog label's `{{t}}`,
  otherwise the element left out (DW-349's rule). A rich text keeps its marks in the doc while bound, out of force: the
  canvas and the panel draw it as P0-1's plain-text lock, and deleting the setting brings the formatting back. **A prop
  carrying `tokens` (R-27) is never promoted** (Ghost would print `{members}` as typed), and neither is a `url`, `date`,
  `icon` or `array` prop, nor a field inside an authored list. A promoted text never reaches a URL attribute (refused by
  name).
- **An `image` prop** read into `src` becomes Ghost's `image`: `src="{{#if @custom.k}}{{img_url @custom.k}}{{else}}…the
  section's own picture…{{/if}}"`, or, with no picture of its own, the element guarded on the setting (with `srcsetExpr`
  of it where the element carries `sizes`).
- **The accent** sets one custom property in `default.hbs`'s head from `{{@custom.*}}`, and the token block reads it through
  `var(--setting-accent, #hex)` wherever its light value is or holds the accent — so author accent-coloured parts with
  the accent's tokens (`--accent`, `--button-fill`, the link tokens), never a literal hex, or a site owner's colour will
  not reach them.

The compile refuses a setting whose section is gone, hidden or no longer offers what it was promoted from, in the
module's own words, and leaves out one a shuffle parked (FR-D19); its last check holds the declared keys and the
`{{@custom.*}}` readers to one set, so `GS100` and `GS090` cannot fire.

---

## 4 · The refusals, and why each exists

Every one is `packages/library/src/validate.ts`, returning a **list** of failures rather than
throwing on the first, and every one is paired in `validate.test.ts` with a legitimate neighbour
that still passes — a guard that blocks everything is not a guard (AD-36).

| Refused | Reason |
|---|---|
| an unknown directive — `data-bound="title"` | the set is closed. Both renderers read these, and a late addition re-authors every design that predates it. |
| `data-prop-attr2` | retired; the list form replaced it. Named, so the message says what to write. |
| a bound attribute not on the allow-list — `onload`, `style` | AD-36 (3). `data-bind-attr="onload:featureImage"` once emitted a live event handler, with a gate on the far side of the pipeline the only thing standing between that design and a shipped theme. |
| a binding path with a brace, quote, whitespace or backslash | AD-36 (2). The path is parsed and the mustache rebuilt from validated parts, never concatenated. |
| an unknown helper, or an argument outside that helper's own rule | AD-36 (2). `img_url:800"}}<script>…` emitted a live script into every theme built from that design. A helper with no argument is refused too — the harness accepted one by accident and emitted `size="undefined"`. |
| an `img_url` size that is not an `image_sizes` key | *(Story 4.3)* Ghost returns the **original** image and reports nothing, so the defect is invisible until a customer's page loads a 4000-pixel file behind a 300-pixel card. `800` was a width, and a width was never a key. |
| `data-pagination` on a design whose targets are not all paginated | R-7. `{{pagination}}` outside a paginated context is a FATAL render. Refused by the validator against `compileTarget` **and** by the runtime against the render's own target. |
| `srcset` in `data-bind-attr` or `data-prop-attr` | one expression per attribute cannot make a candidate list — that is `data-bind-srcset` — and a user-authored list would carry a later candidate's scheme past `safeUrl`. |
| a URL whose scheme is not `http`, `https`, `mailto`, `tel` or relative | AD-36 (1). Reduced to an inert, **visible** `#` — never silently dropped. `java\nscript:` is **rejected, not repaired**. |
| `data-empty` on an element with nothing to guard | FR-H8. A guard with no field emits `{{#if}}` on nothing — present, and empty. |
| `data-empty="fallback"` on an element binding `href`, `src` or `poster`, or carrying `data-bind-srcset` (`media-fallback`) | *(Story 4.6)* FR-H8's media rule. The only fallback an attribute can carry is the design's placeholder, a relative URL that 404s on the customer's site. Refused by the validator **and** the runtime, with one sentence. |
| a binding the context matrix does not allow at its scope on the render's target — a post field at the top of `index.hbs`, a misspelt path, a list or boolean as a value, `@custom.*`, `@member` | *(Story 4.6)* FR-H7. Ghost prints it as a silent blank. **Refused by the runtime** when a render names its target, in one error naming every refused binding; `checkBindings` returns the list. |
| a `data-module` naming `core`, a retired module, a name outside the registry, or a width that is not a whole number above zero (`accordion:0`) | *(Story 4.7)* FR-G7: a theme runs registry code only. `core` is platform and never declared; a retired name must not come back, and the refusal carries its ruling; a behaviour outside the registry needs no module (§2.2). Refused by the validator as `bad-value` **and** by both emitters with the same sentence. |
| a `<script>` element, an `on*` handler or a `javascript:` URL in authored markup (`authored-script`) | *(Story 4.7 review)* FR-G7(1): every script a theme runs is the registry, bundled into `main.js`, and `checkThemeJs` proves `assets/js/` holds nothing else — so the one road left, a script written straight into the markup, is refused at the door. AD-36 (3) closed the bound form; this is the authored form. |
| a `js-enabled` class in authored markup (`js-enabled-authored`) | *(Story 4.7)* `core` sets it on the element whose module it mounts, and a design never does: authored, the section sits in its JavaScript branch with JavaScript off, while editing and under reduced motion. |
| a module file whose top level is not one function declaration of its camelCase name, or an `assets/js/` file other than `bundle`'s `main.js` and `cards.js` | *(Story 4.7)* FR-G7(1). `bundle` throws, naming the file; `checkThemeJs` returns a sentence per file. An `export` concatenated into a classic script is a SyntaxError that turns every site to its no-JS state. |
| a `data-t` or `data-t-attr` key that is not in the catalog, or is retired, superseded, js-marked, canvas-only, or written for `{{plural}}` (`catalog-key`) | *(Story 4.9)* V2. Ghost prints a missing key as the key itself, to every visitor; a js string is `data-i18n-*`'s, a canvas one never reaches a theme, a retired one is no design's, and a default carrying a bare `%` (`archive.posts_many`) is `{{plural}}`'s count — derived from the default, never marked — so it reaches a page only as a `(t …)` sub-expression inside that helper. Refused by the validator **and** both emitters, each with its reason. |
| a `{{t}}` call whose params are not exactly its key's placeholder set (`catalog-params`) | *(Story 4.9)* V4. Recorded on both majors: an omitted param renders "An error occurred", and an extra one is a name no translator sees. The message names what is missing and what is extra. Validator **and** runtime. |
| literal words in a `data-text` template (`chrome-literal`) · a `data-t-attr` attribute other than `alt`, `title`, `placeholder`, `aria-label` · `data-empty` or a second text directive on a `data-t` element · an authored `data-i18n-*` | *(Story 4.9)* V1's lexical half and S5: English outside the catalog cannot be translated; the four attributes are the ones that hold text; a `data-t` element hides when a param is empty; the emitters stamp `data-i18n-*` from the registry. |
| `catalog` on a prop that is not `text`, on a key not marked prop, or beside a `default` (`catalog-prop`) | *(Story 4.9)* S6. The catalog string is the default, so a second one would be ignored; only a prop-marked string may become editable. |
| `maxChars` on a prop that is not `text` or `richtext` (`max-chars-type`), one that is not a whole number of at least 1 (`max-chars-value`), an authored `default` longer than it (`max-chars-default`), or a catalog string longer than it on a catalog-linked prop (`max-chars-catalog`) | *(Story 5.3)* FR-D4's hard limit. Only a field that is typed into has a character limit, and the words a field starts with — the design's own, or the catalog's — must fit the limit a customer is held to. |
| a C0 control character other than line feed and carriage return — **a tab included** — anywhere in `index.html`, `style.css` or `content.json`'s strings (`control-character`, naming the file and line) | *(Story 7.1 — Round 3's D13; the tab on the owner's ruling of Question 2, 2026-10-06)* The compiler's expression tokens and user-text markers are built from C0 characters, so a design carrying one could forge either. Refusing the character refuses every shape, which a lint over the marker's shape could not. The theme is written with two spaces a level and no tab, and nothing converts one, so a design carries none either. |
| `white-space: pre`, `pre-wrap`, `pre-line` or `break-spaces` on any selector that is not a `pre` or `textarea` (`white-space-pre`) | *(Story 7.1's review)* The theme serializer is render-neutral only where a whitespace run is one space or nothing — `normal` and `nowrap`. A `pre*` value elsewhere would let a line break the formatter placed reach the page. |
| a `data-partial` naming one of Ghost's own partials (`bad-value`) | *(Story 7.1, AD-36)* A repeat partial lands at the theme's `partials/` root, where Ghost registers `core/frontend/helpers/tpl/` first and a theme file of the same name replaces Ghost's own template across the whole site (read in both majors). Two designs declaring one `data-partial` name, and a class outside its design's root, are refused by `tools/check-snapshots.mjs`. |
| an authored `data-inflozo-*` attribute (`editor-attribute`) | *(Story 5.3's review)* The editor's own prefix: the canvas emitter's editing stamps, lifted off as the canvas mounts, and the state marks (`data-inflozo-hover`, `-selected`, `-editing`) its chrome is keyed on. An authored one would be lifted as a stamp or paint chrome at rest. |
| a render naming its target whose markup prints a bare text node, or an `alt` / `title` / `placeholder` / `aria-label`, holding a letter or digit that no directive writes | *(Story 4.9)* V1's tree half. **Refused by the runtime**, beside FR-H7's scope check, in one error naming every literal; `checkChromeLiterals` returns the list. Exempt: text under `data-prop`, `data-bind`, `data-t`, `data-helper`, `data-initials`, `data-index`, `data-text` or `data-pagination="numbers"`; an attribute a directive writes; `alt=""`; text with no letter or digit. |
| `data-initials` on a prop the category does not declare, on a prop that is not `text`, or inside a `data-repeat` | *(Story 4.6)* R-2. Two initials are baked only from a name the user typed; a person from Ghost shows one letter in CSS. The first two by the validator, the last by the runtime. |
| `bindingContext: page` | a page and a post are one resource; the difference is the product, and that is `compileTarget`. |
| pagination + a non-paginated target | R-7. Outside a paginated context `{{pagination}}` is a fatal render. |
| a `{{#get}}` + `error.hbs` or `private.hbs` | R-7. An error page that queries the database compounds the outage. |
| an `id` in `design.json` | identity is the directory path. A second source can disagree with it. |
| an inline `style` beyond one custom property, or one whose value is not a pack token | AD-3's carve-out is exactly one declaration wide, and the boundary is machine-checkable. A static value is `var(--…)`: §7.3 allows no hex outside the Style Pack, and the bound form is `data-bind-style`. |
| a `data-repeat-limit` on a declared query, a query nothing references, a key that is a source name | one number in one place; a dead query is a misspelt repeat; `posts` as a key is ambiguous with the context path. |
| a `data-empty` on a token-template binding | the guard is the URL entry's field, or the first entry's when none binds a URL, and a template has none. |
| a directive twice on one element · `data-repeat-limit` / `data-partial` with no `data-repeat` · `data-items-limit` with no `data-items` *(5.11)* · `data-if` with `data-else` on one element · empty markup | a browser keeps the first duplicate silently; an orphan modifier is silently ignored; the two arms are siblings; a source with no root is nothing. |
| a `data-items` on a non-array prop, a `data-prop` on an array, `url` or `image` prop | the compiler would bake an array as text or repeat over a string. `data-prop` takes `text`, `richtext`, `icon` and `date` *(Story 4.5)*. |
| a control disabled by itself, or by a value the other control does not have | the greyed-with-reason state could never fire (R-33). |
| a mark outside `strong · em · u · a`, tokens on a `url`/`image` prop, an `x[].y` with no `x` array, a `url` default that fails the scheme rule | AD-4's four marks; only text is substituted into; an item needs its array; an author's default is not user input. |
| a duplicated `bindingContext`/`compileTarget` value, a `minVersion` that is not a version, `helpers` that is not a list | sets are sets; FR-C5's watch compares a version and a helper list. |
| a root control attribute absent from `controlSchema`, **or** a declared control absent from the root | AD-3. The stylesheet must never select on an attribute the design does not own, and a control nothing carries is a sidebar writing into the void. |
| a universal control redeclared per design | R-23. Narrowing a universal's values is legal with a stated reason; renaming, inventing and `Inherit` are not. |
| a control with no values, or a default outside them | every control is closed-valued — that is what makes the data-attribute selector viable at all. |
| a control dependency with no reason | R-33. Greyed **with the reason shown**, never hidden and never a tooltip. |
| a control `type` outside `segmented · stepper · toggle · named-select · swatch-row`, or a control with no `label` or with a `group` outside `settings · content · layout · style` (`arrangement` is told it is `layout` now) | *(Story 4.5; the groups R-113's, Story 4.10)* Appendix C's control vocabulary is closed, and a text, link, picture, icon, date or list is a content prop, not a control. The panel prints a row title in words and puts the row in the accordion its role names. |
| a segmented control offering fewer than two or more than four values, a value longer than `PILL_CHARS` characters, or a value wider than its pill in the panel (`pill-words`) | *(Story 4.10)* R-114: pills are for short choices. The owner's example, "Spans two columns", is a dropdown; the fit is measured in the pill's own type (`pillWidth`), because a word never wraps — it widens its pill and squeezes the others. |
| one control name with two types, two value sets or two groups anywhere in the library; a built design's setting that `packages/library/control-groups.json` does not file, files under another group, or files under Data; one title printed twice in one panel, an accordion's title included | *(Story 4.10)* R-113, R-53, R-13: a name is a promise about what a control does, and a title is what the customer reads. `categoryControlUnion` returns the refusal naming both designs; `tools/check-snapshots.mjs` holds every built design to the register and every panel to R-13 on every commit. |
| a `darkCapabilities` that is not exactly what the design does in dark — a word it earns and leaves out, a word it does not earn, a word outside `tokens · background · override`, or a word twice (`dark-capabilities`) — and so any design whose stylesheet writes a colour literal or names a mode | *(Story 6.1, DW-196)* each word is derived from the design: `tokens` from its stylesheet, `background` from the Background values it offers, `override` from its own controls. A declaration nothing checks is one nothing can falsify; AD-30's "a design stylesheet that names a mode fails the build" is this refusal. |
| a stylesheet rule selecting on a `data-*` attribute that is no declared control or universal (`stylesheet-control-undeclared`), or on a value the design does not offer for it (`stylesheet-control-value`) | *(Story 4.10's Fix)* AD-3 from the stylesheet's side: renaming a control and missing one rule leaves a setting that does nothing, with every other check green. `validateDesign` reads `style.css` when it is handed one, as `tools/check-snapshots.mjs` does. |
| values that break their type's grammar — a toggle that is not exactly `on`/`off`, a stepper that is not ascending consecutive integers, a swatch row offering anything but the pack's roles, a named value that is not a kebab word — or a `valueLabels` key that is not a value | *(Story 4.5)* the grammar is what keeps the attribute selector, the panel's drawing and the stored value the same thing. A label for a value nobody can pick is a typo. |
| `inherit`, `initial`, `unset` or `revert` anywhere in a control or a `universals` narrowing | *(Story 4.5)* FR-F2, R-23 — no `Inherit`, and no other CSS-wide word, at section level. |
| more than `CONTROL_CAP` of one design's own controls | *(Story 4.5)* FR-F3. The universal trio and the Data group are not counted. |
| a control name whose attribute is already a directive (`items`), Ghost's `data-portal`, the visitor's `data-mode`, a Koenig card's `data-kg-*`, a translation's `data-i18n-*`, the token block's per-section hook `data-instance` or the site logo's stamp `data-site-logo` | *(Story 4.5; the next three Story 4.10's Fix; `instance` Story 6.5; `site-logo` Story 7.11)* AD-3. A control's attribute must mean nothing but the control, and a stylesheet may select on the first five. |
| `data-instance` in a design's markup or stylesheet (`instance-attribute`) | *(Story 6.5)* the emitters stamp it on a section whose dark override the token block writes (`darkOverrideCss`); authored, it would claim another section's dark look. |
| `data-site-logo` in a design's markup or stylesheet (`site-logo-attribute`) | *(Story 7.11)* the emitters stamp it on a picture whose `src` binds `@site.logo`, and the token block draws the site's Dark logo there in dark; authored, it would draw the Dark logo over a picture that is not Ghost's logo. |
| a selector naming a mode-scoped control's attribute that is not exactly `.<root>[data-<name>="<value>"]` at the top level, a root rule declaring anything but `--<root>-…` properties, or an offered value with no root rule or with a different property set (`mode-scoped-rule`) | *(Story 6.5, AD-30, DW-195)* a dark override reaches a visitor only as the dark value's root properties written into the token block for that one section; a rule keyed on the ground anywhere else would draw the light value for a dark visitor. § `style.css` above. |
| JSON null anywhere in `design.json` or `content.json` (`json-null`, naming the path) | *(Story 4.10's Fix)* nothing there takes null — a field that does not apply is left out — and every later check reads through fields, so null is refused before any of them. |
| a built design's setting that is not a row its own frame draws — its title with one of its values (a toggle's switch), or the drawn title the register's per-design rename replaces | *(Story 4.10's Fix)* R-74 for a setting's words, run by `tools/check-snapshots.mjs`: relabelling a setting to another row's registered title would move it between groups with every other check green. |
| controls that disable each other round a circle, or an `inForce` outside the control's own values | *(Story 4.5)* no value in force could be decided for any of them; what renders while a control is greyed is always one of its own values. |
| a control greyed by another in its own group and declared before it (`dependency-order`) | *(Story 4.10)* R-113: a group draws its controls in declaration order, so the setting that greys a row sits above it and the reason reads in order. Across groups the panel's group order decides, and a dependency there is legal. |
| a `universals` entry naming no universal, offering a value the universal does not have, with no reason, or dropping the universal's default without naming an offered one — or a no-value lock that names a default | *(Story 4.5)* R-23: a design offers **fewer** of a universal's values, never others, and says why at the control. R-103's lock has no value in force at all. |
| a root carrying a no-value-locked universal, or a root control value outside the values this design offers | *(Story 4.5)* R-103: a design whose look is what is behind it paints no ground of its own, so the attribute is absent. The stylesheet must never select on a value the panel can never set. |
| an `absent` note with no group or no sentence | *(Story 4.5)* P0-0. The note sits in its group, where the control would have been, and says why it could never act. |
| a prop with no `label`, or a `type` outside the content editors | *(Story 4.5)* the panel titles every field in words, and the type selects its editor. |
| list bounds on a prop that is not an array, bounds that disagree (a floor over the ceiling, starting items outside them), or a floor or ceiling with no sentence | *(Story 4.5)* R-12 and P0-3: Remove answers at the floor and Add greys at the ceiling, each with one sentence in the category's words — never a sentence written in code. |
| an `icon` default that is not in the vendored Tabler set, a `date` default that is not `YYYY-MM-DD` | *(Story 4.5)* R-104's set is the only source of a drawing; a date is the site's wall-clock day, stored unconverted. |
| a `data-items` inside another `data-items` or on or inside a `data-repeat` · an `icon` prop rendered with no icon lookup | *(Story 4.5)* **refused by the runtime, by name.** A per-item path resolves against exactly one enclosing array; an icon is never silently left out (R-26). |
| an inline token outside `members · term · n` | R-27. An allow-list by construction, never a general substitution pass. |
| a `data-prop` naming a prop the category does not declare | R-102. Add it to **this** category's union; a prop never crosses a boundary. |
| a `content.json` from another category | R-102, at assembly. |
| `fixed` that is not `true`, `fixed` beside `ids`, or `fixed` without both `limit` and `order` (`bad-get-fixed`) | *(Story 4.10)* R-108: the design fixes the number and the order, so it states both; a hand-picked list is already fixed. Also refused at emission by the shim's `getQuery`, which re-runs the declaration's grammar. |
| `set` on a control that is not a toggle, or a set's toggles declared apart (`control-set`) · a `cap` that is not a stepper's sentence (`control-cap-reason`) · `standing` other than `true` (`control-standing`) · `modes` other than `"both"` (`control-modes`) | *(Story 9.1a)* A1 spec §0·4–§0·9: a labelled group is toggles drawn as one block, a cap is a stepper's reason, and the two flags have one meaning each. |
| a `switch` prop whose default is not `true` or `false` (`switch-default`) · an `actions` record naming a prop that is not the switch, text or url its field needs (`action-record`) · a `data-show` on a prop that is not a switch (`prop-type-mismatch`) · a `navigation` naming no array of parent, label and url items (`navigation-children`), or markup with no `data-helper="navigation"` (`navigation-helper`) | *(Story 9.1a)* P0·4's card reads one record per action, and the menu reads one list; a field of the wrong type would be drawn as nothing or edited as another. |
| a value on `data-members-email` or `data-members-error` | *(Story 4.10)* Portal reads the attribute, not a value; both are valueless, like `data-ghost-search`. |
| an ask to join outside a `data-if` on its own flag — a free ask outside `@site.allow_self_signup`, a paid one outside `@site.paid_members_enabled` (`member-ask-ungated`) | *(Story 5.20)* R-4. With the flag off Ghost's Portal answers the click with "Memberships unavailable" or signs nobody up, so the ask is absent rather than broken (UX-DR3). A link record the customer sets is gated at emission instead, by `linkGate`. |
| a `tiers` query without `type:paid` and `visibility:public` at its top level (`tiers-unfiltered`) | *(Story 5.20)* FR-H6. The Content API answers the free tier and a hidden one with the rest (§54). Also refused at emission by the shim's `getQuery`, which re-runs the declaration's grammar. |
| `data-members-email` or `data-members-error` with no `data-members-form` around it (`members-field-outside-form`) | *(Story 5.24c, DW-161)* Portal reads the email box and the error line only inside the form it submits, so outside one the form sends nothing and its message lands nowhere. One ancestor walk with `member-ask-ungated`'s. |
| one `data-items` path drawn twice with two caps, or a cap and none (`items-limit-conflict`) | *(Story 5.24c, DW-213)* One list shows one number, and the panel reports the first copy's (`itemsShown`), so a second copy capped otherwise would disagree with it. Equal caps pass. |
| a control named `member-visibility`, or labelled "Member visibility" (`member-visibility-control`) | *(Story 5.24c, DW-186)* R-124: who a section is shown to is stored on the placed section and gates its root on both emitters; declared as a control it would write a second `data-member-visibility` nothing reads. |
| a `dataBindings` filter with a top-level `,` (`bad-get-filter`), and a `previewSeed` that is not a bundled dataset (`preview-seed-unbundled`) | *(Story 5.24c, DW-104)* The offline preview evaluates `field:value` joined by `+` and resolves the one seed `orbit-weekly`, so either would validate green and preview empty. A list of one field's values, `tag:[a,b]`, is one clause and passes. |
| `partials/content-cta.hbs` beside another target, in a category that is not a paywall, or a paywall without it (`paywall-target`) | *(Story 5.20)* FR-H6. Ghost renders the partial where `{{content}}` stops a post for a visitor who may not read it — a place, not a page — so it is the paywall category's one target and no other category's. |
| a `data-else` that is not the next element sibling of a `data-if` · either arm of a pair on a `data-repeat` or `data-items` · a `data-members` inside another, or on a `data-repeat`, `data-items`, `data-if` or `data-else` · a root `data-members` beside a show-to · a root `data-if` whose `data-else` sits beside it, under a show-to · a `member` or `visibility` outside the closed states | *(Story 4.10)* **refused by the runtime, by name**, on both emitters: the else arm follows its if arm; an arm beside a repeat would split the `{{#if}}` across the rows; member states do not nest and one element has one audience; one audience per section (the show-to gates the root alone). |

### What the validator deliberately does **not** check

It is **lexical** — a regex over each tag's attribute run — because its job here is to refuse an
unknown directive and a malformed value, and that is a token-level question. Four things need a real
parse and belong to Story 4.2, which brings one for the emitters:

1. nesting depth and repeat containment,
2. a `data-else` with no `data-if` sibling — refused by the runtime since Story 4.10,
3. a media guard that does not enclose its `srcset`,
4. a bare `{{ … }}` written into authored markup where `data-helper` belongs — section source is
   annotated HTML, **not** Handlebars, and today only review catches an author who forgets it.

Where a binding is **legal** — a `data-repeat` over a context path that does not exist (`post.tagz`), a
post field at the top of `index.hbs` — is a question about the tree and the target, not the tokens.
Since Story 4.6 the runtime's scope walk asks the context matrix at every render that names its target,
and `checkBindings` asks it without rendering (see *Where a binding is legal*). The validator still
checks the declared-query direction lexically — every declared key must be referenced.

**V1's tree half is the runtime's too** *(Story 4.9)*. Whether an element's text is a literal depends on
its ancestors — a word under a `data-prop` is replaced, the same word beside it is English — so the
validator refuses only what it sees in one attribute (a `data-text` template's words), and the runtime
walks the tree for the rest whenever a render names its target, beside the binding check.
`checkChromeLiterals` asks it without rendering.

**gscan's brace-free rules** *(Story 7.7)*. Five of Ghost's theme-checker rules match a theme file's text with no
mustache at all, attributes included: `currency_symbol`, `@site.lang`, `@labs.members` and `ghost.url.api` are errors on
both pinned checkers (gscan 4.49.7 for Ghost 5, 6.4.2 for Ghost 6), and an `/assets/` address in a `src` or `href` is a
warning (`GS030-ASSET-REQ`) unless `{{asset}}` writes it. So **a design's own markup never holds any of the five words, or
an `/assets/` address outside `{{asset}}`**: a design that did would trip Ghost's checker on every theme that places it,
and the gate would show it in its verbatim format. The validator does not refuse them; a design meets both checkers in CI
(`check-snapshots` for the pilots, `pnpm themes` for every design). A customer's words are the runtime's to make
safe, not the design's: `escapeUserText` writes one character of each trigger as its numeric entity (`GSCAN_INERT`,
AD-36), and a visitor reads exactly what was typed.

**The quality gate's authoring rules** *(Story 7.8, FR-J17, NFR-5)*. `qualityGate` reads every compiled theme as Ghost
assembles it, and four of its rules are a design's to keep, because the gate holds each on every compiled theme and CI holds
the compiled pilot theme (`check-snapshots`) and every design's own theme (`pnpm themes`) at zero findings of either level:

- **a link whose only content is a picture carries a never-empty `alt`** — NFR-5's chain
  (`{{#if feature_image_alt}}{{feature_image_alt}}{{else}}{{title}}{{/if}}`), a field Ghost always fills (a post's
  `title`, `@site.title`, a tag's or an author's `name`), a `{{t}}` label, or a guard around the link on the field the
  `alt` binds; an `alt=""` or a bare `alt="{{feature_image_alt}}"` there is `image_link_unnamed`;
- **every interactive element has a name axe-core 4.12.1 counts** — words or a bound field inside it, an image `alt`
  with words, `aria-label`, `aria-labelledby` naming an element with words, or `title`; for a field, a `<label>` or a
  `placeholder` — and an icon-only link or button without one is `name_missing`;
- **a design's headings never skip a level internally**: after its first heading, none goes more than one level deeper
  (`heading_skip`; a section's first heading may be any level, and the page's order is the customer's to arrange);
- nothing interactive sits inside a link or a button, no literal `id` repeats, and a design writes no `<main>` (the
  layout's is the page's one) — each `markup_invalid`.

A finding a customer's own choice causes — emptying a title, leaving a picture undescribed — is a warning that names the
section and the fix; the same finding on a design as authored is a library defect.

**Every design, compiled into a theme of its own** *(Story 7.33, NFR-6(b))*. `pnpm themes a17/1` (or `a17`, or nothing for the
whole library) compiles the design's section, at its starting values with every content field filled, on every file it targets,
and holds the theme to what a deploy's own checks and CI ask of a design: both gscans with nothing to say at either level, the quality
gate and axe-core, the Baseline floor, the text, script and image-size checks, the dead-CSS strip at the start and at every other
control value, and every `{{#if}}` and `{{#unless}}` on a field that exists where it stands. **Run it before a design is
committed.** GitHub runs it every night and on a push that touches the library (`.github/workflows/themes.yml`), and its sheet,
a pass or a fail beside each design, is what the category's owner gate reads. A failure names the design, the check and the file;
it is the design's or a shared primitive's to fix, never the lane's to excuse. What it does not compile: an unset field, a Dark
override, a promoted setting, another language or pack, a Light-only or white-labelled project, and the theme-size budget, which
is a customer's pictures (Story 7.29).

The ceiling is written down rather than left to be rediscovered; a `ponytail:` comment at the head of
`validate.ts` names it and the upgrade path.

---

## 5 · What a design previews against — Orbit Weekly and the three fixtures

*(Story 4.4.)* Every design's `previewSeed` is `"orbit-weekly"`, and that value now resolves:
`orbitWeekly.resolvePreviewSeed('orbit-weekly')` in `@inflozo/library` returns the Source resolver and
the fixtures; any other seed refuses by name — and since Story 5.24c the validator refuses it first (`preview-seed-unbundled`, DW-104). The data is `packages/library/orbit-weekly/`, the code
is `packages/library/src/orbit-weekly.ts`, and the proof is `src/orbit-weekly.test.ts`.

**The sample publication.** One file, `dataset.json`: feed posts, tags (six topics plus `newsletter`),
writers with portraits and bios, tiers (one Free, the rest paid), newsletters, navigation, brand and a
dozen press logos, all imagery drawn for it under `images/`. Its size is FR-H3's two rules, not a
number — the feed renders a first page, a middle page carrying both links and a partial last page, and
never equals `posts_per_page` — and the test asserts the rules. Every writer's archive fills because a
post may carry more than one author, as in Ghost; a card still shows one byline (`primary_author`).

**The fields a design may bind to, and where,** are the context matrix's (§3, *Where a binding is
legal*); the dataset carries the Content API's, by the dotted paths the shim reads — a
post's `id slug title url excerpt custom_excerpt feature_image feature_image_alt feature_image_caption
published_at updated_at created_at reading_time visibility featured access`, its `tags[]`, `authors[]`,
`primary_tag`, `primary_author`; a tag's `name slug url description accent_color visibility count.posts`;
an author's `name slug url bio profile_image cover_image website location count.posts`. Every count is
derived from the feed. Every URL sits on the reserved origin `https://orbit-weekly.example`, which the
canvas maps to where the images are served; a dataset image is never sized, because there is no Ghost
to size it (a rendition is asserted against `packages/ghost-shim/fixtures/` instead).

**A `dataBindings` entry fills from `orbitWeekly.resolveSource(binding)`**, which is what the editor
hands `getRows` on an unlinked project. It evaluates the grammar the Data group composes —
`field:value`, `field:-value`, `field:[a,b]`, joined by `+` — over `featured`, `tag`/`tags`,
`primary_tag`, `author`/`authors`, `primary_author`, `id`, `slug`, `visibility` on posts (and the
matching fields on tags, authors and tiers). An `or` (`,`), parentheses or a comparison **refuse by
name** rather than guess. With no `order` or `limit`, Ghost's own defaults apply, and those are asserted
against what both test servers returned, not restated. A filter that matches nothing is `[]`, and the
design draws its own empty state. A pager needing more pages than the feed has reads
`orbitWeekly.deepPagination()` — the depth is carried in `pagination` and no post is invented.

**`data-helper="content"` and `data-helper="comments"` resolve to the fixtures**, passed as
`RenderInput.fixtures = orbitWeekly.previewFixtures()`; without them the shim still refuses (FR-H3).

| Fixture | What it is | Where |
|---|---|---|
| 1 · the style-guide post | C4's article, *The four hundred domains that refuse to move* — one of each card in C4's order, **Ghost's own bytes**, recorded on both majors by `python3 tools/probe/record-cards.py` and split per block. Its variation sheet carries every class-affecting variant FR-H3 enumerates, labelled, from the same run. | `fixtures/ghost{5,6}/article.json` · `variations.json` · `variations.html` |
| 2 · the comments block | FR-H3's thread shape, drawn in Ghost's colours inside a dashed outline in both states, because `{{comments}}` emits a script and no DOM — nothing a theme writes reaches inside it. | `orbitWeekly.commentsFixture('member' \| 'signedout')` |
| 3 · the style-guide page | The same body created as a Ghost **page** (it prints byte-identical on both majors), and a page subject carrying `show_title_and_feature_image` for both states of the guard. | `fixtures/ghost{5,6}/page.json` · `orbitWeekly.subject('page')` |

The fixtures are in **no** Source and **no** count; they are reachable only as preview subjects
(`orbitWeekly.subject('post' | 'page')`). Three facts the recording settled, each now asserted: the
NFT card has **no Lexical renderer on either major**, so it is not in the fixture; the toggle card
renders **closed** only — open is what `toggle.js` sets on a click; and the signup card renders
`display: none` until Portal un-hides it, so the canvas does the same one thing Portal does.

**Looking at it.** `/style-guide` (behind sign-in, noindex, reached by typing the path) renders the
three fixtures inside `<main><article class="gh-content">`, loading the theme stylesheet, then the
simulated `cards.min.css` — the complement of the cards the user designed, today every chunk — then the
four vendored card scripts from `orbit-weekly/vendor/` (the directory carries every CSS chunk too, because the
simulated bundle is built from them). `/style-guide/variations` is the sheet. The recordings carry no
`?ref=` link tag: the recorder switches `outbound_link_tagging` off for the run and restores it.

## 6 · Cutting a library release

*(Story 7.27a, 2026-11-30 — FR-J14, AD-2, R-300–R-302.)* A customer's live site changes only when they ship, and a ship
always compiles against the one library the app carries — so **a change to the library reaches every site that redeploys**,
and the customer is asked first. What tells Inflozo there is something to ask about is a **release**: a numbered entry in
`packages/library/CHANGELOG.json`. Releases count up from 1; release 1 is the baseline (no entries, every unit's digest), and the
newest is `LIBRARY_VERSION`.

**What needs a release.** Any change to a **unit** of the library, each named exactly as an entry names it:

| Unit | What it covers |
|---|---|
| a design, `a17/1` | every file in `designs/a17/1/` |
| a category, `a17` | `designs/a17/content.json` |
| a preset, `paper` | its entry in `packs/packs.json` |
| `packs` | the rest of `packs.json`, but `presets` and `about` |
| `strings` | `strings/catalog.json` |
| `modules` | `modules/`, tests excluded |
| `icons` | `icons/tabler.json` |
| `fonts` | `fonts/pool.json` and `fonts/files/` |
| `gscan` | `GSCAN` in `@inflozo/theme-compiler/gate` (`fixtures/gscan/README.md`, step 5) |

Generated files (`snapshots/`, `baselines/`, `baseline.json`), the sample publication, editor-only data and code are not the
library: a compiler or app fix needs no release and rides every redeploy, as it always has. `pnpm check` runs
`tools/check-library-release.mjs`, which fails naming any unit whose bytes differ from what the releases record, so a design
cannot change without one. It reads the files git sees (tracked, or new and not ignored), and **every one of them is in a unit or
named in its `NOT_THE_LIBRARY` list with a reason** — a new kind of library file fails the check until it is given a unit or a
reason, so it cannot reach a site outside a release *(the review, 2026-11-30)*.

**How.**

1. Make the change, then run `node tools/check-library-release.mjs --draft` (Node 24). It prints the next release's skeleton:
   its number, today's date, the digest of every unit you changed, and an entry to fill.
2. Fill one entry per change: its **kind** — `new design`, `superseded design`, `schema migration`, `catalog key`,
   `Style Pack`, `design update`, `theme checker` or *(Story 7.27c)* `compatibility fix` (below) — the **ids** it touches (the unit names above; a `catalog key` entry names
   its keys, and covers `strings`), and **one line of prose in the language of the problem it solved**, the sentence a
   customer recognises their own bug in: "Author photos now wait until a visitor scrolls near them, so long post grids load
   faster." Never a count of the library's designs, categories or presets — the copy is count-agnostic.
3. Append the release to the end of `CHANGELOG.json` and run `pnpm check`. Every unit the release changed must be named by an
   entry, and the folded digests must equal the library on disk. The reverse holds too *(the review, 2026-11-30)*: a release
   records only units it actually changed, an entry names only units its release changed (a `catalog key` entry's release
   changes `strings`), and a `new design` entry names only a design no earlier release holds — so a change to a design a site
   already carries can never be filed under a kind that asks nobody.
4. **Never edit a committed release** — not its prose, not its digests. The check reads every committed `CHANGELOG.json` from
   git, holds each of them to the record as it stands — so an edit that was itself committed is still caught by the commit
   before it — and fails naming the commit that held the release as it was. A shallow clone reads only what it holds and says so (CI's check job reads the whole history). A mistake is corrected
   by the next release.

**What the customer then sees.** Only a change that reaches their site asks (R-301): an entry naming a design their last deploy
shipped (or its category), their Style Pack, or a part every theme carries (`packs`, `strings`, `modules`, `icons`, `fonts`,
`gscan`). A `new design` or `superseded design` entry asks nobody. For a project it reaches, the Projects card shows **Updates
available** (B14a), and the next Ship it adds an **Updates** step before the checks (B14b) — one row per improved design with
your line and its version pair (`v1 → v2`: a design's version is 1 plus every later release that changed it), then rows for
the Style Pack and the shared parts. Nothing is built until they press **Update and ship**.

### Superseding a design, and writing a control map *(Story 7.27b, 2026-11-30 — FR-J14's backward-compatibility contract)*

A design is **never deleted** — the check fails on a unit that disappears — because a site that placed it must go on rendering
it. Two things change instead, each held by the same `pnpm check` (`tools/check-library-release.mjs`, through
`packages/library/src/contract.ts`), from release 1 on, for every design, the provisional pilots included.

**Superseding.** To retire a design from the Section Picker, cut a release whose entry is `{ "kind": "superseded design", "ids":
["a17/1"], "prose": "…" }` and touch no file: a release of supersede entries alone records **no digest** (`"digests": {}`). The
Picker and every ring but a placed instance's own then leave it out; a placed instance, synthesis, the compile and the Updates
step draw it exactly as before, and nobody is asked. The entry names only design ids a release holds (never a category or a
preset), and its design's version does not move. **It cannot be undone:** the set is every such entry in the record, and a
committed release is never edited — so supersede a design only when its successor is in the Picker.

**Schemas are append-only.** Against the library at the commit that first held each release, the check fails naming the
design or category, the field and the release when:

- a `compileTarget` or `bindingContext` loses a member, or `surface` changes;
- a content prop path (list items' `items[].x` included) is gone or changes `type`, or a richtext loses a mark — there is **no
  content map**: a prop no design reads any more stays in the category's union, unused;
- a declared `universals` narrowing loses a value, or a universal undeclared at a release is newly narrowed;
- a control, or a value one offered, is gone — **unless the design's own map carries it**;
- *(the Review, 2026-11-30)* a control that took a dark value (`darkOverride`) no longer does, wherever its map carries it —
  keep it, or drop the control through the map; a `dataBindings` query key is gone (a stored Source, Count or Order lives under
  it); or a prop loses a `tokens` entry (R-27: a token no longer accepted prints as literal text).

**Writing a control map.** In `design.json`, `migrations` is a list applied in order, each step `{ "control": "<old name>", "to"?:
"<new name>" | null, "values"?: { "<old>": "<new>" } }`: `to` omitted keeps the name (a re-value), `to: null` drops the control
(its values go nowhere, and it takes no `values`), and `values` carries a stored value to one offered now.

    "migrations": [
      { "control": "per-row", "values": { "four": "three" } },
      { "control": "ratio", "to": "shape" },
      { "control": "first-cell", "to": null }
    ]

The check holds each map **total** — every value any release offered lands on a value the design offers now, or is dropped —
and **not live**: a re-value's old values are offered no more and its new ones are; a rename's or a drop's old control is no
longer declared, and a rename's new one is. So applying the map twice changes nothing and it never rewrites a value a customer
set on the live control. Renaming a control a second time means editing the first step too: `{ "control": "ratio", "to":
"frame" }` and `{ "control": "shape", "to": "frame" }`, never a chain through a name that is no longer declared. A release in which a design's map changed carries a **`schema migration`** entry naming that design (the
map is in `design.json`, so the design's digest moves too). The map runs at every door a stored doc comes in through — the
editor's read, a copy the customer's browser kept, and the compile's read — on live values, dark overrides and parked records
alike (`migrateDoc`). A change the rules refuse that a control map cannot carry — a content prop's type, a value transform — is
the owner's to decide first.

**The one section that can still fail to resolve** is a stored design id this app's library does not hold (a rollback to an
app older than a placed design). It opens as the nearest design — the category's designs offered on its template, the one
keeping most of its stored settings, then the lower number — with the old values parked under the old id and a note at the head
of Layers on every canvas; the next save stores it. Nothing for an author to do: it is why a map must be total.

### A compatibility fix, and the last design of a category *(Story 7.27c, 2026-11-30 — FR-C5, R-304, R-305)*

**`compatibility fix` has one meaning:** a change that restores a design's behaviour under a Ghost release — Ghost changed
something, and the design no longer does what it did. Nothing else is one: an improvement is a `design update`, however small.
**File it as a release of its own** — no other entry beside it — and name the units it changed, as a `design update` does (the
check holds it to the same rules, and the design's version moves). It matters because it is the one kind a customer can ship
without being asked: while every change pending for their site is a compatibility fix and they edited nothing since their last
ship, the Projects card says **Compatibility fix ready** and **Redeploy the fix** skips the Updates step and works from a second
tab. A fix filed beside an improvement makes that redeploy an ordinary one, which asks; an improvement filed as a fix would ship
to sites without asking — never do that. Never commit a pretend fix to test the path (R-304): the first real one does.

**Never supersede the last design of a category on a template** *(R-305)*. `pnpm check` fails naming the category, the template
and the release when a release's supersede entries leave a category with no design offered on a template (or the membership
canvases, or a Routes Manager template) it had one on — a stored section of that category there would have no design to fall
back to. Add its successor first, in an earlier release or the same one.

**Roll forward, never back past a release that adds a category.** An app rolled back to before a category existed cannot draw a
section of it: the editor, the export and Ship it refuse that project until the app is restored. Fix forward instead.
