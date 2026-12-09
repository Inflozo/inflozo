---
stepsCompleted: [1, 2, 3, 4]
inputDocuments:
  - _bmad-output/planning-artifacts/prds/prd-Inflozo-2026-08-17/prd.md
  - _bmad-output/planning-artifacts/architecture/architecture-Inflozo-2026-08-19/ARCHITECTURE-SPINE.md
  - _bmad-output/planning-artifacts/prds/prd-Inflozo-2026-08-17/reconcile-designs-decisions.md
  - _bmad-output/planning-artifacts/ux-designs/ux-Inflozo-2026-09-03/DESIGN.md
  - _bmad-output/planning-artifacts/ux-designs/ux-Inflozo-2026-09-03/EXPERIENCE.md
  - _bmad-output/planning-artifacts/design/claude-design-export/Inflozo/
---

# Inflozo - Epic Breakdown

## Overview

This document is the complete epic and story breakdown for Inflozo. **It expands PRD §8; it does not
re-plan it.** §8 already fixes the epic numbers, their titles, their sequence, their exit criteria and
every FR's owning epic. Every epic number and title below is §8's, verbatim — the story board keys the
category gate off the titles *The Shell Block* and *The Gated Library Pipeline*.

**Three rules govern every story here.**

1. **Counts are derived, never restated** (standing rule). Every library figure on this page came from
   `python3 tools/inventory-gen.py --check` and `python3 tools/export-roster.py`, run 2026-09-04. Where a
   number appears it is a snapshot of a derivation, not a maintained value.
2. **Matches the frame** (ruling R-74, `reconcile-designs-decisions.md` §A10). Every story with a surface
   names the frame it is built from — `EXPERIENCE.md` § Information Architecture gives every surface its
   frame — and carries a *matches the frame* acceptance criterion. The design authority is
   `_bmad-output/planning-artifacts/design/claude-design-export/Inflozo/`, which is never edited.
3. **The owner tests every screen himself, on the deployed site** (ruling R-80 as amended 2026-09-04).
   Every story with a screen is written so a non-engineer can test it: its spec carries `## In plain
   English` and `## Owner's manual test`, both derivable from the acceptance criteria below without
   guessing. His findings are fixed inside that story, never by a design pass.

**Where this document deliberately differs from the skill's defaults**, because §8 already decided:

| The skill would flag | §8's ruling |
|---|---|
| E0, E4 and E15 are "technical layers", not user value | Overruled — E0 is two blocking spikes, E4 is the runtime every category is authored against, E15 owns the launch gates |
| E1 and E13 both touch the dashboard (file churn) | Overruled — §8's E1 cut line names exactly what is in and out, and E13 closes it |
| E4 → E7 is a forward dependency between epics | Overruled — the **E4/E7 joint compile gate** is §8's design and is recorded as E7's closing story |
| A library category story is not independent | Overruled — R-85 makes a category a *run* of consecutive one-session stories, and the run is sequential by design |
| A UX polish or design-system epic should exist | Overruled — UX requirements fold into the §8 epic that owns the surface |

---

## Requirements Inventory

### Functional Requirements

Extracted from PRD §5. **132 FRs**, derived by counting `FR-<domain><n>` entries in §5 rather than from
any stated total. Ordered as §5 orders them — by dependency, not alphabetically.

**FR-A · Authentication & Accounts**

- **FR-A1** Sign-up and sign-in via magic link (Supabase Auth email OTP), branded template. No passwords exist anywhere in the product.
- **FR-A2** Passkey (WebAuthn) support via Supabase Auth, behind a feature flag: magic link first, then a post-onboarding nudge to register.
- **FR-A3** Account → Security lists registered passkeys, auto-named from the authenticator AAGUID, with rename and revoke.
- **FR-A4** Email change with re-verification; an address already registered to another account is rejected upfront, before any verification email is sent.
- **FR-A5** Account deletion: full cascade, suggestion anonymisation, 14-day soft-delete with one-click restore, explicit subscription handling across the window, snapshot download offered throughout, purge on the deadline regardless, no further email.
- **FR-A6** Sessions persist 30 days rolling; sign-out-everywhere is available.

**FR-B · Projects & Dashboard**

- **FR-B1** Dashboard project cards: a static Style-Pack-derived placeholder image, name, linked-site or sample-content badge, last-deploy chip, updated-at. Auto-captured thumbnails are deferred out of v1.
- **FR-B2** Create project from Starter template, Blank canvas, or Redesign proposals; Style Pack chosen at creation. Duplicate is **not** one of this surface's paths (owner, 2026-09-06, ruling **R-93**) — the capability stays on a project's ⋯ menu, FR-B3.
- **FR-B3** Rename, duplicate, delete (type-name-to-confirm) on every project, with the live-theme warning and the snapshot-survives rule.
- **FR-B4** Plan caps enforced at creation time with a contextual upgrade prompt (Free 1, Pro 25).
- **FR-B5** A project targets at most one connected site at a time, switchable; unlinked projects render the bundled sample dataset.
- **FR-B6** Dashboard also surfaces a connected-sites strip with health badges, an asset quota meter, and a "What's new" changelog popover.
- **FR-B7** Notifications centre: per-user feed of deploy outcomes, site health, Ghost-compatibility notices, billing events, library updates and announcements; unread badge, mark-all-read, 90-day retention with health and compatibility notices exempt from the prune.

**FR-C · Ghost Site Connections**

- **FR-C1** Connect flow — one credential pair now, the Staff Access Token deferred to first deploy. The no-token path is a designed path: no snapshot, no drift check, no automated routes upload, and deploy itself unaffected. A partially credentialed project is a first-class state.
- **FR-C2** Server-side validation by minting the Admin JWT and calling the authenticated `GET /admin/config/` — never `GET /admin/site/`. Reports the Ghost version (5.x/6.x accepted, 4.x rejected), probes `hostSettings.limits.customThemes` for Preview-only, computes the code-injection boolean and discards it, and reads Portal's floating-button state and the announcement-bar settings.
- **FR-C3** Key security: Admin keys and the Staff Access Token encrypted in Supabase Vault, never sent to any client, all Admin calls proxied server-side with per-request short-lived JWTs. The token's full-Administrator scope is disclosed where it is requested.
- **FR-C4** Auto-branding: a one-click "Use your brand" card seeding the accent into the Style Pack (the logo stays Ghost's, R-240; the navigation waits for the header epic, DW-66), and offering the site's announcement bar as a seeded A2 section with a one-click "turn Ghost's own bar off".
- **FR-C5** Multi-site (Free 1, Pro 10); a daily health check re-validating credentials, version, the Preview-only probe, live `routes.yaml` drift, Portal button and announcement settings; the once-per-transition "Reconnect needed" email under a one-per-site-per-7-days ceiling; and the per-Ghost-release compatibility broadcast with its narrow redeploy exemption.
- **FR-C6** Disconnecting never deletes projects or snapshots; snapshots bind to the site record id, never the raw URL, and orphan after 90 days with a notice and a download offer.
- **FR-C7** Redesign proposals: a one-click pass rendering 2–3 whole-site starter × Style Pack combinations on the user's real content, which must differ in layout structure; re-runnable from the dashboard.
- **FR-C8** Key rotation and reconnect: per-site Manage keys handling a partially credentialed site as an ordinary state. A site's URL is immutable — a domain move is a disconnect plus reconnect.

**FR-D · Editor Core**

- **FR-D1** Layout: slim top bar, collapsible left Layers panel, centre canvas, right Controls sidebar; the canvas carries zero editing chrome. The floor is a **device test, not a width test**: a phone — a touch screen whose shorter side is under 500 px, decided once as a project opens (R-201) — gets the Small Screen Notice; a desktop-class device holds the editor at 200% browser zoom.
- **FR-D2** Hover state: 1px outline, name tag, Previous/Next design arrows, duplicate, delete, drag handle, and a hairline "+" between sections.
- **FR-D3** Click selects a section; Esc deselects; clicking a text element inside a selection enters inline editing.
- **FR-D4** Inline editing of every text prop, with a floating toolbar offering exactly four marks — bold, italic, underline, link. Rich text is stored as **text plus mark ranges**, never as an HTML string; the compiler is the single serialisation point.
- **FR-D5** Layers panel: ordered list, drag reorder, per-instance rename, duplicate/delete, visibility toggle; site-wide singletons as a pinned group; at most one Post Content section per layout, refused at placement; non-placeable treatments never appear; CTA-bearing sections carry the member-visibility control, drawn in the settings panel's Section settings and not in Layers (R-124).
- **FR-D6** Template switcher: Home, Post, Page, Tag, Author, Membership (Signup/Signin/Member Home), 404, conditional Private, plus custom templates. Synthesis applies to exactly seven templates, and synthesised templates are visible and marked.
- **FR-D7** Light/Dark authoring with mode-scoped controls, the moon badge, per-section "Clear dark overrides", and the project-level Light only / Light + Dark setting. No visitor mode-toggle is offered on a pinned colour scheme.
- **FR-D8** Device preview — Desktop / Tablet 834 / Mobile 390, display only, resizing the canvas in both axes to a real device size.
- **FR-D9** Undo/redo: 100-step history over content, controls, ordering, shuffles and pack changes; persists locally across reloads; cleared on a superseding hydrate.
- **FR-D10** Local-first persistence: every change written immediately to local storage, cloud sync on an interval and at defined moments, manual ⌘S, four indicator states, and an honest fallback when local storage is unavailable.
- **FR-D11** Keyboard map: ⌘K · `[` `]` · ⌘D · Del · ⌘Z/⇧⌘Z · ⌘S · 1/2/3 · L · `.` · Esc · ⇧R (Site Remix) · P (Preview). Later states carry no shortcut, deliberately.
- **FR-D12** Section Picker: full-screen overlay, category rail, search, live previews in the project's own pack and content, Free/Pro badges, context filtering on `bindingContext` and `compileTarget`, non-placeable treatments absent.
- **FR-D13** Variant Shuffle: cycles a section through its category's designs in place, carrying content and control values under the carry/park/default rule, restricted to designs sharing the instance's binding context and compile target.
- **FR-D14** Canvas is site-width, fit-to-viewport, no zoom in v1, no cap on sections per template; holds NFR-1 on the 40-section fixture, degrading gracefully beyond it.
- **FR-D15** Content-source pill naming the site or sample content, and the preview subject.
- **FR-D16** Member-state preview — Logged out user / Free member / Paid member — with the proven `@member` field set, the shimmed announcement strip following visibility, gated bodies always rendering the fixture, and a nudge naming the states not yet looked at.
- **FR-D17** Site Remix: one action re-rolls pack and/or every placed design with all content preserved. Never-lose-content covers **control values** as well as content props, and the gate is mechanical.
- **FR-D18** Edit lock: one editing context per project across tabs, browsers and devices, with the request/no-response/take-over protocol and the unsynced-edit count stated in edits. Deploy and ZIP export require the lock.
- **FR-D19** Design navigation — the library's primary control: `[` `]`, hover arrows, and the sidebar Design picker showing position. Switching obeys **carry, park, default**, and every design remembers itself — a return by any route shows it exactly as it was left (R-205).
- **FR-D20** Preview toggle: JavaScript behaviours do not run on the canvas while designing; layout-affecting CSS always does. Each module declares `edit-safe`, and the non-edit-safe ones — shrinking headers, scroll reveal, tabs and accordions among them (R-174) — render in their resting state; a held-still part that moves by itself carries a PAUSED chip only while its section is pointed at or selected (R-175).
- **FR-D21** Paginated preview: any canvas showing a paginated feed can be previewed on page 2, deliberately a middle page carrying both a previous and a next link.
- **FR-D22** Preview subject: every single-resource canvas renders one chosen resource — the fixture by default, overridable from the sample publication now and from the site's own content once connected (R-165), persisted per canvas and named in the pill.

**FR-E · Style Packs**

- **FR-E1** Every pack token is either **computed** or **authored**, and Appendix D says which per row; the author is asked only for genuine judgement. Full token set per pack, including the 30-pairing font pool.
- **FR-E2** 12 curated presets ship with hand-tuned paired light + dark palettes; switching restyles the canvas live in ≤ 300 ms.
- **FR-E3** Every token is user-editable per project, per mode, with a live AA contrast check that warns and never blocks. Custom packs are per-project by design.
- **FR-E4** Tokens compile to CSS custom properties with **one** declared list of mode conditions and nothing else in the theme selecting on mode. Three inputs decide the mode in a normative precedence: the owner's pin; on Auto, the visitor's choice; then the system preference (R-239, Story 6.5).
- **FR-E5** Auto-branding seeds the site's accent colour into the active pack — the dark accent lightened only where it would be hard to read (R-241); the logo is not seeded, it stays Ghost's (R-240).

**FR-F · Control System**

- **FR-F1** Controls come from a shared vocabulary of simple, visual, named-value types, including **Item List** for authored repeating blocks — never for a Ghost-bound repeat. Remove never greys.
- **FR-F2** No units, no hex, no CSS concepts at section level; width is not a per-section control.
- **FR-F3** Sidebar structure: every setting in the accordion its role names — **Section Settings · Content · Layout · Style · Data**, nothing pinned above them (R-113); pills only for short choices, a longer one a select (R-114). Controls are per design, ≈ 15 visible per design, plus the three universal controls. A control another control disables is greyed **with the reason shown**, never hidden.
- **FR-F4** Per-control and whole-section reset — "Reset this design" carries its icon and asks first (R-115); every control change paints optimistically within one frame and re-renders inside the 100 ms budget.
- **FR-F5** Mode-scoped controls carry a moon badge when a dark override exists.
- **FR-F6** Link Picker is Ghost-aware: internal resources, Portal actions compiled to real `data-portal` values, external URL, email, and Ghost search via `data-ghost-search`. `newTab` and `rel` are part of the stored mark record.
- **FR-F7** Controls are schema-driven from the section registry — one schema powers sidebar, validation, defaults, dark-capability flags and the compiler. A control may declare what disables it, and the declaration carries the reason. One schema per design, one union schema per category.
- **FR-F8** A link to a page Ghost does not publish is authored, never assumed: a Text Field plus a Link Picker, rendering nothing until a destination is set.

**FR-G · Section Library**

- **FR-G1** The library ships every category and design inventoried in Appendix A, which **is** the count, generated from the design export. Appendix A is normative and a GA floor; the placeable/non-placeable split is declared there.
- **FR-G2** Every category ships at least 2 Free-tier designs — exactly the two the owner picked for each category (R-17, R-212) — distributed across contexts, with the floor guaranteed for every context reachable from the seven synthesizable templates and `private.hbs`.
- **FR-G3** Section registry entry format, with `contentSchema` as the category's union and `controlSchema` per design (`quickControls[]` withdrawn by R-113); `bindingContext` and `compileTarget` as the filter placement and shuffle obey; `ghostCompat` authored with the design; annotated HTML, not Handlebars, as the source; plain CSS consuming Style Pack properties only.
- **FR-G4** Every design responsive 390 → 1440+ with no horizontal overflow, its collapse behaviour designed against the 15 structural archetypes; WCAG 2.1 AA; token-driven only; functional with JS disabled, with a written no-JS degradation statement per module and two named waivers.
- **FR-G5** Uniqueness bar: designs within a category differ in layout/structure, asserted mechanically over a **structural descriptor tuple** whose first five slots are closed vocabularies checked by literal match.
- **FR-G6** Section CI: every design renders in the matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in both CSS and JS.
- **FR-G7** The behaviour-module rulebook: a fixed registry, all vanilla with zero third-party runtime dependencies, a design may declare several modules, each declares its no-JS degradation and whether it is `edit-safe`, `core` is platform, and ten behaviours need no module at all.
- **FR-G8** Browser baseline: Baseline "Widely Available" pinned by date (`widelyAvailableOnDate: 2026-08-18`), three tiers with a version-controlled Tier-2 allowlist, a closed list of three vendor prefixes, enforced by three build-time tools.

**FR-H · Data Binding & Content**

- **FR-H1** The Ghost data surface available for binding is catalogued in Appendix B — deliberately two different lists, because `{{#get}}` accepts a narrower set than the Content API exposes.
- **FR-H2** The Data control group; exactly **one section per paginated template is the designated main feed**, bound to the native paginated context and sized by `posts_per_page` or the route's own `limit:`, and it alone exposes the Pagination style control. All other feeds are `{{#get}}`-driven with a fixed count. The main feed owns the template's empty state, and designation has a defined lifecycle.
- **FR-H3** The Orbit Weekly sample dataset — a feed sized so a middle page and a partial page both exist — plus three fixtures: the style-guide post generated from Ghost's own renderers, the comments fixture at 14 comments across 9 threads, and the style-guide page.
- **FR-H4** With a linked site, real content is fetched **client-side** with SWR caching, batching and de-duplication, and silent fallback that **names the cause**. The canvas never reads post or page body HTML. Zero items has three distinct behaviours.
- **FR-H5** Canvas rendering and helper shim: sections render from their annotated-HTML source, Handlebars is never parsed in the browser, and the shim implements the Appendix B subset. Two of Ghost's own injected surfaces are shimmed — Portal's floating button and the announcement strip — and neither is a section.
- **FR-H6** Tier-bound surfaces show live tier data; **tier presence never implies tier purchasability**; the paywall is a template surface with its own editor, not a placeable section; every member ask is gated on the site's own capability flag; a member's own details are never server-rendered.
- **FR-H7** Context-aware binding as **prevention, not warning**: only bindings valid in the current template's render context are ever offered, per the normative matrix, keyed on template, scope and connected Ghost version.
- **FR-H8** Empty-value handling: every bound prop compiles inside a guard derived from the bound field, never from a helper argument; text falls back to its static value, media hides its element. The avatar is the one designed substitute, and it has two forms.

**FR-I · Templates & Routing**

- **FR-I1** `home.hbs` is emitted when Home or its page 2 is designed; the standard template set always compiles, with untouched templates synthesised before assembly — one the library leaves with no section is left to Ghost's own fallback until Epic 10, `index.hbs` and `post.hbs` excepted, and `tag.hbs` and `author.hbs`, which always ship their default stack (Story 7.3's Question 1); `page.hbs` gates each Post Header on `@page.show_title_and_feature_image`; a designed paywall is `partials/content-cta.hbs`, opening `{{{html}}}`; there is no members template family — a designed membership page compiles to `custom-{name}.hbs` and emits no route; the emptying rule is general and differs by template class.
- **FR-I2** Routes Manager: a visual builder for `routes.yaml` — collections with per-collection page size, a rich filter builder with normative NQL mappings, channels, custom routes, taxonomy prefixes, a live YAML pane and validation. The builder never emits redundant or nested parentheses; published date is offered with relative syntax.
- **FR-I3** Custom templates compiled as `custom-{name}.hbs`, with the naming and collision scheme enforced at the naming step and renaming a deployed template not offered at all.
- **FR-I4** `routes.yaml` uploads automatically via `POST /settings/routes/yaml` with the staff token, verified by reading the file back byte-for-byte; the guided Labs card remains as the designed fallback. *(Story 7.17's Dev, 2026-10-18: that card is B16, for no token, a revoked one or a role below Administrator — FR-I4's "non-Owner connection".)*
- **FR-I5** Projects that never open the Routes Manager compile with Ghost's default routing. Two routes are emitted on demand — all-tags and all-authors, only when a design links to them — and `/search/` is never emitted by anyone.
- **FR-I6** Template-binding flow: a deploy that emitted `custom-*.hbs` ends on a checklist naming each file and the exact dropdown label Ghost will derive, with the click-path and a deep link. It is a checklist, not a notification, and it says plainly that Inflozo cannot verify the binding.

**FR-Q · Theme Settings**

- **FR-Q1** A dedicated Theme Settings surface configuring global values compiled into `package.json`, starting with `posts_per_page`. Every surface mentioning posts-per-page links here, never into Ghost Admin.
- **FR-Q2** Custom settings builder over Ghost's exact five types, with the 20-setting cap metered, 3 slots reserved for the dark built-ins, generated snake_case keys, and keys immutable once deployed or exported.
- **FR-Q3** A custom setting takes effect by binding; the compiled theme reads `{{@custom.*}}` instead of the baked value. Shuffling away parks the binding rather than deleting it; deleting or hiding warns; compile rejects dangling bindings. Ghost's comment accent is linked to, never written.
- **FR-Q4** The canvas previews custom settings at their defaults, including the three dark built-ins' **resolved** fallback chains.
- **FR-Q5** Dark-mode built-ins always declared **and always referenced** — `color_scheme`, dark accent, dark logo — with real fallback logic on every project, which is what keeps `GS100` unreachable. Colour promotion is accent-only in v1.
- **FR-Q6** Translations module: every compiler-generated visitor-facing chrome string lives in one catalog with dotted keys and English defaults; `.hbs` consumes them exclusively via `{{t}}`, module strings resolve at compile into `data-i18n-*`; `credit.*` is a locked namespace; the theme always ships `en.json` plus the project-language file, emitted from one catalog in one pass. RTL is not supported in v1.
- **FR-Q7** Ghost card design module: every Koenig card designed from a dedicated surface with per-card reset and a live preview against the style-guide fixture. Emission is `card_assets: { exclude: [...] }` — never `false` — which drops Ghost's CSS **and** JS, so four cards ship a vendored equivalent.
- **FR-Q8** Translation override validation on entry and again at compile: it **refuses, it does not repair**, because one unbalanced brace returns a whole-page 500 across the entire site. *(Story 7.12, 2026-10-15: corrected by reading to an error on every page that shows that label — FR-Q8's dated note; MEASUREMENTS §80 recorded T1's answer, a 400, on 2026-10-15.)*
- **FR-Q9** Treatment selection fallback: non-placeable treatments are selected from Theme Settings whenever their would-be host section is absent, and emission never depends on a host existing.
- **FR-Q10** Sharing is Ghost's own share panel: a label and one Share trigger (`#/share`), with Copy link and Email where the site's Ghost has none, chosen by a capability flag; the one site-wide setting is those two switches, stored once on the project, and with both off the fallback renders no share affordance at all. *(R-244, 2026-10-16 — Story 7.15's Question 1, option 3 — reversing R-29's ordered list.)*

**FR-J · Theme Compiler & Deploy**

- **FR-J1** Compiler input and mechanism: sections authored as annotated HTML, walked, substituted, serialised with `outerHTML`, markers and opaque tokens resolved in a final pass. Handlebars is never parsed, evaluated or printed. User content is emitted **inert**. Output quality is a requirement, with a normative formatting contract.
- **FR-J2** `package.json` emission, including the normative `image_sizes` map, `engines.ghost: ">=5.0.0"`, never `engines.ghost-api`, `card_assets` per FR-Q7, and `posts_per_page` coerced to an integer.
- **FR-J3** Assets and fonts: referenced assets only, content-hashed, emitted as a fixed rendition set; fonts self-hosted and statically subset; section CSS and JS emitted **per design**, with a measured dead-CSS strip; a theme-size budget enforced and surfaced pre-deploy.
- **FR-J4** JS bundling in two files with two origins: `main.js` from the module registry, emitted only if used; `cards.js` as Ghost's own vendored MIT card behaviour, declared as such.
- **FR-J5** Generated markup follows Ghost theme requirements, with `{{post_class}}` on the wrapping `<article>`, a theme-authored `srcset`, `data-portal` attributes, the paywall partial and `{{t}}` for every chrome string.
- **FR-J6** gscan gate at a pinned version, errors blocking, target 0 errors / 0 warnings, one failure mode replaced with Inflozo's own explanation, and a mapping scoped to the reachable shortlist.
- **FR-J7** Artifacts and retention: last 10 per project on Pro, last 3 on Free, with **pinning as part of the retention rule** — the limit stated, a pruned artifact absent rather than greyed, and at most N−1 pinned, enforced in the database.
- **FR-J8** Deploy: server-side upload with optional Activate as two distinct buttons, the five-stage progress UI, Cancel only before uploading, and the **partial success** state — uploaded but not activated — recorded as one, with six named consequences.
- **FR-J9** Rollback and deploy history per project × site, with the pin control, the pre-Inflozo snapshot row above the versions, and the `uploaded`-not-`activated` row actioned as re-activate. Rollback needs no edit lock and is exempt from Pro exit gating.
- **FR-J10** Theme naming `inflozo-{project-slug}`, auto-incremented semver, the name **frozen per site at first deploy**, with collision handling and the first-deploy confirmation naming the exact theme.
- **FR-J11** Deploys rate-limited 10/hour per site and idempotent, with the count taken **per account over compiles** so the export path cannot evade it, and a per-site advisory lock around deploy-and-activate.
- **FR-J12** Theme ZIP export on all plans, including for a read-only over-cap project; export gating mirrors deploy gating exactly; every export is recorded.
- **FR-J13** Pre-Inflozo snapshot at first upload, read with the Staff Access Token, with a pre-deploy consent gate, a designed degraded path where the token is absent, and restore scope signature-gated on the `package.json` marker rather than the theme name.
- **FR-J14** Library updates and redeploy: a machine-readable changelog, a mandatory confirm step whenever the library has advanced, a backward-compatibility contract in which designs are superseded and never deleted, and a monthly post-launch cadence.
- **FR-J15** Credits and white-label: the credit in README and footer by default, Pro can disable per project, and the compiler appends a minimal credit line where a Free design has no visible footer.
- **FR-J16** Pre-deploy drift detection comparing a **content manifest**, never zip bytes, against what Inflozo last deployed, targeting the frozen theme name; it stops the deploy on any difference, names files by the user's own layer names, and **fails open**. Identity is content, not path, so a layer rename produces no drift signal.
- **FR-J17** Emitted-theme quality gate in addition to gscan, asserting what gscan does not measure, and stopping at the edge of `{{content}}`.

**FR-K · Asset Library**

- **FR-K1** Global per-account library with grid view, search, type filter and sort. There is **no Video asset type** — A15 is embeds only, and nothing fetches from the provider.
- **FR-K2** Upload with client-side optimisation through native `canvas.toBlob('image/webp')`, a 2400 px long-edge cap, a 10 MB input cap and SVG sanitisation; optimisation is destructive by design and the UI states the trade-off.
- **FR-K3** Quota metering with an always-visible meter (Free 100 MB, Pro 5 GB) and upload-time enforcement.
- **FR-K4** Per-asset usage tracking in a server-side index recomputed on project-doc upsert, with delete re-verified against the client's live document.
- **FR-K5** Editor delivery via Supabase Storage CDN; at deploy, referenced assets bundled into the zip.
- **FR-K6** Asset detail actions: Replace (propagating across all projects), Copy URL, Download.

**FR-L · Plans & Billing**

- **FR-L1** Plans per Appendix F; Dodo hosted checkout as merchant of record, yearly pre-selected with monthly one click away, and explicit consent to immediate delivery plus a waiver of the withdrawal right recorded with the order.
- **FR-L2** Webhooks driving an entitlements state machine mapped to **Dodo's actual event vocabulary**, with no `subscription.cancelled`, the dispute-opened transition and its manual restore edge, a 7-day grace that is Inflozo's own window, no refunds and no mid-cycle cancellation.
- **FR-L3** Free-tier gating: open canvas, gated exits, with an itemised sheet offering **a remediation that actually exists** per item — three for placeable sections and a fourth, revert-to-Free, for the Pro non-placeable treatments. Downgrade is block-until-resolved; Inflozo never auto-deletes.
- **FR-L4** Billing page: plan, renewal date, invoices, upgrade/cancel/resume, plan-limit meters.
- **FR-L5** Contextual upgrade prompts at exactly four moments, and never while playing with Pro sections on canvas.

**FR-M · Suggestions Board**

- **FR-M1** Custom-built on Supabase with three categories and four statuses.
- **FR-M2** Signed-in users submit and upvote once per suggestion, with rate limits, length caps and harder throttling for new accounts.
- **FR-M3** Public read-only board on the marketing site and the identical board in-app; text appears immediately, an attached image only after admin approval.
- **FR-M4** Admin claim: status, merge, hide, image approval. **The first admin is seeded from the owner's own account at setup**, and the claim survives the Test → Live cutover.

**FR-N · Marketing Website**

- **FR-N1** Nine pages plus auth entry points and legal, including a Refund & Cancellation policy; statically generated on the same Next.js app; the Contact page relays via Resend.
- **FR-N2** Sections Gallery: an SSG page per category, each design a live render in a same-origin iframe with a per-preview light/dark toggle, badge, name and deep link. The SEO engine.
- **FR-N3** Home: product narrative with an animated editor mock as the hero demo.
- **FR-N4** Docs in MDX, enumerated page by page, each carrying a "Suggest an edit" affordance.
- **FR-N5** The blog/changelog runs on Ghost with an Inflozo-built theme — dogfooding, linked from the footer as proof.

**FR-O · Starter Templates**

- **FR-O1** 10 starters ship, each a complete pre-wired project. **Starters ship no membership template at all**, so no `routes.yaml` is emitted and the confetti moment stays uninterrupted.
- **FR-O2** Starter chooser with full-page scrollable previews and a light/dark toggle before creation.
- **FR-O3** Starters are seeds — after creation they are ordinary projects with no linkage back.
- **FR-O4** At least Quiet and Ledger are composed exclusively of [Free] designs end to end.

**FR-P · Transactional Email**

- **FR-P1** Exactly five user-facing transactional emails via Resend — magic link, email-change verification, "Reconnect needed", payment failed/grace, deploy failure — plus a sixth, the annual renewal reminder. **Its condition is resolved: the owner ruled on 2026-09-04 that Dodo does not send it, so Inflozo must** — see Story 12.8 and the propagation note under *Questions for the owner*.
- **FR-P2** No marketing, digest or nudge emails in v1, with two non-discretionary carve-outs — the Ghost-compatibility notice, and the annual renewal reminder, **which is now active rather than conditional** (owner, 2026-09-04).
- **FR-P3** Owner-relay emails: the marketing contact form and the docs "Suggest an edit" affordance, with honeypot and rate limiting.

### NonFunctional Requirements

- **NFR-1 Performance (app)** — editor TTI < 3 s (p75, warm); all canvas interactions hold 60 fps, criterion p95 frame time ≤ 16.7 ms with no long task > 50 ms across a 3-second trace; control-change render < 100 ms; local-first persistence adding no perceptible latency; dashboard LCP < 2 s. **Reference environment:** a mid-tier laptop at 4× CPU throttle; **stress fixture:** a 40-section template. The gate is **manual-only**, run before each release, never on CI.
- **NFR-2 Performance (output)** — Lighthouse is **not** measured on generated themes. Instead the compiler asserts, in CI and without a Ghost host: correct `srcset`/`sizes`; woff2-only preloaded fonts, subset for latin projects and full-face otherwise; no render-blocking JS; a CSS budget of ≤ 50 KB gzipped over the subset a template actually reaches; no layout shift from unguarded elements, with every emitted guard proven to resolve to a real bound field. **JS budget < 40 KB gzipped (40,960 bytes, gzip level 9) for a maximal design**, enforced by `size-limit` as a developer-facing warning, not a build failure. Zero console errors on every template of every compiled fixture theme.
- **NFR-3 Security** — RLS on every table keyed to `auth.uid()`; credentials in Supabase Vault, server-only; short-lived Admin JWTs per call; deploy and upload rate limits; Dodo webhook signature verification; SVG sanitisation. **No Admin API key ever reaches a Ghost theme.** The canvas renders no untrusted HTML: every Content-API value enters the DOM as a text node, `codeinjection_*` is never read into the canvas, every URL-valued field is scheme-validated, excerpts render text-only. CSP with no `'unsafe-eval'`, `connect-src` composed per session, `frame-ancestors 'self'`.
- **NFR-4 Reliability** — autosave offline queue with retry/backoff; idempotent deploys with immutable artifacts; background health checks; Supabase spend-cap alarms; PITR enabled with a restore drill exercised before launch.
- **NFR-5 Accessibility** — axe-core, WCAG 2.1 AA, **zero violations**, pass/fail. Scope: every shipped design **and the Inflozo app itself**, including the fixture renders and the six synthesised templates. An image that is the sole content of a link carries a non-empty `alt`. The app is keyboard-complete, including reorder and focus management across the canvas iframe boundary. The scan stops at the edge of `{{content}}`.
- **NFR-6 Quality automation** — **(a)** render matrix: every design × 3 packs × light/dark × 3 viewports, 1% pixel threshold, pinned renderer, owner-approved mass rebaseline. **(b)** compile CI: nightly synthetic themes covering 100% of designs → gscan 0/0. **(c)** fidelity in three layers: (c1) committed compiled-output snapshots diffed per commit, (c2) shim contract tests against recorded real-Ghost output, (c3) nightly perceptual diff of canvas against a real Ghost target over a risk-weighted rotation covering every design within 30 days. **(d)** E2E against the running stack, including **one keyboard-only journey** run with no pointer events. Only (c3) and (d) touch a real Ghost.
- **NFR-7 Compatibility** — visitor floor is FR-G8's pinned Baseline; generated themes support Ghost 5.x and 6.x, with compatibility coming from the helper surface rather than a `package.json` declaration; T3 is permanent; Ghost 4.x rejected at connect.
- **NFR-8 Privacy/compliance** — GDPR export discharged by Supabase's own tooling within 30 days, no in-app export surface in v1; delete is FR-A5; **analytics on the marketing site only** — the authenticated app ships no analytics and no telemetry, which is what makes G1/G2 manual or moderated measurements.
- **NFR-9 Observability** — Sentry app and server, structured deploy logs with per-stage timing and gscan output, Supabase usage alerts at 60/80/95%.

### Additional Requirements

From `ARCHITECTURE-SPINE.md`. **No starter template is specified** — the repo is greenfield and its
structure is the spine's Structural Seed, which is E1 Story 1.1's subject.

**The paradigm, which is a constraint on every epic:** *functional core / imperative shell, with the core
shared verbatim between browser and server.* The core is pure and deterministic — annotated HTML plus a
project doc in, canvas DOM and `.hbs` text out — performs no I/O, holds no clock, and imports nothing from
Next.js, Supabase or Node. Arrows point one way; **a design that needs the shell has been designed wrong.**

- Packages and their dependency rule: `packages/library` (data, depends on nothing) → `packages/section-runtime`, `packages/ghost-shim`, `packages/theme-compiler` (pure) → `apps/web` (shell) → platform. Tailwind styles `apps/web` and **only** `apps/web`; the design stylesheets are flat CSS in `packages/library`, excluded from Tailwind's content globs.
- **AD-1** the core is the same code on both sides, proven by `packages/section-runtime/src/agreement.test.ts` comparing node by node, with the two differences that *must* exist asserted positively. *(Story 4.2 moved the proof there from `tools/stress/`, where CI never ran it.)*
- **AD-2** the section library is data, never code · **AD-3** a control is one attribute on the section root and a design switch replaces the set · **AD-4** user text is text-plus-marks and becomes markup at exactly one place · **AD-5** brace-safe emission.
- **AD-6** every RLS-protected table carries `user_id` and every policy has one shape · **AD-7** server-only data is a table with RLS on and no policy · **AD-8** the client never writes a fact the server asserts · **AD-9** immutable columns are frozen by trigger · **AD-31** AD-8 and AD-9 bind columns and RLS is not the mechanism.
- **AD-10** two Ghost APIs, two paths, and they never swap; the write allowlist stays at four.
- **AD-11** compile sizing is measured · **AD-12** image renditions are made in the browser at upload · **AD-13** nothing large crosses a function boundary · **AD-14** compile is a pure function of what it was handed.
- **AD-15** the journal is the undo stack and clears only on a superseding hydrate · **AD-16** `unsynced_edits` is the only count that exists · **AD-27** the project doc has one schema, one owner, one version.
- **AD-17** every theme declares **and references** all three dark built-ins · **AD-18** the theme stylesheet declares Ghost's two font variables — a gscan rule the PRD never names.
- **AD-19** deploy-and-activate holds a Postgres advisory lock keyed on the site · **AD-20** every long job is backed by its row from the first stage · **AD-24** one error envelope, one gscan mapping · **AD-34** the quality gate is a compile stage and is measured as one.
- **AD-21** editing chrome lives inside the iframe as pseudo-elements · **AD-22** absence is the signal for an untouched template · **AD-30** a dark override resolves to a token and exactly one file selects on mode.
- **AD-23** an external-platform fact enters only as a recorded fixture · **AD-25** notifications are written by the epic that emits them · **AD-33** every scheduled job has an owning epic and one home.
- **AD-26** two stacks after launch, one migration path, Test first · **AD-28** one entitlement resolver, one exit gate · **AD-29** durability is stated per store, and Storage is not Postgres · **AD-32** storage is governed separately, and a cascade deletes rows, not bytes.
- **AD-35** a design file has one owning epic, and a pre-gate pilot is provisional.
- **AD-36** an untrusted value never reaches an interpreting sink un-validated — four executed instances (URL schemes, helper arguments, attribute names, bound CSS values), each shipping a runnable assertion that the vector is inert **and** the legitimate case still works. Six further instances are named by the design pass and owed the same treatment.
- **AD-37** the build decides the page; the render never re-decides it. **No render-time design substitution** — fourteen categories specified otherwise and all are refused — and **adjacency is a compile-time fact** answered by the compiler.
- **AD-38** a member's own data is never server-rendered by an Inflozo theme, because `cacheMembersContent` can serve a member-identifying page to a different member on the same tier.
- **Conventions that bind stories:** design identity `{categoryId}/{n}`, stable forever · kebab-case on disk, with the layer-name → partial slug collision rule stated because determinism is not uniqueness · snake_case plural tables · `{ code, message, detail?, action? }` error shape · one `zod` schema per boundary, with two named boundaries `zod` cannot serve (ICU parsing for translation overrides, DOMPurify with a **named configuration** for SVG, server-side for `suggestion-images`) · mutation only through a server route or action · local-first editor state with IndexedDB as the session source of truth · secrets never in `NEXT_PUBLIC_*` · CSP composed per session in `proxy.ts`, with the no-`unsafe-eval` half **not yet verified and a requirement on E5** · feature flags as rows in `feature_flags`, exactly two in v1.
- **Pinned stack** (read from the live registry 2026-08-19): Node 24.x · TypeScript 7.0.2 · Next 16.4.6 *(16.3.1 until 2026-12-08, DW-429)* with `proxy.ts` · React 19.2.8 pinned explicitly as a peer · pnpm 11.22.0 workspaces, no Turborepo until a build is measurably slow · Tailwind 4.x in `apps/web` only · `@supabase/supabase-js` 2.112.3 · Supabase Postgres 17 with Auth, Storage, Vault, Realtime · `jsdom` 30.0.1 server-side only · **`gscan` 6.4.2 pinned** · `handlebars` 4.7.9 **test-only, never shipped** · `zod` 4.6.7 *(4.4.3 until the same day)* · `@formatjs/icu-messageformat-parser` · `DOMPurify` · `stylelint-plugin-use-baseline` 1.4.6 (1.4.5 until Story 4.8, which found it refusing Widely rows) · `browserslist-config-baseline` 0.5.0 · `eslint-plugin-compat` 7.0.2 · `size-limit` + `@size-limit/file` 13.0.3, run with `gzip: true` — NFR-2's 40 KB is 40,960 bytes gzipped at level 9, where the tool's own default is brotli (DW-140) · `web-features` 3.35.0 · `resend` 6.20.0 · `dodopayments` 2.47.0 behind a swappable billing adapter · Playwright pinned in one container image with fonts · Vercel Pro, `maxDuration` 300 s / `memory` 2048 MB.
- **Two facts for E2, read from the registry rather than the PRD:** the WebAuthn surface landed in `@supabase/auth-js` **2.75.0**, so the PRD's ≥ 2.105.0 floor is a safe over-pin rather than a capability boundary.
- **The database proof already exists:** `SCHEMA.sql`, `PRELUDE.sql` and `RLS-TEST.sql`, the last a **gate** that aborts on failure. E1's schema story builds against them rather than beside them.

### UX Design Requirements

From the bmad-ux spine pair — `DESIGN.md` (visual identity, tokens) and `EXPERIENCE.md` (IA, behaviour,
states, interaction, accessibility, journeys). **`EXPERIENCE.md` Appendix A is the owner's Claude Design
work and is not story material**; it is cited here only where it names the frame a surface is built from.

- **UX-DR1 · Every surface names its frame.** `EXPERIENCE.md` § Information Architecture is a complete surface → frame table, and every story with a surface below carries its frame and a *matches the frame* criterion (R-74). The `D1`–`D8` canvases — first-deploy gates, deploy history completed, drift report, dashboard sheets, canvas markers and template switcher, theme settings, and the editor below 1440 — are the frames for the surfaces that had none before the Appendix A export landed on 2026-09-04. There is no `D7`.
- **UX-DR2 · Tokens and components come from the export, not from re-derivation.** `Calibration Set.dc.html` is the token and type scale, `Editor Sidebar Kit.dc.html` is the control vocabulary, `R Responsive System.dc.html` is the collapse ladder — **except its A.4 page margin and section padding numbers**, which disagree with every category frame and flag themselves as speculative: those are the token block's now, the page margin row and the spacing density row of Appendix D §D.0 (the category frames' margin and `A4-0`'s ladder; Story 6.1, DW-155). A surface with no frame is extrapolated from the nearest one that has — same components, same tokens.
- **UX-DR3 · Greyed vs absent is a designed distinction and a user must be able to tell them apart.** Could-never → **absent**, and the panel says why; could-but-not-now → **greyed**, always with the reason as one sentence in the helper-caption slot, **never a tooltip** (`P0-0 Greyed Control Pattern.dc.html`, rulings R-33, R-68). A greyed control whose value is not its own marks no value and names the value in force (R-69). An empty list is neither greyed nor absent — it is drawn as the empty list it is.
- **UX-DR4 · Item List semantics.** Add · Remove · drag, on an array the user typed, never on a Ghost-bound repeat. **Remove never greys** — at the floor it stays active and explains itself (R-12).
- **UX-DR5 · The design picker always shows position** ("Design 7 of 18"), `]` past the last returns to the first, and switching carries, parks and defaults.
- **UX-DR6 · Every empty state is designed, not omitted.** § State Patterns answers "what does this show when it has nothing to show" for Dashboard, Editor, Control Sidebar, Section Picker, Layers, Routes Manager, Assets, Deploy History, Notifications, Sites, Paywall Editor, Suggestions, the main feed, a secondary `{{#get}}` feed and a user-authored section — each with its loading, error and refusal columns.
- **UX-DR7 · Partial and degraded states are first-class, not errors.** Partially credentialed · Preview-only (sky, not danger) · uploaded-not-activated · read-only project (export still works) · read-only session · no local storage · offline · `pro_past_due`.
- **UX-DR8 · Colour classifies; it never carries the only signal, and neither does shape.** Every state has a text equivalent — four persistence *labels* and one dot, the word **Pro** beside the ✦, "Auto-generated" beside the hollow dot, "has image" beside the marker, "Dark override" naming the moon badge — as its accessible name and its hover title rather than printed beside it, which is **R-136** (owner, 2026-09-19) applying `DESIGN.md`'s carve-out for where the layout cannot hold the word: a 12px chip in a 280px control row whose head already holds the label, the value and the reset arrow. **The owner extended the same carve-out by choice on 2026-09-21**: View as's coral not-viewed dot (**R-169**, "Not viewed") and the Template list's state marks (**R-171**, "Auto-generated", "Empty") carry their words as a hover title and a screen reader's text, not in print.
- **UX-DR9 · The focus model across the canvas iframe boundary** — §7.3's named deliverable, discharged in `EXPERIENCE.md`: the canvas is one tab stop between Layers and the Controls sidebar, is reachable and escapable by keyboard, and selection survives the crossing.
- **UX-DR10 · Keyboard completeness beyond FR-D11's global map.** Layers and every reorderable list: ↑↓ move focus, **`⌥↑`/`⌥↓` move the section itself** with the canvas following and the move announced, `Enter` selects, `Space` toggles visibility. Item lists take the same pattern. Section Picker: arrows across the grid, `Enter` places, `Esc` closes and **returns focus to the invoking position**. Design picker: ←→ mirroring `[` `]`. Assets: the drop zone is **also a file input with a visible "Choose files" button** — a drag-only upload has no keyboard path. Every menu, popover and sheet traps focus and returns it. **A drag with no keyboard equivalent is a defect.**
- **UX-DR11 · WCAG 2.1.4 Character Key Shortcuts.** Every single-character shortcut is live **only while the editor shell holds focus**, never while a text field or `contenteditable` has it. axe-core does not detect this.
- **UX-DR12 · Live regions.** Canvas status (polite: the design and its position after `[`/`]` or a Shuffle, the pack after a switch, the section count after a Remix) · persistence indicator (polite) · deploy progress (polite) · Backup Gate's master confirm becoming available (polite) · **edit-lock request and takeover notice (assertive)**.
- **UX-DR13 · One timed interaction exists** — the edit-lock nudge, a **no-response** timer that **restarts from the holder's last interaction with the popover, focus included — it does not stop** (F-079, `reconcile-designs-decisions.md:1313-1314`; `EXPERIENCE.md`'s F2 has stated it at length since). A holder who focuses the card and does nothing has not answered, so §AD4's window runs again from that moment and the requester's take-over is then offered. The two agree in effect — a timer that restarts on interaction still only runs out when nobody is there — so this is the earlier summary corrected, not a reversal (Story 5.17, standing rule 3).
- **UX-DR14 · A confirm whose primary action is irreversible opens with focus on the cancelling action** (D8f draws the rule; it is a rule, not a list).
- **UX-DR15 · Reduced motion honoured throughout**, including the confetti moment, the 300 ms pack crossfade, the 180 ms design slide-fade and the drag tilt — each becoming an instant state change, never a removed affordance.
- **UX-DR16 · The app floor is a phone: a touch screen whose shorter side is under 500 px**, decided once as a project opens (R-76 as amended by R-87 and R-201). A phone gets **Small Screen Notice** (D4f). Every other touch screen, and every fine-pointer window below 1280 px (R-202), gets D8's one rearrangement — Layers as an icon rail, the Controls sidebar as an overlay, the bar's right-hand cluster in one ⋯ menu — with 44px targets on touch (D8a) and the fine pointer's own on a mouse (D8b, which is also a 1440 display at 200% browser zoom); both panels change together (R-202). A fine pointer at 1280 and above keeps S4a. Sign In, Dashboard, Billing, Suggestions and every marketing page stay fully usable at 390.
- **UX-DR17 · The canvas is a viewport, not a column.** Device preview resizes **both** axes to a real device size (390 × 844, not a 390-wide column of infinite height). There is no user zoom: the only scale is fit-to-screen, reported in a mono chip — "viewport 390 × 844 · shown at 55%". **B11's Zoom control is re-specified: keep the chip, remove the control.**
- **UX-DR18 · Touch.** The tablet range is touch-first: 44 px minimum targets, hover affordances that also appear on tap-and-hold, and no interaction discoverable only by hover.
- **UX-DR19 · Component behaviours** — greyed control · absent control · item list · design picker · section on canvas · inline toolbar (a mark a field does not permit is **absent, not greyed**, with a fixed button order) · site-wide singleton with its page count and its affects-every-template confirm · Pro badge (**no upgrade sheet on click, ever**) · persistence indicator (one dot and the labels `B Missing Surfaces` B6 draws — five, never a spinner) · feedback banner · wizard step rail (4 steps normally, **6 on the first deploy to a site**) · typed confirm, only where the action is irreversible and account-wide.
- **UX-DR20 · Three re-specifications the frames drew and the spine corrected**, each of which a story must build as re-specified rather than as drawn: **B8** loses the "Keep Free designs only" tick-box (R-77) · **B22**'s redesign proposals are one card per whole-site combination, not per section (R-78) · **B11**'s zoom picker becomes a report-only chip (UX-DR17).
- **UX-DR21 · What verifies each floor item**, because axe-core reliably detects only one of them: axe-core over the app surfaces for reason text, names, roles and labels; **NFR-6(d) E2E's keyboard-only journey** for cross-boundary focus order, the `Esc` ladder, keyboard reorder and single-key inertness inside a text field; a manual screen-reader pass per surface once per release for live regions; NFR-6(a) with the query forced for reduced motion; NFR-6(a) as a viewport case for 200% zoom.
- **UX-DR22 · Two things `EXPERIENCE.md` deliberately left open for the architect at step 6**, and they are named inside the stories that must settle them rather than invented here: the **URL scheme** for a project, a template and a template surface (and what browser Back does across them), and **which parts of the editor shell sit inside the iframe canvas boundary** and which outside.

### FR Coverage Map

**Every FR is owned by exactly one epic**, apart from the three splits §8 documents explicitly. Ownership
below is §8's, not re-derived. Coverage was checked mechanically: 132 FRs extracted, 132 assigned.

| Epic | FRs owned |
|---|---|
| **E0** De-risking Spikes | *none* — two blocking spikes (the FR-D4 mark path, and §7.6's verify-at-build list) |
| **E1** Foundations & Design System | FR-A1 · FR-B3 · FR-B4 · FR-B5 · FR-P1 emails (1)–(2) |
| **E2** Accounts & Passkeys | FR-A2 · FR-A3 · FR-A4 · FR-A5 · FR-A6 |
| **E3** Sites & Connections | FR-C1 · FR-C2 · FR-C3 · FR-C4 · **FR-C5 (the health check half — the compatibility watch is E9's, DW-87)** · FR-C6 · FR-C8 · FR-P1 email (3) |
| **E4** Section Runtime Platform | FR-F1–F8 · FR-G3 · FR-G7 · FR-G8 · FR-H1 · FR-H3 · FR-H5 · FR-H7 · FR-H8 · **FR-Q6 (the string-catalog format half)** |
| **E5** Editor Shell | FR-D1–D22 · FR-H2 · FR-H4 · FR-H6 |
| **E6** Style Packs | FR-E1 · FR-E2 · FR-E3 · FR-E4 · FR-E5 |
| **E7** Compiler, Deploy & Routes | FR-I1–I6 · FR-J1–J17 · FR-K5 · FR-Q1–Q5 · FR-Q7–Q9 · **FR-Q6 (the Translations surface and `locales/` emission half)** · FR-P1 email (5) · *(FR-Q10 moved to E10 by Story 7.15, 2026-10-16 — R-244)* |
| **E8** Asset Library | FR-K1 · FR-K2 · FR-K3 · FR-K4 · FR-K6 |
| **E9** The Shell Block | **FR-G1 · FR-G4 · FR-G5 · FR-G6, for Group 1 only** (Headers & Navigation, Announcement Bars, Footers) · **FR-C5 (the compatibility watch, moved from E3 on 2026-09-10 — DW-87)** |
| **E10** The Gated Library Pipeline | **FR-G1 · FR-G4 · FR-G5 · FR-G6, for every category outside Group 1** · FR-Q10 (Story 10.82 and the share designs, from Story 7.15 — R-244) |
| **E11** Starters | FR-G2 · FR-O1 · FR-O2 · FR-O3 · FR-O4 |
| **E12** Billing & Entitlements | FR-L1–L5 · FR-P1 emails (4) and (6) · FR-P2 |
| **E13** Suggestions, Notifications & Dashboard Completion | FR-M1–M4 · FR-B1 · FR-B2 · FR-B6 · FR-B7 · FR-C7 |
| **E14** Marketing Site & Docs | FR-N1–N5 · FR-P3 |
| **E15** Hardening & Launch | *none* — owns the launch gates |

**The four documented splits, and nothing else is split.**

1. **FR-P1 splits per email**, because each email belongs to the epic that emits its event: (1) magic link and (2) email change → **E1**; (3) "Reconnect needed" → **E3**; (4) payment failed / grace and (6) the annual renewal reminder → **E12**; (5) deploy failure → **E7**.
2. **FR-Q6 splits format from surface**: the catalog's keys, English defaults and the `{{t}}` contract are **E4**'s, because E4 writes the library's first chrome strings and every design is constrained by them; the Translations *surface* and the `locales/` emission are **E7**'s.
3. **FR-C1 splits connect from first deploy.** The connect wizard's one credential pair is **E3**'s; **the first-deploy credential step is E7's** — §8 says so in E7's own paragraph — because the Staff Access Token request, its decline path and all three graceful degradations behind it are deploy-time surfaces and none of them exists at connect. *(Found by the step-6 stress test, finding F5: the first pass named three splits and this is a fourth.)*
4. **FR-G1, FR-G4, FR-G5 and FR-G6 are shared** between **E9** (Group 1) and **E10** (every other category), because each quantifies over the whole library and between them the two epics cover every category.

**Two things that are NOT splits and are recorded so they are not read as ones.** **FR-H5 stays E4's** — §8 calls the canvas shims "a work split, not a second owner", so E4 defines what the shims must render and E5's Story 5.21 builds them inside the canvas. And §8's E1 cut line puts FR-B1's
**static Style-Pack placeholder** inside E1 — "IN, because it no longer waits on anything". **FR-B1 remains
E13's**; E1 delivers that one element early under E13's ownership, and E13 closes the rest of the card.

---

## Epic List

**Sixteen epics, E0 through E15, in §8's order.** §4's build order is binding and comes first: the FR-D4
mark-emission spike, then the E0 platform-verification spike, then **the complete shell block** — every
design in Group 1, the export being the count, not a minimal shell — then **the gated categories in
inventory order beginning with Heroes**.

**The library epics run sequentially. There are no waves.** Each category's owner gate blocks the next
category from starting, and no two category stories are ever in flight at once. There are **as many owner
gates as there are categories, the shell block's three included** — the count is the category count and is
never maintained as a separate number.

### Epic 0: De-risking Spikes

Prove the two premises this document has twice been damaged by building on, before the work that rests on
them. **Owns no FRs; owns two blocking spikes.**
**FRs covered:** none.
**Status: closed by execution.** Both spikes ran and closed at step 2 — the mark path in
`packages/section-runtime/src/{ad36,agreement}.test.ts` (moved there by Story 4.2 so `pnpm check` runs them) and the verify-at-build list in
`MEASUREMENTS.md` and `VERIFY-AT-BUILD.md`. **This epic therefore carries no stories.**

### Epic 1: Foundations & Design System

A user can sign in on production and see, name, duplicate and delete their projects. The repo, the pure/shell
package split, CI/CD to production Vercel, the design tokens and components **taken from the export**, magic-link
auth and the Resend transport all exist — and, since the owner's ruling of 2026-09-06, the product wears the
**new identity** (the Nest icon mark, its lockups, favicon and app icon) everywhere a logo is drawn, the faded
background watermarks alone excepted.
**FRs covered:** FR-A1, FR-B3, FR-B4, FR-B5, FR-P1 emails (1)–(2).

### Epic 2: Accounts & Passkeys

A user owns their account: registers a passkey and signs in with it, changes their email safely, ends every
session everywhere, and can leave — with a 14-day window to change their mind and their snapshots offered
before the purge.
**FRs covered:** FR-A2, FR-A3, FR-A4, FR-A5, FR-A6.

### Epic 3: Sites & Connections

A user connects their own Ghost site with **one credential pair**, sees it validated, takes their brand from
it in one click, and manages several sites whose health is checked daily. The Staff Access Token is not asked
for here.
**FRs covered:** FR-C1, FR-C2, FR-C3, FR-C4, FR-C5 (the daily health check; its compatibility watch is E9's — DW-87), FR-C6, FR-C8, FR-P1 email (3).

### Epic 4: Section Runtime Platform

The machine every design in the library is authored against exists and is proven: one source, two emitters
that agree node by node, the controls engine, the Ghost helper shim, the fixtures, `core`, the Baseline
tooling and the string catalog's format.
**FRs covered:** FR-F1–F8, FR-G3, FR-G7, FR-G8, FR-H1, FR-H3, FR-H5, FR-H7, FR-H8, FR-Q6 (format half).

### Epic 5: Editor Shell

A user builds a page: places sections, edits text on the canvas, cycles the design ring, reorders layers,
switches templates and modes and devices, shuffles, remixes, and never loses a content prop or a control value
doing it.
**FRs covered:** FR-D1–D22, FR-H2, FR-H4, FR-H6.

### Epic 6: Style Packs

A user changes the whole look of their site in one click, edits any token per mode with contrast checked live,
and gets a hand-paired dark palette they never had to author.
**FRs covered:** FR-E1, FR-E2, FR-E3, FR-E4, FR-E5.

### Epic 7: Compiler, Deploy & Routes

A user ships: the project becomes a real, hand-editable Ghost theme that passes gscan 0/0, uploads to their own
site, activates, and can be rolled back — with their previous theme archived first, drift caught before it is
overwritten, routes uploaded automatically, and every theme setting and translation they configured emitted.
**FRs covered:** FR-I1–I6, FR-J1–J17, FR-K5, FR-Q1–Q5, FR-Q7–Q9, FR-Q6 (surface half), FR-P1 email (5). *(FR-Q10 moved to E10 by Story 7.15, 2026-10-16 — R-244.)*

### Epic 8: Asset Library

A user uploads their own images once and uses them everywhere, sees exactly how much room is left, and can
replace a file behind every project that uses it.
**FRs covered:** FR-K1, FR-K2, FR-K3, FR-K4, FR-K6.

### Epic 9: The Shell Block

Every site-wide chrome design ships — Headers & Navigation, Announcement Bars, Footers — plus every template
the compiler emits. **Not a minimal shell.** This epic is the prerequisite for every gate that follows: nothing
renders on a real Ghost site without templates, a header and a footer, and it establishes the components every
later category reuses.
**FRs covered:** FR-G1, FR-G4, FR-G5, FR-G6 — for Group 1 only.

### Epic 10: The Gated Library Pipeline

The rest of the library ships, **one category at a time in inventory order beginning with Heroes**, each behind
§4's blocking owner gate.
**FRs covered:** FR-G1, FR-G4, FR-G5, FR-G6 — for every category outside Group 1; FR-Q10 (Story 10.82 and the share designs, from Story 7.15 — R-244).

### Epic 11: Starters

A user starts from a finished site rather than an empty canvas: ten complete pre-wired projects, two of them
Free end to end.
**FRs covered:** FR-G2, FR-O1, FR-O2, FR-O3, FR-O4.

### Epic 12: Billing & Entitlements

A user upgrades, is billed correctly by a merchant of record, keeps every Pro capability through a 7-day grace,
and — if they downgrade — is asked to resolve what is over rather than having anything deleted.
**FRs covered:** FR-L1–L5, FR-P1 email (4) and email (6) — **no longer conditional; the owner ruled on
2026-09-04 that Dodo does not send it** — and FR-P2.

### Epic 13: Suggestions, Notifications & Dashboard Completion

A user asks for what they want and votes on what others asked for; learns what happened while they were away;
and gets the dashboard whole — every badge, every chip, every creation path.
**FRs covered:** FR-M1–M4, FR-B1, FR-B2, FR-B6, FR-B7, FR-C7.

### Epic 14: Marketing Site & Docs

A stranger finds Inflozo through a category page, sees every design rendered live, understands the price, reads
how to do the thing they are stuck on, and signs up.
**FRs covered:** FR-N1–N5, FR-P3.

### Epic 15: Hardening & Launch

Everything the Definition of Done requires that is not a feature: the E2E suite with its keyboard-only journey,
the final matrix and scan sign-off, the manual performance gate, the restore drill, the legal pages, the
Ghost(Pro) gate and the Test → Live cutover.
**FRs covered:** none — owns the launch gates.

### The five pilot sections, fixed here because E4, E5 and E6 all gate on them

**The number is the identity.** Names were re-derived with `python3 tools/export-roster.py` on 2026-09-04 and
that tool is the source if they move again.

| Pilot | Why it is in the set |
|---|---|
| **A1 #1** (Headers & Navigation) | Site-wide singleton: lives on `default.hbs`, compiles to a section partial under `partials/sections/default/` (Story 7.1 — this row said `partials/header.hbs`), binds `@site.navigation` and `@site.logo`, changes every template at once |
| **A17 #1** (Post Grids) | Dynamic feed: `{{#foreach}}` over the native paginated context, extracts `post-card` invoked with **no params**, carries the main-feed designation and pagination |
| **A22 #1** (Newsletter / Subscribe) | Members-aware: `@member` gating, the show-to control, Portal `data-portal` actions, member-state preview |
| **A24 #1** (Post Headers) | Wrapper context: valid only inside `{{#post}}` on `post.hbs` — the axis of FR-H7 easiest to get backwards, and silent when it is |
| **A4 #13** (Heroes) | Authored text beside live data: a hero's headline and actions beside a `{{#get}}` card whose feature image is a guarded media binding with `srcset`, a query that always shows exactly one post, and the most settings of any Heroes design (R-108) |

### Two forward dependencies that are §8's design and are recorded, not removed

- **The E4/E7 joint compile gate.** Held by both epics and evaluated when E7 lands — E4 cannot verify it alone
  because the compiler is E7's, and E7 cannot verify it against sections that do not exist. **It is E7's closing
  story.** The T4 clause inside it is deferred with T4 itself and is carried forward to §4's pre-launch
  Ghost(Pro) gate rather than blocking either epic.
- **The post-body trio.** A25's designs, the card design module and the style-guide fixture are one feature area
  specified in one pass, with three separate build homes — the fixture is **E4**, the card module and its
  `cards.css` emission are **E7**, A25's designs are a gated **E10** category. **A25's owner gate cannot open
  until the card module emits**, and both depend on the fixture existing in E4. Emission order is fixed:
  `cards.css` first, then the per-design stylesheets — A33 owns the card interiors, A25 owns the column they sit in.

### Per-FR coverage map

Read left to right; every FR appears exactly once except the four documented splits, which appear in both
owning epics and say which half.

| FR | Epic | FR | Epic | FR | Epic | FR | Epic |
|---|---|---|---|---|---|---|---|
| FR-A1 | E1 | FR-D9 | E5 | FR-G7 | E4 | FR-J11 | E7 |
| FR-A2 | E2 | FR-D10 | E5 | FR-G8 | E4 | FR-J12 | E7 |
| FR-A3 | E2 | FR-D11 | E5 | FR-H1 | E4 | FR-J13 | E7 |
| FR-A4 | E2 | FR-D12 | E5 | FR-H2 | E5 | FR-J14 | E7 |
| FR-A5 | E2 | FR-D13 | E5 | FR-H3 | E4 | FR-J15 | E7 |
| FR-A6 | E2 | FR-D14 | E5 | FR-H4 | E5 | FR-J16 | E7 |
| FR-B1 | E13 | FR-D15 | E5 | FR-H5 | E4 | FR-J17 | E7 |
| FR-B2 | E13 | FR-D16 | E5 | FR-H6 | E5 | FR-K1 | E8 |
| FR-B3 | E1 | FR-D17 | E5 | FR-H7 | E4 | FR-K2 | E8 |
| FR-B4 | E1 | FR-D18 | E5 | FR-H8 | E4 | FR-K3 | E8 |
| FR-B5 | E1 | FR-D19 | E5 | FR-I1 | E7 | FR-K4 | E8 |
| FR-B6 | E13 | FR-D20 | E5 | FR-I2 | E7 | FR-K5 | E7 |
| FR-B7 | E13 | FR-D21 | E5 | FR-I3 | E7 | FR-K6 | E8 |
| FR-C1 | E3 | FR-D22 | E5 | FR-I4 | E7 | FR-L1 | E12 |
| FR-C2 | E3 | FR-E1 | E6 | FR-I5 | E7 | FR-L2 | E12 |
| FR-C3 | E3 | FR-E2 | E6 | FR-I6 | E7 | FR-L3 | E12 |
| FR-C4 | E3 | FR-E3 | E6 | FR-J1 | E7 | FR-L4 | E12 |
| FR-C5 | E3 · E9 | FR-E4 | E6 | FR-J2 | E7 | FR-L5 | E12 |
| FR-C6 | E3 | FR-E5 | E6 | FR-J3 | E7 | FR-M1 | E13 |
| FR-C7 | E13 | FR-F1 | E4 | FR-J4 | E7 | FR-M2 | E13 |
| FR-C8 | E3 | FR-F2 | E4 | FR-J5 | E7 | FR-M3 | E13 |
| FR-D1 | E5 | FR-F3 | E4 | FR-J6 | E7 | FR-M4 | E13 |
| FR-D2 | E5 | FR-F4 | E4 | FR-J7 | E7 | FR-N1 | E14 |
| FR-D3 | E5 | FR-F5 | E4 | FR-J8 | E7 | FR-N2 | E14 |
| FR-D4 | E5 | FR-F6 | E4 | FR-J9 | E7 | FR-N3 | E14 |
| FR-D5 | E5 | FR-F7 | E4 | FR-J10 | E7 | FR-N4 | E14 |
| FR-D6 | E5 | FR-F8 | E4 | FR-N5 | E14 | FR-O1 | E11 |
| FR-D7 | E5 | FR-G1 | **E9** (Group 1) · **E10** (the rest) | FR-O2 | E11 | FR-O3 | E11 |
| FR-D8 | E5 | FR-G2 | E11 | FR-O4 | E11 | FR-P3 | E14 |
| FR-Q1 | E7 | FR-G3 | E4 | FR-Q5 | E7 | FR-Q8 | E7 |
| FR-Q2 | E7 | FR-G4 | **E9** (Group 1) · **E10** (the rest) | FR-Q9 | E7 | FR-Q10 | **E10** (Story 10.82 and the share designs, from 7.15) |
| FR-Q3 | E7 | FR-G5 | **E9** (Group 1) · **E10** (the rest) | FR-Q7 | E7 | FR-P2 | E12 |
| FR-Q4 | E7 | FR-G6 | **E9** (Group 1) · **E10** (the rest) | FR-Q6 | **E4** (catalog format) · **E7** (Translations surface, `locales/`) | FR-P1 | **E1** (1,2) · **E3** (3) · **E12** (4,6) · **E7** (5) |

---

## Epic 0: De-risking Spikes

Prove the two premises before the work that rests on them. **Owns no FRs.**

**Closed by execution — this epic has no stories.** Both spikes ran and closed at step 2.

- **(a) The FR-D4 mark-emission spike.** The mark path is demonstrated end-to-end with a runnable test
  covering all four marks, paste normalisation and the escaping cases; the brace-safe emission rule that
  replaced the original escaping remedy is **AD-5**, and the assertions live in
  `packages/section-runtime/src/ad36.test.ts`. `packages/section-runtime/src/agreement.test.ts`
  additionally proves the two-emitter agreement AD-1 rests on. *(Both were in `tools/stress/` until
  Story 4.2 moved them into the package, which is what puts them in `pnpm check` and so in CI.)*
- **(b) The platform-verification spike.** Every §7.6 verify-at-build item executed against a real Ghost and
  recorded in `MEASUREMENTS.md` and `VERIFY-AT-BUILD.md`, against T1 `ghost6.inflozo.com` (6.58.0) and T3
  `ghost5.inflozo.com` (5.130.6).

*Exit (met):* the mark path demonstrated end-to-end; every §7.6 item marked confirmed, refuted or still-open,
with refutations raised as scope changes before their dependent epic began.

---

## Epic 1: Foundations & Design System

A user can sign in on production and see, name, duplicate and delete their projects. The repo, the pure/shell
package split, CI/CD to production Vercel, the design tokens and components taken from the export, magic-link
auth and the Resend transport all exist.

> **The schema story is whole-model by §8, and the skill's "tables only when needed" rule is overruled there.**
> §7.5 is a sketch, not a specification. Story 1.2 builds the **full** schema and its RLS from §5 — including
> `notifications`, which E3, E7 and E12 all write to long before E13 renders it. Without it every later epic
> carries an un-storied migration.

### Story 1.1: The repository, the package split and CI/CD to production

As the Inflozo build,
I want the monorepo, its four packages and a green deploy to production Vercel,
So that every later story lands in the structure the architecture mandates rather than beside it.

**Acceptance Criteria:**

**Given** a greenfield repository
**When** the workspace is created
**Then** it carries `packages/library`, `packages/section-runtime`, `packages/ghost-shim`,
`packages/theme-compiler` and `apps/web`, with the dependency arrows pointing one way only
**And** a lint rule fails the build if a core package imports from Next.js, Supabase, Node or `apps/web`
**And** Tailwind's content globs cover `apps/web` and exclude `packages/library`, so the design stylesheets are
never scanned and never purged
**And** every pinned version in the spine's Stack table is the version installed, `gscan` at 6.4.2 and
`handlebars` 4.7.9 as a dev dependency that is never shipped
**And** `pnpm build` and the test suite run green in CI and the app deploys to production Vercel on push to `main`
**And** that one deployment serves **both production domains** — `inflozo.com` (marketing) and
`app.inflozo.com` (the app) — which is the spine's two-domains-one-deployment shape and the PRD's
pre-launch mandate that every test runs on the real production domains, never a `vercel.app` preview URL
**And** the three domains — already attached to the production Vercel project by the owner on 2026-09-04,
where they currently return 404 because that project has no application yet — serve this deployment instead,
so the story is not done while any of them still 404s

**FRs:** none directly — this is the Structural Seed. · **Owner test:** yes — he opens `inflozo.com` and
`app.inflozo.com` and sees this deployment answer on each instead of the 404 they return today; there is no
screen to judge yet, only that the domains went live.

### Story 1.2: The whole data model and its row-level security

As the Inflozo build,
I want the complete schema and its RLS in one migration set,
So that no later epic carries an un-storied migration and no table ships without a policy.

**Acceptance Criteria:**

**Given** §5's requirements as the source, not §7.5's eight-row sketch
**When** the schema is applied
**Then** it carries every table §5 implies, explicitly including `notifications`, `edit_locks`, `entitlements`,
`deploy_jobs`, `asset_usages`, `site_snapshots`, `project_site_bindings`, the theme-settings definitions, the
translation overrides, the export record, the routes state on `sites`, and the per-deploy variant manifest
**And** every RLS-protected table carries `user_id` and every policy has AD-6's one shape
**And** server-only data is a table with RLS **on and no policy** (AD-7), never a table without RLS
**And** immutable columns are frozen by trigger (AD-9), not by convention
**And** `PRELUDE.sql` then `SCHEMA.sql` then `RLS-TEST.sql` run against a PostgreSQL 17 container and
**`RLS-TEST.sql` passes as a gate**, aborting on failure rather than printing one
**And** RLS is verified on **every** table the story creates, not a subset.

**FRs:** none directly — foundation for all. · **Owner test:** none (no screen). · **Verification:** real
Supabase project, per R-82.

### Story 1.3: Design tokens and the app component kit, taken from the export

As a designer of every later surface,
I want the tokens, type scale and control components lifted from the export rather than re-derived,
So that every screen Inflozo ships is the one Claude Design drew.

**Acceptance Criteria:**

**Given** `Calibration Set.dc.html`, `Editor Sidebar Kit.dc.html` and `R Responsive System.dc.html`
**When** the token layer and component kit are built
**Then** the tokens, type scale, spacing and colour roles are the Calibration Set's values, and `DESIGN.md`'s
recorded token names are the names used
**And** every sidebar control, panel, badge and state in the Editor Sidebar Kit has a component, including the
greyed-with-reason pattern from `P0-0 Greyed Control Pattern.dc.html` (UX-DR3)
**And** the three app widths are 1440 / 834 / 390 and the collapse ladder is `R Responsive System`'s *(the app's own
ladder is D8 — Story 5.22; R Responsive System is the library's, `EXPERIENCE.md:79-82`)* (UX-DR16)
**And** no second interface vocabulary is introduced beside the export's
**And** a component gallery route renders every component in light and dark for review.

**FRs:** none directly. · **Frame:** `Calibration Set.dc.html` · `Editor Sidebar Kit.dc.html` ·
`R Responsive System.dc.html`. · **UX-DRs:** UX-DR2, UX-DR3, UX-DR16, UX-DR19. · **Owner test:** none (an
internal gallery, not a product screen).

### Story 1.4: Sign in with a magic link

As someone with a Ghost site,
I want to sign in with a link sent to my email and no password anywhere,
So that getting into Inflozo takes one click and I have no password to lose.

**Acceptance Criteria:**

**Given** the Sign In screen
**When** I enter my email and ask for a link
**Then** the screen echoes the address I typed, states the link is valid for 15 minutes, counts down to when I
may resend, and offers "Use a different email"
**And** the email arrives through Resend on the branded Supabase Auth template
**And** clicking the link signs me in and my session persists 30 days rolling
**And** **no password field exists anywhere in the product**
**And** the resend countdown blocks nothing — the link itself stays valid and "Use a different email" is always
available (UX-DR13)
**And** the screens match frames S1a, S1b and S1c, and S1c draws the page behind the OS sheet and nothing of the
sheet itself
**And** the screens are fully usable at 390 (UX-DR16).

**FRs:** FR-A1, FR-P1 emails (1)–(2). · **Frame:** `S1 Sign In.dc.html` S1a · S1b · S1c. · **Owner test:** yes.
· **Verification:** production domain, real Resend send, real Supabase Auth (R-82).

### Story 1.5: The app shell and the dashboard skeleton

As a signed-in user,
I want an app shell and a list of my projects I can create, rename, duplicate and delete,
So that I have somewhere to start and somewhere to come back to.

**Acceptance Criteria:**

**Given** I am signed in
**When** I land on the dashboard
**Then** I see the authenticated shell — top bar, account menu, navigation — and my projects as cards showing
**name and updated-at**, each with a **static placeholder derived from the project's Style Pack** so cards stay
distinguishable without claiming to be a preview
**And** I can create a blank project, rename one, duplicate one, and delete one behind a **type-the-name**
confirm
**And** creating a project past my plan cap is refused at creation time with a contextual upgrade prompt
(Free 1, Pro 25)
**And** a project targets at most one connected site at a time, and an unlinked project renders the bundled
sample dataset
**And** with no projects the empty state is S3b's — "Every great site starts somewhere…" — and a New project
action, not a blank page (UX-DR6)
**And** the dashboard is fully usable at 390 (UX-DR16).

**Out of this story, by §8's cut line, because the things they display do not exist yet:** linked-site badges
and deploy-status chips (E3, E7), the other three creation paths, the connected-sites strip, the asset quota
meter, the changelog popover and the notifications bell (all E13).

**FRs:** FR-B3, FR-B4, FR-B5 — plus FR-B1's static placeholder, delivered early under **E13's** ownership. ·
**Frame:** `S3 Dashboard.dc.html` S3a · S3b empty · S3c Free · S3d account menu. · **Owner test:** yes.

*Exit:* sign in on production; the skeleton exactly as cut above; **RLS verified on every table the schema
story creates**, not on a subset.

### Story 1.6: The new identity everywhere

As a user of Inflozo on any of its surfaces,
I want to see the product's real logo — the icon mark with the wordmark — wherever Inflozo names itself,
So that the app, the emails and the site read as one product and not as a placeholder.

**Acceptance Criteria:**

**Given** the new identity is in the design export (`design/claude-design-export/Logo/`, added by the owner on
2026-09-06: five SVG marks, the lockup rules in its README, and the launch animation)
**When** any surface of the product draws a logo
**Then** it draws the **new mark or lockup** taken from that export — the app shell's top bar and sidebar, the
☰ drawer, the Sign In card, the app's error page, the marketing pages, the magic-link email, and the
browser-tab favicon and app icon — with the light mark on light surfaces and the dark mark on dark ones
**And** the **huge faded background wordmarks stay exactly as they are** (the Sign In watermark and any surface
drawn like it) — the owner's ruling, 2026-09-06
**And** every place a logo is drawn is **found by grepping the app and the frames**, never listed by hand, so
none is missed
**And** the lockup follows the README's rules — mark height 1.85× the wordmark's cap height, clear space 0.28×
the mark's height, Bricolage Grotesque 800 at −0.035em, never below 600 weight, never letterspaced positive
**And** the launch animation is used **at most once**, only where the owner asks, and respects
`prefers-reduced-motion`; nothing else in the product animates because of this story
**And** the marks are the export's own SVGs, inlined or served as static assets — never redrawn by hand — and
every page still reports zero axe-core violations
**And** the frames the export draws with the old wordmark are **not edited** (R-74); this story departs from
them on the owner's ruling, recorded beside the code.

**FRs:** none new — the identity of every surface FR-A1 and FR-B3–B5 already deliver. · **Frame:**
`design/claude-design-export/Logo/export/Inflozo Logo/` (README.txt, `assets/*.svg`, `Inflozo Logo.html`) for
the marks; the surfaces keep their own frames (`S1`, `S3`, `M1`…). · **Owner test:** yes. · **Origin:** DW-31.

---

## Epic 2: Accounts & Passkeys

A user owns their account: registers a passkey and signs in with it, changes their email safely, ends every
session everywhere, and can leave — with a 14-day window to change their mind.

### Story 2.1: Register a passkey and sign in with it

As a returning user,
I want to register a passkey and use it instead of waiting for an email,
So that signing in is instant on the device I actually use.

**Acceptance Criteria:**

**Given** I am signed in via magic link
**When** I open Account → Security
**Then** I am offered passkey registration, and a post-onboarding nudge offers it once
**And** a registered passkey is auto-named from its authenticator AAGUID
**And** subsequent sign-ins offer **passkey as primary and magic link as fallback**
**And** the whole passkey module sits behind the `passkeys` row in `feature_flags`, read server-side per
request and defaulting to off, so it can be disabled **without a redeploy** if the experimental API changes
**And** the flag is a database row, never an environment variable, because an env-var change on Vercel applies
only to new deployments.

**FRs:** FR-A2. · **Frame:** `S12 Billing.dc.html` S12a (Security lives on this surface) · `S1 Sign In.dc.html`
S1c. · **Owner test:** yes. · **Verification:** real Supabase Auth on production, passkey round-trip (R-82).

### Story 2.2: See, rename and revoke my passkeys

As a user with several devices,
I want to see which passkeys are registered and remove one I no longer use,
So that a lost device does not keep access to my account.

**Acceptance Criteria:**

**Given** I have registered one or more passkeys
**When** I open Account → Security
**Then** each is listed with its auto-derived name, and I can rename it and revoke it
**And** revoking takes effect immediately for that credential
**And** the list matches frame S12a.

**FRs:** FR-A3. · **Frame:** `S12 Billing.dc.html` S12a. · **Owner test:** yes.

### Story 2.3: Change my email address safely

As a user whose address has changed,
I want to move my account to a new email and be told immediately if it is already taken,
So that I never wait on a verification email that was never going to work.

**Acceptance Criteria:**

**Given** I enter a new email address
**When** that address is already registered to another account
**Then** it is **rejected upfront with "already in use", before any verification email is sent**
**And** otherwise a verification email is sent to the **new** address and the change lands only when it is
confirmed
**And** the email is FR-P1's email (2), sent through Resend on the branded template.

**FRs:** FR-A4. · **Frame:** `S12 Billing.dc.html` S12a. · **Owner test:** yes. · **Verification:** real Resend
send (R-82).

### Story 2.4: End every session everywhere

As a user who signed in on a device I no longer have,
I want one action that signs me out everywhere,
So that losing a laptop is not losing my account.

**Acceptance Criteria:**

**Given** I have sessions on several devices
**When** I use sign-out-everywhere
**Then** every session is invalidated, including the current one
**And** ordinary sessions persist 30 days rolling until then.

**FRs:** FR-A6. · **Frame:** `S12 Billing.dc.html` S12a. · **Owner test:** yes.

### Story 2.5: Ask to delete my account, and be able to change my mind

As a user who is leaving,
I want to delete my account, download what I would lose, and have two weeks to change my mind,
So that leaving is final when I mean it and recoverable when I do not.

**Acceptance Criteria:**

**Given** I choose to delete my account
**When** I confirm by typing my name
**Then** a 14-day soft-delete window opens and the confirmation email states the deadline
**And** **auto-renew on my Dodo subscription stops immediately**, so I am never charged again while the purge
is pending, and my entitlements are retained at their current level until the purge
**And** every retained pre-Inflozo snapshot is listed with its site and offered as a download, at deletion time
and in the confirmation email, **throughout the window**
**And** signing in during the window offers a one-click **Restore account** that cancels the purge, offers
one-click resume of auto-renew at the same plan and price, and **says plainly when the paid period ended
meanwhile** — restoring on Free under FR-L3's over-limit rules if it did
**And** the confirm opens with focus on the cancelling action (UX-DR14) and is a typed confirm because the
action is irreversible and account-wide (UX-DR19)
**And** the screen matches frame S12c and uses its serious voice.

**FRs:** FR-A5 (the request, the window and the restore). · **Frame:** `S12 Billing.dc.html` S12c. ·
**Owner test:** yes.

### Story 2.6: The purge, the cascade and the anonymisation

As a departed user,
I want everything of mine actually gone on the deadline,
So that the GDPR commitment is kept rather than turned into indefinite retention.

**Acceptance Criteria:**

**Given** the 14-day window has expired without a restore
**When** the purge runs
**Then** projects, templates, assets, connections and deploy artifacts cascade
**And** suggestions-board posts are **anonymised** — author becomes "Deleted user" and any uploaded image is
removed — while the user's votes and notification rows are **deleted**
**And** the purge **proceeds on the deadline regardless of whether snapshots were downloaded or declined**
**And** **no further email is sent** — deliberately, because FR-P2 permits no nudges and the deadline was stated
when the user chose it
**And** a cascade deletes rows, not bytes: the Storage objects are governed separately and are removed by the
same job (AD-32)
**And** the job is a scheduled job with **one owning epic and one home** (AD-33).

**FRs:** FR-A5 (the purge). · **Owner test:** none (a background job). · **Verification:** real Supabase, a
seeded account purged end to end (R-82).

*Exit:* passkey sign-in round-trip on production; deletion cascade verified end-to-end.

---

## Epic 3: Sites & Connections

A user connects their own Ghost site with one credential pair, sees it validated, takes their brand from it in
one click, and manages several sites whose health is checked daily.

> **Connect asks for one credential pair and stops.** The Staff Access Token is **E7's**, requested at first
> deploy where its purpose is visible in context. This epic's wizard ends at a connected, previewable,
> **partially credentialed** site — which is a first-class state, not an error.
> **FR-C7's redesign proposals are not in this epic** — they need the runtime, the packs and the starters, and
> are owned by E13.

### Story 3.1: The server-side Admin proxy and Vault credential storage

As a user handing Inflozo my Ghost keys,
I want them encrypted server-side and never sent to a browser,
So that a credential that could take over my site never leaves the server.

**Acceptance Criteria:**

**Given** a stored Ghost credential
**When** any Admin API call is made
**Then** it is proxied through a server route that **mints a short-lived Admin JWT per request**
**And** the Admin API key and the Staff Access Token are encrypted at rest in Supabase Vault via
`site_credentials` and are **never sent to any client**
**And** the **Content API key is delivered to the browser deliberately**, because it is browser-safe by Ghost's
own design — the distinction is the key's scope, not the act of delivering it
**And** the two Ghost APIs run on two paths that never swap (AD-10), and the write allowlist stays at four
**And** no credential is ever logged: `codeinjection_*` payloads are never stored or logged either.

**FRs:** FR-C3. · **Owner test:** none (no screen). · **Verification:** real Supabase Vault and a real Ghost
Admin call against T1 (R-82).

### Story 3.2: The connect wizard — URL, integration guide, and the two keys

As someone with a Ghost site,
I want guided steps to create an integration and paste two keys,
So that my site is connected and designable in minutes rather than after three trips to Ghost Admin.

**Acceptance Criteria:**

**Given** I start the connect flow
**When** I enter my Ghost URL
**Then** I am shown guided, screenshotted instructions to create a **Custom Integration** in Ghost Admin
**And** I paste the **Content API key and the Admin API key from that one integration** — and **the Staff
Access Token is not requested here**
**And** validation is server-side: the Admin JWT is minted and the **authenticated `GET /admin/config/`** is
called; `GET /admin/site/` is **never** used to validate a key, because it returns 200 for a fabricated key
**And** the Ghost `version` is reported — 5.x and 6.x accepted, **4.x and older rejected with a friendly
"please update Ghost"**
**And** the Content API key is verified client-side with a `settings` read
**And** an `http://` URL is warned at connect, because live-content editing needs HTTPS from the browser
**And** on Ghost(Pro) the API URL is the site's `*.ghost.io` **admin domain**, while the public `url` is read
from `GET /admin/site/` and is what the Sites card, "View site" and Deploy Live link to
**And** the project is connected, previewable and fully designable at the end, in the **partially credentialed**
state (UX-DR7)
**And** the screens match frames S2b·1 and S2b·2, and the same pair as a modal is S11b.

**FRs:** FR-C1, FR-C2 (validation). · **Frame:** `S2 Onboarding.dc.html` S2b·1 · S2b·2 · `S11 Sites.dc.html`
S11b. · **Owner test:** yes. · **Verification:** T1 (6.58.0) and T3 (5.130.6) connected for real (R-82).

### Story 3.3: The connect-time probes — Preview-only, code injection, Portal and the announcement bar

As a user whose Ghost plan or settings limit what Inflozo can do,
I want that detected rather than asked about,
So that I am never made to declare a plan and never surprised later.

**Acceptance Criteria:**

**Given** a validated connection
**When** the connect probes run
**Then** `hostSettings.limits.customThemes` is read: where it forbids custom themes the site is marked
**Preview-only automatically**, and its absence (self-hosted) means unlimited
**And** where `hostSettings` is present but unreadable, the flow **asks which plan the site is on** as the
declared fallback
**And** connect computes **one boolean** for whether head or foot code injection is set, surfaces a one-time
notice that the live page can legitimately differ from the canvas, and **discards the payload** — the injected
content is never returned to a client, never stored, never logged and never enters a render path
**And** Portal's floating subscribe button state is read, and **if the setting cannot be read Inflozo asks —
one question, defaulting to on** — with the answer stored on the connection *(R-215, owner, 2026-09-28, built by Story
5.24e on 2026-10-02: Ghost's own default is OFF on both majors, so an unreadable setting is stored as off and the
question's recommended answer is "No, it's off"; DW-277)*
**And** the announcement bar's content, background and visibility are read on the same call, for FR-C4's seed
**And** Preview-only is presented in **sky, not danger** (UX-DR7), and the Preview-Only Notice says what it is
and what clears it
**And** the probe sits behind the `ghostpro_preview_probe` feature-flag row.

**FRs:** FR-C2 (the probes). · **Frame:** `B Missing Surfaces.dc.html` B15 Preview-Only Notice. · **Owner
test:** yes. · **Verification:** T1 and T3 for the self-hosted path; the Ghost(Pro) half is carried to §4's
launch gate with T4.

### Story 3.4: Take my brand from my site in one click

As a user who has just connected a site,
I want Inflozo to read my brand and offer it,
So that the canvas looks like mine before I have chosen anything.

**Acceptance Criteria:**

**Given** a successful connect
**When** the auto-branding card appears
**Then** it offers, in one click, the site's accent colour, logo and navigation seeded into the active project's
Style Pack, and switches the canvas to live content *(Story 6.6's Dev, 2026-10-05: the accent is seeded into the pack
in force; the logo stays Ghost's and is copied nowhere, R-240; the navigation waits for the header epic, DW-66)*
**And** where the site has an announcement bar set, **it is offered as a seed too** — the text becomes the
message prop of a placed A2 design, `announcement_visibility` maps onto the **show to** control and
`announcement_background` onto the Background role — after which it is an ordinary Inflozo section
**And** **seeding is a copy, never a live binding**, because Ghost's announcement text is not readable at
render time
**And** once seeded, a one-click **"turn Ghost's own bar off"** is offered — consented, never silent — and
declining leaves both bars stacked, which is a legitimate choice
**And** the card is skippable and re-runnable later from the Style panel
**And** the screen matches frame S2c.

**FRs:** FR-C4. · **Frame:** `S2 Onboarding.dc.html` S2c. · **Owner test:** yes. · **Verification:** T1 with a
real announcement bar set (R-82).

### Story 3.5: My sites, their caps, and disconnecting one

As a user with more than one publication,
I want a list of my connected sites and a safe way to disconnect one,
So that I can manage several sites without ever losing a project or a safety net.

**Acceptance Criteria:**

**Given** the Sites surface
**When** I view it
**Then** each connected site shows a health badge, and the connection cap is enforced (Free 1, Pro 10)
**And** with no sites, the connect card **is** the whole page (UX-DR6); at the Free cap, S11c's ghost slot
**And** disconnecting a site **never deletes projects** — affected projects fall back to sample content
**And** disconnecting **never deletes the site's pre-Inflozo snapshot**: snapshots bind to the **site record
id, not the raw URL**, so a disconnected record and its snapshot are retained and re-adopted when that same
record is reconnected
**And** reconnecting a URL for which no record is retained creates a **new** site record with no snapshot
association — Inflozo never adopts a snapshot on a URL match alone
**And** the **90-day countdown starts here** — this story is the only writer of `disconnected_at`, and the
deadline is derived from it, never stamped into `site_snapshots.purge_after` (which carries FR-A5's 14-day
clock alone). **The purging job itself — the notice, the download offer, and the purge proceeding on its
deadline whether or not the offer was taken — is Story 7.20b's**, beside the snapshot it deletes, because
nothing captures a snapshot until FR-J13's first upload *(the owner's ruling, 2026-09-09; DW-75)*
**And** the screens match S11a and S11c.

**FRs:** FR-C5 (the caps), FR-C6. · **Frame:** `S11 Sites.dc.html` S11a · S11c. · **Owner test:** yes.

### Story 3.6: Manage keys, and a partially credentialed site as an ordinary state

As a user who rotated a key or wants to add the token later,
I want a per-site key screen that shows what I have and what each thing enables,
So that a missing credential reads as a choice rather than a fault.

**Acceptance Criteria:**

**Given** the Manage keys flow for a site
**When** I open it
**Then** **each credential shows present or absent with what it enables** — never an error badge (UX-DR7)
**And** I can re-paste the Custom Integration's Admin and Content keys and the Staff Access Token, test the
connection, and save, which re-encrypts to Vault
**And** the token can be **added at any time or removed again**, and removing it **degrades the three
token-dependent capabilities rather than disconnecting the site**
**And** adding it retroactively enables the snapshot from that point forward and **the UI does not pretend it
can reconstruct a snapshot of a theme already replaced**
**And** **a site's URL is immutable — there is no edit-URL-in-place**, and the screen says why: it would carry
one site's record, snapshot and first-upload flag onto a different live Ghost install
**And** a domain move is a disconnect plus reconnect, and a new-site connect whose credentials match an existing
record hints "Moved domains? … your old site's snapshot is kept for 90 days"
**And** there is **no plan field** in this flow — Preview-only is probed, not declared
**And** it is reachable from the site card and from every "Reconnect needed" state
**And** **a credential coming OUT writes a row in `private.credential_audit`, and so does one going in** —
`public.credential_action` gains the value that names a removal, and both `remove()` and `store()` audit
through it, so the one record that exists to be trusted stops being silent about the half of the traffic
that takes keys away (**DW-76**; the owner's ruling at Story 3.5's Question 3, option 1, 2026-09-09 — the
entry lands in the story that next changes the log, and this is it)
**And** the screen matches S11d and B20 as re-specified.

**FRs:** FR-C8. · **Frame:** `S11 Sites.dc.html` S11d + `B Missing Surfaces.dc.html` B20. · **Owner test:** yes.

### Story 3.7: The daily health check, the reconnect email and the compatibility watch

*The compatibility watch left this story on 2026-09-10 — the owner's ruling at Story 3.7's Question 1,
option 1 (**DW-87**). It is built by **Story 9.1**, the first story that ships designs to customers and
the first in which any design declares `ghostCompat`; there is no library for the broadcast to verify
until then. The title is kept as written so the sprint tracker's key for this story does not move. What
3.7 builds is the daily check, the "Reconnect needed" badge, the once-per-transition email and the two
⋯ rows the owner added the same day.*

As a user who deployed once and stopped signing in,
I want to be told when my site needs attention,
So that I find out from Inflozo rather than from a broken page.

**Acceptance Criteria:**

**Given** a connected site
**When** the daily background health check runs
**Then** it re-validates stored credentials against `GET /admin/config/`, re-runs version detection so a Ghost
upgrade lifts stale version-dependent behaviour **without reconnecting**, re-runs the `customThemes` probe so
Preview-only **sets and clears without any user action**, re-reads the live `routes.yaml` to detect routes
drift, and re-reads Portal's button state and the announcement settings so both canvas shims track the site
**And** failure sets a **"Reconnect needed"** badge with the reason and date
**And** the email sends **once per healthy→unhealthy transition** (at most one reminder), is suppressed while
the outage persists, resets on recovery, and is capped at **one health email per site per rolling 7 days, the
count starting again when the site is fixed** (R-101, 2026-09-10) — a site that stays broken logs to the
notifications centre only
**And** ~~on each Ghost release, one broadcast to every account on every plan~~ and ~~that compatibility
notice is the one carve-out FR-P2 allows to reach email~~ — **both moved to Story 9.1 by the owner's ruling,
2026-09-10 (DW-87)**: the broadcast is only as good as the library check behind it and no design exists to
check. This story still builds the channel that notice will ride — FR-P1's "Reconnect needed" email and its
shell — so the receiving story adds a trigger and a template, not a mechanism
**And** the `site_health` notification rows are written by this epic (AD-25) into the table Story 1.2 created, and the
scheduled job has one owning epic and one home (AD-33).

**FRs:** FR-C5 (the check), FR-P1 email (3). *(FR-C5's compatibility watch is Story 9.1's — DW-87.)* · **Frame:** `S11 Sites.dc.html` S11a (the badge and its ⋯ menu). `S3 Dashboard.dc.html` S3e + `B Missing Surfaces.dc.html` B21 draw the notifications centre, which is Story 13.4's reader over the rows this story writes. The email is a transactional send, not a drawn surface. · **Owner test:** yes (the badge, the two new ⋯ rows and the email). ·
**Verification:** real Resend send and a deliberately broken credential on T3 (R-82).

### Story 3.8: First Run — the three doors after the first sign-in

*Added 2026-09-08 by the owner's ruling on Story 3.2's Question 1 (DW-19, closed): the drawn First Run screen
is built as Epic 3's last story, after 3.4, so its Recommended door runs all the way through.*

As someone who has just signed in for the first time,
I want to be shown my three ways to start,
So that I connect my Ghost site first rather than landing on an empty page.

**Acceptance Criteria:**

**Given** an account with no project and no site
**When** its first sign-in completes
**Then** it lands on **First Run** — "Let's make your Ghost site gorgeous." with three cards: **Connect your
Ghost site** marked Recommended, **Start from a starter**, **Blank canvas** — and the line "You can do all of
this later."
**And** Connect leads into Story 3.2's handshake and on through 3.4's auto-brand; Blank canvas opens the New
Project Sheet; Start from a starter is greyed with its reason in the caption until Epic 11's chooser exists
(a door stays drawn and carries its reason)
**And** it is shown once: an account that has a project or a site, or that chose a door, goes to the dashboard
**And** the screen matches frame S2a at 1440, 834 and 390.

**FRs:** FR-C1 (the entry to connect), FR-B2 (the creation paths). · **Frame:** `S2 Onboarding.dc.html` S2a. ·
**Owner test:** yes. · **Verification:** a fresh throwaway account on `app.inflozo.com` lands on First Run
and, after connecting T1, never sees it again (R-82).

### Story 3.9: The deferred-work sweep at the end of Epic 3

*Added 2026-09-11 by the owner: stop at the end of Epic 3, go through every open entry in the
deferred-work ledger, and close the ones we now know enough to close — leaving untouched anything
that waits on a capability a later epic builds.*

As the owner watching a ledger that has only ever grown,
I want every deferred item that can be finished now to be finished now,
So that the list left open is the list that is genuinely blocked, and nothing closable is hiding
behind it.

**Acceptance Criteria:**

**Given** the deferred-work ledger at the end of Epic 3
**When** every open entry is triaged
**Then** each one is either closed by a change that makes its claim false, or left open with the
story that owns it named — and **no entry is deleted or renumbered**
**And** the six drawn-but-unbuilt nav destinations land on **Inflozo's own not-found page inside the
shell**, answering HTTP 404, rather than on the framework's bare 404 outside it
**And** one migration makes four sentences structural that were comments: a project's slug unique
per user, FR-B5's "at most one project per site", the credential log's three outcomes, and the one
user reference in the schema that cascades neither way
**And** the checks the ledger says are missing exist and each has a control that fails when the
thing it protects is reverted (standing rule 2)
**And** the two documents a fresh session reads first are findable rather than walls of prose
**And** `pnpm check`, `pnpm build`, the RLS gate and the documentation gate are all green, with the
documentation gate now running in CI as well as in the local hook.

**FRs:** none new — this story makes existing FRs structural (FR-B5, FR-J10) and closes verification
debt against FR-A5, FR-B2, FR-B3, FR-C3 and FR-C8. · **Frame:** `M9 404.dc.html`, extrapolated into
the app shell under R-74; the departures are recorded in the spec. · **Owner test:** yes (the
not-found page, and a pass over the screens the small fixes touch). · **Verification:** the
constraints read back off the production pooler after the hand-applied migration, the deployed site
driven for the 404s and the dashboard guards, the RLS gate with its control (R-82, R-99).


*Exit:* T1–T3 connected and validated **with the token absent**, and the partially credentialed state
round-tripped through Manage keys; on T4 the connect-time probe sets Preview-only and clears it when the probe
changes. **The deploy-error half of the Starter path is verified at the E4/E7 joint gate**, because FR-C2 makes
the deploy error authoritative and no deploy exists until E7.

---

## Epic 4: Section Runtime Platform

The machine every design in the library is authored against exists and is proven: one source, two emitters that
agree node by node, the controls engine, the Ghost helper shim, the fixtures, `core`, the Baseline tooling and
the string catalog's format.

> **`core` and the module registry are platform work, not per-section work**, and FR-G8's Baseline tooling
> exists before the first category is built, since every stylesheet is authored against it.
> **The string catalog's keys, English defaults and `{{t}}` contract are defined here, not in E7** — E4 writes
> the library's first chrome strings and every design is constrained by them, so the format cannot arrive three
> epics later. E7 owns the Translations *surface* and the `locales/` emission.

### Story 4.1: The registry format and the annotated-HTML authoring vocabulary

As a developer authoring every design in the library,
I want a registry entry format and a documented authoring vocabulary,
So that 466 designs are written against one contract instead of 466 conventions.

**Acceptance Criteria:**

**Given** the registry contract
**When** a design is authored
**Then** its entry carries `{ id, category, name, tier, bindingContext, compileTarget, contentSchema,
controlSchema, html, css, js?, dataBindings?, ghostCompat, darkCapabilities, previewSeed }` *(`quickControls[]`
withdrawn by R-113 at Story 4.10's owner test, 2026-09-15)*
**And** `contentSchema` is the **category's union** while `controlSchema` is **per design**
**And** `bindingContext` takes only `none · post · posts · tag · tags · author · authors · tiers · error ·
private` — **there is deliberately no `page` value**, because a page and a post are the same resource, and what
differs is expressed through `compileTarget`
**And** `compileTarget` is **a refusal, not a hint**: `any` is withdrawn wherever it was a lie, a design
emitting `{{pagination}}` is restricted to paginated targets, and a `{{#get}}`-performing design excludes
`error.hbs` and `private.hbs`
**And** section source is **annotated HTML, not Handlebars**, and its authoring format and directive vocabulary
are a **documented, shipped deliverable**
**And** `css` is plain CSS consuming Style Pack custom properties only, authored outside the app's build
pipeline and **explicitly excluded from any Tailwind processing**
**And** `contentSchema` declares which **inline binding tokens** each prop accepts and nothing else in braces is
substituted — an allow-list by construction, never a general substitution pass
**And** the identity is `{categoryId}/{n}`, stable forever
**And** the section content and control schemas are **generated from `design.json`**, never hand-maintained twice.

**FRs:** FR-G3. · **Owner test:** none (a format and its documentation).

### Story 4.2: The section runtime — one source, two emitters, proven to agree

As the product's central promise,
I want the canvas and the shipped theme produced by the same pure code,
So that "what you see is what ships" is proven by construction rather than argued.

**Acceptance Criteria:**

**Given** one annotated-HTML source and a project doc
**When** the runtime renders
**Then** two emitters produce canvas DOM and `.hbs` text from the same core, which performs **no I/O, holds no
clock, and imports nothing from Next.js, Supabase or Node**
**And** `packages/section-runtime/src/agreement.test.ts` compares the two **node by node** — element tree, classes and
attribute names identical, because those three are what a design's stylesheet selects on
**And** the **two differences that must exist** are asserted **positively**, so nobody can "fix" them into
agreement: a repeat expands against real rows on one side and becomes `{{#foreach}}` on the other, and a binding
resolves to a value on one side and becomes a mustache on the other
**And** a control is **one attribute on the section root**, and a design switch **replaces the set** (AD-3)
**And** user text is text-plus-marks and becomes markup at **exactly one place** (AD-4), under brace-safe
emission (AD-5)
**And** **the build decides the page and the render never re-decides it** (AD-37): there is no render-time design
substitution, and adjacency is answered by the compiler from the placement list
**And** **one reference token set ships with the runtime** — the full custom-property contract at a single set of
values — because a design's CSS consumes Style Pack custom properties *exclusively*, so without it nothing renders
on the canvas at all. **E6 replaces it with the twelve authored packs and does not change the contract.** *(Added
by the step-6 stress test, finding F2: E5's canvas and Section Picker render "in the project's current Style
Pack" three epics before E6 authors one.)*
**And** every AD-36 sink is closed with a runnable assertion that the vector is inert **and** the legitimate case
still works — URL schemes allow-listed in the **shared core** so both renderers inherit it, helper arguments
validated against each helper's own grammar rather than concatenated, bindable attribute names allow-listed with
`style` and every `on*` absent, and bound CSS values parsed to hex/`rgb()`/`hsl()` with a pack-token fallback.

**FRs:** FR-G3 (the runtime half). · **Owner test:** none (no screen). · **Verification:** the agreement and
AD-36 test suites run green.

### Story 4.3: The Ghost helper shim, and its contract tests against recorded real-Ghost output

As a designer working on a canvas,
I want Ghost's helpers resolved faithfully in the browser,
So that the canvas shows what Ghost will actually render.

**Acceptance Criteria:**

**Given** the Appendix B surface
**When** the shim resolves a value
**Then** it implements the subset the library uses — `{{#foreach}}`, `{{#get}}` mapped to Content API queries
with NQL filters, `{{img_url}}` **emitting Ghost-shaped sized URLs and `srcset`, not pass-through**, `{{date}}`,
`{{reading_time}}`, `{{#match}}`, `{{#if @member}}`, `{{navigation}}`, `{{asset}}`, `{{content}}`, `{{title}}`,
`{{excerpt}}`, `{{custom_excerpt}}`, `{{url}}`, `{{tags}}`, `{{authors}}`, `{{t}}`, the pagination context, the
four core helpers and the truthy helpers
**And** **Handlebars is never parsed or executed in the browser**
**And** the two count helpers render a sample value on an unlinked project and the real rounded string on a
linked one, **always as a string**
**And** **`{{content_api_key}}` never renders a real key on the canvas** — the shim emits an inert placeholder
**And** all Content-API values render as **text nodes, never through `innerHTML`**, every URL-valued field is
scheme-validated to `http`/`https`, and excerpts render text-only and sanitised — all three living in
`ghost-shim` so both renderers inherit them
**And** `{{#get}}` filters may reference **only template-level context, never the current render context** — a
registry-level constraint binding on every design authored under E9–E11
**And** **NFR-6(c2) shim contract tests** assert each shimmed helper's output against **recorded real-Ghost
output** for a recorded input set, per-commit and offline, with **image URLs compared, not normalised away**
**And** every external-platform fact enters only as a recorded fixture (AD-23).

**FRs:** FR-H1, FR-H5 (the shim). · **Owner test:** none (no screen). · **Verification:** recordings captured
from T1 and T3 (R-82).

### Story 4.4: Orbit Weekly and the three fixtures

As every design in the library,
I want a sample dataset and a generated article to be judged against,
So that a section drops in looking finished and a reading design has something real to wrap.

**Acceptance Criteria:**

**Given** the bundled dataset
**When** a canvas renders unlinked
**Then** its feed is sized by FR-H3's two rules — at `posts_per_page` 12 there is a first page, a **true
middle page** carrying both a previous and a next link, and a partial last page, and the feed never equals
`posts_per_page` — at the owner's Q2 sizes (Story 4.4, 2026-09-13: 52 posts, 15 featured, 16 authors with
portraits and bios, 6 tiers, 5 newsletters, twelve press logos), plus tags, nav and brand assets, all imagery
internally produced
**And** **every Data-group Source returns a usable set**: featured, every tag (at least 3 posts), every author
(at least 6, by co-authorship), and featured posts are spread across tags and authors so a combined filter also
returns something
**And** **(1) the style-guide post** is generated **from Ghost's own renderers, never hand-written** — recorded from
what a real Ghost prints on each major and split per block into a checked-in fixture (Story 4.4) — covering every class-affecting card variant, and it
renders **inside the same wrapper the shipped theme uses**, loading **the theme stylesheet, then a simulated
`cards.min.css` carrying only the chunks not in the exclude list, in that order**, plus the four vendored card
scripts
**And** **(2) the comments fixture** renders **14 comments across 9 threads**, five carrying one reply, one with
a deliberately long body and one in the signed-out state
**And** **(3) the style-guide page** is the same body on a `page.hbs` fixture
**And** all three are **checked in and diff per-commit**, so a Ghost target bump surfaces as a visible fixture
diff rather than silent drift
**And** the fixtures are **excluded from every feed**
**And** the fixtures are Inflozo-authored and trusted by construction, which is exactly why they can be rendered
when real body HTML cannot — NFR-3's never-read rule over the *user's* body HTML is untouched.

**FRs:** FR-H3. · **Frame:** `C Post Body.dc.html` C4 Style-Guide Fixture. · **Owner test:** yes (the fixture is
visible on every body). · **Verification:** regenerated from Ghost's renderers at the pinned target.

### Story 4.5: The controls engine and the control vocabulary

As a user who is not a developer,
I want controls that offer words and pictures rather than units and hex,
So that I can change how a section looks without learning CSS.

**Acceptance Criteria:**

**Given** the shared vocabulary
**When** a design declares its controls
**Then** the types available are Segmented Control (pills for short choices only, a longer one a Named Select — R-114, amended at Story 4.10's owner test), Stepper, Toggle, Named Select, **Swatch Row** (Style Pack
roles — never a colour picker), Image Picker, **Icon Picker** (every Tabler icon, outline and filled, grouped by
Tabler's own categories — R-104; **inline SVG once per use**, never a sprite or an icon font, licence text
shipped in the theme), Link Picker, Text Field/Area, Date Picker
and **Item List**
**And** **Item List is offered only where the array is authored** by the user; a Ghost-bound repeat gets a
**count** instead, because an Add button there would be a lie
**And** **Remove never greys** — at the floor it stays visible and active and clicking it produces the floor and
the reason as one sentence under the list (UX-DR4)
**And** reorder is drag **with a keyboard equivalent** (UX-DR10)
**And** **no units, no hex, no CSS concepts at section level**, and width is not a per-section control
**And** every setting sits in the accordion its role names — **Section Settings · Content · Layout · Style ·
Data**, nothing pinned above them, and the design itself chosen in the design picker above *(amended by R-113 at
Story 4.10's owner test, 2026-09-15; it read "3–5 Quick Controls then Content / Arrangement / Style / Data")*
**And** the cap of ≈ 15 visible controls governs **a single design**, not the category's union, and the three
universal controls — Background role, Vertical spacing, Top divider — are exempt, are declared once, and sit at the
foot of Style
**And** a design **may offer fewer values of a universal control and must say why**; renaming and inventing are
refused, an `Inherit` value is refused anywhere, and "Vertical spacing" keeps one meaning
**And** **a control another control disables is greyed with the reason shown as a sentence, never a tooltip and
never hidden** (UX-DR3), with the dependency declared in the schema so the sidebar, the validator and the
compiler read one source
**And** a control that could never do anything in this design is **absent, and the panel says why** (UX-DR3)
**And** per-control and whole-section reset exist, every change paints optimistically **within one frame**, and
the re-render completes inside the **100 ms** budget
**And** mode-scoped controls carry a moon badge when a dark override exists
**And** the Link Picker is Ghost-aware — internal resources, **Portal actions compiled to real `data-portal`
values with Upgrade emitting `account/plans`, never `upgrade`**, external URL, email, and **Ghost search via
`data-ghost-search`** — with `newTab` and `rel` part of the **stored mark record**, not editor-only state
**And** a link to a page Ghost does not publish is a Text Field plus a Link Picker that **renders nothing until
a destination is set**
**And** there is **one control schema per design and one union schema per category**, both generated from the
same authored source, never maintained twice.

**FRs:** FR-F1, FR-F2, FR-F3, FR-F4, FR-F5, FR-F6, FR-F7, FR-F8. · **Frame:** `Editor Sidebar Kit.dc.html` ·
`P0-0 Greyed Control Pattern.dc.html` · `B Missing Surfaces.dc.html` B2 · `P0-3` item list. · **UX-DRs:** UX-DR3,
UX-DR4, UX-DR19. · **Owner test:** yes.

### Story 4.6: Context-aware binding and empty-value guards

As a user placing a section on a template,
I want bindings that cannot be wrong,
So that I never build a page that renders silently empty.

**Acceptance Criteria:**

**Given** the normative matrix in `appendix-b1-template-contexts.md`
**When** the editor offers a binding
**Then** **only bindings valid in the current template's render context are ever presented — there is no path by
which a user can construct an invalid one**
**And** the matrix is keyed on **template**, **scope** (top level vs inside `{{#foreach}}`) and **connected Ghost
version**, so fields introduced after a target's version are not offered for that site
**And** on `page.hbs` the root carries `post` and `page` as **two keys onto one object**, and **Inflozo emits
`{{#post}}` on both templates** so one design compiles identically to both
**And** moving or duplicating a section onto another template **re-validates every binding**, and bindings
unavailable in the destination must be re-pointed or reverted to static **before the move completes**
**And** every bound prop compiles inside a guard, and **the guard is derived from the bound field, never from a
helper argument** — the spike emitted `{{#if YYYY}}` from a date format string, which is a guard on an
identifier that does not exist, so the block never renders and the content is silently and permanently lost
**And** guards use `{{#if}}` exclusively — `{{#has}}` is not a null check
**And** **text** bindings fall back to the static value the prop held before it was bound; **media** bindings
hide the element they occupy, guarding **the element and never the attribute**, and a media guard encloses any
`srcset`, because an unguarded `srcset` renders a malformed attribute the browser resolves as a relative URL
**And** the **avatar is the one designed substitute and has two forms**: a user-authored list bakes **two
initials** at compile, a Ghost-sourced author shows **one letter in pure CSS**, because `{{split}}` arrived in
Ghost 6.5 and is a gscan error below it — and **a design must not mix the two forms in one component**.

**FRs:** FR-H7, FR-H8. · **Owner test:** none (a prevention rule, verified by the absence of invalid offers). ·
**Verification:** the matrix asserted against T1 and T3 renders.

### Story 4.7: `core` and the behaviour-module registry

As every generated theme,
I want one shared platform module and a fixed registry of behaviours,
So that no theme ships a line of third-party JavaScript and every module degrades honestly.

**Acceptance Criteria:**

**Given** the registry in `research-section-js-libraries.md` §2
**When** `core` is built
**Then** it carries the module registry, the `data-i18n-*` reader, one shared `IntersectionObserver` factory, an
`AbortController` teardown path, and the **`matchMedia('(prefers-reduced-motion: reduce)')` gate every animating
module passes through**
**And** **all vanilla, zero third-party runtime dependencies** — compile CI asserts that `assets/js/` contains
**only files authored in the Inflozo repository**, with `cards.js` the single declared exception
**And** the licence filter for any future proposal is MIT, BSD-2/3-Clause, Apache-2.0 or ISC only, re-verified
**at the pinned version**, because users may resell the themes Inflozo generates
**And** a design may declare **several** modules and the compiler emits the union; each design owns its own CSS
and its own JS and **removing a design removes both**
**And** **every module declares its no-JS degradation and whether it is `edit-safe`**, both as acceptance
criteria, in the one per-module table — `edit-safe` meaning the module may run inside the editor canvas without
interfering with editing, and anything not edit-safe is **suppressed on the canvas with its section in its
resting state**; `lightbox` is the defining not-edit-safe case
**And** a module declaration **may carry the width below which the script runs**, and where it does, its no-JS
line describes the state on **both** sides of that width
**And** the **ten behaviours that need no module at all** are implemented as such: `<details>`, `<a href="#top">`
with `scroll-behavior`, CSS `columns`, `:has()`, `position: sticky`, **server-side `{{#if @member}}` for every
member-visibility swap**, CSS transitions, `<audio controls>`, and Ghost's native pagination.

**FRs:** FR-G7. · **Owner test:** none (no screen).

### Story 4.8: The Baseline floor and the three tools that enforce it

As every stylesheet and module in the library,
I want a browser floor pinned by date and enforced without a build step,
So that what a section may legally use never widens with no commit behind it.

**Acceptance Criteria:**

**Given** `browserslist-config-baseline` at `widelyAvailableOnDate: 2026-08-18`
**When** the floor is resolved
**Then** it is Chrome/Edge 121, Firefox 122, Safari and iOS Safari 17.2, **computed rather than restated**
**And** **the pin is a date, not a version list**, so every widening is a reviewable diff and bumping the date
**requires a render-matrix re-run**
**And** three tiers apply: **Tier 1** anything Baseline Widely on the pinned date, unrestricted; **Tier 2** a
short version-controlled allowlist of Baseline *Newly* features, usable **only where the fallback is the
design's own unstyled state**, carrying no layout, contrast or interaction; **Tier 3** everything else fails the
build
**And** the Tier-2 allowlist carries `backdrop-filter` behind an opaque or gradient scrim, `text-wrap: balance`,
`text-wrap: pretty`, `scrollbar-width`/`scrollbar-color`, `@starting-style`, **`<details name>`**, `mask-image`
and `fetchpriority`; `scrollbar-gutter` is Tier 3
**And** the `<details name>` entry carries its expiry — it reaches Widely on 2027-03-03, beyond this pin, so it
is **required** and **recomputed rather than assumed** when the pin moves
**And** scroll-driven animations are not Baseline, so `reading-progress` and `reveal` use `IntersectionObserver`;
`popover` is Newly only, so modals use native `<dialog>`
**And** **vendor prefixes are a closed list of three** — the `-webkit-box` line-clamp trio,
`-webkit-text-size-adjust: 100%`, and `-webkit-user-select` beside `user-select` — and any other prefixed
declaration is a CI failure
**And** CSS Nesting is forbidden despite being Baseline Widely, for §7.1's flat hand-editable-output reason
**And** enforcement is `stylelint-plugin-use-baseline` over the flat stylesheets at `available: "widely"` plus
the allowlist, `eslint-plugin-compat` over the modules against the pinned browserslist, and `size-limit` over
the compiled `assets/js/main.js` — **all three build-time only, never entering a generated theme**.

**FRs:** FR-G8. · **Owner test:** none (build tooling).

### Story 4.9: The string catalog — keys, English defaults and the `{{t}}` contract

As every visitor-facing chrome string a theme prints,
I want one catalog with stable dotted keys,
So that improving a default never renames a key and never orphans a user's override.

**Acceptance Criteria:**

**Given** `appendix-h1-string-catalog.md` as the normative source
**When** the catalog format is defined
**Then** keys are **dotted `namespace.name`, never the English string itself**, each with an English default
**And** `.hbs` output consumes catalog strings **exclusively via Ghost's `{{t}}`** with `{placeholder}` hash
params, never hard-coded literals, and compile validation enforces it
**And** **strings written by bundled JS are out of `{{t}}`'s reach**, because Ghost never runs
`assets/js/main.js` through Handlebars: those keys resolve at compile time and are emitted as **`data-i18n-*`
attributes on their module's mount element**, which validation asserts instead — the `{{t}}`-only rule is
scoped to `.hbs` output explicitly
**And** **`credit.*` is a locked namespace**: it compiles through the same path but is not listed in the
Translations surface and is not overridable on any plan, and an override reaching the compiler for a `credit.*`
key **fails the build rather than being silently dropped**
**And** catalog keys sit inside the backward-compatibility contract — **append-only, never reworded in place**,
and a superseded key ships a migration map carrying the user's override forward
**And** the library's first chrome strings are written against this catalog, so every design authored in E9–E11
is constrained by it from the first one.

**FRs:** FR-Q6 (the format half — the surface and `locales/` emission are E7's). · **Owner test:** none (a
format).

### Story 4.10: The five pilot sections, editor-perfect, with the snapshot harness

As the proof that this platform works,
I want the five hardest sections in the library rendering perfectly on canvas,
So that no category is authored against a runtime nobody has stressed.

**Acceptance Criteria:**

**Given** the five pilots — **A1 #1**, **A17 #1**, **A22 #1**, **A24 #1**, **A4 #13**, identified by number
**When** they are authored against this platform
**Then** each renders **editor-perfect on canvas** in light and dark
**And** each exercises the case it is in the set for: A1 #1 the site-wide singleton binding `@site.navigation`
and `@site.logo`; A17 #1 the dynamic feed over the native paginated context extracting `post-card` **invoked
with no params**; A22 #1 `@member` gating with Portal actions; A24 #1 the wrapper context valid only inside
`{{#post}}` on `post.hbs`; A4 #13 a hero's authored text beside a `{{#get}}` card whose feature image is a guarded
media binding with `srcset`, with a query fixed at one post and the most settings of any hero
**And** their compiled `.hbs` snapshots are **committed and diffing per-commit** (NFR-6(c1))
**And** the fixtures ship with them and diff the same way
**And** each pilot is marked **provisional until its category's gate** (AD-35), because a pre-gate pilot is not
an approved design
**And** **"compiles byte-identical" is deliberately not an exit criterion here** — it belongs to the E4/E7 joint
gate, because the compiler is E7's.

**FRs:** the exit proof for FR-F1–F8, FR-G3, FR-H5, FR-H7, FR-H8. · **Frame:** each pilot's own
`<ID>-<n> <Name>.dc.html` and its `<ID>-0 Category Proof.dc.html`. · **Owner test:** yes.

### Story 4.11: The render matrix and the accessibility scan that runs on it

As every one of the 33 owner gates,
I want the render matrix to exist before the first category needs it,
So that a gate is not blocked on a harness nobody built.

**Acceptance Criteria:**

**Given** §4's statement that **the render matrix renders locally and needs no Ghost**, which is why it can be
built here rather than waiting on the compiler
**When** the matrix is built over the five pilot sections
**Then** it renders **every design × 3 reference Style Packs × light/dark × 3 viewports** — the count derived
from the inventory and moving with it, never restated independently
**And** it produces **Playwright screenshot baselines with diff gates**, failing a design above **1% differing
pixels at a per-pixel tolerance of 0.1**
**And** the renderer is **pinned**: one fixed Playwright/Chromium version, in one fixed container image, **with
fonts installed in the image**, animations and caret disabled — **the runner is part of the baseline**
**And** **the NFR-5 axe-core scan runs on these same renders**, at WCAG 2.1 AA and **zero violations**, at
near-zero marginal cost — **no second matrix exists**
**And** the scan's scope includes **the fixture renders and the six synthesized templates**, not only placed
designs
**And** the matrix **pins its fixtures**: A32 on a gated `post.hbs`, A33 on the style-guide post, A34 on the
bundled feed at its first, a middle and its partial last page, A25 on the style-guide post *and* page, the six synthesized stacks as
themselves, and **an empty tag pinned as a fixture** so the main feed's empty state is a render like any other
**And** **reduced motion is a matrix case with the query forced, and 200% browser zoom is a viewport case**
(UX-DR21)
**And** **baseline regeneration has a rule before it is ever needed**: a change to a Style Pack, a shared
primitive or the pinned renderer invalidates the whole set at once, so a mass rebaseline **requires the owner's
approval on a sampled visual review** — one design per category, both modes — lands as its own commit touching
baselines only, and names the change that caused it
**And** the cadence is set here: **the full matrix nightly and before each release; per-commit runs cover only
the designs a commit touched.**

**FRs:** none — this builds NFR-6(a) and the NFR-5 scan that rides on it. · **Owner test:** none (a harness). ·
**Note:** §8 assigns the (c1) and (c2) layers to E4 by name and leaves (a) unowned; it is placed here because
§4 states the matrix needs no Ghost, and because **every category gate from E9 onward requires it green**.

*Exit:* the five pilot sections render editor-perfect on canvas and their compiled `.hbs` snapshots are
committed and diffing per-commit; **the fixture set ships here**. "Compiles byte-identical" is the joint gate's,
not E4's.

---

## Epic 5: Editor Shell

A user builds a page: places sections, edits text on the canvas, cycles the design ring, reorders layers,
switches templates and modes and devices, shuffles, remixes, and never loses a content prop or a control value
doing it.

> **The two Ghost-surface shims are built here against E4's contract** — a work split, not a second owner.
> **FR-H5 stays E4's**, defining what the shims must render and how they stay inert; Portal's floating button
> and Ghost's announcement strip are *canvas* work and land with the canvas.
> **FR-H2's main-feed designation lifecycle belongs to E5.** E7 emits what E5 designated. Three of FR-H2's pieces are
> built with the designs that need them instead — the Pagination style, the Load-more rule and a design's own Count
> cap (**R-195**; Epic 9's preamble lists where each landed).

### Story 5.1: The editor shell, the canvas boundary and the URL scheme

As a user opening a project,
I want the four-part editor with a canvas carrying no editing chrome,
So that what I look at while designing is the site itself.

**Acceptance Criteria:**

**Given** a project
**When** I open it
**Then** I get a slim top bar, a collapsible left **Layers** panel, a centre **canvas** and a right **Controls**
sidebar
**And** with nothing hovered or selected **the canvas is a pixel-faithful render of the site** and carries
**zero editing chrome**
**And** editing chrome lives **inside the iframe as pseudo-elements** (AD-21), and the canvas iframe is
same-origin, which is why the CSP is `frame-ancestors 'self'` and not `'none'`
**And** **this story settles and records the two things `EXPERIENCE.md` deliberately left open for the
architect** (UX-DR22): the **URL scheme** for a project, a template and a template surface — including what
browser Back does across them — and **which parts of the shell sit inside the iframe boundary and which
outside**. Both are written into the spec, not left to the implementation.
**And** the **`script-src 'self'` with no `'unsafe-eval'` half of the CSP is verified on the real canvas** —
§18's probe proved the mechanism on a minimal app, and only a real canvas can show that nothing in the editor
reaches for `new Function`. This is a requirement on this story, not a measured property inherited from the spine.
**And** the shell matches frame S4a.

**FRs:** FR-D1 (the layout). · **Frame:** `S4 Editor.dc.html` S4a. · **Owner test:** yes. · **Verification:**
CSP headers checked on the deployed app (R-82).

### Story 5.2: Hover, selection and the insertion affordance

As a user pointing at a section,
I want it to tell me what I can do to it without cluttering the page,
So that the canvas stays the site and the controls stay out of the way.

**Acceptance Criteria:**

**Given** a rendered canvas
**When** I hover a section
**Then** I get a 1px outline and a floating name tag with its layer name, and its Layers row is washed
**And** clicking selects the section — a link or a button in it included, which does nothing else — giving a
persistent 1.5px outline, its Layers row in coral tint and its sidebar controls, and **Esc** deselects unless a field, a
picker or the reset dialog owns the key
**And** with nothing selected the Control Sidebar shows the Kit's empty state, "Nothing selected" · "Click any section
on the canvas — its controls appear here." (UX-DR6)
**And** hover affordances also appear on **tap-and-hold** on a touch device, a tap selects, and no interaction is
discoverable only by hover (UX-DR18)
**And** on a Free plan a selected Pro design carries the Kit's "✦ Pro" badge 8px inside its top-right corner, on
selection only and never pressable (R-119)
**And** each button on a hovered section arrives with the story that makes it work, absent until then (R-118):
Duplicate, Delete and the drag handle with 5.4, ◀ ▶ with 5.11, the hairline "+" with 5.10, and a click on text with 5.3
**And** the states match frames S4b hover and S4c selected — the selected section's settings panel as R-113 draws it (Section Settings · Content · Layout · Style · Data, nothing pinned above), never S4c's pinned Quick Controls card — and the Pro badge matches B10.

**FRs:** FR-D2, FR-D3. · **Frame:** `S4 Editor.dc.html` S4b · S4c · `B Missing Surfaces.dc.html` B10. · **Owner test:** yes.

### Story 5.3: Inline editing, the four marks and the link picker

As someone writing copy,
I want to type directly on the page and format with four marks,
So that writing feels like writing and never like filling in a form.

**Acceptance Criteria:**

**Given** a text prop
**When** I click into it on the canvas
**Then** I edit it in place, line breaks honoured, with the schema's per-prop character limit enforced
**And** selecting text raises a small floating toolbar offering **exactly four marks — bold, italic, underline,
link** — available on any text prop, headlines included
**And** **a mark a field does not permit is absent, not greyed**, with a fixed button order so the shapes stay
recognisable at any width (UX-DR19)
**And** the value is stored as **text plus an ordered list of `{start, end, mark, href?}` ranges over exactly
those four marks — never as an HTML string** — with `newTab` and `rel` carried in the same record
**And** canvas editing is **raw `contenteditable` mapped to schema props by data-attributes**, so **no editor
library's DOM enters the iframe** and the rendered markup stays byte-comparable to shipped markup
**And** every text prop is **also** editable in the sidebar's Content group, editing the same structure, which
is why both editors show marks
**And** clicking a text element inside a selected section enters inline editing (FR-D3, R-118)
**And** pasted content is **stripped to these four marks**
**And** a prop bound to a Ghost Admin text setting is **plain-text-locked while bound**, which is a truncation
of the mark list rather than a parse
**And** the Link Picker searches the posts and pages the canvas previews as I type — the linked site's from Story
5.18, the sample content until then
**And** clicking Ghost's own words inside a selected section — a post's title, its tag or date, the site's title —
shows **P0-1's lock pill naming them**, "Post title — set in Ghost", and nothing becomes editable *(owner's ruling
**R-122**, 2026-09-17)*
**And** clicking an icon on the canvas, and an icon before or after a button's words, arrive with Story 9.1, where
the first designs that carry them are built — absent here, never greyed *(owner's ruling **R-121**, 2026-09-17;
DW-115)*
**And** the toolbar, its link popover, the lock pill and the token row match `P0-1 Inline Text Toolbar.dc.html`, and
link entry matches B4b + P0-1.

**FRs:** FR-D4, FR-D3 (a click on text in a selected section). · **Frame:** `P0-1 Inline Text Toolbar.dc.html` · `B
Missing Surfaces.dc.html` B4b. · **Owner test:** yes.

### Story 5.4: The Layers panel, reordering, and the two kinds of singleton

As a user with a long page,
I want an ordered list I can drag, rename, hide and delete from,
So that I can work on structure without hunting down the canvas.

**Acceptance Criteria:**

**Given** the active template
**When** I open Layers
**Then** I see its sections in order, can drag to reorder with the canvas following live, rename per instance,
duplicate, delete, and toggle visibility — and **hidden sections are excluded from compilation but retained**
**And** **site-wide sections** (headers, announcement bars, footers) appear in **every** template's Layers as a
pinned "Site-wide" group with a globe badge and a page count; editing one changes every template; they **cannot
be duplicated**; deleting or hiding one asks a confirm noting it affects every template
**And** **a layout may carry at most one Post Content section**, and the Section Picker **refuses the second
placement and says why** — "this layout already prints the article" — rather than accepting it and warning later
**And** **non-placeable treatments never appear in Layers** and are excluded from placement, drag, reorder,
duplicate and delete
**And** **CTA-bearing sections carry a member-visibility control** — Everyone / Logged out / Free members / Paid
members — **drawn as the first row of the settings panel's Section settings, and nowhere in Layers** (R-124), as a
named select rather than a pill row (R-114), stored on the instance and handed to the render door as
`RenderInput.visibility`, never declared as a design control
**And** **hiding every section is not emptying**: a fully hidden template is designed and compiles an empty body;
only removing every section returns a template to untouched
**And** keyboard: **↑↓ move focus, `⌥↑`/`⌥↓` move the section itself with the canvas following and the move
announced, `Enter` selects, `Space` toggles visibility** (UX-DR10, UX-DR12)
**And** a template with no sections shows only the Site-wide card (UX-DR6)
**And** a hovered section on the canvas carries S4b's quick-action pill with **Duplicate, Delete and a drag handle**,
under the same site-wide rules (R-118); S4b puts the pill in the top-right corner Story 5.2's Pro badge already
holds (R-119), and **the badge keeps that corner while the pill sits directly to its left** (R-125)
**And** the Layers half of R-123 is designed here — **a press on a row keeps the selection, a drag starts from it, and
the empty space below the rows lets the selection go**, three rules in one panel
**And** the panel matches B7 and its keyboard focus state matches D8e.

**FRs:** FR-D5, FR-D2 (Duplicate, Delete, drag). · **Frame:** `B Missing Surfaces.dc.html` B7 · `D8 Editor Below 1440.dc.html` D8e · `S4 Editor.dc.html` S4b (the pill). · **UX-DRs:**
UX-DR10, UX-DR12, UX-DR19. · **Owner test:** yes.

### Story 5.5: The template switcher and the synthesised templates

As a user designing a whole site,
I want to move between every page type my theme will emit,
So that nothing ships that I could not have looked at first.

**Acceptance Criteria:**

**Given** the top bar
**When** I open the template switcher
**Then** it offers Home, Post, Page, Tag archive, Author archive, **Membership as a group of three (Signup ·
Signin · Member Home)**, 404, a **conditional Private** canvas, and any custom templates — with **+ New
template** deep-linking into the Routes Manager creation flow
**And** the Private row **appears only once a Private Site Gate is called for, and is absent rather than
greyed** when it is not
**And** **synthesis applies to exactly seven templates** — `home.hbs`, `index.hbs`, `post.hbs`, `page.hbs`,
`tag.hbs`, `author.hbs`, `error.hbs` — which, untouched, render their normative Synthesis Defaults **as the
starting canvas**, with header, footer and style inherited from Home by reference and archives carrying a
designated main feed
**And** every other canvas — the membership pages, Private, every custom template — **opens empty and emits
nothing until designed**
**And** each synthesised template carries an **auto-generated marker** in the top bar and at the head of Layers
until the first edit materialises the stack, and the marker carries **its words, not only a dot** (UX-DR8)
**And** synthesis is **not a deploy-time-only mechanism**: the six render on canvas exactly as they will compile,
which is what puts them inside NFR-5's scan and NFR-6(a)'s matrix
**And** **the Post and Page canvases are peers** — the Post Content section is placeable, designable and
design-pickable on both, with the same ring and the same per-design controls, holding independent placements
**And** switching canvases with a section selected clears the selection and the panel — Story 5.2's `[key]` effect,
which the switcher is the first soft navigation to reach, so its harness walks it (DW-176)
**And** the switcher matches D5b complete and the marker matches D5a.

**FRs:** FR-D6. · **Frame:** `D5 Canvas Markers and Template Switcher.dc.html` D5b · D5a. · **Owner test:** yes.

### Story 5.6: Light and dark authoring

As a user whose site has two modes,
I want to design the dark one without authoring a second palette,
So that dark mode is prepaid rather than a project of its own.

**Acceptance Criteria:**

**Given** a Light + Dark project (the default, because every preset ships a hand-paired dark palette)
**When** I use the sun/moon toggle
**Then** the canvas re-renders in the other mode, and mode-scoped controls — Background role, per-mode image
swaps, mode-specific toggles — **apply to the active mode only** and show a **moon badge named "Dark
override"** where one exists — its accessible name and its hover title, never printed beside it (UX-DR8 as R-136
applies it)
**And** **"Clear dark overrides"** is available per section, and the project surface reports how many sections
carry one
**And** switching the project to **Light only** hides the toggle, compiles without dark support, and leaves
existing dark overrides **inert rather than deleted** — they reapply if dark is re-enabled
**And** switching between Light only and Light + Dark **never affects the custom-settings cap**, because all
three dark built-ins are declared and referenced on every project
**And** where `color_scheme` is Light or Dark rather than Auto, **the visitor `mode-toggle` control is not
offered and the panel says why** — it is not drawn disabled, because the design carrying it is simply not a
design this project can use
**And** the project-mode row and the clear-overrides row match D6a.

**FRs:** FR-D7. · **Frame:** `D6 Theme Settings Completed.dc.html` D6a · `S4 Editor.dc.html` S4a. · **Owner
test:** yes.

### Story 5.7: Device preview, and the canvas as a viewport

As a user checking a design on a phone,
I want the canvas to become a phone rather than a narrow column,
So that a sticky header sticks and a full-screen hero fills.

**Acceptance Criteria:**

**Given** the device toggles
**When** I pick Desktop, Tablet (834) or Mobile (390)
**Then** the canvas resizes in **both axes to a real device size** — **1440 × 900**, **834 × 1112** and
**390 × 844** — **not a 390-wide column of infinite height**, and **not a desktop canvas that fills whatever
height the window has left**: Desktop is a real viewport too, which is **R-137** (owner, 2026-09-19) ruling
between B11a's fixed 1440 × 900 and S4a's resting card filling the height
**And** the size and the automatic scale are reported in a mono chip — "viewport 390 × 844 · shown at 55%"
**And** **there is no user zoom control**: the only scale is fit-to-screen. **B11's drawn "Fit / 55%" picker is
re-specified — keep the chip, remove the control** (UX-DR17, UX-DR20)
**And** device preview is **display only** and is unrelated to a Preview-only connection
**And** sections are auto-responsive and there is **no per-breakpoint editing**
**And** there is **no hard cap on sections per template**, and the editor holds NFR-1 on the 40-section fixture;
beyond it behaviour degrades gracefully — slower is acceptable, and **"lockup" is bounded as any main-thread
block over 5 seconds**, which is the clause's pass/fail condition
**And** the states match B11a and B11b as corrected.

**FRs:** FR-D8, FR-D14. · **Frame:** `B Missing Surfaces.dc.html` B11a · B11b. · **UX-DRs:** UX-DR17, UX-DR20. ·
**Owner test:** yes.

### Story 5.8: Undo, redo, and local-first persistence

As a user who just deleted the wrong thing,
I want it back, even after a reload,
So that nothing I do in this editor is ever unrecoverable.

**Acceptance Criteria:**

**Given** I am editing
**When** any change happens
**Then** it is written **immediately to local browser storage**, writes never block the UI, and editing speed is
unaffected
**And** cloud sync runs periodically (default every 3 minutes), on tab close, on lock release, and **before any
deploy or export**, with manual ⌘S always available
**And** the indicator shows **Saved on this device · Syncing · Synced · Retrying** — four **labels** and one dot,
**never a spinner**, with the expanded panel appearing only on Retrying and counting down ("Retrying · 12s")
(UX-DR8, UX-DR19) *(R-213, owner, 2026-09-28, built by Story 5.24e on 2026-10-02: a sixth state, **Signed out**, takes
a save the server refuses for sign-in (401); it opens the same panel, with a **Sign in** link and no Retry now, and in
fallback says R-227's sentence instead; DW-202)* *(R-275, owner, 2026-10-20, built by Story 7.18c on 2026-10-20: a seventh
state, **Can't sync**, takes a save refused for good — a 404 (project deleted, or another account) with **Go to Projects**,
or a 400/422 (a change refused), whose next edit is sent at once; the same panel, the retrying stopped; DW-304)*
**And** where local storage is unavailable or a write fails, the editor **falls back to immediate per-change
cloud sync and says so in the indicator — never a false "Saved on this device"**
**And** turning periodic cloud autosave off shows an explicit data-loss warning
**And** undo/redo covers 100 **edits, not operations** — a Variant Shuffle is **one** edit however many ops it
costs — over content, controls, ordering, shuffles and Style Pack changes
**And** because control schemas are per design, an undo entry restores the **parked value alongside the design**,
and an entry whose design no longer exists **no-ops gracefully with a notice, never half-applying**
**And** the journal persists locally across reloads, and the app requests persistent storage via
`navigator.storage.persist()` — with loss to browser eviction a **stated limitation, not a requirement**
**And** on a hydrate that **supersedes** the local document — a takeover, or any lock acquisition where the cloud
revision differs from the local doc's base revision — **the local undo journal is cleared**, because its entries
reference a superseded document; an ordinary reload against a matching revision **keeps its journal**
**And** the testable claim is scoped to match: **the journal is present and replayable after a reload within the
same session**
**And** **no operation count is ever surfaced anywhere in the product** (AD-16)
**And** **⌘Z, ⇧⌘Z and ⌘S are built here, beside S4a's undo arrows** — **R-141** (owner, 2026-09-19): a ⌘-modified
binding may land with the control it drives, because it cannot collide with typing on the canvas, while every
single-key binding stays Story 5.9's, whose keyboard journey is what verifies the focus condition they carry
**And** B6's second panel control, **"Download a copy", is NOT built** — **R-140** (owner, 2026-09-19): nothing in
Inflozo reads such a file back in, so it is absent rather than greyed (UX-DR3) and the panel carries "Retry now" alone
**And** the indicator matches B6 as extended.

**FRs:** FR-D9, FR-D10. · **Frame:** `B Missing Surfaces.dc.html` B6. · **Rulings:** R-140, R-141. · **Owner test:** yes.

### Story 5.9: The keyboard map, and keyboard completeness

As a user who works from the keyboard,
I want every action reachable without a mouse,
So that the editor is usable rather than merely compliant.

**Acceptance Criteria:**

**Given** the editor
**When** I use the shortcuts
**Then** every key of FR-D11's map **whose action exists** works: **⌘D** duplicate · **Del** delete · **⌘Z /
⇧⌘Z** · **⌘S** save now · **1/2/3** device preview · **L** layers · **`.`** dark toggle · **Esc** deselect —
**and `?`, which opens the shortcuts card** (**R-147**, FR-D11's fourteenth key, drawn on S3's menu row)
**And** **the five keys whose action no story has built are ABSENT — not bound, not listed, never greyed**
(**R-145**, R-118 applied a seventh time and the first time to a key): **⌘K** arrives with the Section Picker
(5.10), **`[` `]`** with the design ring (5.11), **⇧R** with Site Remix (5.12), **P** with Preview (5.15)
and **⌘⏎** with the deploy wizard (7.18a) — so the map is complete when 7.18a ships, and each key is tested by
the story that lands it
**And** **the map is ONE TABLE naming all thirteen with the story that lands each**, from which both the key
handler and the card's rows are DERIVED — a key cannot be advertised without being bound, or bound without
being listed (standing rule 4)
**And** **every single-character shortcut is live only while the editor shell holds focus, and never while a
text field or a `contenteditable` has it** — WCAG 2.1.4, which axe-core does not detect, so it is verified by the
E2E keyboard journey (UX-DR11, UX-DR21)
**And** ⌘-modified shortcuts are unaffected by that rule
**And** **⌘Z, ⇧⌘Z and ⌘S already work when this story starts** — Story 5.8 built them with the undo arrows
(**R-141**), and this story finds those three already passing
**And** **the states added after the map carry no shortcut, deliberately** — the paginated preview, the preview
subject, the auto-generated marker and the member-state toggle are set-and-forget context, not per-edit actions
**And** **standard within-component keyboard behaviour is not a shortcut and is required**: Section Picker arrows
across the grid with `Enter` to place and **`Esc` returning focus to the invoking position**; design picker ←→
mirroring `[` `]`; every menu, popover and sheet moving focus in, trapping it, and returning it to the invoking
control (UX-DR10)
**And** the keyboard journey is the editor's first browser test in `pnpm check` (**R-146**) — driving a
**harness mount** of the real editor that answers "not found" unless `INFLOZO_HARNESS=1`, inside the CI job
`deploy` needs (R-116) — and it walks the settings panel's reset wiring — the button, the confirm and its Esc —
which only the deployed harness holds today (DW-167, closed here)
**And** the same journey runs again on the **deployed** editor with a real session at Review, because a harness
proves the wiring and never the stack (R-82, NFR-6(d))
**And** the canvas is **one tab stop between Layers and the Controls sidebar**, reachable and escapable by
keyboard, with focus landing on the canvas container rather than inside the rendered site (UX-DR9)
**And** **a drag with no keyboard equivalent is a defect** — every drag surface has one.

**FRs:** FR-D11. · **Frame:** no surface of its own — behaviour over `S4 Editor.dc.html` S4a, `D8 Editor Below 1440.dc.html` D8e, `S5 Section Picker.dc.html` S5a and `B Missing Surfaces.dc.html` B1a, each of which it must not alter. · **UX-DRs:** UX-DR9, UX-DR10, UX-DR11. · **Owner test:** yes. · **Verification:** the NFR-6(d)
keyboard-only journey, run with no pointer events.

### Story 5.10: The Section Picker

As a user adding a section,
I want to browse the library already wearing my own brand,
So that I choose what will look right rather than what looks right in someone else's screenshot.

**Acceptance Criteria:**

**Given** ⌘K or "+ Add section"
**When** the Picker opens
**Then** it is a full-screen overlay with a left category rail, search, and **live previews rendered in the
project's current Style Pack with the project's content source**
**And** Free/Pro badges are shown, and **a Free user can add any Pro section** — the canvas is open and
enforcement happens at the exits
**And** insertion lands **at the invoked position** — including from the hairline **"+"** that appears between
sections on hover (S4b, R-118), which this story builds
**And** the Picker **filters on context**: it offers only designs whose `bindingContext` and `compileTarget`
match the template being edited, so a design binding a resource the template lacks is **never presented**
**And** the **non-placeable treatments are absent from the rail entirely**
**And** a search with no matches keeps the category rail and says what was searched for (UX-DR6)
**And** previews are lazily rendered with skeletons, holding NFR-1
**And** **`⌘K` is bound HERE** — FR-D11's key lands with the action it drives and joins Story 5.9's one table and
its `?` card, and the keyboard journey grows a stop for it (**R-145**)
**And** the rail carries **no "Free only" switch** — **R-150** (owner, 2026-09-19): R-77's reasoning generalised
from Site Remix to browsing the library, so every offered design is shown and the ✦ Pro tag is the only Pro signal
**And** the header's dark control is **R-132's one button that swaps its glyph**, not S5's segmented pair — **R-151**
(owner, 2026-09-19) — flipping the same `mode` the canvas holds, in the segmented's drawn position
**And** **site-wide designs are offered here too** and land in the Site-wide group rather than at the invoked
position, because the stack order is derived; **a second one in the same category replaces the first**, as one edit;
and a site-wide design is marked on its picker card by the Kit's **`Globe`** with a hover title and the same words as
its accessible name — **never a sentence, a toast or a banner** (**R-152**, owner, 2026-09-19). Layers still carries
no glyph (R-126 stands)
**And** the grid is **four columns of a fixed row unit** *(two below 1280, and one where two would cut a card's name —
**R-203**, Story 5.22)*, a card's **span is its section's own drawn shape** — a band
spans two columns, a feed two rows — and the **`Add` is an icon in the card's footer strip**, centred between the name
and the tier badge (**R-153**, the owner's test of the deployed story, 2026-09-20): S5a's multi-column drew a header as
a sliver and its hover wash cropped the `Add` pill on any short section
**And** a design's span is **measured, never authored**, so every future category inherits the standard with nothing
to remember (R-153's standing half, his item 5)
**And** the rail leads with an **`All sections`** row carrying its own derived count, the heading beneath it reads
**`CATEGORIES`**, the meta line is the **count alone** and names no pack, and a hovered card takes a **1px coral
border and nothing else** — no wash, no shadow, no lift (**R-154**, owner, 2026-09-20)
**And** each preview is served **one design's stylesheet**, not the library's — `/canvas?design={id}`, an unknown id a
404 — so the picker's parse cost grows with the library rather than with its square (**R-155**, owner, 2026-09-20,
Question 4 option 3); the editor's own canvas still carries them all, because it may draw any section
**And** choosing a **Layers** row scrolls the canvas smoothly to that section, resting it a little below the top edge
rather than against it — a sticky section exempted, because it is in view wherever the page is — and a picker card
names its **category** in mono before the tier pill (**R-156**, owner, 2026-09-20)
**And** the canvas document carries the **published build** in its address and is served `immutable` only when it does,
so the browser may keep it; and the picker is **mounted on the first open and kept**, so a second `⌘K` draws nothing
again (**R-157**, owner, 2026-09-20, Question 5 option 1) — measured on a production build: a second visit fetches 0
bytes, and a second open costs 25 ms against 295
**And** the overlay matches S5a and S5c dark.

**FRs:** FR-D12, FR-D2 (the "+"), FR-D11 (⌘K). · **Frame:** `S5 Section Picker.dc.html` S5a · S5c · `S4 Editor.dc.html` S4b (the "+"). · **Rulings:** R-150, R-151, R-152. · **Owner test:** yes.

### Story 5.11: The design ring — navigation, shuffle, and carry / park / default

As a user browsing what a category can look like,
I want to cycle designs in place and get back exactly what I had,
So that browsing the ring is safe rather than a gamble with my own work.

**Acceptance Criteria:**

**Given** a placed section
**When** I press `[` or `]`, use the hover arrows — FR-D2's **Previous / Next design ◀ ▶**, which this story builds
(R-118) — or click a thumbnail in the sidebar's **Design** picker
**Then** the section changes design in place, and the picker **shows position — "Design 7 of 18"** — so the ring
is legible rather than endless, with `]` past the last returning to the first (UX-DR5)
**And** **"Design" is the only term** — not layout, not variation, not variant
**And** the rule is **carry, park, default**: a control present in both designs **carries** its value; one
present only in the design being left is **parked against that design so returning restores it exactly**; one
present only in the design being entered takes its **default** — **and every design remembers itself** (**R-205**, owner,
2026-09-27, Story 5.23's Question 1): leaving a design keeps ALL its settings against it, so returning by any route shows
it exactly as it was left, which is what makes R-160 true on every path
**And** **Variant Shuffle** cycles the same ring but chooses for the user, carrying content props and control
values under the same rule
**And** both are **restricted to designs sharing the instance's `bindingContext` and `compileTarget`**, and where
a category's designs differ on those the ring is **partitioned** — A29 tag vs author, A31 error vs private vs
custom page — while **A30 declares an explicit `surface` partition** (signup · signin · member home) that neither
crosses, because those surfaces differ in form markup and content model rather than render context
**And** props a design does not use are **preserved invisibly and restored if shuffled back**
**And** a design renders only as many list items as its structure fits, surplus items are preserved invisibly,
and the sidebar states the count — "8 items · 3 shown in this design" *(R-218, owner, 2026-09-28, built by Story
5.24e on 2026-10-02: the header keeps the list's range too, when the list declares both bounds — "3 items · 2 shown in
this design · 2–6" for a list of two to six; DW-212)*
**And** the change is announced politely — *"Design 8 of 18 — Image Backdrop"* (UX-DR12)
**And** **`[` and `]` are bound HERE** — FR-D11's keys land with the ring they drive and join Story 5.9's one
table and its `?` card, carrying the single-key focus condition, and the keyboard journey grows a stop for them
(**R-145**)
**And** the ring is **proved where a ring exists** — **R-158** (owner, 2026-09-20): the shipped library holds one
design per category, so no design is authored here (`packages/library/designs/` untouched, AD-35) and the samples are
**two more fixture designs** in `packages/library/fixtures/controls/`, giving a ring of three that the deployed
**Controls review** page, the keyboard harness and the unit tests all drive; in the editor itself the block reads
**"1 of 1"** beside its `Design` label, with the arrows and Shuffle **absent** (UX-DR3) until Epic 9 fills a category
**And** **Shuffle is built in BOTH places** — **R-159** (owner, 2026-09-20): S6`:140`'s **`Try a design`** card at the
foot of the panel's Design block, and a Shuffle control in the section's pill **with the ring, before the divider**,
icon-only there through `DESIGN.md:534-536`'s carve-out; both absent where the ring holds one — **AMENDED by his test
of the deployed page the same day (findings 2–4): Shuffle has ONE seat, the pill's; the `Try a design` card and the
`Cycle designs` footer are not drawn; the counter prints `1 of 3`, not `Design 1 of 3`**
**And** the picker matches B1a and shuffle matches `S6 Variant Shuffle.dc.html` — while the **on-section nav matches
S4b and S6`:67`, not B1b's ink pill** (R-159's second half): two frames agree, R-118 already put `◀ ▶` in S4b's pill
and R-125 placed it, so **S4b + S6 govern the pill and B1b governs the affordance** (the counter and arrows riding on
the section); B1b's colour, its top-left seat and its `⋯` are not built (R-126).

**FRs:** FR-D13, FR-D19, FR-D2 (◀ ▶), FR-D11 (`[` `]`). · **Frame:** `B Missing Surfaces.dc.html` B1a · B1b ·
`S4 Editor.dc.html` S4b · `S6 Variant Shuffle.dc.html`. · **UX-DRs:** UX-DR5, UX-DR12. · **Rulings:** R-158, R-159. ·
**Owner test:** yes.

### Story 5.12: Site Remix

As a user who wants a different look without redoing the work,
I want one action that re-rolls the whole canvas and keeps every word I wrote,
So that exploring costs nothing.

**Acceptance Criteria:**

**Given** a built canvas
**When** I use Site Remix
**Then** the Style Pack and/or every placed section's design is re-rolled, with **all content preserved** via
the shared per-category content model
**And** **every re-roll obeys the `bindingContext` / `compileTarget` restriction on every template Remix
touches**
**And** scoped re-roll is offered — pack only, designs only — with **single-step undo**
**And** **site-wide singletons are excluded unless explicitly included**, and the non-placeable treatments are
**never** re-rolled
**And** the section count after a re-roll is announced politely (UX-DR12)
**And** **the drawn "Keep Free designs only" tick-box is not built** — Remix always re-rolls from the whole
library, because FR-L3's exit sheet is the mechanism the product already has (UX-DR20, ruling R-77)
**And** **`⇧R` is bound HERE** — FR-D11's key lands with the action it drives (B8 draws it on the button itself,
the only surface that does) and joins Story 5.9's one table and its `?` card, carrying the single-key focus
condition (**R-145**)
**And** the surface matches B8 **as re-specified**.

**FRs:** FR-D17 (the action). · **Frame:** `B Missing Surfaces.dc.html` B8 as re-specified. · **UX-DRs:**
UX-DR20. · **Owner test:** yes.

### Story 5.13: The content-source pill and the preview subject

As a user previewing with my own site,
I want to know which post I am looking at and change it,
So that the canvas is reproducible rather than an accident of query order.

**Acceptance Criteria:**

**Given** a canvas
**When** I look at the content-source pill
**Then** it reads "Previewing with: {site} / Sample content" and is switchable when a site is linked
**And** it **also names the preview subject** — which post, page, tag or author the single-resource canvases
are rendering — with or without a linked site
**And** untouched, **the subject is the fixture**: the style-guide post on Post, the style-guide page on Page, and
a fixed Orbit Weekly tag and author on the archives — and, once Story 5.18 shows the connected site's own content, the
archives start on that site's tag and author with the most posts, a tie going to the name first in the alphabet
(**R-193**, owner, 2026-09-24)
**And** I may **override the subject** from the same picker the Data group uses, per canvas, persisted with the
project — **R-165** (owner, 2026-09-20): the picker is built now, over the bundled sample publication, and Story
5.18 swaps in the connected site's own content and rebuilds nothing
**And** this is not cosmetic: a subject **with** a feature image and one **without** produce structurally
different markup under the media guards, so an unstated subject makes the canvas non-reproducible and NFR-6(c1)'s
diffs noisy
**And** a subject that disappears from the connected site — deleted, unpublished or newly gated — **falls back to
the fixture and says so, rather than emptying the canvas**
**And** the pill matches B9 — built at **24px** rather than the drawn 27–30px, so it never covers the page card
(**R-166**, owner, 2026-09-20) — and the picker matches D5e.

**FRs:** FR-D15, FR-D22. · **Frame:** `B Missing Surfaces.dc.html` B9 · `D5 Canvas Markers and Template
Switcher.dc.html` D5e. · **Rulings:** R-165, R-166. · **Owner test:** yes.

### Story 5.14: Member-state preview, and the nudge that names what I have not looked at

As a user designing for members,
I want to see the page as each kind of visitor,
So that I never ship a logged-in state nobody has seen.

**Acceptance Criteria:**

**Given** the top-bar eye — **View as**, beside Template in S4a's centred group
**When** I switch member state
**Then** the canvas renders as **Logged out user / Free member / Paid member** — **three states**, each with **one
name** on the button, in the menu, in the panel and in the announcement (**R-170**, owner, 2026-09-21) — and Appendix B's
fourth status `comped` **previews as Paid**, differing in billing rather than access; so does Ghost 6's `gift`,
because Ghost's own `paid` is `status !== 'free'` (read in source on both majors)
**And** members-aware sections re-render accordingly — nav auth links and subscribe CTAs, through the one render
door every canvas surface paints through, the Section Picker's cards and the Design ring's tiles included
**And** **a section whose Member visibility excludes the visitor is left out of the page, exactly as that visitor
sees it** — **R-168** (owner, 2026-09-21): never ghosted, labelled or outlined on the canvas; its Layers row stays
and the panel says which visitor is being previewed
**And** **the shimmed announcement strip follows the same visitor** (`announcement_visibility`, so a bar set to
paid members only is absent while previewing as a logged out user) — built with the strip in **Story 5.21**, whose criteria
already honour the toggle — and **the paywall** is Story 5.20's surface
**And** the member object is Ghost's own — `uuid · email · name · firstname · avatar_image · subscriptions · paid ·
status`, `null` when logged out (R-4) — and **none of its identifying fields is ever printed** (R-28, AD-38): the
canvas previews the visitor's **tier**, through `data-members`
**And** **`{{#has any="@member"}}` is always false** and is never emitted as a logged-in test
**And** **gated post bodies are never previewed from the connected site** — the browser-safe Content API never
returns members-only content, so a gated body renders the **style-guide fixture** behind a "gated content — shown
with sample text" indicator, which **lands with Story 5.20**, the first canvas that draws a gated body, together
with `access` worked out per visitor (DW-128); the fidelity layers exclude gated-body equivalence (NFR-6(c3),
Story 7.34)
**And** the editor **tracks which member states each canvas has been viewed in** (`project_template_prefs`, AD-22)
**and surfaces the unchecked combinations** — a **coral dot on each unviewed state in the toggle's own menu**, and
nothing beside the toggle (**R-169**, owner, 2026-09-21, replacing S4d's "N not viewed" marker) — and **any change
to the page brings the reminder back** — **R-167** (owner,
2026-09-21): a canvas edit, undo and redo included, leaves that canvas viewed only as the visitor on screen, and a
header or footer edit does the same and empties every other canvas's record — which **never blocks**; the same
record is listed again before deploy, in **Story 7.18b's Pre-flight step**, and is what makes the owner's manual
member-state pass at each category gate reliable rather than dependent on memory
**And** the toggle matches S4a and S4d as corrected, with B9, as R-169 and R-170 amend them
**And** **a link typed with the text toolbar takes the pack's link style, never the browser's blue** — **R-173**
(owner, 2026-09-21, answering this story's Question 3): the token block gives every plain link, an `<a>` with no
class, FR-E1's `--link-color` and `--link-decoration` at zero specificity, so a design's own link rule wins, and on
a contrast, accent or image ground the link keeps that ground's words.

**FRs:** FR-D16, FR-E1 (the link style, applied). · **Frame:** `S4 Editor.dc.html` S4a · S4d · `B Missing
Surfaces.dc.html` B9. · **Rulings:** R-167, R-168, R-169, R-170, R-171, R-172, R-173. · **Owner test:** yes.

### Story 5.15: Behaviours off while designing, and the Preview toggle

As a user editing a rotator,
I want it to hold still,
So that the section stops fighting me while I work on it.

**Acceptance Criteria:**

**Given** the canvas while editing
**When** a section declares behaviour modules
**Then** **layout-affecting CSS is always live** — sticky, hover, transitions — because it changes what the
design *is*
**And** **JavaScript behaviour is suppressed unless the module is `edit-safe`** in research §7's table (the
registry's `editSafe`), and a suppressed section renders **in its resting state** — its no-JavaScript state
(FR-G7(4))
**And** **shrinking headers, scroll reveal, tabs and accordions hold still too** — **R-174** (owner, 2026-09-22),
as the table already marks them: nothing placed is hidden and nothing moves under the pointer, and Preview shows them
moving; the edit-safe ones (a countdown, a price toggle, a count-up) run always
**And** **a PAUSED chip sits on the behaviour itself, not in a status bar — only on the section pointed at or
selected, and only on a part that moves by itself** (on a timer or as the page scrolls, with nothing pressed) —
**R-175** (owner, 2026-09-22): a part that waits for a press or a submit, like a phone menu or a sign-up form, never
carries one, and the registry's `movesByItself` says which
**And** **`lightbox` is not edit-safe**: a modal opening over the canvas when I click an image to edit its caption
is the defining case
**And** the **Preview toggle hides all editing chrome and runs everything for real**, and returns — B3b's floating
bar, `Esc` or `P`; a link or a form still never leaves the canvas
**And** **`P` is bound HERE** — FR-D11's key lands with the toggle it drives and joins Story 5.9's one table and
its `?` card, carrying the single-key focus condition (**R-145**)
**And** the declaration is part of the module contract, **not a per-instance setting**
**And** the states match B3a editing and B3b preview, as R-175 amends B3a's chips shown at rest.

**FRs:** FR-D20, FR-D11 (P). · **Frame:** `B Missing Surfaces.dc.html` B3a · B3b. · **Rulings:** R-174, R-175. ·
**Owner test:** yes.

### Story 5.16: Previewing page 2

As a user designing pagination,
I want to see the second page,
So that a pagination treatment is designable at all.

**Acceptance Criteria:**

**Given** a canvas showing a paginated feed
**When** I switch to the page-2 preview
**Then** the canvas renders page 2, **deliberately a middle page carrying both a previous and a next link** —
the only state in which a numbered treatment shows its full range — which the bundled feed guarantees on Home
**And** **page 1 and page 2 are designed separately** — **R-178** (owner, 2026-09-22, clarifying R-177): page 2
starts as a copy of page 1 and follows it until the first change made on page 2, which makes the copy page 2's own;
nothing done on page 2 ever changes page 1; pages 3, 4, 5… show page 2's design. On Home page 2 is `index.hbs`, the
file Ghost serves at `/page/2/`; on a Tag or Author page the theme switches designs from page 2 on
**And** **page 2 starts as an exact copy of page 1, on Home, Tag and Author alike** — **R-179** (owner, 2026-09-22):
every section of page 1, in order, with its words and settings, after which each section of page 2 and each of its
settings is changed on its own; page 2 is stored as its own doc (Home under `index`, Tag and Author under two new
keys, a migration pushed first — R-99)
**And** **the header and footer can be changed from page 2, and change everywhere** — **R-180** (owner, 2026-09-22):
the existing site-wide prompt asks before Hide and Delete as always, and on page 2 before the first change to each
**And** page 2 is rendered with the page's own address, so the header marks what Ghost marks
**And** **where a page has no page 2, no page-2 preview is offered at all** — **R-176** (owner, 2026-09-22): a Tag or
Author page whose posts fit on one page shows no page-2 control, greyed or otherwise, because Ghost itself answers
"page not found" there; where page 2 exists it is the real one
**And** **page 2 is edited exactly as page 1 is, and stands for every page after it** — **R-177** (owner,
2026-09-22): any section of page 2's design can be picked and changed, pages 3, 4, 5… carry the change, and no page 3
or later is offered
**And** "Back to page 1" is offered
**And** the shim supplies the page-2 context and the fixture carries enough posts for Home's page 2 to exist under the
project's `posts_per_page`
**And** it carries **no keyboard shortcut**, deliberately
**And** the state matches D5d, as R-177 and R-178 amend its greyed layers (page 2's layers are its own, and all live)
and R-109 its numbered pager.

**FRs:** FR-D21. · **Frame:** `D5 Canvas Markers and Template Switcher.dc.html` D5d. · **Rulings:** R-127, R-176,
R-177, R-178, R-179, R-180, R-181 (the note under the Preview page row). · **Owner test:** yes. · **Schema phase:** yes
(R-99), for the two archive page-2 keys.

### Story 5.16a: The page number token

As a user designing a paginated page,
I want to type `{page_number}` into any text,
So that a header, a hero or any section shows the number of the page a visitor is on.

*Added straight after Story 5.16 on the owner's word — **R-184** (owner, 2026-09-22): "Its own story, straight after
this one". Its request, the same day: "I want to have a {page_number} dynamic data that I can add anywhere where I can
edit text inline. So users can add a header, hero and show the Page number there."*

**Acceptance Criteria:**

**Given** any text I can edit, inline on the canvas or in the panel
**When** I type `{page_number}` into it in any section, or press **Insert** in the `{}` menu a field of page 2's own sections carries
**Then** the canvas shows the number of the page on screen — **2 on page 2, and NOTHING on page 1** (**R-186**,
owner, 2026-09-23, reversing R-182's "page 1 shows 1")
**And** clicking into the words to change them shows the token again, so it can be seen and edited
**And** it is **the one token every text field accepts**: R-182 amends R-27's per-field lists for it alone, and every
other word in braces still prints exactly as typed
**And** **nothing adds a page number by itself** — it appears only where it was typed (R-182)
**And** it is **offered only while the canvas shows page 2, and never in a site-wide section** — the header and
footer are one object on every page, so they never offer it, on page 2 or anywhere (**R-186**, **R-187**, owner,
2026-09-23); a field with nothing to offer carries **no `{}` button at all**
**And** **the offer is restricted and the value is not**: typed by hand anywhere — the header included — it is kept
verbatim and substituted by the same one rule everywhere (R-187)
**And** on the live site each page prints its own number, so page 3, which shows page 2's design (R-177), prints 3;
and **a post, a page and the 404 page print nothing** — **R-183** (owner, 2026-09-22)
**And** the name is `{page_number}`, in `{members}`'s form: Ghost has no `{{page}}` helper, and the token never passes
through Ghost's `{{t}}` (read in source on both majors, R-182)
**And** where Ghost serves `pagination.page` to the header in `default.hbs`, **and what makes page 1 print nothing**,
are read in source and recorded on T1 and T3 before anything is emitted for them (standing rule 1, `MEASUREMENTS.md`
§49)
**And** **every placeholder is reached from one `{}` button beside the field's label** — **R-185** (owner,
2026-09-23), which **withdraws P0-1's chip row under the field** for `{page_number}`, for `{members}` and for every
placeholder added later: the button opens S4d's and D5b's own menu (R-171, `bar-menu.tsx`), each row the code over one
line of description with **Copy** and **Insert** on the right and nothing else in the card, and nothing under the field
at all — the "anything else in braces" line drawn at `P0-1:193` is withdrawn and appears nowhere (owner, 2026-09-23); a placeholder declared without its description is refused by `validate.ts`, and
`DESIGN.md` § Components carries the note he asked for.

**FRs:** FR-D4 and FR-G3 (amended by R-182), FR-D21. · **Frame:** none of its own — the placeholder menu is
extrapolated from S4d · D5b's menu anatomy as `bar-menu.tsx` builds it (R-74's rule for a surface the export does not
draw); `P0-1 Inline Text Toolbar.dc.html:174-204` is withdrawn by R-185. · **Rulings:** R-27, R-171, R-177, R-182,
R-183, R-184, R-185, R-186, R-187. · **Owner test:** yes.

### Story 5.17: The edit lock and the take-over choreography

As a user who left the project open on another machine,
I want one editing context and an honest account of what was lost,
So that two tabs never quietly overwrite each other.

**Acceptance Criteria:**

**Given** a project already open elsewhere
**When** I open it
**Then** I get **read-only mode** with a "Request editing" nudge and the banner "You are editing this site somewhere
else — you are reading along here" (UX-DR7) — **no surface names a person, because a project has one owner and team
seats are out of v1, so the other session is always another tab, browser or device of yours** (**R-189**, owner,
2026-09-23; "Or message Rosa" is withdrawn with it)
**And** on accept, the current holder **syncs its changes to the cloud, releases the lock and becomes
read-only**, and the requester gains edit rights
**And** the lock heartbeat carries the holder's **unsynced-edit count in user-perceived edits, never raw
operations** — a shuffle is one edit however many ops it costs — because this number appears verbatim in the
string that tells a user what they lost
**And** if a nudge goes unanswered the requester is told "No response; that session has X unsynced edits" and may
**take over anyway**: the lock transfers and the requester refreshes to the last synced snapshot
**And** a revived former holder becomes read-only and is told concretely what was lost — "That session had 14
unsynced edits; they were not included" — and those edits are **not recoverable**; **`unsynced` is the word in every
string, never `unsaved`** (**R-190**, owner, 2026-09-23)
**And** **the nudge timer is a no-response timer, not a decision timer: it RESTARTS from the holder's last
interaction with the popover, focus included — it does not stop** (UX-DR13 as F-079 rules it)
**And** the request is announced **assertively**, and so is the takeover notice (UX-DR12)
**And** the takeover confirm **opens with focus on the cancelling action** (UX-DR14)
**And** **Deploy and ZIP export require the lock**: from a read-only session, Ship it or Export first prompts a
take-over surfacing "X unsynced edits exist elsewhere", so a stale cloud snapshot can never silently ship
**And** the states match B5a, B5b, B5c and the fourth state D8g.

**FRs:** FR-D18. · **Frame:** `B Missing Surfaces.dc.html` B5a · B5b · B5c · `D8 Editor Below 1440.dc.html` D8g.
· **UX-DRs:** UX-DR12, UX-DR13, UX-DR14. · **Rulings:** R-189, R-190. · **Owner test:** yes.

### Story 5.18: Live content from the connected site

As a user with a real site,
I want the canvas to show my real posts,
So that I am designing against my content rather than someone else's.

**Acceptance Criteria:**

**Given** a linked site
**When** the canvas needs content
**Then** it is fetched **client-side** from the site's Content API with SWR-style caching (60 s) and silent
fallback to Orbit Weekly on network failure with a subtle indicator
**And** reads are **batched and de-duplicated per resource** across the canvas, Section Picker previews and Link
Picker search, under a per-session request ceiling
**And** the Link Picker's search reads **the linked site's own posts and pages** through those reads — Story 5.3's
picker searches the sample content until this story lands
**And** untouched, the Tag and Author canvases start on **the site's tag and author with the most posts**, a tie going
to the name first in the alphabet — **R-193** (owner, 2026-09-24), because FR-D22's fixed Orbit Weekly tag and author
are not on a real site; Post and Page still start on the style-guide article and page
**And** on HTTP 429 or repeated failure the editor falls back to Orbit Weekly **and names the cause** — because
Ghost counts every failed Content API request against the caller's network and, after 99, refuses every key from it
for at least an hour, so a refusal is never retried (MEASUREMENTS §51, both majors; the hour timed in §52), and Ghost(Pro) sits behind an
edge Inflozo does not model (UX-DR6, DW-249)
**And** the canvas reads **list and metadata fields only and never post or page body HTML**: `{{content}}`
resolves to the style-guide fixture on `post.hbs` and `page.hbs` alike
**And** where the site has fewer or zero items than a section requests, the canvas renders what exists plus an
**editor-only indicator** — "this site has 2 posts; section shows up to 6" — while compiled sections render
gracefully with fewer; and while the canvas shows the site's own content, that indicator carries a **Preview with
sample content** button — **R-194** (owner, 2026-09-24): a brand-new site's one post stays what the canvas shows, and
the full page is one press away
**And** **zero items has three distinct behaviours**: the designated main feed renders its **own declared empty
state and is never back-filled**; a secondary `{{#get}}` feed renders **nothing at all, heading and container
together**; a bound prop that is not a feed follows the media/text guards
**And** **the empty-state rule governs feeds**: items pulled from Ghost render the designed empty state, items
the user **authored** render **nothing at zero**, because an editor who has typed no steps is mid-build, not
looking at an error.

**FRs:** FR-H4. · **Frame:** `B Missing Surfaces.dc.html` B9 (the content-source pill and its fallback indicator) · `S4 Editor.dc.html` S4a. · **Rulings:** R-193, R-194. · **Owner test:** yes. · **Verification:** T1 with a real Content API key, and a forced 429
(R-82).

### Story 5.19: The Data group and the main-feed designation

As a user with a blog archive,
I want exactly one feed on the page to be the real, paginated one,
So that my archive paginates correctly and every other feed stays fixed.

**Acceptance Criteria:**

**Given** a dynamic section
**When** I open the Data group
**Then** I get Source (Latest / Featured / By tag / By author / Hand-picked posts), Count and Order — the show/hide
toggles for date, author, excerpt, reading time and tag chip sit in Content, where R-113 files what a card shows
**And** on every natively paginated template — index, custom collections, channels, and the **tag and author
archives** — **exactly one section is the designated main feed**, bound to the native paginated `posts` context
**never `{{#get}}`**, sized by the global `posts_per_page` **or by the route's own `limit:` where the template is
reached through a collection that sets one**, and the canvas reads whichever value actually applies — the
project's `posts_per_page` until routes exist; the route's own `limit:` is read by Story 7.16c, whose Story 7.16a builds routes
(DW-252; *Story 7.16 split by R-245, 2026-10-16; the post-list half moved from 7.16b to 7.16c by R-249, 2026-10-17*)
**And** all other feeds are `{{#get}}`-driven with a fixed Count that **caps at 100** and never emits
`limit="all"`
**And** **three requirements are built with the designs that need them, not here — R-195** (owner, 2026-09-25):
*"the main feed alone exposes Pagination style: Numbered / Load More / Infinite scroll"* moves to Story 10.112,
*"load-more designs are main-feed-only"* to Stories 10.58 and 10.62, and *"a design may cap its own Count below the
global and the panel states the reason"* to every category story whose designs cap a Ghost-sourced Count — each word
for word, listed in Epic 9's preamble
**And** designation has a lifecycle **owned by this epic**: the first feed placed on a paginated template
auto-designates; archives start with one from the Synthesis Defaults; a channel created in the Routes Manager is
given one at creation (Story 7.16c, through this story's rule — DW-252; *R-245, R-249*); deleting or hiding it transfers designation to
the next feed section; the user may reassign it anytime; and the editor **marks the main feed visibly**
**And** a paginated template with **zero** feed sections is allowed, and the archive case keeps its warning
because `tag.hbs` and `author.hbs` have no second file to fall through to — in the editor here, as a note at the head
of Layers on a Tag or Author page with no visible feed; at Pre-flight in Story 7.18b, and as the compiled SEO guard in
Story 7.3 (DW-253)
**And** **hand-picked order is the drawn order** — picked references are held in the order dragged and handed to
the template in that order, **never re-sorted by `published_at`** — because `filter="id:[…]"` discards the
requested order and a re-sort silently renumbers an ordinal design
**And** hand-picked has **no hard cap**: the panel **warns past 25** and lets the user proceed, worded for the
case that bites — **the budget is per page, not per section** — with the pre-deploy check warning per template
(Story 7.18b, DW-253)
**And** the Data group's `fallback` field **selects how the designed empty state renders and never what else to
show instead**
**And** **the main feed on page 2's own copy is a main feed too** (Story 5.16): page 2 starts as an exact copy of page
1, `isMainFeed` included (R-179), so the designation's lifecycle and its visible marker apply to page 2's copy as its
own section — and `duplicateSection` still copies the flag, which this story's one-feed rule settles (DW-194)
**And** the marker matches D5c, and the Data group matches P0-5.

**FRs:** FR-H2. · **Frame:** `D5 Canvas Markers and Template Switcher.dc.html` D5c · `P0-5 Populate From Panel.dc.html`. ·
**Rulings:** R-195. · **Owner test:** yes. · **Verification:** the deployed editor walk and the live-content walk on T1
and T3 (R-82). *(The step-6 stress test's finding F3 said "the main-feed designation and its Pagination control are
built here; A34's ten treatments arrive in E10". R-195 supersedes its second half: the Pagination control is built in
E10, with its designs, in Story 10.112.)*

### Story 5.20: Tier-bound surfaces and the Paywall editor

As a user running a paid newsletter,
I want my real tiers on the page and a paywall I can design,
So that the membership half of my site is designed rather than inherited.

**Acceptance Criteria:**

**Given** `{{#get "tiers"}}`-bound surfaces
**When** a site is connected
**Then** they show live tier names, prices, currency and benefits; sample tiers otherwise
**And** **tier presence never implies tier purchasability**: Ghost seeds an active `$5/mo · $50/yr` "Default
Product" at install, so **every emitted paid CTA compiles inside `{{#if @site.paid_members_enabled}}`, never
inside a tier-count check**, and every tier query filters `type:paid+visibility:public`
**And** **every member ask is gated on the site's own capability flag** — a free ask wraps in `{{#if
@site.allow_self_signup}}`, a paid ask in `{{#if @site.paid_members_enabled}}` — warned at connect and again
pre-deploy
**And** **the paywall is a template surface, not a placeable section**: its designs are selected in a standalone
**Paywall editor** with its own canvas, one design active per project, compiling to `partials/content-cta.hbs`,
and it is **absent from the Section Picker, from Layers and from Shuffle**
**And** a member ask on an ordinary canvas is an existing CTA section carrying the member-visibility control, not
a paywall
**And** the editor's **empty state is "members switched off"** (`members_signup_access` = none) — **not** "no paid
tiers", because Ghost's paywall renders on every gated post whether or not a paid tier exists, so a free
newsletter gating posts to members is exactly a site this editor serves — with two numbered steps and a Re-check
(UX-DR6); and **switching members off unlocks nothing** — Ghost still stops a post for members at the cut and still
draws its box there, and the box can sign nobody up (`post-gating.js`, read in source on both majors; **recorded by this
story's first task on T3 with Subscription access set to Nobody, MEASUREMENTS §54**) — so the screen keeps C3b's shape
and says what Ghost does (**R-198**, owner, 2026-09-26). **The recording moved one clause:** Ghost does not always stop
loading Portal — it keeps it wherever donations stay on, as a Stripe-connected site's do by default — and Portal then
answers "Memberships unavailable, contact the owner for access.", so the screen's sentence ends "…but nobody can sign
up there." and makes no claim about Portal
**And** **the warning never fires on synthesised instances**, so an untouched project is never warned about a
section its user did not place
**And** **a member's own details are never server-rendered** — no `@member.email`, name or billing detail reaches
the page; anything identifying is a hand-off to Ghost's own account panel (AD-38)
**And** **this is the first canvas that draws a gated body, so FR-D16's gated half lands here** (moved from Story 5.14,
2026-09-21): the body is always the style-guide fixture; where the visitor **View as** is previewing **may read**
the gated part, the article is whole and S4d's **"Gated content — shown with sample text"** indicator marks where that
part begins, while a visitor who may not meets exactly what Ghost sends — the preview, the cut and the box, and nothing
below it (**R-199**, owner, 2026-09-26); **`access` is worked out per
visitor** through Ghost's own `checkPostAccess` (`members/content-gating.js`), so the paywall cut, the indicator and
the reading time all follow 5.14's visitor — **DW-128**: Ghost's `{{reading_time}}` prints nothing only when the body
it withholds leaves no preview and the post's `reading_time` is 0, and otherwise prints the whole post's time (read in
source on both majors; MEASUREMENTS §41d recorded the empty case, and **this story's first task recorded both cases on
both majors — "6 min read" on a withheld post with a preview, nothing on one with none at 0, MEASUREMENTS §54**), and
the canvas prints exactly what Ghost prints; switching View as to Paid member is how the owner checks the cut disappears (`C Post Body.dc.html:1548`:
"View as stays in the chrome because switching to Paid member is the only way to check that the cut disappears")
**And** the editor matches C3a and its empty state matches C3b as corrected.

**FRs:** FR-H6, FR-D16 (the gated body). · **Frame:** `C Post Body.dc.html` C3a · C3b · `S4 Editor.dc.html` S4d's gated label. · **Rulings:** R-197, R-198, R-199. · **Owner test:** yes. · **Verification:** T1 with
members enabled and T3 with members off (R-82). · **Depends on E10:** the editor is built and tested here against
whatever paywall designs exist; **A32's twelve arrive in E10**, and the two meet at A32's own owner gate. Same
shape as §8's declared A25 → FR-Q7 dependency. *(Declared by the step-6 stress test, finding F3.)* None exists yet,
so until A32's designs arrive the screen shows the untouched paywall — **Ghost's own box** — and choosing a design is
proven on two stand-in paywalls that never ship (**R-197**, owner, 2026-09-26).

### Story 5.21: The two Ghost-surface shims on the canvas

As a user designing a header,
I want Ghost's own announcement strip on the canvas above it,
So that I am designing against the page that will actually exist.

**Acceptance Criteria:**

**Given** the connection's stored settings snapshot, refreshed daily
**When** the canvas renders
**Then** **Portal's floating subscribe button** is drawn `position: fixed` in the bottom corner, **only when the
connection says the button is enabled**, exactly where edge-rail and corner designs put their own furniture
**And** **Ghost's announcement bar** is drawn as a strip pinned to the very top of the canvas, **above everything
the theme renders**, because that is where `{{ghost_head}}` puts it — showing the real text in its real
background, **occupying real vertical space and pushing the design down rather than overlaying it**, and honouring
the member-state toggle
**And** this is what makes the stacking **visible while designing rather than discovered after deploy**, stacked
exactly as the live page stacks: whatever is in flow — an Inflozo announcement bar, a header — starts below Ghost's
strip; a sticky header sticks once the strip has scrolled away; and an element fixed at `top: 0` covers the strip
according to its z-index, as it covers Ghost's own bar at `z-index: 90` *(corrected at Story 5.21's Create: "all sit
below Ghost's strip" is true of what is in flow — a transparent-overlay header fixed or absolutely positioned at the
top covers Ghost's bar on the real site, and the canvas shows that too, because the strip is where Ghost puts it)*
**And** both render **inside** the canvas iframe where Ghost puts them, and both are **non-interactive,
excluded from Shuffle and Remix, and never compiled into anything** — and, by the owner's ruling at its review (2026-09-26, Question 2), named in Layers under **From your Ghost site** with a section row's own Hide / Show for the builder's eyes alone, a press choosing that row rather than the section beneath
**And** both are **NFR-6(c3) exclusion regions**, because Ghost's real markup is Ghost's to render
**And** the strip **disappears the moment the user clears Ghost's bar**, which is where the two-bar stack
resolves into one *(as built by Story 5.21: the editor re-reads Ghost's settings once each time it opens, so a bar
cleared in Ghost admin is gone at the next open — FR-C5)*.

**FRs:** the canvas half of FR-H5 (the contract stays E4's). · **Frame:** `S4 Editor.dc.html` S4a — the canvas the shims sit in. **S4a draws neither shim** (no frame in the export does), **so each is drawn to Ghost's own look** — Ghost's markup, stylesheet and rules, recorded on both majors (MEASUREMENTS §55): Inflozo-drawn approximations of Ghost's own markup, and NFR-6(c3) exclusion regions for exactly that reason. · **Owner test:** yes. · **Verification:** T1 with a
real announcement bar and Portal button (R-82).

### Story 5.22: The editor's responsive floor

As a user on a tablet, and as a user who zooms,
I want the editor to reflow rather than evict me,
So that zooming to read is not treated as using a phone.

**Acceptance Criteria:**

**Given** a device and a viewport
**When** I open a project
**Then** on a **phone — a touch screen whose shorter side is under 500 px, decided once as the project opens (R-201,
amending R-87's 834)** — I land on the **Small Screen Notice**, which says the
editor needs a wider screen and offers what genuinely works from a phone: **the project's deploy history with
one-tap rollback, the sites list and billing** *(one row today, Your sites; Stories 7.23c and 12.5 add theirs — R-118, R-290)*
**And** on **any other touch screen** — a tablet, whichever way it is held (R-201) — I get the editor as drawn: the Layers panel as an
icon rail, the Controls sidebar as an overlay with a scrim, **every target at least 44 px**, and one overflow
menu (UX-DR18)
**And** on a **fine pointer the floor is never met**: a 1440 display at 200% browser zoom presents roughly a
720 px viewport and **keeps the editor**, reflowing rather than redirecting — the Layers panel collapses to an
icon rail, the Controls sidebar becomes an overlay panel, and the canvas keeps its own scroll. **Every fine-pointer
window below 1280 px reflows the same way, and one at 1280 or wider keeps the full editor (R-202)**
**And** **this is browser zoom, which Inflozo does not own and may not defeat** (WCAG 1.4.4) — it is not the
canvas scale FR-D14 refuses, and the two never meet
**And** the Dashboard, Sign In, Billing, Suggestions and every marketing page stay **fully usable at 390**
**And** **the top bar's centred group never meets the right-hand cluster**. Since Story 5.14 the group holds both
Template and View as, and since Story 5.15 the cluster ends with B3a's Preview pill: measured in the keyboard harness
on 2026-09-22 it clears the group by 44px at 1280 and meets it between about 1190 and 1195px (it met it near 950px
before the pill). Below that width the cluster's controls move into the one overflow menu, as D8 draws, rather than the
two buttons shrinking or losing their labels. *(R-202: they move below 1280, with the rest of D8's rearrangement.)*
**And** **D5d's page-2 pill never meets the viewport chip** (Story 5.16). Centred 4px from the ground's top, it clears
the page card on every device by the ground's grown top padding, but with both panels open it can meet the chip, which
is pinned to the ground's corner: measured in the keyboard harness on 2026-09-22 it clears the chip by 118px at 1440,
38px at 1280 and 3px at 1210, and overlaps it by 2px at 1200 on Desktop and Tablet (at Mobile, whose chip reads
shorter, by 1px at 1190). Below that width one of the two moves, as this story's floor decides.
**And** the states match D8a at 834, D8b at 720 and D4f at 390.

**FRs:** FR-D1 (the floor). · **Frame:** `D8 Editor Below 1440.dc.html` D8a · D8b · `D4 Dashboard Sheets and
Blocks.dc.html` D4f. · **UX-DRs:** UX-DR16, UX-DR18. · **Owner test:** yes.

### Story 5.23: The play-loop gate

As the only gate on the product's central claim,
I want never-lose-content proven mechanically,
So that "you can play with this" is a tested property rather than a promise.

**Acceptance Criteria:**

**Given** the 40-section stress fixture
**When** **20 consecutive Variant Shuffles across the placed sections** are followed by **a full Site Remix
re-roll**
**Then** **every content prop and every control value that held a value before holds the same value after — zero
loss**
**And** the **round trip is asserted explicitly**: shuffle away from a design carrying a control the next design
does not declare, shuffle back, and **the parked value is restored exactly**
**And** every re-roll obeyed the `bindingContext` / `compileTarget` restriction
**And** the whole assertion runs **programmatically over the project doc — no telemetry, no human judgment**
**And** **every design remembers itself** (**R-205**, owner, 2026-09-27, Question 1): switched back to the design it
started on after the whole session — or taken round the ring with `]` — every section's settings, light and dark, are
exactly as they were left, which the gate asserts beside zero loss. *Found at this story's planning: a setting two
designs share was parked against the second when a third lacked it, so the first came back on its default — 1,435 of
12,000 sections over 300 seeds; nothing was ever deleted.* Clear dark overrides also clears what is remembered
**And** the ring's surfaces draw exactly what Story 5.11 built; only what a return shows changes.

*The 60 fps criterion that stood here moved to Story 5.23a — **R-206** (owner, 2026-09-27, Question 2): measured at this
story's planning, every design change or move repainted all 40 sections — and on to Story 5.23b with **R-208** (owner,
2026-09-27, Story 5.23a's Question 1), once the canvas fix alone was measured short of the bar.*

**FRs:** FR-D17 (the gate), FR-D19 (R-205). · **Rulings:** R-160, R-205, R-206. · **Owner test:** yes — the Controls
review page, where going round the ring now brings every setting back (R-205). · **Verification:** `pnpm check` and
`pnpm keyboard` in CI; `run-verify-controls.cjs` on production (R-82).

### Story 5.23a: The canvas redraws only what changed

As a user editing a long page,
I want a design change or a move to redraw only the section it touches,
So that the canvas answers at once however many sections the page holds.

*Added straight after Story 5.23 on the owner's word — **R-206** (owner, 2026-09-27, Story 5.23's Question 2): "Its own
story, 5.23a, straight after this one." Found at 5.23's planning on a production build of the harness with Home at 40
sections: one design change was a 492–512 ms long task at 4× CPU throttle (131–138 ms at 1×) and one move 436 ms (130
ms), because every edit repainted every section; a control change, stamped in place, was none. **Split by R-208** (owner,
2026-09-27, this story's Question 1): prototyped at its planning, the keyed canvas took one `]` to a 9–12 ms paint at 4×,
but NFR-1's trace still dropped 7.4–8.9% of vsyncs, because every change also re-renders the whole editor — so this story
ships the canvas and records the trace, and the 60 fps pass is Story 5.23b's.*

**Acceptance Criteria:**

**Given** the 40-section stress fixture on NFR-1's reference environment — **the development computer at 4× CPU
throttle** (R-206: slower per core than a current mid-tier laptop, so the harder test)
**When** a design changes (◀ ▶, `[` `]`, Shuffle or a thumbnail) or a section moves (a drag, or `⌥↑` / `⌥↓`)
**Then** **only the section it touches is redrawn** — a design change replaces one section and a move moves one — while
a change that alters every section may still repaint the page
**And** the selection, the hover, inline editing, the running behaviours and every piece of chrome behave exactly as
they do after a full repaint, and the canvas agrees node for node with a full repaint of the same doc
**And** one `⌘Z` after a Remix of several sections restores every one of them, walked on the 40-section page in the
keyboard gate (DW-215)
**And** NFR-1's 3-second trace of drag, reorder, Variant Shuffle and control changes is built as a manual script, never
a CI gate (NFR-1) — Shuffle traced on the harness's fixture ring (R-158), since every shipped ring is one design, and
frame time counted in dropped frames rather than in timestamp jitter — and run on the development computer at 4× before
and after this story, its results recorded; **the 60 fps pass is Story 5.23b's (R-208)**.

**FRs:** FR-D14 (the canvas half of the fps gate), NFR-1. · **Rulings:** R-158, R-206, R-208. · **Owner test:** none —
nothing on screen changes; the keyboard gate and the deployed editor walk hold it. · **Verification:** the keyboard gate
in CI; the trace on the development computer at 4× CPU throttle, manual-only — a CI number would be noise presented as
a gate.

### Story 5.23b: The editor's panels redraw only what changed, at 60 fps

*Added straight after Story 5.23a on the owner's word — **R-208** (owner, 2026-09-27, Story 5.23a's Question 1): "Split
it. This story ships the canvas fix, proves it, and records the 3-second test as it stands. A new Story 5.23b, straight
after, makes the panels redraw only what changed and carries the 60 fps pass. Epic 5 closes when 5.23b's test passes."
Found at 5.23a's planning, with the keyed canvas prototyped at 4×: the trace still dropped 7.4–8.9% of vsyncs with long
tasks of 50–88 ms, because every change re-renders the whole editor — React's reconciliation about 53 ms, `EditorShell`'s
own render 9–15 ms, the chrome's placement loops forcing layout — and a session's first hover is one 193 ms task. Planned
from its own measurement, on 5.23a's trace script.*

As a user editing a long page,
I want a change to redraw only the parts of the editor it touches,
So that the editor stays smooth however many sections the page holds.

**Acceptance Criteria:**

**Given** the 40-section stress fixture on NFR-1's reference environment — the development computer at 4× CPU throttle
(R-206)
**When** a design changes, a section moves, a section is hovered or selected, or a control changes
**Then** the Layers list, the Controls panel, the rail and the canvas chrome re-render only what the change touched
**And** the full editing loop on the five pilot sections holds **60 fps**: p95 frame time ≤ 16.7 ms with
**no long task over 50 ms** across a 3-second trace of drag, reorder, Variant Shuffle and control changes, run by Story
5.23a's trace script — Shuffle traced on the harness's fixture ring (R-158), frame time counted in dropped frames rather
than in timestamp jitter
**And** **the canvas comes first** (**R-210**, owner, 2026-09-28, Question 1): every change to a section — a new design,
a move, hide or show, duplicate, delete, add, Remix, undo and redo — paints the canvas at once and the panels a frame
later, while a control change still shows in its own frame (FR-F4); a press on the settings panel in that frame is
ignored rather than applied to the design just replaced, and a check on every push proves no edit is lost
**And** nothing on screen changes: every keyboard journey and the deployed editor walk pass — a check that reads a panel in
the instant after a section operation waits for it to settle, and none checks anything different (R-210)
**And** the trace is a manual script, never a CI gate (NFR-1); Story 15.4 still runs the release gate.

*Found at this story's planning (2026-09-28): redrawing only what changed took the trace to about 4–5% of refreshes
dropped, but a design change's one task stayed 0.051–0.064 s at 4× while the panels updated with the canvas, and none
over 0.050 s once they followed a frame later — hence R-210. The session's first selection, a 0.25 s task at 4× outside
the warm trace, went to Story 5.24 as DW-290 — Story 5.24e's since R-211.*

**FRs:** FR-D14 (the fps gate), NFR-1. · **Rulings:** R-158, R-206, R-208, R-210. · **Owner test:** none — nothing on screen
changes; the trace, the keyboard gate and the deployed editor walk hold it. · **Verification:** the development computer
at 4× CPU throttle, manual-only — a CI number would be noise presented as a gate.

### Story 5.24a: The sweep: the ledger and the plan

*Added 2026-09-27 by the owner — **R-207** (Story 5.23's Question 3, option 1, widened): "A sweep story, 5.24, like 3.9
at the end of Epic 3 … It runs after 5.23a. — Do a complete sweep across all deferred items and close whatever we can
now." Since **R-208** put Story 5.23b straight after 5.23a, it runs after 5.23b. **R-211** (owner, 2026-09-28, 5.24's
Create, Question 1): "Five stories, one after another, each about the size of 3.9" — this is the first; 5.24b, 5.24c,
5.24d and 5.24e follow in that order. The triage of every open entry, derived at 5.24's Create, is in this story's spec
(§ The triage), and each later story's Create re-derives its own group from the ledger.*

As the owner watching a ledger that has only ever grown,
I want every entry to have a living owner and the plan to carry what its later stories must build,
So that the list left open is only what genuinely waits, and no entry can be orphaned again.

**Acceptance Criteria:**

**Given** the deferred-work ledger after Story 5.23b
**When** every open entry is triaged — in every epic, not only Epic 5's
**Then** each one is closed with its evidence where it is already fixed, owned by the one of Stories 5.24b–e that closes
it, closed on the owner's ruling, or re-homed to one named later story whose acceptance criteria gain it word for word
with its DW id — and **no entry is deleted or renumbered**
**And** the gate refuses an open entry whose only owners are finished stories, or whose living owner's text never names
it
**And** each category's first story in Epics 9 and 10 builds the two [Free] designs the owner picked (**R-212**, R-17 as
amended); FR-G2, the tiering note and the inventory say so; the untouched post and page body, comments and author
archive header use free picks; and a check keeps the plan from drifting from the picks
**And** every category's owner-gate story and PRD §4 include the member-state pass (**R-222**)
**And** the rules the ledger holds are written where they govern, and the plan's own checks the ledger names exist — every
roster design named in a story, the library stories' module lines, the documentation date stamp, the commit-msg guard,
the catalog's history — each with a control that fails when it is reverted
**And** the documentation gate is green.

**FRs:** none new. · **Frame:** none — no screen. · **Rulings:** R-207, R-211, R-212, R-219, R-220, R-221, R-222. ·
**Owner test:** none — no screen. · **Verification:** `python3 tools/doc-audit.py --check` and the story board's
self-check, with each new check's control; CI's `check` job on a day's first push (DW-132).

### Story 5.24b: The sweep: accounts, sites and connections

*R-211's second story, after 5.24a: Group B of 5.24a's triage — DW-14, 25, 27, 29, 32, 40, 41, 47, 50, 52, 55, 57, 58,
59, 65, 67, 71, 74, 77, 81, 82, 83, 84, 85, 86, 90, 91, 92, 271 and 272. DW-40 (**R-223**) gives it a Schema phase, pushed
first and on its own (R-99) — and DW-293, found at this story's Create, rides in it: a signed-in user could still create
a site record straight through the database, skipping connect.*

As a customer signing in and connecting my Ghost sites,
I want the small faults in sign-in, Projects, Sites and connect fixed,
So that each screen says what is true and nothing I do is lost or misreported.

**Acceptance Criteria:**

**Given** Group B of the sweep's triage, re-derived from the ledger at this story's Create
**When** each entry is built
**Then** it is closed by a change that makes its claim false, with a control that fails when the change is reverted
(standing rule 2)
**And** a search that finds nothing offers **Clear search**, and closing a window over a searched Sites list keeps the
search
**And** an address with a path whose root holds no Ghost is refused with *"Inflozo connects a Ghost site at the root of
its address — /blog isn't supported yet."* (**R-219**), while the address of a page on a site at the root still
connects — the root is asked first, before the plan's limit (**R-226**)
**And** the app checks the database's certificate (DW-50), from the file the owner downloads
**And** the database itself refuses a ticket whose sign-in session has ended, on every read and write (**R-223**,
DW-40) — its migration pushed first, alone (R-99), a save and a lock check-in timed before and after on production
**And** every touched surface matches its frame, with zero axe violations at 1440, 834 and 390
**And** the owner tests it on the deployed site (R-80), and `pnpm check`, the RLS gate and the documentation gate are
green.

**FRs:** none new. · **Frame:** `S3 Dashboard.dc.html` S3a · `S11 Sites.dc.html` S11a · `S11e Manage Keys Popup.dc.html`
· `S2 Onboarding.dc.html` S2c and S2b·2 (R-74). · **Rulings:** R-207, R-211, R-219, R-223, R-226. · **Owner test:** yes. ·
**Verification:** `app.inflozo.com`, Supabase, T1, public DNS and the GitHub API, read-only where the entry says (R-82).

### Story 5.24c: The sweep: the section runtime, the library and the recordings

*R-211's third story, after 5.24b: Group C of 5.24a's triage — DW-4, 96, 99, 103, 104, 113, 125, 127, 129, 147, 159,
161, 168, 171, 186, 196, 213, 224, 228, 237 and 288. At this story's Create (2026-09-29) DW-224's post-body half moved to
Story 6.1, and so did DW-196 on the owner's ruling (Question 3: keep `darkCapabilities`, and give it a job later); two
findings went to the stories that own them: DW-296 to Story 7.35, DW-297 to Story 7.18 (7.18b since R-259).*

As the builder of every design still to come,
I want the runtime, the validator and the test-site recordings to refuse what they should and record what is real,
So that Epics 9 and 10 build on rules that hold.

**Acceptance Criteria:**

**Given** Group C of the sweep's triage, re-derived from the ledger at this story's Create
**When** each entry is built
**Then** it is closed by a change that makes its claim false, with a control that fails when the change is reverted
**And** every write to T1 or T3 follows `tools/probe/RESET-PROTOCOL.md`: the owner sees the list before test content is
added or a leftover probe theme deleted (5.24's Question 14, ruled yes to all three)
**And** a render-matrix re-baseline waits for the owner's approval (R-116)
**And** `pnpm check`, the stress theme's gscan (0 errors, 0 warnings on both majors) and the documentation gate are
green.

**FRs:** none new. · **Frame:** none — no screen. · **Rulings:** R-207, R-211. · **Owner test:** none — no screen. ·
**Verification:** T1 and T3 through the recorders, under the reset protocol (R-82); the render matrix's container.

### Story 5.24d: The sweep: the checks and the walks

*R-211's fourth story, after 5.24c: Group D of 5.24a's triage — DW-117, 162, 174, 182, 183, 201, 204, 208, 211, 216,
219, 220, 222, 236, 245, 246, 251, 257, 269, 279, 284, 285, 287 and 291 — and DW-292, found after the triage on
5.24a's second Dev push: a keyboard-gate stop that counted a redraw on CI it never counts locally — and DW-294, found at
5.24b's Create: the gate's "private is not exposed" assertion reads a setting that is empty wherever it runs — and
DW-295, found at 5.24b's Dev: under `next dev` the connect wizard never leaves "Connecting…", because StrictMode leaves
its `alive` ref false.*

As the owner relying on the automatic checks,
I want the flaky walks steadied and the missing checks built,
So that a red check means a real fault and a green one means the thing works.

**Acceptance Criteria:**

**Given** Group D of the sweep's triage, re-derived from the ledger at this story's Create
**When** each entry is built
**Then** each flaky step waits for the condition it means, and each missing check exists with a control that fails when
the thing it protects is reverted
**And** the app's fonts are served from Inflozo itself (DW-246) and every screen is unchanged — held by a screenshot
comparison, not by eye
**And** the test-site tooling found wanting at Story 5.24c's review is put right: the seeder's dead image address
(DW-298), the inventory's three unexplained T3 changes written down (DW-299), and `record-cards.py` voiding a run whose
owned rows are no longer the ones it designed (DW-301)
**And** `pnpm check`, `pnpm keyboard` and the deployed walks pass.

**FRs:** none new. · **Frame:** none — nothing on screen changes. · **Rulings:** R-207, R-211. · **Owner test:** none. ·
**Verification:** the deployed walks on `app.inflozo.com`, Vercel's deployment logs (DW-204), CI's `check` job (DW-269).

### Story 5.24e: The sweep: the editor

*R-211's fifth and last story, after 5.24d: Group E of 5.24a's triage — DW-102, 181, 187, 188, 189, 198, 199, 202, 203,
205, 207, 212, 223, 225, 226, 229, 235, 240, 241, 242, 243, 244, 248, 250, 256, 258, 259, 270, 273, 274, 275, 277, 278,
280, 281, 282, 283 and 290.*

As a user building a page,
I want the editor's small faults fixed,
So that it shows what is true and keeps what I did.

**Acceptance Criteria:**

**Given** Group E of the sweep's triage, re-derived from the ledger at this story's Create
**When** each entry is built
**Then** it is closed by a change that makes its claim false, with a control that fails when the change is reverted
**And** the owner's rulings of 2026-09-28 are built: the signed-out save state (**R-213**); the browser's copy erased at
sign-out after sending what is owed (**R-214**); Ghost's floating Subscribe button assumed off when unreadable, and a
Ghost surface listed in Layers only when the site shows it (**R-215**); a sign-up section's settings saying when the site
cannot take its sign-up (**R-216**); a Layers row's pointer outlining its section, and only a click bringing it into
view (**R-217**);
a capped list's header keeping its range (**R-218**)
**And** the editor's binding offer on an unlinked project is decided — today `offerBindings` reads "no version" as the
oldest Ghost and withholds every helper that arrived after 5.0 (DW-300, Story 5.24c's review) *(Story 5.24e's Dev,
2026-10-02: FR-H7 decides it — with no version the offer is the floor's. The premise was wrong about helpers: a bare
helper is never offered at any version; what "no version" withholds is the `@site.*` and scope keys carrying a
`since`.)*
**And** the two checks Story 5.24d's review found missing are built: the schemas the data API exposes are read by an
automatic gate, not only by hand (DW-302), and the connect wizard connecting under `next dev` is held by a keyboard-gate
stop (DW-303)
**And** every touched surface matches its frame, with zero axe violations at 1440, 834 and 390
**And** the owner tests it on the deployed site (R-80), and `pnpm check`, `pnpm keyboard` and the deployed walks pass.

**FRs:** FR-D10, FR-C2, FR-H6 and FR-D13, amended by R-213, R-215, R-216 and R-218. · **Frame:** `S4 Editor.dc.html`
S4a–c · `D8 Editor Below 1440.dc.html` · B7 · `S5 Section Picker.dc.html` S5a · B6 · B5a–c · B9 and D5e · `C Post
Body.dc.html` C3a and C4 · `P0-1 Inline Text Toolbar.dc.html` · P0-3 (R-74). · **Rulings:** R-207, R-211, R-213–R-218. ·
**Owner test:** yes. · **Verification:** the editor, lock and live-content walks on `app.inflozo.com`, T1 and T3,
Supabase (R-82).

*Exit:* the play-loop gate green (Story 5.23), and the full editing loop on the five pilot sections at 60 fps on NFR-1's
reference environment and fixture (Stories 5.23a and 5.23b, R-206, R-208).

---

## Epic 6: Style Packs

A user changes the whole look of their site in one click, edits any token per mode with contrast checked live,
and gets a hand-paired dark palette they never had to author.

### Story 6.1: The token engine — computed or authored, and nothing in between

As a pack author,
I want to be asked only for the decisions that are genuinely judgement,
So that twelve packs cannot disagree about a value none of them chose.

**Acceptance Criteria:**

**Given** the token set
**When** a pack is authored
**Then** **every token is either COMPUTED or AUTHORED and Appendix D says which per row** — there is no third
state, and a new token enters Appendix D marked one or the other
**And** values that **follow** from colours the pack already declares — on-contrast text, dark elevation, scrim
strength defaults, tabular figures, pill radius defaults, drop-cap ratio — are **computed by the token system and
never asked for**
**And** the author is asked only for the handful that are genuine judgement, such as scrim strength and pill
radius — two or three real decisions per pack rather than twelve
**And** the token set per pack is colours × 2 modes (background, surface, text, muted text, border, accent,
on-accent), heading and body font from the curated pool, radius scale (Sharp/Soft/Round), spacing density
(Compact/Comfortable/Airy — **a pack-level token, distinct from the per-section Vertical spacing scale**), site
width (Narrow/Normal/Wide) and gutters (**Tight/Normal/Loose — its own scale, deliberately not the Vertical
spacing labels**), button style, shadow level and link style — each step's values ruled in R-230 (owner, 2026-10-03)
**And** **every pack's token block carries R-173's link rule** (Story 5.14): a plain link, an `<a>` with no class,
reads the pack's `--link-color` and `--link-decoration` at zero specificity, and keeps its ground's words on a
contrast, accent or image ground. A pack emitted through `referenceTokensCss()` carries it already; one written any
other way must carry it too. **The first theme that ships the token block proves it on T1 and T3**, on both majors
**And** before the first theme ships the token block, **the owner rules (R-83) whether R-173's link look also reaches
the links inside a post's body** — the unscoped `:where(a:not([class]), a[class=""])` restyles every plain link
`{{content}}` prints, those on a coloured Koenig card included, while R-173 speaks only of a link typed into a section's
text — and the ruling is built and proved on T1 and T3 with the rest (DW-224); **ruled R-229 (owner, 2026-10-03): it does** — one link look on the whole site
**And** **`darkCapabilities` is given its job here**: every design declares it and nothing reads it, and the owner kept it
(Story 5.24c's Question 3, 2026-09-29: *"Keep it, and give it a job later"*), so this story decides what it says about
a design and builds the reader that holds each declaration true — a validated vocabulary, whose words the PRD already
has in FR-F7's per-control dark overrides and FR-D7's per-mode swaps; until then it is a field nothing can falsify
(DW-196)
**And** sections span the site width by default and stay responsive within it.
**And** the reference set takes the frames' page geometry as Normal — content 1,296 px, side margins 72 · 40 · 20 px at 1440 · 834 · 390 — with the margin its own Appendix D row beside the 24 px gutter, and the pilots re-baselined (DW-155).

**FRs:** FR-E1. · **Owner test:** none (the engine).

### Story 6.2: The twelve presets and the font pool

As a user choosing a look,
I want twelve finished packs, each already dark-ready,
So that dark mode is prepaid rather than a project.

**Acceptance Criteria:**

**Given** the pack roster
**When** I browse it
**Then** **12 curated presets** ship, each with **hand-tuned paired light + dark palettes**
**And** the font pairing pool is the curated **30 Google Fonts pairings enumerated in Appendix D**, each
declaring its two families, the weights shipped, and **whether it ships as a variable or a static face** —
because all three determine `@font-face` emission and bundle size
**And** fonts are **self-hosted in generated themes at compile**, and generated themes make **no third-party font
requests**
**And** the roster matches S7a.
**And** each preset's palette is authored into Appendix D and read from there alone: the export's kit PACKS and the Calibration Set's S7a swatches are calibration only and disagree on Tangerine's and Ink's accents, and Appendix D's Ink ('B/W + one red') is neither — 'matches S7a' means the roster's names, order and layout, and where a drawing and Appendix D disagree on an accent the owner rules before the preset ships (R-83, DW-11); **ruled R-231 (owner, 2026-10-03): the plan wins** — Ink is black and white with one red, Tangerine takes the roster's `#E8450A`.
**And** `apps/web/lib/style-pack.ts`'s `PRESETS` (Paper alone, read off D4a's pack cell) is regenerated from the authored Appendix D palettes, so the dashboard card's placeholder and D4a's pack cells paint from the values the canvas does (DW-15).
**And** three of the twelve, picked by the owner (R-83), become the render matrix's reference packs — the only pack files `tools/matrix/cases.mjs` reads — re-baselined as NFR-6(a)'s mass rebaseline (DW-169); **ruled R-234 (owner, 2026-10-03): Paper, Mono and Neon**.
**And** before the presets ship, the owner rules (R-83) the four disagreements Story 6.1's Create found: S7a's pack names are placeholders by its own caption, so whether "matches S7a" means the layout alone (DW-309); Appendix D's faces for Paper and Ink are not the export's (DW-311); D19's and D22's two files cannot carry their headings' weights (DW-312); and every pairing must render in the matrix before launch while the matrix photographs three packs (DW-313) (from Story 6.1's Create, 2026-10-03); **ruled (owner, 2026-10-03)**: Appendix D's names, order and faces, S7a's layout (R-231); D19's and D22's body files widen to their headings' weights (R-232); one specimen photograph per pairing (R-233).
**And** one pack the render matrix draws sits off Paper's step on buttons and on gutters, so the pilots' `--button-text` and `--space-gutter` are seen, and every design that draws a `--button-fill` button on a contrast ground answers it there — an Outline label is otherwise the band's own colour (DW-317, from Story 6.1's Review, 2026-10-03).

**FRs:** FR-E2 (the presets). · **Frame:** `S7 Style Packs.dc.html` S7a. · **Owner test:** yes.

### Story 6.3: The pack-switcher moment

As a user trying looks on,
I want the whole canvas to restyle in front of me,
So that choosing feels like a decision rather than a page load.

**Acceptance Criteria:**

**Given** a built canvas
**When** I switch Style Pack
**Then** the entire canvas restyles live in a **≤ 300 ms crossfade** — a designed moment
**And** the new pack is announced politely (UX-DR12)
**And** under `prefers-reduced-motion` the crossfade becomes an **instant state change, never a removed
affordance** (UX-DR15)
**And** the mid-switch state matches S7b.
**And** Site Remix's pack re-roll returns — "Re-roll what — Style Pack · Designs · Both", with single-step undo — which Story 5.12 left absent while Paper was the only pack (FR-D17, DW-314, from Story 6.1's Create, 2026-10-03).
**And** a pack can be chosen wherever Story 6.2 shows the twelve without a choice: the New project window offers them as D4a draws its Style Pack row, and a project starts in the pack chosen there; and the Style Pack card and roster are reachable on a tablet and in any window below 1280, where Story 5.22's Controls overlay opens only for a selection (DW-322, from Story 6.2's Create, 2026-10-03).
**And** the card, the roster and `/pilots`' Pack menu are shown, by a check, to follow a stored pack that is not Paper, and the app's pages carry no more of the font pool's record than they draw from (DW-325, DW-323, from Story 6.2's Review, 2026-10-03).
**And** a pack change is an edit — one journal entry and one ⌘Z, saved with the docs by `sync_project_doc` in the same transaction — so the story opens with a Schema phase (FR-D9, `addendum.md` §AD1, R-99; from Story 6.3's Create, 2026-10-04).

**FRs:** FR-E2 (the moment). · **Frame:** `S7 Style Packs.dc.html` S7b. · **Owner test:** yes.

### Story 6.4: Editing tokens, per mode, with contrast checked live

As a user with a brand of my own,
I want to change any token and be warned before I break contrast,
So that I keep control and still get told when I am about to make something unreadable.

**Acceptance Criteria:**

**Given** the active pack
**When** I edit a token
**Then** **every token is user-editable per project**, with the colour pickers and the font pairing list living
**here and only here**
**And** per-mode palette editing is available
**And** token edits run a **live AA contrast check on token pairings and warn on failures — a warning, never a
block** — and responsibility transfers to the user at that point, which is what makes the transfer fair
**And** **custom packs are deliberately per-project**: there is no account-level custom pack library in v1, and
duplicating a project is how a look is carried forward
**And** the editor and creation states match S7c and S7d.
**And** the panel's words are FR-E1's, one name per thing (R-170): S7a says Standard and Spacious where FR-E1 says Normal and Airy, has no Pill, gutter, shadow or link-style row, and S7c names on-accent "Contrast"; the missing rows are drawn in the Claude Design project before they are built (R-74, DW-310, from Story 6.1's Create, 2026-10-03); **ruled R-236 (owner, 2026-10-04): not drawn, this once** — every part no frame draws is built from the drawings that exist (S7a, S7c, S7d, the Editor Sidebar Kit, P0-0 and D8) exactly, checked by computed style and side by side; **ruled R-237 (owner, 2026-10-04): Base everywhere** — the page's own colour is "Base" in the pack editor, as in a section's Background setting.
**And** the pairing specimens photograph each role at the ends of its declared weights, a bold italic and a heading's latin-ext letters, each photograph is shown to be drawn from the pool's own file, and a `--button-fill` button is photographed on a contrast ground under an Outline pack — behind the owner's sampled review (DW-324, from Story 6.2's Review, 2026-10-03).
**And** a project's own packs — its edits to a preset and the packs it makes — are one edit per gesture, saved with the docs by `sync_project_doc` in the same transaction, so the story opens with a Schema phase (FR-D9, `addendum.md` §AD1, R-99; from Story 6.4's Create, 2026-10-04).

**FRs:** FR-E3. · **Frame:** `S7 Style Packs.dc.html` S7c · S7d. · **Owner test:** yes.

### Story 6.5: Mode resolution — three inputs, one precedence, one file

As every generated theme,
I want exactly one place that decides light or dark,
So that a pack change or a mode change can never break a layout.

**Acceptance Criteria:**

**Given** the compiled theme
**When** the mode is resolved
**Then** tokens compile to CSS custom properties — **light values on `:root`, dark values under one declared
list of mode conditions — and nothing else in the theme selects on mode at all**
**And** the precedence is normative: **the site owner's pinned setting wins; on Auto, the visitor's explicit choice;
then the system preference** — **R-239** (owner, 2026-10-05, this story's Question 1): a choice a visitor saved under
Auto waits, kept, while the site is pinned, and applies again once it is back on Auto *(Story 6.5's Dev: built as
`MODE_SELECTORS` in `tokens.ts`, the one place the precedence is written; the dark map written twice from it)*
**And** **system preference is `@media (prefers-color-scheme: dark)`, pure CSS, so it works with JavaScript
disabled** — this is what `color_scheme: Auto` means, and Auto is not a third palette but the absence of a pin
**And** **the owner's pin is server-rendered as a body class** (`scheme-light` / `scheme-dark`), because that is
the one mode signal present in the HTML Ghost sends, and it composes with `{{body_class}}`
**And** **the visitor's override is `[data-mode]`**, set by the `mode-toggle` module and persisted for them, and read only on Auto
**And** the two markers are **layers, not rivals** — both resolve into the **same token block**
**And** **sections consume tokens exclusively**: no section stylesheet ever selects on `prefers-color-scheme`, on
a scheme class or on `data-mode`
**And** a dark override resolves to a token, and exactly one file selects on mode (AD-30).
**And** a section's own dark override reaches a visitor as a per-instance custom property emitted into the token block, AD-30 amended to name that expression before Epic 9 authors stylesheets against it (DW-195).
**And** AD-30's title ("exactly one file selects on mode") and its rule (the token block and the base stylesheet) are made to say the same thing, and what a visitor's choice saved under Auto does once the owner pins the site is stated and built (DW-316, from Story 6.1's Create, 2026-10-03).
**And** the T1/T3 recording reads dark through each switch ALONE — the system preference with no `data-mode`, and `data-mode="dark"` on a light system — because Story 6.1's recording set both at once (DW-318, from its Review, 2026-10-03).
**And** before Dev the owner rules (R-83) what a visitor's choice saved under Auto does once the site is pinned, where FR-E4's written order and R-34 disagree (Question 1) — **ruled R-239 (owner, 2026-10-05): the pin wins; the saved choice waits, kept, and applies again once the site is back on Auto**; a design states each value of a mode-scoped control as custom properties on its root, refused otherwise by the validator, which is how a dark override reaches a visitor; and `/pilots`, which saves a dark override and never draws it, draws it (from Story 6.5's Create, 2026-10-05).

**FRs:** FR-E4. · **Owner test:** none (a theme mechanism, visible through 6.3). · **Verification:** on the
canvas in all three states, plus a unit assertion over the emitted token block — **not on T1/T3, because the
compiler is E7's and does not exist yet.** The on-Ghost confirmation of all three states lands at the **E4/E7
joint gate (Story 7.35)** *(confirmed there, 2026-12-08, MEASUREMENTS §97)*, which is where a compiled theme first reaches a real Ghost. *(Corrected by the step-6
stress test, finding F1: this line originally named T1 and T3, which E6 cannot reach.)*

### Story 6.6: Auto-branding seeds the pack

As a user who just took my brand from my site,
I want it to land in the pack,
So that the two features are one action rather than two.

**Acceptance Criteria:**

**Given** auto-branding has run
**When** the "Use your brand" card is accepted
**Then** the **accent colour is seeded into the active pack** — the light accent exactly, the dark one lightened only where it would be hard to read (R-241), each on-accent made readable — and the logo stays Ghost's, copied nowhere (R-240) *(Story 6.6's Create amended "accent colour and logo" on the owner's ruling)*
**And** the Style panel shows the seeded values as ordinary editable tokens afterwards
**And** the flow is re-runnable later from the Style panel *(Story 6.6's Dev, 2026-10-05: built — the Style Pack list's "From your site" row, one edit ⌘Z undoes, greyed reading along; S4a's card draws the site's colour as its sixth dot)*.
**And** S2c's project chooser is drawn in the Claude Design project from S2c before this story builds on it (R-74), and its fieldset takes the scroll bound that frame draws (DW-70); **ruled R-242 (owner, 2026-10-05): not drawn** — the chooser at scale and the "From your site" row are designed from the drawings nearest them, matched value for value and approved by the owner side by side in Dev.
**And** "Use your brand" writes by key, never the whole object read earlier, so a pack saved by the editor at the same moment survives it (DW-327, from Story 6.4's Review, 2026-10-04). *(Story 6.6's Create, 2026-10-05: planned with no `brand` write at all — once the accent is in the pack nothing reads it, and `placeholderFor`'s override goes — and the seeded pack written through `sync_project_doc`'s compare-and-set, re-read on a stale base; so no migration and no Schema phase. Story 6.6's Dev: built as planned — at most three tries on a stale base, then S2c's failed line; S2c's chooser scrolls inside the rail from tablet up, DW-70.)*
**And** before Dev the owner rules (R-83) three things: whether the logo is copied into the pack at all, where FR-E5 says it is and D6a and B17 draw it as Ghost's, read-only (Question 1); which colour dark mode wears once the site's accent is in (Question 2); and whether the two parts no frame draws — S2c's chooser at scale and the Style Pack list's "From your site" row — are drawn first from the prompt in the spec (Question 3). S4a's sixth dot, the site's colour, lands here too (from Story 6.6's Create, 2026-10-05). **Ruled (owner, 2026-10-05):** the logo stays Ghost's and nothing about it is copied (R-240); dark mode wears the site's colour, lightened only where it would be hard to read (R-241); the two parts are designed from the nearest drawings, with no Claude Design pass (R-242).

**FRs:** FR-E5. · **Frame:** `S2 Onboarding.dc.html` S2c · `S7 Style Packs.dc.html` S7c · `S4 Editor.dc.html` S4a (the sixth dot). · **Owner test:** yes.

*Exit:* live restyle < 300 ms; all 12 packs verified across the five pilot sections in both modes.

---

## Epic 7: Compiler, Deploy & Routes

A user ships: the project becomes a real, hand-editable Ghost theme that passes gscan 0/0, uploads to their own
site, activates, and can be rolled back — with their previous theme archived first, drift caught before it is
overwritten, routes uploaded automatically, and every theme setting and translation they configured emitted.

> **The first-deploy credential step is E7's** — the Staff Access Token request, its decline path, and all three
> graceful degradations behind it, because each is a deploy-time surface and none exists at connect.
> **The always-reference mechanism is E7's** — every compile emits all three dark built-ins with their fallback
> chains, in every project, which is what keeps `GS100` unreachable.
> **The E4/E7 joint compile gate is this epic's closing story (7.35).** *(Story 7.1's Create, 2026-10-05: this line
> named 7.33, which is compile CI.)*
>
> **Moved from Story 7.2 by its Question 1 (owner, 2026-10-06), word for word, so none is missed.** `GS100` is an error
> on both gscans for a `config.custom` key that no template reads (executed on 4.49.7 and 6.4.2), so Story 7.2 emits no
> `custom`, and its criterion — *"`custom` carries the three dark built-ins **on every project** plus any user-defined
> settings, cap-enforced."* — is built where the lines that read each setting are:
>
> 1. the user-defined settings, cap-enforced — **Story 7.10**, with the `{{@custom.*}}` a promotion emits;
> 2. the three dark built-ins on every project — **Story 7.11**, with the fallback logic that references them.
>
> **Moved from Story 7.4 by its two questions (owner, 2026-10-08), word for word, so none is missed (R-195).**
>
> 1. the pictures — `assets/images/`, content-hashed, each the 400 / 800 / 1600 px + original rendition set — the
>    theme-size budget with its probe of the upload limits and its Pre-flight message, the inline icons' share of that
>    budget (DW-108's budget half), the frame `S8 Deploy.dc.html` S8b and the over-budget message's hand test —
>    **Story 7.29** (Question 1): no picture of the customer's can sit in a section until Epic 8, and Pre-flight is 7.18a's;
> 2. the whole face for a language outside `latin` and `latin-ext`, and its coverage check — **Story 7.12**
>    (Question 2), where the language is chosen.
>
> **Moved from Story 7.6 at its Dev (2026-10-08), word for word, so none is missed (R-195).**
>
> 1. FR-J5's `srcset` "from the rendition set for bundled assets" — **Story 7.29**, with the pictures Story 7.4's
>    Question 1 moved there; a picture Ghost hosts takes `image_sizes` with `format="webp"` from Story 7.6 on;
> 2. a typed text the customer empties is hidden, on the canvas and in the theme alike — **Story 7.18a** (Question 2,
>    ruled at Dev, DW-349): the compiler's first product caller, and a change to the editor that needs a hand test.
>
> **Given owners by Story 7.5's Create (2026-10-08), so none is missed (R-195).**
>
> 1. §7.4's README install steps, the Style Pack and font pairing in use, and where to re-import — **Story 7.26**
>    (DW-346); Story 7.5 writes the README's Scripts section, 7.17 its routes step and 7.28 its credit;
> 2. the canvas drawing the JavaScript branch of a module with no file yet, where the theme ships it at rest —
>    **Story 7.34** (DW-347, done 2026-12-08); Story 9.1's `nav-drawer` file ends A1 #1's case.
>
> **Moved from Story 7.7 by its Question 2 (owner, 2026-10-09), word for word, so none is missed (R-195).**
>
> 1. "the Pre-flight step matches S8b as extended", with the frame `S8 Deploy.dc.html` S8b — **Story 7.18a**, which
>    builds Pre-flight and the server step that compiles and gates a real project;
> 2. the card's owner test, the hand test of the gscan check's rows — **Story 7.18a**, whose own owner test covers it.
>
> **Given owners by Story 7.7's Create (2026-10-09), so none is missed (R-195).**
>
> 1. Ghost's raw `500` when two uploads of one theme name collide (`EEXIST … mkdir '/var/…'`), mapped to AD-24's own
>    sentence and never passed through — **Story 7.18a**, with the upload;
> 2. carrying both pinned checkers inside the deploy function, proved on Vercel — **Story 7.18a**;
> 3. `GET /themes/` without the staff token (`501` on Ghost 5, `403` on Ghost 6) read as one Inflozo code — **Story 7.20a**;
> 4. a theme setting's key at least two characters long, so gscan's visibility test can read it — **Story 7.10**;
> 5. a gscan pin moving only as a library release — **Story 7.27a** *(R-300)*; and re-running the whole library's lane before a
>    pin move lands — **Story 7.33** *(built 2026-12-07: `ci.yml`'s `check` runs `pnpm themes` when the pin has moved
>    since the last push that published)*.
>
> **Moved from Story 7.8 by its Question 1 (owner, 2026-10-09), word for word, so none is missed (R-195).**
>
> 1. "**Frame:** `S8 Deploy.dc.html` S8b." and its "matches the frame" criterion — **Story 7.18a**, which builds
>    Pre-flight and the server step that compiles and gates a real project;
> 2. "**Owner test:** yes (a failure message)." — **Story 7.18a**, whose own owner test covers it beside the theme
>    checker's.
>
> **Given owners by Story 7.8's Create (2026-10-09), so none is missed (R-195).**
>
> 1. showing the quality verdict in Pre-flight, storing it with the deploy (`deploy_jobs.error` for a blocking finding;
>    a new column beside `deploys.gscan`, a `Schema` push first), recording the gate's time per deploy
>    (`deploy_jobs.stage_timings`, AD-34) and showing `refs[0]` by its canvas label — **Story 7.18a**;
> 2. the gate over every design's synthetic theme at zero findings of either level — **Story 7.33** *(built 2026-12-07)*;
> 3. axe-core's agreement with the gate over every design's pages — **Story 7.33** *(built 2026-12-07)*.
>
> **Given owners by Story 7.9's Create (owner, 2026-10-09), so none is missed (R-195).**
>
> 1. D6a's **Site basics** group — the linked site's title, logo and accent, each as D6a draws it ("from Ghost", "Change this in Ghost"),
>    read from `sites.title` and `site_settings.brand` and never written (AD-10's P8), with one caption when no site is
>    linked — **Story 7.9** (Question 2, option 1): no story owned it since R-131 left it out as Epic 7's;
> 2. of Story 7.10's type lines, **Toggle → boolean · Segmented / Named Select → select**, with the "Promote a control" form
>    for those two kinds and the list, edit and delete around it — **built in Story 7.9** (Question 1, option 1); text
>    props, image props and the accent, D6c's confirm, the lock pill, the pack-switch warning and every compile-side effect
>    stay **Story 7.10's**.
>
> **Given owners by Story 7.9's Dev (owner, 2026-10-10), so none is missed (R-195).**
>
> 1. promoting a control from the editor's own right-hand panel, which opens Theme settings with the form filled in for
>    that control, and the "In Ghost" tag on a promoted control — **Story 7.10** (Question 5, option 3; Story 7.9 built the
>    clearer Which control, the label and group that fill themselves in, and "What your site's owner will see");
> 2. D6a's left-rail entries that Ghost owns and no story builds — **Navigation, Social accounts and Code injection** — put
>    to the owner at **Story 7.12's** Create, whether each is drawn (and as what) or left out (R-83).
>
> **Given owners by Story 7.10's Create (owner, 2026-10-10), so none is missed (R-195).**
>
> 1. Pre-flight names any setting already deployed that this deploy would drop, and says Ghost will forget its value —
>    **Story 7.18b** (Question 2, option 2): Ghost deletes a stored theme setting's value when a theme without its key is
>    activated, read in its source on both majors;
> 2. the hand test of promoting a picture — **Story 9.1** (Question 4, option 1), whose headers carry A1's authored logo,
>    the first picture a customer chooses on a real project (DW-150); Story 7.10 builds picture promotion and proves it by
>    machine.
>
> **Given owners by Story 7.10's Review (2026-10-10), so none is missed (R-195).**
>
> 1. a promoted setting the compile refuses that Theme settings shows as healthy, said in Pre-flight in plain words, and an
>    "Only show when" dropped for a parked setting named there — **Story 7.18a** (DW-353);
> 2. `custom_settings.bound_to`'s column comment brought to its three shapes in that story's `Schema` migration —
>    **Story 7.18a** (DW-355);
> 3. a promoted picture's `srcset` over a section's own picture, on both branches — **Story 7.29** (DW-354).
>
> **Built by Story 7.29's Dev (2026-12-01):** every item above that names Story 7.29 — the pictures, the theme-size budget with
> its Pre-flight message and the inline icons' share (DW-108), FR-J5's bundled `srcset`, and the promoted picture on both branches
> (DW-354). The over-budget message's hand test moved on, word for word, to Story 9.1 (R-309), and Epic 9's list carries it.
>
> **Given owners by Story 7.29's Dev (2026-12-01), so none is missed (R-195).**
>
> 1. Ghost(Pro)'s theme-size limit, measured on a Ghost(Pro) site that uploads themes — **Story 15.7** (DW-421).
>
> **Given owners by Story 7.29's Review (2026-12-01), so none is missed (R-195).**
>
> 1. The deploy's reading of a project's pictures held end to end, once a library design holds one — **Story 9.1** (DW-422).
>
> **Given owners by Story 7.11's Create (2026-10-14; Question 2 ruled option 1 by the owner), so none is missed (R-195).**
>
> 1. Ghost's comments box following a light/dark change made after it loads — **Story 10.93** (DW-356): no design carries
>    `{{comments}}` before A28;
> 2. Pre-flight naming each of the two built-ins whose starting value has changed since the last deploy — the dark accent after a
>    Style Pack switch, the colour scheme after a project-mode switch — with what Ghost keeps and a link to Ghost's Design panel —
>    **Story 7.18b**, word for word on its card: Ghost keeps a stored value across a new default (MEASUREMENTS §78).
>
> **Given owners by Story 7.12's Create (2026-10-15; Question 1 ruled option 1 by the owner), so none is missed (R-195).**
>
> 1. FR-Q6's warning before a switch to a site whose locale differs, the language a project takes when it is first linked
>    in the deploy wizard, the RTL language **repeated as a pre-deploy warning** (blocking while it is unacknowledged), and
>    the warning that a non-English project's language differs from its site's locale — **Story 7.18b**, word for word on
>    its card: the site is chosen at its destination step and Pre-flight is its surface.
>
> 2. the deploy check repeating, as a warning and never a block, the list of sections whose starting words a non-English
>    project never retyped — **Story 7.18b** (Question 1, ruled option 1, owner, 2026-10-15; DW-145), word for word on its
>    card; Story 7.12 builds the list on Translations and the function both read.

>
> **Moved from Story 7.16 by its Question 1 (owner, 2026-10-16, R-245), word for word, so none is missed (R-195).** Story
> 7.16 is split: **Story 7.16a** builds the Routes Manager page, and **Story 7.16b**, straight after it, the editor's half.
>
> 1. the canvas sizing a main feed by its route's own `limit:`, and a channel or collection template given its main feed at
>    creation (FR-H2, DW-252) — **Story 7.16b** *(moved on to Story 7.16c by R-249, 2026-10-17 — below)*;
> 2. custom templates in the template switcher as designable canvases, with "+ New template" deep-linking into the Routes
>    Manager — **Story 7.16b**, the two together as R-128 binds them;
> 3. the warning before a template with designed content is deleted, the canvas deleted with it and recoverable via undo,
>    and an editor viewing it switching to Home with a notice — **Story 7.16b** (R-248: a route's delete never deletes
>    its template);
> 4. a route-reached custom template offered only its route's `data:` keys (DW-126) — **Story 7.16b**;
> 5. a routed template's own warning words in place of D5f's, and the editor handed the routed list (DW-344's editor
>    half) — **Story 7.16b**;
> 6. a YAML error "blocking the deploy with the reason on the Ship button" — **Story 7.18a**, which builds Ship it.
>
> **Moved from Story 7.16b by its Question 1 (owner, 2026-10-17, R-249), word for word, so none is missed (R-195).** Story
> 7.16b keeps the editor's half without a post list, and **Story 7.16c**, straight after it, takes a collection's and a
> channel's own post list. Both land before Story 7.18a deploys anything.
>
> 1. the canvas sizing a main feed by its route's own `limit:`, and a channel or collection template given its main feed at
>    creation (FR-H2, DW-252) — **Story 7.16c**;
> 2. a main collection moved off `/` rendering `/page/N/` in a context named after the route, which FR-H2's `noindex`
>    guard names or the story records why it need not (DW-344's second half) — **Story 7.16c**;
> 3. the two readings Story 7.16's Create handed on: every custom collection's and channel's own `paged` context for the
>    `noindex` guard, and the canvas's Home feed against the live `/`'s unowned posts (FR-H3) — **Story 7.16c**.
>
> **Moved from Story 7.17 by its Questions 1 and 3 (owner, 2026-10-18, R-254, R-256), word for word, so none is missed
> (R-195).** Story 7.17 builds the upload step and the B16 card; Ship it is 7.18a's.
>
> 1. "**Given** a project with routing and a Staff Access Token **When** it deploys **Then** `routes.yaml` is uploaded
>    **automatically**", "the fallback card matches B16 as corrected" as the card's hand test, and **Owner test:** yes for it —
>    **Story 7.18a**, whose Ship it runs Story 7.17's `offerRoutes` after activation and opens the card at its ending;
> 2. "**two routes are emitted on demand and only when a design that links to them is actually placed** — all-tags and
>    all-authors" — **Story 9.12**, whose A3 #13 Tags is the library's first link to a tag index, and whose Create settles
>    FR-F8 against FR-I5.
>
> **Moved from Story 7.18 by its Question 1 (owner, 2026-10-18, R-259), word for word, so none is missed (R-195).** Story
> 7.18 is split: **Story 7.18a** builds the deploy wizard and ships; **Story 7.18b**, straight after it, choosing the site and
> Pre-flight's warning-only rows; **Story 7.18c**, after that, the editor's lock and save leftovers. Every "Story 7.18"
> this file wrote before 2026-10-18 now names the part that holds its item.
>
> 1. FR-D16's Pre-flight member-state row, FR-H2's two warnings (DW-253), FR-H6's member-switch sentences (DW-260), the
>    free member ask below Ghost 5.62 with its question to the owner (DW-297), the deployed settings a deploy would drop
>    (Story 7.10's Question 2), the two built-ins whose start changed (Story 7.11's Question 2), the locale switch warning,
>    the first-link language, the RTL repeat and the locale mismatch (Story 7.12's Create), the untouched starting words
>    (Story 7.12's Question 1), and Switch itself (FR-B5) — **Story 7.18b**;
> 2. a save refused for good, with its question to the owner (DW-304), the lock row's per-page id with its `Schema` push
>    (DW-307), and the first-moment typist turned reader (DW-308) — **Story 7.18c**;
> 3. from **Story 7.32**: (4), (5), "the wizard state matches D2e" and "the deploy-only ending matches D2f", with the
>    one-click activate — **Story 7.18a**, because "Deploy only" needs its ending; 7.32 keeps the history row, D2d;
> 4. the rail's growth to six on a site's first deploy — **Stories 7.19 and 7.20a**, whose Safety net and Backup steps join
>    7.18a's rail; and the routes upload inside AD-19's lock span — **Story 7.25**, which builds the lock.
>
> **Moved from Story 7.20 by its Question 1 (owner, 2026-10-26, R-281), word for word, so none is missed (R-195).** Story
> 7.20 is split: **Story 7.20a** builds the backup gate and the snapshot; **Story 7.20b**, straight after it, the orphan
> purge. Every "Story 7.20" this file wrote before 2026-10-26 now names the part that holds its item.
>
> 1. FR-C6's 90-day orphan purge — its notice, its download offer and the purge proceeding on its deadline (DW-75) — and
>    the 90 days' one home (DW-79) — **Story 7.20b**;
> 2. restoring the snapshot, Ghost's own gscan on the way back in and its fallback, and the "and restored" of the
>    verification — **Story 7.23b** *(R-290)*, whose D2a draws Restore original; with DW-389 (a default theme restores by
>    activation).
>
> **Moved from Story 7.23 by its Question 1 (owner, 2026-11-25, R-290), word for word, so none is missed (R-195).** Story
> 7.23 is split: **Story 7.23a** builds Roll back and Re-activate in History; **Story 7.23b**, straight after it, Restore
> original; **Story 7.23c**, after that, the phone's Deploy history card. Every "Story 7.23" this file wrote before
> 2026-11-25 now names the part that holds its item.
>
> 1. the original-theme row (D2a), restoring the snapshot with Ghost's own gscan and its fallback (R-281), the saved
>    original's meaning (R-284), a default theme restored by activation (DW-389), the downloads that never replace the page
>    (DW-391, both paragraphs), and the verification's "a real snapshot restored on T1" — **Story 7.23b**;
> 2. D4f's Deploy history card on the Small Screen Notice (R-118), with Story 5.22's "Stories 7.23 and 12.5 add theirs" —
>    **Story 7.23c**;
> 3. the criteria naming rollback and restore alike — no edit lock, the Pro exit exemption, and R-287's newest accepted
>    upload — are pasted into **Stories 7.23a and 7.23b** both.
>
> **Moved from Story 7.27 by its Question 1 (owner, 2026-11-30, R-300), word for word, so none is missed (R-195).** Story
> 7.27 is split: **Story 7.27a** builds the library release, its record and the consent step; **Story 7.27b**, straight after
> it, the backward-compatibility contract and the compatibility redeploy. Every "Story 7.27" this file wrote before
> 2026-11-30 now names the part that holds its item.
>
> 1. the backward-compatibility contract (supersede, never delete; append-only schemas or a migration map; the catalog
>    inside it), the failed-migration fallback with its visible notice and R-300's finding that "greatest content-schema
>    overlap" never decides, and the compatibility redeploy's narrow exemption — **Story 7.27b** *(the exemption → Story
>    7.27c, R-303)*;
> 2. the record that distinguishes a compatibility redeploy from a library-update redeploy — pasted into **Stories 7.27a and
>    7.27b** both *(7.27b's copy → Story 7.27c, R-303)*.
>
> **Moved from Story 7.27b by its Question 1 (owner, 2026-11-30, R-303), word for word (R-195).** Story 7.27b is split once
> more: **Story 7.27b** keeps the backward-compatibility contract and the failed-migration fallback; **Story 7.27c**, straight
> after it, takes
>
> 1. the compatibility redeploy's narrow exemption, and
> 2. the record that distinguishes a compatibility redeploy from a library-update redeploy (`deploys.kind = 'compat_redeploy'`),
>
> with what Story 7.27b's Create found the path needs. Every "Story 7.27b" this file wrote about the compatibility redeploy
> before this ruling now names Story 7.27c.
>
> **Moved from Story 10.54 by Story 7.27's Question 3 (owner, 2026-11-30, R-302), word for word (R-195):** A17 #1's author
> photo taking `loading="lazy"` (DW-348) — **Story 7.27a**, as the library's first release with an entry.

### Story 7.1: Theme assembly — the mechanism, and the formatting contract

As every theme Inflozo generates,
I want to be assembled without Handlebars ever being parsed,
So that the canvas and the shipped output agree by construction.

**Acceptance Criteria:**

**Given** a project doc, a Style Pack, a routes config and referenced assets
**When** the compiler runs
**Then** sections authored as annotated HTML are walked, content and control values substituted, Handlebars block
helpers injected **as HTML comment markers**, serialized with `outerHTML`, and markers and expression tokens
resolved in a final pass
**And** **Handlebars is never parsed, evaluated or printed anywhere in the product** — no partial evaluator, no
AST printer
**And** two mechanics discovered in the spike are binding: Handlebars expressions are carried through
serialization as **opaque ASCII tokens** swapped back afterwards, so expressions containing quotes survive inside
attributes; and **comment-wrapped markers are unwrapped before token substitution**, because substituting first
makes a marker Inflozo inserted indistinguishable from a comment a section author wrote
**And** **user content is emitted inert**: any Handlebars syntax a user types is escaped to literal characters
and is never interpreted by Ghost
**And** compile is a **pure function of what it was handed** (AD-14)
**And** output is hand-editable and production grade: repeating markup whose content comes from **Ghost** is
extracted into real partials **invoked with no parameters** (because `{{#foreach}}` supplies the context), while
markup whose content comes from the **design** is inlined and baked; class names derive from section names; one
organized stylesheet carries the tokens at its top; section boundaries carry comments; `package.json` is complete
**And** **the compiler emits consistently indented output directly — Prettier is not used and cannot be**, since
it throws on Ghost partial syntax and silently deletes the doctype
**And** the formatting contract is normative because NFR-6(c1)'s snapshots diff against it: **two-space
indentation**, one attribute per line once a tag exceeds the line budget, a blank line between section boundaries
and none inside them, and **`{{!-- {Layer name} · {Category} · {Design} --}}`** as the boundary comment, bound to
the same layer-name source the filename is bound to so a rename moves both together
**And** **no builder fingerprints appear anywhere in the output**
**And** the layer-name → partial slug function is **stated**, with its collision rule, because *deterministic is
not unique*: a conventional slug maps `Hero` and `HERO` to the same file.

**FRs:** FR-J1. · **Owner test:** none (no screen).

### Story 7.2: `package.json` emission

As a Ghost server receiving a theme,
I want a complete and correct manifest,
So that the theme installs, sizes images and declares its settings honestly.

**Acceptance Criteria:**

**Given** a compile
**When** `package.json` is emitted
**Then** it carries project-derived name, description and version, with **`name` lowercase matching
`^([a-z0-9]+-)*[a-z0-9]+$`**, valid semver, an RFC-valid `author.email`, and `keywords` containing
`"ghost-theme"`; the `author` is `{ "name": "Inflozo", "email": "hello@inflozo.com" }` *(Question 3, owner,
2026-10-06)*
**And** **`engines.ghost: ">=5.0.0"`**, because `>=6.0.0` would contradict NFR-7's public 5.x support with
nothing to catch it
**And** **`engines.ghost-api` is never emitted**, because gscan carries it as a standing warning on both the v5
and v6 specs — and the two keys are **different keys**, only the latter withheld
**And** `card_assets: { exclude: [...] }` per the designed cards, **`true` while no card is designed**, and never
`false` *(Question 2, owner, 2026-10-06: Ghost 5.130.6 reads an empty `exclude` list as no card at all, while `true` is
every card on both majors)*
**And** `posts_per_page` from Theme Settings emitted as a **JSON number ≥ 1, coerced to integer**, because `"12"`
from a form field trips `GS010-PJ-CONF-PPP-INT` at **error** level and blocks the deploy
**And** the normative **`image_sizes` map** — `xs 150 · s 400 · m 750 · l 1200 · xl 2000` — is emitted, and
**compile asserts that every `size=` argument inside a Handlebars expression in emitted `.hbs` exists as a key in it** (an argument: HTML attributes, typed text and comments are not read), because with no map every
sized URL silently returns the original and gscan does not validate `image_sizes` at all
**And** the **three ceilings are never conflated**: these five keys size Ghost-hosted content images, FR-J3's
`400 / 800 / 1600 + original` covers theme-bundled assets, and FR-K2 caps uploads at 2400 px
**And** *(Question 1, owner, 2026-10-06)* **`config.custom` is not emitted here.** This criterion moved word for word
to Stories 7.10 and 7.11, each of which emits it with the template lines that read it (Epic 7's preamble lists both):
*"`custom` carries the three dark built-ins **on every project** plus any user-defined settings,
cap-enforced."*
**And** *(FR-J13, DW-335 — from Story 7.1's Create, 2026-10-05)* it carries **FR-J13's marker**, the field Story
7.20a gates restore scope on — the top-level **`"inflozo": true`**, written last *(Story 7.2, 2026-10-06)*. No story
emitted it before this line. Beside FR-J10's `inflozo-` name and the ruled `author`, it is one of the specified marks
that FR-J1's no-fingerprint rule allows, and it joins Story 7.1's fingerprint scan as a named exception; every other
byte of `package.json` is scanned like any emitted file.

**FRs:** FR-J2. · **Owner test:** none. · **Verification:** gscan at the pinned version against both specs.

### Story 7.3: Synthesis Defaults and the emptying rules

As a user who designed only a home page,
I want a complete, coherent theme anyway,
So that my site does not have four broken page types I never looked at.

**Acceptance Criteria:**

**Given** a project with untouched templates
**When** it compiles
**Then** **templates with no doc are synthesized per the Synthesis Defaults before assembly**, so a standard file
is never emitted empty and the defaults are not specification-only *(Question 1, owner, 2026-10-06: an untouched
standard file the library leaves with no section is not emitted — `index.hbs` and `post.hbs` excepted, which Ghost
requires, and `tag.hbs` and `author.hbs`, which always ship their default stack — and Ghost's own fallback serves until Epic 10's designs land)*
**And** the standard set always compiled is `default.hbs` (head, fonts, tokens, header/footer partials,
`{{ghost_head}}`/`{{ghost_foot}}`, `{{body_class}}`), `index.hbs`, `post.hbs`, `page.hbs`, `tag.hbs`,
`author.hbs`, `error.hbs` — and **`home.hbs` is emitted when Home or its page 2 is designed**; an untouched pair is the
generic post feed, written once, as `index.hbs` *(Story 7.3's Create, 2026-10-06: this said "whenever the Home canvas
differs from the generic post feed")*; `default.hbs` wraps `{{{body}}}` alone in `<main id="site-main">`
**And** `page.hbs` gates its title and feature-image markup on **`{{#if @page.show_title_and_feature_image}}`** —
each A24 (Post Header) section's invocation sits inside it, and nothing else — and **that is the only property from
the `@page.*` namespace the compiler may ever emit**; the compile refuses any other, naming the file (DW-153)
**And** **there is no members template family**: a designed membership page compiles to **`custom-{name}.hbs` at
the theme root** and **emits no route**; Inflozo **never emits `page-{slug}.hbs`**, because that form is matched
against the live slug, detaches silently on a retitle, and outranks the user's explicit dropdown choice
**And** membership templates compile **only when designed** — no dead files ship — and `private.hbs` and
`partials/content-cta.hbs` follow the same conditional pattern
**And** **the emptying rule is general and differs by class**: the seven synthesizable templates re-synthesize
from the defaults on the next compile; every conditional template **stops emitting entirely**; and **one class
does not stop** — a Routes Manager custom template with a route pointing at it keeps emitting even when emptied,
because a route whose template is missing raises `IncorrectUsageError`, a **400** *(read in source, Story 7.3's
Create, 2026-10-06: this said 500)*; that class's warning words are Story 7.16b's *(R-245)*, never D5f's "stops shipping"
**And** **emptying a custom template warns before it takes effect, naming the consequence**, because Ghost's own
fallback to `page.hbs` is silent and "the page still loads, wearing a different design" is exactly the failure a
user discovers weeks later
**And** **absence is the signal for an untouched template** (AD-22)
**And** **`index.hbs` compiles Home's page 2** through **`pageTwoStack`**, the one function the editor's page-2
preview already calls (AD-27(d), Story 5.16): page 2's own design where one is stored under `index`, otherwise an
**exact copy** of the Home doc (R-179), and for a Home with no designated main feed the Synthesis Default stack, so
`/page/2/` of a landing page still lists posts (R-127's fallback)
**And** **an archive's page-2 design** — stored under `tag-paged` or `author-paged` (R-178) — compiles into that
archive's own `tag.hbs` or `author.hbs` inside **`{{#is "paged"}}`**, the context Ghost adds from page 2 on
(`context.js`, both majors), with page 1's design in its `{{else}}`
**And** every stored doc passes through **Story 5.19's designation rule** before it compiles (AD-27(d)), so a doc
written before the rule compiles with the main feed the canvas shows
**And** a **feed-less `tag.hbs` or `author.hbs`** — no visible feed section — compiles with FR-H2's **SEO guard**,
`noindex` on page 2 onward, written in `default.hbs`'s head, and **no canonical link of the theme's own** — Ghost's
`{{ghost_head}}` writes one, page 2's pointing at itself *(read in source, Story 7.3's Create, 2026-10-06: this also
asked for a page-1 canonical)* — because those files have no second file to fall through to and their `/page/N/`
would repeat page 1 (DW-253)
**And** the warning matches D5f.

**And** *(Story 5.20, DW-261)* **a designed paywall compiles as Ghost needs it**: `partials/content-cta.hbs` is emitted
only where the `paywall` doc holds a design, and then (1) **no template invokes it**: any partial invoked from a
template makes Ghost register the theme's `partials/`, so its copy wins, and an explicit invocation would print the
paywall twice — the compile asserts that a theme carrying it invokes a partial from a file outside `partials/` *(read in
source, Story 7.3's Create, 2026-10-06, correcting MEASUREMENTS §15b's library rule)*, and (2) the partial's
first line is `{{{html}}}`, the post's free preview, because an override replaces Ghost's whole template and without it
the preview above the cut disappears — AD-5's second exception to its no-triple-stash rule, bounded to that line and checked on every compile *(Question 2, owner, 2026-10-06; DW-261)*
**And** `default.hbs` carries the `<main>` target the header's skip link lands on (DW-150).
**And** a page 2 of its own with no visible main feed compiles as designed with FR-H2's SEO guard on its `/page/N/`, as a feed-less `tag.hbs` does (DW-234).

**FRs:** FR-I1, FR-H2 (the SEO guard). · **Frame:** `D5 Canvas Markers and Template Switcher.dc.html` D5f. · **Owner test:** none — the
warning's hand test moved to Story 10.100 (Question 3, owner, 2026-10-06).

### Story 7.4: Assets, fonts, per-design CSS and the dead-code strip

As a visitor to a generated site,
I want to download only what the page actually uses,
So that the theme is fast because it is small, not because it was minified.

**Acceptance Criteria:**

**Given** a compile
**When** assets are emitted
**Then** *(the pictures moved word for word to Story 7.29 by Question 1, owner, 2026-10-08: "**only assets actually
referenced** are copied into `assets/images/` …")*
**And** fonts are **self-hosted**: the pool's pre-cut woff2 files (`latin` and `latin-ext`) of the project's pairing bundled into `assets/fonts/` with
`@font-face` and `font-display: swap`, **preloaded** *(Story 7.4, 2026-10-08: the pool's own files, never subset,
re-encoded or renamed by the compile; the `@font-face` rules in `default.hbs`'s head and the two roman faces' `latin`
files preloaded, both through one `{{asset}}` address per file; each shipped family's licence at the theme root)*
**And** **subsetting is static, by script range, never content-driven**, because the theme renders posts written
after deploy: latin + latin-ext by default *(the whole face for a language outside that range moved word for word to
Story 7.12 by Question 2, owner, 2026-10-08)*
**And** **section CSS and JS are emitted per *design*, not per category, and both leave when the design does**
**And** the compiler **strips the CSS the placed designs cannot reach**, and the strip is **measured, not
asserted**: compile CI reports emitted CSS bytes against bytes reachable from the placed designs' selectors, and
a gap is a build warning
**And** **the strip is sound only because a design never becomes another design at render, and compile CI asserts
exactly that**: no emitted stylesheet may contain a rule reachable only under another design's root attribute
**And** global CSS is the token block + base/reset + shared primitives + `cards.css`
**And** **the token block is `packTokensCss(pack, { ghostFonts: true })` followed by `darkOverrideCss` over every placed section with an override in force** *(as landed, Story 7.4, 2026-10-08)* — a section's
dark override reaching a visitor as its own root properties on its `data-instance` hook (AD-30, DW-195), the hook the
emitters stamp from `darkHook` over the same `template_key:instanceId` key — and **none on a Light-only project**, whose
compile hands `darkOverrideCss` nothing (from Story 6.5's Dev, 2026-10-05)
**And** what Story 6.5's Review left to the story that first compiles the hook (DW-331, 2026-10-05): one exported function builds a placed section's key (`${template_key}:${instanceId}`) and the editor's `queryKey`, the compile and the gates all call it, so the canvas and the theme can never hash two keys; two sections whose hooks collide are given a deterministic remedy or a named refusal the customer can act on, never a bare compile error; and a keyboard-gate journey asserts in a browser that an overridden section's root carries `data-instance` on the editor canvas and loses it on Reset, and that `/pilots` draws a Background set in Dark — today both are held in CI by source-text tests and proven only by the deployed walks.
**And** *(the theme-size budget moved word for word to Story 7.29 by Question 1, owner, 2026-10-08: "the **theme-size
budget is enforced and surfaced pre-deploy** …")*
**And** the theme stylesheet declares Ghost's two font variables (AD-18)
**And** the CSS budget of ≤ 50 KB gzipped is computed **over the subset a given template reaches**, from the
compiler's own record of which stylesheets each template pulls in, with the whole-file size reported alongside and
not the gate.
**And** a theme that draws any Tabler icon ships Tabler's MIT notice verbatim (`packages/library/icons/LICENSE-tabler.txt`) as a file (R-26, DW-108) *(its other half — "the inline icons' bytes count in the theme-size budget" — moved word for word to Story 7.29 with the budget, Question 1, owner, 2026-10-08)*.
**And** *(from Story 7.1's Create, 2026-10-05)* the token block is the top of `assets/css/screen.css`, where Story 7.1
writes `packTokensCss(pack)` under `/* Tokens */`. FR-J1, §7.4's tree and AD-18 all put it there, and the spine's
capability map is amended to agree. `darkOverrideCss` and AD-18's two Ghost-first font variables join that block, so
`screen.css` stays the one file that names a mode (AD-30).

**FRs:** FR-J3 (the fonts, the per-design CSS and its strip; its pictures and its budget are Story 7.29's). · **Frame:**
none — `S8 Deploy.dc.html` S8b moved to Story 7.29 with the over-budget message (Question 1, owner, 2026-10-08). ·
**Owner test:** none — the over-budget message's hand test moved word for word to Story 7.29; this story is Done on its
Deploy commit (R-80). · **Verification:** the pilot theme on T1 (R-238): its fonts, licences, `screen.css` and the
hook as Ghost serves them (MEASUREMENTS §73); the Ghost 5 half is DW-326's.
**And** *(DW-337 — from Story 7.1's review, 2026-10-06)* `stripCssComments`, which the compile strips a design's
stylesheet with, cuts an unquoted `url(http://x/*/y)` at the `/*`; this story, which rewrites every `url()` to a
bundled asset, either keeps a `url(…)` alternation before the comment branch or refuses an unquoted `url()`.

### Story 7.5: JS bundling — two files, two origins

As the zero-third-party-dependency claim,
I want Ghost's vendored card code kept in its own file,
So that the claim is literally true rather than approximately true.

**Acceptance Criteria:**

**Given** a compile
**When** JavaScript is emitted
**Then** `assets/js/main.js` carries the behaviour modules from the registry, **bundled only if used** — a module
is emitted when a design that declares it is placed and leaves when that design does — vanilla, no framework,
`defer`red
**And** **every module carries its catalog strings as `data-i18n-*` attributes on its mount element; no module
contains a visitor-facing literal** (DW-146)
**And** `assets/js/cards.js` is **a separate file with a separate origin** — Ghost's own MIT card behaviour,
vendored because the `card_assets` exclude drops Ghost's JS along with its CSS — emitted **only for designed
audio, video, gallery and toggle cards**, and **declared as such in the theme README**
**And** compile CI asserts by inspection of `assets/js/` that `main.js` is **repo-authored code and nothing
else**, with `cards.js` the single declared exception
**And** `size-limit` with the **`file` preset** measures the compiled `main.js` against the **40 KB gzipped — 40,960 bytes at gzip level 9** (NFR-2, DW-140)
budget, as a **developer-facing warning, not a build failure**, and it never appears in the editor — the user has
no lever to pull in response to it.
**And** every emitted template is inspected too: no `<script>` but the one `defer` tag for `main.js`, `cards.js`'s where designed, and an inline script only when its bytes are a named repo-authored source compared byte for byte (DW-134); and `cards.js` is no exception: `checkThemeJs` takes the vendored chunks as its source and refuses a `cards.js` that is not their concatenation (DW-135).
**And** *(as landed, Story 7.5's Dev, 2026-10-08 — DW-134, DW-135 and DW-146 are done)* `main.js` ships on every theme
as `bundle()` of `core` and each module a placed, visible design declares **that has a file**; a declared module with
no file yet (the pilots' `nav-drawer` and `member-form`) ships at rest, its mount in its no-JS state, and CI prints it as
a warning (the canvas difference was DW-347, settled by Story 7.34). `main.js`'s header and `core.js`'s comments name no builder
and carry no internal reference, and CI holds every module file to the theme's text scan. `cards.js` is `cardsJs()` —
one header, then Ghost's chunks unchanged — with `LICENSE-ghost.txt` beside it; both tags are `defer` in
`default.hbs`'s head after the stylesheet (`MAIN_JS_TAG`, `CARDS_JS_TAG`); `README.md` opens with its Scripts section,
whose other sections are Stories 7.26 (DW-346), 7.17 and 7.28's. DW-134 is `checkThemeScripts`, DW-135 is
`checkThemeJs`'s `cards.js` comparison, and DW-146 is a lint rule in `eslint.config.js`'s modules block plus
`moduleKeyRefusals`; `check-baseline` measures NFR-2's maximal design (`cards.js` included) and the compiled pilot theme.

**FRs:** FR-J4. · **Owner test:** none — no screen, so it is Done on its Deploy commit (R-80). · **Verification:** the
pilot theme on T1 (R-238): `main.js` behind its tag as Ghost serves it (MEASUREMENTS §74); `cards.js` first meets a real
Ghost with Story 7.13's first designed card; the Ghost 5 half is DW-326's.

### Story 7.6: Ghost-correct markup

As a Ghost site,
I want markup that uses the helpers Ghost actually provides,
So that members styling, images and Portal actually work.

**Acceptance Criteria:**

**Given** emitted templates
**When** they render on Ghost
**Then** they carry `{{ghost_head}}`, `{{ghost_foot}}`, `{{body_class}}`, and **`{{post_class}}` on the wrapping
`<article>` — never on `<body>`**
**And** because `{{post_class}}` does **not** carry members-visibility classes, the theme **emits those itself**
(`{{#unless access}} post-access-{{visibility}}{{/unless}}`), or every members site silently loses its gated-card
styling
**And** no deprecated helpers are used
**And** `{{img_url}}` is paired with a **theme-authored `srcset`**, because the helper returns a single URL string
and emits no `srcset` at all — composed from `image_sizes` for Ghost content *(the rest of this clause moved word for
word to Story 7.29 at Story 7.6's Dev, following the pictures Story 7.4's Question 1 moved there, owner, 2026-10-08:
"and from the rendition set for bundled assets")* — with WebP and lazy loading below the fold for Ghost-hosted images
**And** Portal actions emit real `data-portal` attributes, and the paywall renders via the `content-cta.hbs`
partial at the members-only cutoff
**And** **all chrome strings emit via `{{t}}` against the shipped `locales/` files — no hard-coded visitor-facing
literals**
**And** **motion respects `prefers-reduced-motion`, gated once rather than per module**: every animating module
passes through `core`'s gate, and CSS-only continuous motion sits inside `@media (prefers-reduced-motion:
no-preference)` (UX-DR15).

**And** *(Story 5.20, DW-261)* **a designed paywall compiles as Ghost needs it** — **built by Story 7.3** (2026-10-06): `partials/content-cta.hbs` is emitted
only where the `paywall` doc holds a design, and then (1) **no template invokes it**: any partial invoked from a
template makes Ghost register the theme's `partials/`, so its copy wins, and an explicit invocation would print the
paywall twice — the compile asserts that a theme carrying it invokes a partial from a file outside `partials/` *(read in
source, Story 7.3's Create, 2026-10-06, correcting MEASUREMENTS §15b's library rule)*, and (2) the partial's
first line is `{{{html}}}`, the post's free preview, because an override replaces Ghost's whole template and without it
the preview above the cut disappears — AD-5's second exception to its no-triple-stash rule, bounded to that line and checked on every compile *(Question 2, owner, 2026-10-06; DW-261)*
**And** *(Story 7.6, as landed, 2026-10-08)* every template whose matrix row opens `{{#post}}` (`post.hbs`, `page.hbs`,
`custom-{name}.hbs`) wraps its sections in one `POST_ARTICLE` —
`<article class="{{post_class}}{{#unless access}} post-access-{{visibility}}{{/unless}}">`, Ghost's classes only — and no
other template carries one; Ghost's post labels go on each post's own page only, and a card in a list stays its design's
own markup with no Ghost class on a design's element *(Question 1, ruled option 1, owner, 2026-10-08)*. Every `srcset`
candidate asks Ghost for WebP (`srcsetExpr`, `format="webp"`) on a tag with the design's `sizes`, and the canvas asks a
linked site's Ghost for the same; `loading` is each design's own attribute (A17 #1's eager author photo is DW-348,
Story 7.27a's — R-302), and a fixed-size picture takes one rendition and no `srcset`. `checkGhostMarkup` holds the final text —
`{{ghost_head}}` and `{{ghost_foot}}` once each and last in the head and the body, `{{body_class}}` opening `<body>`'s
class, `{{post_class}}` only in the article, every `srcset` the theme's own with `sizes`, every `data-portal` a page both
majors' Portal opens (`PORTAL_PAGE`), no `@member` value printed (AD-38) — and `checkChromeText` holds V1 over the tree
before user text is substituted; the compile throws on either, and CI runs `checkGhostMarkup` over every design.
"Deprecated" is gscan's own `GS001-DEPR-*` rules, held at zero on the pilot theme in CI. Motion is two lints:
`inflozo/motion-gated` (a never-ending animation sits inside `@media (prefers-reduced-motion: no-preference)`) and no
module file but `core.js` naming the preference. `locales/` is Story 7.12's, so until it ships Ghost prints each key.
**FRs:** FR-J5. · **Owner test:** none. · **Verification:** rendered on T1 (R-238 — the Ghost 5 half is DW-326's), MEASUREMENTS §75.

### Story 7.7: The gscan gate

As a user about to deploy,
I want errors caught here and explained in English,
So that I am never sent to a file that is not the problem.

**Acceptance Criteria:**

**Given** a compiled theme
**When** the gscan gate runs server-side
**Then** **errors block the deploy** with human-readable mapping and warnings are surfaced but deployable
**And** the target for all library output is **0 errors, 0 warnings**
**And** **one failure mode is not passed through verbatim**: a theme setting whose `visibility` names no setting key
of two or more characters (or is not a string) makes gscan report every `package.json` rule it validates as failed,
including a bogus JSON-parse failure against a perfectly valid `package.json`, on both checkers — Inflozo detects
that signature and **replaces it with its own explanation naming the real cause** *(as landed, Story 7.7, 2026-10-09:
gscan's own key test, `010-package-json.js:225`; this said a count, which was a different gscan's)*
**And** the mapping is **scoped to the reachable shortlist** — the rules Inflozo's own output can trip, not
gscan's full set — and **any unmapped rule falls back to a stated verbatim format** (rule code, gscan's message,
the file, a docs link), so **no compile ever surfaces a raw stack trace**
**And** **`GS100` is on the shortlist and can never fire**, because the dark built-ins are referenced on every
compile — and if a future gscan bump changes that trigger, three settings in every shipped theme go red at once,
which is why the trigger is re-proved on a fixture rather than assumed
**And** **version policy:** each Ghost major's own gscan, pinned exactly — 4.49.7 at `v5` for Ghost 5 and 6.4.2 at
`v6` for Ghost 6, the versions those majors' newest releases bundle (AD-34, R2-2) — so a theme passing Inflozo's gate
is judged as the target's own gate judges it on upload; **a gscan upgrade lands only behind a library release with a
full re-run of the whole inventory, never silently** *(as landed: the bump procedure in
`packages/theme-compiler/fixtures/gscan/README.md`; this said one gscan for every target, corrected to R2-2's two)*
**And** there is **one error envelope and one gscan mapping** (AD-24)
**And** *(moved word for word to Story 7.18a by Question 2, ruled option 1, owner, 2026-10-09, R-195: "the Pre-flight
step matches S8b as extended")*
**And** *(Story 7.3, 2026-10-06; DW-341)* a theme in which no template reads Ghost's page switch — a designed Page
with no Post header, or an untouched Page the library leaves with no section and so not emitted (7.3's Question 1,
until Story 10.79 puts A24 on `page.hbs`) — raises `GS110-NO-MISSING-PAGE-BUILDER-USAGE`, an **error** on gscan
4.49.7 and a warning on 6.4.2, which Ghost 5 activates despite (MEASUREMENTS §13a, §13b): **Inflozo's gate warns on it
on both majors and never blocks** — `page_switch_unused`, whose sentence on Ghost 5 adds that Ghost 5's own check
counts it as an error and installs the theme anyway *(Question 1, ruled option 1, owner, 2026-10-09; DW-341 closed)*
**And** *(Story 7.7, as landed, 2026-10-09)* `@inflozo/theme-compiler/gate`'s `gscanGate(files, major)` runs that
major's pinned gscan (`GSCAN`; Ghost 5's installed from a copy whose only change is the Node range it declares, because
pnpm refuses the original on Node 24) over the compiled files in a fresh temporary directory and maps the result through
one table (`verdict`, AD-24) to `{ major, gscan, blocked, errors, warnings }` — each finding AD-24's envelope plus
gscan's `rule`, `level`, `fatal` and `refs`, plain text, never a stack. The shortlist is derived and three rules long:
GS110's page switch (`page_switch_unused`), `GS100` (`setting_unused`) and the cascade (`package_check_failed`); every
other rule is `theme_check_rule` in the verbatim format, and a checker that fails, a moved pin or a refused path is
`theme_check_failed`. Each pin's rule inventory is an AD-23 recording held by the gate's test with the pins, and
`GS100`'s trigger is re-proved on a fixture on both checkers. A customer's words are inert to gscan's five brace-free
rules — the runtime's escaper and the boundary comment write one character of each as its numeric entity (AD-36,
`GSCAN_INERT`) — and a visitor reads the typed text. gscan's recommendations are not shown: Ghost's own upload answer
carries errors and warnings alone. CI (`check-snapshots`) holds the pilot theme's verdicts on both checkers.

**FRs:** FR-J6. · **Frame:** none — `S8 Deploy.dc.html` S8b moved to Story 7.18a with the Pre-flight line (Question 2,
owner, 2026-10-09). · **Owner test:** none — its hand test moved word for word to Story 7.18a; this story is Done on its
Deploy commit (R-80). · **Verification:** gscan 4.49.7 at `v5` and 6.4.2 at `v6`; T1 (R-238 — the Ghost 5 half is
DW-326's), MEASUREMENTS §76.

### Story 7.8: The emitted-theme quality gate

As the "marketplace-quality" claim,
I want a gate that measures what gscan does not,
So that the claim rests on something rather than on gscan's zero.

**Acceptance Criteria:**

**Given** a compiled theme
**When** the quality gate runs, **in addition to gscan and before deploy**
**Then** it asserts valid HTML; a `lang` attribute and viewport meta; correct heading order; **an accessible name
for every link and control**; `alt` handling satisfying NFR-5 on both the image-only-link and figure cases; **AA
contrast on emitted text against the Style Pack's own tokens**; the presence of every required template; **no
inline event handlers**; and CSS linting clean against the Baseline floor
**And** the gate exists because **a theme with no `lang`, no viewport, no `alt`, an inline `onclick`,
`<h4>→<h1>→<h6>` heading order, 1.5:1 body contrast and four missing templates scores 0/0 on both gscan specs**,
while Ghost's own Casper and Source each *fail* a rule
**And** **the gate stops at the edge of `{{content}}`**: its heading-order and accessible-name assertions do not
inspect the inside of a post body, because Ghost emits its own markup there and a gate that walked into it would
fail on a customer's content
**And** the gate is a **compile stage and is measured as one** (AD-34)
**And** an **image that is the sole content of a link carries a non-empty `alt`**, falling back through
`feature_image_alt` then the post title.
**And** every emitted element and attribute is held to the FR-G8 pin — one below Widely that `baseline.json` does not name is refused, a named `html` entry held to its Tier-2 condition (DW-137) — and its CSS check refuses a Tier-3 at-rule form, selector or function by name, one probe per web-features family diffed at the pin (DW-139).
**And** the AA assertion against the pack's tokens holds shipped packs and library defaults and never fails a deploy for a pairing the user edited and was warned about — FR-E3 makes that a warning, never a block — asking the owner (R-83) if that changes what a deploy does (DW-315, from Story 6.1's Create, 2026-10-03).
**And** *(Question 2, ruled option 1, owner, 2026-10-09)* a finding a customer's own choice causes — a heading that skips a level, a link or control with no words, a picture-only link whose description can be empty — is a **warning** that names the section and the fix and never blocks, as FR-E3 rules for colours; only Inflozo's own faults are errors that stop a deploy.

*(Story 7.8's Dev, 2026-10-09 — as landed: `@inflozo/theme-compiler/gate`'s `qualityGate(files, { pack, library })`, core, beside `gscanGate`; its rules are `QUALITY_RULES`, each naming the axe-core 4.12.1 rule it follows; AD-34's leak assertions are `leftovers`; the required set is `requiredTemplates(library)`. Contrast is `contrast_low`, always a warning (DW-315 closed). The Baseline floors — DW-137's markup and DW-139's functions and at-rule forms, with the emitted CSS — are held by `check-baseline` in CI rather than at deploy, because nothing a customer chooses adds an element, an attribute or a stylesheet feature. Re-run on both pins, the premise theme scores 0 errors and one warning, `GS051-CUSTOM-FONTS`, on each, and 0/0 with Ghost's two font variables (FR-J17's dated note). Casper 5.12.1 and Source 1.7.1 pass gscan 6.4.2 at `v6` 0/0 and each fail the gate, every finding real against their source.)*

**FRs:** FR-J17. · **Frame:** none — moved word for word to Story 7.18a (Question 1, ruled option 1, owner, 2026-10-09). · **Owner test:** none — the failure-message hand test moved word for word to Story 7.18a (Question 1); Done on its Deploy commit (R-80). ·
**Verification:** run against Casper and Source as the negative control (`node tools/quality-gate.mjs`); `pnpm check` (the gate's I/O matrix, the presets and the premise on both pinned gscans; `check-snapshots`' pilot verdict and axe-core's agreement; `check-baseline`'s floors); the stress fixture's measured gate; T1 renders the pilots and a planted probe, and axe-core on Ghost's real pages agrees with the gate (MEASUREMENTS §77).

### Story 7.9: Theme Settings and the custom-settings builder

As a user who wants their site owner to change something without redeploying,
I want to define Ghost theme settings from Inflozo,
So that the theme ships with knobs rather than baked values.

**Acceptance Criteria:**

**Given** the Theme Settings surface, reachable from the editor as a sibling of the Routes Manager
**When** I configure it
**Then** it carries `posts_per_page` (default 12) and the global theme config Inflozo manages, compiled into
`package.json`
**And** **every surface that mentions "posts per page" links here, never into Ghost Admin**, because
`posts_per_page` is a key in the theme's own `package.json` and **Ghost Admin has no such setting to link to**
**And** the custom settings builder lets me define name, type from **Ghost's exact five** (select / boolean /
color / image / text), options, default, Ghost Admin group (Site wide / Homepage / Post) and an optional
visibility condition on another setting
**And** **Ghost recognises exactly two `group` values** — `homepage` and `post` — and any other string is
bucketed into "Site wide" and rendered there, which is where a site-wide setting belongs; the only consequence is
a gscan **recommendation**
**And** **colour defaults must be 6-digit hex**: three-digit shorthand, named colours and a missing default each
trip an **error** and block the deploy
**And** the **20-setting cap is enforced with a visible meter**, with **3 slots and their keys reserved for the
dark built-ins in every project, Light-only included**, so user-defined settings cap at 17 and toggling dark mode
can never overflow the cap or collide with a built-in key
**And** keys are generated lowercase snake_case, select defaults are validated against options, and defaults on
image settings are disallowed
**And** **setting keys are immutable once deployed or exported** — renaming would erase the site owner's stored
value, so **a setting is named once, at Promote** — and deleting a setting warns that re-creating the key would resurrect
the stored value *(Story 7.9's Dev, read in Ghost's admin source, 2026-10-10: Ghost has no label for a theme setting and
names each by its key — `show_the_button` is "Show the button" in both 5.130.6 and 6.58.0 — so a label could never be
renamed in Ghost; ruled Question 6, option 1, owner, 2026-10-10. This line previously said "a rename changes the label
only")* *(Story 7.10's Question 2, option 2, owner, 2026-10-10: the stored value comes back only if the key is promoted
again **before the next deploy** — a deploy that leaves the key out makes Ghost forget it, and the delete confirm now says
so)*
**And** the main feed's greyed Count (Story 5.19) gains D5c's second sentence, *"Change it in Theme settings."*,
and its **Theme settings ↗** link (DW-254)
**And** the surface matches D6a Pro and D6b Free.

**And** *(given an owner by this story's Create, Question 2, owner, 2026-10-09)* the surface carries D6a's **Site basics** —
the linked site's title, logo and accent colour, each drawn as D6a draws it (the logo "from Ghost" with "Change this in
Ghost ↗", the title with "Change this in Ghost — it appears in email too", the accent "from Ghost" on a white field —
corrected at Review, 2026-10-10), read and never written; a project with no linked site shows the group's one caption instead.
**And** *(this story's Create, Question 1, owner, 2026-10-09)* the **Promote a control** form is built here for **Toggle →
boolean** and **Segmented / Named Select → select** (the control's named values as the options, its current value as the
default), with the settings list, edit and delete around it; text props, image props and the accent join in Story 7.10.
**And** *(owner, 2026-10-10, after Dev — Question 4, option 1)* the **This project / Clear dark overrides** block sits flat
in the column under its rule, as D6a draws it, not in R-131's white card.
**And** *(owner, 2026-10-10 — Question 5, option 3)* **Which control** lists the controls page by page (Every page, then
D5b's canvases in order), each row the control's name, its section, every value and the one in force now; choosing one
starts **Label in Ghost** at the control's name and **Group in Ghost** at its page's (Home → Homepage, Post → Post, else
Site wide); and before Promote, a box — D6c's "What ships", extrapolated — says what the site's owner will see in Ghost and
what it changes, e.g. *"In Ghost's Design panel, under Homepage, your site's owner will see "Headline size", a list set to
Large. It changes Headline size on Latest Post, on your Home page."* Promoting from the editor itself is Story 7.10's.
**And** *(owner, 2026-10-10 — Question 6, option 1)* **a setting is named once**: the key is made from Label in Ghost and
shown read-only, the stored label is the name Ghost makes of the key, and Edit shows both read-only — to rename before a
deploy, delete it and promote it again.

**FRs:** FR-Q1, FR-Q2. · **Frame:** `D6 Theme Settings Completed.dc.html` D6a · D6b. · **Owner test:** yes.

### Story 7.10: Promoting a control to a Ghost Admin setting

As a user handing a site to its owner,
I want to expose one control in Ghost Admin,
So that they can change it themselves without coming back to Inflozo.

**Acceptance Criteria:**

**Given** a section control or the accent token
**When** I flag it "expose to Ghost Admin"
**Then** its Ghost type follows from what is promoted — **Toggle → boolean · Segmented / Named Select → select ·
Image Picker → image · text prop → text · accent → color** (colour promotion is **accent-only in v1**) — *(Story 7.9's Create, Question 1, owner, 2026-10-09: **Toggle → boolean** and **Segmented / Named Select → select** are
built in Story 7.9, with the "Promote a control" form for those two kinds and the list, edit and delete around it; this
story adds image props, text props and the accent to that form, and everything below)*
**And** promoting a **text prop shows an upfront confirm** — "This text won't support formatting while it's
editable in Ghost Admin — bold, italic, underline, and links will be removed and disabled" — and on confirm any
existing marks are stripped and formatting is disabled for as long as the binding exists, re-enabling when it is
removed
**And** while bound, selecting that text on the canvas shows **P0-1's lock pill in the toolbar's place**, naming the
setting — "{Setting} — plain text, set in Ghost" — the pill Story 5.3 built for Ghost's own words *(R-122)*
**And** the compiled theme reads `{{@custom.*}}` at render time instead of the baked value
**And** **shuffling away is not deleting**: moving to a design that does not declare a bound control **parks the
binding along with its value**, the setting is not emitted while that design is inactive, and returning restores
both — the warning says "this Ghost setting won't appear while this design is in use" rather than threatening loss
**And** **deleting or hiding the section is different and does warn about the binding**, and compile validation
**rejects dangling bindings**, so a theme never ships dead Ghost Admin settings or unread `{{@custom.*}}` values
**And** **promotion is visible and warned at pack switch**: a promoted value compiles as the Ghost Admin
*default* and Ghost keeps whatever the site owner stored, so switching packs restyles the canvas while the live
site keeps the owner's old accent — the Style panel shows which tokens are promoted and warns before the switch
lands
**And** promoting the accent shows a **one-time caution** — "once this lives in Ghost Admin, contrast is in your
hands"
**And** promoted colours compile as an **inline token block in `default.hbs`**, because runtime values cannot
live in static CSS
**And** the canvas previews custom settings at their defaults, **including the dark built-ins' resolved fallback
chains** — an unset dark logo previews as the light logo or the wordmark, an unset dark accent as the light
accent — because previewing the *declared* default rather than the *resolved* one would show a state visitors
never see
*(Story 7.11, 2026-10-14 — corrected, as FR-Q4 is: the Dark accent color starts at the pack's dark accent, which
Ghost seeds and never empties, so in Dark the canvas previews the pack's dark accent, never the light one.)*
**And** **Ghost's comment accent colour is linked to, never written**, and the write allowlist stays at four
**And** the builder matches D6a's right column and the text-prop confirm matches D6c.
**And** *(AD-30 — from Story 7.1's Create, 2026-10-05)* that inline block **sets plain custom properties from
`{{@custom.*}}` and names no mode**. The token block at the top of `screen.css` reads them through `var()`, with the
pack's values as fallbacks, so it stays the one file in the theme that names a mode.
*(Story 7.11, 2026-10-14: the one file whose STYLE RULES name a mode — `default.hbs`'s `<body>` writes the pin's two
class names inside its Color scheme chain, the signal those rules read; AD-30's dated note.)*
**And** *(moved word for word from Story 7.2 by its Question 1, owner, 2026-10-06 — this story's half is the
user-defined settings, cap-enforced)* *"`custom` carries the three dark built-ins **on every project** plus any user-defined settings,
cap-enforced."* `config.custom` is written in the same change as the
`{{@custom.*}}` that reads each key, because `GS100` is an error on both gscans for a declared setting no template reads.
**And** *(from Story 7.4's Dev, 2026-10-08)* a promoted control writes `data-{control}="{{@custom.key}}"`, a value decided
at runtime, so the dead-CSS strip (`stripCss`, which reads each placed root's values through `resolveControls`) keeps
**every value of that control**: this story hands the compile the promoted names, and the strip reads each as reachable
at every value.

**And** *(given an owner by Story 7.7's Create, 2026-10-09)* **a theme setting's key is at least two characters long**:
gscan's own test for a `visibility` rule's key (`010-package-json.js:225`, the same in both pinned checkers) reads a
one-character key as no key, and the cascade that follows reports every `package.json` rule failed on both — so the
builder refuses a shorter key, and every `visibility` it writes names keys of two or more characters (the gate maps a
cascade that reaches it anyway to `package_check_failed`, naming the setting).

**And** *(given an owner by Story 7.9's Dev — Question 5, option 3, owner, 2026-10-10, word for word — R-195)* **promote
from the editor itself**: *"In the editor's right-hand panel, every toggle and choice gets a "Let my customer change this in
Ghost" action. It opens Theme settings with the form already filled in for that exact control. Once promoted, the control
carries a small "In Ghost" tag, drawn like Site basics' "from Ghost" tag. You'd be looking at the section when you choose,
so "what is this and where does it appear" answers itself."* No frame draws it, so it is extrapolated from the Editor
Sidebar Kit and D6a's "from Ghost" chip (R-74); the words on the action and the tag follow the page's one name for the person
who edits the setting in Ghost, "your site's owner" (R-170), and the action extends to every kind this story makes
promotable (text props, image props, the accent).
**And** *(Story 7.9's Dev, Question 6, option 1, owner, 2026-10-10)* every kind this story adds is **named once, at
Promote**: Ghost names a setting by its key alone (`ghostName` in `custom-settings.ts`), so the key is made from Label in
Ghost and nothing renames it afterwards.
**And** *(given an owner by Story 7.9's Review, 2026-10-10 — DW-351)* `config.custom` is never emitted with more user
settings than `USER_SETTING_CAP`: the cap trigger counts without a lock, so two promotes landing together at sixteen can
store eighteen, and the compile refuses that project with the cap sentence rather than letting gscan's total-settings
error stop the deploy.
**And** *(this story's Create, Question 1, option 1, owner, 2026-10-10)* **the canvas decides a promoted setting's start**:
the theme ships what the section shows — a control's value in force, a text's words, the pack's accent — as the Ghost
Admin default; Theme settings prints it on each row ("starts Display"), and Story 7.9's Edit keeps Group and Only show
when without its Default list.
**And** *(Question 2, option 2, owner, 2026-10-10 — read in Ghost's source at this story's Create, both majors: a deploy
that leaves a key out makes Ghost delete the value stored for it)* once a key is frozen, the shuffle note adds "Deploy
before you switch back and Ghost forgets what your site's owner chose."; Story 7.9's frozen-delete sentence says the
value comes back only if the key is promoted again before the next deploy; and Story 7.18b's Pre-flight names any setting
already deployed that a deploy would drop, on its card word for word.
**And** *(Question 3, option 1, owner, 2026-10-10)* Site basics' accent row says plainly that Ghost's own comments and
card buttons take Ghost's accent — its "which your Style Pack maps to its accent role" is not true and is corrected — with
"Change this in Ghost ↗" under it: the link to Ghost's comment accent colour this card asks for.
**And** *(Question 4, option 1, owner, 2026-10-10)* promoting a picture is built here and proved by machine; no design on a
real project takes a customer's picture until A1's authored logo, so its hand test moved word for word to Story 9.1.
**And** *(this story's Dev, 2026-10-10 — the build moved one fact)* a promoted switch's or choice's root attribute is a
`{{#match}}` reader whose `{{else}}` is the start, and a choice's branches take the three-argument form
`{{#match @custom.key "=" "Label"}}` — the same strict equality in Ghost's `match.js` (both majors), and the only form gscan's
`GS090-NO-UNKNOWN-CUSTOM-THEME-SELECT-VALUE-IN-MATCH` checks, so both pinned gscans hold every label the theme writes.

**FRs:** FR-Q3, FR-Q4. · **Frame:** `D6 Theme Settings Completed.dc.html` D6a right column · D6c. · **Owner
test:** yes — but for promoting a picture, whose hand test moved to Story 9.1 (Question 4, owner, 2026-10-10).

### Story 7.11: The three dark built-ins, always declared and always referenced

As every project, Light-only included,
I want the same three settings compiled with real fallback logic,
So that `GS100` can never fire and there is no compiler special case.

**Acceptance Criteria:**

**Given** any project
**When** it compiles
**Then** it emits **the same three built-in custom settings** — `color_scheme` (Auto/Light/Dark), **Dark accent
color** (default = the pack's hand-paired dark accent) and **Dark logo** — leaving 17 slots for user-defined
settings
**And** **`default.hbs` names each key on every compile**, so `GS100` — which fires on a `@custom` key declared
and never referenced — **can never fire**, and there is **no compiler special case**: one mechanism in the theme,
the same on every project
**And** **"referenced" means real fallback logic, not a token mention**: `dark_logo` falls back to the light
logo and then to the wordmark; the dark accent falls back to the light accent; and `color_scheme` drives the body
class the mode resolution reads
**And** a Light-only project therefore ships three settings whose logic is **present and quiet**, and the moment
its owner fills one in, in Ghost Admin, it works — **with no redeploy and no visit to Inflozo**
**And** **`color_scheme` is the single source of the site's mode and nothing offers a second selector**:
`{{comments mode=…}}` **derives** from this value rather than exposing its own control
**And** promoting the accent creates the *light* setting while its dark counterpart already exists in every
project, so both modes stay owner-controllable as a pair.
**And** *(AD-30 — from Story 7.1's Create, 2026-10-05)* **every rule that depends on the mode stays in the token block
at the top of `screen.css`**. `default.hbs`'s inline block only sets custom properties from `{{@custom.*}}`, and never
names a mode, so the token block remains the theme's one file that does.
**And** *(moved word for word from Story 7.2 by its Question 1, owner, 2026-10-06 — this story's half is the three dark
built-ins on every project)* *"`custom` carries the three dark built-ins **on every project** plus any user-defined settings,
cap-enforced."* Story 7.2 emits no `custom`, so this story writes `config.custom`
together with the lines that reference the three keys.
**And** *(from Story 7.4's Dev, 2026-10-08)* a Light-only project's token block **keeps the pack's dark map**:
`packTokensCss` writes it on every project, and Story 7.4 hands `darkOverrideCss` nothing and stamps no hook there. So
which mode a Light-only site's visitors see is `color_scheme`'s compiled default, and this story's Create asks the owner
(R-83) what that default is for each project mode.
**And** *(as landed, Story 7.11's Dev, 2026-10-14)* the starts are the owner's (Question 1, option 1): Color scheme on
**Auto** for a Light + Dark project and on **Light** for a Light only one. `color_scheme` is `<body>`'s class after
`{{body_class}}`, which `MODE_SELECTORS` reads; the dark accent and the dark logo are plain custom properties in
`default.hbs`'s one settings `<style>`, read by the token block's dark blocks — the dark accent falls back to a promoted
light accent and then to the pack's dark accent, and the dark logo is `content` on every picture of Ghost's logo
(stamped `data-site-logo` by the runtime), falling back to Ghost's logo and then the wordmark. `{{comments}}` stays
bare: it **derives** from `color_scheme` through the page's colours, which Ghost's comments box reads (no `mode=`,
R-34's one selector kept). Both pinned gscans score a Light only and a Light + Dark compile 0/0; T1 is MEASUREMENTS §79.

**FRs:** FR-Q5. · **Owner test:** none. · **Verification:** gscan on a Light-only fixture, both specs.

### Story 7.12: The Translations surface, `locales/` emission, and override validation

As a user publishing in German,
I want every label the theme prints to be mine,
So that a visitor never meets an English string I did not choose.

**Acceptance Criteria:**

**Given** the Translations surface, a sibling of Theme Settings
**When** I open it
**Then** it lists **the overridable catalog with English defaults** and lets me override any label in any
language
**And** **`credit.*` is not listed and is not overridable on any plan**, on Free or Pro
**And** **the theme always ships `en.json`, plus the project-language file when the project language is not
English** — because Ghost's i18n falls back to `en` **and falls back to the file**, so a theme shipping only
`de.json` would render **raw translation keys**
**And** **the two files cannot disagree by construction**: the compiler emits both from the **one** catalog in
the same pass, so the key sets are equal and only the values differ; when the project language is English there
is one file and it *is* `en.json`
**And** **language is stored on the project**, defaulted from `@site.locale` at first link, always user-editable,
and switching to a site whose locale differs **warns before the switch**, because the overrides were written in
the old language
**And** **RTL is not supported in v1**: selecting an RTL language code — or linking a site whose locale is one —
requires a **blocking acknowledgement** that generated themes are LTR-only, recorded and repeated as a pre-deploy
warning
**And** **overrides are validated on entry: validation REFUSES, it does not repair**. Braces are reserved for ICU
placeholders and **there is no way to type a literal brace at all** — the standard ICU escape `'{'` **throws**
against the bundled `intl-messageformat`, and the numeric-entity form parses but renders as a visible `&#123;`
because `{{t}}` HTML-escapes its output. So the validator **names the offending character in the user's own
string and says that braces mark a placeholder**
**And** compile **re-validates as a backstop and fails the build** rather than emitting an unparseable catalog —
because one unbalanced brace escapes ICU's own error handling and returns a **whole-page 500 across the entire
site**, not a fallback string
**And** validation parses each override with the `intl-messageformat` 5.4.3 both Ghost majors bundle, plus appendix-h1 S3's placeholder rule — never `@formatjs/icu-messageformat-parser`, which accepts `'{'` — and the whole-page 500 is observed on T1 and T3 before the surface promises it (DW-142)
**And** a consequence worth keeping: **`{{t}}` escapes, so an override cannot inject markup** — except through `{{plural}}`, whose `(t …)` prints unescaped (MEASUREMENTS §44): an override for a key passed to `{{plural}}` is refused if it holds `<` or `&` (DW-141); otherwise this input's risk
is the 500, not injection
**And** **the scope limit is stated plainly**: strings inside Portal, native comments and the Sodo search overlay
belong to Ghost's i18n namespaces and cannot be reached by a theme catalog
**And** the canvas renders the user's overridden strings via the `{{t}}` shim, and ZIP export includes the locale
file
**And** the surface matches B18 as re-specified.
**And** before this surface is built — and before Epic 9 authors a content model — the owner rules (R-83) what a non-English site shows for a section's untouched English starting words (DW-145).
**And** *(moved word for word from Story 7.4 by its Question 2, owner, 2026-10-08 — the language is chosen here, so this
screen says what the choice means for the fonts; until this story every project ships `latin` and `latin-ext`, and the
library holds no whole-face file)* a project whose language falls outside that range **ships the full face**, with the
size consequence surfaced in the budget rather than silently absorbed — Appendix D §D.b's full-face sentence: *"**Non-latin
project languages ship the full face** for the covering script — no Inflozo-side subsetting at all — because there is no
content-independent way to narrow it. The size consequence is real and surfaced, not absorbed: a Cyrillic or Greek face
runs roughly 1.5–2× a latin subset, and a **CJK face is 1–5 MB per weight** with no subsetting the compiler can perform
to make it small. FR-J3's pre-deploy theme-size budget is where that lands, and a CJK project is told at the language
selector that font payload will dominate the theme zip."* — and its coverage line: *"**Coverage is checked, not
assumed.** If the selected pairing's families do not cover the project language's script, the compiler falls back to
the **system font stack** for that script and the language selector says so at the moment of selection — a theme never
ships a `@font-face` that cannot render its own chrome strings."*

**And** *(from Story 7.9's Dev, 2026-10-10)* this story's Create asks the owner (R-83) about D6a's left rail before it is
drawn: besides Site basics and Translations it names **Navigation, Social accounts and Code injection**, which Ghost owns and
no story builds — whether each is drawn (and as what, e.g. a "Change this in Ghost ↗" link as Site basics has) or left out.

**And** *(Story 7.12's Dev, 2026-10-15 — as landed)* the languages are Ghost 6.58.0's own Publication Language list plus
Other… under Ghost's own code rule, stored and emitted exactly (`packages/library/src/languages.ts`); one judge,
`overrideRefusal` in the server-only `@inflozo/library/override` on intl-messageformat 5.4.3, refuses at the save action
and again in `compileTheme`, which writes `locales/en.json` and the language's file and ships a covering family's whole
faces under a non-latin script (§D.b, `fontFaceCss`' one rule, the canvas loading the same); the page is
`/projects/<id>/settings/translations` inside D6a's rail — **Theme settings**, **Translations**, and on a linked project
Navigation ↗, Social accounts ↗ and Code injection ↗ into the site's own Ghost settings (Question 2, ruled option 1) —
and on a non-English project it lists each section's untouched starting words with an Edit link (Question 1, ruled
option 1, DW-145). "Whole-page 500 across the entire site" above is corrected by reading to "every page that shows
it" (a 400 on the pages that print the label, FR-Q8's dated note), and MEASUREMENTS §80's T1 run recorded it on
2026-10-15: HTTP 400 on the pages that print that label and on no other (the Ghost 5 half is DW-326's, R-238).

**FRs:** FR-Q6 (the surface and `locales/` emission halves), FR-Q8. · **Frame:** `B Missing Surfaces.dc.html`
B18. · **Owner test:** yes.

### Story 7.13: The Ghost card design module and `cards.css`

As a reader of a post,
I want the author's callouts and galleries to look like the rest of the site,
So that the reading experience is designed rather than inherited.

**Acceptance Criteria:**

**Given** the Editor Cards surface
**When** I design a card
**Then** I can design **every Ghost editor card** from a surface listing the card types, showing which have been
customised, and offering **reset to Ghost's default per card**, with each panel keeping to the same 4–7 control
discipline and a live preview beside it **rendered against the style-guide fixture**
**And** **emission is `card_assets: { exclude: [...] }` naming that card, so Ghost emits nothing for it** — no
competing stylesheet, no specificity contest — and **`!important` is not the mechanism**
**And** **`card_assets: false` is forbidden**, because a card Ghost ships in a future release is not in the
exclude list and must keep Ghost's defaults rather than arriving unstyled on every user's site
**And** **excluding a card drops both its stylesheet and its JavaScript**, so the four cards whose behaviour
depends on Ghost's JS — **audio, video, gallery and toggle** — ship Inflozo's vendored MIT equivalent whenever
designed; without it players are inert, gallery proportions collapse and toggles never open
**And** **`header` and `header_v2` are separate exclude names and both must be listed**
**And** **colour controls are not offered for `header_v2`, `signup` and `cta`**, whose colours the post author
sets inline per post — a control that silently loses to an inline style is worse than no control
**And** those same three are **excluded from a Contrast Band's inversion**: a band's plane may run behind them but
their surfaces stay the author's
**And** **gallery width is Ghost's, not the treatment's** (hard-coded `kg-width-wide`), embed cards carry no width
class at all, and **the HTML card emits no wrapper element** so it cannot be a target of the Rules or Contrast
Band values
**And** **the public-preview cut is an HTML comment** (`<!--members-only-->`), not a component
**And** **card corners come from the pack's radius token and are not offered per card** — recorded as declined so
it is not proposed again
**And** icons inside a treatment are **inline SVG from the vendored Tabler set (R-104), once per use**
**And** **emission order is fixed: `cards.css` first, then the per-design stylesheets**, so per-design rules
override `cards.css` on the `.kg-*` classes they legitimately style — **A33 owns the card interiors, A25 owns the
column they sit in**
**And** excluding a card **restores gscan's Koenig rules for it**, so checking scales with what Inflozo wrote
**And** the surface matches S14a–e.
*(Story 7.13's Create, 2026-10-15: S14b, the Contrast Band criterion above and the Rules and Contrast Band halves of the
HTML card's sentence moved to Stories 10.110 and 10.111, word for word (R-118, R-195) — Epic 10's preamble lists them.)*

**And** *(Story 5.20, DW-267)* **`project_treatments.paywall_design_id` is dropped** in this story's own Schema phase
(R-99): the paywall is the `paywall` doc since Story 5.20 (AD-27(a0)), and the column has never had a reader or a writer
**And** the callout panel does not ship S14's 'Background role (Base · Surface · Tint · Accent)' under the section universal's name with other values (R-53, R-170): the owner is asked (R-83) whether the row is renamed as a card treatment or offers the section's roles, and his answer is built (DW-109).
**And** *(D12, AD-18, DW-334 — from Story 7.1's Create, 2026-10-05)* `assets/css/cards.css` ships on **every** theme,
styling `.kg-width-wide` and `.kg-width-full` whether or not any card is designed. Without them, `GS050-CSS-KGWF` is an
error on both gscan majors (MEASUREMENTS §14c). Until this story lands, Story 7.1's recorder adds the two rules as
labelled scaffold.
**And** *(Story 7.2's Question 2, owner, 2026-10-06)* **while no card is designed, the theme declares
`card_assets: true`**, and `{ exclude: [...] }` from the first designed card on: Ghost 5.130.6 turns an empty list into
the glob `css/!().css`, which matches nothing, so it would build no card bundle while `{{ghost_head}}` still links one.
`compileTheme` already does this from `designedCards`; this story hands it `project_treatments.card_designs`' keys.
**And** *(from Story 7.5, 2026-10-08)* `compileTheme` already ships `cards.js` (Ghost's chunks for the designed cards
that have one) and `LICENSE-ghost.txt` from `designedCards`; this story runs **`cards.js`'s first T1 proof** with its
first designed scripted card — the card's script served from the theme and Ghost's own `cards.min.js` no longer
carrying it. **Excluding `gallery` restores three gscan ERRORS** on both checkers (`GS050-CSS-KGGC`, `-KGGR`, `-KGGI`;
audio's, toggle's and video's restored rules are warnings — read in gscan 4.49.7 and 6.4.2), so `cards.css` styles
those classes before a designed gallery can pass FR-J6.

**And** *(Story 7.13's Dev, 2026-10-15 — as landed)* the registry is `CARDS` in `packages/library/src/cards.ts`, in
Ghost's own editor-menu order, one source for the editor, the canvas and the compiler; `project_treatments.card_designs`
holds only values that differ from a card's start, its one schema `parseCardDesigns` (the sync route's 422 "Not a card
design", the compiler reads only parsed records), saved in the docs' compare-and-set through `sync_project_doc`'s
`p_cards` (Schema 4ded429c; `paywall_design_id` dropped). `compileTheme(input.cardDesigns)` ships `cards.css` on every
theme — `KOENIG_WIDTHS`, then Ghost's own chunks for each designed card verbatim under one labelled block, then the
designed rules with corners on the pack's radius tokens — linked before `screen.css`, `card_assets` `true` until the
first designed card and `{ exclude }` from then on, derived from the vendored chunk directory (`excludedChunks`);
`LICENSE-ghost.txt` whenever `cards.css` or `cards.js` carries Ghost's bytes; `!important` refused outside Ghost's block.
The pilot's scaffolded `cards.css` is gone (DW-334). The editor's surface is `/projects/<id>/cards`, the second row of
**Template surfaces** in the switcher (Paywall, then **Editor cards**, the amber count of customised cards), and Theme
settings' rail links it. The callout's background row is **Callout background** (Question 1), the panels carry each
card's own controls only (Question 2), and call to action is listed with one line (Question 3). `cards.js`'s first T1
proof is MEASUREMENTS §81.

**FRs:** FR-Q7. · **Frame:** `S14 Editor Cards.dc.html` S14a–e. · **Owner test:** yes. · **Depends on E10:** the
module and its `cards.css` emission are built here; **A33's six treatments arrive in E10** and are delivered
*against* this module, which §8 requires to land first. *(Declared by the step-6 stress test, finding F3.)*

### Story 7.14: Treatment selection from Theme Settings

As a user whose project has no post-content section,
I want to style my cards anyway,
So that a treatment is never unreachable because its host is absent.

**Acceptance Criteria:**

**Given** a project with no host section for a treatment
**When** I open Theme Settings
**Then** the non-placeable treatments — Koenig card styling and pagination styling — are **selectable there**
**And** a project with no post-content section still styles its cards, and a template with no feed still carries
a pagination treatment for when one is added
**And** **emission never depends on a host section existing**, and the selection **survives that section's
removal**
**And** its pagination half offers A34's designs from the day they exist — Story 10.112 builds the Pagination style
this surface shares (R-195) — and until then draws no pagination row (R-118).
*(Story 7.14's Create, 2026-10-16: the pagination half of the criteria above — its Theme Settings row with D6a, and
`partials/pagination.hbs` — moved to Story 10.112 word for word (R-118, R-195); Epic 10's preamble lists it. The card
half holds since Story 7.13: card styling has no host section (S14d), and Theme settings' rail reaches Editor cards.
Its Question 1, ruled option 1 (owner, 2026-10-16): a machine proves it on the live site, with no new screen and no hand
test.)*

**FRs:** FR-Q9. · **Frame:** `D6 Theme Settings Completed.dc.html` D6a. · **Owner test:** none (Question 1, option 1).

### Story 7.15: Share destinations — one ordered, site-wide list

As a reader,
I want the same share options wherever I meet them on a site,
So that two share rows never disagree.

**Acceptance Criteria:**

**Given** ~~Theme Settings~~
**When** ~~I set share destinations~~
**Then** ~~a project declares **one ordered list**, and **every design that offers sharing renders that list in
that order**~~
**And** ~~it is **stored as one row on the project doc**, not per section — a per-section list is how two share
rows end up disagreeing~~
**And** ~~destinations are emitted as **real `<a href>` URLs built at compile from the post's own canonical URL**:
no script, no SDK, no third-party button, and the whole set works with JavaScript off~~
**And** ~~**copy-link is the one destination needing a script**, and it is the `share` module's only job~~
**And** ~~**Ghost's own Portal share page is not used**, and the reason is a Ghost fact: it does not exist on
Ghost 5 — where the link silently opens the **sign-in** modal — and where it does exist it is a shadow-DOM iframe
a theme cannot style, with a fixed order and no Mastodon~~
**And** ~~the default list ships as an ordered set the owner may reorder or trim, and **an empty list renders no
share affordance at all** rather than an empty container.~~
*(Story 7.15's Dev, 2026-10-16: every criterion above is struck and kept legible. Story 7.15's Question 1 was ruled
option 3 (owner, 2026-10-16): the owner's native-share ruling of 2026-09-01 stands and R-29 is reversed (R-244). FR-Q10
is rewritten to it in `prd.md` — sharing is Ghost's own share panel, with Copy link and Email where the site's Ghost has
none. Each rewritten clause moved word for word (R-118, R-195): the trigger, the fallback and its capability flag, the two
switches stored once, Email's `mailto:` and Email alone with JavaScript off to **Story 10.82** (A24 #14, redrawn first
from this story's spec prompt, DW-360), and the share designs' clauses to **Stories 10.83 to 10.89**; the Copy link clause
to **Story 10.23** (A9 #7, `share.js`'s first author) and 10.82. Epic 10's preamble lists each. The struck copy-link
criterion survives in substance as the rewritten Copy link clause. Nothing on screen changes in this story.)*

**FRs:** FR-Q10. · **Frame:** none here — built with Story 10.82. · **Owner test:** none (Question 1, option 3).

### Story 7.16a: The Routes Manager

As a user who wants a section of my site at its own URL,
I want to build collections and routes visually,
So that I never hand-write YAML.

**Acceptance Criteria:**

**Given** the Routes Manager, reachable from the template switcher
**When** I build routing
**Then** I can define **collections** — URL prefix, filter, assigned template and **a page size per collection**,
defaulting to the global `posts_per_page` — with drag-to-reorder precedence
**And** **a per-collection limit is genuinely offered**, because a `routes.yaml` route carrying an explicit
`limit:` **overwrites `@config.posts_per_page` at render time for that route**; leaving it unset emits no `limit:`
and inherits the global
**And** ~~the canvas sizes a main feed by that route's own `limit:` wherever the template is reached through a
collection that sets one, and a **channel or collection template created here is given its main feed at creation**
through Story 5.19's designation rule (FR-H2, DW-252)~~ *(moved to Story 7.16b, R-245; on to Story 7.16c, R-249)*
**And** I can define **channels** (filtered post streams with their own path and RSS feed), **custom routes**
(static path → custom template) and taxonomy prefixes
**And** a **live YAML preview pane** and validation run before save: path collisions, unknown templates, filter
syntax, **custom-template filename collisions, and any attempt to rename a filename this project has already
deployed**
**And** the filter builder's field→NQL mappings are **normative**: tag → `tag:{slug}` · author → `author:{slug}` ·
primary tag/author → `primary_tag:`/`primary_author:` · featured → `featured:true|false` · visibility →
`visibility:{public|members|paid}` · has-feature-image → `feature_image:-null`; All/Any groups compile to `+` and
`,` with parenthesized nesting
**And** **the builder never emits redundant or nested parentheses and flattens single-child groups**, because NQL
parses `((tag:news))` into a garbage key **silently, with no error and no exception** — sibling groups are safe,
only nesting corrupts — and validation asserts this **on the emitted string**
**And** **published date is offered with relative syntax**: `published_at` with `>` `<` `>=` `<=` over an absolute
ISO date or a relative `now-{n}{d|w|M|y}` term, **offering the relative form first** because "the last 30 days" is
what a collection usually means — and Ghost **re-parses the filter per request**, so a relative filter tracks the
clock rather than freezing at compile *(Story 7.16's Question 2, ruled option 1, owner, 2026-10-16 — **R-246**: the relative
form is offered **in channels only**; a collection's date condition takes an exact date, with a line saying a rolling
window is a channel's, because Ghost fixes which collection owns a post when it starts — read in Ghost 6.58.0's source,
`lazy-url-service.js:131-139` — so a post can drop out of every list until Ghost restarts)*
**And** **relative dates are a `routes.yaml` capability and not a Data-group one**, because a fixed-Count feed
with a relative filter would render a different set on every request
**And** the builder **emits NQL and never parses it**, so validation is a **round trip over what the builder
produced** — and **the round trip asserts the parsed result is the intended filter, not merely that parsing
succeeded**, since a success-only check is blind to exactly the parenthesis failure
**And** custom templates compile as `custom-{name}.hbs`, with the naming and collision scheme enforced **at the
naming step**: I type a display name, **see the derived filename and the Ghost dropdown label it will produce**,
and am refused a name colliding with another template in the project or one already deployed
**And** **renaming a deployed template is not offered at all, and the UI says why** — Ghost stores the filename on
every page that selected it and never repairs it
**And** ~~custom templates appear in the template switcher as designable canvases — each row with Tabler's `template`
glyph (`kit/icons.tsx`'s `CanvasCustom`) and the one line **"Custom template"** (`lib/editor.ts`'s
`CUSTOM_TEMPLATE_CAPTION`), in the shared row of R-171 — and **"+ New template" is a
shortcut that deep-links into this flow** — one creation flow, two entry points~~ *(moved to Story 7.16b, R-245)*
**And** ~~deleting a custom template or its route **warns when the template has designed content**, the canvas is
deleted with it and recoverable via undo, and an editor viewing it switches to Home with a notice~~ *(moved to Story
7.16b, R-245)*
**And** *(Story 7.16's Questions 1 and 4, owner, 2026-10-16 — R-245, R-248)* deleting a collection, channel, route or
template on this page comes back with **Undo**, and **a route's delete never deletes its template**: the template stays
in the page's Templates list, for a Ghost page or another route
**And** *(R-245)* the editor's Template menu ends with **Manage routes**, which opens this page
**And** with no routing the empty state is S9d's — "Your site uses Ghost's default routing. Nice and simple."
(UX-DR6) — and a YAML error is S9b's line-numbered error ~~blocking the deploy with the reason on the Ship button~~
*(moved to Story 7.18a, which builds Ship it, R-245)*
**And** the surfaces match S9a, S9b, S9d, S9c and S9e as re-specified.
**And** ~~a custom template reached through a route this flow authors is offered only what that route supplies — appendix B.1 §3's route form, a flat root carrying exactly its `data:` keys — derived from the route, not the matrix's Admin-entry row for `custom-{name}.hbs` (DW-126).~~ *(moved to Story 7.16b, R-245)*
**And** ~~a custom template a route names keeps shipping when every section is deleted — FR-I1's class that does not
stop, built by Story 7.3 as `compileTheme`'s `routed` input, which this story hands in — so the editor's D5f warning
("This template stops shipping") is not its sentence: **the warning before the last section leaves a routed template
is this story's, in its own words** *(Story 7.3, 2026-10-06)*.~~ *(moved to Story 7.16b, R-245;
this story keeps the routed list itself: `routedOf(config)` names the `custom-*.hbs` files a route names, which
Story 7.18a, `compileTheme`'s first product caller, hands in)*
**And** ~~routes reach the two rules Story 7.3 wrote without them (DW-344): the editor is handed which `custom-*.hbs` files a route names, so D5f's "stops shipping" is never said of a routed template; and a main collection moved off `/` renders `/page/N/` in a context named after the route, not `index`, so FR-H2's `noindex` guard (`compileTheme`'s `PAGED_CONTEXTS`) names that context too, or this story records why it need not.~~ *(moved to Story 7.16b, R-245, its second half on to Story 7.16c, R-249; this story records the root half: Inflozo always emits the index collection at `/`, last, so Home's context stays `index` — `collection-router.js:21`, read and executed at 7.16's Create)*
**And** *(given an owner by Story 7.15's Review, 2026-10-16 — **DW-361**)* `VERIFY-AT-BUILD.md` uses item numbers 59 and 60 twice each, and this story is the first to cite the first register's 60 (a collection's per-route `limit:`): before it cites it, the second register's 59 and 60 take the next free numbers and every live citation of them is repointed, a closed spec or `record` document keeping its words with a dated note

**FRs:** FR-I2, FR-I3. · **Frame:** `S9 Routes.dc.html` S9a · S9b · S9c · S9d · S9e; the parts no frame draws are
built from the drawings beside them (R-247). · **Owner test:** yes.

### Story 7.16b: Custom templates on the canvas

As a user who made a template in the Routes Manager,
I want to open and design it in the editor like any other page,
So that a route I built shows a page I designed.

**Acceptance Criteria:**

*(Story 7.16's Question 1, ruled option 1, owner, 2026-10-16 — **R-245**: every criterion below moved here from Story
7.16 word for word (R-195); this story runs straight after Story 7.16a, which builds the Routes Manager page.)*

*(Story 7.16b's Questions 1 and 2, both ruled option 1, owner, 2026-10-17 — **R-249**: a collection's and a channel's own
post list moves to **Story 7.16c**, straight after this one, word for word (R-195), each clause struck below with its
destination; **R-250**: the notice an editor shows when the template it has open is deleted is built from B5a's strip,
exactly, without a Claude Design pass.)*

**Given** a custom template made in the Routes Manager (Story 7.16a)
**When** I open the editor
**Then** custom templates appear in the template switcher as designable canvases — each row with Tabler's `template`
glyph (`kit/icons.tsx`'s `CanvasCustom`) and the one line **"Custom template"** (`lib/editor.ts`'s
`CUSTOM_TEMPLATE_CAPTION`), in the shared row of R-171 — and **"+ New template" is a
shortcut that deep-links into this flow** — one creation flow, two entry points
**And** ~~the canvas sizes a main feed by that route's own `limit:` wherever the template is reached through a
collection that sets one, and a **channel or collection template created here is given its main feed at creation**
through Story 5.19's designation rule (FR-H2, DW-252)~~ *(moved to Story 7.16c, R-249)*
**And** deleting a custom template or its route **warns when the template has designed content**, the canvas is
deleted with it and recoverable via undo, and an editor viewing it switches to Home with a notice *(R-248, owner,
2026-10-16: a route's delete never deletes its template, so the warning belongs to a template's delete)*
**And** a custom template reached through a route this flow authors is offered only what that route supplies — appendix B.1 §3's route form, a flat root carrying exactly its `data:` keys — derived from the route, not the matrix's Admin-entry row for `custom-{name}.hbs` (DW-126).
**And** a custom template a route names keeps shipping when every section is deleted — FR-I1's class that does not
stop, built by Story 7.3 as `compileTheme`'s `routed` input, which this story hands in — so the editor's D5f warning
("This template stops shipping") is not its sentence: **the warning before the last section leaves a routed template
is this story's, in its own words** *(Story 7.3, 2026-10-06)*.
**And** routes reach the two rules Story 7.3 wrote without them (DW-344): the editor is handed which `custom-*.hbs` files a route names, so D5f's "stops shipping" is never said of a routed template; ~~and a main collection moved off `/` renders `/page/N/` in a context named after the route, not `index`, so FR-H2's `noindex` guard (`compileTheme`'s `PAGED_CONTEXTS`) names that context too, or this story records why it need not.~~ *(the second half moved to Story 7.16c, R-249)*
**And** ~~*(handed by Story 7.16's Create, 2026-10-16)* two readings for this story's Create, read in Ghost 6.58.0's source
at 7.16's Create: every custom collection and channel renders its pages in its own context, `["paged","<its path
without slashes>"]` (`collection-router.js:21`, `rendering/context.js:31-39`), which FR-H2's `noindex` guard must name
wherever that template is feed-less; and the canvas's Home feed reads every post while the live `/` lists only the posts
no collection owns (`controllers/collection.js:75-88`), which FR-H3 asks the canvas to show honestly.~~ *(moved to Story
7.16c, R-249)*

**FRs:** FR-I3 (the switcher and canvas half), FR-D6 *(FR-H2's route `limit:` moved to Story 7.16c, R-249)*. ·
**Frame:** `D5 Canvas Markers and Template Switcher.dc.html` D5b (the `FROM THE ROUTES MANAGER` group, headed
"FROM ROUTES & TEMPLATES" by **R-251** (owner, 2026-10-17), and "+ New template", rows as R-171 and R-172 re-specify them) and D5f; the deleted-template notice from `B Missing Surfaces.dc.html`
B5a's strip (R-250). · **Owner test:** yes.

### Story 7.16c: Collection and channel templates list their posts

As a user whose collection or channel has a template of its own,
I want that template to list its posts the way Home lists the site's,
So that the page at `/tutorials/` shows the tutorials, as many to a page as I chose.

**Acceptance Criteria:**

*(Story 7.16b's Question 1, ruled option 1, owner, 2026-10-17 — **R-249**: every criterion below moved here from Story
7.16b word for word (R-195); this story runs straight after Story 7.16b, which opens Routes Manager templates on the
canvas, and before Story 7.18a deploys anything.)*

**Given** a collection or channel template made in the Routes Manager (Story 7.16a) and opened on the canvas (Story 7.16b)
**When** I design it
**Then** the canvas sizes a main feed by that route's own `limit:` wherever the template is reached through a
collection that sets one, and a **channel or collection template created here is given its main feed at creation**
through Story 5.19's designation rule (FR-H2, DW-252)
**And** *(DW-344's second half)* a main collection moved off `/` renders `/page/N/` in a context named after the route, not `index`, so FR-H2's `noindex` guard (`compileTheme`'s `PAGED_CONTEXTS`) names that context too, or this story records why it need not.
**And** *(handed by Story 7.16's Create, 2026-10-16)* two readings for this story's Create, read in Ghost 6.58.0's source
at 7.16's Create: every custom collection and channel renders its pages in its own context, `["paged","<its path
without slashes>"]` (`collection-router.js:21`, `rendering/context.js:31-39`), which FR-H2's `noindex` guard must name
wherever that template is feed-less; and the canvas's Home feed reads every post while the live `/` lists only the posts
no collection owns (`controllers/collection.js:75-88`), which FR-H3 asks the canvas to show honestly.

*(Two facts this story inherits, neither a moved criterion: Story 7.16b compiles every Routes Manager template flat, with
no `{{#post}}`, so a collection's `posts` and `pagination` sit at that root (Ghost's `rendering/format-response.js:11-64`,
read at 7.16b's Create); and R-7 lets `custom-{name}.hbs` collection templates take a paginated design.)*

*(Handed by Story 7.16b's Review, 2026-10-17 — **DW-363**, a reading for this story's Create, not a moved criterion: the
harness editor gains a Routes Manager template, which this story's post lists need anyway, and `pnpm keyboard` gains
journeys for what only the hand-run walk reaches today — a flush answered with `left` naming the canvas on screen (the
move to Home, B5a's strip, `#editor-said`) and the last section deleted from a routed template (D5f's routed sentence).)*

*(Story 7.16c's Question 1, ruled option 1, owner, 2026-10-18 — **R-252**: a collection's or channel's template is
designed on page 1 only, for now — no Preview page 2 and no page-2 design; its live page 2 onwards uses page 1's design
with the next posts, and a feed-less one is kept out of search engines. FR-D21's "nowhere else" (R-176) holds for it.)*

**FRs:** FR-H2 (a route's own `limit:`), FR-H3. · **Frame:** `D5 Canvas Markers and Template Switcher.dc.html` D5c and
`P0-5 Populate From Panel.dc.html`, as Story 5.19 builds them. · **Owner test:** yes.

### Story 7.17: Uploading `routes.yaml`, and the guided fallback

As a user whose site needs routing,
I want Inflozo to upload it,
So that managing routing is the value rather than being walked through Ghost's manual step.

**Acceptance Criteria:**

**Given** a project with routing and a Staff Access Token
**When** it deploys
**Then** `routes.yaml` is uploaded **automatically** via **`POST /settings/routes/yaml`**, `multipart/form-data`,
file under the field name `routes` — which works because the integration allowlist that blocks `setting: edit`
binds **integration** tokens only, while a **staff** token carries a `user_id`, skips the allowlist, and an
Administrator or Owner holds `setting: all`
**And** the upload is **immediately verified by reading the file back byte-for-byte**
**And** **the guided Labs card remains as the designed fallback** for the cases that genuinely cannot use it — no
token supplied, a revoked or rotated token, or a non-Owner connection — and it is a **designed surface, not a
warning toast**
**And** **projects that never open the Routes Manager compile with Ghost's default routing, with no exception**:
a designed membership page emits no route, so a project can ship fully designed signup, signin and member-home
pages and still deploy with **no `routes.yaml` at all**
**And** *(a reading from Story 7.16a's Dev, 2026-10-17, its routine call 17)* a project whose routing is back at Ghost's
default — every collection, channel and route deleted, the taxonomies at `tag` and `author` — stores
`routes_config.yaml` **null**, as a project that never opened the Routes Manager does; what a site that already carries
a non-default `routes.yaml` (an earlier deploy's, or one its owner uploaded in Ghost) then receives — Ghost's default
file, uploaded, or nothing — is this story's to decide
**And** *(a reading from Story 7.16a's Review, 2026-10-17, read in Ghost's source)* **every upload leaves Ghost's own dated
copy of the file it replaces** beside `routes.yaml` in the site's `content/settings`: Ghost 6.58.0's
`FileStore.replace` writes `routes-YYYY-MM-DD-HH-mm-ss.yaml` per upload (`core/server/adapters/route-settings/FileStore.js:106-117`,
`utils.js:9-20`), and 5.130.6's `RouteSettings.setFromFilePath` copies to one backup name fixed at boot
(`route-settings/RouteSettings.js:94-96`, `index.js:19`) — so uploading on every deploy grows a Ghost 6 site's folder by
one file per deploy; whether to upload only when the stored bytes differ from the site's (the byte read this story
already makes) is this story's to decide
**And** **two routes are emitted on demand and only when a design that links to them is actually placed** —
all-tags and all-authors, because Ghost serves neither natively — so a site is never given a page it does not use
**And** **`/search/` is never emitted by anyone**, `{{ghost_head exclude="search"}}` is never emitted, and **no
Inflozo design may bind ⌘K**, which sodo-search already takes — a lint rule on the emitter, not a probe
**And** the fallback card matches B16 as corrected
**And** *(DW-366 — from Story 7.16c's Review, 2026-10-18)* it decides with the owner (R-83) whether a stored routing that
cannot be read or parsed keeps each Routes Manager template's stored main-feed designation, rather than listing nothing
(7.16b's routine call 12), which today shows a listed template's main feed as a secondary feed and stores it so on the
next edit
**And** *(DW-367 — from Story 7.16c's Review, 2026-10-18)* a collection's or channel's new template whose starting post grid
failed to save (`writeListedStart`) gets it on the sheet's next save, or the refusal says what was left
**And** *(DW-370 — from Story 7.16c's Review, ruling R-253, 2026-10-18)* an editor left open in another tab or window takes
in a template Routes & Templates made, deleted or restored without asking to reload — its approach put to the owner at this
story's Create (R-83).

*(Story 7.17's Create, its five questions ruled option 1 by the owner, 2026-10-18 — "Agree with all recommended.")* **R-254:**
this story builds the upload step (`offerRoutes`: the staff token, an unchanged file skipped, a byte-for-byte read-back) and the
B16 card on Routes & Templates and the Sites card; Story 7.18a's Ship it calls it after activation, and the card's hand test
moves to 7.18a word for word (Epic 7's preamble). **R-255:** a project at Ghost's default routing puts Ghost's default file back
only over a file Inflozo put there (`routes_last_offered`); a file anyone else wrote stays. **R-256:** the two routes emitted
on demand move word for word to **Story 9.12**, whose Create settles FR-F8 against FR-I5. **R-257:** while the stored routing
cannot be read, each template keeps the main feed its doc flags (DW-366). **R-258:** Routes & Templates tells an editor open in
the same browser what it changed, and the editor takes it in (DW-370; AD-15 gains the rule). This story's own hand test is
R-258's. *(Read at this Create in both majors' source: "a non-Owner connection" is a token whose role is below
Administrator.)* *(Story 7.17's Dev, 2026-10-18: "the guided Labs card" is B16, "Upload routes.yaml yourself", which names
no menu path and links Ghost's routing guide; the T1 half is §85 and the Ghost 5 half DW-326's, R-238.)*

**FRs:** FR-I4, FR-I5. · **Frame:** `B Missing Surfaces.dc.html` B16. · **Owner test:** yes. · **Verification:**
a real upload and byte-comparison read-back on T1 and T3 (R-82).

### Story 7.18a: The deploy wizard

*(Story 7.18 split by its Question 1 — owner, 2026-10-18, **R-259**: this card keeps shipping; **Story 7.18b**, straight
after it, takes choosing the site and every warning-only Pre-flight row, and **Story 7.18c**, after that, the editor's
lock and save leftovers, each criterion word for word; Story 7.32's wizard half comes here, below.)*

As a user ready to ship,
I want a wizard that compiles, checks, uploads and activates,
So that shipping is one flow with one honest outcome.

**Acceptance Criteria:**

**Given** the Ship it action (or ⌘⏎)
**When** the wizard runs
**Then** it is **4 steps normally and 6 on the first deploy to a site**, with a numbered step rail whose count
grows (UX-DR19)
**And** step 1 is the destination: the site, **"Deploy & activate" and "Deploy only" as two distinct buttons**,
and **the theme name**
**And** **Compiling and Checking are the Pre-flight step and run before "Ship it"; Ship it uploads the artefact
they produced** — one compile per deploy, on **one `deploy_jobs` row** from the first stage (AD-20), and a stale
artefact re-runs Compiling first
**And** the progress UI is **Compiling → Checking → Uploading → (Activating) → Live**, each stage announced
politely (UX-DR12)
**And** **Cancel is available during Compiling and Checking; once Uploading starts the deploy runs to
completion** — S8c greys Cancel with its reason, "Once it starts, it finishes"
**And** errors surface as **a human sentence and the action that fixes it**: auth failed → reconnect CTA; version
mismatch; Starter-plan block
**And** a successful activation ends on **Deploy Live — the product's one confetti moment** — which **respects
`prefers-reduced-motion`** (UX-DR15)
**And** the wizard requires the **edit lock**, so a stale cloud snapshot can never silently ship
**And** **`⌘⏎` is bound HERE** — the last key of FR-D11's map, landing with the action it drives and joining
Story 5.9's one table and its `?` card; **with it the map is complete** (**R-145**)
**And** in the compact bar (Story 5.22, D8a · D8b) Ship it stays in the bar, right of ⋯, and is 44px on a touch screen
**And** the screens match S8a, S8b, S8c, S8d and S8d′ on failure.

**And** the upload goes through the Admin chokepoint, which sends JSON only today: a `FormData` body passes untouched with no `Content-Type` set by Inflozo, proved by the first real upload to T1 and T3; Story 7.17's `routes_upload` uses the same shape (DW-51). *(Story 7.17's Create, R-254: Story 7.17 lands that transport
— `adminRequest`, a `FormData` passed untouched — for `routes_upload`; this story's theme upload uses it, and its proof on T1
stays this story's.)*
**And** once the first allowed Ghost write exists, the chokepoint's refusal is driven live: the harness asks the deploy path for a write outside `ADMIN_WRITES` and reads a `denied` audit row with no request reaching T1, beside the real upload's `admin_write` row (DW-54).
**And** pressing Ship it in a session reading along first opens D8g's take-over (`lock-takeover.tsx` with D8g's strings), and the wizard never starts without the lock (DW-238).
**And** *(moved word for word from Story 7.6's Question 2, ruled option 1, owner, 2026-10-08, DW-349)* **a typed text the customer empties is hidden, on the canvas and in the theme alike**: deleting every word of a section's typed text (A22 #1's heading, A4 #13's headline) removes that element, and typing in the sidebar's text box brings it back. The design's sample English never ships in its place, because V1 refuses it and Story 7.6's `checkChromeText` makes the compile throw on it. A text the catalog supplies (S6, such as a Subscribe label) still returns as its `{{t}}` string, and the owner's hand test covers the empty, the hidden line and the way back.
**And** *(moved word for word from Story 7.7 by its Question 2, ruled option 1, owner, 2026-10-09, R-195)* the Pre-flight step matches S8b as extended. — with Story 7.7's hand test (its card's "**Owner test:** yes."), which this story's owner test now covers: Pre-flight's Checking row shows `gscanGate`'s verdict (`@inflozo/theme-compiler/gate`) in its sentences, errors blocking and warnings deployable — e.g. a project whose Page template has no Post header shows "0 errors · 1 warning" with the page-switch sentence, and Ship it still works. The verdict is stored as `deploys.gscan`, and a blocking finding as `deploy_jobs.error`, each field rendered as text, never as HTML (Story 7.7's spec, § What the gate returns).
**And** *(given an owner by Story 7.7's Create, 2026-10-09)* Ghost's raw `500` when two uploads of one theme name collide — its message carries `EEXIST … mkdir '/var/…'`, a server path — is mapped to AD-24's own sentence ("another deploy to this site is already running — try again in a moment") and never passed through.
**And** *(given an owner by Story 7.7's Create, 2026-10-09)* the deploy function carries both pinned checkers — `gscan4` (4.49.7, from `packages/theme-compiler/vendor/`) and `gscan6` (6.4.2) — and runs `gscanGate` for the site's major, proved on Vercel within the function's limits (Story 7.7 measured the two trees at hundreds of packages installed).
**And** *(moved word for word from Story 7.8 by its Question 1, ruled option 1, owner, 2026-10-09, R-195)* "**Frame:** `S8 Deploy.dc.html` S8b." and "**Owner test:** yes (a failure message)." — the Pre-flight step matches S8b as extended, and this story's owner test covers one failure message of the quality gate, beside the theme checker's.
**And** *(given an owner by Story 7.8's Create, 2026-10-09)* Pre-flight runs `qualityGate` (`@inflozo/theme-compiler/gate`) on the same compile as `gscanGate` and shows its rows beside gscan's in S8b as extended: errors block and warnings deploy — e.g. a project whose post grid's title was deleted on Home shows "Checking your theme — 0 errors · 1 warning" with the heading sentence, and Ship it still works. Its verdict is stored with the deploy beside `deploys.gscan` (a new column is a `Schema` push first, R-99), a blocking finding is stored as `deploy_jobs.error`, the gate's time goes in `deploy_jobs.stage_timings` (AD-34), and each finding's `refs[0]` is shown by its canvas label (`CANVASES`, R-170), never as a file name — and a finding whose `refs[0]` is not a template (`template_missing`, `build_leftover`, `contrast_low`) shows its message alone.
**And** *(given an owner by Story 7.10's Review, 2026-10-10 — DW-353)* Pre-flight says in plain words, naming the setting, each case `compileTheme` refuses that Theme settings shows as healthy — a promoted setting whose section prints nothing that reads it (a hand-picked list with nothing picked; a picture's description on a section with no picture), a shuffle onto a design that declares the control as another kind, two settings stored for one control by two promotes in one instant — instead of the compile's own sentence ("… is declared and nothing reads it … (GS100, GS090)"), and names an "Only show when" the theme drops because its setting is parked; closing the two-promote window in the database (a unique `bound_to` per project) is this story's Create's question if it is wanted.
**And** *(given an owner by Story 7.13's Review, 2026-10-16 — DW-358)* where `compileTheme` refuses the project's stored card designs (a record `card_designs`' one schema refuses), Pre-flight says so in plain words and links Editor cards, where one card change — or Reset to Ghost default on any card — saves a readable record over it; the compile's own sentence ("card designs: … The build stops …") never reaches the customer.
**And** *(given an owner by Story 7.10's Review, 2026-10-10 — DW-355)* this story's `Schema` migration also corrects `custom_settings.bound_to`'s column comment to the three shapes `custom-settings.ts`'s `Binding` states — `control`, `prop` and `token` — in the migration and in the architecture's `SCHEMA.sql`.
**And** *(moved word for word from Story 7.16 by its Question 1, ruled option 1, owner, 2026-10-16 — R-245, R-195)* a YAML
error is S9b's line-numbered error **blocking the deploy with the reason on the Ship button** — the error and its line
read from Story 7.16a's `validateRoutes` over the project's stored routes *(Story 7.16a's Dev, 2026-10-17, its
routine call 11: `validateRoutes` is `@inflozo/section-runtime/routes`)* — and S9b's own line, word for word, **"Deploys
are blocked until routing is valid — the Ship button explains why."**, which Story 7.16a leaves unshown because no Ship
button exists before this story.
**And** *(given an owner by Story 7.16a's Review, 2026-10-17 — DW-362)* where the stored routing cannot be read at all
(S9b's line 1 — a row no sheet writes, by hand or by a later build's grammar), the reason on the Ship button also says
how to get out of it: the Routes page then draws no list and opens no sheet, so this story's Create asks the owner
(R-83) for that way out — a reset to Ghost's default routing on the Routes page, or the reason alone.
*(**Ruled — R-261**, Story 7.18's Question 3, owner, 2026-10-18: a **"Start again"** on Routes & Templates, confirmed first, replaces the unreadable routing with Ghost's default and keeps the templates; the reason on the Ship button links there.)*
*(Reading, from Story 7.16b's Dev, 2026-10-17 — routine call 11)* the compile is handed only the docs of the membership
canvases and of the project's CURRENT Routes Manager templates (`custom_templates` of kind `routes`): a `custom:` doc whose
template row is gone — the moment between a template delete's doc and row steps, or a save that landed in it — is no
canvas (`read.ts` skips it, the sync route never writes one) and must never ship as a file nothing names.
*(Reading, from Story 7.16c's Dev, 2026-10-18)* beside `routed`, the compile is handed `lists`: each LISTED Routes Manager
file — one a collection or a channel names — and its contexts, taken from `listsOf(config)` over the stored routing (`{ file:
lists.map((l) => l.context) }`), never assembled anywhere else. A listed file paginates, so its first visible feed compiles as
the main feed over the route's native posts, and a feed-less one puts its contexts in FR-H2's `noindex` guard; omitted, every
Routes Manager file compiles as the route form and a feed there as a secondary `{{#get}}` — wrong for a collection's template.
And before the first deploy uploads a `routes.yaml`, this story settles **DW-364** with the owner (R-83): with Inflozo's emitted
index filter, a post with no tags (or an internal first tag) is listed on no page once a collection filters by Primary tag.
*(**Ruled — R-260**, Story 7.18's Question 2, owner, 2026-10-18: Inflozo fixes what it writes — Home also lists posts with no primary tag, the exact wording proved with Ghost's own code and on T1 before any Ship it uploads a routing, and stopping to ask if Ghost cannot say it — **and** Pre-flight adds a check that names the posts no page would list.)*
And *(DW-369 — from Story 7.16c's Review, 2026-10-18)* before it hands `lists` to the compile, `validateRoutes` refuses at the
naming step a collection or channel path whose context FR-H2's guard names itself (`/paged/`, `/index/`, `/tag/`,
`/author/`), which `compileTheme` now refuses.

*(Moved word for word from Story 7.17 by its Question 1 — owner, 2026-10-18, **R-254**.)* **Given** a project with routing and
a Staff Access Token **When** it deploys **Then** `routes.yaml` is uploaded **automatically** — Ship it runs Story 7.17's
`offerRoutes` after activation, inside AD-19's lock, and offers no routing when activation failed (the live theme lacks the
templates the file names)
**And** the fallback card matches B16 as corrected — Story 7.17's card, opened at the deploy's ending when the outcome is a
`fallback` (no token, a revoked token, or a role below Administrator) — and **Owner test:** yes for it: the owner ships a
project with routing to a site with no Staff Access Token, sees the card at the ending, downloads the file, uploads it in
Ghost and presses Verify upload, and the card resolves to its one confirming line and is gone from Routes & Templates and
Sites
**And** a `failed` outcome (`ghost_refused`, `ghost_unavailable`, `ghost_unreachable`, `routes_unverified`,
`routes_invalid`) is a sentence and its fix in AD-24's envelope, never a pass-through of Ghost's text *(Story 7.17's Dev,
2026-10-18: the step also answers `ghost_redirected` and `site_not_found`, and throws any other chokepoint error for the job to
retry, AD-20)*
**And** *(DW-371 — from Story 7.17's Dev, 2026-10-18)* an upload Ghost took whose read-back failed or differed
(`routes_unverified`, which stores nothing) ends on a line saying the routing could not be confirmed, with Verify upload —
EXPERIENCE F3's *could not verify* state — or, if that needs a stored cause, the owner rules it first (R-83: a fourth
`routes_fallback` value is a migration) *(Story 7.18a's Dev, 2026-10-18 — routine call 15: no stored cause is needed; the unverified upload now writes its file as
`routes_last_offered` with no cause, which Verify upload compares against, and the ending says the line with **Verify upload**)*
**And** the compile is handed `routes` (the bytes `offerRoutes` offers, or null) beside `routed` and `lists`, so the README
carries Story 7.17's routes step.

*(Moved word for word from Story 7.32 by Story 7.18's Question 1 — owner, 2026-10-18, **R-259**: "Deploy only" needs its
ending, and Ghost's "uploaded but not switched on" is that same state.)* **And** **(4)** the site's active theme is **still
the previous one, untouched** — nothing is half-applied
**And** **(5)** the user is told plainly — **"Your theme is on your site but isn't live yet"** — with a
re-activate action, because "failed" would be wrong and silence would be worse
**And** the wizard state matches D2e, and the deploy-only ending matches D2f —
"Uploaded on purpose, not live, with Activate one click away" (UX-DR7).
**And** *(Story 7.18a's Dev — owner, 2026-10-18, **R-264**)* while Inflozo's own record says this project's theme is the
one live on the site (the site's latest activated deploy *that is still `live`* is this project's — Story 7.23b, 2026-11-26: a
Restore original demotes it, and Deploy only is then offered again), **Deploy only is greyed** — the ▾ row and
S8a's card — with "v{prev} is already live on {host}, so Ghost would switch to v{n} the moment it uploads. Use Deploy &
activate." in its caption slot, and the server refuses it; and whenever Ghost's answer to an upload says the theme is
active (`themes[0].active`), the deploy is live and activated, no separate activation is sent, routes are offered and the
ending is Live with confetti — never D2f (Ghost makes an upload under the active theme's name live at once, VERIFY-AT-BUILD 74)
**And** *(**R-263**, owner, 2026-10-18)* on a touch screen that is not a phone and narrower than 768px, Undo and Redo move
to the top of ⋯ and the centre group hides the words "Template" and "View as", so Ship it and its ▾ fit the bar at every
width; `floor.spec.mjs` sweeps 600, 640 and 720 on touch, Home and the Paywall
**And** *(**R-265**, **R-266**, owner, 2026-10-19, Story 7.18a's Review)* the routes "failed" ending's reason is one of the
seven approved phrases; and at 1280px and up S4's centred group stays centred beside Ship it — the "Theme settings" link is a
gear (its words kept as its name and tooltip) and the bar's right side is spaced at S4's 8px — held by a journey at 1536, 1440,
1366 and 1280

**FRs:** FR-J8 (the wizard, and the partial-success half's wizard states from Story 7.32), FR-D11 (⌘⏎), FR-J17 (Pre-flight's
quality rows, from Story 7.8). · **Frame:** `S8 Deploy.dc.html` S8a–d · S8d′ · `D2 Deploy History Completed.dc.html` D2e ·
D2f. · **Owner test:** yes. · **Verification:** real deploys to T1 (R-82; T1 only by R-238, the Ghost 5 half DW-326's).

### Story 7.18b: Choosing the site, and Pre-flight's warnings

*(Split from Story 7.18 by its Question 1 — owner, 2026-10-18, **R-259**. Every criterion below moved here word for word,
but the first, which is R-259's own; it runs straight after Story 7.18a, whose wizard and Pre-flight it extends.)*

As a user about to ship,
I want to choose where my site goes and to be reminded of what I may have missed,
So that nothing surprises me after it is live.

**Acceptance Criteria:**

**Given** the deploy wizard's Destination step (Story 7.18a)
**When** the user presses **Switch**
**Then** *(R-259)* the project can be linked to another of the user's connected sites — FR-B5, "a project targets at most
one connected site at a time (switchable)" — from a picker extrapolated from S8a, where Story 7.18a leaves Switch absent
**And** *(given an owner by Story 7.12's Create, 2026-10-15, word for word — R-195)* **switching to a site whose locale differs
warns before the switch**, because the overrides were written in the old language — where step 1's destination links
the project to a site other than its linked one (FR-B5), the warning names both languages before the switch; a project
linked to a site for the first time there takes `languageAtLink` of the site's locale; an RTL project language is
**repeated as a pre-deploy warning** in Pre-flight, which **blocks** while `projects.rtl_ack_at` is empty and links to
Translations; and Pre-flight warns when the project's language is not `en` and differs from the site's stored locale,
because Ghost reads `locales/<its own locale>.json`, exactly.
**And** **Pre-flight lists every canvas that ships with a member state nobody has looked at** (FR-D16, the pre-deploy
half of Story 5.14's nudge): it reads `project_template_prefs.member_states_viewed` through `lib/view-as.ts`'s
`unviewed` for each canvas the deploy compiles, names the canvas and the visitors still unviewed, and **never blocks**
— the row reminds and Ship it stays pressable; R-167 decides when a record runs out, so an edit since the last look
puts the canvas back on this list
**And** **Pre-flight warns, and never blocks, on FR-H2's two cases** (DW-253): a Tag or Author page with no visible
feed — its `/page/N/` would repeat page 1, and the compiled guard (Story 7.3) keeps it out of search — and any
template whose hand-picked lists together pass 25 picks, naming the template and the total, because **the budget is
per page, not per section**
**And** *(Story 5.20, DW-260)* **Pre-flight repeats FR-H6's member-switch warnings**: it reads the site's one record,
`sites.site_settings.members` (`storedMembers`), and where members are off, or free or paid sign-ups cannot be taken,
lists the same sentences the Sites screen shows (`membersNotice`, `apps/web/lib/paywall.ts`) beside any placed member
ask or designed paywall — never for a synthesised instance, and nothing for a site with no record yet (R-4)
**And** a free member ask compiled for a site whose Ghost is older than 5.62 — where `@site.allow_self_signup` does not
exist, so R-4's guard hides every free ask — is named in Pre-flight, and this story's Create asks the owner (R-83)
whether the compile keeps, drops or replaces that guard below 5.62 (DW-297)
**And** *(given an owner by Story 7.10's Create, its Question 2, ruled option 2, owner, 2026-10-10, word for word — R-195)* **Pre-flight names any setting already deployed that this deploy would drop, and says Ghost will forget its value.** Read in Ghost's source at Story 7.10's Create, both majors: activating a theme deletes the stored value of every setting whose key the theme no longer declares (`core/shared/custom-theme-settings-cache/custom-theme-settings-service.js:214-266` in 6.58.0; `CustomThemeSettingsService.js:175-227` in 5.130.6), so a setting deleted in Theme settings, or parked because its section moved to a design without its control, loses what the site's owner chose at this deploy and comes back, if ever, at its starting value. Story 7.10's `compileTheme` returns `custom: { emitted, parked }`; the keys the site already holds are its last deploy's `config.custom`.
**And** *(given an owner by Story 7.11's Create, its Question 2, ruled option 1, owner, 2026-10-14, word for word — R-195)* **"Say it at deploy. Story 7.18's deploy check names each of the two whose starting value has changed since your last deploy, says what Ghost keeps, and links to Ghost's Design panel."** The two are Story 7.11's built-ins: `dark_accent_color`, which starts at the Style Pack's dark accent, and `color_scheme`, which starts on Auto for a Light + Dark project and on Light for a Light only one (Story 7.11's Question 1, ruled option 1). Ghost seeds a new key from its default and keeps a stored value across a new default (read in source: 6.58.0 `custom-theme-settings-service.js:242-260`, 5.130.6 `CustomThemeSettingsService.js:203-221`; executed on T1, MEASUREMENTS §78), so a Style Pack switch, or a Light only → Light + Dark switch, after a site's first deploy leaves the value Ghost already holds. "Since your last deploy" compares this compile's starts with the last deploy's `config.custom`. What Ghost keeps is the value it already holds — the start an earlier deploy gave it, unless the site's owner changed it there; whether Pre-flight also reads Ghost's stored value is this story's Create's to decide. Nothing writes to the site that does not today (AD-10's four writes are unchanged).
**And** *(given an owner by Story 7.12's Create, its Question 1, ruled option 1, owner, 2026-10-15, word for word — R-195)* **"On a
non-English project, Translations lists every section with untouched starting words, each with an Edit link to its canvas,
and the deploy check (Story 7.18) repeats the list as a warning — never a block."** — Pre-flight's half: the list
`untouchedWords` (Story 7.12) gives, for a project whose language is not `en`, each section named by its layer and canvas
with its untouched words (DW-145).
**And** *(given an owner by Story 7.18a's Review, 2026-10-19)* Ship it uploads only to the project's CURRENT linked site:
`ship()` compares `projects.linked_site_id` with the job's site and refuses with a sentence asked of the owner (R-83) (DW-374);
a site a plan refusal marked Preview-only (`capability_source = 'deploy_error'`) is offered a way back on Destination — a
re-check or Run checks, asked of the owner (DW-375); R-260's post read is capped or budgeted on its own, with a reading state,
so a very large site neither spends the canvas's request ceiling nor shows nothing while it reads (DW-377); and the checks
Story 7.18a left unexecuted each gain one (DW-378).

*(Ruled at this story's Create, owner, 2026-10-19, each option 1:* **R-267** *— a site another project holds is offered,
and choosing it moves the site here after S8e's confirm, Cancel focused, naming that project;* **R-268** *— below Ghost 5.62
a free ask stays hidden and Pre-flight names each page with "Update Ghost to show them", never blocking (DW-297);* **R-269**
*— the two refusal sentences, `site_changed` and `site_unlinked`, naming the sites (DW-374);* **R-270** *— a site marked
Preview-only by a refused upload keeps Run checks with one line under B15's panel (DW-375);* **R-271** *— R-260's read takes
the newest 2,000 posts with an allowance of its own, a reading row, and "We checked your newest 2,000 posts." over the cap
(DW-377). The words are in the spec's Words.)*
*(Story 7.18b's Review, owner, 2026-10-20 — **R-272**: Pre-flight's sign-up row lists only the sections the site's member
settings stop, and a designed Paywall; **R-273**: on a site set to Nobody a section's panel keeps R-198's line while Pre-flight
says the Sites sentence; **R-274**: one sentence for unsent edits at Run checks and at a switch — "Your latest edits haven't
reached Inflozo yet. Try again once they're saved.")*

**FRs:** FR-B5 (the switch), FR-D16 (the Pre-flight member-state row), FR-H2 (its two warnings), FR-H6 (its pre-deploy
half), FR-Q6 (the locale warnings and the RTL repeat). · **Frame:** `S8 Deploy.dc.html` S8a (Switch) · S8b as extended. ·
**Owner test:** yes. · **Verification:** real Pre-flights against T1 (R-82, R-238).

### Story 7.18c: The editor's lock and save leftovers

*(Split from Story 7.18 by its Question 1 — owner, 2026-10-18, **R-259**. Every criterion below moved here word for word;
it runs after Story 7.18b.)*

As a user editing in more than one window,
I want the lock and the save message to tell the truth,
So that I am never told work will be sent when it never can be, nor kept waiting by a tab I closed.

**Acceptance Criteria:**

**Given** the editor's lock and save (Stories 5.17, 5.24e)
**When** any of the three cases below happens
**Then** each is handled as it says
**And** a save the server refuses for good — the project deleted in another window, or this browser now signed in to another account (404), or a document it will not take (400, 422) — stops saying the work will be sent "when the connection returns", in the editor's save message and in Pre-flight's own flush; this story's Create asks the owner (R-83) for the sentence (DW-304, from Story 5.24e's Create, 2026-10-02).
**And** closing the editing window while it checks in with the server frees the lock within a check-in, as any other close does: the lock row gains a per-page id (a migration, pushed first as `Schema`, R-99) so a going page's `leave` matches its own page's beat whatever landed since, and a reload still keeps its lock (DW-307, from Story 5.24e's Dev, 2026-10-02; R-228 accepted the wait until then).
**And** a window that typed in its first moment — before the server answered that another session is editing — is told what it holds when it turns read-only, as a displaced session is told: "This session had N unsynced edits; they were not included." (`LOCK_COPY.displaced`), in memory only, never resetting the on-device record the holder shares (DW-308, from Story 5.24e's review, 2026-10-02).
**And** *(given an owner by Story 7.18b's Review, 2026-10-19)* a failed read of the user's connected sites is said in the deploy wizard's site picker, never drawn as an empty list: `ShipState.sites` keeps the failure, and this story's Create asks the owner (R-83) for the sentence (DW-381).

*(Ruled at this story's Create, owner, 2026-10-20, each option 1:* **R-275** *— a save refused for good is a seventh save
state, "Can't sync", in B6's red panel: the retrying stops, a 404 says "Your changes can't reach this project: it was
deleted, or this browser is now signed in to another account." with Go to Projects, a 400 or 422 says "Inflozo couldn't
accept your latest change. Undo it, and your work will sync again.", and Run checks and Switch say the same (DW-304);*
**R-276** *— a failed sites read is said in the picker in place of the list, "Your connected sites couldn't be loaded just
now. Reload the page to try again.", with Go to Sites and Back kept and Choose a site still shown (DW-381).)*
*(Ruled at this story's Review, owner, 2026-10-20, option 1:* **R-277** *— the Sites page's banner for a failed read says the
same sentence, one line of words read by both (R-170).)*

**FRs:** none new (AD-15's lock; R-228 accepted the wait until now). · **Frame:** `B Missing Surfaces.dc.html` B5a (the
reader's bar) · B6 (the save state). · **Owner test:** yes. · **Verification:** `pnpm keyboard`'s journeys and the deployed
walk on production (R-82).

### Story 7.19: The first-deploy credential step, and its decline path

As a user being asked for Owner-level access,
I want to be told exactly what it is and what I lose by saying no,
So that I can decline and still ship.

**Acceptance Criteria:**

**Given** the first deploy to a site
**When** step 2 runs
**Then** the Staff Access Token is requested **here, where its purpose is visible in context and the user has
already seen the product work** — never at connect
**And** **the request states plainly that it is a full-Administrator credential**: it is not a scoped theme-read
grant, Ghost has no such thing, and holding it means Inflozo *could* do anything the site Owner could. Neither the
safe-installs promise nor P8 may be written as though it were narrower
**And** **an Administrator's token is enough** — `theme: all` and `setting: all` — and **the Owner is not
required**; Inflozo may verify the role with `GET /admin/users/me/?include=roles`
**And** **the decline path is a designed path, not a degradation notice**: the deploy screen states **which three
protections are being declined — the pre-Inflozo snapshot, the pre-deploy drift check and the automated
`routes.yaml` upload — once, without nagging**
**And** **deploy itself is unaffected**: the Admin API key uploads and activates a theme on its own, so **a user
may decline permanently and still ship**
**And** the token can be added later at any time from Manage keys, and adding it **enables the snapshot from that
point forward** without pretending to reconstruct one
**And** the screens match D1b and D1c declined.
**And** *(Story 7.18's Question 1 — owner, 2026-10-18, R-259)* its **Safety net** step joins Story 7.18a's step rail
(`STEPS`) between Destination and Check, so with Story 7.20a's Backup the rail counts six on a site's first deploy (UX-DR19).

*(Ruled at this story's Create, owner, 2026-10-20, each option 1:* **R-278** *— a Not now is recorded per site
(`sites.staff_token_declined_at`, a `Schema` push first): each site's first deploy asks once, a decline on one site never
silences another, and a declined site is never asked again, by any project, even after a disconnect and reconnect;*
**R-279** *— D1b's picture is the owner's own screenshot of T1's profile with the token blurred
(`user-provided-assets/Staff-access-token-screen.png`);* **R-280** *— a pasted token is checked with Ghost
(`GET /admin/users/me/?include=roles`) before anything is stored, in Safety net and Manage keys alike, and only an Owner's
or an Administrator's is kept, with one sentence per cause: "This token belongs to an Editor. The safety net needs an
Administrator's or the Owner's token.", "Ghost doesn't recognise this token. Copy the current one from your Ghost
profile." and "That's an integration's Admin API key. Your Staff Access Token is on your own Ghost profile.")*

**FRs:** the deploy-time half of FR-C1 (E7's by §8). · **Frame:** `D1 First-Deploy Gates.dc.html` D1b · D1c. ·
**Owner test:** yes.

### Story 7.20a: The backup gate and the pre-Inflozo snapshot

*(Story 7.20 split by its Question 1 — owner, 2026-10-26, **R-281**: this card keeps the backup gate and the snapshot;
**Story 7.20b**, straight after it, takes FR-C6's 90-day orphan purge and DW-79's one home, and **Story 7.23b** *(R-290)* takes
restoring, each criterion word for word.)*

As a user about to have my theme replaced,
I want my current theme archived first,
So that "safe installs" is a mechanism rather than a slogan.

**Acceptance Criteria:**

**Given** the first upload to a site — **including a deploy-only one**, because manual activation in Ghost Admin
must not bypass the safety net
**When** the snapshot runs
**Then** the currently active theme is downloaded and archived as a restorable artifact, **excluded from asset
quota and exempt from history-retention pruning**
**And** it is read with the **Staff Access Token**, because Ghost's `tokenPermissionCheck` allowlists only
`themes: ['POST','PUT']` for Custom Integration tokens, so **every `GET /themes/*` with an Admin API key returns
403 on every Ghost version and every host**
**And** a **pre-deploy gate before the first deploy to a site** asks the user to confirm they hold their own copy
of the current theme and `routes.yaml`, with **a disabled master confirm until the last row is ticked** — and the
master confirm becoming available is **announced politely**, because a button silently turning on is invisible
without it (UX-DR12)
**And** the gate **offers the two as downloads only when the token is present**, and **otherwise names the Ghost
Admin path** for each, described and linked for the connected version rather than hard-coded — it never promises
a file it cannot fetch *(Story 7.20's Question 2 — owner, 2026-10-26, **R-282**: `routes.yaml` is offered on every
connected site, read with the Admin key, which Ghost allows on both majors — MEASUREMENTS §37; the theme only with the
token)*
**And** where the token is absent or revoked the degraded path is a **designed flow, not a warning toast**: before
activation the user is told no snapshot could be captured, and that **Ghost retains the previous theme under
Settings → Design**, with guidance to reactivate it there
**And** **restore scope is signature-gated on the `package.json` marker, not the theme name**, because a user can
export a theme, rename its package and install it manually — keying on the name would let Inflozo capture its own
theme as that site's "original". **A theme carrying the marker is never captured as a snapshot.**
**And** *(Story 7.2, 2026-10-06; DW-335)* the marker is `package.json`'s top-level **`"inflozo": true`** — the key
is `THEME_MARKER` in `@inflozo/theme-compiler` — and it is read from **`GET /themes/` with the staff token**, which
returns each theme's whole parsed `package.json` as `package` on both majors (`core/server/lib/package-json`, read in
source), so knowing whether the live theme is Inflozo's needs no download (Story 7.2's T1 run executes the read).
**And** snapshots are stored **per site record id**, survive project deletion and disconnect/reconnect, and are
offered as a download before account purge *(Story 7.20a's Question 5 — owner, 2026-10-26, **R-284**: the site's one saved
original is the theme Inflozo replaced most recently — the gate's Theme Download, and the first upload after every linked
project is deleted, replace it with whatever non-Inflozo theme is live then)*
**And** the gate matches D1d self-hosted, D1d′ with the shortcut ticked and D1e Ghost(Pro); the running and
degraded snapshot states match B12a and B12b as corrected. *(Story 7.20a's Questions 3 and 4 — owner, 2026-10-26,
**R-283**: the gate asks for **two rows only**, Theme and `routes.yaml`, each with its tick and Download, under friendly
advice marked optional that names what Ghost Admin itself downloads; the master confirm stays, reworded to the two files,
greyed rather than `disabled` (R-98). The `ghost backup` shortcut (D1d′), the Ghost(Pro) block (D1e) and the other five
rows are dropped, so every host draws D1d as cut and the host names the sub line alone.)*
**And** *(given an owner by Story 7.7's Create, 2026-10-09)* `GET /themes/` without the staff token — `501` on Ghost 5,
`403` on Ghost 6 (VERIFY-AT-BUILD 9) — is read as **one Inflozo code**, never two answers by major.
**And** *(Story 7.18's Question 1 — owner, 2026-10-18, R-259)* its **Backup** step joins Story 7.18a's step rail after
Story 7.19's Safety net, making the first deploy's six steps (UX-DR19).

**FRs:** FR-J13. · **Frame:** `D1 First-Deploy Gates.dc.html` D1d (as R-283 cut it; D1d′ and D1e dropped) ·
`B Missing Surfaces.dc.html` B12a · B12b. · **Owner test:** yes. · **Verification:** a real snapshot captured from T1 (R-82); its restore is Story
7.23b's (R-281, R-290).

### Story 7.20b: The snapshot orphan purge

*(Split from Story 7.20 by its Question 1 — owner, 2026-10-26, **R-281**. Every criterion below moved here word for word,
but the first, which is R-281's own; it runs straight after Story 7.20a, whose snapshots it purges.)*

As a user who disconnected a site,
I want to be told before its saved original theme is deleted, and offered it first,
So that nothing of mine disappears without warning.

**Acceptance Criteria:**

**Given** a pre-Inflozo snapshot (Story 7.20a) whose site record is disconnected
**When** the purge's notice is sent
**Then** how and when the user is warned is put to the owner at this story's Create (R-281)
**And** **FR-C6's 90-day orphan purge is built here** *(moved from Story 3.5 by the owner's ruling, 2026-09-09;
DW-75, AD-33)*: a snapshot whose site record has been disconnected for 90 days — the deadline **derived from
`sites.disconnected_at`**, which Story 3.5 already writes, never from `site_snapshots.purge_after` — is purged
after a notice and a download offer, and **the purge proceeds on its deadline whether or not the offer was
taken**; objects before rows, through `drainPrefix`, as `purge-accounts` does
**And** the purge's 90 days and the Sites card's 'kept for 90 days' have one home: the job takes `ORPHAN_SNAPSHOT_DAYS` rather than a second literal in SQL, and `connect-rule.test.ts`'s agreement test follows it (DW-79).
**And** *(DW-390, Story 7.20a's Review, 2026-10-26)* the database's own comment on `sites.hosted_by_ghost`, applied at
7.20a's Schema, still describes a Ghost(Pro) gate and "both paths"; since R-283 the column names the Backup step's sub line
alone. This story's Schema push corrects it with one `comment on column` (and `SCHEMA.sql`'s mirror), or hands it to the
next story that has a Schema phase.

*(Ruled at this story's Create, owner, 2026-10-27, option 1:* **R-285** *— the warning is one email, FR-P1's ninth, sent
two weeks (`ORPHAN_NOTICE_DAYS`) before the deadline; from the moment of disconnect the Sites page lists each original theme
still kept for a disconnected site, with its deletion date and a Download; the purge waits for the email and never comes
sooner than two weeks after it, whether or not the theme was downloaded.)*

**FRs:** FR-C6 (the purge). · **Frame:** none drawn — the Sites section is extrapolated from S11a and `/restore`'s rows
(R-74), and the notice's form was ruled at the Create (R-285). · **Owner
test:** yes. · **Verification:** the cron run on production against a planted disconnected site record, objects before
rows (R-82).

### Story 7.21: Pre-deploy drift detection

As a user who hand-edited the live theme,
I want to be stopped before it is overwritten,
So that work I did outside Inflozo is never silently destroyed.

**Acceptance Criteria:**

**Given** any deploy after the first to a given site
**When** the drift check runs
**Then** it reads the live theme with the Staff Access Token and compares a **content manifest — relative path →
SHA-256 of file contents, line endings normalized** — against the manifest of what Inflozo **last deployed there**
**And** **zip bytes are never compared**, because Ghost re-zips on download and a byte comparison would report
drift on every single deploy
**And** the comparison targets **the frozen theme name for this project × site**, not merely whatever theme
happens to be active, so a user who activated something else is not misread
**And** on any difference the deploy **stops** and shows exactly which files changed, were added or were removed
— **named by the user's own layer names wherever a file is a section partial, never by raw paths** — and offers to
download the live theme before overwriting it
**And** **the check fails open**: a revoked token, a network failure, a missing theme or a 403 reports **"couldn't
verify" and the deploy proceeds** — drift is never asserted without two manifests in hand
**And** it is **skipped on the first deploy**, where there is nothing of Inflozo's to compare against
**And** the requirement is **zero false positives**, which binds the compiler as much as the check: **a compiled
filename must never change when the user changed nothing**
**And** **identity is content, not path**: every generated file carries a fingerprint, so **a layer rename
produces no drift signal at all** — a path-keyed manifest would read a rename as a deletion plus an addition
**And** the "Overwrite and ship anyway" confirm **opens with focus on the cancelling action** (UX-DR14)
**And** the three states match D3a drift found, D3b could not verify and D3c no drift — **and D3c is a passing
row, present rather than absent**.
**And** *(FR-J1 — from Story 7.1's Create, 2026-10-05)* the per-file fingerprint lives in the deploy's content manifest
(`deploys.content_manifest`), **never inside an emitted file**. FR-J1 forbids builder fingerprints anywhere in the
output, and a content hash can match a renamed file without any mark in it.

**FRs:** FR-J16. · **Frame:** `D3 The Drift Report.dc.html` D3a · D3b · D3c. · **Owner test:** yes. ·
**Verification:** a hand-edited theme on T1 producing a real drift report (R-82).
**And** *(DW-338 — from Story 7.1's review, 2026-10-06)* a layer name has no length cap, so the boundary comment
`{{!-- {Layer name} · … --}}` has none while the file name is cut to 60; the cap lands at the input, in the Layers
rename flow, so the file and the label agree.
**And** *(Story 7.21's Create — owner, 2026-11-24, **R-287**)* "what Inflozo last deployed there" is **the newest upload
Ghost accepted** from this project to this site, live or not (`deploys.status` `uploaded` or `live`): Ghost replaces every
file under a theme's name on every upload, so after a Deploy only the theme on the site is that upload.

### Story 7.22: Artifacts, retention and pinning

As a user relying on rollback,
I want to know exactly how many versions I have and keep the ones that matter,
So that a list that looks complete actually is.

**Acceptance Criteria:**

**Given** a successful compile
**When** the artifact is stored
**Then** the zip goes to a `deploy-artifacts` bucket, **excluded from the user's asset quota**, retained **last 10
per project on Pro and last 3 on Free**
**And** **the limit is stated, not implied**: the count is printed on both plans, alongside the reason it is a
real bound — **these artifacts are not regenerable**, because rebuilding an old design against today's library
produces a different theme, which is why rollback replays a stored file rather than recompiling
**And** **the history never shows a version it cannot restore**: a pruned artifact is **absent from the list,
never a greyed row with a dead Restore button**
**And** **at most N−1 versions may be pinned** — 9 of 10 on Pro, 2 of 3 on Free — **enforced in the database**, so
deploying can never be blocked by pinning
**And** the pin control therefore needs a **visible refusal with its reason** rather than a silent failure, and
**unpinning is always allowed by design**, so nobody can trap themselves
**And** **pinned versions count against the same total**
**And** **the pre-Inflozo snapshot is outside this count entirely** and is listed as the site's original theme
rather than as a version
**And** artifacts are **immutable** (NFR-4), and durability is stated per store — **Storage is not Postgres**
(AD-29).
**And** *(given an owner by Story 7.18a's Review, 2026-10-19)* a deploy's version stays "the next number" once old
deploys are pruned: Story 7.18a counts this project's uploaded and live deploys plus one, which pruning stops and a deploy
failed after Ghost took it skips, so the number becomes the highest stored version plus one, read from a record retention
never deletes (DW-372).
**And** *(given an owner by Story 7.18b's Review, 2026-10-19)* a stored zip nothing can ship is pruned too: a Ship it Story
7.18b refused because the project's site changed (DW-374) marks its deploy failed and keeps the zip, and a check left resting
on the old site after a switch keeps its own (DW-380).
**And** *(given an owner by Story 7.21's Dev, 2026-11-24)* the drift check's live copy (`deploy-artifacts/{projectId}/live/
{siteId}.zip`, one per project × site, overwritten by each found drift) is **outside this count**, like the pre-Inflozo
snapshot, and is never listed as a version; and pruning **never removes the drift baseline's `content_manifest`** — the newest
upload Ghost accepted from this project to each site (R-287) — or the next check would compare the site with an older upload
and report Inflozo's own changes as drift.
**And** *(given an owner by Story 7.21's Review, 2026-11-24)* a live theme past the size the buckets keep never fails the
Pre-flight that found its drift: the live copy is not kept, and D3a is drawn without its Download (DW-396)

**FRs:** FR-J7. · **Frame:** `D2 Deploy History Completed.dc.html` D2a · D2b. · **Owner test:** yes.

### Story 7.23a: Roll back and Re-activate from History

*(Story 7.23 split by its Question 1 — owner, 2026-11-25, **R-290**: this card keeps the history's Roll back and
Re-activate; **Story 7.23b**, straight after it, takes restoring the original theme, and **Story 7.23c**, after that, the
phone's Deploy history card, each criterion word for word. The criteria naming rollback and restore alike are in both 7.23a
and 7.23b.)*

As a user who just shipped something wrong,
I want one click back,
So that regret is cheap.

**Acceptance Criteria:**

**Given** deploy history per project × site
**When** I open it
**Then** each row lists version, timestamp, gscan summary and an active badge, and **any retained artifact
redeploys in one click**
**And** each row carries a **pin control** obeying the three retention rules
**And** the list carries **two rows that are not ordinary versions**: **the pre-Inflozo snapshot**, above the
versions, outside the count, actioned as **restore original** *(→ Story 7.23b, R-290)*; and an **`uploaded`-but-not-`activated` row**,
shown **without an active badge** and actioned as **re-activate rather than as a recompile**
**And** **rollback is exempt from the Pro exit gating** — restoring an artifact that already ran is always
allowed, on any plan
**And** **rollback and snapshot restore redeploy stored artifacts, not the working document, so they never
require the edit lock**
**And** *(Story 7.21's Dev, 2026-11-24, under R-287)* a rollback or a restore that **uploads a stored artefact records that
upload as the newest accepted one** — a `deploys` row with status `uploaded` or `live` carrying **the artefact's own
`content_manifest`** — because Ghost replaces every file under the theme's name on that upload, and the next drift check
compares the site with the newest upload Ghost accepted (`deploys.baseline`)
**And** the Roll back confirm **opens with focus on the cancelling action** (UX-DR14)
**And** with no deploys the empty state is "Nothing shipped yet" **and the limit is stated anyway** (UX-DR6)
**And** the screens match S8e and D2a Pro pinning, D2b pin refusal and D2c Free.
**And** *(Story 7.22's Dev, 2026-11-25)* **the drawer is 7.22's** (`components/editor/deploy-history.tsx`, opened by the bar's
clock from 1366 up and by Ship it ▾ → History at every width): its header, D2a's compact row for every version with the Live
badge, the pin with D2b's refusal (`pin_version`, N−1), the limit line, the empty state and a failed read. **This story adds**
D2a's expanded rows (thumbnail, Changed line, by-line, Roll back), the original-theme row *(→ 7.23b)*, D2d's Re-activate row, S8e's Roll
back confirm and the phone card *(→ 7.23c)* — and S8e's full clock tooltip, "History — every version, one click back", and the ▾ row's
"rollback" in its caption, both held back until Roll back exists
**And** *(Story 7.22's Dev)* **one list per project, across every site** (FR-J7 counts per project): a row of another site says
"on {host}" and this story decides what its Roll back does there — the frozen name is per site
**And** *(Story 7.22's Dev)* **a rollback row that shares its object with an older row prunes by object**: today every row names
its own `{projectId}/{deployId}.zip` and the prune clears a pointer and removes that key; once a rollback records an upload of a
STORED artefact, two rows can name one object, so the prune must remove an object only when no remaining row names it
(`server/retention.ts`, `pruneProject`)
**And** *(DW-400, Story 7.22's Review, 2026-11-25)* **"newest" for retention is decided here, with the rows of two sites**: the
rule orders a project's stored versions by `deploys.created_at`, the Pre-flight's time, so a check made before a re-link and
shipped after one can be pruned the moment Ghost accepts it; this story decides whether newest is the upload Ghost accepted, and
what the row's time label says after a stale re-make (`lib/retention.ts`' `newestFirst`)
**And** *(Story 7.23a's Review — owner, 2026-11-25, R-291)* a Roll back runs FR-J16's drift check first, in its confirm: it
says "Comparing with your live theme…" while it reads, then D3c's line, or D3a's list with "Download the live theme first" and
the Roll back still available, or D3b's "couldn't verify" with its reason and the Roll back going on; Re-activate runs none

**FRs:** FR-J9. · **Frame:** `S8 Deploy.dc.html` S8e · `D2 Deploy History Completed.dc.html` D2a · D2b · D2c · D2d (the
Re-activate row). · **Owner test:** yes. · **Verification:** a real rollback on T1 and T3 (R-82) *(T3's half postponed to
DW-326's pass, R-238)*.

### Story 7.23b: Restore original

*(Split from Story 7.23 by its Question 1 — owner, 2026-11-25, **R-290**. Every criterion below moved here word for word,
or is pasted from Story 7.23a where it names restore as well as rollback, but the last, which is R-290's own; it runs
straight after Story 7.23a, whose History drawer it adds a row to.)*

As a user whose site Inflozo's theme replaced,
I want one click to put my original theme back,
So that trying Inflozo never costs me the site I had.

**Acceptance Criteria:**

**Given** deploy history per project × site, on a site with a pre-Inflozo snapshot (Story 7.20a)
**When** I open it
**Then** the list carries **two rows that are not ordinary versions**: **the pre-Inflozo snapshot**, above the
versions, outside the count, actioned as **restore original**; and an **`uploaded`-but-not-`activated` row**,
shown **without an active badge** and actioned as **re-activate rather than as a recompile** *(Story 7.23a's, R-290)*
**And** **rollback is exempt from the Pro exit gating** — restoring an artifact that already ran is always
allowed, on any plan
**And** **rollback and snapshot restore redeploy stored artifacts, not the working document, so they never
require the edit lock**
**And** *(moved from Story 7.20 by its Question 1 — owner, 2026-10-26, R-281)* restoring is a one-click redeploy that skips *Inflozo's* gscan gate — but **Ghost validates every upload
with its own gscan**, so an old fork can be rejected on the way back in; that case has a designed fallback too,
offering the zip as a download and pointing at Settings → Design
**And** *(R-284 — owner, 2026-10-26, Story 7.20a's Question 5)* "Restore original" puts back the site's one saved
snapshot, which is **the theme Inflozo replaced most recently**: Story 7.20a's Theme Download and the first upload after
every linked project is deleted each replace it with the non-Inflozo theme live then
**And** *(DW-389, Story 7.20's Create, 2026-10-26)* Ghost refuses an upload named `casper.zip` or `source.zip` on both
majors and never deletes either, so restoring a default theme as the original is an activation of Ghost's installed copy,
never a re-upload of the snapshot
**And** *(DW-391, Story 7.20a's Review, 2026-10-26)* the snapshot's download is followed so that a failure of Story 2.5's
route — a 404 when the row has gone, a 502 when signing fails, the sign-in redirect — is said where the button is and never
replaces the page; one way for D2a's original-theme row and the Backup step's Theme Download (`deploy-wizard.tsx`
`follow`)
**And** *(DW-391, extended by Story 7.21's Review, 2026-11-24)* the same way serves D3a's **Download the live theme first**
(`#deploy-drift-download` → `projects/[id]/deploy/live`): its 404, 502 and sign-in redirect are said under the button, never in
place of the editor
**And** *(Story 7.21's Dev, 2026-11-24, under R-287)* a rollback or a restore that **uploads a stored artefact records that
upload as the newest accepted one** — a `deploys` row with status `uploaded` or `live` carrying **the artefact's own
`content_manifest`** — because Ghost replaces every file under the theme's name on that upload, and the next drift check
compares the site with the newest upload Ghost accepted (`deploys.baseline`)
**And** *(Story 7.22's Dev, 2026-11-25, moved by R-290)* **this story adds** the original-theme row
**And** the original-theme row matches D2a (R-290).
**And** *(Story 7.23a's Review, 2026-11-25 — an open question for this story's Create)* R-291 made a Roll back run FR-J16's drift
check first, its confirm listing any drift with the live theme's download; whether Restore original, which also replaces the
theme on the site, runs the same check is this story's to ask the owner (R-83) — *ruled at its Create (owner, 2026-11-26,
**R-292**, Question 1 option 1): Restore original switches on the copy of the old theme Ghost already holds, and uploads the
saved copy only when Ghost no longer has it (Casper and Source only ever activated); nothing on the site is overwritten, so it
runs no check and has no confirm, and 7.23a's Re-activate is the undo*

**FRs:** FR-J9 (restore original) · FR-J13 (the snapshot's restore). · **Frame:** `D2 Deploy History Completed.dc.html` D2a
(the original-theme row). · **Owner test:** yes. · **Verification:** a real snapshot restored on T1 (moved from Story 7.20,
R-281; from Story 7.23, R-290).

### Story 7.23c: The phone's Deploy history card

*(Split from Story 7.23 by its Question 1 — owner, 2026-11-25, **R-290**. The criteria below moved here word for word, but
the last, which is R-290's own; it runs after Story 7.23b, and its Roll back is Story 7.23a's.)*

As a user who opens a project on a phone,
I want the live version and a one-tap Roll back to the one before it,
So that a bad ship can be undone wherever I am.

**Acceptance Criteria:**

**Given** a project opened on a phone (Story 5.22's Small Screen Notice)
**When** the notice shows
**Then** the project's deploy history with one-tap rollback is one of its rows *(Story 5.22's card: "one row today, Your
sites; Stories 7.23 and 12.5 add theirs — R-118")*
**And** the history is reachable from a phone, because it is what the Small Screen Notice offers, and this story adds
D4f's Deploy history card to that notice — the live version and a one-tap Roll back to the one before it — which Story
5.22 built without it (R-118)
**And** *(Story 7.22's Dev, 2026-11-25, moved by R-290)* **this story adds** the phone card
**And** the card matches D4f at 390 (R-290).

**FRs:** FR-J9 (from a phone, R-118). · **Frame:** `D4 Dashboard Sheets and Blocks.dc.html` D4f `:401-413` (the Deploy
history card). · **Owner test:** yes. · **Verification:** the card's Roll back on production and T1, at 390 with a coarse
pointer (R-82).

### Story 7.24: Theme naming, frozen per site

As a user with several projects and sites,
I want theme names that never collide or orphan,
So that rollback history stays coherent.

**Acceptance Criteria:**

**Given** a first deploy
**When** the theme name is set
**Then** it is `inflozo-{project-slug}` with **auto-incremented semver per deploy**, shown in Ghost Admin and the
history list
**And** **the name freezes per site at the project's first deploy to that site**, each site getting its own frozen
name, and deploying the project to a different site later freezes a fresh name there
**And** **renaming the project afterwards changes its display name in Inflozo only**, so renames never orphan old
themes in Ghost Admin
**And** **the name also freezes on a deploy-only upload**, because the name is claimed the moment a theme lands
— matching the snapshot trigger, so the two rules agree by design rather than by coincidence
**And** uniqueness is scoped to what Inflozo can know: Ghost blocks `GET /themes/` for Custom Integration tokens,
so the frozen name is tracked in Inflozo's own **per-project × site binding record, exempt from artifact
pruning**, so pruning can never lose it and re-derive a fresh name
**And** a collision between two Inflozo projects on one site **auto-resolves with a slug suffix, surfaced to the
user, and never deadlocks**
**And** a collision with a theme Inflozo did not deploy cannot be detected in advance, so **the first-deploy
confirmation names the exact theme that will be created** so the user can catch it
**And** the confirm matches D1a, including its permanence line.
**And** *(R-294, owner, 2026-11-27, Story 7.24's Review)* when the theme lands under another name than D1a's box showed (claimed
meanwhile), the ending — Live, or D2e/D2f — says so in one sentence: "It was uploaded as {shipped}, because {shown} was taken by
another Inflozo project meanwhile."

**FRs:** FR-J10. · **Frame:** `D1 First-Deploy Gates.dc.html` D1a. · **Owner test:** yes.

### Story 7.25: Rate limits, the compile budget and the advisory lock

As the platform,
I want deploys serialized and counted honestly,
So that a runaway is visible and two projects never interleave on one site.

**Acceptance Criteria:**

**Given** deploys and exports
**When** the limit is applied
**Then** deploys are rate-limited **10/hour per site** and are idempotent
**And** **the count is per-account over compiles, whatever they are called**, with the per-site deploy limit
sitting inside it — because export runs **the same compile pipeline** and writes a row with a null `site_id`, so a
per-site count would miss it entirely and an account could compile without limit by exporting
**And** the per-account compile budget is **billing hygiene, not capacity**, sized against a measured number —
one deploy costs $0.000427 — and sized to be invisible to every honest user
**And** **deploy + activate holds a per-site Postgres advisory lock**, so two projects targeting the same site
**serialize rather than interleave** — theme activation is globally stateful and **a rate limit is not a mutex**
**And** a failed upload **never leaves a partially active theme**
**And** **the §4 test targets are exempt from the rate limit**, because a single DoD run is 30 serialized deploys
which the limit alone would stretch past three hours before compile time.
**And** *(given an owner by Story 7.18's Create, 2026-10-18 — R-254, R-259)* the lock's span also covers `offerRoutes`, which
Story 7.18a's Ship it runs after activation; `apps/web/server/ghost-admin/db.ts` holds ONE pooled connection, and a `begin`
block on it may not call `sql()`, which `call()` does for its decrypt and audit rows — so the lock cannot simply wrap the
upload there, and this story's Create settles how it is held.
**And** *(given an owner by Story 7.18a's Review, 2026-10-19)* a Pre-flight never runs beside another of the same project
to the same site: Story 7.18a's `start` abandons only a check resting at `awaiting_ship`, so one still compiling or checking
runs on beside the new one (DW-373).
**And** *(given an owner by Story 7.18b's Review, 2026-10-19)* a switch never moves a site while a deploy to it is uploading
or activating: Story 7.18b's `switchSite` and Ship it's re-read of the link (DW-374) do not see a job already past its claim, so
the switch takes the site's lock, or waits for the job moving on it (DW-379).
**And** *(given an owner by Story 7.23a's Dev, 2026-11-25)* the History drawer's put-back — Roll back and Re-activate
(`apps/web/server/deploy/put-back.ts`), which upload and activate a stored artefact with no `deploy_jobs` row — takes the same
per-site lock: today it refuses while a ship of the project × site is moving, and a ship that starts during a put-back can
still race it (Ghost answers `EEXIST` to one of them, `deploy_running`); the lock closes that race — and *(Story 7.23a's Review,
2026-11-25)* the race of two put-backs at once on one site (two tabs, or a session reading along, which R-192 lets act).
*(Story 7.23b's Dev, 2026-11-26)* Restore original (`restoreOriginal`, the same file) takes the same lock beside the put-back: it
activates the site's saved original, or uploads it under its own name when Ghost no longer holds it, with no `deploy_jobs` row,
and today refuses `busy` the same way.
**And** *(Raised by Story 7.24's Create, 2026-11-27)* AD-19's lock is keyed on `site_id`, a site RECORD — and since Story 7.24
"one site" for a theme's name is one Ghost, whichever account connected it (`server/deploy/held-names.ts` reads every account's
bindings at the same address). Two accounts shipping to one Ghost hold two records, so a lock on `site_id` does not serialize
them, and both can resolve the same free `inflozo-{slug}` in the same minutes, the second upload replacing the first's theme
(`unique (site_id, theme_name)` is per record). Key the lock on the site's address, or say why not.
**And** *(Story 7.25's Create, 2026-11-27 — R-295)* the per-account compile budget is **60 compiles an hour, on every
plan**.

**FRs:** FR-J11. · **Owner test:** none.

### Story 7.26: Theme ZIP export

As a user who wants to leave, or to install by hand,
I want to download my theme on any plan,
So that read-only never means locked in.

**Acceptance Criteria:**

**Given** any project
**When** I export
**Then** I download its compiled theme zip, **Free included** — **including a project that is read-only because
the account is over its Free project cap**, because read-only means not editable, never locked in
**And** a project containing Pro sections on a Free account is blocked per the exit rule, and **export gating
mirrors deploy gating exactly**
**And** **every export is recorded** — project, version, timestamp — because setting keys freeze "once deployed
**or exported**" and that rule needs a fact to test against
**And** export requires the edit lock, and from a read-only session it first prompts a take-over
**And** the exported theme includes the `locales/` files.
**And** B15's Preview-only card gains the frame's **Export theme zip** beside **Re-check plan** and a greyed **Ship it** with its reason, `PREVIEW_COPY.body` regains its export sentence, and `probe-rule.test.ts`'s absence assertion flips in the same change (DW-60).

**And** *(the owner's rulings at Story 7.26's Review, 2026-11-29)* **R-297**: the action has one name, the ▾ row's **Download theme** —
on B15's button (the frame's Export theme zip), in D8g, in the budget's sentence, in B15's body and in README; **R-298**: B15's
Download theme is not drawn on a phone; **R-299**: one project per site (`projects_linked_site_id_key`, DW-69), so B15 offers the one
linked project's download and no several-projects menu.

**FRs:** FR-J12. · **Frame:** `S8 Deploy.dc.html` S8a · S8e (Ship it ▾), and `S8 Deploy.dc.html` S8a′ where the destination is Preview-only and export replaces deploy. · **Owner test:** yes.
**And** *(DW-336 — from Story 7.1's review, 2026-10-06)* a layer named `con`, `nul`, `aux`, `prn`, `com1`… slugs
to a partial file Windows cannot extract from the zip; the export suffixes such a slug, or the download states that
the zip is not for Windows.
**And** *(DW-346 — from Story 7.5's Create, 2026-10-08)* the theme's `README.md` states, after Story 7.5's Scripts
section, the **install steps**, the **Style Pack and font pairing in use**, and **where to re-import** (prd.md §7.4); the
`routes.yaml` step stays Story 7.17's and the credit Story 7.28's. The owner test opens the exported zip and reads it.
**And** *(DW-405 — from Story 7.23b's review, 2026-11-26)* the export's download, a signed URL, follows DW-391's one way
(`followSigned`, `lib/signed-download.ts`), and the Sites page's original-theme Download joins it — a 404, a 502 or the sign-in
said beside the button, never in place of the page; the Backup step's Theme row says its failure in the same mounted
`role="status"` line and colour as the other Downloads.
**And** *(Story 7.25's Dev, 2026-11-27 — R-295)* the export runs on a `deploy_jobs` row with `site_id` null — the same compile
pipeline, one job row per export — and asks `compileBudget` (`apps/web/server/deploy/run.ts`) first, so an account's exports and
its Run checks share R-295's one budget (`ACCOUNT_COMPILES_PER_HOUR`, `apps/web/lib/deploy.ts`); `exports` rows are never what
the budget counts. A refused export says `DEPLOY_WORDS.budget`'s first sentence, with when it can export again *(R-297: "You can
download your theme again in {n}.")*.
**And** *(given an owner by Story 7.25's Review, 2026-11-27)* a project's job rows are deleted with the project
(`deploy_jobs.project_id … on delete cascade`), so deleting projects frees budget: decide whether the budget counts a row that
outlives its project (a per-account counter, or `on delete set null`) — a Schema change, asked of the owner if it costs the
customer anything (DW-409)

### Story 7.27a: Library updates and the consent step

*(Story 7.27 split by its Question 1 — owner, 2026-11-30, **R-300**: this card keeps the library release, its record and the
consent step; **Story 7.27b**, straight after it, takes the backward-compatibility contract, the failed-migration fallback and
the compatibility redeploy's exemption, each criterion word for word. The record's compatibility/library-update criterion is in
both.)*

As a user redeploying a year later,
I want to be told what changed before it ships,
So that a live site never changes except through something I chose.

**Acceptance Criteria:**

**Given** a project whose last deploy used an older library
**When** I deploy
**Then** the project shows an **"Updates available"** notice with a **human-readable summary generated from a
machine-readable library changelog** — one entry per change carrying its kind (new design · superseded design ·
schema migration · catalog key · Style Pack), the ids it touches and one line of prose — **grouped by category
and naming the project's affected placed sections**
**And** "advanced beyond" is a **fact rather than a guess**, because **each deploy records its library version and
the variant manifest it shipped** on its deploy row
**And** **compiles always use the current library version** — a single live library, no per-project pinning — so
**any redeploy includes all library changes since the last deploy**, and there is no way to redeploy without them
**And** because the update is inseparable from the redeploy, **a mandatory confirm step lists the changes before
compile proceeds**
**And** *(R-301, owner, 2026-11-30)* **only a change that reaches the project's site asks**: an entry naming a design in the
last deploy's variant manifest (or its category), the project's Style Pack, or a part every theme carries; a new or superseded
design elsewhere shows no notice and adds no confirm step, and the deploy still records the current library version
**And** **a live site never changes except through a user-initiated redeploy plus this confirmation**, with one
exemption: the compatibility redeploy, which re-ships a design that already ran — and **that exemption is narrow
and carries only the compatibility fix**, never a pending library advance, a Style Pack change or an unconfirmed
design update *(the exemption's path → Story 7.27c, R-300 and R-303; until it lands every redeploy a pending release touches asks)*
**And** the deploy record **distinguishes a compatibility redeploy from a library-update redeploy**, so the two
cannot be conflated after the fact *(R-300: in 7.27c too, by R-303 — 7.27a writes `library_update`, 7.27c `compat_redeploy`)*
**And** the backward-compatibility contract holds: **designs are never deleted, only superseded** — hidden from
the Picker, placed instances keep rendering — schema changes are append-only or ship a migration map, and the
string catalog is inside the contract too *(→ Story 7.27b, R-300)*
**And** because designs are never deleted, **a placed section can fail to resolve only when a schema migration
fails**: that case, and only that case, degrades to **the design in the same category sharing the instance's
`bindingContext` and `compileTarget` with the greatest content-schema overlap**, with a visible notice — **never
a silent re-render, never a failed load, and no deletion path to build** *(→ Story 7.27b, R-300)*
**And** user-facing copy about the library is **count-agnostic** — "hundreds of gorgeous sections" — because the
count moves monthly
**And** the notice matches B14a and the confirm matches B14b as re-specified.
**And** *(given an owner by Story 7.7's Create, 2026-10-09)* **a gscan pin moves only as a library release**: a change
to `GSCAN` (`@inflozo/theme-compiler/gate`) reaches a live site only through its owner's redeploy and this consent
step — step 5 of the bump procedure in `packages/theme-compiler/fixtures/gscan/README.md`.
**And** *(moved from Story 10.54 by Story 7.27's Question 3 — owner, 2026-11-30, **R-302**)* A17 #1's author photo
(`a17-1__photo`) takes its `loading` from the spec — today it loads eagerly inside a card whose picture is `lazy` (DW-348, from
Story 7.6's Create, 2026-10-08: `loading` is each design's own attribute, since the compiler cannot see the fold) — as
`loading="lazy"`, the library's first release with an entry, so the owner's test sees the notice and the confirm on a real change.

**FRs:** FR-J14. · **Frame:** `B Missing Surfaces.dc.html` B14a · B14b. · **Owner test:** yes.

### Story 7.27b: The backward-compatibility contract

*(Split from Story 7.27 by its Question 1 — owner, 2026-11-30, **R-300**. Every criterion below moved here word for word, or
is pasted from Story 7.27a where it names both redeploys, but the dated finding, which is R-300's own; it runs straight after
Story 7.27a, whose changelog and deploy record it builds on. Split again by its own Question 1 — owner, 2026-11-30, **R-303**:
the compatibility redeploy and its record moved to **Story 7.27c**, straight after this one, word for word.)*

As a user whose site was built from designs Inflozo keeps improving,
I want the library to change without ever breaking a section I placed,
So that a redeploy a year later still ships the site I designed.

**Acceptance Criteria:**

**Given** a library release after a project's last deploy (Story 7.27a's changelog)
**When** the project is opened, compiled or redeployed
**Then** the backward-compatibility contract holds: **designs are never deleted, only superseded** — hidden from
the Picker, placed instances keep rendering — schema changes are append-only or ship a migration map, and the
string catalog is inside the contract too
**And** because designs are never deleted, **a placed section can fail to resolve only when a schema migration
fails**: that case, and only that case, degrades to **the design in the same category sharing the instance's
`bindingContext` and `compileTarget` with the greatest content-schema overlap**, with a visible notice — **never
a silent re-render, never a failed load, and no deletion path to build**
**And** *(R-300's finding, Story 7.27's Create, 2026-11-30)* `contentSchema` is the category's union, so every design in a
category has the same content schema and "greatest content-schema overlap" never decides between candidates; this story's
Create states the tie-break, or asks the owner (R-83) — today an unknown design id fails the editor's load (`read.ts`'
`docRefusal`) and the compile (`staleDesign`), which is the failed load this criterion forbids
**And** **a live site never changes except through a user-initiated redeploy plus this confirmation**, with one
exemption: the compatibility redeploy, which re-ships a design that already ran — and **that exemption is narrow
and carries only the compatibility fix**, never a pending library advance, a Style Pack change or an unconfirmed
design update *(→ Story 7.27c, R-303)*
**And** the deploy record **distinguishes a compatibility redeploy from a library-update redeploy**, so the two
cannot be conflated after the fact *(pasted from Story 7.27a, R-300: this story writes `deploys.kind = 'compat_redeploy'`)*
*(→ Story 7.27c, R-303)*

**FRs:** FR-J14 (the contract). · **Frame:** none drawn for the fallback's notice — extrapolated at this story's Create from
the nearest drawn notice (R-74): D5a's Layers row, as Story 5.19's feedless note is. · **Owner test:** yes.

### Story 7.27c: The compatibility redeploy

*(Split from Story 7.27b by its Question 1 — owner, 2026-11-30, **R-303**. Both criteria below moved here word for word from
Story 7.27b, the second pasted there from Story 7.27a; the dated finding is Story 7.27b's Create's. It runs straight after
Story 7.27b, whose contract it relies on, and before Story 9.1, whose compatibility watch recommends a redeploy.)*

As a user whose live site a Ghost update has broken,
I want to redeploy only the fix Inflozo shipped for it,
So that staying compatible never makes me accept anything else.

**Acceptance Criteria:**

**Given** a library release after a project's last deploy (Story 7.27a's changelog) whose only change reaching the project's
site is a compatibility fix
**When** the user redeploys
**Then** **a live site never changes except through a user-initiated redeploy plus this confirmation**, with one
exemption: the compatibility redeploy, which re-ships a design that already ran — and **that exemption is narrow
and carries only the compatibility fix**, never a pending library advance, a Style Pack change or an unconfirmed
design update
**And** the deploy record **distinguishes a compatibility redeploy from a library-update redeploy**, so the two
cannot be conflated after the fact *(pasted from Story 7.27a, R-300: this story writes `deploys.kind = 'compat_redeploy'`)*
**And** *(Story 7.27b's Create, 2026-11-30 — what the path needs, found there)* FR-C5's exemption has three parts — no edit
lock (FR-D18), no FR-J14 confirm, and no FR-L3 Pro-section exit block on a lapsed account — and "a redeploy that would also
carry unshipped editor changes is an ordinary deploy and is gated normally". Nothing built answers any of them yet: the
changelog has no kind for a compatibility fix (`ENTRY_KINDS`), nothing records that a project holds no unshipped change since
drift's baseline (`inputs_sha256` hashes the app's release in, so it moves with every app deploy), the deploy route refuses
Pre-flight and Ship it without the lock (`deploy/route.ts`' 423), and no frame draws the press. This story's Create decides
each — a database change pushes first as `Schema` (R-99) — and its owner test names how a compatibility fix reaches production
when none exists before Story 9.1's watch finds one *(R-304, owner, 2026-11-30: none is pretended — this story's owner test checks
that an ordinary redeploy is unchanged, and the first test of Redeploy the fix moves to Story 9.1 on the first real fix)*.

**And** *(given an owner by Story 7.27b's Review, 2026-11-30)* this story's Create puts to the owner (R-83) what a project shows
when a stored section's whole category is unknown to the app (a rollback past a release that added the category), or when every
design of its category offered on that template is superseded — today `resolveDoc` finds no nearest design and `docRefusal` stops
the editor, the export and Ship it, the frozen "Nothing fits" row of Story 7.27b — and whether the release guard refuses a release
that supersedes the last design of a category offered on a file (DW-414) *(R-305, owner, 2026-11-30: the guard refuses it, built
here; a rollback past a new category keeps today's refusal, and the release guide says roll forward)*

**FRs:** FR-C5 (the compatibility redeploy). · **Frame:** none drawn — extrapolated at this story's Create from the nearest
drawn surface (R-74). · **Owner test:** yes.

### Story 7.28: Credits and white-label

As a Pro user,
I want to remove the credit from my own site,
So that the theme is mine.

**Acceptance Criteria:**

**Given** a generated theme
**When** it is emitted
**Then** it includes a "Built with Inflozo" credit in **both README.md and the theme footer** by default *(R-307, owner,
2026-12-01: the footer's link to inflozo.com is `rel="nofollow"`)*
**And** **Pro accounts can disable both per project; Free deploys and exports always retain credits**
**And** the A3 footer sections' credit toggle **is this same per-project setting surfaced in context** —
Pro-gated, **locked on for Free with the reason shown**, "Credits stay on with the Free plan." *(→ Story 9.9, word for
word, R-308: no footer design exists before it)*
**And** **if a Free design has no visible footer section, the compiler appends a minimal credit line to
`default.hbs`'s footer region**
**And** what the credit *says* is not a question: `credit.*` is a locked catalog namespace on both plans
**And** the toggle matches D6a Pro and D6b Free greyed with its reason (UX-DR3).
**And** *(given an owner by Story 7.26's Review, 2026-11-29)* README already names the builder in one sentence, Story 7.26's
"Changing this theme" ("This theme was built in Inflozo from the project “…” …", `README_MARK` in
`packages/theme-compiler/src/compile.ts`, exempted from the fingerprint scans as a named mark). A Pro project with credits off
must carry no builder's name anywhere, so this story decides that sentence's form with the credit off (worded without the name,
or the section dropped) and takes `README_MARK`'s exemption out of the scans for such a project *(R-306, owner, 2026-12-01:
"anywhere" is every word a person reads — the footer line, README's credit, README's sentence worded without the name, and the
locale files' `credit.*`; the theme's name (FR-J10), `package.json`'s `author` (Story 7.2's Question 3) and FR-J13's marker stay,
and Ghost serves none of them to visitors)*.

**FRs:** FR-J15. · **Frame:** `D6 Theme Settings Completed.dc.html` D6a · D6b. · **Owner test:** yes.

### Story 7.29: Deploy-time asset bundling

As a generated theme,
I want the images it references inside it,
So that the site does not depend on Inflozo's CDN after deploy.

**Acceptance Criteria:**

**Given** a deploy
**When** the zip is assembled
**Then** referenced assets are **bundled into the zip**, and the editor serves them from the Supabase Storage CDN
before that
**And** bundled assets carry the fixed rendition set, **never Ghost's `image_sizes` map**, because Ghost never
resizes theme-bundled assets and a `srcset` built from the wrong set is a live defect
**And** nothing large crosses a function boundary (AD-13).
**And** *(moved word for word from Story 7.4 by its Question 1, owner, 2026-10-08 — no picture of the customer's can sit
in a section until Epic 8, and Pre-flight, where the size check speaks, is Story 7.18a's; this story's planning decides how
to prove both before Epic 8's pictures exist)* **only assets actually referenced** are copied into `assets/images/` with
content-hashed filenames, **each as a fixed rendition set — 400 / 800 / 1600 px plus the original** — so `srcset` has
real files behind it
**And** *(moved word for word from Story 7.4, as above)* the **theme-size budget is enforced and surfaced pre-deploy** —
total zip, per-entry and uncompressed total — because Ghost rejects oversized uploads with `COMPRESSED_TOO_LARGE`,
`ENTRY_TOO_LARGE` and `TOTAL_TOO_LARGE`; the real limits are **probed on the §4 targets** and the budget set below the
lowest observed, and a project over budget is told **which assets are responsible before it attempts a deploy**
**And** *(moved word for word from Story 7.4, DW-108's budget half)* the inline icons' bytes count in the theme-size
budget (R-26, DW-108).
**And** *(moved word for word from Story 7.6 at its Dev, 2026-10-08, following the pictures Story 7.4's Question 1 moved
here)* a bundled picture's theme-authored `srcset` is composed "from the rendition set for bundled assets" — the 400 /
800 / 1600 px + original files above, never `image_sizes` — on a tag that carries its design's `sizes`, which Story 7.6's
`checkGhostMarkup` refuses a `srcset` without.
**And** *(given an owner by Story 7.10's Review, 2026-10-10 — DW-354)* a picture promoted to a Ghost setting on a section that has its own picture asks for its sizes on both branches: `srcset` reads `srcsetExpr` of the setting while it is set and the bundled rendition set otherwise, on the tag that carries `sizes` (`core.ts`'s promoted picture, whose `ponytail:` note names this story).
**And** *(read in source at Story 7.4's Create, 2026-10-08 — its Facts 5 and 6)* Ghost 6.58.0's `theme.uploadLimits`
defaults (`shared/config/defaults.json`) are host-configurable: 1 GiB compressed — multer's `fileSize` →
`COMPRESSED_TOO_LARGE` (`server/web/api/middleware/upload.js`); 512 MiB per entry and 4 GiB in total — gscan's
`checkZip` limits → `@tryghost/zip`'s `ENTRY_TOO_LARGE` and `TOTAL_TOO_LARGE` (`server/services/themes/validate.js`), the
same extract refusing a name of 254 bytes or more, and a symlink; each error carries `errorDetails.limitBytes`. Ghost
5.130.6 has no `uploadLimits` key, and gscan 4.49.7 extracts with no limit. Ghost-CLI's nginx takes 1g on the SSL vhost
(MEASUREMENTS §15h). Ghost(Pro)'s "5 MB" is its **media** limit (`ghost.org/help/media-file-size-limits`, read
2026-10-08: Starter 5 MB, Publisher 100 MB, Business 250 MB, Custom 1 GB), and it names no theme limit.
**And** *(as landed, Story 7.29's Dev, 2026-12-01)* the shell reads the owner's `assets` rows its visible sections' image props name
(`user_id` the owner's; another account's id is unset) and downloads the fixed set's objects only under the budget's guard (each picture's original,
`bytes`, once per file — R-311, Story 7.29's Question 3), and only when a compile follows; the compile names each file `images/{hash16}[-{400|800|1600}].{ext}` from the row and copies only those an emitted
template writes in `{{asset}}`; `srcset` is the fixed widths and the original's, ascending, on a tag carrying `sizes`, and the
promoted picture asks on both branches (DW-354, done); `THEME_BUDGET` (45 / 230 / 230 MiB, R-310) is judged by `themeBudget` over the
zip Pre-flight and the export would store, its finding `theme-too-big` in the quality verdict naming the images, Icons (DW-108,
done), Fonts and Everything else, Ship it greyed by the check rows' path; the canvas draws an owner's image through a signed 302
(AD-13). Ghost 6.58.0's total limit is recorded from source (`@tryghost/zip` writes each entry before the total is checked), the rest
probed by `record-theme-assembly.py`'s MEASUREMENTS §94; Ghost(Pro)'s theme limit is DW-421's, Story 15.7's.

**FRs:** FR-K5; FR-J3's pictures and theme-size budget (from Story 7.4); FR-J5's bundled-asset `srcset` (from Story 7.6). · **Frame:** `S8 Deploy.dc.html` S8b — the
over-budget message surfaces in Pre-flight (from Story 7.4). · **Owner test:** none — the over-budget message's hand test
(Story 7.4's, moved here word for word) moved on, word for word, to Story 9.1 with the test of the owner's logo packed into the
theme, by Question 1 (owner, 2026-12-01, R-309); the theme-size budget is **45 MiB** zipped, under the store's 50 MiB, by
Question 2 (owner, 2026-12-01, R-310). · **Verification:** a deployed theme on T1 rendering its bundled images; upload limits
probed on T1 (R-238 — the Ghost 5 half is DW-326's).

### Story 7.30: The post-deploy template-binding checklist

As a user who designed a membership page,
I want to be told the one step left and exactly what to click,
So that the last step is not a thing I had to already know.

**Acceptance Criteria:**

**Given** a deploy that emitted one or more `custom-*.hbs` files
**When** it succeeds
**Then** it ends on a **"one step left" card naming each emitted template, its exact filename and the exact
dropdown label Ghost will derive from it** — the transform is fixed, so the label is **shown rather than
guessed** — with the click-path in Ghost Admin and a deep link to the page editor of the connected site
**And** **it is a checklist, not a notification**: each template has a done-state the user marks themselves
**And** **Inflozo says plainly that it cannot verify the binding**, because the assignment lives on Ghost's page
row and the Content API does not expose which template a page selected — **saying "we can't see whether you did
this" is the honest version**
**And** **it is not a modal that must be dismissed to reach the confetti** — the deploy succeeded
**And** it is reachable afterwards from the template switcher and the site card
**And** **a project whose deploy emitted no custom template never sees the flow** — which is every starter's
first deploy, so the confetti stays clean
**And** one notification is raised when the flow is unopened a day after such a deploy — **once, never again**
**And** the card matches B19 as corrected.
**And** *(Story 7.30's Create, owner, 2026-12-01)* "each emitted template" is each emitted `custom-*.hbs` **that no route
shows** — one a route names is already served at its route and is not listed, though the card's sketch of Ghost's dropdown still
shows it (**R-312**); and a tick **carries from ship to ship** by site and filename, because Ghost keeps a page's choice across
theme swaps, so the success state draws the card **only while a row is unticked**, and the template switcher and the site card
hold it whenever the live deploy has a row (**R-313**).
**And** *(Story 7.30's Review, owner, 2026-12-01)* the card's example in steps 1 and 2 and the sketch is the first row still
unticked, else the first (**R-315**); and now that shipped names are recorded (DW-423), a shipped template's delete in the Routes
Manager says it can't be undone and its name can't be used again, and offers no Undo (**R-314**).

**FRs:** FR-I6. · **Frame:** `B Missing Surfaces.dc.html` B19. · **Owner test:** yes.

### Story 7.31: The deploy-failure email

As a user whose deploy failed while I was away,
I want to be told,
So that I find out from Inflozo rather than from my site.

**Acceptance Criteria:**

**Given** a failed deploy
**When** the failure is recorded
**Then** FR-P1's email (5) is sent via Resend
**And** **an upload that succeeded while activation failed sends no failure email**, because the theme uploaded,
the user is in the product looking at the result, and the state is recoverable in one click
**And** the outcome is also written to the notifications table by this epic (AD-25).
**And** *(given an owner by Story 7.18a's Review, 2026-10-19)* a failure after Ghost took the theme — the invocation's time
ran out mid-ship, or a database write after the upload failed twice — is never told as "before anything reached your site":
it gets its own sentence, asked of the owner (R-83), and the deploy's row is settled by the stage it reached (DW-376).
**And** *(Story 7.31's Create, owner, 2026-12-07)* that sentence is "We lost track of this deploy part-way, so your new theme may
already be on {host}. Check your site, and ship again if it isn't there." (**R-316**); and the shipping window is unchanged — S8c's
"You can keep editing — we'll ping you." and closing the window while it ships are **Story 13.4's**, with the bell (**R-317**).
**And** *(Story 7.31's Review, owner, 2026-12-07)* a deploy that died says nothing, by email or notification, once a newer version has
reached its site (**R-318**).

**FRs:** FR-P1 email (5). · **Frame:** none — a transactional email is not a drawn surface; the owner sees its in-product counterpart on `S8 Deploy.dc.html` S8d′ and in the notifications feed. · **Owner test:** yes. · **Verification:** a real forced failure on T3 and a real
Resend send (R-82).

### Story 7.32: Partial success — uploaded, not activated

As a user whose activation failed,
I want to be told the truth,
So that "failed" is not written over something that worked.

**Acceptance Criteria:**

**Given** an upload that succeeded while activation failed
**When** the outcome is recorded
**Then** it is a **partial success, not a failure**: the deploy row's `status` is **`uploaded`** and its
`activated` flag is **false**
**And** **(1)** the artifact is **retained** like any successful compile and appears in history **without an
active badge**, so a retry is a **one-click re-activation rather than a recompile**
**And** **(2)** the **theme name freezes**, because the name is claimed the moment a theme lands
**And** **(3)** the **drift baseline moves to this upload**, because drift compares against the newest upload Ghost
accepted under the frozen name, live or not — Ghost replaces every file under that name on every upload *(Story 7.21's
Create — owner, 2026-11-24, R-287; this read "the drift baseline does not move, because drift compares against what
Inflozo last put live, and an uploaded-but-inactive theme is not what visitors are served")*
**And** *(moved word for word to Story 7.18a by Story 7.18's Question 1 — owner, 2026-10-18, R-259: **(4)**, **(5)**, "the
wizard state matches D2e" and "the deploy-only ending matches D2f", with their one-click activate — "Deploy only" needs its
ending; this story keeps the history row)*
**And** **(6)** it **sends no deploy-failure email**
**And** the history row matches D2d. *(Built by Story 7.23a's Dev, 2026-11-25: D2d's row in the History drawer — the sky chip
"Uploaded, not live", the wizard's own D2e line and a one-press Re-activate, drawn for an `uploaded` row that is the newest upload
Ghost accepted for the project × site — and its Re-activate, `PUT activate` alone through `server/deploy/put-back.ts`. This story
keeps its other criteria.)*
**And** *(given an owner by Story 7.21's Review, 2026-11-24)* an upload Ghost kept whose answer was lost (its row `failed`) is
not left to read as drift: a found drift that matches a newer `failed` row's manifest exactly is clean against that version
(DW-397)
**And** *(given an owner by Story 7.31's Review, 2026-12-07)* Roll back, Re-activate and Restore original in History never say
"Something went wrong on our side before anything reached your site" once a write to Ghost was sent: they get their own sentence,
asked of the owner (R-83), because R-316's "ship again" does not fit a Roll back (DW-424)
**And** *(the same)* an activation whose answer Inflozo lost is never told as "nothing on your site changed", nor its notification as
"isn't live yet", because the theme may be live: the words are asked of the owner (R-83) (DW-425)
**And** *(Story 7.32's Create, owner, 2026-12-07)* History's sentence is "We lost track part-way, so v3 may already be live on {host}. Try
again to be sure." — "your original theme" for Restore original (**R-319**); and a lost activation says, on D2e's card, "Your theme is on
your site and may already be live." over "v5 uploaded cleanly, but we lost Ghost's answer when we asked it to switch, so {host} may already be
showing it. Re-activate v5 to be sure.", its notification "v5 is on {host} and may already be live" (**R-320**)
**And** *(Story 7.32's Dev, 2026-12-07)* DW-397 is wider than this card's words: the live files are clean against **any** version Inflozo made
for the project × site (`failed`, `uploaded` or `live`) that they match exactly, so a Roll back History could not record reads clean too
**And** *(Story 7.32's Review, owner, 2026-12-07)* on a phone, a Roll back that did not finish shows its sentence and a Re-activate for that
version on D4f's card, in place of the undo (**R-321**, DW-426)

**FRs:** FR-J8 (the partial-success half). · **Frame:** `D2 Deploy History Completed.dc.html` D2d; `D4 Dashboard Sheets and
Blocks.dc.html` D4f. · **Owner test:** yes. · **Rulings:** R-319, R-320, R-321.

### Story 7.33: Compile CI — synthetic themes over the whole library

As every category gate,
I want a nightly assembly proving the whole library still compiles,
So that a defect in a shared primitive is caught by CI rather than by a user's deploy.

**Acceptance Criteria:**

**Given** §4's statement that **compile CI needs only gscan** — no Ghost host
**When** it runs nightly
**Then** it assembles **synthetic themes covering 100% of designs** and each scans **gscan 0 errors / 0
warnings** at the pinned version, against **both the v5 and v6 specs** *(Story 7.7, 2026-10-09: each Ghost major's own
pinned checker — gscan 4.49.7 at `v5`, 6.4.2 at `v6`, AD-34 — through `runGscan`, the one caller of gscan)*
**And** it asserts the checks the compiler's own stories declared but which only a whole-library run can
exercise: that **`assets/js/` contains only files authored in the Inflozo repository**, with `cards.js` the
single declared exception; that **no emitted stylesheet contains a rule reachable only under another design's
root attribute**, which is what makes the dead-CSS strip sound rather than usually-right; that **every `size=`
argument in emitted `.hbs` exists as a key in `image_sizes`**; and that **every emitted guard resolves to a real
bound field**, since a guard on an identifier that does not exist passes a presence check and renders nothing
**And** it reports **emitted CSS bytes against the bytes reachable from the placed designs' selectors**, and a
gap is a build warning *(Story 7.4's Dev, 2026-10-08: the measure is `cssFailures` in `tools/pilot-theme.mjs`, which CI
ran over the pilot theme alone; this lane runs it over every design — the strip's soundness, the gap as a
`WARNING FR-G7` line, AD-37, and each template's ≤ 50 KB gzipped budget)*
**And** it runs `size-limit` over `assets/js/main.js` at the **40 KB gzipped — 40,960 bytes at gzip level 9** (NFR-2, DW-140) budget as a **developer-facing
warning, not a build failure**
**And** the **FR-J17 quality gate runs in the same lane**, so a category gate has one sheet to read.

**And** *(given an owner by Story 7.7's Create, 2026-10-09)* **a gscan pin move re-runs this lane over the whole library
before it lands** — step 4 of the bump procedure in `packages/theme-compiler/fixtures/gscan/README.md`.
**And** *(given an owner by Story 7.8's Create, 2026-10-09)* `qualityGate` runs over every synthetic theme at **zero
findings of either level** — a warning there is a library defect, since at a deploy a warning may only be a customer's
own choice — and axe-core 4.12.1 runs `QUALITY_RULES`' axe ids over every page `readPages` assembles and agrees, as
`check-snapshots` holds over the pilot theme; the Baseline floors' markup and CSS rows run over every
design's compiled theme as `check-baseline` runs them over the pilots.

**FRs:** none — this builds NFR-6(b). · **Owner test:** none (a CI lane). · **Verification:** gscan 4.49.7 at `v5`
and 6.4.2 at `v6` (AD-34).
**And** *(DW-339, DW-340 — from Story 7.1's review, 2026-10-06)* the pilot theme's "internal reference" scan
(`themeFailures`) reads `R-1`, `Story 3` or `ponytail` in any text, so it is anchored to comment contexts before it
meets user text; and rule 5's `attrs === null` branch (a start tag the formatter cannot re-spell is left whole) gains
the test the library-wide compile can first supply. *(Both done, below.)*

*(As landed, Story 7.33's Dev, 2026-12-07.)* `pnpm themes [a17 | a17/1 …]` (`tools/check-library-themes.mjs`) compiles **one
synthetic theme per design**, never one per category: a failure names its design. The section stands on every file it targets at
its starting values, every content field with no start filled, a feed twice (its second is the `{{#get}}` a customer's second
list ships); a second compile, one copy per other control value, holds the strip.
`assets/js/`, `size=`, AD-37, the CSS gap and budget, both gscans, FR-J17, axe-core and the Baseline rows are the checks that
already existed, called; **every emitted guard resolves to a real field** is the new one. Each check stands behind a control run
first. The sheet — a pass or a fail beside each design — is the category gate's, and the GitHub run's summary page:
`.github/workflows/themes.yml`, nightly, on a push that touches its inputs and on demand, never in `deploy`'s `needs` (R-116).
Until Story 10.79 reads Ghost's page switch, gscan alone is handed one stand-in template that does, and the sheet says for how
many themes. **DW-339** is `packages/theme-compiler/src/references.ts`, one scan anchored to comments, letter-bearing ids
included; **DW-340** is `format.test.ts`' row on an attribute named `a"b`.

### Story 7.34: The canvas-vs-real-Ghost comparison harness

As the first gated category and every one after it,
I want the real-Ghost comparison to exist before the gate that needs it,
So that the shell block does not stall on a harness scheduled for E15.

**Acceptance Criteria:**

**Given** §4's ruling that **NFR-6(c3) is a dependency of the library epics, not of hardening** — "the comparison
harness and the T1 droplet must exist before the **first** gated category — not at E15"
**When** the harness is built, here, immediately before E9 opens
**Then** it renders **the canvas against the same page deployed to a real Ghost target**, at the render matrix's
**1% threshold on its pinned renderer**, with **animations frozen** for the comparison
**And** it honours the **exclusion regions**, which are §1.2's carve-outs and are named because this is the test
that enforces them: **the post and page body** (the canvas shows the fixture, the live page shows the author's
own HTML), **Portal's floating button and Ghost's announcement strip** (both Inflozo-drawn approximations of
Ghost's own markup — on the canvas each is marked **`[data-ghost-surface]`** (Story 5.21), and on the live page they
are Ghost's own roots, `#announcement-bar-root` (the body's first child) and `#ghost-portal-root` (appended to the
body, followed by `#sodo-search-root`), as MEASUREMENTS §55 recorded — **roots that float** with whatever a theme
renders, so the regions are found by those anchors and never by a theme's markup around them, VERIFY-AT-BUILD item
51), **Ghost's native comments and search overlay**, and **any region the site's own code injection touches**
**And** *(Story 7.28's Review, 2026-12-01)* **the credit line is the compiler's chrome, not a section**: while a theme carries the
credit and no visible footer is placed, `default.hbs` ends its page with `<footer class="site-credit">` before `{{ghost_foot}}`
(FR-J15), which the canvas never draws (the spec's Never) — so a compared page either compiles with the credit off or excludes
that band, found by its class
**And** an **intentional change is approved in one click rather than re-baselined by hand**
**And** the cadence is set here: nightly over a **risk-weighted rotating batch sized to the serialization
budget**, such that **every design has been compared within 30 days**, front-loading the designs most likely to
diverge — anything sticky or fixed, the Koenig card treatments, member-state-dependent sections, announcement
bars and edge rails
**And** runs are **serialized per target**, because theme activation is globally stateful, so concurrent runs
queue and never interleave
**And** **the T1 droplet is confirmed available to it**, which is the other half of §4's precondition
**And** *(from Story 7.33's Deploy, 2026-12-08)* this story's Create reads **the first nightly run of Library themes**
(`themes.yml`, event `schedule`), which GitHub had not started when 7.33 closed: green, or its cause recorded (DW-431) *(read at its Dev, 2026-12-08: green,
run 48006297438, ten hours late)*
**And** *(the same)* unless a hotfix has done it first, the live app's `next`, `sharp` and `zod` are at versions that clear GitHub's
security alerts on them, pushed on their own ahead of the harness (DW-429) *(done by hotfix `933bc5be`, 2026-12-08)*
**And** it exercises **a page-2 URL**, which FR-D21 promised and no story carried (Story 5.16's Create): Home's
`/page/2/` and page 2 of an archive whose own posts run past one page, each compared against the canvas's page-2
preview
**And** **the CI lane is a costed line item, not an aside**.
**And** *(DW-333 — from Story 7.1's Create, 2026-10-05)* it compares a design whose repeated items are inline-level in
normal flow. That is the one place the emitters disagree: the canvas draws a repeat's rows touching, while Ghost
renders a line break and indentation between them. The two are made to agree, either by the canvas inserting what
Ghost renders or by the theme trimming with Handlebars' `~`, chosen once the difference has been measured.
**And** *(DW-347 — from Story 7.5's Create, 2026-10-08)* a mount whose module has no file yet ships at rest in the theme
(left out of `main.js`, its no-JS state) while the canvas runs a no-op for it and draws its JavaScript branch, so A1 #1
at phone width differs between the two (its nav as a list in the theme, behind a menu button on the canvas). The harness
compares such a design and decides how the difference is shown or closed; Story 9.1's `nav-drawer` file ends A1 #1's
case
**And** *(DW-368 — from Story 7.16c's Review, 2026-10-18)* it compares a collection's listed template and Home under that
collection on T1 against the canvas drawn from the CONNECTED site (`sitePage` handed the routes' lists), which no check
runs today
**And** *(DW-365 — from Story 7.16c's Review, 2026-10-18)* the main feed's shortfall note on a route's list names the route
rather than "This site" — its words asked of the owner at this story's Create (R-83).
**And** *(Story 7.34's Create, owner, 2026-12-08)* GitHub runs it on T1 every night, with T1's Admin and Content API keys in its secrets
(**R-322**); the one click is in the chat, with both pictures side by side (**R-323**); and the note says "/tutorials/ lists 2 posts; this
section shows up to 3 per page.", "Home lists …" on Home under a collection, and at none "/tutorials/ lists no posts yet, so this section
shows its empty state." (**R-324**), read by the owner in Story 7.35's hand test
**And** *(Story 7.34's Dev, 2026-12-08)* it is `pnpm fidelity` (`tools/fidelity/`, `.github/workflows/fidelity.yml`, `docs/render-matrix.md` § The
canvas against a real Ghost): one theme a design, uploaded as `inflozo-fidelity`; the credit compiled off; the canvas half running the
theme's own `main.js` (DW-347); the canvas writing the line break Ghost renders between a repeat's rows (DW-333); `pnpm fidelity routes`
for a collection and Home under it (DW-368); and A25, A32 and A33 adding their own rows to its pages (Stories 10.83, 10.107, 10.110)

**FRs:** none — this builds NFR-6(c3). · **Owner test:** none (a harness). · **Verification:** T1 (6.58.0),
a real deploy compared against a real canvas (R-82); Ghost 5's half is DW-326's (R-238). · **Blocks:** E9 Story 9.1 cannot open until
this is done. · **Rulings:** R-322, R-323, R-324.

### Story 7.35: The E4/E7 joint compile gate — E7's closing story

As both E4 and E7,
I want one gate neither epic can pass alone,
So that "canvas and shipped output agree" is verified rather than assumed on each side.

**Acceptance Criteria:**

**Given** the five pilot sections and the finished compiler
**When** the joint gate runs
**Then** **the five pilot sections compile from the same source they render from**
**And** the compiled theme passes **gscan 0 errors / 0 warnings**
**And** it **deploys to T1–T3**
**And** the pilot project is **deployed and rolled back on all Ghost deploy targets**
**And** routes **round-trip through the guided card and verify by byte comparison of the live `routes.yaml`**
*(Story 7.17's Dev, 2026-10-18: the automatic upload is FR-I4's primary path — `offerRoutes` uploads with the Staff Access
Token and reads back byte for byte, and Story 7.18a's Ship it calls it — so the round trip is that upload's, and the guided
card, B16, is its fallback for no token, a revoked one, or a role below Administrator; the gate proves the fallback's Verify
upload beside it.)*
**And** **the T4 clause is deferred with T4 itself and is not an exit condition for either epic**: a deploy
attempt against T4 failing with the friendly Starter message and setting Preview-only is **carried forward to §4's
pre-launch Ghost(Pro) gate**, owned by E15
**And** **the three mode inputs and one section's dark override are confirmed on the compiled theme on T1** — the
owner's pin through `@custom.color_scheme`'s body class, the visitor's `data-mode` on Auto and the device, each read
alone, resolving as R-239's table says, and an overridden section drawing its dark value from each — what MEASUREMENTS
§69 recorded on a probe theme, now on Inflozo's own emitter (from Story 6.5's Dev, 2026-10-05; Ghost 5's half is DW-326's)
**And** the gscan stress harness (`tools/stress/build.js`) **names every template's target and stacks on each only what
its scope allows** — no feed on post, page or error, and its 40-section static-route template modelled as a target — so
the scale proof compiles what the compiler itself would ship (DW-296) *(done by this story's Dev, 2026-12-08: `STANDS` in
`tools/stress/sections.js`, held by `test-vocabulary.mjs`)*
**And** *(from Story 7.34's Create, owner, 2026-12-08, R-324)* this story's hand test reads, on a project linked to T1 with a collection that lists
too few posts to fill a page, the panel's note naming that collection ("/tutorials/ lists 2 posts; this section shows up to 3 per page."),
and Home's under it
**And** *(from Story 7.34's Review, 2026-12-08)* this story's Create reads **the first nightly run of Fidelity**
(`fidelity.yml`, event `schedule`): green and T1's own theme read back, or its cause recorded (DW-433) *(not started at the Create, 10:27 UTC,
nor due by its Dev, 11:30 UTC; its Review was to read it, the owner's word of 2026-12-08, and it was not due by the Review's push either, so the first phase
after it runs reads it, and Done waits for it)*
**And** *(Story 7.35's Create, 2026-12-08)* the gate is step 134 of the production walk: the pilot project shipped, rolled back and taken off T1 through the
live app, its routing uploaded by Ship it and by hand, which no walk had done. **Ruled (owner, 2026-12-08):** "T1–T3" and "all Ghost deploy targets" here are
T1 alone, Ghost(Pro)'s half Story 15.7's and Ghost 5's DW-326's (**R-325**); "0 warnings" allows `page_switch_unused`, which every theme carries until Story
10.79, and no other (**R-326**)
*(this story's Dev, 2026-12-08: **green on T1**, every row in one run, MEASUREMENTS §97; `pnpm fidelity` and `pnpm fidelity routes` beside it. One defect found and
fixed: History's Changed line named "Theme settings" on every ship, because `package.json` carries the version)*
*(this story's Review, 2026-12-08: **green again**, on the deployment that carries the fix, MEASUREMENTS §97)*
**And** **neither E4 nor E7 exits until this gate is green.**

**FRs:** the joint exit proof. · **Frame:** no new surface — the gate is walked through `S8 Deploy.dc.html` S8a–e and the five pilots' own frames. · **Owner test:** yes. · **Verification:** T1 (6.58.0), real
deploys and a real rollback (R-82); T3's half is DW-326's (R-238).

*Exit:* pilot project deployed **and rolled back on all Ghost deploy targets**; routes round-trip verified by
byte comparison; **the E4/E7 joint gate green** *(on T1 alone, R-325)*.

---

## Epic 8: Asset Library

A user uploads their own images once and uses them everywhere, sees exactly how much room is left, and can
replace a file behind every project that uses it.

### Story 8.1: Upload, optimise and sanitise

As a user with my own photographs,
I want them optimised in my browser before they upload,
So that my site is fast without me knowing what WebP is.

**Acceptance Criteria:**

**Given** the upload path
**When** I drag-drop or multi-select files
**Then** raster images convert to **WebP at q≈82 with a max long edge of 2400 px** through the browser's
**native `canvas.toBlob('image/webp')`**, supported by every browser inside the floor — Safari gained it in 16.4,
below the 17.2 the pin sets, so the claim has margin
**And** a bundled encoder or server-side transcode exists **only as a runtime fallback** for a browser reporting
no WebP encode support — shipping it unconditionally would add ~300 KB of wasm no supported browser needs
*(corrected at this story's Create, 2026-12-08: no Safari encodes WebP from a canvas, at any version (MEASUREMENTS §98), so there the
fallback is the path and must be proved; every other browser in the floor is native)*
**And** the input cap is **10 MB per file**, and S10b's size line reads "up to 10 MB each"
**And** **SVGs are sanitised** with DOMPurify under the named configuration `USE_PROFILES: { svg: true,
svgFilters: true }` and `FORBID_TAGS: ['foreignObject','use','style','script','set','animate','handler']` —
because "sanitized with DOMPurify" without a configuration is not a specification
**And** because the client may write Storage directly, **`suggestion-images` are sanitised again server-side
before approval can be granted**, since one user's file reaches every visitor there *(Story 13.3's since this story's Create,
2026-12-08: it guards an approval that story builds, and nothing uploads there before Epic 13)*
**And** the original filename is preserved as the display name
**And** **optimisation is destructive by design** — originals are not retained — and the UI states the trade-off:
"Images are optimized (WebP, max 2400 px); originals aren't stored"
**And** **no browser silently uploads an unoptimized original**
**And** **the drop zone is also a file input with a visible "Choose files" button**, because a drag-only upload
has no keyboard path (UX-DR10)
**And** per-file progress shows a **real byte count** (UX-DR6)
**And** the states match S10a–d and D8d.
**And** *(DW-345 — from Story 7.4's Create, 2026-10-08)* the upload makes, in the browser, the rendition set AD-12 says
it makes — **400 / 800 / 1600 px wide plus the original**, recorded in `assets.renditions` — so Story 7.29 has the files
FR-J3 bundles; no Epic 8 story's criteria said so.
**And** *(the contract Story 7.29 reads, appended at its Dev, 2026-12-01 — AD-12)* `renditions` holds the keys `400`, `800`,
`1600` and `original`, each an object name in the `assets` bucket whose first folder is the owner's id; `hash` is lowercase hex,
at least 16 characters, of the original's bytes; `mime` is one of `image/webp`, `image/svg+xml`, `image/png`, `image/jpeg`,
`image/gif`; `w` is the original's width; `stored_bytes` is the sum of every object; and no rendition is wider than the original.
*(Appended at Story 7.29's Review, 2026-12-01, by R-311 — the owner ruled that the deploy's early size check weighs only what every
placed picture sends:)* `bytes` is the `original` object's size.
**And** *(DW-345's Review notes, carried by this story's Create, 2026-12-08)* a row's objects stay as written, `bytes` and `stored_bytes` taken from
the objects actually stored; one hash means one set of bytes; an SVG is clean before its row exists. The fourth, a picture chosen in the
editor, is Story 8.2's. Of the frames, S10c is Story 8.4's and S10d Story 8.5's.

**FRs:** FR-K2. · **Frame:** `S10 Assets.dc.html` S10a–d · `D8 Editor Below 1440.dc.html` D8d. · **Owner test:**
yes.

### Story 8.2: The library grid

As a user with a lot of images,
I want to find one,
So that the library stays usable as it grows.

**Acceptance Criteria:**

**Given** the Assets surface
**When** I open it
**Then** it is a **global per-account library used across all projects**, in a grid with search, a type filter
(Image / SVG / Logo) and sort (Newest / Name / Size)
**And** **there is no Video asset type** — A15 is embeds only, every video reaches a section as an oEmbed URL, and
**nothing fetches from the provider**: neither Inflozo's server nor the browser contacts YouTube, Vimeo or any
other provider at any point
**And** the embed card's **title, description and poster are authored fields the customer fills in** — required,
not fetched
**And** consequently **no `assets/media` directory is ever created**
**And** with nothing uploaded the empty state is the **drop zone with the accepted types** (UX-DR6)
**And** the library integrates with the editor's Image Picker.
**And** *(DW-345, from Story 8.1's Create, 2026-12-08, word for word)* **the editor reads the owner's images once, when it opens**
(`editorData`'s `images`): a picture chosen or uploaded in the session must reach the canvas's map (`canvasAssets`), or it shows unset
until a reload.
*(For this story's Create: the filter above is Image / SVG / Logo and S10a draws Photos / Logos / Illustrations, and no column says what is a logo.)*
*(This story's Create, 2026-12-08: the filter is **All · Photos · Logos**, not the three above: Logos is every SVG and any image with the word "logo" in its
name, Photos the rest (**R-327**, owner). The picker also uploads, as the Sidebar Kit's image control draws it. No
section of a real project takes an image until Story 9.1, so its hand test here is the Controls review page, and 9.1's card already has the one in a real
project (R-309). The embed card's fields above are Story 10.46's.)*

**FRs:** FR-K1. · **Frame:** `S10 Assets.dc.html` S10a. · **Owner test:** yes.

### Story 8.3: The quota meter

As a user near my limit,
I want to see it before I hit it,
So that running out is never a surprise.

**Acceptance Criteria:**

**Given** the library page
**When** I view it
**Then** an **always-visible meter** shows usage against the plan quota — **Free 100 MB, Pro 5 GB**
**And** **upload-time enforcement** blocks an upload that would exceed the quota, with an upgrade prompt
**And** an over-quota library goes **read-only — existing files stay, uploads blocked** — until the user deletes
below the cap; **Inflozo never auto-deletes** (UX-DR7)
**And** deploy artifacts and pre-Inflozo snapshots are **excluded from the quota**
**And** *(DW-437, from Story 8.1's Create, 2026-12-08)* bytes in the `assets` bucket that no row counts — an upload abandoned part-way, or written
straight to Storage by its owner — cannot hold room the meter does not see for good; and the three other ways round the upload route DW-437 names
(a file's size and type, the hour's limit, an ended session) are each closed or accepted there by name *(from 8.1's Review)*.
*(This story's Create, 2026-12-09: the meter is in the side menu under Assets on every page, as the frames draw it, and says "48 MB of 100 MB" on Free too, where S3b and S3c draw
"48 MB used". DW-437: the `assets` bucket becomes the server's alone and a nightly pass clears what no image accounts for; a file's size and type and the hour's limit are accepted. Two
migrations. "Until the user deletes below the cap" waits for Story 8.4's delete.)*

**FRs:** FR-K3. · **Frame:** `S10 Assets.dc.html` S10a. · **Owner test:** yes.

### Story 8.4: Usage tracking and safe deletion

As a user about to delete an image,
I want to know where it is used,
So that I never blank a section by accident.

**Acceptance Criteria:**

**Given** an asset
**When** I view it
**Then** a **"Used in 3 projects" chip** is shown
**And** **usage is tracked in a server-side index recomputed when a project doc is upserted**, never derived by
scanning every doc at render time — N document scans per page load does not survive contact with a real library
**And** the index is therefore **stale by up to one cloud-sync interval**, so **delete re-verifies against the
client's live document before proceeding**, so the warning is never wrong in the direction that loses a user's
image
**And** deleting a used asset **warns and lists the affected projects**, replaces it with a placeholder in
canvases, and **compile blocks until resolved**
**And** the delete-in-use confirm is S10c's, serious, and **opens with focus on the cancelling action** (UX-DR14).
*(For this story's Create, from Story 8.2's Review, 2026-12-09: an open editor keeps each image it has drawn until it is closed (`knownImages`, `editor.tsx`), so it must be told
of one that is deleted; and the Assets page and the Image Picker both draw what this tab uploaded from the queue's `added`, so a deleted image comes out of that too. A slot whose
image is gone says "No image" and has no **Remove image**, which "until resolved" above will need. And from Story 8.3's Create, the same day: a deleted image gives its room back at
once, so the meter moves with no reload and a full library takes uploads again; the customer's own session no longer reaches the `assets` bucket, so the server deletes the files, through
`server/asset-io.ts`; and 8.3's card says nothing of deleting to make room, which from this story it can.)*
*(This story's Create, 2026-12-09: no migration, since `asset_usages` exists; it is rewritten by the server after every save of a project's pages, and counts hidden sections too. The tile's ⋯
holds Delete until 8.5 adds the rest; every delete confirms, an unused image's too, and Delete is offered only once this browser's own copies are read as well. An open editor learns of a
deleted image the next time its tab is looked at. No real project can place an image before Story 9.1, so the hand test of the empty spot and the blocked Pre-flight moved there, word for
word, by its Question 1 (owner, 2026-12-09, R-328).)*

**FRs:** FR-K4. · **Frame:** `S10 Assets.dc.html` S10c. · **Owner test:** yes.

### Story 8.5: Replace, copy URL, download

As a user who updated my logo,
I want to swap the file behind the asset,
So that every project using it updates at once.

**Acceptance Criteria:**

**Given** an asset's detail view
**When** I use its actions
**Then** **Replace** swaps the file behind the asset and **every usage across all projects updates**
**And** **Copy URL** and **Download** are available
**And** a replace runs the same optimisation and sanitisation path as an upload.
*(For this story's Create, from Story 8.1's, 2026-12-08: S10d draws "optimized from JPG" and the size before, which the upload does not keep and no
column holds, so a migration and one line in 8.1's upload; the toast's View becomes the way in here; and no image has a lasting address to copy, since
every bucket is private (AD-32). And from Story 8.2's, the same day: the editor's image row also says Replace, as the Sidebar Kit draws it, for choosing another
image in one section, while this one swaps the file everywhere: one word for two things (R-170). And from 8.2's Review, 2026-12-09: an open editor keeps each image's name, size and
sizes until it is closed (`knownImages`, `editor.tsx`), so it must be told of one renamed or replaced. And from Story 8.3's Create, the same day: a replace needs room too, and the meter
moves with it; and a file no row's `renditions` names is removed by the nightly pass, so the row names the new files before the day is out and the old ones are let go. And from
8.3's Review, the same day: that pass reads `renditions` alone and never `path`, so this story's migration makes `path` protect its file too, or holds `renditions ->> 'original' = path`
(DW-439).)*
*(This story's Create, 2026-12-09: one migration, pushed first (R-99). It keeps the customer's file type and size, adds `replace_asset`, and holds
`renditions ->> 'original' = path` (DW-439). Replace runs the upload's own path into a fresh folder, then swaps the row's files in one locked step that
counts the old row out and the new in. The image keeps its id and name, and the old files are left to the nightly pass. Every canvas address carries the
image's hash, so no browser keeps the old picture, and an open editor learns of a replace or a rename the next time its tab is looked at. S10d also
renames, as its pencil draws. The owner ruled all three questions option 1 (2026-12-09):
- Copy URL copies a link anyone can open for 7 days (**R-329**);
- S10d's button says **Replace file** while the editor's keeps **Replace** (**R-330**);
- the hand test of a replace reaching every project's canvas and the live site moved to Story 9.1, word for word (**R-331**).

At the Review the same day, Question 4, option 1: a library over its space still swaps an image's file for one no bigger, which frees room and never takes
it (**R-332**, `replace_asset`'s test, migration `20261209120300`).)*

**FRs:** FR-K6. · **Frame:** `S10 Assets.dc.html` S10d. · **Owner test:** yes.

*Exit:* quota enforcement and usage tracking verified end-to-end, including a replace that propagates across
projects. Deploy-time bundling is E7's, so this epic does not gate the compiler.

---

## Epic 9: The Shell Block

Every site-wide chrome design ships, plus every template the compiler emits. **Not a minimal shell.** Nothing
renders on a real Ghost site without templates, a header and a footer, so this epic is the prerequisite for
every gate that follows — and it establishes the components every later category reuses: nav, drawer, logo,
button, link column, social row, inline newsletter form.

> **A category is a run of consecutive one-session stories** (ruling R-85). The first story delivers the
> category's shared content model, its stylesheet and its first designs; each later story adds the next designs
> and their behaviour modules against that model. **Stories open in order, each only after the previous one is
> done**, the owner tests every one as it lands, and **the category's owner gate is its last story**.
>
> **A category's story run cannot open until its per-design specs exist.** Since the 2026-08-31 merge those are
> the export's own `<ID> <Name> - Spec.md` files, and `sections-inventory.md` is generated from them —
> `python3 tools/inventory-gen.py --check` printing "current" is the test, and it passes today for every category.
>
> **Sizing — ruled by the owner on 2026-09-04: four designs per story, and the first story's four are the two
> [Free] designs plus two Pro.** Every story in every category therefore carries four designs, except a final
> story taking the remainder. The Free pair ships in a category's first story, which is what makes a category
> usable by a Free account the moment its first story lands. **The pair is the one the owner picked for the
> category** — the export's `**[Free] designs:**` line — not its #1 and #2 (R-17 as amended, **R-212**): each first
> story builds it, the pick trading places with the design the plan had put there, and `tools/doc-audit.py` holds
> every first story to the export.
>
> **One imbalance, named rather than smoothed over** *(step-6 stress test, finding F4)*. **A category's first
> story does strictly more than the others** — the shared content model and the stylesheet *plus* four designs,
> against four designs alone. It is the one story in each run most likely to overrun a single session, and R-85
> puts the model and the stylesheet there deliberately, so splitting it would contradict the ruling. **A1 is
> the calibration point:** the very first story of the very first category is where this is measured. If
> Story 9.1 overruns, resize the *later* stories of each run rather than the first, and say so on the board —
> do not discover it silently thirty categories in.
>
> **Moved in from Story 5.19 by R-195 (owner, 2026-09-25), word for word, so none is missed.** Story 5.19 builds the
> main-feed designation and the Data group (P0·5's Source, the tag or author select, the hand-picked list, Count and
> Order). Three of its requirements need designs that arrive in Epics 9 and 10, and are built with them:
>
> 1. *"the main feed alone exposes Pagination style: Numbered / Load More / Infinite scroll"* — **Story 10.112**, with
>    A34's first designs, together with the Pagination control on page 2's copy of the main feed and the two choices
>    still open on it, DW-232 and DW-233. That story runs straight after A17's owner gate, before A18 (R-196).
> 2. *"load-more designs are main-feed-only"* — **Story 10.58** (A17 #16 Load More) and **Story 10.62** (A18 #15 Load
>    More).
> 3. *"a design may cap its own Count below the global and the panel states the reason"* — **every category story
>    whose designs cap a Ghost-sourced Count**, in Epic 9 and Epic 10 alike. The first to meet one builds how a design
>    declares its cap and its reason; every later one declares its own. Known today: A2's posts-sourced list, capped at
>    six (Story 9.5); A3 #9 Latest Posts, two to four (Story 9.11); A17's grids, from Three Up's one to twenty-four
>    (Story 10.54 on); A1 #7 Mega Bar's post columns (Story 9.2), where its count is a picker rather than a named set
>    (R-18, R-30); and the other post, tag and writer lists of Epic 10 — A18, A19, A20, A21, A22 and A27.
>
> Two more pieces of the Data group are first needed here, because Story 5.19 had no design that needed them: P0·5's
> **authored-or-Ghost switch** in front of Source (Story 9.5, A2's shared list — *Source: Authored · From posts*), and
> **naming two queries in one design** so the panel and the reset confirm can tell them apart (Story 9.2, A1 #7 Mega
> Bar's columns — DW-165).
>
> **Moved in from Story 7.3 by its Question 4 (owner, 2026-10-06), word for word, so none is missed (R-195).**
> `sections-inventory.md` §2 promises a project that placed no header or footer a standard pair — *"If the project has no header/footer singleton at all (nothing designed anywhere), synthesize **A1 #1 Rail** and **A3 #1 Minimal Line** with auto content (`@site.logo`/title, `@site.navigation`; CTA off, search off, member links on)."* — and
> no story built it. **Story 9.9** does, where Minimal Line is made: the editor and the theme together, header and
> footer at once, so the editor shows what the theme ships (FR-D6; DW-342).
>
> **Moved in from Story 7.10 by its Question 4 (owner, 2026-10-10), word for word, so none is missed (R-195).** Story
> 7.10 builds picture promotion — a picture field handed to the site's owner as a Ghost theme setting — and proves it by
> machine, but no design on a real project takes a picture the customer chooses until A1's authored logo (DW-150), so its
> hand test cannot run on the live site before it. **Story 9.1** carries that hand test, word for word, as part of its own.
>
> **Moved in from Story 7.17 by its Question 3 (owner, 2026-10-18, R-256), word for word, so none is missed (R-195).** FR-I5's
> two routes emitted on demand — all-tags and all-authors — go to **Story 9.12**, the first story whose design (A3 #13 Tags,
> "All 34 tags") links to a tag index; its Create settles FR-F8 against FR-I5 with the owner before it builds either.
>
> **Moved in from Story 7.27c by its Question 1 (owner, 2026-11-30, R-304), word for word, so none is missed (R-195).** Story
> 7.27c builds FR-C5's compatibility redeploy and proves it by machine, but no project can show it on the live site until a
> real compatibility fix exists, and this story's watch is what finds the first. **Story 9.1** carries the owner's first test of
> **Redeploy the fix**, and the compatibility redeploy end to end on production (R-82), on the first real compatibility fix.
>
> **Moved in from Story 7.28 by its Question 3 (owner, 2026-12-01, R-308), word for word, so none is missed (R-195).**
> Story 7.28 builds FR-J15's per-project credit setting, its Theme settings row and the compiler's credit line, but the footer
> section's own switch needs a footer, and the first is A3 #1 Minimal Line: **Story 9.9** carries *"the A3 footer sections'
> credit toggle is this same per-project setting surfaced in context — Pro-gated, locked on for Free with the reason shown"*.
>
> **Moved in from Story 7.29 by its Question 1 (owner, 2026-12-01, R-309), word for word, so none is missed (R-195).** Story
> 7.29 bundles the customer's images into the theme and stops a theme over the 45 MB limit (R-310) in Pre-flight, proven by
> machine, but no section takes an image of the customer's until A1's authored logo: **Story 9.1** carries the owner's hand test of
> both — his logo served from inside the theme, and the planted **Too big** project stopped in Pre-flight naming its image.
>
> **Moved in from Story 8.4 by its Question 1 (owner, 2026-12-09, R-328), word for word, so none is missed (R-195).** Story 8.4
> deletes an image a project uses, draws that spot unset and blocks Pre-flight and the export on it, proven by machine, but no
> section takes an image of the customer's until A1's authored logo: **Story 9.1** carries the owner's hand test of the empty
> spot, the editor's way to fix it and the blocked Pre-flight.
>
> **Moved in from Story 8.5 by its Question 3 (owner, 2026-12-09, R-331), word for word, so none is missed (R-195).** Story 8.5
> replaces an image's file behind every project that uses it, proven by machine, but no section takes an image of the customer's
> until A1's authored logo. **Story 9.1** carries the owner's hand test of a replaced logo reaching two projects' canvases and the
> live site.
>
> **Each category's Layers picture — DW-281 (Story 5.24e's Dev, 2026-10-02).** A category's first story adds its Layers picture,
> extrapolated from S4 and D8's five (R-74); A1, A3, A4, A17 and A22 have theirs (Story 5.24e), and A2's nearest is
> B7's announcement glyph. Until a category's first story lands, its rows and rail tiles draw Hero's.

### A1 · Headers — 15 designs, 4 stories

*Per-design specs: `A1 Headers - Spec.md` in the export. Frames: `A1-<n> <Name>.dc.html` and `A1-0 Category Proof.dc.html`. The category's story run opens only once `python3 tools/inventory-gen.py --check` prints "current" for it.*

#### Story 9.1: A1 — the content model, the stylesheet and designs #1, #3, #4 and #13

As a user choosing how this part of my site looks,
I want this category to exist with its first designs,
So that I can start using Headers on my own site.

**Acceptance Criteria:**

**Given** the category's per-design spec `A1 Headers - Spec.md`, which exists today
**When** this story lands
**Then** the category's **shared content model** is authored once — the `contentSchema` union every design in A1 remaps against — and it is the domain FR-D19's park-and-restore rule operates over
**And** the category's **stylesheet** is authored as plain CSS consuming Style Pack custom properties only, outside the app's build pipeline and excluded from Tailwind
**And** designs #1 Rail · #3 Stacked Masthead · #4 Overlay · #13 Centre Nav are built against that model — **the category's two [Free] designs, the owner's picks (#1 and #13), plus two Pro designs (#3 and #4)** (owner, 2026-09-04; **R-212**, 2026-09-28), so a Free user has something placeable in this category from its very first story — #13 Centre Nav trades places with #2 Split Rail, which Story 9.4 builds (R-212)
**And** each carries its **own per-design control schema**, every control in the accordion its role names — read from `packages/library/control-groups.json` — and drawn as pills only for short choices (R-113, R-114; `docs/section-authoring.md` § 2)
**And** the category's responsive collapse behaviour follows its **structural archetypes** at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A1 Headers - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A1-<n> <Name>.dc.html` — and the category's `A1-0 Category Proof.dc.html` tokenisation proof, stress frame and roster
**And** every button in these designs can carry an **icon before or after its words**, chosen from the Icon Picker while the button is selected — always Small and in the label's colour, as P0-2 draws button icons *(owner's ruling **R-121**, 2026-09-17: no earlier story has a design with a button to try it on)*
**And** clicking an **icon slot** on the canvas — a button's icon included — filled or empty, opens the **Icon Picker** anchored to it, the component Story 4.5 built, mounted rather than drawn again, and an empty slot shows as P0-2's dashed placeholder only while its section is selected *(R-121; moved from Story 5.3, DW-115)*
**And** every header menu renders through **Inflozo's own `partials/navigation.hbs`**, recorded on T1 and T3 before it is built on, carrying both dropdown sources of `A1 Headers - Spec.md` §0·5 — children authored in Inflozo and Ghost's `+`/`-` prefixes — each dropdown a native `<details>` that opens without JavaScript, with the current page marked from Ghost's `current`; no header builds dropdowns on Ghost's default `{{navigation}}` markup *(owner's ruling **R-111**, 2026-09-15; **DW-150**)*
**And** **FR-C5's compatibility watch is built here** *(moved from Story 3.7 by the owner's ruling, 2026-09-10; **DW-87**)*, because this is the first story in which any design declares `ghostCompat` and therefore the first story in which the broadcast has anything to verify: on each Ghost release, **one broadcast to every account on every plan** — normally a confirmation that the library was verified against it using each design's `ghostCompat`, and where the release does affect shipped designs, a notice naming the affected categories and recommending a redeploy through FR-J14. It is the **one carve-out FR-P2 allows to reach email** and it **rides the "Reconnect needed" channel Story 3.7 already built** — the `notifications` rows, the email shell and the send path all exist, so this story adds a trigger and a template and no mechanism. The rows are the `ghost_compat` kind, which **AD-25 now names E9's** rather than E3's. **If this story overruns its session, this is the piece that moves to Story 9.4** — A1's owner gate — never a design: the epic's own sizing note says to resize the later stories of a run, and this is not a design
**And** #3 Stacked Masthead's date prints written out in the site's language as its frame draws it ('Thursday, 19 August'), by one rule both emitters share with the site's locale and timezone handed in (AD-1), never the stored YYYY-MM-DD (DW-106).
**And** #4 Overlay asks whether the section BELOW it carries a loadable image through a below-facing `ADJACENCY_NEEDS` value this story adds, answered by AD-37's compiler from the placement list (R-8, DW-110).
**And** A1's Nav children is declared on the design's `dataBindings` and drawn as a Data-group row — the first category query setting `dataRows` draws (DW-165).
**And** before A1's social rows are built, the owner rules (R-83) whether social icons follow the platform Ghost names — the 29 August ruling for footers, library-wide — or are picked per row, and Story 10.50 builds the same answer (DW-178).
**And** the owner's test includes a design change on A1's ring in his own editor, where he sees the 180 ms settle and approves it (DW-214); the navigation partial's classes are recorded on an archive's page 2 as well, where Ghost adds `nav-current-parent`, and `navigationItems` draws exactly the partial's classes (DW-231); and a dark override a design only remembers (R-205) is counted by the row, the moon and D6a, or named where they say 'Nothing to clear' — asked of the owner first (R-83, DW-286).
**And** the live-content walk reads a ring tile under a selected A1 section drawing the linked site's newest post on production — the half of DW-251 a ring of one design could not show (Story 5.24d's Create, 2026-10-01; the capped lines are 5.24d's).
**And** a paid member ask on an invite-only site — A1's free-member upgrade ask (`account/plans`) is the first a design can carry — gets the settings line R-216 gives a free one, or is ruled out: Portal blocks every sign-up there, and no Sites sentence covers a paid ask, so this story's Create asks the owner (R-83) for its words (DW-305, from Story 5.24e's Create, 2026-10-02).
**And** the `mode-toggle` module, where an A1 design declares it: "The module offers no control on a page whose body carries `scheme-light` or `scheme-dark` (R-34) and keeps a choice saved under Auto; the token block, not the module, makes the pin win, so the choice applies again once the site is on Auto." (R-239, owner, 2026-10-05; from Story 6.5's Dev) — and its two open questions, the flash before a deferred script and two states against three, are asked of the owner at this story's Create (DW-328).
**And** the checks Story 6.5's Review left to the first story that authors designs against the mode-scoped rule (DW-330, 2026-10-05): the render matrix draws one case for every Background value a design offers, not the default alone, so a wrong token on Surface or Contrast is photographed; and a control that another, mode-scoped control switches off (`disabledBy` naming `bg` or a `darkOverride` control) is either refused by the validator or proven to reach a visitor, asked of the owner if a design needs it (R-83).
**And** the category stylesheet meets AD-30's authoring rule (`mode-scoped-rule`): a mode-scoped control — Background role, or a design's own `darkOverride` control — is selected on the root alone, each value one rule declaring the root's own custom properties, every value the same set, every other rule reading them, so a dark override reaches a visitor through the token block (DW-195, Story 6.5; `docs/section-authoring.md`).
**And** the header's skip link lands on **`#site-main`** — the `<main id="site-main">` that Story 7.3's `default.hbs` wraps around `{{{body}}}` alone, once *(Story 7.3, 2026-10-06; DW-150)*.
**And** *(given an owner by Story 7.27b's Review, 2026-11-30)* before any release ships a control map (`migrations`) that renames
or drops a control, a custom setting bound to that control (`bound_to.controlKey`) is carried through the map where the settings are
read, or the release guard refuses the map until it is — so a promoted Ghost setting never silently stops driving its section (DW-416)
**And** *(given an owner by Story 7.27c's Review, 2026-11-30)* before the first real compatibility fix reaches a customer, a
Re-activate whose deploy is not the newest accepted upload for its project × site is refused with a sentence of its own — for the
lock holder and for a tab reading along on a `compat_redeploy` job alike — since Ghost keeps one file per theme name and an older row
re-activated would put the newer upload live while History records the older one (DW-418)
**And** *(given an owner by Story 7.35's Review, 2026-12-08)* a shipped page in dark mode tells the browser it is dark (`color-scheme`, beside the tokens, on
canvas and theme alike), so its scroll bar and its own controls are dark too (DW-436)
**And** *(moved from Story 7.10 by its Question 4, ruled option 1, owner, 2026-10-10, word for word — R-195)* the owner's test includes the hand test of **promoting a picture** — Story 7.10 builds it and proves it by machine, but no design on a real project takes a picture the customer chooses until A1's authored logo (DW-150), so it cannot run on the live site before this story. It runs on a header from this story that shows its own logo (if none of this story's four prints the authored `logo`, the hand test travels with it to the story that does, word for word), on the real site after this story's Deploy, on a laptop at full width:

| # | URL | Screen | What to do | Dummy data | What you should see |
|---|-----|--------|------------|------------|---------------------|
| 1 | `https://app.inflozo.com/projects/<id>` | Editor | Click a header from this story that shows its own logo. In the right-hand panel's **Content** group find **Logo**; beside its name is a small ↗ button. Hover it, then click it. | — | The hover reads "Let your site's owner change Logo in Ghost". Clicking opens **Theme settings** with **Promote a control** already on Logo (that header): Label "Logo", Key `logo`, Group **Site wide**, and the box saying your site's owner will see "Logo", an empty picture slot, and that until they choose one the section shows its own picture. |
| 2 | the same page | Theme settings | Press **Promote**. | — | A row **Logo · {the header} · Logo → logo · image**, with no "starts" — a picture setting starts empty in Ghost. |
| 3 | `https://app.inflozo.com/projects/<id>` | Editor | Click the header again. | — | Logo shows the small grey **In Ghost** tag where the ↗ was, and the canvas still shows the header's own logo. |
| 4 | `https://app.inflozo.com/projects/<id>/settings` | Theme settings | Delete **Logo** (it asks first), then go back to the editor and click the header. | — | Logo shows its ↗ button again. |

**And** *(moved from Story 7.27c by its Question 1, ruled option 1, owner, 2026-11-30, word for word — R-304, R-195)* "You
press Redeploy the fix for the first time on the first real fix, and Story 9.1's card carries that test, word for word": on the
first real compatibility fix (a library release whose entry is a `compatibility fix`, filed for a design the watch finds a Ghost
release affects), the owner's test includes, on the real site after Deploy, a project whose site carries that design and holds no
edit since its last ship — its card says **Compatibility fix ready** with **Redeploy the fix**, the Ship it window opens with no
Updates step and names the fix on its first screen, a second tab's Ship it opens that window without taking over, and the shipped
row's kind is `compat_redeploy`; this story's Review runs the compatibility redeploy end to end on production and T1 (R-82). If no
real compatibility fix exists by this story's owner test, its Create says so and asks the owner where the test goes (R-83).

**And** *(moved from Story 7.29 by its Question 1, ruled option 1, owner, 2026-12-01, word for word — R-309, R-195)* the owner's
test includes the hand test of **an image packed into the theme, and a theme too big to send** — Story 7.29 builds both and proves
them by machine, on planted images in production's storage and on T1, but no design on a real project takes an image the customer
chooses until A1's authored logo (DW-150), and a theme of fonts and code alone never nears the 45 MB limit (R-310), so it cannot
run on the live site before this story. It runs on a header from this story that shows its own logo (if none of this story's four
prints the authored `logo`, the hand test travels with it to the story that does, word for word), on the real site after this
story's Deploy, on a laptop at full width; the walk plants **Too big**, a project whose header logo is a planted 46 MB image:

| # | URL | Screen | What to do | Dummy data | What you should see |
|---|-----|--------|------------|------------|---------------------|
| 1 | `https://app.inflozo.com/projects/<your project's id>` | Editor | Click a header from Story 9.1 that shows its own logo, and choose one of your uploaded images as its **Logo**. | any image you uploaded | The canvas shows your image at once. |
| 2 | the same page | Deploy | Press **Deploy**, choose the test site `ghost6.inflozo.com`, press **Run checks**, then **Ship it**. Open the live site, right-click the logo and choose **Open image in new tab**. | — | Pre-flight passes, and **Theme compiled** shows a size under 45.0 MB. The new tab's address is on `ghost6.inflozo.com` and contains `/assets/images/`: the image travels inside your theme, not from Inflozo. |
| 3 | `https://app.inflozo.com/projects/<Too big's id>` | Deploy | Open the planted project **Too big**, press **Deploy**, choose `ghost6.inflozo.com`, press **Run checks**. | — | Pre-flight stops on a red row: "Your theme is 46.0 MB, and a theme can be at most 45.0 MB." Under it: "These take the most room: Huge logo — 46.0 MB. Use smaller or fewer images, then run the checks again." **Fix in editor** sits on the row, and **Ship it** is greyed. |
| 4 | the same | Editor | Press **Fix in editor**, remove the header's logo, then **Deploy** → **Run checks** again. | — | The editor opens on the page with that header. After the logo is gone, Pre-flight passes. |

**And** *(moved from Story 8.4 by its Question 1, ruled option 1, owner, 2026-12-09, word for word — R-328, R-195)* the owner's
test includes the hand test of **what a deleted image leaves behind in a project** — Story 8.4 draws the spot unset, offers Remove
image in its slot and blocks Pre-flight and the export until it is resolved, and proves them by machine, but no design on a real
project takes an image the customer chooses until A1's authored logo (DW-150), so it cannot run on the live site before this
story. It runs on a header from this story that shows its own logo (if none of this story's four prints the authored `logo`, the
hand test travels with it to the story that does, word for word), on the real site after this story's Deploy, on a laptop at full
width:

| # | URL | Screen | What to do | Dummy data | What you should see |
|---|-----|--------|------------|------------|---------------------|
| 1 | `https://app.inflozo.com/projects/<your project's id>` | Editor | Click a header from Story 9.1 that shows its own logo, and choose an image you uploaded as its **Logo**. | any image you uploaded | The canvas shows your image. |
| 2 | `https://app.inflozo.com/assets` | Assets | In a second tab, move the mouse over that image. Press its **⋯**, then **Delete**, then **Delete image**. | — | The window lists this project before you delete. The image then leaves the page. |
| 3 | the editor's tab | Editor | Click back into the first tab. | — | The logo spot is empty. In the right-hand panel, **Logo** says "No image". |
| 4 | the same page | Deploy | Press **Deploy**, choose `ghost6.inflozo.com`, and press **Run checks**. | — | Pre-flight stops on a red row: "An image your site uses was deleted from your library." **Fix in editor** sits on the row, and **Ship it** is greyed. |
| 5 | the same page | Editor | Press **Fix in editor**. At **Logo** press **Choose** and pick another image, then press **Run checks** again. | another image you uploaded | The red row is gone. |

**And** *(moved from Story 8.5 by its Question 3, ruled option 1, owner, 2026-12-09, word for word — R-331, R-195)* the owner's
test includes the hand test of **a replaced image reaching every project that uses it**. Story 8.5 swaps the file behind an image
and keeps its id, so every page that names it gets the new file. It proves this by machine. But no design on a real project takes
an image the customer chooses until A1's authored logo (DW-150), so it cannot run on the live site before this story.

It runs on a header from this story that shows its own logo, on the real site after this story's Deploy, on a laptop at full
width. If none of this story's four prints the authored `logo`, the hand test travels with it, word for word, to the story that
does.

| # | URL | Screen | What to do | Dummy data | What you should see |
|---|-----|--------|------------|------------|---------------------|
| 1 | `https://app.inflozo.com/projects/<project A's id>`, then project B's | Editor | In two projects, click a header from Story 9.1 that shows its own logo, and choose the same uploaded image as its **Logo**. | `harbour.jpg` | Both canvases show the harbour. |
| 2 | `https://app.inflozo.com/assets` | Assets | In another tab, click the harbour. Press **Replace file** and pick another image. | `lighthouse.jpg` | The details list both projects. The picture becomes the lighthouse. |
| 3 | each editor's tab | Editor | Click back into each tab. | — | Both logos are the lighthouse. |
| 4 | project A | Deploy | Press **Deploy**, choose `ghost6.inflozo.com`, then **Run checks** and **Ship it**. Open the live site. | — | The live site's logo is the lighthouse. |

**And** *(given an owner by Story 7.29's Review, 2026-12-01 — DW-422, word for word)* a `compileInputOf` test places Story 9.1's
logo header with an owner's asset id over a fake `assets` table and bucket. It asserts that `reads.pictures` carries the row and
moves `inputsHash`, that `tooBig` is the guard's verdict over the budget, and that after `loadPictures` the compile ships the
`assets/images/…` files. Each assertion is red under its planted reversion.

**And** *(given an owner by Story 8.4's Review, 2026-12-09)* an open editor whose page shows the customer's logo asks whether its images still
exist only when the tab or window is come back to — once per return — and never when focus merely moves between the canvas and the panel (DW-441).

*(For this story's Create, from Story 8.2's Review, 2026-12-09: `/pilots` hands its panel no image library, so a design's image field is not drawn there; hand it one, as
`/controls` does. And in a list, the panel knows an item by its place: an image uploaded into one while an undo moves the items would land in another, so the first design with an image
in a list keys the item.)*

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A1); FR-C5 (the compatibility watch), FR-P2's compatibility carve-out (the one email that watch may send), FR-B7 (the `ghost_compat` rows); FR-F1 (button icons and the Icon Picker's canvas entry, R-121). · **Frame:** `A1-<n> <Name>.dc.html` · `A1-0 Category Proof.dc.html` · `P0-2 Icon Slot and Picker.dc.html` (the icon slot and button icons, as R-104 reshapes the picker). The compatibility notice is a transactional send and an in-app row, not a drawn surface; `S3 Dashboard.dc.html` S3e + `B Missing Surfaces.dc.html` B21 are Story 13.4's reader over it. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82), plus a real Resend send for the broadcast.

#### Story 9.2: A1 — designs #5–8

As a user choosing how this part of my site looks,
I want the next designs in this category,
So that I can choose more widely within Headers on my own site.

**Acceptance Criteria:**

**Given** the shared content model and stylesheet delivered by this category's first story
**When** this story lands
**Then** designs #5 Floating Pill · #6 Drawer-First · #7 Mega Bar · #8 Utility + Nav are built **against that same model**, each with its own per-design control schema
**And** #6 Drawer-First's featured post and #7 Mega Bar's post columns take their posts through **Story 5.19's Data
group** (P0·5) — #6 in single-post mode, as Latest Post does — and #7, the library's **first design with several
queries**, names each by its column so the Data group and the reset confirm can tell them apart (DW-165); where a
column's count is a picker rather than a named set (R-18, R-30), its cap is declared with its reason (R-195)
**And** all of them are **Pro**, because `[Free]` is exactly the two designs the owner picked for the category (R-17 as amended, **R-212**) and nothing else, and both shipped in its first story
**And** each design's collapse behaviour follows its archetype at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A1 Headers - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A1-<n> <Name>.dc.html` — and the category's `A1-0 Category Proof.dc.html` tokenisation proof, stress frame and roster
**And** #6 Drawer-First's and #8 Utility + Nav's social rows read the site's social `@site` keys, which Ghost ships from 6.36.0 (MEASUREMENTS §41e; `matrix.json`), not the 6.38.0 of A1's spec §0·8, which is the `{{#social_accounts}}` helper's (DW-123).
**And** #6's takeover and #7's panel are designed in the editor's resting no-JS state, or the owner is asked to pin them open while their contents are selected (DW-150).

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A1). · **Frame:** `A1-<n> <Name>.dc.html` · `A1-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

#### Story 9.3: A1 — designs #9–12

As a user choosing how this part of my site looks,
I want the next designs in this category,
So that I can choose more widely within Headers on my own site.

**Acceptance Criteria:**

**Given** the shared content model and stylesheet delivered by this category's first story
**When** this story lands
**Then** designs #10 Contrast Band · #11 Side Rail · #12 Boxed are built **against that same model**, each with its own per-design control schema
**And** all of them are **Pro**, because `[Free]` is exactly the two designs the owner picked for the category (R-17 as amended, **R-212**) and nothing else, and both shipped in its first story
**And** each design's collapse behaviour follows its archetype at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A1 Headers - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A1-<n> <Name>.dc.html` — and the category's `A1-0 Category Proof.dc.html` tokenisation proof, stress frame and roster

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A1). · **Frame:** `A1-<n> <Name>.dc.html` · `A1-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

#### Story 9.4: A1 — designs #2, #14, #15 and #16 (owner gate)

As a user choosing how this part of my site looks,
I want the next designs in this category,
So that I can choose more widely within Headers on my own site.

**Acceptance Criteria:**

**Given** the shared content model and stylesheet delivered by this category's first story
**When** this story lands
**Then** designs #2 Split Rail · #14 Icon Utilities · #15 Big Type · #16 Reveal are built **against that same model**, each with its own per-design control schema *(#2 Split Rail trades places with the owner's pick #13 Centre Nav, which the first story builds (R-212); #16 Reveal was in no story until DW-177)*
**And** all of them are **Pro**, because `[Free]` is exactly the two designs the owner picked for the category (R-17 as amended, **R-212**) and nothing else, and both shipped in its first story
**And** each design's collapse behaviour follows its archetype at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A1 Headers - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A1-<n> <Name>.dc.html` — and the category's `A1-0 Category Proof.dc.html` tokenisation proof, stress frame and roster
**And** **this story carries the category's owner gate** (§4). §4's automated sheet is green across **every
design in the category**: the category deployed to a real Ghost target and rendered live; NFR-6(c3)'s
canvas-vs-real-Ghost comparison green for every design under its stated exclusions; the NFR-5 accessibility scan
green on every design; compile CI and the FR-J17 quality gate green; the NFR-6(a) render matrix green across
device widths, colour modes and Style Packs; and FR-D17's preservation check green across the category's **full
design ring** — cycle it with `[` and `]` and confirm no content prop **and no control value** is lost
**And** **then the owner, by hand, as a user**: composes a page from the category's designs, deploys it with the
product's own deploy button, views it on the live Ghost site, exercises the controls, confirms the rendered
result changes as designed, and approves
**And** **the member-state pass** (**R-222**): before approving, he looks at every members-aware design in the category as **Logged out user**, **Free member** and **Paid member** through View as (FR-D16)
**And** **the automated sheet is a precondition for the owner's review, never a substitute for it — and his
review is never a substitute for the sheet**
**And** **the next category does not begin until this gate passes.**

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A1). · **Frame:** `A1-<n> <Name>.dc.html` · `A1-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

### A2 · Announcement Bars — 14 designs, 4 stories

*Per-design specs: `A2 Announcement Bars - Spec.md` in the export. Frames: `A2-<n> <Name>.dc.html` and `A2-0 Category Proof.dc.html`. The category's story run opens only once `python3 tools/inventory-gen.py --check` prints "current" for it.*

#### Story 9.5: A2 — the content model, the stylesheet and designs #1–4

As a user choosing how this part of my site looks,
I want this category to exist with its first designs,
So that I can start using Announcement Bars on my own site.

**Acceptance Criteria:**

**Given** the category's per-design spec `A2 Announcement Bars - Spec.md`, which exists today
**When** this story lands
**Then** the category's **shared content model** is authored once — the `contentSchema` union every design in A2 remaps against — and it is the domain FR-D19's park-and-restore rule operates over
**And** the shared list's **Source: Authored · From posts** (A2 §0) is P0·5's authored-or-Ghost switch, built here
in front of Story 5.19's Data group, which Story 5.19 left to the first design that is both
**And** *(moved word for word from Story 5.19 by **R-195**)* a design may cap its own Count below the global and **the
panel states the reason** — here the posts source, capped at the six-message cap with A2's own reason; if no earlier
story has built how a design declares a Count cap and its reason, this one does
**And** the category's **stylesheet** is authored as plain CSS consuming Style Pack custom properties only, outside the app's build pipeline and excluded from Tailwind
**And** designs #1 Rule · #2 Split · #3 Badge · #4 Two-Line are built against that model — **the category's two [Free] designs, the owner's picks (#1 and #2), plus two Pro designs (#3 and #4)** (owner, 2026-09-04; **R-212**, 2026-09-28), so a Free user has something placeable in this category from its very first story
**And** each carries its **own per-design control schema**, every control in the accordion its role names — read from `packages/library/control-groups.json` — and drawn as pills only for short choices (R-113, R-114; `docs/section-authoring.md` § 2)
**And** the category's responsive collapse behaviour follows its **structural archetypes** at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A2 Announcement Bars - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A2-<n> <Name>.dc.html` — and the category's `A2-0 Category Proof.dc.html` tokenisation proof, stress frame and roster
**And** FR-C4's deferred half lands here: S2c offers the site's stored announcement bar as a seed — its text into a placed A2 design's message, its visibility onto Show to, its colour onto the Background role — and once that bar is deployed, a consented one-click 'turn Ghost's own bar off' makes `announcement_clear`'s first call; declining leaves both bars (DW-66).
**And** before A2 is built, the owner rules (R-83) which categories carry Member visibility — `prd.md:909` and `:954` name four, `control-groups.json` gives it to ten — and both are corrected to his answer (DW-185).
**And** this story decides whether an announcement bar may sit below the header: the site doc keeps headers and bars in one band, in the order the user puts them, as Layers lists it and the canvas draws it, while `sections-inventory.md` describes A2 as above the header (DW-306, from Story 5.24e's Create, 2026-10-02).

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A2). · **Frame:** `A2-<n> <Name>.dc.html` · `A2-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

#### Story 9.6: A2 — designs #5–8

As a user choosing how this part of my site looks,
I want the next designs in this category,
So that I can choose more widely within Announcement Bars on my own site.

**Acceptance Criteria:**

**Given** the shared content model and stylesheet delivered by this category's first story
**When** this story lands
**Then** designs #5 Capture · #6 Countdown · #7 Dateline · #8 Ticker are built **against that same model**, each with its own per-design control schema
**And** all of them are **Pro**, because `[Free]` is exactly the two designs the owner picked for the category (R-17 as amended, **R-212**) and nothing else, and both shipped in its first story
**And** each design's collapse behaviour follows its archetype at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A2 Announcement Bars - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A2-<n> <Name>.dc.html` — and the category's `A2-0 Category Proof.dc.html` tokenisation proof, stress frame and roster
**And** before `countdown` ships, the owner rules (R-83) how one day and one hour read — the catalog says '1 days' and '1 hours', A2-6's frame draws 'hrs' — and the catalog, appendix-h1 §3.3a and the module's `strings` carry his answer (DW-144).
**And** the editor stops receiving every placeable design on load: it asks the server for a design a doc names that it has not got, with undo's vanished-design guard and the ring's first paint unchanged, and the payload measured before and after (DW-200).

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A2). · **Frame:** `A2-<n> <Name>.dc.html` · `A2-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

#### Story 9.7: A2 — designs #9–11

As a user choosing how this part of my site looks,
I want the next designs in this category,
So that I can choose more widely within Announcement Bars on my own site.

**Acceptance Criteria:**

**Given** the shared content model and stylesheet delivered by this category's first story
**When** this story lands
**Then** designs #9 Rotator · #10 Pill · #11 Toast are built **against that same model**, each with its own per-design control schema
**And** all of them are **Pro**, because `[Free]` is exactly the two designs the owner picked for the category (R-17 as amended, **R-212**) and nothing else, and both shipped in its first story
**And** each design's collapse behaviour follows its archetype at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A2 Announcement Bars - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A2-<n> <Name>.dc.html` — and the category's `A2-0 Category Proof.dc.html` tokenisation proof, stress frame and roster
**And** the corner design's default corner (#11 Toast; #14 Slide-in Card) is decided against Ghost's floating Subscribe button, which the canvas draws bottom-right, or the spec records why it stays — asked in R-83's shape (DW-276).

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A2). · **Frame:** `A2-<n> <Name>.dc.html` · `A2-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

#### Story 9.8: A2 — designs #12, #14 and #15 (owner gate)

As a user choosing how this part of my site looks,
I want the next designs in this category,
So that I can choose more widely within Announcement Bars on my own site.

**Acceptance Criteria:**

**Given** the shared content model and stylesheet delivered by this category's first story
**When** this story lands
**Then** designs #12 Takeover · #14 Edge · #15 Triple are built **against that same model**, each with its own per-design control schema *(#15 Triple was in no story until DW-177)*
**And** all of them are **Pro**, because `[Free]` is exactly the two designs the owner picked for the category (R-17 as amended, **R-212**) and nothing else, and both shipped in its first story
**And** each design's collapse behaviour follows its archetype at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A2 Announcement Bars - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A2-<n> <Name>.dc.html` — and the category's `A2-0 Category Proof.dc.html` tokenisation proof, stress frame and roster
**And** #12 Takeover's picture carries P0·9's Image focus in the Image Picker popover, and this story first writes into AD-3 how a per-image focus reaches the page on both emitters — a compiler hint, never an inline style (R-51, DW-107).
**And** **this story carries the category's owner gate** (§4). §4's automated sheet is green across **every
design in the category**: the category deployed to a real Ghost target and rendered live; NFR-6(c3)'s
canvas-vs-real-Ghost comparison green for every design under its stated exclusions; the NFR-5 accessibility scan
green on every design; compile CI and the FR-J17 quality gate green; the NFR-6(a) render matrix green across
device widths, colour modes and Style Packs; and FR-D17's preservation check green across the category's **full
design ring** — cycle it with `[` and `]` and confirm no content prop **and no control value** is lost
**And** **then the owner, by hand, as a user**: composes a page from the category's designs, deploys it with the
product's own deploy button, views it on the live Ghost site, exercises the controls, confirms the rendered
result changes as designed, and approves
**And** **the member-state pass** (**R-222**): before approving, he looks at every members-aware design in the category as **Logged out user**, **Free member** and **Paid member** through View as (FR-D16)
**And** **the automated sheet is a precondition for the owner's review, never a substitute for it — and his
review is never a substitute for the sheet**
**And** **the next category does not begin until this gate passes.**

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A2). · **Frame:** `A2-<n> <Name>.dc.html` · `A2-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

### A3 · Footers — 16 designs, 4 stories

*Per-design specs: `A3 Footers - Spec.md` in the export. Frames: `A3-<n> <Name>.dc.html` and `A3-0 Category Proof.dc.html`. The category's story run opens only once `python3 tools/inventory-gen.py --check` prints "current" for it.*

#### Story 9.9: A3 — the content model, the stylesheet and designs #1, #3, #4 and #16

As a user choosing how this part of my site looks,
I want this category to exist with its first designs,
So that I can start using Footers on my own site.

**Acceptance Criteria:**

**Given** the category's per-design spec `A3 Footers - Spec.md`, which exists today
**When** this story lands
**Then** the category's **shared content model** is authored once — the `contentSchema` union every design in A3 remaps against — and it is the domain FR-D19's park-and-restore rule operates over
**And** the category's **stylesheet** is authored as plain CSS consuming Style Pack custom properties only, outside the app's build pipeline and excluded from Tailwind
**And** designs #1 Minimal Line · #3 Two-Tier · #4 Newsletter Band · #16 Mini Bar are built against that model — **the category's two [Free] designs, the owner's picks (#1 and #16), plus two Pro designs (#3 and #4)** (owner, 2026-09-04; **R-212**, 2026-09-28), so a Free user has something placeable in this category from its very first story — #16 Mini Bar trades places with #2 Columns, which Story 9.12 builds (R-212)
**And** each carries its **own per-design control schema**, every control in the accordion its role names — read from `packages/library/control-groups.json` — and drawn as pills only for short choices (R-113, R-114; `docs/section-authoring.md` § 2)
**And** the category's responsive collapse behaviour follows its **structural archetypes** at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A3 Footers - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A3-<n> <Name>.dc.html` — and the category's `A3-0 Category Proof.dc.html` tokenisation proof, stress frame and roster
**And** *(moved from Story 7.3 by its Question 4, owner, 2026-10-06, word for word — DW-342)* `sections-inventory.md` §2's synthesized header and footer: *"If the project has no header/footer singleton at all (nothing designed anywhere), synthesize **A1 #1 Rail** and **A3 #1 Minimal Line** with auto content (`@site.logo`/title, `@site.navigation`; CTA off, search off, member links on)."* — built here, where Minimal Line is made, **in the editor and the theme together**, header and footer at once, because the editor shows what the theme ships (FR-D6: nothing ships that the user could not have looked at first). Until this story, a theme ships exactly the header and footer the project placed.

**And** *(moved from Story 7.28 by its Question 3, owner, 2026-12-01, word for word — **R-308**)* the A3 footer sections' credit
toggle **is this same per-project setting surfaced in context** — Pro-gated, **locked on for Free with the reason shown**, "Credits
stay on with the Free plan." *(Story 7.28's Create: the setting is `projects.credit_enabled`, decided by `creditShown` in
`lib/plan.ts` and handed to the compiler as `CompileInput.credit`; a visible footer draws the credit itself — "Built with Inflozo",
linking to inflozo.com with `rel="nofollow"` (R-307) — and Story 7.28's appended `site-credit` line then steps aside. The A3 frames
name the switch "Attribution" with a "FREE · ON" chip while Theme settings' D6a names it Credits — `Show "Built with Inflozo"`; this
story's Create picks one name for both (R-170).)*

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A3). · **Frame:** `A3-<n> <Name>.dc.html` · `A3-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

#### Story 9.10: A3 — designs #5–8

As a user choosing how this part of my site looks,
I want the next designs in this category,
So that I can choose more widely within Footers on my own site.

**Acceptance Criteria:**

**Given** the shared content model and stylesheet delivered by this category's first story
**When** this story lands
**Then** designs #5 Contrast Band · #6 Centred Stack · #7 Big Type · #8 Sitemap are built **against that same model**, each with its own per-design control schema
**And** all of them are **Pro**, because `[Free]` is exactly the two designs the owner picked for the category (R-17 as amended, **R-212**) and nothing else, and both shipped in its first story
**And** each design's collapse behaviour follows its archetype at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A3 Footers - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A3-<n> <Name>.dc.html` — and the category's `A3-0 Category Proof.dc.html` tokenisation proof, stress frame and roster
**And** #8 Sitemap's author group, ranked by post count, declares `count.posts` — a `{{#get}}` include and a `count.posts desc` order that `DataBinding`, `validate.ts`, `getExprs` and the offline resolver learn here, executed on T1 and T3 (DW-124).

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A3). · **Frame:** `A3-<n> <Name>.dc.html` · `A3-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

#### Story 9.11: A3 — designs #9–12

As a user choosing how this part of my site looks,
I want the next designs in this category,
So that I can choose more widely within Footers on my own site.

**Acceptance Criteria:**

**Given** the shared content model and stylesheet delivered by this category's first story
**When** this story lands
**Then** designs #9 Latest Posts · #10 Contact Block · #11 Colophon · #12 Card are built **against that same model**, each with its own per-design control schema
**And** #9 Latest Posts takes its posts through Story 5.19's Data group, and *(moved word for word from Story 5.19 by
**R-195**)* a design may cap its own Count below the global and **the panel states the reason** — its How many posts
runs two to four (A3 #9)
**And** all of them are **Pro**, because `[Free]` is exactly the two designs the owner picked for the category (R-17 as amended, **R-212**) and nothing else, and both shipped in its first story
**And** each design's collapse behaviour follows its archetype at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A3 Footers - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A3-<n> <Name>.dc.html` — and the category's `A3-0 Category Proof.dc.html` tokenisation proof, stress frame and roster

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A3). · **Frame:** `A3-<n> <Name>.dc.html` · `A3-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

#### Story 9.12: A3 — designs #2, #13, #14 and #15 (owner gate)

As a user choosing how this part of my site looks,
I want the next designs in this category,
So that I can choose more widely within Footers on my own site.

**Acceptance Criteria:**

**Given** the shared content model and stylesheet delivered by this category's first story
**When** this story lands
**Then** designs #2 Columns · #13 Tags · #14 Image Band · #15 Wrap are built **against that same model**, each with its own per-design control schema *(#2 Columns trades places with the owner's pick #16 Mini Bar, which the first story builds (R-212))*
**And** all of them are **Pro**, because `[Free]` is exactly the two designs the owner picked for the category (R-17 as amended, **R-212**) and nothing else, and both shipped in its first story
**And** each design's collapse behaviour follows its archetype at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A3 Footers - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A3-<n> <Name>.dc.html` — and the category's `A3-0 Category Proof.dc.html` tokenisation proof, stress frame and roster
**And** **this story carries the category's owner gate** (§4). §4's automated sheet is green across **every
design in the category**: the category deployed to a real Ghost target and rendered live; NFR-6(c3)'s
canvas-vs-real-Ghost comparison green for every design under its stated exclusions; the NFR-5 accessibility scan
green on every design; compile CI and the FR-J17 quality gate green; the NFR-6(a) render matrix green across
device widths, colour modes and Style Packs; and FR-D17's preservation check green across the category's **full
design ring** — cycle it with `[` and `]` and confirm no content prop **and no control value** is lost
**And** **then the owner, by hand, as a user**: composes a page from the category's designs, deploys it with the
product's own deploy button, views it on the live Ghost site, exercises the controls, confirms the rendered
result changes as designed, and approves
**And** **the member-state pass** (**R-222**): before approving, he looks at every members-aware design in the category as **Logged out user**, **Free member** and **Paid member** through View as (FR-D16)
**And** **the automated sheet is a precondition for the owner's review, never a substitute for it — and his
review is never a substitute for the sheet**
**And** **the next category does not begin until this gate passes.**
**And** *(moved word for word from Story 7.17 by its Question 3 — owner, 2026-10-18, **R-256**)* **two routes are emitted on
demand and only when a design that links to them is actually placed** — all-tags and all-authors, because Ghost serves neither
natively — so a site is never given a page it does not use; #13 Tags' "All 34 tags" is the library's first link to a tag
index, and this story's Create puts FR-F8 (a link to a page Ghost does not publish is authored, and hides until set) against
FR-I5 to the owner (R-83) before it builds either — the one decision A20, A21, A26 and A29 then follow

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A3). · **Frame:** `A3-<n> <Name>.dc.html` · `A3-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

**The Shell Block — 12 stories across 3 categories, 45 designs.** Counts derived from `tools/export-roster.py`, never restated.

*Exit:* **three owner gates passed, one per category** — Headers & Navigation, Announcement Bars, Footers, each
taken in turn and each blocking the next, exactly as a library category's gate does. **The epic does not exit on
a single shell-wide sign-off; it exits when its third gate does.**

---

## Epic 10: The Gated Library Pipeline

The remainder of the library, built **one category at a time in inventory order, beginning with Heroes**, each
behind §4's blocking owner gate.

> Same granularity rule, same gate, same sequencing — **one category at a time in inventory order beginning
> with Heroes**, each behind §4's blocking owner gate, and **no two category stories ever in flight at once**.
> Four designs per story, the first story's four being the two [Free] plus two Pro (owner, 2026-09-04) — the two
> [Free] being the owner's pick for the category (**R-212**).
>
> **Two ordering constraints inside this epic, both §8's.** **A25's owner gate cannot open until E7's card design
> module emits**, because a reading design assessed against Ghost's default card styling is being assessed
> against markup the finished theme will never render. And **A33's treatments are delivered against that module**,
> which must therefore land first.
>
> **Three requirements moved in from Story 5.19 by R-195** (owner, 2026-09-25), word for word: the main feed's
> Pagination style (Story 10.112), the Load-more rule (Stories 10.58 and 10.62), and a design's own Count cap with its
> reason (every category story whose designs cap a Ghost-sourced Count — Epic 9's preamble lists them).
>
> **A third ordering rule, the owner's — R-196 (2026-09-25).** **A34's first story, Story 10.112, runs straight after
> A17's owner gate (Story 10.58) and before A18's first story (Story 10.59).** The rebuilt Post Grids draw no page
> links of their own — A34 attaches them below the main feed (A17-0, settlement 4) — so without it every main feed
> would have none from Story 10.54 to the end of the epic. A34's first four designs are built out of A1, A6 and A17
> pieces, the last of them A17 #18's inset focus ring, so it cannot run before A17's gate. A34's other two stories and
> its owner gate stay where inventory order puts them. It is the one story in this epic that runs outside its
> category's run: `sprint-status.yaml` lists it in its running place, the Create prompt's "previous story" reads that
> order, and the story board follows it.
>
> **Moved in from Story 7.3 by its Question 3 (owner, 2026-10-06), word for word, so none is missed (R-195).** Story 7.3
> builds D5f's warning — the yellow ask before the last section leaves Signup, Signin or Member home — but no design can
> sit on those canvases until A30's first designs, so its hand test cannot run on the live site before them. **Story
> 10.100** carries Story 7.3's owner's manual test, word for word, as part of its own.
>
> **Each category's Layers picture — DW-281 (Story 5.24e's Dev, 2026-10-02).** A category's first story adds its Layers picture,
> extrapolated from S4 and D8's five (R-74); A1, A3, A4, A17 and A22 have theirs (Story 5.24e), and A2's nearest is
> B7's announcement glyph. Until a category's first story lands, its rows and rail tiles draw Hero's.
>
> **Given owners by Story 7.13's Create (2026-10-15), word for word, so none is missed (R-195).** No A33 treatment exists
> before Story 10.110, and R-118 draws no control before the story that makes it work, so these leave Story 7.13's card:
>
> 1. "the surface matches S14b": the Editor cards screen's Treatment dropdown above its Card dropdown, the treatment's own
>    controls in the sidebar while no card's panel is open, the read-only "From the {treatment} treatment" block in every
>    card's panel (S14e), and a card override a new treatment claims dropped with a one-line notice in the panel, never
>    silently kept and outvoted. Goes to **Story 10.110**.
> 2. "the HTML card emits no wrapper element so it cannot be a target of the Rules or Contrast Band values". The Rules half
>    goes to **Story 10.110**, the Contrast Band half to **Story 10.111**.
> 3. "those same three [`header_v2`, `signup`, `cta`] are excluded from a Contrast Band's inversion: a band's plane may run
>    behind them but their surfaces stay the author's". Goes to **Story 10.111**.
>
> **Given owners by Story 7.14's Create (2026-10-16), word for word, so none is missed (R-195).** No A34 design exists
> before Story 10.112, and R-118 draws no control before the story that makes it work, so FR-Q9's pagination half leaves
> Story 7.14's card. Goes to **Story 10.112**, with the frame `D6 Theme Settings Completed.dc.html` D6a:
>
> 1. "the non-placeable treatments — Koenig card styling and pagination styling — are **selectable there**" (Theme
>    Settings), its pagination half;
> 2. "a template with no feed still carries a pagination treatment for when one is added";
> 3. "**emission never depends on a host section existing**, and the selection **survives that section's removal**", for
>    the pagination treatment;
> 4. "its pagination half offers A34's designs from the day they exist — Story 10.112 builds the Pagination style this
>    surface shares (R-195) — and until then draws no pagination row (R-118)";
> 5. from `prd.md`'s file tree, `partials/pagination.hbs` — "a pagination treatment's override of Ghost's own partial —
>    only when one is chosen".
>
> **Given owners by Story 7.15's Create (2026-10-16; Question 1 ruled option 3 by the owner), word for word, so none is
> missed (R-195).** R-244 reverses R-29: FR-Q10 is rewritten to the owner's native-share ruling of 2026-09-01, and no
> design that offers sharing is built before Story 10.82, so R-118 sends every clause to the stories that build share
> designs. A24 #14 is redrawn first, from Story 7.15's spec prompt (DW-360). A25 draws no fallback state, so its stories
> extrapolate it from A26 #9's; A26's stories never follow the stale rows at `A26-3 Card.dc.html:87` and
> `A26-5 Split.dc.html:95`.
>
> 1. "Every design that offers sharing draws **a label and one Share trigger** — a link to `#/share`, the form Ghost's
>    own themes use — which opens **Ghost's own share panel**. The panel owns the destinations and their order." Goes to
>    **Story 10.82** (A24 #14, redrawn), **10.83** (A25 #3, #4), **10.84** (A25 #1, #7, #8), **10.85** (A25 #9),
>    **10.86** (A26 #1, #3, #4, #6), **10.87** (A26 #2, #5), **10.88** (A26 #9, #10, #11) and **10.89** (A26 #13, #14,
>    #15).
> 2. "**Where the site's Ghost has no share panel, the trigger is replaced by Copy link and Email**, two links in the same
>    row. Ghost 5's Portal has no share page, and a bare `#/share` matches none of its links, so there the trigger would
>    do nothing. A theme cannot ask Ghost which version it runs, so **which of the two a site draws comes from a
>    capability flag the app sets from the connected site's Ghost** (`sites.ghost_version`) ⚑." Goes to **Story 10.82**, which builds the flag, and to each A25
>    and A26 story above, which draws the fallback (A25's extrapolated from A26 #9).
> 3. "The project declares **one** sharing setting: **two switches, Copy link and Email — the fallback pair only**. It is
>    **stored once on the project, never per section** — a per-section setting is how two share rows on one site end up
>    disagreeing. With both switches off, the fallback renders **no share affordance at all**, rather than an empty
>    container." Goes to **Story 10.82** and each A25 and A26 story above (both off: no fallback drawn).
> 4. "**Email is a real `mailto:` link built at compile from the post's own canonical URL and title.**" Goes to **Story
>    10.82**.
> 5. "**Copy link is the one destination needing Inflozo's script, and it is the `share` module's only job.** The trigger
>    needs none of Inflozo's, because Portal opens the panel." Goes to **Story 10.23** (`share.js` first authored, for A9
>    #7's copy button), **Story 10.82**, and **10.83**, **10.84** and **10.85**, whose A25 designs declare `share` for
>    the fallback's Copy link though their export lines declare none (added at Story 7.15's Review).
> 6. "**With JavaScript off, the block draws Email alone** (A26 #9's drawn state)." Goes to **Story 10.82** and each A25
>    and A26 story above.
> 7. The frames and the hand test: A24 #14 as redrawn, `D6 Theme Settings Completed.dc.html` D6a's Credits row for the
>    two switches (extrapolated, R-74), and the owner's test (R-80). Goes to **Story 10.82**.

### A4 · Heroes — 17 designs, 5 stories

*Per-design specs: `A4 Heroes - Spec.md` in the export. Frames: `A4-<n> <Name>.dc.html` and `A4-0 Category Proof.dc.html`. The category's story run opens only once `python3 tools/inventory-gen.py --check` prints "current" for it.*

#### Story 10.1: A4 — the content model, the stylesheet and designs #1, #3, #4 and #17

As a user choosing how this part of my site looks,
I want this category to exist with its first designs,
So that I can start using Heroes on my own site.

**Acceptance Criteria:**

**Given** the category's per-design spec `A4 Heroes - Spec.md`, which exists today
**When** this story lands
**Then** the category's **shared content model** is authored once — the `contentSchema` union every design in A4 remaps against — and it is the domain FR-D19's park-and-restore rule operates over
**And** the category's **stylesheet** is authored as plain CSS consuming Style Pack custom properties only, outside the app's build pipeline and excluded from Tailwind
**And** designs #1 Centred · #3 Split · #4 Full Bleed · #17 Slim are built against that model — **the category's two [Free] designs, the owner's picks (#1 and #17), plus two Pro designs (#3 and #4)** (owner, 2026-09-04; **R-212**, 2026-09-28), so a Free user has something placeable in this category from its very first story — #17 Slim trades places with #2 Flush Left, which Story 10.5 builds (R-212)
**And** each carries its **own per-design control schema**, every control in the accordion its role names — read from `packages/library/control-groups.json` — and drawn as pills only for short choices (R-113, R-114; `docs/section-authoring.md` § 2)
**And** the category's responsive collapse behaviour follows its **structural archetypes** at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A4 Heroes - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A4-<n> <Name>.dc.html` — and the category's `A4-0 Category Proof.dc.html` tokenisation proof, stress frame and roster
**And** a field whose spec advises a length rather than capping it (the headline: 'the editor advises at 90 characters') carries an advisory counter declared beside `maxChars` that turns muted past the advice and never refuses a character (DW-180).
**And** A4's stylesheet settles where its layout and its spacing change: Story 6.1 moved section padding and page margin to the token bands (1023 · 767) while A4 #13 keeps its layout breakpoint at 1080, so between 1,024 and 1,080 px it draws the tablet layout on desktop spacing — the frames decide, and Story 10.79 does the same for A24 #1's 835–1,023 window (DW-320, from Story 6.1's Review, 2026-10-03).

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A4). · **Frame:** `A4-<n> <Name>.dc.html` · `A4-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

#### Story 10.2: A4 — designs #5–8

As a user choosing how this part of my site looks,
I want the next designs in this category,
So that I can choose more widely within Heroes on my own site.

**Acceptance Criteria:**

**Given** the shared content model and stylesheet delivered by this category's first story
**When** this story lands
**Then** designs #5 Image Under · #6 Big Type · #7 Masthead · #8 Card are built **against that same model**, each with its own per-design control schema
**And** all of them are **Pro**, because `[Free]` is exactly the two designs the owner picked for the category (R-17 as amended, **R-212**) and nothing else, and both shipped in its first story
**And** each design's collapse behaviour follows its archetype at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A4 Heroes - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A4-<n> <Name>.dc.html` — and the category's `A4-0 Category Proof.dc.html` tokenisation proof, stress frame and roster

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A4). · **Frame:** `A4-<n> <Name>.dc.html` · `A4-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

#### Story 10.3: A4 — designs #9–11

As a user choosing how this part of my site looks,
I want the next designs in this category,
So that I can choose more widely within Heroes on my own site.

**Acceptance Criteria:**

**Given** the shared content model and stylesheet delivered by this category's first story
**When** this story lands
**Then** designs #9 Contrast Band · #10 Video Poster · #11 Subscribe are built **against that same model**, each with its own per-design control schema
**And** all of them are **Pro**, because `[Free]` is exactly the two designs the owner picked for the category (R-17 as amended, **R-212**) and nothing else, and both shipped in its first story
**And** each design's collapse behaviour follows its archetype at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A4 Heroes - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A4-<n> <Name>.dc.html` — and the category's `A4-0 Category Proof.dc.html` tokenisation proof, stress frame and roster

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A4). · **Frame:** `A4-<n> <Name>.dc.html` · `A4-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

#### Story 10.4: A4 — designs #12–14

As a user choosing how this part of my site looks,
I want the next designs in this category,
So that I can choose more widely within Heroes on my own site.

**Acceptance Criteria:**

**Given** the shared content model and stylesheet delivered by this category's first story
**When** this story lands
**Then** designs #12 Offset Image · #13 Latest Post · #14 Full Height are built **against that same model**, each with its own per-design control schema
**And** all of them are **Pro**, because `[Free]` is exactly the two designs the owner picked for the category (R-17 as amended, **R-212**) and nothing else, and both shipped in its first story
**And** each design's collapse behaviour follows its archetype at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A4 Heroes - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A4-<n> <Name>.dc.html` — and the category's `A4-0 Category Proof.dc.html` tokenisation proof, stress frame and roster — #13 Latest Post's included (DW-154)
**And** #13 Latest Post ships no sample-site link as a default — its secondary action renders nothing until the customer picks a destination (FR-F8) — and the validator refuses a design default on `orbit-weekly.example` (DW-160).

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A4). · **Frame:** `A4-<n> <Name>.dc.html` · `A4-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

#### Story 10.5: A4 — designs #2, #16 and #18 (owner gate)

As a user choosing how this part of my site looks,
I want the next designs in this category,
So that I can choose more widely within Heroes on my own site.

**Acceptance Criteria:**

**Given** the shared content model and stylesheet delivered by this category's first story
**When** this story lands
**Then** designs #2 Flush Left · #16 Pull Quote · #18 Overlap Card are built **against that same model**, each with its own per-design control schema *(#2 Flush Left trades places with the owner's pick #17 Slim, which the first story builds (R-212); #18 Overlap Card was in no story until DW-177)*
**And** all of them are **Pro**, because `[Free]` is exactly the two designs the owner picked for the category (R-17 as amended, **R-212**) and nothing else, and both shipped in its first story
**And** each design's collapse behaviour follows its archetype at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A4 Heroes - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A4-<n> <Name>.dc.html` — and the category's `A4-0 Category Proof.dc.html` tokenisation proof, stress frame and roster
**And** #2's Value source Member count prints `{{total_members}}` on a linked site from member counts the site snapshot stores, executed on T1 and T3 (DW-247).
**And** **this story carries the category's owner gate** (§4). §4's automated sheet is green across **every
design in the category**: the category deployed to a real Ghost target and rendered live; NFR-6(c3)'s
canvas-vs-real-Ghost comparison green for every design under its stated exclusions; the NFR-5 accessibility scan
green on every design; compile CI and the FR-J17 quality gate green; the NFR-6(a) render matrix green across
device widths, colour modes and Style Packs; and FR-D17's preservation check green across the category's **full
design ring** — cycle it with `[` and `]` and confirm no content prop **and no control value** is lost
**And** **then the owner, by hand, as a user**: composes a page from the category's designs, deploys it with the
product's own deploy button, views it on the live Ghost site, exercises the controls, confirms the rendered
result changes as designed, and approves
**And** **the member-state pass** (**R-222**): before approving, he looks at every members-aware design in the category as **Logged out user**, **Free member** and **Paid member** through View as (FR-D16)
**And** **the automated sheet is a precondition for the owner's review, never a substitute for it — and his
review is never a substitute for the sheet**
**And** **the next category does not begin until this gate passes.**

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A4). · **Frame:** `A4-<n> <Name>.dc.html` · `A4-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

### A5 · Features — 16 designs, 4 stories

*Per-design specs: `A5 Features - Spec.md` in the export. Frames: `A5-<n> <Name>.dc.html` and `A5-0 Category Proof.dc.html`. The category's story run opens only once `python3 tools/inventory-gen.py --check` prints "current" for it.*

#### Story 10.6: A5 — the content model, the stylesheet and designs #1, #3, #4 and #6

As a user choosing how this part of my site looks,
I want this category to exist with its first designs,
So that I can start using Features on my own site.

**Acceptance Criteria:**

**Given** the category's per-design spec `A5 Features - Spec.md`, which exists today
**When** this story lands
**Then** the category's **shared content model** is authored once — the `contentSchema` union every design in A5 remaps against — and it is the domain FR-D19's park-and-restore rule operates over
**And** the category's **stylesheet** is authored as plain CSS consuming Style Pack custom properties only, outside the app's build pipeline and excluded from Tailwind
**And** designs #1 Three Up · #3 Four Up · #4 Cards · #6 Rows are built against that model — **the category's two [Free] designs, the owner's picks (#1 and #6), plus two Pro designs (#3 and #4)** (owner, 2026-09-04; **R-212**, 2026-09-28), so a Free user has something placeable in this category from its very first story — #6 Rows trades places with #2 Two Up, which Story 10.7 builds (R-212)
**And** each carries its **own per-design control schema**, every control in the accordion its role names — read from `packages/library/control-groups.json` — and drawn as pills only for short choices (R-113, R-114; `docs/section-authoring.md` § 2)
**And** the category's responsive collapse behaviour follows its **structural archetypes** at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A5 Features - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A5-<n> <Name>.dc.html` — and the category's `A5-0 Category Proof.dc.html` tokenisation proof, stress frame and roster

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A5). · **Frame:** `A5-<n> <Name>.dc.html` · `A5-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

#### Story 10.7: A5 — designs #2, #5, #7 and #8

As a user choosing how this part of my site looks,
I want the next designs in this category,
So that I can choose more widely within Features on my own site.

**Acceptance Criteria:**

**Given** the shared content model and stylesheet delivered by this category's first story
**When** this story lands
**Then** designs #2 Two Up · #5 Split Head · #7 Alternating Media · #8 Media Top are built **against that same model**, each with its own per-design control schema *(#2 Two Up trades places with the owner's pick #6 Rows, which the first story builds (R-212))*
**And** all of them are **Pro**, because `[Free]` is exactly the two designs the owner picked for the category (R-17 as amended, **R-212**) and nothing else, and both shipped in its first story
**And** each design's collapse behaviour follows its archetype at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A5 Features - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A5-<n> <Name>.dc.html` — and the category's `A5-0 Category Proof.dc.html` tokenisation proof, stress frame and roster

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A5). · **Frame:** `A5-<n> <Name>.dc.html` · `A5-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

#### Story 10.8: A5 — designs #9–12

As a user choosing how this part of my site looks,
I want the next designs in this category,
So that I can choose more widely within Features on my own site.

**Acceptance Criteria:**

**Given** the shared content model and stylesheet delivered by this category's first story
**When** this story lands
**Then** designs #9 Bento · #10 Contrast Band · #11 Checklist · #12 Tabs are built **against that same model**, each with its own per-design control schema
**And** all of them are **Pro**, because `[Free]` is exactly the two designs the owner picked for the category (R-17 as amended, **R-212**) and nothing else, and both shipped in its first story
**And** each design's collapse behaviour follows its archetype at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A5 Features - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A5-<n> <Name>.dc.html` — and the category's `A5-0 Category Proof.dc.html` tokenisation proof, stress frame and roster

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A5). · **Frame:** `A5-<n> <Name>.dc.html` · `A5-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

#### Story 10.9: A5 — designs #13–16 (owner gate)

As a user choosing how this part of my site looks,
I want the next designs in this category,
So that I can choose more widely within Features on my own site.

**Acceptance Criteria:**

**Given** the shared content model and stylesheet delivered by this category's first story
**When** this story lands
**Then** designs #13 Spotlight · #14 Scroller · #15 Index · #16 Panel are built **against that same model**, each with its own per-design control schema
**And** all of them are **Pro**, because `[Free]` is exactly the two designs the owner picked for the category (R-17 as amended, **R-212**) and nothing else, and both shipped in its first story
**And** each design's collapse behaviour follows its archetype at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A5 Features - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A5-<n> <Name>.dc.html` — and the category's `A5-0 Category Proof.dc.html` tokenisation proof, stress frame and roster
**And** **this story carries the category's owner gate** (§4). §4's automated sheet is green across **every
design in the category**: the category deployed to a real Ghost target and rendered live; NFR-6(c3)'s
canvas-vs-real-Ghost comparison green for every design under its stated exclusions; the NFR-5 accessibility scan
green on every design; compile CI and the FR-J17 quality gate green; the NFR-6(a) render matrix green across
device widths, colour modes and Style Packs; and FR-D17's preservation check green across the category's **full
design ring** — cycle it with `[` and `]` and confirm no content prop **and no control value** is lost
**And** **then the owner, by hand, as a user**: composes a page from the category's designs, deploys it with the
product's own deploy button, views it on the live Ghost site, exercises the controls, confirms the rendered
result changes as designed, and approves
**And** **the member-state pass** (**R-222**): before approving, he looks at every members-aware design in the category as **Logged out user**, **Free member** and **Paid member** through View as (FR-D16)
**And** **the automated sheet is a precondition for the owner's review, never a substitute for it — and his
review is never a substitute for the sheet**
**And** **the next category does not begin until this gate passes.**

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A5). · **Frame:** `A5-<n> <Name>.dc.html` · `A5-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

### A6 · CTA Banners — 15 designs, 4 stories

*Per-design specs: `A6 CTA Banners - Spec.md` in the export. Frames: `A6-<n> <Name>.dc.html` and `A6-0 Category Proof.dc.html`. The category's story run opens only once `python3 tools/inventory-gen.py --check` prints "current" for it.*

#### Story 10.10: A6 — the content model, the stylesheet and designs #1, #3, #4 and #10

As a user choosing how this part of my site looks,
I want this category to exist with its first designs,
So that I can start using CTA Banners on my own site.

**Acceptance Criteria:**

**Given** the category's per-design spec `A6 CTA Banners - Spec.md`, which exists today
**When** this story lands
**Then** the category's **shared content model** is authored once — the `contentSchema` union every design in A6 remaps against — and it is the domain FR-D19's park-and-restore rule operates over
**And** the category's **stylesheet** is authored as plain CSS consuming Style Pack custom properties only, outside the app's build pipeline and excluded from Tailwind
**And** designs #1 Centred · #3 Split · #4 Card · #10 Slim are built against that model — **the category's two [Free] designs, the owner's picks (#1 and #10), plus two Pro designs (#3 and #4)** (owner, 2026-09-04; **R-212**, 2026-09-28), so a Free user has something placeable in this category from its very first story — #10 Slim trades places with #2 Flush Left, which Story 10.12 builds (R-212)
**And** each carries its **own per-design control schema**, every control in the accordion its role names — read from `packages/library/control-groups.json` — and drawn as pills only for short choices (R-113, R-114; `docs/section-authoring.md` § 2)
**And** the category's responsive collapse behaviour follows its **structural archetypes** at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A6 CTA Banners - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A6-<n> <Name>.dc.html` — and the category's `A6-0 Category Proof.dc.html` tokenisation proof, stress frame and roster

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A6). · **Frame:** `A6-<n> <Name>.dc.html` · `A6-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

#### Story 10.11: A6 — designs #5–8

As a user choosing how this part of my site looks,
I want the next designs in this category,
So that I can choose more widely within CTA Banners on my own site.

**Acceptance Criteria:**

**Given** the shared content model and stylesheet delivered by this category's first story
**When** this story lands
**Then** designs #5 Contrast Band · #6 Inline Form · #7 Full Bleed Image · #8 Image Split are built **against that same model**, each with its own per-design control schema
**And** all of them are **Pro**, because `[Free]` is exactly the two designs the owner picked for the category (R-17 as amended, **R-212**) and nothing else, and both shipped in its first story
**And** each design's collapse behaviour follows its archetype at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A6 CTA Banners - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A6-<n> <Name>.dc.html` — and the category's `A6-0 Category Proof.dc.html` tokenisation proof, stress frame and roster

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A6). · **Frame:** `A6-<n> <Name>.dc.html` · `A6-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

#### Story 10.12: A6 — designs #2, #9, #11 and #12

As a user choosing how this part of my site looks,
I want the next designs in this category,
So that I can choose more widely within CTA Banners on my own site.

**Acceptance Criteria:**

**Given** the shared content model and stylesheet delivered by this category's first story
**When** this story lands
**Then** designs #2 Flush Left · #9 Big Type · #11 Reasons · #12 Pair are built **against that same model**, each with its own per-design control schema *(#2 Flush Left trades places with the owner's pick #10 Slim, which the first story builds (R-212))*
**And** all of them are **Pro**, because `[Free]` is exactly the two designs the owner picked for the category (R-17 as amended, **R-212**) and nothing else, and both shipped in its first story
**And** each design's collapse behaviour follows its archetype at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A6 CTA Banners - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A6-<n> <Name>.dc.html` — and the category's `A6-0 Category Proof.dc.html` tokenisation proof, stress frame and roster

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A6). · **Frame:** `A6-<n> <Name>.dc.html` · `A6-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

#### Story 10.13: A6 — designs #13–15 (owner gate)

As a user choosing how this part of my site looks,
I want the next designs in this category,
So that I can choose more widely within CTA Banners on my own site.

**Acceptance Criteria:**

**Given** the shared content model and stylesheet delivered by this category's first story
**When** this story lands
**Then** designs #13 Overlap · #14 Members · #15 Signature are built **against that same model**, each with its own per-design control schema
**And** all of them are **Pro**, because `[Free]` is exactly the two designs the owner picked for the category (R-17 as amended, **R-212**) and nothing else, and both shipped in its first story
**And** each design's collapse behaviour follows its archetype at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A6 CTA Banners - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A6-<n> <Name>.dc.html` — and the category's `A6-0 Category Proof.dc.html` tokenisation proof, stress frame and roster
**And** **this story carries the category's owner gate** (§4). §4's automated sheet is green across **every
design in the category**: the category deployed to a real Ghost target and rendered live; NFR-6(c3)'s
canvas-vs-real-Ghost comparison green for every design under its stated exclusions; the NFR-5 accessibility scan
green on every design; compile CI and the FR-J17 quality gate green; the NFR-6(a) render matrix green across
device widths, colour modes and Style Packs; and FR-D17's preservation check green across the category's **full
design ring** — cycle it with `[` and `]` and confirm no content prop **and no control value** is lost
**And** **then the owner, by hand, as a user**: composes a page from the category's designs, deploys it with the
product's own deploy button, views it on the live Ghost site, exercises the controls, confirms the rendered
result changes as designed, and approves
**And** **the member-state pass** (**R-222**): before approving, he looks at every members-aware design in the category as **Logged out user**, **Free member** and **Paid member** through View as (FR-D16)
**And** **the automated sheet is a precondition for the owner's review, never a substitute for it — and his
review is never a substitute for the sheet**
**And** **the next category does not begin until this gate passes.**

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A6). · **Frame:** `A6-<n> <Name>.dc.html` · `A6-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

### A7 · Pricing and Tiers — 15 designs, 4 stories

*Per-design specs: `A7 Pricing and Tiers - Spec.md` in the export. Frames: `A7-<n> <Name>.dc.html` and `A7-0 Category Proof.dc.html`. The category's story run opens only once `python3 tools/inventory-gen.py --check` prints "current" for it.*

#### Story 10.14: A7 — the content model, the stylesheet and designs #1, #3, #4 and #12

As a user choosing how this part of my site looks,
I want this category to exist with its first designs,
So that I can start using Pricing and Tiers on my own site.

**Acceptance Criteria:**

**Given** the category's per-design spec `A7 Pricing and Tiers - Spec.md`, which exists today
**When** this story lands
**Then** the category's **shared content model** is authored once — the `contentSchema` union every design in A7 remaps against — and it is the domain FR-D19's park-and-restore rule operates over
**And** the category's **stylesheet** is authored as plain CSS consuming Style Pack custom properties only, outside the app's build pipeline and excluded from Tailwind
**And** designs #1 Cards · #3 Stack · #4 Split Head · #12 Ledger are built against that model — **the category's two [Free] designs, the owner's picks (#1 and #12), plus two Pro designs (#3 and #4)** (owner, 2026-09-04; **R-212**, 2026-09-28), so a Free user has something placeable in this category from its very first story — #12 Ledger trades places with #2 Table, which Story 10.16 builds (R-212)
**And** each carries its **own per-design control schema**, every control in the accordion its role names — read from `packages/library/control-groups.json` — and drawn as pills only for short choices (R-113, R-114; `docs/section-authoring.md` § 2)
**And** the category's responsive collapse behaviour follows its **structural archetypes** at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A7 Pricing and Tiers - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A7-<n> <Name>.dc.html` — and the category's `A7-0 Category Proof.dc.html` tokenisation proof, stress frame and roster

**And** *(Story 5.20, DW-264)* this category is the first to print a tier's price and its benefits, so it builds both:
the shim's `{{price}}` (a tier's prices arrive in the smallest currency unit) and a repeatable `benefits` in the tier
scope (`packages/library/contexts/matrix.json` types it a `list` with no `of`, so no design can repeat it today)
**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A7). · **Frame:** `A7-<n> <Name>.dc.html` · `A7-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

#### Story 10.15: A7 — designs #5–8

As a user choosing how this part of my site looks,
I want the next designs in this category,
So that I can choose more widely within Pricing and Tiers on my own site.

**Acceptance Criteria:**

**Given** the shared content model and stylesheet delivered by this category's first story
**When** this story lands
**Then** designs #5 Contrast Band · #6 Single Tier · #7 Highlight · #8 Slim Row are built **against that same model**, each with its own per-design control schema
**And** all of them are **Pro**, because `[Free]` is exactly the two designs the owner picked for the category (R-17 as amended, **R-212**) and nothing else, and both shipped in its first story
**And** each design's collapse behaviour follows its archetype at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A7 Pricing and Tiers - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A7-<n> <Name>.dc.html` — and the category's `A7-0 Category Proof.dc.html` tokenisation proof, stress frame and roster

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A7). · **Frame:** `A7-<n> <Name>.dc.html` · `A7-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

#### Story 10.16: A7 — designs #2, #9, #10 and #11

As a user choosing how this part of my site looks,
I want the next designs in this category,
So that I can choose more widely within Pricing and Tiers on my own site.

**Acceptance Criteria:**

**Given** the shared content model and stylesheet delivered by this category's first story
**When** this story lands
**Then** designs #2 Table · #9 Big Price · #10 Tabs · #11 Free and Paid are built **against that same model**, each with its own per-design control schema *(#2 Table trades places with the owner's pick #12 Ledger, which the first story builds (R-212))*
**And** all of them are **Pro**, because `[Free]` is exactly the two designs the owner picked for the category (R-17 as amended, **R-212**) and nothing else, and both shipped in its first story
**And** each design's collapse behaviour follows its archetype at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A7 Pricing and Tiers - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A7-<n> <Name>.dc.html` — and the category's `A7-0 Category Proof.dc.html` tokenisation proof, stress frame and roster

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A7). · **Frame:** `A7-<n> <Name>.dc.html` · `A7-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

#### Story 10.17: A7 — designs #13–15 (owner gate)

As a user choosing how this part of my site looks,
I want the next designs in this category,
So that I can choose more widely within Pricing and Tiers on my own site.

**Acceptance Criteria:**

**Given** the shared content model and stylesheet delivered by this category's first story
**When** this story lands
**Then** designs #13 Members · #14 Assurances · #15 Both Prices are built **against that same model**, each with its own per-design control schema
**And** all of them are **Pro**, because `[Free]` is exactly the two designs the owner picked for the category (R-17 as amended, **R-212**) and nothing else, and both shipped in its first story
**And** each design's collapse behaviour follows its archetype at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A7 Pricing and Tiers - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A7-<n> <Name>.dc.html` — and the category's `A7-0 Category Proof.dc.html` tokenisation proof, stress frame and roster
**And** **this story carries the category's owner gate** (§4). §4's automated sheet is green across **every
design in the category**: the category deployed to a real Ghost target and rendered live; NFR-6(c3)'s
canvas-vs-real-Ghost comparison green for every design under its stated exclusions; the NFR-5 accessibility scan
green on every design; compile CI and the FR-J17 quality gate green; the NFR-6(a) render matrix green across
device widths, colour modes and Style Packs; and FR-D17's preservation check green across the category's **full
design ring** — cycle it with `[` and `]` and confirm no content prop **and no control value** is lost
**And** **then the owner, by hand, as a user**: composes a page from the category's designs, deploys it with the
product's own deploy button, views it on the live Ghost site, exercises the controls, confirms the rendered
result changes as designed, and approves
**And** **the member-state pass** (**R-222**): before approving, he looks at every members-aware design in the category as **Logged out user**, **Free member** and **Paid member** through View as (FR-D16)
**And** **the automated sheet is a precondition for the owner's review, never a substitute for it — and his
review is never a substitute for the sheet**
**And** **the next category does not begin until this gate passes.**

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A7). · **Frame:** `A7-<n> <Name>.dc.html` · `A7-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

### A8 · Testimonials — 15 designs, 4 stories

*Per-design specs: `A8 Testimonials - Spec.md` in the export. Frames: `A8-<n> <Name>.dc.html` and `A8-0 Category Proof.dc.html`. The category's story run opens only once `python3 tools/inventory-gen.py --check` prints "current" for it.*

#### Story 10.18: A8 — the content model, the stylesheet and designs #1–4

As a user choosing how this part of my site looks,
I want this category to exist with its first designs,
So that I can start using Testimonials on my own site.

**Acceptance Criteria:**

**Given** the category's per-design spec `A8 Testimonials - Spec.md`, which exists today
**When** this story lands
**Then** the category's **shared content model** is authored once — the `contentSchema` union every design in A8 remaps against — and it is the domain FR-D19's park-and-restore rule operates over
**And** the category's **stylesheet** is authored as plain CSS consuming Style Pack custom properties only, outside the app's build pipeline and excluded from Tailwind
**And** designs #1 Single · #2 Three Up · #3 Two Up · #4 Grid are built against that model — **the category's two [Free] designs, the owner's picks (#1 and #2), plus two Pro designs (#3 and #4)** (owner, 2026-09-04; **R-212**, 2026-09-28), so a Free user has something placeable in this category from its very first story
**And** each carries its **own per-design control schema**, every control in the accordion its role names — read from `packages/library/control-groups.json` — and drawn as pills only for short choices (R-113, R-114; `docs/section-authoring.md` § 2)
**And** the category's responsive collapse behaviour follows its **structural archetypes** at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A8 Testimonials - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A8-<n> <Name>.dc.html` — and the category's `A8-0 Category Proof.dc.html` tokenisation proof, stress frame and roster

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A8). · **Frame:** `A8-<n> <Name>.dc.html` · `A8-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

#### Story 10.19: A8 — designs #5–8

As a user choosing how this part of my site looks,
I want the next designs in this category,
So that I can choose more widely within Testimonials on my own site.

**Acceptance Criteria:**

**Given** the shared content model and stylesheet delivered by this category's first story
**When** this story lands
**Then** designs #5 Wall · #6 Split Head · #7 Slider · #8 Portrait are built **against that same model**, each with its own per-design control schema
**And** all of them are **Pro**, because `[Free]` is exactly the two designs the owner picked for the category (R-17 as amended, **R-212**) and nothing else, and both shipped in its first story
**And** each design's collapse behaviour follows its archetype at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A8 Testimonials - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A8-<n> <Name>.dc.html` — and the category's `A8-0 Category Proof.dc.html` tokenisation proof, stress frame and roster

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A8). · **Frame:** `A8-<n> <Name>.dc.html` · `A8-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

#### Story 10.20: A8 — designs #9–12

As a user choosing how this part of my site looks,
I want the next designs in this category,
So that I can choose more widely within Testimonials on my own site.

**Acceptance Criteria:**

**Given** the shared content model and stylesheet delivered by this category's first story
**When** this story lands
**Then** designs #9 Contrast Band · #10 Big Quote · #11 Faces · #12 Rows are built **against that same model**, each with its own per-design control schema
**And** all of them are **Pro**, because `[Free]` is exactly the two designs the owner picked for the category (R-17 as amended, **R-212**) and nothing else, and both shipped in its first story
**And** each design's collapse behaviour follows its archetype at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A8 Testimonials - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A8-<n> <Name>.dc.html` — and the category's `A8-0 Category Proof.dc.html` tokenisation proof, stress frame and roster

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A8). · **Frame:** `A8-<n> <Name>.dc.html` · `A8-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

#### Story 10.21: A8 — designs #13–15 (owner gate)

As a user choosing how this part of my site looks,
I want the next designs in this category,
So that I can choose more widely within Testimonials on my own site.

**Acceptance Criteria:**

**Given** the shared content model and stylesheet delivered by this category's first story
**When** this story lands
**Then** designs #13 Highlight · #14 Slim Line · #15 Overlap are built **against that same model**, each with its own per-design control schema
**And** all of them are **Pro**, because `[Free]` is exactly the two designs the owner picked for the category (R-17 as amended, **R-212**) and nothing else, and both shipped in its first story
**And** each design's collapse behaviour follows its archetype at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A8 Testimonials - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A8-<n> <Name>.dc.html` — and the category's `A8-0 Category Proof.dc.html` tokenisation proof, stress frame and roster
**And** **this story carries the category's owner gate** (§4). §4's automated sheet is green across **every
design in the category**: the category deployed to a real Ghost target and rendered live; NFR-6(c3)'s
canvas-vs-real-Ghost comparison green for every design under its stated exclusions; the NFR-5 accessibility scan
green on every design; compile CI and the FR-J17 quality gate green; the NFR-6(a) render matrix green across
device widths, colour modes and Style Packs; and FR-D17's preservation check green across the category's **full
design ring** — cycle it with `[` and `]` and confirm no content prop **and no control value** is lost
**And** **then the owner, by hand, as a user**: composes a page from the category's designs, deploys it with the
product's own deploy button, views it on the live Ghost site, exercises the controls, confirms the rendered
result changes as designed, and approves
**And** **the member-state pass** (**R-222**): before approving, he looks at every members-aware design in the category as **Logged out user**, **Free member** and **Paid member** through View as (FR-D16)
**And** **the automated sheet is a precondition for the owner's review, never a substitute for it — and his
review is never a substitute for the sheet**
**And** **the next category does not begin until this gate passes.**

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A8). · **Frame:** `A8-<n> <Name>.dc.html` · `A8-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

### A9 · FAQ — 14 designs, 4 stories

*Per-design specs: `A9 FAQ - Spec.md` in the export. Frames: `A9-<n> <Name>.dc.html` and `A9-0 Category Proof.dc.html`. The category's story run opens only once `python3 tools/inventory-gen.py --check` prints "current" for it.*

#### Story 10.22: A9 — the content model, the stylesheet and designs #1–4

As a user choosing how this part of my site looks,
I want this category to exist with its first designs,
So that I can start using FAQ on my own site.

**Acceptance Criteria:**

**Given** the category's per-design spec `A9 FAQ - Spec.md`, which exists today
**When** this story lands
**Then** the category's **shared content model** is authored once — the `contentSchema` union every design in A9 remaps against — and it is the domain FR-D19's park-and-restore rule operates over
**And** the category's **stylesheet** is authored as plain CSS consuming Style Pack custom properties only, outside the app's build pipeline and excluded from Tailwind
**And** designs #1 Accordion · #2 Two Column · #3 Open List · #4 Cards are built against that model — **the category's two [Free] designs, the owner's picks (#1 and #3), plus two Pro designs (#2 and #4)** (owner, 2026-09-04; **R-212**, 2026-09-28), so a Free user has something placeable in this category from its very first story
**And** each carries its **own per-design control schema**, every control in the accordion its role names — read from `packages/library/control-groups.json` — and drawn as pills only for short choices (R-113, R-114; `docs/section-authoring.md` § 2)
**And** the category's responsive collapse behaviour follows its **structural archetypes** at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A9 FAQ - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A9-<n> <Name>.dc.html` — and the category's `A9-0 Category Proof.dc.html` tokenisation proof, stress frame and roster

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A9). · **Frame:** `A9-<n> <Name>.dc.html` · `A9-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

#### Story 10.23: A9 — designs #5–8

As a user choosing how this part of my site looks,
I want the next designs in this category,
So that I can choose more widely within FAQ on my own site.

**Acceptance Criteria:**

**Given** the shared content model and stylesheet delivered by this category's first story
**When** this story lands
**Then** designs #5 Split Head · #6 Grouped · #7 Index · #8 Contrast Band are built **against that same model**, each with its own per-design control schema
**And** all of them are **Pro**, because `[Free]` is exactly the two designs the owner picked for the category (R-17 as amended, **R-212**) and nothing else, and both shipped in its first story
**And** each design's collapse behaviour follows its archetype at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A9 FAQ - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A9-<n> <Name>.dc.html` — and the category's `A9-0 Category Proof.dc.html` tokenisation proof, stress frame and roster
**And** *(from Story 7.15's Question 1, option 3 (owner, 2026-10-16), word for word — R-118, R-195; FR-Q10, R-244)* #7 Index's copy button is where `share.js` is first authored: "**Copy link is the one destination needing Inflozo's script, and it is the `share` module's only job.**" — the module copies a link and does nothing else (no `navigator.share()`, no share links of its own), and Story 10.82's fallback Copy link is the same job; this story rewrites research §7's `share` no-JS row (`research-section-js-libraries.md`) to that one job, edit-safe reason included, as the row's dated note (Story 7.15) says, and Story 10.82 rewrites it again for the fallback pair
**And** *(given an owner by Story 7.15's Create, 2026-10-16 — **DW-359**)* before `share.js` is authored, `tools/derive-module-reach.py` names `share` for A9 #7 and not for A10 #9 or #12: it reads every module a design's own line declares, not only the text before its first JS-off sentence, and counts no module named inside a declaration of none; research §2.1's row 21 is re-derived from it

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A9), FR-Q10 (from Story 7.15). · **Frame:** `A9-<n> <Name>.dc.html` · `A9-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

#### Story 10.24: A9 — designs #9–11

As a user choosing how this part of my site looks,
I want the next designs in this category,
So that I can choose more widely within FAQ on my own site.

**Acceptance Criteria:**

**Given** the shared content model and stylesheet delivered by this category's first story
**When** this story lands
**Then** designs #9 Numbered · #10 Image Split · #11 Tabs are built **against that same model**, each with its own per-design control schema
**And** all of them are **Pro**, because `[Free]` is exactly the two designs the owner picked for the category (R-17 as amended, **R-212**) and nothing else, and both shipped in its first story
**And** each design's collapse behaviour follows its archetype at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A9 FAQ - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A9-<n> <Name>.dc.html` — and the category's `A9-0 Category Proof.dc.html` tokenisation proof, stress frame and roster

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A9). · **Frame:** `A9-<n> <Name>.dc.html` · `A9-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

#### Story 10.25: A9 — designs #13, #14 and #15 (owner gate)

As a user choosing how this part of my site looks,
I want the next designs in this category,
So that I can choose more widely within FAQ on my own site.

**Acceptance Criteria:**

**Given** the shared content model and stylesheet delivered by this category's first story
**When** this story lands
**Then** designs #13 Slim · #14 Ask · #15 Ledger are built **against that same model**, each with its own per-design control schema *(#15 Ledger was in no story until DW-177)*
**And** all of them are **Pro**, because `[Free]` is exactly the two designs the owner picked for the category (R-17 as amended, **R-212**) and nothing else, and both shipped in its first story
**And** each design's collapse behaviour follows its archetype at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A9 FAQ - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A9-<n> <Name>.dc.html` — and the category's `A9-0 Category Proof.dc.html` tokenisation proof, stress frame and roster
**And** **this story carries the category's owner gate** (§4). §4's automated sheet is green across **every
design in the category**: the category deployed to a real Ghost target and rendered live; NFR-6(c3)'s
canvas-vs-real-Ghost comparison green for every design under its stated exclusions; the NFR-5 accessibility scan
green on every design; compile CI and the FR-J17 quality gate green; the NFR-6(a) render matrix green across
device widths, colour modes and Style Packs; and FR-D17's preservation check green across the category's **full
design ring** — cycle it with `[` and `]` and confirm no content prop **and no control value** is lost
**And** **then the owner, by hand, as a user**: composes a page from the category's designs, deploys it with the
product's own deploy button, views it on the live Ghost site, exercises the controls, confirms the rendered
result changes as designed, and approves
**And** **the member-state pass** (**R-222**): before approving, he looks at every members-aware design in the category as **Logged out user**, **Free member** and **Paid member** through View as (FR-D16)
**And** **the automated sheet is a precondition for the owner's review, never a substitute for it — and his
review is never a substitute for the sheet**
**And** **the next category does not begin until this gate passes.**

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A9). · **Frame:** `A9-<n> <Name>.dc.html` · `A9-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

### A10 · Stats and Numbers — 15 designs, 4 stories

*Per-design specs: `A10 Stats and Numbers - Spec.md` in the export. Frames: `A10-<n> <Name>.dc.html` and `A10-0 Category Proof.dc.html`. The category's story run opens only once `python3 tools/inventory-gen.py --check` prints "current" for it.*

#### Story 10.26: A10 — the content model, the stylesheet and designs #1, #3, #4 and #8

As a user choosing how this part of my site looks,
I want this category to exist with its first designs,
So that I can start using Stats and Numbers on my own site.

**Acceptance Criteria:**

**Given** the category's per-design spec `A10 Stats and Numbers - Spec.md`, which exists today
**When** this story lands
**Then** the category's **shared content model** is authored once — the `contentSchema` union every design in A10 remaps against — and it is the domain FR-D19's park-and-restore rule operates over
**And** the category's **stylesheet** is authored as plain CSS consuming Style Pack custom properties only, outside the app's build pipeline and excluded from Tailwind
**And** designs #1 Row · #3 Grid · #4 Single · #8 Ledger are built against that model — **the category's two [Free] designs, the owner's picks (#1 and #8), plus two Pro designs (#3 and #4)** (owner, 2026-09-04; **R-212**, 2026-09-28), so a Free user has something placeable in this category from its very first story — #8 Ledger trades places with #2 Cards, which Story 10.27 builds (R-212)
**And** each carries its **own per-design control schema**, every control in the accordion its role names — read from `packages/library/control-groups.json` — and drawn as pills only for short choices (R-113, R-114; `docs/section-authoring.md` § 2)
**And** the category's responsive collapse behaviour follows its **structural archetypes** at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A10 Stats and Numbers - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A10-<n> <Name>.dc.html` — and the category's `A10-0 Category Proof.dc.html` tokenisation proof, stress frame and roster
**And** A10's icon field — its name and type, which `A10 Stats and Numbers - Spec.md:43` offers and `:49` never names — is settled by the owner before #1's content model is authored (R-83, DW-178).

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A10). · **Frame:** `A10-<n> <Name>.dc.html` · `A10-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

#### Story 10.27: A10 — designs #2, #5, #6 and #7

As a user choosing how this part of my site looks,
I want the next designs in this category,
So that I can choose more widely within Stats and Numbers on my own site.

**Acceptance Criteria:**

**Given** the shared content model and stylesheet delivered by this category's first story
**When** this story lands
**Then** designs #2 Cards · #5 Lead Stat · #6 Split Head · #7 Contrast Band are built **against that same model**, each with its own per-design control schema *(#2 Cards trades places with the owner's pick #8 Ledger, which the first story builds (R-212))*
**And** all of them are **Pro**, because `[Free]` is exactly the two designs the owner picked for the category (R-17 as amended, **R-212**) and nothing else, and both shipped in its first story
**And** each design's collapse behaviour follows its archetype at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A10 Stats and Numbers - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A10-<n> <Name>.dc.html` — and the category's `A10-0 Category Proof.dc.html` tokenisation proof, stress frame and roster

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A10). · **Frame:** `A10-<n> <Name>.dc.html` · `A10-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

#### Story 10.28: A10 — designs #9–12

As a user choosing how this part of my site looks,
I want the next designs in this category,
So that I can choose more widely within Stats and Numbers on my own site.

**Acceptance Criteria:**

**Given** the shared content model and stylesheet delivered by this category's first story
**When** this story lands
**Then** designs #9 Bars · #10 Image Split · #11 Inline · #12 Sourced are built **against that same model**, each with its own per-design control schema
**And** all of them are **Pro**, because `[Free]` is exactly the two designs the owner picked for the category (R-17 as amended, **R-212**) and nothing else, and both shipped in its first story
**And** each design's collapse behaviour follows its archetype at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A10 Stats and Numbers - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A10-<n> <Name>.dc.html` — and the category's `A10-0 Category Proof.dc.html` tokenisation proof, stress frame and roster

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A10). · **Frame:** `A10-<n> <Name>.dc.html` · `A10-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

#### Story 10.29: A10 — designs #13–15 (owner gate)

As a user choosing how this part of my site looks,
I want the next designs in this category,
So that I can choose more widely within Stats and Numbers on my own site.

**Acceptance Criteria:**

**Given** the shared content model and stylesheet delivered by this category's first story
**When** this story lands
**Then** designs #13 Slim · #14 Change · #15 Big Type are built **against that same model**, each with its own per-design control schema
**And** all of them are **Pro**, because `[Free]` is exactly the two designs the owner picked for the category (R-17 as amended, **R-212**) and nothing else, and both shipped in its first story
**And** each design's collapse behaviour follows its archetype at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A10 Stats and Numbers - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A10-<n> <Name>.dc.html` — and the category's `A10-0 Category Proof.dc.html` tokenisation proof, stress frame and roster
**And** **this story carries the category's owner gate** (§4). §4's automated sheet is green across **every
design in the category**: the category deployed to a real Ghost target and rendered live; NFR-6(c3)'s
canvas-vs-real-Ghost comparison green for every design under its stated exclusions; the NFR-5 accessibility scan
green on every design; compile CI and the FR-J17 quality gate green; the NFR-6(a) render matrix green across
device widths, colour modes and Style Packs; and FR-D17's preservation check green across the category's **full
design ring** — cycle it with `[` and `]` and confirm no content prop **and no control value** is lost
**And** **then the owner, by hand, as a user**: composes a page from the category's designs, deploys it with the
product's own deploy button, views it on the live Ghost site, exercises the controls, confirms the rendered
result changes as designed, and approves
**And** **the member-state pass** (**R-222**): before approving, he looks at every members-aware design in the category as **Logged out user**, **Free member** and **Paid member** through View as (FR-D16)
**And** **the automated sheet is a precondition for the owner's review, never a substitute for it — and his
review is never a substitute for the sheet**
**And** **the next category does not begin until this gate passes.**

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A10). · **Frame:** `A10-<n> <Name>.dc.html` · `A10-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

### A11 · Logo Walls — 15 designs, 4 stories

*Per-design specs: `A11 Logo Walls - Spec.md` in the export. Frames: `A11-<n> <Name>.dc.html` and `A11-0 Category Proof.dc.html`. The category's story run opens only once `python3 tools/inventory-gen.py --check` prints "current" for it.*

#### Story 10.30: A11 — the content model, the stylesheet and designs #1, #3, #4 and #10

As a user choosing how this part of my site looks,
I want this category to exist with its first designs,
So that I can start using Logo Walls on my own site.

**Acceptance Criteria:**

**Given** the category's per-design spec `A11 Logo Walls - Spec.md`, which exists today
**When** this story lands
**Then** the category's **shared content model** is authored once — the `contentSchema` union every design in A11 remaps against — and it is the domain FR-D19's park-and-restore rule operates over
**And** the category's **stylesheet** is authored as plain CSS consuming Style Pack custom properties only, outside the app's build pipeline and excluded from Tailwind
**And** designs #1 Row · #3 Grid · #4 Boxed · #10 Slim are built against that model — **the category's two [Free] designs, the owner's picks (#1 and #10), plus two Pro designs (#3 and #4)** (owner, 2026-09-04; **R-212**, 2026-09-28), so a Free user has something placeable in this category from its very first story — #10 Slim trades places with #2 Caption Row, which Story 10.32 builds (R-212)
**And** each carries its **own per-design control schema**, every control in the accordion its role names — read from `packages/library/control-groups.json` — and drawn as pills only for short choices (R-113, R-114; `docs/section-authoring.md` § 2)
**And** the category's responsive collapse behaviour follows its **structural archetypes** at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A11 Logo Walls - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A11-<n> <Name>.dc.html` — and the category's `A11-0 Category Proof.dc.html` tokenisation proof, stress frame and roster

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A11). · **Frame:** `A11-<n> <Name>.dc.html` · `A11-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

#### Story 10.31: A11 — designs #5–8

As a user choosing how this part of my site looks,
I want the next designs in this category,
So that I can choose more widely within Logo Walls on my own site.

**Acceptance Criteria:**

**Given** the shared content model and stylesheet delivered by this category's first story
**When** this story lands
**Then** designs #5 Cards · #6 Split Head · #7 Contrast Band · #8 Marquee are built **against that same model**, each with its own per-design control schema
**And** all of them are **Pro**, because `[Free]` is exactly the two designs the owner picked for the category (R-17 as amended, **R-212**) and nothing else, and both shipped in its first story
**And** each design's collapse behaviour follows its archetype at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A11 Logo Walls - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A11-<n> <Name>.dc.html` — and the category's `A11-0 Category Proof.dc.html` tokenisation proof, stress frame and roster

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A11). · **Frame:** `A11-<n> <Name>.dc.html` · `A11-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

#### Story 10.32: A11 — designs #2, #9, #11 and #12

As a user choosing how this part of my site looks,
I want the next designs in this category,
So that I can choose more widely within Logo Walls on my own site.

**Acceptance Criteria:**

**Given** the shared content model and stylesheet delivered by this category's first story
**When** this story lands
**Then** designs #2 Caption Row · #9 Rail · #11 Named · #12 Tiers are built **against that same model**, each with its own per-design control schema *(#2 Caption Row trades places with the owner's pick #10 Slim, which the first story builds (R-212))*
**And** all of them are **Pro**, because `[Free]` is exactly the two designs the owner picked for the category (R-17 as amended, **R-212**) and nothing else, and both shipped in its first story
**And** each design's collapse behaviour follows its archetype at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A11 Logo Walls - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A11-<n> <Name>.dc.html` — and the category's `A11-0 Category Proof.dc.html` tokenisation proof, stress frame and roster

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A11). · **Frame:** `A11-<n> <Name>.dc.html` · `A11-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

#### Story 10.33: A11 — designs #13–15 (owner gate)

As a user choosing how this part of my site looks,
I want the next designs in this category,
So that I can choose more widely within Logo Walls on my own site.

**Acceptance Criteria:**

**Given** the shared content model and stylesheet delivered by this category's first story
**When** this story lands
**Then** designs #13 Dense · #14 Inline · #15 Big Type are built **against that same model**, each with its own per-design control schema
**And** all of them are **Pro**, because `[Free]` is exactly the two designs the owner picked for the category (R-17 as amended, **R-212**) and nothing else, and both shipped in its first story
**And** each design's collapse behaviour follows its archetype at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A11 Logo Walls - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A11-<n> <Name>.dc.html` — and the category's `A11-0 Category Proof.dc.html` tokenisation proof, stress frame and roster
**And** **this story carries the category's owner gate** (§4). §4's automated sheet is green across **every
design in the category**: the category deployed to a real Ghost target and rendered live; NFR-6(c3)'s
canvas-vs-real-Ghost comparison green for every design under its stated exclusions; the NFR-5 accessibility scan
green on every design; compile CI and the FR-J17 quality gate green; the NFR-6(a) render matrix green across
device widths, colour modes and Style Packs; and FR-D17's preservation check green across the category's **full
design ring** — cycle it with `[` and `]` and confirm no content prop **and no control value** is lost
**And** **then the owner, by hand, as a user**: composes a page from the category's designs, deploys it with the
product's own deploy button, views it on the live Ghost site, exercises the controls, confirms the rendered
result changes as designed, and approves
**And** **the member-state pass** (**R-222**): before approving, he looks at every members-aware design in the category as **Logged out user**, **Free member** and **Paid member** through View as (FR-D16)
**And** **the automated sheet is a precondition for the owner's review, never a substitute for it — and his
review is never a substitute for the sheet**
**And** **the next category does not begin until this gate passes.**

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A11). · **Frame:** `A11-<n> <Name>.dc.html` · `A11-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

### A12 · About and Team — 15 designs, 4 stories

*Per-design specs: `A12 About and Team - Spec.md` in the export. Frames: `A12-<n> <Name>.dc.html` and `A12-0 Category Proof.dc.html`. The category's story run opens only once `python3 tools/inventory-gen.py --check` prints "current" for it.*

#### Story 10.34: A12 — the content model, the stylesheet and designs #1, #3, #4 and #10

As a user choosing how this part of my site looks,
I want this category to exist with its first designs,
So that I can start using About and Team on my own site.

**Acceptance Criteria:**

**Given** the category's per-design spec `A12 About and Team - Spec.md`, which exists today
**When** this story lands
**Then** the category's **shared content model** is authored once — the `contentSchema` union every design in A12 remaps against — and it is the domain FR-D19's park-and-restore rule operates over
**And** the category's **stylesheet** is authored as plain CSS consuming Style Pack custom properties only, outside the app's build pipeline and excluded from Tailwind
**And** designs #1 Grid · #3 Rows · #4 Story and Team · #10 Directory are built against that model — **the category's two [Free] designs, the owner's picks (#1 and #10), plus two Pro designs (#3 and #4)** (owner, 2026-09-04; **R-212**, 2026-09-28), so a Free user has something placeable in this category from its very first story — #10 Directory trades places with #2 Cards, which Story 10.36 builds (R-212)
**And** each carries its **own per-design control schema**, every control in the accordion its role names — read from `packages/library/control-groups.json` — and drawn as pills only for short choices (R-113, R-114; `docs/section-authoring.md` § 2)
**And** the category's responsive collapse behaviour follows its **structural archetypes** at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A12 About and Team - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A12-<n> <Name>.dc.html` — and the category's `A12-0 Category Proof.dc.html` tokenisation proof, stress frame and roster

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A12). · **Frame:** `A12-<n> <Name>.dc.html` · `A12-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

#### Story 10.35: A12 — designs #5–8

As a user choosing how this part of my site looks,
I want the next designs in this category,
So that I can choose more widely within About and Team on my own site.

**Acceptance Criteria:**

**Given** the shared content model and stylesheet delivered by this category's first story
**When** this story lands
**Then** designs #5 Split Head · #6 Portraits · #7 Contrast Band · #8 Founder are built **against that same model**, each with its own per-design control schema
**And** all of them are **Pro**, because `[Free]` is exactly the two designs the owner picked for the category (R-17 as amended, **R-212**) and nothing else, and both shipped in its first story
**And** each design's collapse behaviour follows its archetype at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A12 About and Team - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A12-<n> <Name>.dc.html` — and the category's `A12-0 Category Proof.dc.html` tokenisation proof, stress frame and roster

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A12). · **Frame:** `A12-<n> <Name>.dc.html` · `A12-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

#### Story 10.36: A12 — designs #2, #9, #11 and #12

As a user choosing how this part of my site looks,
I want the next designs in this category,
So that I can choose more widely within About and Team on my own site.

**Acceptance Criteria:**

**Given** the shared content model and stylesheet delivered by this category's first story
**When** this story lands
**Then** designs #2 Cards · #9 Faces · #11 Slim · #12 Big Type are built **against that same model**, each with its own per-design control schema *(#2 Cards trades places with the owner's pick #10 Directory, which the first story builds (R-212))*
**And** all of them are **Pro**, because `[Free]` is exactly the two designs the owner picked for the category (R-17 as amended, **R-212**) and nothing else, and both shipped in its first story
**And** each design's collapse behaviour follows its archetype at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A12 About and Team - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A12-<n> <Name>.dc.html` — and the category's `A12-0 Category Proof.dc.html` tokenisation proof, stress frame and roster

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A12). · **Frame:** `A12-<n> <Name>.dc.html` · `A12-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

#### Story 10.37: A12 — designs #13–15 (owner gate)

As a user choosing how this part of my site looks,
I want the next designs in this category,
So that I can choose more widely within About and Team on my own site.

**Acceptance Criteria:**

**Given** the shared content model and stylesheet delivered by this category's first story
**When** this story lands
**Then** designs #13 Rail · #14 Reveal · #15 Groups are built **against that same model**, each with its own per-design control schema
**And** all of them are **Pro**, because `[Free]` is exactly the two designs the owner picked for the category (R-17 as amended, **R-212**) and nothing else, and both shipped in its first story
**And** each design's collapse behaviour follows its archetype at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A12 About and Team - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A12-<n> <Name>.dc.html` — and the category's `A12-0 Category Proof.dc.html` tokenisation proof, stress frame and roster
**And** **this story carries the category's owner gate** (§4). §4's automated sheet is green across **every
design in the category**: the category deployed to a real Ghost target and rendered live; NFR-6(c3)'s
canvas-vs-real-Ghost comparison green for every design under its stated exclusions; the NFR-5 accessibility scan
green on every design; compile CI and the FR-J17 quality gate green; the NFR-6(a) render matrix green across
device widths, colour modes and Style Packs; and FR-D17's preservation check green across the category's **full
design ring** — cycle it with `[` and `]` and confirm no content prop **and no control value** is lost
**And** **then the owner, by hand, as a user**: composes a page from the category's designs, deploys it with the
product's own deploy button, views it on the live Ghost site, exercises the controls, confirms the rendered
result changes as designed, and approves
**And** **the member-state pass** (**R-222**): before approving, he looks at every members-aware design in the category as **Logged out user**, **Free member** and **Paid member** through View as (FR-D16)
**And** **the automated sheet is a precondition for the owner's review, never a substitute for it — and his
review is never a substitute for the sheet**
**And** **the next category does not begin until this gate passes.**

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A12). · **Frame:** `A12-<n> <Name>.dc.html` · `A12-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

### A13 · Process — 15 designs, 4 stories

*Per-design specs: `A13 Process - Spec.md` in the export. Frames: `A13-<n> <Name>.dc.html` and `A13-0 Category Proof.dc.html`. The category's story run opens only once `python3 tools/inventory-gen.py --check` prints "current" for it.*

#### Story 10.38: A13 — the content model, the stylesheet and designs #1–4

As a user choosing how this part of my site looks,
I want this category to exist with its first designs,
So that I can start using Process on my own site.

**Acceptance Criteria:**

**Given** the category's per-design spec `A13 Process - Spec.md`, which exists today
**When** this story lands
**Then** the category's **shared content model** is authored once — the `contentSchema` union every design in A13 remaps against — and it is the domain FR-D19's park-and-restore rule operates over
**And** the category's **stylesheet** is authored as plain CSS consuming Style Pack custom properties only, outside the app's build pipeline and excluded from Tailwind
**And** designs #1 Three Up · #2 Track · #3 Rows · #4 Cards are built against that model — **the category's two [Free] designs, the owner's picks (#1 and #3), plus two Pro designs (#2 and #4)** (owner, 2026-09-04; **R-212**, 2026-09-28), so a Free user has something placeable in this category from its very first story
**And** each carries its **own per-design control schema**, every control in the accordion its role names — read from `packages/library/control-groups.json` — and drawn as pills only for short choices (R-113, R-114; `docs/section-authoring.md` § 2)
**And** the category's responsive collapse behaviour follows its **structural archetypes** at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A13 Process - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A13-<n> <Name>.dc.html` — and the category's `A13-0 Category Proof.dc.html` tokenisation proof, stress frame and roster

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A13). · **Frame:** `A13-<n> <Name>.dc.html` · `A13-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

#### Story 10.39: A13 — designs #5–8

As a user choosing how this part of my site looks,
I want the next designs in this category,
So that I can choose more widely within Process on my own site.

**Acceptance Criteria:**

**Given** the shared content model and stylesheet delivered by this category's first story
**When** this story lands
**Then** designs #5 Split Head · #6 Contrast Band · #7 Alternating Media · #8 Rail are built **against that same model**, each with its own per-design control schema
**And** all of them are **Pro**, because `[Free]` is exactly the two designs the owner picked for the category (R-17 as amended, **R-212**) and nothing else, and both shipped in its first story
**And** each design's collapse behaviour follows its archetype at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A13 Process - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A13-<n> <Name>.dc.html` — and the category's `A13-0 Category Proof.dc.html` tokenisation proof, stress frame and roster

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A13). · **Frame:** `A13-<n> <Name>.dc.html` · `A13-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

#### Story 10.40: A13 — designs #9–12

As a user choosing how this part of my site looks,
I want the next designs in this category,
So that I can choose more widely within Process on my own site.

**Acceptance Criteria:**

**Given** the shared content model and stylesheet delivered by this category's first story
**When** this story lands
**Then** designs #9 Big Numbers · #10 Panel · #11 Walkthrough · #12 Media Top are built **against that same model**, each with its own per-design control schema
**And** all of them are **Pro**, because `[Free]` is exactly the two designs the owner picked for the category (R-17 as amended, **R-212**) and nothing else, and both shipped in its first story
**And** each design's collapse behaviour follows its archetype at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A13 Process - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A13-<n> <Name>.dc.html` — and the category's `A13-0 Category Proof.dc.html` tokenisation proof, stress frame and roster

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A13). · **Frame:** `A13-<n> <Name>.dc.html` · `A13-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

#### Story 10.41: A13 — designs #13–15 (owner gate)

As a user choosing how this part of my site looks,
I want the next designs in this category,
So that I can choose more widely within Process on my own site.

**Acceptance Criteria:**

**Given** the shared content model and stylesheet delivered by this category's first story
**When** this story lands
**Then** designs #13 Slim Bar · #14 Index · #15 Sticky Rail are built **against that same model**, each with its own per-design control schema
**And** all of them are **Pro**, because `[Free]` is exactly the two designs the owner picked for the category (R-17 as amended, **R-212**) and nothing else, and both shipped in its first story
**And** each design's collapse behaviour follows its archetype at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A13 Process - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A13-<n> <Name>.dc.html` — and the category's `A13-0 Category Proof.dc.html` tokenisation proof, stress frame and roster
**And** **this story carries the category's owner gate** (§4). §4's automated sheet is green across **every
design in the category**: the category deployed to a real Ghost target and rendered live; NFR-6(c3)'s
canvas-vs-real-Ghost comparison green for every design under its stated exclusions; the NFR-5 accessibility scan
green on every design; compile CI and the FR-J17 quality gate green; the NFR-6(a) render matrix green across
device widths, colour modes and Style Packs; and FR-D17's preservation check green across the category's **full
design ring** — cycle it with `[` and `]` and confirm no content prop **and no control value** is lost
**And** **then the owner, by hand, as a user**: composes a page from the category's designs, deploys it with the
product's own deploy button, views it on the live Ghost site, exercises the controls, confirms the rendered
result changes as designed, and approves
**And** **the member-state pass** (**R-222**): before approving, he looks at every members-aware design in the category as **Logged out user**, **Free member** and **Paid member** through View as (FR-D16)
**And** **the automated sheet is a precondition for the owner's review, never a substitute for it — and his
review is never a substitute for the sheet**
**And** **the next category does not begin until this gate passes.**

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A13). · **Frame:** `A13-<n> <Name>.dc.html` · `A13-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

### A14 · Galleries — 15 designs, 4 stories

*Per-design specs: `A14 Galleries - Spec.md` in the export. Frames: `A14-<n> <Name>.dc.html` and `A14-0 Category Proof.dc.html`. The category's story run opens only once `python3 tools/inventory-gen.py --check` prints "current" for it.*

#### Story 10.42: A14 — the content model, the stylesheet and designs #1, #3, #4 and #14

As a user choosing how this part of my site looks,
I want this category to exist with its first designs,
So that I can start using Galleries on my own site.

**Acceptance Criteria:**

**Given** the category's per-design spec `A14 Galleries - Spec.md`, which exists today
**When** this story lands
**Then** the category's **shared content model** is authored once — the `contentSchema` union every design in A14 remaps against — and it is the domain FR-D19's park-and-restore rule operates over
**And** the category's **stylesheet** is authored as plain CSS consuming Style Pack custom properties only, outside the app's build pipeline and excluded from Tailwind
**And** designs #1 Grid · #3 Mosaic · #4 Panel · #14 Index are built against that model — **the category's two [Free] designs, the owner's picks (#1 and #14), plus two Pro designs (#3 and #4)** (owner, 2026-09-04; **R-212**, 2026-09-28), so a Free user has something placeable in this category from its very first story — #14 Index trades places with #2 Masonry, which Story 10.45 builds (R-212)
**And** each carries its **own per-design control schema**, every control in the accordion its role names — read from `packages/library/control-groups.json` — and drawn as pills only for short choices (R-113, R-114; `docs/section-authoring.md` § 2)
**And** the category's responsive collapse behaviour follows its **structural archetypes** at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A14 Galleries - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A14-<n> <Name>.dc.html` — and the category's `A14-0 Category Proof.dc.html` tokenisation proof, stress frame and roster

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A14). · **Frame:** `A14-<n> <Name>.dc.html` · `A14-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

#### Story 10.43: A14 — designs #5–8

As a user choosing how this part of my site looks,
I want the next designs in this category,
So that I can choose more widely within Galleries on my own site.

**Acceptance Criteria:**

**Given** the shared content model and stylesheet delivered by this category's first story
**When** this story lands
**Then** designs #5 Split Head · #6 Contrast Band · #7 Carousel · #8 Filmstrip are built **against that same model**, each with its own per-design control schema
**And** all of them are **Pro**, because `[Free]` is exactly the two designs the owner picked for the category (R-17 as amended, **R-212**) and nothing else, and both shipped in its first story
**And** each design's collapse behaviour follows its archetype at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A14 Galleries - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A14-<n> <Name>.dc.html` — and the category's `A14-0 Category Proof.dc.html` tokenisation proof, stress frame and roster

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A14). · **Frame:** `A14-<n> <Name>.dc.html` · `A14-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

#### Story 10.44: A14 — designs #9–12

As a user choosing how this part of my site looks,
I want the next designs in this category,
So that I can choose more widely within Galleries on my own site.

**Acceptance Criteria:**

**Given** the shared content model and stylesheet delivered by this category's first story
**When** this story lands
**Then** designs #9 Full Bleed · #10 Lead and Grid · #11 Overlay · #12 Captioned Rows are built **against that same model**, each with its own per-design control schema
**And** all of them are **Pro**, because `[Free]` is exactly the two designs the owner picked for the category (R-17 as amended, **R-212**) and nothing else, and both shipped in its first story
**And** each design's collapse behaviour follows its archetype at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A14 Galleries - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A14-<n> <Name>.dc.html` — and the category's `A14-0 Category Proof.dc.html` tokenisation proof, stress frame and roster

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A14). · **Frame:** `A14-<n> <Name>.dc.html` · `A14-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

#### Story 10.45: A14 — designs #2, #13 and #15 (owner gate)

As a user choosing how this part of my site looks,
I want the next designs in this category,
So that I can choose more widely within Galleries on my own site.

**Acceptance Criteria:**

**Given** the shared content model and stylesheet delivered by this category's first story
**When** this story lands
**Then** designs #2 Masonry · #13 Contact Sheet · #15 Boxed are built **against that same model**, each with its own per-design control schema *(#2 Masonry trades places with the owner's pick #14 Index, which the first story builds (R-212))*
**And** all of them are **Pro**, because `[Free]` is exactly the two designs the owner picked for the category (R-17 as amended, **R-212**) and nothing else, and both shipped in its first story
**And** each design's collapse behaviour follows its archetype at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A14 Galleries - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A14-<n> <Name>.dc.html` — and the category's `A14-0 Category Proof.dc.html` tokenisation proof, stress frame and roster
**And** **this story carries the category's owner gate** (§4). §4's automated sheet is green across **every
design in the category**: the category deployed to a real Ghost target and rendered live; NFR-6(c3)'s
canvas-vs-real-Ghost comparison green for every design under its stated exclusions; the NFR-5 accessibility scan
green on every design; compile CI and the FR-J17 quality gate green; the NFR-6(a) render matrix green across
device widths, colour modes and Style Packs; and FR-D17's preservation check green across the category's **full
design ring** — cycle it with `[` and `]` and confirm no content prop **and no control value** is lost
**And** **then the owner, by hand, as a user**: composes a page from the category's designs, deploys it with the
product's own deploy button, views it on the live Ghost site, exercises the controls, confirms the rendered
result changes as designed, and approves
**And** **the member-state pass** (**R-222**): before approving, he looks at every members-aware design in the category as **Logged out user**, **Free member** and **Paid member** through View as (FR-D16)
**And** **the automated sheet is a precondition for the owner's review, never a substitute for it — and his
review is never a substitute for the sheet**
**And** **the next category does not begin until this gate passes.**

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A14). · **Frame:** `A14-<n> <Name>.dc.html` · `A14-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

### A15 · Video and Embeds — 15 designs, 4 stories

*Per-design specs: `A15 Video and Embeds - Spec.md` in the export. Frames: `A15-<n> <Name>.dc.html` and `A15-0 Category Proof.dc.html`. The category's story run opens only once `python3 tools/inventory-gen.py --check` prints "current" for it.*

#### Story 10.46: A15 — the content model, the stylesheet and designs #1, #3, #4 and #12

As a user choosing how this part of my site looks,
I want this category to exist with its first designs,
So that I can start using Video and Embeds on my own site.

**Acceptance Criteria:**

**Given** the category's per-design spec `A15 Video and Embeds - Spec.md`, which exists today
**When** this story lands
**Then** the category's **shared content model** is authored once — the `contentSchema` union every design in A15 remaps against — and it is the domain FR-D19's park-and-restore rule operates over
**And** the category's **stylesheet** is authored as plain CSS consuming Style Pack custom properties only, outside the app's build pipeline and excluded from Tailwind
**And** designs #1 Player · #3 Panel · #4 Contrast Band · #12 Embed Card are built against that model — **the category's two [Free] designs, the owner's picks (#1 and #12), plus two Pro designs (#3 and #4)** (owner, 2026-09-04; **R-212**, 2026-09-28), so a Free user has something placeable in this category from its very first story — #12 Embed Card trades places with #2 Split, which Story 10.48 builds (R-212)
**And** each carries its **own per-design control schema**, every control in the accordion its role names — read from `packages/library/control-groups.json` — and drawn as pills only for short choices (R-113, R-114; `docs/section-authoring.md` § 2)
**And** the category's responsive collapse behaviour follows its **structural archetypes** at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A15 Video and Embeds - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A15-<n> <Name>.dc.html` — and the category's `A15-0 Category Proof.dc.html` tokenisation proof, stress frame and roster
**And** *(from Story 8.2's Create, 2026-12-08, word for word, R-195)* the embed card's **title, description and poster are authored fields the customer fills in** — required,
not fetched

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A15). · **Frame:** `A15-<n> <Name>.dc.html` · `A15-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

#### Story 10.47: A15 — designs #5–8

As a user choosing how this part of my site looks,
I want the next designs in this category,
So that I can choose more widely within Video and Embeds on my own site.

**Acceptance Criteria:**

**Given** the shared content model and stylesheet delivered by this category's first story
**When** this story lands
**Then** designs #5 Full Bleed · #6 Cover · #7 Grid · #8 Lead and Grid are built **against that same model**, each with its own per-design control schema
**And** all of them are **Pro**, because `[Free]` is exactly the two designs the owner picked for the category (R-17 as amended, **R-212**) and nothing else, and both shipped in its first story
**And** each design's collapse behaviour follows its archetype at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A15 Video and Embeds - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A15-<n> <Name>.dc.html` — and the category's `A15-0 Category Proof.dc.html` tokenisation proof, stress frame and roster

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A15). · **Frame:** `A15-<n> <Name>.dc.html` · `A15-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

#### Story 10.48: A15 — designs #2, #9, #10 and #11

As a user choosing how this part of my site looks,
I want the next designs in this category,
So that I can choose more widely within Video and Embeds on my own site.

**Acceptance Criteria:**

**Given** the shared content model and stylesheet delivered by this category's first story
**When** this story lands
**Then** designs #2 Split · #9 Carousel · #10 Playlist · #11 Chapters are built **against that same model**, each with its own per-design control schema *(#2 Split trades places with the owner's pick #12 Embed Card, which the first story builds (R-212))*
**And** all of them are **Pro**, because `[Free]` is exactly the two designs the owner picked for the category (R-17 as amended, **R-212**) and nothing else, and both shipped in its first story
**And** each design's collapse behaviour follows its archetype at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A15 Video and Embeds - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A15-<n> <Name>.dc.html` — and the category's `A15-0 Category Proof.dc.html` tokenisation proof, stress frame and roster

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A15). · **Frame:** `A15-<n> <Name>.dc.html` · `A15-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

#### Story 10.49: A15 — designs #13–15 (owner gate)

As a user choosing how this part of my site looks,
I want the next designs in this category,
So that I can choose more widely within Video and Embeds on my own site.

**Acceptance Criteria:**

**Given** the shared content model and stylesheet delivered by this category's first story
**When** this story lands
**Then** designs #13 Thumb Rows · #14 Slim Bar · #15 Tabs are built **against that same model**, each with its own per-design control schema
**And** all of them are **Pro**, because `[Free]` is exactly the two designs the owner picked for the category (R-17 as amended, **R-212**) and nothing else, and both shipped in its first story
**And** each design's collapse behaviour follows its archetype at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A15 Video and Embeds - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A15-<n> <Name>.dc.html` — and the category's `A15-0 Category Proof.dc.html` tokenisation proof, stress frame and roster
**And** **this story carries the category's owner gate** (§4). §4's automated sheet is green across **every
design in the category**: the category deployed to a real Ghost target and rendered live; NFR-6(c3)'s
canvas-vs-real-Ghost comparison green for every design under its stated exclusions; the NFR-5 accessibility scan
green on every design; compile CI and the FR-J17 quality gate green; the NFR-6(a) render matrix green across
device widths, colour modes and Style Packs; and FR-D17's preservation check green across the category's **full
design ring** — cycle it with `[` and `]` and confirm no content prop **and no control value** is lost
**And** **then the owner, by hand, as a user**: composes a page from the category's designs, deploys it with the
product's own deploy button, views it on the live Ghost site, exercises the controls, confirms the rendered
result changes as designed, and approves
**And** **the member-state pass** (**R-222**): before approving, he looks at every members-aware design in the category as **Logged out user**, **Free member** and **Paid member** through View as (FR-D16)
**And** **the automated sheet is a precondition for the owner's review, never a substitute for it — and his
review is never a substitute for the sheet**
**And** **the next category does not begin until this gate passes.**

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A15). · **Frame:** `A15-<n> <Name>.dc.html` · `A15-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

### A16 · Contact — 15 designs, 4 stories

*Per-design specs: `A16 Contact - Spec.md` in the export. Frames: `A16-<n> <Name>.dc.html` and `A16-0 Category Proof.dc.html`. The category's story run opens only once `python3 tools/inventory-gen.py --check` prints "current" for it.*

#### Story 10.50: A16 — the content model, the stylesheet and designs #2, #3, #4 and #9

As a user choosing how this part of my site looks,
I want this category to exist with its first designs,
So that I can start using Contact on my own site.

**Acceptance Criteria:**

**Given** the category's per-design spec `A16 Contact - Spec.md`, which exists today
**When** this story lands
**Then** the category's **shared content model** is authored once — the `contentSchema` union every design in A16 remaps against — and it is the domain FR-D19's park-and-restore rule operates over
**And** the category's **stylesheet** is authored as plain CSS consuming Style Pack custom properties only, outside the app's build pipeline and excluded from Tailwind
**And** designs #2 Centred · #3 Card · #4 Panel · #9 Slim Bar are built against that model — **the category's two [Free] designs, the owner's picks (#2 and #9), plus two Pro designs (#3 and #4)** (owner, 2026-09-04; **R-212**, 2026-09-28), so a Free user has something placeable in this category from its very first story — #9 Slim Bar trades places with #1 Split, which Story 10.52 builds (R-212)
**And** each carries its **own per-design control schema**, every control in the accordion its role names — read from `packages/library/control-groups.json` — and drawn as pills only for short choices (R-113, R-114; `docs/section-authoring.md` § 2)
**And** the category's responsive collapse behaviour follows its **structural archetypes** at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A16 Contact - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A16-<n> <Name>.dc.html` — and the category's `A16-0 Category Proof.dc.html` tokenisation proof, stress frame and roster
**And** A16's `socials[]` rows follow the answer Story 9.1 asks of the owner for A1's social glyphs — the platform Ghost names, or picked per row — the same question, not a second one (R-83, DW-178).

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A16). · **Frame:** `A16-<n> <Name>.dc.html` · `A16-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

#### Story 10.51: A16 — designs #5–8

As a user choosing how this part of my site looks,
I want the next designs in this category,
So that I can choose more widely within Contact on my own site.

**Acceptance Criteria:**

**Given** the shared content model and stylesheet delivered by this category's first story
**When** this story lands
**Then** designs #5 Contrast Band · #6 Details Grid · #7 Map Split · #8 Locations are built **against that same model**, each with its own per-design control schema
**And** all of them are **Pro**, because `[Free]` is exactly the two designs the owner picked for the category (R-17 as amended, **R-212**) and nothing else, and both shipped in its first story
**And** each design's collapse behaviour follows its archetype at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A16 Contact - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A16-<n> <Name>.dc.html` — and the category's `A16-0 Category Proof.dc.html` tokenisation proof, stress frame and roster

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A16). · **Frame:** `A16-<n> <Name>.dc.html` · `A16-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

#### Story 10.52: A16 — designs #1, #10, #11 and #12

As a user choosing how this part of my site looks,
I want the next designs in this category,
So that I can choose more widely within Contact on my own site.

**Acceptance Criteria:**

**Given** the shared content model and stylesheet delivered by this category's first story
**When** this story lands
**Then** designs #1 Split · #10 Big Type · #11 Enquiry Types · #12 Boxed are built **against that same model**, each with its own per-design control schema *(#1 Split trades places with the owner's pick #9 Slim Bar, which the first story builds (R-212))*
**And** all of them are **Pro**, because `[Free]` is exactly the two designs the owner picked for the category (R-17 as amended, **R-212**) and nothing else, and both shipped in its first story
**And** each design's collapse behaviour follows its archetype at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A16 Contact - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A16-<n> <Name>.dc.html` — and the category's `A16-0 Category Proof.dc.html` tokenisation proof, stress frame and roster

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A16). · **Frame:** `A16-<n> <Name>.dc.html` · `A16-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

#### Story 10.53: A16 — designs #13–15 (owner gate)

As a user choosing how this part of my site looks,
I want the next designs in this category,
So that I can choose more widely within Contact on my own site.

**Acceptance Criteria:**

**Given** the shared content model and stylesheet delivered by this category's first story
**When** this story lands
**Then** designs #13 Directory · #14 Reasons · #15 Cover are built **against that same model**, each with its own per-design control schema
**And** all of them are **Pro**, because `[Free]` is exactly the two designs the owner picked for the category (R-17 as amended, **R-212**) and nothing else, and both shipped in its first story
**And** each design's collapse behaviour follows its archetype at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A16 Contact - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A16-<n> <Name>.dc.html` — and the category's `A16-0 Category Proof.dc.html` tokenisation proof, stress frame and roster
**And** **this story carries the category's owner gate** (§4). §4's automated sheet is green across **every
design in the category**: the category deployed to a real Ghost target and rendered live; NFR-6(c3)'s
canvas-vs-real-Ghost comparison green for every design under its stated exclusions; the NFR-5 accessibility scan
green on every design; compile CI and the FR-J17 quality gate green; the NFR-6(a) render matrix green across
device widths, colour modes and Style Packs; and FR-D17's preservation check green across the category's **full
design ring** — cycle it with `[` and `]` and confirm no content prop **and no control value** is lost
**And** **then the owner, by hand, as a user**: composes a page from the category's designs, deploys it with the
product's own deploy button, views it on the live Ghost site, exercises the controls, confirms the rendered
result changes as designed, and approves
**And** **the member-state pass** (**R-222**): before approving, he looks at every members-aware design in the category as **Logged out user**, **Free member** and **Paid member** through View as (FR-D16)
**And** **the automated sheet is a precondition for the owner's review, never a substitute for it — and his
review is never a substitute for the sheet**
**And** **the next category does not begin until this gate passes.**

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A16). · **Frame:** `A16-<n> <Name>.dc.html` · `A16-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

### A17 · Post Grids — 18 designs, 5 stories

*Per-design specs: `A17 Post Grids - Spec.md` in the export. Frames: `A17-<n> <Name>.dc.html` and `A17-0 Category Proof.dc.html`. The category's story run opens only once `python3 tools/inventory-gen.py --check` prints "current" for it.*

#### Story 10.54: A17 — the content model, the stylesheet and designs #1–4

As a user choosing how this part of my site looks,
I want this category to exist with its first designs,
So that I can start using Post Grids on my own site.

**Acceptance Criteria:**

**Given** the category's per-design spec `A17 Post Grids - Spec.md`, which exists today
**When** this story lands
**Then** the category's **shared content model** is authored once — the `contentSchema` union every design in A17 remaps against — and it is the domain FR-D19's park-and-restore rule operates over
**And** the category's **stylesheet** is authored as plain CSS consuming Style Pack custom properties only, outside the app's build pipeline and excluded from Tailwind
**And** designs #1 Three Up · #2 Two Up · #3 Four Up · #4 Cards are built against that model — **the category's two [Free] designs, the owner's picks (#1 and #4), plus two Pro designs (#2 and #3)** (owner, 2026-09-04; **R-212**, 2026-09-28), so a Free user has something placeable in this category from its very first story
**And** the rebuilt grids draw **no page links of their own** — A34 draws them (A17-0, settlement 4) — so from this
story until Story 10.112, which runs straight after this category's owner gate (R-196), the main feed shows none; each
A17 story's owner test says so
**And** every one of them can be the designated main feed or a fixed feed through Story 5.19's designation rule and
Data group, and *(moved word for word from Story 5.19 by **R-195**)* a design may cap its own Count below the global
and **the panel states the reason** — Three Up's one to twenty-four, Two Up's stop at six (`A17 Post Grids -
Spec.md`)
**And** each carries its **own per-design control schema**, every control in the accordion its role names — read from `packages/library/control-groups.json` — and drawn as pills only for short choices (R-113, R-114; `docs/section-authoring.md` § 2)
**And** the category's responsive collapse behaviour follows its **structural archetypes** at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A17 Post Grids - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A17-<n> <Name>.dc.html` — and the category's `A17-0 Category Proof.dc.html` tokenisation proof, stress frame and roster
**And** a value another control switches off is greyed on its own with its reason — Three Up's 'Three lines' at Four per row — a per-value dependency the whole-control `disabledBy` cannot express (DW-151); and reading time prints as Ghost's own `{{reading_time}}` does — '1 min read' at 0 and 1 minute — through a translatable catalog form recorded on T1 and T3 first (DW-156).
**And** the pager's hover underline on a Contrast ground is decided against the frame — today it reads `--accent` on every ground while the focus ring beside it reads the contrast accent (DW-329, from Story 6.5's Review, 2026-10-05); a change is a moved pixel, so it is rebaselined on the owner's approval.
**And** A17 #1's author photo (`a17-1__photo`) takes its `loading` from the spec — today it loads eagerly inside a card whose picture is `lazy` (DW-348, from Story 7.6's Create, 2026-10-08: `loading` is each design's own attribute, since the compiler cannot see the fold) *(→ Story 7.27a, R-302: built there as the library's first release)*.

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A17). · **Frame:** `A17-<n> <Name>.dc.html` · `A17-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

#### Story 10.55: A17 — designs #5–8

As a user choosing how this part of my site looks,
I want the next designs in this category,
So that I can choose more widely within Post Grids on my own site.

**Acceptance Criteria:**

**Given** the shared content model and stylesheet delivered by this category's first story
**When** this story lands
**Then** designs #5 Lead and Grid · #6 Split Head · #7 Contrast Band · #8 Overlay are built **against that same model**, each with its own per-design control schema
**And** all of them are **Pro**, because `[Free]` is exactly the two designs the owner picked for the category (R-17 as amended, **R-212**) and nothing else, and both shipped in its first story
**And** each design's collapse behaviour follows its archetype at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A17 Post Grids - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A17-<n> <Name>.dc.html` — and the category's `A17-0 Category Proof.dc.html` tokenisation proof, stress frame and roster

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A17). · **Frame:** `A17-<n> <Name>.dc.html` · `A17-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

#### Story 10.56: A17 — designs #9–12

As a user choosing how this part of my site looks,
I want the next designs in this category,
So that I can choose more widely within Post Grids on my own site.

**Acceptance Criteria:**

**Given** the shared content model and stylesheet delivered by this category's first story
**When** this story lands
**Then** designs #9 Big Type · #10 Ledger · #11 Masonry · #12 Bento are built **against that same model**, each with its own per-design control schema
**And** all of them are **Pro**, because `[Free]` is exactly the two designs the owner picked for the category (R-17 as amended, **R-212**) and nothing else, and both shipped in its first story
**And** each design's collapse behaviour follows its archetype at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A17 Post Grids - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A17-<n> <Name>.dc.html` — and the category's `A17-0 Category Proof.dc.html` tokenisation proof, stress frame and roster

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A17). · **Frame:** `A17-<n> <Name>.dc.html` · `A17-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

#### Story 10.57: A17 — designs #13–15

As a user choosing how this part of my site looks,
I want the next designs in this category,
So that I can choose more widely within Post Grids on my own site.

**Acceptance Criteria:**

**Given** the shared content model and stylesheet delivered by this category's first story
**When** this story lands
**Then** designs #13 Thumb Side · #14 Dense · #15 Filtered are built **against that same model**, each with its own per-design control schema
**And** all of them are **Pro**, because `[Free]` is exactly the two designs the owner picked for the category (R-17 as amended, **R-212**) and nothing else, and both shipped in its first story
**And** each design's collapse behaviour follows its archetype at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A17 Post Grids - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A17-<n> <Name>.dc.html` — and the category's `A17-0 Category Proof.dc.html` tokenisation proof, stress frame and roster

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A17). · **Frame:** `A17-<n> <Name>.dc.html` · `A17-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

#### Story 10.58: A17 — designs #16–18 (owner gate)

As a user choosing how this part of my site looks,
I want the next designs in this category,
So that I can choose more widely within Post Grids on my own site.

**Acceptance Criteria:**

**Given** the shared content model and stylesheet delivered by this category's first story
**When** this story lands
**Then** designs #16 Load More · #17 Panel · #18 Edge to Edge are built **against that same model**, each with its own per-design control schema
**And** *(moved word for word from Story 5.19 by **R-195**)* load-more designs are main-feed-only — #16 Load More is
only ever the designated main feed, its Source locked at the page's own posts, because a fixed feed has no page 2 to
load (R-7; `A17 Post Grids - Spec.md` §4)
**And** all of them are **Pro**, because `[Free]` is exactly the two designs the owner picked for the category (R-17 as amended, **R-212**) and nothing else, and both shipped in its first story
**And** each design's collapse behaviour follows its archetype at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A17 Post Grids - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A17-<n> <Name>.dc.html` — and the category's `A17-0 Category Proof.dc.html` tokenisation proof, stress frame and roster
**And** **this story carries the category's owner gate** (§4). §4's automated sheet is green across **every
design in the category**: the category deployed to a real Ghost target and rendered live; NFR-6(c3)'s
canvas-vs-real-Ghost comparison green for every design under its stated exclusions; the NFR-5 accessibility scan
green on every design; compile CI and the FR-J17 quality gate green; the NFR-6(a) render matrix green across
device widths, colour modes and Style Packs; and FR-D17's preservation check green across the category's **full
design ring** — cycle it with `[` and `]` and confirm no content prop **and no control value** is lost
**And** **then the owner, by hand, as a user**: composes a page from the category's designs, deploys it with the
product's own deploy button, views it on the live Ghost site, exercises the controls, confirms the rendered
result changes as designed, and approves
**And** **the member-state pass** (**R-222**): before approving, he looks at every members-aware design in the category as **Logged out user**, **Free member** and **Paid member** through View as (FR-D16)
**And** **the automated sheet is a precondition for the owner's review, never a substitute for it — and his
review is never a substitute for the sheet**
**And** **the next category does not begin until this gate passes.**
**And** the story that follows this gate is **Story 10.112**, A34's first (R-196); A18 opens after it.

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A17). · **Frame:** `A17-<n> <Name>.dc.html` · `A17-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

### A18 · Post Lists — 15 designs, 4 stories

*Per-design specs: `A18 Post Lists - Spec.md` in the export. Frames: `A18-<n> <Name>.dc.html` and `A18-0 Category Proof.dc.html`. The category's story run opens only once `python3 tools/inventory-gen.py --check` prints "current" for it.*

#### Story 10.59: A18 — the content model, the stylesheet and designs #1–4

As a user choosing how this part of my site looks,
I want this category to exist with its first designs,
So that I can start using Post Lists on my own site.

**Acceptance Criteria:**

**Given** the category's per-design spec `A18 Post Lists - Spec.md`, which exists today, and **Story 10.112** done —
A34's first story runs between A17's owner gate and this one (R-196)
**When** this story lands
**Then** the category's **shared content model** is authored once — the `contentSchema` union every design in A18 remaps against — and it is the domain FR-D19's park-and-restore rule operates over
**And** the category's **stylesheet** is authored as plain CSS consuming Style Pack custom properties only, outside the app's build pipeline and excluded from Tailwind
**And** designs #1 Rows · #2 Thumb Rows · #3 Slim · #4 Dated are built against that model — **the category's two [Free] designs, the owner's picks (#1 and #3), plus two Pro designs (#2 and #4)** (owner, 2026-09-04; **R-212**, 2026-09-28), so a Free user has something placeable in this category from its very first story
**And** each carries its **own per-design control schema**, every control in the accordion its role names — read from `packages/library/control-groups.json` — and drawn as pills only for short choices (R-113, R-114; `docs/section-authoring.md` § 2)
**And** the category's responsive collapse behaviour follows its **structural archetypes** at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A18 Post Lists - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A18-<n> <Name>.dc.html` — and the category's `A18-0 Category Proof.dc.html` tokenisation proof, stress frame and roster

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A18). · **Frame:** `A18-<n> <Name>.dc.html` · `A18-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

#### Story 10.60: A18 — designs #5–8

As a user choosing how this part of my site looks,
I want the next designs in this category,
So that I can choose more widely within Post Lists on my own site.

**Acceptance Criteria:**

**Given** the shared content model and stylesheet delivered by this category's first story
**When** this story lands
**Then** designs #5 Grouped · #6 Split Head · #7 Contrast Band · #8 Row Cards are built **against that same model**, each with its own per-design control schema
**And** all of them are **Pro**, because `[Free]` is exactly the two designs the owner picked for the category (R-17 as amended, **R-212**) and nothing else, and both shipped in its first story
**And** each design's collapse behaviour follows its archetype at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A18 Post Lists - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A18-<n> <Name>.dc.html` — and the category's `A18-0 Category Proof.dc.html` tokenisation proof, stress frame and roster

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A18). · **Frame:** `A18-<n> <Name>.dc.html` · `A18-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

#### Story 10.61: A18 — designs #9–12

As a user choosing how this part of my site looks,
I want the next designs in this category,
So that I can choose more widely within Post Lists on my own site.

**Acceptance Criteria:**

**Given** the shared content model and stylesheet delivered by this category's first story
**When** this story lands
**Then** designs #9 Big Type · #10 Lead and List · #11 Numbered · #12 Panel are built **against that same model**, each with its own per-design control schema
**And** all of them are **Pro**, because `[Free]` is exactly the two designs the owner picked for the category (R-17 as amended, **R-212**) and nothing else, and both shipped in its first story
**And** each design's collapse behaviour follows its archetype at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A18 Post Lists - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A18-<n> <Name>.dc.html` — and the category's `A18-0 Category Proof.dc.html` tokenisation proof, stress frame and roster

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A18). · **Frame:** `A18-<n> <Name>.dc.html` · `A18-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

#### Story 10.62: A18 — designs #13–15 (owner gate)

As a user choosing how this part of my site looks,
I want the next designs in this category,
So that I can choose more widely within Post Lists on my own site.

**Acceptance Criteria:**

**Given** the shared content model and stylesheet delivered by this category's first story
**When** this story lands
**Then** designs #13 Timeline · #14 Index · #15 Load More are built **against that same model**, each with its own per-design control schema
**And** *(moved word for word from Story 5.19 by **R-195**)* load-more designs are main-feed-only — #15 Load More is
only ever the designated main feed, because a fixed feed has no page 2 to load (R-7)
**And** all of them are **Pro**, because `[Free]` is exactly the two designs the owner picked for the category (R-17 as amended, **R-212**) and nothing else, and both shipped in its first story
**And** each design's collapse behaviour follows its archetype at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A18 Post Lists - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A18-<n> <Name>.dc.html` — and the category's `A18-0 Category Proof.dc.html` tokenisation proof, stress frame and roster
**And** **this story carries the category's owner gate** (§4). §4's automated sheet is green across **every
design in the category**: the category deployed to a real Ghost target and rendered live; NFR-6(c3)'s
canvas-vs-real-Ghost comparison green for every design under its stated exclusions; the NFR-5 accessibility scan
green on every design; compile CI and the FR-J17 quality gate green; the NFR-6(a) render matrix green across
device widths, colour modes and Style Packs; and FR-D17's preservation check green across the category's **full
design ring** — cycle it with `[` and `]` and confirm no content prop **and no control value** is lost
**And** **then the owner, by hand, as a user**: composes a page from the category's designs, deploys it with the
product's own deploy button, views it on the live Ghost site, exercises the controls, confirms the rendered
result changes as designed, and approves
**And** **the member-state pass** (**R-222**): before approving, he looks at every members-aware design in the category as **Logged out user**, **Free member** and **Paid member** through View as (FR-D16)
**And** **the automated sheet is a precondition for the owner's review, never a substitute for it — and his
review is never a substitute for the sheet**
**And** **the next category does not begin until this gate passes.**

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A18). · **Frame:** `A18-<n> <Name>.dc.html` · `A18-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

### A19 · Featured and Spotlight — 15 designs, 4 stories

*Per-design specs: `A19 Featured and Spotlight - Spec.md` in the export. Frames: `A19-<n> <Name>.dc.html` and `A19-0 Category Proof.dc.html`. The category's story run opens only once `python3 tools/inventory-gen.py --check` prints "current" for it.*

#### Story 10.63: A19 — the content model, the stylesheet and designs #1, #3, #4 and #6

As a user choosing how this part of my site looks,
I want this category to exist with its first designs,
So that I can start using Featured and Spotlight on my own site.

**Acceptance Criteria:**

**Given** the category's per-design spec `A19 Featured and Spotlight - Spec.md`, which exists today
**When** this story lands
**Then** the category's **shared content model** is authored once — the `contentSchema` union every design in A19 remaps against — and it is the domain FR-D19's park-and-restore rule operates over
**And** the category's **stylesheet** is authored as plain CSS consuming Style Pack custom properties only, outside the app's build pipeline and excluded from Tailwind
**And** designs #1 Split · #3 Card · #4 Poster · #6 Big Type are built against that model — **the category's two [Free] designs, the owner's picks (#1 and #6), plus two Pro designs (#3 and #4)** (owner, 2026-09-04; **R-212**, 2026-09-28), so a Free user has something placeable in this category from its very first story — #6 Big Type trades places with #2 Full Bleed, which Story 10.64 builds (R-212)
**And** each carries its **own per-design control schema**, every control in the accordion its role names — read from `packages/library/control-groups.json` — and drawn as pills only for short choices (R-113, R-114; `docs/section-authoring.md` § 2)
**And** the category's responsive collapse behaviour follows its **structural archetypes** at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A19 Featured and Spotlight - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A19-<n> <Name>.dc.html` — and the category's `A19-0 Category Proof.dc.html` tokenisation proof, stress frame and roster

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A19). · **Frame:** `A19-<n> <Name>.dc.html` · `A19-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

#### Story 10.64: A19 — designs #2, #5, #7 and #8

As a user choosing how this part of my site looks,
I want the next designs in this category,
So that I can choose more widely within Featured and Spotlight on my own site.

**Acceptance Criteria:**

**Given** the shared content model and stylesheet delivered by this category's first story
**When** this story lands
**Then** designs #2 Full Bleed · #5 Contrast Band · #7 Overlap · #8 Lead and Two are built **against that same model**, each with its own per-design control schema *(#2 Full Bleed trades places with the owner's pick #6 Big Type, which the first story builds (R-212))*
**And** all of them are **Pro**, because `[Free]` is exactly the two designs the owner picked for the category (R-17 as amended, **R-212**) and nothing else, and both shipped in its first story
**And** each design's collapse behaviour follows its archetype at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A19 Featured and Spotlight - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A19-<n> <Name>.dc.html` — and the category's `A19-0 Category Proof.dc.html` tokenisation proof, stress frame and roster

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A19). · **Frame:** `A19-<n> <Name>.dc.html` · `A19-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

#### Story 10.65: A19 — designs #9–12

As a user choosing how this part of my site looks,
I want the next designs in this category,
So that I can choose more widely within Featured and Spotlight on my own site.

**Acceptance Criteria:**

**Given** the shared content model and stylesheet delivered by this category's first story
**When** this story lands
**Then** designs #9 Alternating · #10 Pair · #11 Lead and Rail · #12 Picks are built **against that same model**, each with its own per-design control schema
**And** all of them are **Pro**, because `[Free]` is exactly the two designs the owner picked for the category (R-17 as amended, **R-212**) and nothing else, and both shipped in its first story
**And** each design's collapse behaviour follows its archetype at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A19 Featured and Spotlight - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A19-<n> <Name>.dc.html` — and the category's `A19-0 Category Proof.dc.html` tokenisation proof, stress frame and roster

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A19). · **Frame:** `A19-<n> <Name>.dc.html` · `A19-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

#### Story 10.66: A19 — designs #13–15 (owner gate)

As a user choosing how this part of my site looks,
I want the next designs in this category,
So that I can choose more widely within Featured and Spotlight on my own site.

**Acceptance Criteria:**

**Given** the shared content model and stylesheet delivered by this category's first story
**When** this story lands
**Then** designs #13 Quote · #14 Slim · #15 Carousel are built **against that same model**, each with its own per-design control schema
**And** all of them are **Pro**, because `[Free]` is exactly the two designs the owner picked for the category (R-17 as amended, **R-212**) and nothing else, and both shipped in its first story
**And** each design's collapse behaviour follows its archetype at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A19 Featured and Spotlight - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A19-<n> <Name>.dc.html` — and the category's `A19-0 Category Proof.dc.html` tokenisation proof, stress frame and roster
**And** **this story carries the category's owner gate** (§4). §4's automated sheet is green across **every
design in the category**: the category deployed to a real Ghost target and rendered live; NFR-6(c3)'s
canvas-vs-real-Ghost comparison green for every design under its stated exclusions; the NFR-5 accessibility scan
green on every design; compile CI and the FR-J17 quality gate green; the NFR-6(a) render matrix green across
device widths, colour modes and Style Packs; and FR-D17's preservation check green across the category's **full
design ring** — cycle it with `[` and `]` and confirm no content prop **and no control value** is lost
**And** **then the owner, by hand, as a user**: composes a page from the category's designs, deploys it with the
product's own deploy button, views it on the live Ghost site, exercises the controls, confirms the rendered
result changes as designed, and approves
**And** **the member-state pass** (**R-222**): before approving, he looks at every members-aware design in the category as **Logged out user**, **Free member** and **Paid member** through View as (FR-D16)
**And** **the automated sheet is a precondition for the owner's review, never a substitute for it — and his
review is never a substitute for the sheet**
**And** **the next category does not begin until this gate passes.**

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A19). · **Frame:** `A19-<n> <Name>.dc.html` · `A19-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

### A20 · Tag Collections — 15 designs, 4 stories

*Per-design specs: `A20 Tag Collections - Spec.md` in the export. Frames: `A20-<n> <Name>.dc.html` and `A20-0 Category Proof.dc.html`. The category's story run opens only once `python3 tools/inventory-gen.py --check` prints "current" for it.*

#### Story 10.67: A20 — the content model, the stylesheet and designs #1, #3, #4 and #14

As a user choosing how this part of my site looks,
I want this category to exist with its first designs,
So that I can start using Tag Collections on my own site.

**Acceptance Criteria:**

**Given** the category's per-design spec `A20 Tag Collections - Spec.md`, which exists today
**When** this story lands
**Then** the category's **shared content model** is authored once — the `contentSchema` union every design in A20 remaps against — and it is the domain FR-D19's park-and-restore rule operates over
**And** the category's **stylesheet** is authored as plain CSS consuming Style Pack custom properties only, outside the app's build pipeline and excluded from Tailwind
**And** designs #1 Chips · #3 Cards · #4 Rows · #14 Slim are built against that model — **the category's two [Free] designs, the owner's picks (#1 and #14), plus two Pro designs (#3 and #4)** (owner, 2026-09-04; **R-212**, 2026-09-28), so a Free user has something placeable in this category from its very first story — #14 Slim trades places with #2 Tiles, which Story 10.70 builds (R-212)
**And** each carries its **own per-design control schema**, every control in the accordion its role names — read from `packages/library/control-groups.json` — and drawn as pills only for short choices (R-113, R-114; `docs/section-authoring.md` § 2)
**And** the category's responsive collapse behaviour follows its **structural archetypes** at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A20 Tag Collections - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A20-<n> <Name>.dc.html` — and the category's `A20-0 Category Proof.dc.html` tokenisation proof, stress frame and roster

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A20). · **Frame:** `A20-<n> <Name>.dc.html` · `A20-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

#### Story 10.68: A20 — designs #5–8

As a user choosing how this part of my site looks,
I want the next designs in this category,
So that I can choose more widely within Tag Collections on my own site.

**Acceptance Criteria:**

**Given** the shared content model and stylesheet delivered by this category's first story
**When** this story lands
**Then** designs #5 Split Head · #6 Contrast Band · #7 Index · #8 Big Type are built **against that same model**, each with its own per-design control schema
**And** all of them are **Pro**, because `[Free]` is exactly the two designs the owner picked for the category (R-17 as amended, **R-212**) and nothing else, and both shipped in its first story
**And** each design's collapse behaviour follows its archetype at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A20 Tag Collections - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A20-<n> <Name>.dc.html` — and the category's `A20-0 Category Proof.dc.html` tokenisation proof, stress frame and roster

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A20). · **Frame:** `A20-<n> <Name>.dc.html` · `A20-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

#### Story 10.69: A20 — designs #9–12

As a user choosing how this part of my site looks,
I want the next designs in this category,
So that I can choose more widely within Tag Collections on my own site.

**Acceptance Criteria:**

**Given** the shared content model and stylesheet delivered by this category's first story
**When** this story lands
**Then** designs #9 Rail · #10 Lead and Rest · #11 Ledger · #12 Panel are built **against that same model**, each with its own per-design control schema
**And** all of them are **Pro**, because `[Free]` is exactly the two designs the owner picked for the category (R-17 as amended, **R-212**) and nothing else, and both shipped in its first story
**And** each design's collapse behaviour follows its archetype at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A20 Tag Collections - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A20-<n> <Name>.dc.html` — and the category's `A20-0 Category Proof.dc.html` tokenisation proof, stress frame and roster

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A20). · **Frame:** `A20-<n> <Name>.dc.html` · `A20-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

#### Story 10.70: A20 — designs #2, #13 and #15 (owner gate)

As a user choosing how this part of my site looks,
I want the next designs in this category,
So that I can choose more widely within Tag Collections on my own site.

**Acceptance Criteria:**

**Given** the shared content model and stylesheet delivered by this category's first story
**When** this story lands
**Then** designs #2 Tiles · #13 Overlay · #15 Filter Bar are built **against that same model**, each with its own per-design control schema *(#2 Tiles trades places with the owner's pick #14 Slim, which the first story builds (R-212))*
**And** all of them are **Pro**, because `[Free]` is exactly the two designs the owner picked for the category (R-17 as amended, **R-212**) and nothing else, and both shipped in its first story
**And** each design's collapse behaviour follows its archetype at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A20 Tag Collections - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A20-<n> <Name>.dc.html` — and the category's `A20-0 Category Proof.dc.html` tokenisation proof, stress frame and roster
**And** **this story carries the category's owner gate** (§4). §4's automated sheet is green across **every
design in the category**: the category deployed to a real Ghost target and rendered live; NFR-6(c3)'s
canvas-vs-real-Ghost comparison green for every design under its stated exclusions; the NFR-5 accessibility scan
green on every design; compile CI and the FR-J17 quality gate green; the NFR-6(a) render matrix green across
device widths, colour modes and Style Packs; and FR-D17's preservation check green across the category's **full
design ring** — cycle it with `[` and `]` and confirm no content prop **and no control value** is lost
**And** **then the owner, by hand, as a user**: composes a page from the category's designs, deploys it with the
product's own deploy button, views it on the live Ghost site, exercises the controls, confirms the rendered
result changes as designed, and approves
**And** **the member-state pass** (**R-222**): before approving, he looks at every members-aware design in the category as **Logged out user**, **Free member** and **Paid member** through View as (FR-D16)
**And** **the automated sheet is a precondition for the owner's review, never a substitute for it — and his
review is never a substitute for the sheet**
**And** **the next category does not begin until this gate passes.**

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A20). · **Frame:** `A20-<n> <Name>.dc.html` · `A20-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

### A21 · Author Showcases — 15 designs, 4 stories

*Per-design specs: `A21 Author Showcases - Spec.md` in the export. Frames: `A21-<n> <Name>.dc.html` and `A21-0 Category Proof.dc.html`. The category's story run opens only once `python3 tools/inventory-gen.py --check` prints "current" for it.*

#### Story 10.71: A21 — the content model, the stylesheet and designs #1, #3, #4 and #11

As a user choosing how this part of my site looks,
I want this category to exist with its first designs,
So that I can start using Author Showcases on my own site.

**Acceptance Criteria:**

**Given** the category's per-design spec `A21 Author Showcases - Spec.md`, which exists today
**When** this story lands
**Then** the category's **shared content model** is authored once — the `contentSchema` union every design in A21 remaps against — and it is the domain FR-D19's park-and-restore rule operates over
**And** the category's **stylesheet** is authored as plain CSS consuming Style Pack custom properties only, outside the app's build pipeline and excluded from Tailwind
**And** designs #1 Grid · #3 Rows · #4 Split Head · #11 Rail are built against that model — **the category's two [Free] designs, the owner's picks (#3 and #11), plus two Pro designs (#1 and #4)** (owner, 2026-09-04; **R-212**, 2026-09-28), so a Free user has something placeable in this category from its very first story — #11 Rail trades places with #2 Cards, which Story 10.73 builds (R-212)
**And** each carries its **own per-design control schema**, every control in the accordion its role names — read from `packages/library/control-groups.json` — and drawn as pills only for short choices (R-113, R-114; `docs/section-authoring.md` § 2)
**And** the category's responsive collapse behaviour follows its **structural archetypes** at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A21 Author Showcases - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A21-<n> <Name>.dc.html` — and the category's `A21-0 Category Proof.dc.html` tokenisation proof, stress frame and roster

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A21). · **Frame:** `A21-<n> <Name>.dc.html` · `A21-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

#### Story 10.72: A21 — designs #5–8

As a user choosing how this part of my site looks,
I want the next designs in this category,
So that I can choose more widely within Author Showcases on my own site.

**Acceptance Criteria:**

**Given** the shared content model and stylesheet delivered by this category's first story
**When** this story lands
**Then** designs #5 Contrast Band · #6 Founder · #7 Panel · #8 Faces are built **against that same model**, each with its own per-design control schema
**And** all of them are **Pro**, because `[Free]` is exactly the two designs the owner picked for the category (R-17 as amended, **R-212**) and nothing else, and both shipped in its first story
**And** each design's collapse behaviour follows its archetype at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A21 Author Showcases - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A21-<n> <Name>.dc.html` — and the category's `A21-0 Category Proof.dc.html` tokenisation proof, stress frame and roster

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A21). · **Frame:** `A21-<n> <Name>.dc.html` · `A21-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

#### Story 10.73: A21 — designs #2, #9, #10 and #12

As a user choosing how this part of my site looks,
I want the next designs in this category,
So that I can choose more widely within Author Showcases on my own site.

**Acceptance Criteria:**

**Given** the shared content model and stylesheet delivered by this category's first story
**When** this story lands
**Then** designs #2 Cards · #9 Big Type · #10 Directory · #12 Carousel are built **against that same model**, each with its own per-design control schema *(#2 Cards trades places with the owner's pick #11 Rail, which the first story builds (R-212))*
**And** all of them are **Pro**, because `[Free]` is exactly the two designs the owner picked for the category (R-17 as amended, **R-212**) and nothing else, and both shipped in its first story
**And** each design's collapse behaviour follows its archetype at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A21 Author Showcases - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A21-<n> <Name>.dc.html` — and the category's `A21-0 Category Proof.dc.html` tokenisation proof, stress frame and roster

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A21). · **Frame:** `A21-<n> <Name>.dc.html` · `A21-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

#### Story 10.74: A21 — designs #13–15 (owner gate)

As a user choosing how this part of my site looks,
I want the next designs in this category,
So that I can choose more widely within Author Showcases on my own site.

**Acceptance Criteria:**

**Given** the shared content model and stylesheet delivered by this category's first story
**When** this story lands
**Then** designs #13 Lead and Rest · #14 Image Band · #15 Slim are built **against that same model**, each with its own per-design control schema
**And** all of them are **Pro**, because `[Free]` is exactly the two designs the owner picked for the category (R-17 as amended, **R-212**) and nothing else, and both shipped in its first story
**And** each design's collapse behaviour follows its archetype at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A21 Author Showcases - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A21-<n> <Name>.dc.html` — and the category's `A21-0 Category Proof.dc.html` tokenisation proof, stress frame and roster
**And** **this story carries the category's owner gate** (§4). §4's automated sheet is green across **every
design in the category**: the category deployed to a real Ghost target and rendered live; NFR-6(c3)'s
canvas-vs-real-Ghost comparison green for every design under its stated exclusions; the NFR-5 accessibility scan
green on every design; compile CI and the FR-J17 quality gate green; the NFR-6(a) render matrix green across
device widths, colour modes and Style Packs; and FR-D17's preservation check green across the category's **full
design ring** — cycle it with `[` and `]` and confirm no content prop **and no control value** is lost
**And** **then the owner, by hand, as a user**: composes a page from the category's designs, deploys it with the
product's own deploy button, views it on the live Ghost site, exercises the controls, confirms the rendered
result changes as designed, and approves
**And** **the member-state pass** (**R-222**): before approving, he looks at every members-aware design in the category as **Logged out user**, **Free member** and **Paid member** through View as (FR-D16)
**And** **the automated sheet is a precondition for the owner's review, never a substitute for it — and his
review is never a substitute for the sheet**
**And** **the next category does not begin until this gate passes.**

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A21). · **Frame:** `A21-<n> <Name>.dc.html` · `A21-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

### A22 · Newsletter — 16 designs, 4 stories

*Per-design specs: `A22 Newsletter - Spec.md` in the export. Frames: `A22-<n> <Name>.dc.html` and `A22-0 Category Proof.dc.html`. The category's story run opens only once `python3 tools/inventory-gen.py --check` prints "current" for it.*

#### Story 10.75: A22 — the content model, the stylesheet and designs #1, #3, #4 and #13

As a user choosing how this part of my site looks,
I want this category to exist with its first designs,
So that I can start using Newsletter on my own site.

**Acceptance Criteria:**

**Given** the category's per-design spec `A22 Newsletter - Spec.md`, which exists today
**When** this story lands
**Then** the category's **shared content model** is authored once — the `contentSchema` union every design in A22 remaps against — and it is the domain FR-D19's park-and-restore rule operates over
**And** the category's **stylesheet** is authored as plain CSS consuming Style Pack custom properties only, outside the app's build pipeline and excluded from Tailwind
**And** designs #1 Inline Row · #3 Split · #4 Contrast Band · #13 Boxed are built against that model — **the category's two [Free] designs, the owner's picks (#1 and #13), plus two Pro designs (#3 and #4)** (owner, 2026-09-04; **R-212**, 2026-09-28), so a Free user has something placeable in this category from its very first story — #13 Boxed trades places with #2 Card, which Story 10.78 builds (R-212)
**And** each carries its **own per-design control schema**, every control in the accordion its role names — read from `packages/library/control-groups.json` — and drawn as pills only for short choices (R-113, R-114; `docs/section-authoring.md` § 2)
**And** the category's responsive collapse behaviour follows its **structural archetypes** at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A22 Newsletter - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A22-<n> <Name>.dc.html` — and the category's `A22-0 Category Proof.dc.html` tokenisation proof, stress frame and roster
**And** `{members}` compiles to `{{total_members}}` on the theme and to the site's rounded member count on the canvas, with an agreement row (DW-152).

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A22). · **Frame:** `A22-<n> <Name>.dc.html` · `A22-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

#### Story 10.76: A22 — designs #5–8

As a user choosing how this part of my site looks,
I want the next designs in this category,
So that I can choose more widely within Newsletter on my own site.

**Acceptance Criteria:**

**Given** the shared content model and stylesheet delivered by this category's first story
**When** this story lands
**Then** designs #5 Panel · #6 Image Split · #7 Cover · #8 Big Type are built **against that same model**, each with its own per-design control schema
**And** all of them are **Pro**, because `[Free]` is exactly the two designs the owner picked for the category (R-17 as amended, **R-212**) and nothing else, and both shipped in its first story
**And** each design's collapse behaviour follows its archetype at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A22 Newsletter - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A22-<n> <Name>.dc.html` — and the category's `A22-0 Category Proof.dc.html` tokenisation proof, stress frame and roster

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A22). · **Frame:** `A22-<n> <Name>.dc.html` · `A22-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

#### Story 10.77: A22 — designs #9–12

As a user choosing how this part of my site looks,
I want the next designs in this category,
So that I can choose more widely within Newsletter on my own site.

**Acceptance Criteria:**

**Given** the shared content model and stylesheet delivered by this category's first story
**When** this story lands
**Then** designs #9 Slim Bar · #10 Choice · #11 Reasons · #12 Issue Preview are built **against that same model**, each with its own per-design control schema
**And** all of them are **Pro**, because `[Free]` is exactly the two designs the owner picked for the category (R-17 as amended, **R-212**) and nothing else, and both shipped in its first story
**And** each design's collapse behaviour follows its archetype at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A22 Newsletter - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A22-<n> <Name>.dc.html` — and the category's `A22-0 Category Proof.dc.html` tokenisation proof, stress frame and roster

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A22). · **Frame:** `A22-<n> <Name>.dc.html` · `A22-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

#### Story 10.78: A22 — designs #2, #14, #15 and #16 (owner gate)

As a user choosing how this part of my site looks,
I want the next designs in this category,
So that I can choose more widely within Newsletter on my own site.

**Acceptance Criteria:**

**Given** the shared content model and stylesheet delivered by this category's first story
**When** this story lands
**Then** designs #2 Card · #14 Slide-in Card · #15 Two Up · #16 Quote are built **against that same model**, each with its own per-design control schema *(#2 Card trades places with the owner's pick #13 Boxed, which the first story builds (R-212))*
**And** all of them are **Pro**, because `[Free]` is exactly the two designs the owner picked for the category (R-17 as amended, **R-212**) and nothing else, and both shipped in its first story
**And** each design's collapse behaviour follows its archetype at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A22 Newsletter - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A22-<n> <Name>.dc.html` — and the category's `A22-0 Category Proof.dc.html` tokenisation proof, stress frame and roster
**And** the corner design's default corner (#11 Toast; #14 Slide-in Card) is decided against Ghost's floating Subscribe button, which the canvas draws bottom-right, or the spec records why it stays — asked in R-83's shape (DW-276).
**And** **this story carries the category's owner gate** (§4). §4's automated sheet is green across **every
design in the category**: the category deployed to a real Ghost target and rendered live; NFR-6(c3)'s
canvas-vs-real-Ghost comparison green for every design under its stated exclusions; the NFR-5 accessibility scan
green on every design; compile CI and the FR-J17 quality gate green; the NFR-6(a) render matrix green across
device widths, colour modes and Style Packs; and FR-D17's preservation check green across the category's **full
design ring** — cycle it with `[` and `]` and confirm no content prop **and no control value** is lost
**And** **then the owner, by hand, as a user**: composes a page from the category's designs, deploys it with the
product's own deploy button, views it on the live Ghost site, exercises the controls, confirms the rendered
result changes as designed, and approves
**And** **the member-state pass** (**R-222**): before approving, he looks at every members-aware design in the category as **Logged out user**, **Free member** and **Paid member** through View as (FR-D16)
**And** **the automated sheet is a precondition for the owner's review, never a substitute for it — and his
review is never a substitute for the sheet**
**And** **the next category does not begin until this gate passes.**

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A22). · **Frame:** `A22-<n> <Name>.dc.html` · `A22-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

### A24 · Post Headers — 16 designs, 4 stories

*Per-design specs: `A24 Post Headers - Spec.md` in the export. Frames: `A24-<n> <Name>.dc.html` and `A24-0 Category Proof.dc.html`. The category's story run opens only once `python3 tools/inventory-gen.py --check` prints "current" for it.*

#### Story 10.79: A24 — the content model, the stylesheet and designs #1–4

As a user choosing how this part of my site looks,
I want this category to exist with its first designs,
So that I can start using Post Headers on my own site.

**Acceptance Criteria:**

**Given** the category's per-design spec `A24 Post Headers - Spec.md`, which exists today
**When** this story lands
**Then** the category's **shared content model** is authored once — the `contentSchema` union every design in A24 remaps against — and it is the domain FR-D19's park-and-restore rule operates over
**And** the category's **stylesheet** is authored as plain CSS consuming Style Pack custom properties only, outside the app's build pipeline and excluded from Tailwind
**And** designs #1 Centred · #2 Flush Left · #3 Split · #4 Image Top are built against that model — **the category's two [Free] designs, the owner's picks (#1 and #2), plus two Pro designs (#3 and #4)** (owner, 2026-09-04; **R-212**, 2026-09-28), so a Free user has something placeable in this category from its very first story
**And** each carries its **own per-design control schema**, every control in the accordion its role names — read from `packages/library/control-groups.json` — and drawn as pills only for short choices (R-113, R-114; `docs/section-authoring.md` § 2)
**And** the category's responsive collapse behaviour follows its **structural archetypes** at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A24 Post Headers - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A24-<n> <Name>.dc.html` — and the category's `A24-0 Category Proof.dc.html` tokenisation proof, stress frame and roster (DW-153)
**And** #1 Centred, re-authored from its pilot, compiles to `page.hbs` as well as `post.hbs` under A24's page rule, so `page.hbs`'s default stack keeps its header row (DW-191).
**And** on `page.hbs` **the guard is the compiler's** *(Story 7.3, 2026-10-06)*: each A24 section's invocation sits inside `{{#if @page.show_title_and_feature_image}}` (`POST_HEADER`), so an A24 design carries no guard of its own and DW-153's `data-target` is not needed; and once A24 #1 sits on `page.hbs`, the T1 recorder's stand-in `page.hbs` (`tools/probe/record-theme-assembly.py`'s scaffold, labelled as this story's) is retired, because the compiled theme then reads Ghost's page switch itself. **That T1 run is the first real Ghost to render the compiler's own `page.hbs`** — 7.3's run uploaded the stand-in, so the compiled shape (each A24 inside `{{#if @page.show_title_and_feature_image}}` inside `{{#post}}`) is held by `compile.test.ts` and gscan alone until then *(Story 7.3's review, 2026-10-08)*.

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A24). · **Frame:** `A24-<n> <Name>.dc.html` · `A24-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

#### Story 10.80: A24 — designs #5–8

As a user choosing how this part of my site looks,
I want the next designs in this category,
So that I can choose more widely within Post Headers on my own site.

**Acceptance Criteria:**

**Given** the shared content model and stylesheet delivered by this category's first story
**When** this story lands
**Then** designs #5 Full Bleed · #6 Edge to Edge · #7 Card · #8 Contrast Band are built **against that same model**, each with its own per-design control schema
**And** all of them are **Pro**, because `[Free]` is exactly the two designs the owner picked for the category (R-17 as amended, **R-212**) and nothing else, and both shipped in its first story
**And** each design's collapse behaviour follows its archetype at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A24 Post Headers - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A24-<n> <Name>.dc.html` — and the category's `A24-0 Category Proof.dc.html` tokenisation proof, stress frame and roster

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A24). · **Frame:** `A24-<n> <Name>.dc.html` · `A24-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

#### Story 10.81: A24 — designs #9–12

As a user choosing how this part of my site looks,
I want the next designs in this category,
So that I can choose more widely within Post Headers on my own site.

**Acceptance Criteria:**

**Given** the shared content model and stylesheet delivered by this category's first story
**When** this story lands
**Then** designs #9 Overlap · #10 Big Type · #11 Dateline · #12 Rail are built **against that same model**, each with its own per-design control schema
**And** all of them are **Pro**, because `[Free]` is exactly the two designs the owner picked for the category (R-17 as amended, **R-212**) and nothing else, and both shipped in its first story
**And** each design's collapse behaviour follows its archetype at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A24 Post Headers - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A24-<n> <Name>.dc.html` — and the category's `A24-0 Category Proof.dc.html` tokenisation proof, stress frame and roster

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A24). · **Frame:** `A24-<n> <Name>.dc.html` · `A24-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

#### Story 10.82: A24 — designs #13–16 (owner gate)

As a user choosing how this part of my site looks,
I want the next designs in this category,
So that I can choose more widely within Post Headers on my own site.

**Acceptance Criteria:**

**Given** ⛔ **the owner's action, owed before this story opens (DW-360, R-244)**: Post Headers #14 Share Row is redrawn in Claude Design from `design/claude-design-prompt-a24-14-share-redraw.md` (the same prompt as Story 7.15's spec)
**When** this story's Create runs and `A24-14 Share Row.dc.html` does not yet draw every item the prompt's "WHAT THE REDRAW CARRIES" lists — its native-share panel saying the redraw has landed is the first sign, not the proof
**Then** the Create plans nothing: it stops and asks the owner to run that prompt and land the export (R-74), and resumes only once the redrawn frame is in the export

**Given** the shared content model and stylesheet delivered by this category's first story
**When** this story lands
**Then** designs #13 Sticky · #14 Share Row · #15 Slim · #16 Two Column are built **against that same model**, each with its own per-design control schema
**And** all of them are **Pro**, because `[Free]` is exactly the two designs the owner picked for the category (R-17 as amended, **R-212**) and nothing else, and both shipped in its first story
**And** each design's collapse behaviour follows its archetype at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A24 Post Headers - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A24-<n> <Name>.dc.html` — and the category's `A24-0 Category Proof.dc.html` tokenisation proof, stress frame and roster
**And** **this story carries the category's owner gate** (§4). §4's automated sheet is green across **every
design in the category**: the category deployed to a real Ghost target and rendered live; NFR-6(c3)'s
canvas-vs-real-Ghost comparison green for every design under its stated exclusions; the NFR-5 accessibility scan
green on every design; compile CI and the FR-J17 quality gate green; the NFR-6(a) render matrix green across
device widths, colour modes and Style Packs; and FR-D17's preservation check green across the category's **full
design ring** — cycle it with `[` and `]` and confirm no content prop **and no control value** is lost
**And** **then the owner, by hand, as a user**: composes a page from the category's designs, deploys it with the
product's own deploy button, views it on the live Ghost site, exercises the controls, confirms the rendered
result changes as designed, and approves
**And** **the member-state pass** (**R-222**): before approving, he looks at every members-aware design in the category as **Logged out user**, **Free member** and **Paid member** through View as (FR-D16)
**And** **the automated sheet is a precondition for the owner's review, never a substitute for it — and his
review is never a substitute for the sheet**
**And** **the next category does not begin until this gate passes.**

**Given** *(moved from Story 7.15 by its Question 1, option 3 (owner, 2026-10-16), word for word — R-118, R-195)* FR-Q10
as rewritten by R-244: "**Sharing is Ghost's own share panel, and Inflozo's one site-wide share setting is its
fallback**"
**When** #14 Share Row and Theme settings' **Sharing** block are built — the library's first design that offers sharing
**Then** "Every design that offers sharing draws **a label and one Share trigger** — a link to `#/share`, the form Ghost's own themes use — which opens **Ghost's own share panel**. The panel owns the destinations and their order."
**And** "**Where the site's Ghost has no share panel, the trigger is replaced by Copy link and Email**, two links in the same row. Ghost 5's Portal has no share page, and a bare `#/share` matches none of its links, so there the trigger would do nothing. A theme cannot ask Ghost which version it runs, so **which of the two a site draws comes from a capability flag the app sets from the connected site's Ghost** (`sites.ghost_version`) ⚑." — this story builds the flag, once the owner rules reading 1 below
**And** "The project declares **one** sharing setting: **two switches, Copy link and Email — the fallback pair only**. It is **stored once on the project, never per section** — a per-section setting is how two share rows on one site end up disagreeing. With both switches off, the fallback renders **no share affordance at all**, rather than an empty container." — where it is stored is chosen here, against AD-27 and Story 7.13's precedent
**And** "**Email is a real `mailto:` link built at compile from the post's own canonical URL and title.**"
**And** "**Copy link is the one destination needing Inflozo's script, and it is the `share` module's only job.** The trigger needs none of Inflozo's, because Portal opens the panel." — the module Story 10.23 first authors for A9 #7
**And** "**With JavaScript off, the block draws Email alone** (A26 #9's drawn state)."
**And** research §7's `share` no-JS row (`research-section-js-libraries.md`), as Story 10.23 rewrites it, is rewritten again for the fallback pair, as the row's dated note (Story 7.15) says
**And** #14 Share Row is built to its **redrawn** frame: `A24-14 Share Row.dc.html` as the owner redraws it in Claude
Design from Story 7.15's spec (`## Claude Design prompt — A24 #14 Share Row, the native-share redraw`) before this story
opens (DW-360) — never planned against the pre-ruling rows above that frame's dated native-share panel
**And** Theme settings' **Sharing** block — the two switches, Copy link and Email — is extrapolated from
`D6 Theme Settings Completed.dc.html` D6a's Credits row (R-74): the same components and tokens, no second vocabulary, and
it **matches the frame**
**And** the owner's hand test (R-80) covers the trigger on his Ghost 6 site — Share opens Ghost's own panel — and both
switches: each one turned off leaves its link out of the fallback, and both off leave no share affordance at all — how the fallback is shown on a real site is reading (7) below
**And** *(handed over at Story 7.15's Create, 2026-10-16 — its readings, this story's to settle)*: (1) **where the trigger
actually works** — Portal 2.69's share page is in Ghost 6.58.0 and Portal 2.51 (Ghost 5.130.6) has none, and which Ghost
version first pins a Portal with the page is not yet read; Ghost 6.58.0 loads Portal only while members, donations or
recommendations are on (`ghost_head.js:121-125`), so on a Ghost 6 site with all three off the trigger opens nothing; and
`{{ghost_head}}`'s generator meta (`:415`) is readable by a script — major and minor only, `Ghost 6.58` on T1 at Story 7.15's
Review — so whether the flag is a compile-time read of
`sites.ghost_version` (the ruling's ⚑ reading) or a run-time check in `share.js` (which would widen the module's only
job) is an R-83 question for the owner — `VERIFY-AT-BUILD.md` item 62, recorded on T1 first — and so is how a compile-time
flag follows a site whose Ghost, or the Portal it floats to, changes after a deploy; (2) **a project with no
connected site** — the canvas and Story 7.26's theme ZIP export have no `ghost_version` to read, and nor
has a connected site whose `ghost_version` is empty or unreadable (the column is nullable text); (3) **the
JavaScript-off state** — Email alone means the trigger and Copy link hide without a script, and whether Email also shows
beside the trigger with JavaScript on is not settled (A26 #9's first state draws the trigger alone), nor whether the
Email switch governs that JavaScript-off Email link, nor what reveals the trigger once a script runs — `core` sets
`js-enabled` only on an element whose module it mounts (FR-G7(4)), and the trigger declares none; (4) **Email's URL**
— `mailto:?subject=…&body=…` from the title, and from `canonical_url` when set or else `{{url absolute="true"}}`, each
through `{{encode}}`, guarded because `encode.js:9-11` encodes Handlebars' options object when its argument is empty,
the href double-quoted, and executed on T1 first (standing rule 1); (5) **catalog strings** — `post.share` "Share"
exists, "Email" has no key, and `post.share_on` "Share on {network}" has no subject now that Ghost's panel names the
destinations; (6) **the editor panel** — every A26 panel draws a greyed "Share destinations" row with its reason, and
A24 #14's redraw carries the same row; *(found at Story 7.15's Review)* (7) **the fallback's hand test** — T1 is Ghost
6.58.0 and T3 is retired (R-238), so how the owner sees the fallback and both switches on a real site (a forced flag, a
Ghost 5 server spun up for it, or DW-326's end-of-project pass) is an R-83 question at this story's Create; (8) **the
canvas** — what the trigger draws and does on the editor canvas and in Preview, where Portal is a shim, and NFR-6(c3)'s
exclusion for Ghost's panel

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A24), FR-Q10 (from Story 7.15). · **Frame:** `A24-<n> <Name>.dc.html` · `A24-0 Category Proof.dc.html` · #14 as redrawn from Story 7.15's prompt · `D6 Theme Settings Completed.dc.html` D6a's Credits row, extrapolated (R-74). · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

### A25 · Post Content Layouts — 12 designs, 3 stories

*Per-design specs: `A25 Post Content Layouts - Spec.md` in the export. Frames: `A25-<n> <Name>.dc.html` and `A25-0 Category Proof.dc.html`. The category's story run opens only once `python3 tools/inventory-gen.py --check` prints "current" for it.*

#### Story 10.83: A25 — the content model, the stylesheet and designs #2, #3, #4 and #5

As a user choosing how this part of my site looks,
I want this category to exist with its first designs,
So that I can start using Post Content Layouts on my own site.

**Acceptance Criteria:**

**Given** the category's per-design spec `A25 Post Content Layouts - Spec.md`, which exists today
**When** this story lands
**Then** the category's **shared content model** is authored once — the `contentSchema` union every design in A25 remaps against — and it is the domain FR-D19's park-and-restore rule operates over
**And** the category's **stylesheet** is authored as plain CSS consuming Style Pack custom properties only, outside the app's build pipeline and excluded from Tailwind
**And** designs #2 Plain · #3 Sheet · #4 Contrast Band · #5 Full Bleed are built against that model — **the category's two [Free] designs, the owner's picks (#2 and #5), plus two Pro designs (#3 and #4)** (owner, 2026-09-04; **R-212**, 2026-09-28), so a Free user has something placeable in this category from its very first story — #5 Full Bleed trades places with #1 Measured, which Story 10.84 builds (R-212)
**And** each carries its **own per-design control schema**, every control in the accordion its role names — read from `packages/library/control-groups.json` — and drawn as pills only for short choices (R-113, R-114; `docs/section-authoring.md` § 2)
**And** the category's responsive collapse behaviour follows its **structural archetypes** at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A25 Post Content Layouts - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A25-<n> <Name>.dc.html` — and the category's `A25-0 Category Proof.dc.html` tokenisation proof, stress frame and roster
**And** *(from Story 7.15's Question 1, option 3 (owner, 2026-10-16), word for word — R-118, R-195; FR-Q10, R-244)* #3 Sheet and #4 Contrast Band offer sharing, and each draws "**a label and one Share trigger** … which opens **Ghost's own share panel**" as its frame does; "**Where the site's Ghost has no share panel, the trigger is replaced by Copy link and Email**", read from the "**capability flag**" Story 10.82 builds — A25 draws no fallback state, so it is extrapolated from A26 #9's drawn state (`A26-9 Share Row.dc.html`, R-74); the pair follows the project's "**two switches, Copy link and Email — the fallback pair only**", "**stored once on the project, never per section**", and with both off the fallback renders "**no share affordance at all**"; and "**With JavaScript off, the block draws Email alone**"; and because "**Copy link is the one destination needing Inflozo's script, and it is the `share` module's only job**", each of these designs declares `share` for its fallback's Copy link, although its **Behaviour module** line in `A25 Post Content Layouts - Spec.md` — drawn with the trigger alone — declares none (found at Story 7.15's Review)

**And** *(Story 5.20, DW-266)* the Post Content panel carries C1a's **"Open paywall editor →"** (`C Post Body.dc.html:81`,
and C1d's "Open Paywall →" at `:1064`): a navigation to the Paywall canvas Story 5.20 built, the second door beside the
Template switcher's Template surfaces group
**And** the render matrix's accessibility scan stops at the post body's edge: each case excludes the element bound to `{{content}}`, derived from the binding, and a case carrying the binding with nothing excluded fails (DW-170).
**And** the post body's caption inset is the frame's, not the page margin Story 6.1's stand-in gives it, and the first design to read `--negative` holds it at 4.5:1 on the elevated ground too (DW-321, from Story 6.1's Review, 2026-10-03).
**And** *(from Story 7.34, 2026-12-08)* **this category's pages join the comparison with a real Ghost**. Post and Page have their rows in `tools/fidelity/cases.mjs` already, but the
post and page body is left out of it (`.gh-content`), and that body is most of what A25 draws: **as it stands the lane would pass an A25 design
with its body uncompared**, and its sheet says so ("not compared inside it: .gh-content"). So this story gives the body that class in the theme and
on the canvas, and says in `docs/render-matrix.md` what of A25 the comparison does cover *(restated by Story 7.34's Review, 2026-12-08)*

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A25), FR-Q10 (from Story 7.15). · **Frame:** `A25-<n> <Name>.dc.html` · `A25-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

#### Story 10.84: A25 — designs #1, #6, #7 and #8

As a user choosing how this part of my site looks,
I want the next designs in this category,
So that I can choose more widely within Post Content Layouts on my own site.

**Acceptance Criteria:**

**Given** the shared content model and stylesheet delivered by this category's first story
**When** this story lands
**Then** designs #1 Measured · #6 Hanging Heads · #7 Sticky Index · #8 Index Top are built **against that same model**, each with its own per-design control schema *(#1 Measured trades places with the owner's pick #5 Full Bleed, which the first story builds (R-212))*
**And** all of them are **Pro**, because `[Free]` is exactly the two designs the owner picked for the category (R-17 as amended, **R-212**) and nothing else, and both shipped in its first story
**And** each design's collapse behaviour follows its archetype at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A25 Post Content Layouts - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A25-<n> <Name>.dc.html` — and the category's `A25-0 Category Proof.dc.html` tokenisation proof, stress frame and roster
**And** *(from Story 7.15's Question 1, option 3 (owner, 2026-10-16), word for word — R-118, R-195; FR-Q10, R-244)* #1 Measured, #7 Sticky Index and #8 Index Top offer sharing, and each draws "**a label and one Share trigger** … which opens **Ghost's own share panel**" as its frame does; "**Where the site's Ghost has no share panel, the trigger is replaced by Copy link and Email**", read from the "**capability flag**" Story 10.82 builds — A25 draws no fallback state, so it is extrapolated from A26 #9's drawn state (`A26-9 Share Row.dc.html`, R-74); the pair follows the project's "**two switches, Copy link and Email — the fallback pair only**", "**stored once on the project, never per section**", and with both off the fallback renders "**no share affordance at all**"; and "**With JavaScript off, the block draws Email alone**"; and because "**Copy link is the one destination needing Inflozo's script, and it is the `share` module's only job**", each of these designs declares `share` for its fallback's Copy link, although its **Behaviour module** line in `A25 Post Content Layouts - Spec.md` — drawn with the trigger alone — declares none (found at Story 7.15's Review)

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A25), FR-Q10 (from Story 7.15). · **Frame:** `A25-<n> <Name>.dc.html` · `A25-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

#### Story 10.85: A25 — designs #9–12 (owner gate)

As a user choosing how this part of my site looks,
I want the next designs in this category,
So that I can choose more widely within Post Content Layouts on my own site.

**Acceptance Criteria:**

**Given** the shared content model and stylesheet delivered by this category's first story
**When** this story lands
**Then** designs #9 Share Rail · #10 Marginalia · #11 Ruled · #12 Numbered are built **against that same model**, each with its own per-design control schema
**And** all of them are **Pro**, because `[Free]` is exactly the two designs the owner picked for the category (R-17 as amended, **R-212**) and nothing else, and both shipped in its first story
**And** each design's collapse behaviour follows its archetype at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A25 Post Content Layouts - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A25-<n> <Name>.dc.html` — and the category's `A25-0 Category Proof.dc.html` tokenisation proof, stress frame and roster
**And** *(from Story 7.15's Question 1, option 3 (owner, 2026-10-16), word for word — R-118, R-195; FR-Q10, R-244)* #9 Share Rail offers sharing, and draws "**a label and one Share trigger** … which opens **Ghost's own share panel**" as its frame does; "**Where the site's Ghost has no share panel, the trigger is replaced by Copy link and Email**", read from the "**capability flag**" Story 10.82 builds — A25 draws no fallback state, so it is extrapolated from A26 #9's drawn state (`A26-9 Share Row.dc.html`, R-74); the pair follows the project's "**two switches, Copy link and Email — the fallback pair only**", "**stored once on the project, never per section**", and with both off the fallback renders "**no share affordance at all**"; and "**With JavaScript off, the block draws Email alone**"; and because "**Copy link is the one destination needing Inflozo's script, and it is the `share` module's only job**", each of these designs declares `share` for its fallback's Copy link, although its **Behaviour module** line in `A25 Post Content Layouts - Spec.md` — drawn with the trigger alone — declares none (found at Story 7.15's Review)
**And** **this story carries the category's owner gate** (§4). §4's automated sheet is green across **every
design in the category**: the category deployed to a real Ghost target and rendered live; NFR-6(c3)'s
canvas-vs-real-Ghost comparison green for every design under its stated exclusions; the NFR-5 accessibility scan
green on every design; compile CI and the FR-J17 quality gate green; the NFR-6(a) render matrix green across
device widths, colour modes and Style Packs; and FR-D17's preservation check green across the category's **full
design ring** — cycle it with `[` and `]` and confirm no content prop **and no control value** is lost
**And** **then the owner, by hand, as a user**: composes a page from the category's designs, deploys it with the
product's own deploy button, views it on the live Ghost site, exercises the controls, confirms the rendered
result changes as designed, and approves
**And** **the member-state pass** (**R-222**): before approving, he looks at every members-aware design in the category as **Logged out user**, **Free member** and **Paid member** through View as (FR-D16)
**And** **the automated sheet is a precondition for the owner's review, never a substitute for it — and his
review is never a substitute for the sheet**
**And** **the next category does not begin until this gate passes.**

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A25), FR-Q10 (from Story 7.15). · **Frame:** `A25-<n> <Name>.dc.html` · `A25-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

### A26 · Post Footers — 15 designs, 4 stories

*Per-design specs: `A26 Post Footers - Spec.md` in the export. Frames: `A26-<n> <Name>.dc.html` and `A26-0 Category Proof.dc.html`. The category's story run opens only once `python3 tools/inventory-gen.py --check` prints "current" for it.*

#### Story 10.86: A26 — the content model, the stylesheet and designs #1, #3, #4 and #6

As a user choosing how this part of my site looks,
I want this category to exist with its first designs,
So that I can start using Post Footers on my own site.

**Acceptance Criteria:**

**Given** the category's per-design spec `A26 Post Footers - Spec.md`, which exists today
**When** this story lands
**Then** the category's **shared content model** is authored once — the `contentSchema` union every design in A26 remaps against — and it is the domain FR-D19's park-and-restore rule operates over
**And** the category's **stylesheet** is authored as plain CSS consuming Style Pack custom properties only, outside the app's build pipeline and excluded from Tailwind
**And** designs #1 Author Bio · #3 Card · #4 Contrast Band · #6 Slim are built against that model — **the category's two [Free] designs, the owner's picks (#1 and #6), plus two Pro designs (#3 and #4)** (owner, 2026-09-04; **R-212**, 2026-09-28), so a Free user has something placeable in this category from its very first story — #6 Slim trades places with #2 Rows, which Story 10.87 builds (R-212)
**And** each carries its **own per-design control schema**, every control in the accordion its role names — read from `packages/library/control-groups.json` — and drawn as pills only for short choices (R-113, R-114; `docs/section-authoring.md` § 2)
**And** the category's responsive collapse behaviour follows its **structural archetypes** at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A26 Post Footers - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A26-<n> <Name>.dc.html` — and the category's `A26-0 Category Proof.dc.html` tokenisation proof, stress frame and roster
**And** *(from Story 7.15's Question 1, option 3 (owner, 2026-10-16), word for word — R-118, R-195; FR-Q10, R-244)* #1 Author Bio, #3 Card, #4 Contrast Band and #6 Slim offer sharing, and each draws "**a label and one Share trigger** … which opens **Ghost's own share panel**" as its frame does; "**Where the site's Ghost has no share panel, the trigger is replaced by Copy link and Email**", read from the "**capability flag**" Story 10.82 builds, as A26 #9 draws it (`A26-9 Share Row.dc.html`) — never the stale pre-ruling rows at `A26-3 Card.dc.html:87` and `A26-5 Split.dc.html:95`; the pair follows the project's "**two switches, Copy link and Email — the fallback pair only**", "**stored once on the project, never per section**", and with both off the fallback renders "**no share affordance at all**"; and "**With JavaScript off, the block draws Email alone**"

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A26), FR-Q10 (from Story 7.15). · **Frame:** `A26-<n> <Name>.dc.html` · `A26-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

#### Story 10.87: A26 — designs #2, #5, #7 and #8

As a user choosing how this part of my site looks,
I want the next designs in this category,
So that I can choose more widely within Post Footers on my own site.

**Acceptance Criteria:**

**Given** the shared content model and stylesheet delivered by this category's first story
**When** this story lands
**Then** designs #2 Rows · #5 Split · #7 Next and Prev · #8 Tag Row are built **against that same model**, each with its own per-design control schema *(#2 Rows trades places with the owner's pick #6 Slim, which the first story builds (R-212))*
**And** all of them are **Pro**, because `[Free]` is exactly the two designs the owner picked for the category (R-17 as amended, **R-212**) and nothing else, and both shipped in its first story
**And** each design's collapse behaviour follows its archetype at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A26 Post Footers - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A26-<n> <Name>.dc.html` — and the category's `A26-0 Category Proof.dc.html` tokenisation proof, stress frame and roster
**And** *(from Story 7.15's Question 1, option 3 (owner, 2026-10-16), word for word — R-118, R-195; FR-Q10, R-244)* #2 Rows and #5 Split offer sharing, and each draws "**a label and one Share trigger** … which opens **Ghost's own share panel**" as its frame does; "**Where the site's Ghost has no share panel, the trigger is replaced by Copy link and Email**", read from the "**capability flag**" Story 10.82 builds, as A26 #9 draws it (`A26-9 Share Row.dc.html`) — never the stale pre-ruling rows at `A26-3 Card.dc.html:87` and `A26-5 Split.dc.html:95`; the pair follows the project's "**two switches, Copy link and Email — the fallback pair only**", "**stored once on the project, never per section**", and with both off the fallback renders "**no share affordance at all**"; and "**With JavaScript off, the block draws Email alone**"

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A26), FR-Q10 (from Story 7.15). · **Frame:** `A26-<n> <Name>.dc.html` · `A26-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

#### Story 10.88: A26 — designs #9–12

As a user choosing how this part of my site looks,
I want the next designs in this category,
So that I can choose more widely within Post Footers on my own site.

**Acceptance Criteria:**

**Given** the shared content model and stylesheet delivered by this category's first story
**When** this story lands
**Then** designs #9 Share Row · #10 Big Type · #11 Portrait · #12 Subscribe are built **against that same model**, each with its own per-design control schema
**And** all of them are **Pro**, because `[Free]` is exactly the two designs the owner picked for the category (R-17 as amended, **R-212**) and nothing else, and both shipped in its first story
**And** each design's collapse behaviour follows its archetype at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A26 Post Footers - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A26-<n> <Name>.dc.html` — and the category's `A26-0 Category Proof.dc.html` tokenisation proof, stress frame and roster
**And** *(from Story 7.15's Question 1, option 3 (owner, 2026-10-16), word for word — R-118, R-195; FR-Q10, R-244)* #9 Share Row, #10 Big Type and #11 Portrait offer sharing, and each draws "**a label and one Share trigger** … which opens **Ghost's own share panel**" as its frame does; "**Where the site's Ghost has no share panel, the trigger is replaced by Copy link and Email**", read from the "**capability flag**" Story 10.82 builds, as #9's own frame draws it in four states (`A26-9 Share Row.dc.html`) — never the stale pre-ruling rows at `A26-3 Card.dc.html:87` and `A26-5 Split.dc.html:95`; the pair follows the project's "**two switches, Copy link and Email — the fallback pair only**", "**stored once on the project, never per section**", and with both off the fallback renders "**no share affordance at all**"; and "**With JavaScript off, the block draws Email alone**"

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A26), FR-Q10 (from Story 7.15). · **Frame:** `A26-<n> <Name>.dc.html` · `A26-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

#### Story 10.89: A26 — designs #13–15 (owner gate)

As a user choosing how this part of my site looks,
I want the next designs in this category,
So that I can choose more widely within Post Footers on my own site.

**Acceptance Criteria:**

**Given** the shared content model and stylesheet delivered by this category's first story
**When** this story lands
**Then** designs #13 Rail · #14 Ledger · #15 Grid are built **against that same model**, each with its own per-design control schema
**And** all of them are **Pro**, because `[Free]` is exactly the two designs the owner picked for the category (R-17 as amended, **R-212**) and nothing else, and both shipped in its first story
**And** each design's collapse behaviour follows its archetype at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A26 Post Footers - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A26-<n> <Name>.dc.html` — and the category's `A26-0 Category Proof.dc.html` tokenisation proof, stress frame and roster
**And** *(from Story 7.15's Question 1, option 3 (owner, 2026-10-16), word for word — R-118, R-195; FR-Q10, R-244)* #13 Rail, #14 Ledger and #15 Grid offer sharing, and each draws "**a label and one Share trigger** … which opens **Ghost's own share panel**" as its frame does; "**Where the site's Ghost has no share panel, the trigger is replaced by Copy link and Email**", read from the "**capability flag**" Story 10.82 builds, as A26 #9 draws it (`A26-9 Share Row.dc.html`) — never the stale pre-ruling rows at `A26-3 Card.dc.html:87` and `A26-5 Split.dc.html:95`; the pair follows the project's "**two switches, Copy link and Email — the fallback pair only**", "**stored once on the project, never per section**", and with both off the fallback renders "**no share affordance at all**"; and "**With JavaScript off, the block draws Email alone**"
**And** **this story carries the category's owner gate** (§4). §4's automated sheet is green across **every
design in the category**: the category deployed to a real Ghost target and rendered live; NFR-6(c3)'s
canvas-vs-real-Ghost comparison green for every design under its stated exclusions; the NFR-5 accessibility scan
green on every design; compile CI and the FR-J17 quality gate green; the NFR-6(a) render matrix green across
device widths, colour modes and Style Packs; and FR-D17's preservation check green across the category's **full
design ring** — cycle it with `[` and `]` and confirm no content prop **and no control value** is lost
**And** **then the owner, by hand, as a user**: composes a page from the category's designs, deploys it with the
product's own deploy button, views it on the live Ghost site, exercises the controls, confirms the rendered
result changes as designed, and approves
**And** **the member-state pass** (**R-222**): before approving, he looks at every members-aware design in the category as **Logged out user**, **Free member** and **Paid member** through View as (FR-D16)
**And** **the automated sheet is a precondition for the owner's review, never a substitute for it — and his
review is never a substitute for the sheet**
**And** **the next category does not begin until this gate passes.**

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A26), FR-Q10 (from Story 7.15). · **Frame:** `A26-<n> <Name>.dc.html` · `A26-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

### A27 · Related Posts — 12 designs, 3 stories

*Per-design specs: `A27 Related Posts - Spec.md` in the export. Frames: `A27-<n> <Name>.dc.html` and `A27-0 Category Proof.dc.html`. The category's story run opens only once `python3 tools/inventory-gen.py --check` prints "current" for it.*

#### Story 10.90: A27 — the content model, the stylesheet and designs #1–4

As a user choosing how this part of my site looks,
I want this category to exist with its first designs,
So that I can start using Related Posts on my own site.

**Acceptance Criteria:**

**Given** the category's per-design spec `A27 Related Posts - Spec.md`, which exists today
**When** this story lands
**Then** the category's **shared content model** is authored once — the `contentSchema` union every design in A27 remaps against — and it is the domain FR-D19's park-and-restore rule operates over
**And** the category's **stylesheet** is authored as plain CSS consuming Style Pack custom properties only, outside the app's build pipeline and excluded from Tailwind
**And** designs #1 Three Up · #2 Rows · #3 Thumb Rows · #4 Panel are built against that model — **the category's two [Free] designs, the owner's picks (#1 and #2), plus two Pro designs (#3 and #4)** (owner, 2026-09-04; **R-212**, 2026-09-28), so a Free user has something placeable in this category from its very first story
**And** each carries its **own per-design control schema**, every control in the accordion its role names — read from `packages/library/control-groups.json` — and drawn as pills only for short choices (R-113, R-114; `docs/section-authoring.md` § 2)
**And** the category's responsive collapse behaviour follows its **structural archetypes** at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A27 Related Posts - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A27-<n> <Name>.dc.html` — and the category's `A27-0 Category Proof.dc.html` tokenisation proof, stress frame and roster

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A27). · **Frame:** `A27-<n> <Name>.dc.html` · `A27-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

#### Story 10.91: A27 — designs #5–8

As a user choosing how this part of my site looks,
I want the next designs in this category,
So that I can choose more widely within Related Posts on my own site.

**Acceptance Criteria:**

**Given** the shared content model and stylesheet delivered by this category's first story
**When** this story lands
**Then** designs #5 Contrast Band · #6 Lead and List · #7 Rail · #8 Overlay are built **against that same model**, each with its own per-design control schema
**And** all of them are **Pro**, because `[Free]` is exactly the two designs the owner picked for the category (R-17 as amended, **R-212**) and nothing else, and both shipped in its first story
**And** each design's collapse behaviour follows its archetype at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A27 Related Posts - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A27-<n> <Name>.dc.html` — and the category's `A27-0 Category Proof.dc.html` tokenisation proof, stress frame and roster

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A27). · **Frame:** `A27-<n> <Name>.dc.html` · `A27-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

#### Story 10.92: A27 — designs #9–12 (owner gate)

As a user choosing how this part of my site looks,
I want the next designs in this category,
So that I can choose more widely within Related Posts on my own site.

**Acceptance Criteria:**

**Given** the shared content model and stylesheet delivered by this category's first story
**When** this story lands
**Then** designs #9 Big Type · #10 Carousel · #11 Index · #12 Next Up are built **against that same model**, each with its own per-design control schema
**And** all of them are **Pro**, because `[Free]` is exactly the two designs the owner picked for the category (R-17 as amended, **R-212**) and nothing else, and both shipped in its first story
**And** each design's collapse behaviour follows its archetype at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A27 Related Posts - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A27-<n> <Name>.dc.html` — and the category's `A27-0 Category Proof.dc.html` tokenisation proof, stress frame and roster
**And** **this story carries the category's owner gate** (§4). §4's automated sheet is green across **every
design in the category**: the category deployed to a real Ghost target and rendered live; NFR-6(c3)'s
canvas-vs-real-Ghost comparison green for every design under its stated exclusions; the NFR-5 accessibility scan
green on every design; compile CI and the FR-J17 quality gate green; the NFR-6(a) render matrix green across
device widths, colour modes and Style Packs; and FR-D17's preservation check green across the category's **full
design ring** — cycle it with `[` and `]` and confirm no content prop **and no control value** is lost
**And** **then the owner, by hand, as a user**: composes a page from the category's designs, deploys it with the
product's own deploy button, views it on the live Ghost site, exercises the controls, confirms the rendered
result changes as designed, and approves
**And** **the member-state pass** (**R-222**): before approving, he looks at every members-aware design in the category as **Logged out user**, **Free member** and **Paid member** through View as (FR-D16)
**And** **the automated sheet is a precondition for the owner's review, never a substitute for it — and his
review is never a substitute for the sheet**
**And** **the next category does not begin until this gate passes.**

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A27). · **Frame:** `A27-<n> <Name>.dc.html` · `A27-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

### A28 · Comments — 10 designs, 3 stories

*Per-design specs: `A28 Comments - Spec.md` in the export. Frames: `A28-<n> <Name>.dc.html` and `A28-0 Category Proof.dc.html`. The category's story run opens only once `python3 tools/inventory-gen.py --check` prints "current" for it.*

#### Story 10.93: A28 — the content model, the stylesheet and designs #1, #3, #4 and #5

As a user choosing how this part of my site looks,
I want this category to exist with its first designs,
So that I can start using Comments on my own site.

**Acceptance Criteria:**

**Given** the category's per-design spec `A28 Comments - Spec.md`, which exists today
**When** this story lands
**Then** the category's **shared content model** is authored once — the `contentSchema` union every design in A28 remaps against — and it is the domain FR-D19's park-and-restore rule operates over
**And** the category's **stylesheet** is authored as plain CSS consuming Style Pack custom properties only, outside the app's build pipeline and excluded from Tailwind
**And** designs #1 Rule · #3 Panel · #4 Contrast Band · #5 Boxed are built against that model — **the category's two [Free] designs, the owner's picks (#1 and #5), plus two Pro designs (#3 and #4)** (owner, 2026-09-04; **R-212**, 2026-09-28), so a Free user has something placeable in this category from its very first story — #5 Boxed trades places with #2 Split Head, which Story 10.94 builds (R-212)
**And** each carries its **own per-design control schema**, every control in the accordion its role names — read from `packages/library/control-groups.json` — and drawn as pills only for short choices (R-113, R-114; `docs/section-authoring.md` § 2)
**And** the category's responsive collapse behaviour follows its **structural archetypes** at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A28 Comments - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A28-<n> <Name>.dc.html` — and the category's `A28-0 Category Proof.dc.html` tokenisation proof, stress frame and roster
**And** *(given an owner by Story 7.11's Create, 2026-10-14 — **DW-356**)* Ghost's comments box follows a light/dark change made after it loads — a visitor's `mode-toggle` choice or a device switch — because it re-reads its colour only when its own parent's `class` or `style` changes (comments-ui, read in source): the block's parent is nudged after a mode change and computes its text colour as `rgb()`; no A28 design passes `mode=` (R-34, FR-Q5)

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A28). · **Frame:** `A28-<n> <Name>.dc.html` · `A28-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

#### Story 10.94: A28 — designs #2, #6 and #7

As a user choosing how this part of my site looks,
I want the next designs in this category,
So that I can choose more widely within Comments on my own site.

**Acceptance Criteria:**

**Given** the shared content model and stylesheet delivered by this category's first story
**When** this story lands
**Then** designs #2 Split Head · #6 Rail · #7 Disclosure are built **against that same model**, each with its own per-design control schema *(#2 Split Head trades places with the owner's pick #5 Boxed, which the first story builds (R-212))*
**And** all of them are **Pro**, because `[Free]` is exactly the two designs the owner picked for the category (R-17 as amended, **R-212**) and nothing else, and both shipped in its first story
**And** each design's collapse behaviour follows its archetype at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A28 Comments - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A28-<n> <Name>.dc.html` — and the category's `A28-0 Category Proof.dc.html` tokenisation proof, stress frame and roster

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A28). · **Frame:** `A28-<n> <Name>.dc.html` · `A28-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

#### Story 10.95: A28 — designs #8–10 (owner gate)

As a user choosing how this part of my site looks,
I want the next designs in this category,
So that I can choose more widely within Comments on my own site.

**Acceptance Criteria:**

**Given** the shared content model and stylesheet delivered by this category's first story
**When** this story lands
**Then** designs #8 Prompt · #9 Big Count · #10 Slim are built **against that same model**, each with its own per-design control schema
**And** all of them are **Pro**, because `[Free]` is exactly the two designs the owner picked for the category (R-17 as amended, **R-212**) and nothing else, and both shipped in its first story
**And** each design's collapse behaviour follows its archetype at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A28 Comments - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A28-<n> <Name>.dc.html` — and the category's `A28-0 Category Proof.dc.html` tokenisation proof, stress frame and roster
**And** #10 Slim's Background role is R-103's no-value lock — `universals.bg` `values: []` with its sentence and no `data-bg` on its root — never the frame's 'None' and never locked at Base (DW-105).
**And** **this story carries the category's owner gate** (§4). §4's automated sheet is green across **every
design in the category**: the category deployed to a real Ghost target and rendered live; NFR-6(c3)'s
canvas-vs-real-Ghost comparison green for every design under its stated exclusions; the NFR-5 accessibility scan
green on every design; compile CI and the FR-J17 quality gate green; the NFR-6(a) render matrix green across
device widths, colour modes and Style Packs; and FR-D17's preservation check green across the category's **full
design ring** — cycle it with `[` and `]` and confirm no content prop **and no control value** is lost
**And** **then the owner, by hand, as a user**: composes a page from the category's designs, deploys it with the
product's own deploy button, views it on the live Ghost site, exercises the controls, confirms the rendered
result changes as designed, and approves
**And** **the member-state pass** (**R-222**): before approving, he looks at every members-aware design in the category as **Logged out user**, **Free member** and **Paid member** through View as (FR-D16)
**And** **the automated sheet is a precondition for the owner's review, never a substitute for it — and his
review is never a substitute for the sheet**
**And** **the next category does not begin until this gate passes.**

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A28). · **Frame:** `A28-<n> <Name>.dc.html` · `A28-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

### A29 · Archive Headers — 14 designs, 4 stories

*Per-design specs: `A29 Archive Headers - Spec.md` in the export. Frames: `A29-<n> <Name>.dc.html` and `A29-0 Category Proof.dc.html`. The category's story run opens only once `python3 tools/inventory-gen.py --check` prints "current" for it.*

#### Story 10.96: A29 — the content model, the stylesheet and designs #1, #3, #4 and #8

As a user choosing how this part of my site looks,
I want this category to exist with its first designs,
So that I can start using Archive Headers on my own site.

**Acceptance Criteria:**

**Given** the category's per-design spec `A29 Archive Headers - Spec.md`, which exists today
**When** this story lands
**Then** the category's **shared content model** is authored once — the `contentSchema` union every design in A29 remaps against — and it is the domain FR-D19's park-and-restore rule operates over
**And** the category's **stylesheet** is authored as plain CSS consuming Style Pack custom properties only, outside the app's build pipeline and excluded from Tailwind
**And** designs #1 Centred · #3 Contrast Band · #4 Panel · #8 Bar are built against that model — **the category's two [Free] designs, the owner's picks (#1 and #8), plus two Pro designs (#3 and #4)** (owner, 2026-09-04; **R-212**, 2026-09-28), so a Free user has something placeable in this category from its very first story — #8 Bar trades places with #2 Split Head, which Story 10.97 builds (R-212)
**And** each carries its **own per-design control schema**, every control in the accordion its role names — read from `packages/library/control-groups.json` — and drawn as pills only for short choices (R-113, R-114; `docs/section-authoring.md` § 2)
**And** the category's responsive collapse behaviour follows its **structural archetypes** at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A29 Archive Headers - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A29-<n> <Name>.dc.html` — and the category's `A29-0 Category Proof.dc.html` tokenisation proof, stress frame and roster

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A29). · **Frame:** `A29-<n> <Name>.dc.html` · `A29-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

#### Story 10.97: A29 — designs #2, #5, #6 and #7

As a user choosing how this part of my site looks,
I want the next designs in this category,
So that I can choose more widely within Archive Headers on my own site.

**Acceptance Criteria:**

**Given** the shared content model and stylesheet delivered by this category's first story
**When** this story lands
**Then** designs #2 Split Head · #5 Full Bleed · #6 Image Split · #7 Rail are built **against that same model**, each with its own per-design control schema *(#2 Split Head trades places with the owner's pick #8 Bar, which the first story builds (R-212))*
**And** all of them are **Pro**, because `[Free]` is exactly the two designs the owner picked for the category (R-17 as amended, **R-212**) and nothing else, and both shipped in its first story
**And** each design's collapse behaviour follows its archetype at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A29 Archive Headers - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A29-<n> <Name>.dc.html` — and the category's `A29-0 Category Proof.dc.html` tokenisation proof, stress frame and roster

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A29). · **Frame:** `A29-<n> <Name>.dc.html` · `A29-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

#### Story 10.98: A29 — designs #9–11

As a user choosing how this part of my site looks,
I want the next designs in this category,
So that I can choose more widely within Archive Headers on my own site.

**Acceptance Criteria:**

**Given** the shared content model and stylesheet delivered by this category's first story
**When** this story lands
**Then** designs #9 Big Type · #10 Boxed · #11 Filter are built **against that same model**, each with its own per-design control schema
**And** all of them are **Pro**, because `[Free]` is exactly the two designs the owner picked for the category (R-17 as amended, **R-212**) and nothing else, and both shipped in its first story
**And** each design's collapse behaviour follows its archetype at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A29 Archive Headers - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A29-<n> <Name>.dc.html` — and the category's `A29-0 Category Proof.dc.html` tokenisation proof, stress frame and roster

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A29). · **Frame:** `A29-<n> <Name>.dc.html` · `A29-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

#### Story 10.99: A29 — designs #12–14 (owner gate)

As a user choosing how this part of my site looks,
I want the next designs in this category,
So that I can choose more widely within Archive Headers on my own site.

**Acceptance Criteria:**

**Given** the shared content model and stylesheet delivered by this category's first story
**When** this story lands
**Then** designs #12 Portrait · #13 Index · #14 Sticky are built **against that same model**, each with its own per-design control schema
**And** all of them are **Pro**, because `[Free]` is exactly the two designs the owner picked for the category (R-17 as amended, **R-212**) and nothing else, and both shipped in its first story
**And** each design's collapse behaviour follows its archetype at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A29 Archive Headers - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A29-<n> <Name>.dc.html` — and the category's `A29-0 Category Proof.dc.html` tokenisation proof, stress frame and roster
**And** **this story carries the category's owner gate** (§4). §4's automated sheet is green across **every
design in the category**: the category deployed to a real Ghost target and rendered live; NFR-6(c3)'s
canvas-vs-real-Ghost comparison green for every design under its stated exclusions; the NFR-5 accessibility scan
green on every design; compile CI and the FR-J17 quality gate green; the NFR-6(a) render matrix green across
device widths, colour modes and Style Packs; and FR-D17's preservation check green across the category's **full
design ring** — cycle it with `[` and `]` and confirm no content prop **and no control value** is lost
**And** **then the owner, by hand, as a user**: composes a page from the category's designs, deploys it with the
product's own deploy button, views it on the live Ghost site, exercises the controls, confirms the rendered
result changes as designed, and approves
**And** **the member-state pass** (**R-222**): before approving, he looks at every members-aware design in the category as **Logged out user**, **Free member** and **Paid member** through View as (FR-D16)
**And** **the automated sheet is a precondition for the owner's review, never a substitute for it — and his
review is never a substitute for the sheet**
**And** **the next category does not begin until this gate passes.**

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A29). · **Frame:** `A29-<n> <Name>.dc.html` · `A29-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

### A30 · Members Pages — 13 designs, 4 stories

*Per-design specs: `A30 Members Pages - Spec.md` in the export. Frames: `A30-<n> <Name>.dc.html` and `A30-0 Category Proof.dc.html`. The category's story run opens only once `python3 tools/inventory-gen.py --check` prints "current" for it.*

#### Story 10.100: A30 — the content model, the stylesheet and designs #1, #3, #4 and #10

As a user choosing how this part of my site looks,
I want this category to exist with its first designs,
So that I can start using Members Pages on my own site.

**Acceptance Criteria:**

**Given** the category's per-design spec `A30 Members Pages - Spec.md`, which exists today
**When** this story lands
**Then** the category's **shared content model** is authored once — the `contentSchema` union every design in A30 remaps against — and it is the domain FR-D19's park-and-restore rule operates over
**And** the category's **stylesheet** is authored as plain CSS consuming Style Pack custom properties only, outside the app's build pipeline and excluded from Tailwind
**And** designs #1 Centred · #3 Card · #4 Panel · #10 Boxed are built against that model — **the category's two [Free] designs, the owner's picks (#1 and #10), plus two Pro designs (#3 and #4)** (owner, 2026-09-04; **R-212**, 2026-09-28), so a Free user has something placeable in this category from its very first story — #10 Boxed trades places with #2 Split Pitch, which Story 10.102 builds (R-212)
**And** each carries its **own per-design control schema**, every control in the accordion its role names — read from `packages/library/control-groups.json` — and drawn as pills only for short choices (R-113, R-114; `docs/section-authoring.md` § 2)
**And** the category's responsive collapse behaviour follows its **structural archetypes** at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A30 Members Pages - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A30-<n> <Name>.dc.html` — and the category's `A30-0 Category Proof.dc.html` tokenisation proof, stress frame and roster
**And** *(moved from Story 7.3 by its Question 3, owner, 2026-10-06, word for word)* the owner's test includes the hand test of **D5f's warning** — the yellow ask Story 7.3 built, before the last section leaves Signup, Signin or Member home, which cannot appear on the live site until a Members Pages design can be placed there. It runs on the real site after this story's Deploy, on a laptop at full width:

| # | URL | Screen | What to do | Dummy data | What you should see |
|---|-----|--------|------------|------------|---------------------|
| 1 | `https://app.inflozo.com/` | Projects | Open your test project. | — | The editor, on Home. |
| 2 | `https://app.inflozo.com/projects/<id>` | Editor, Template switcher | Open the Template switcher and choose **Signup**. | — | The Signup page, marked Empty. |
| 3 | `https://app.inflozo.com/projects/<id>/custom-signup` | Editor, Section Picker | Press **⌘K**, choose a Members Pages design, and place it. | — | The design sits on the Signup page, and Layers lists it. |
| 4 | the same page | Editor | Click the section, then press **Delete**. | — | A yellow warning: "Delete the last section from Signup?". It says the template stops shipping and names `custom-signup.hbs`. **Keep it** is highlighted, beside a gold **Delete section**. |
| 5 | the same page | the warning | Press **Keep it**. | — | The warning closes, and the section is still there. |
| 6 | the same page | Editor | Press **Delete** again, then **Delete section**. | — | The section is gone, the switcher shows Signup as Empty, and the page says "… removed". |
| 7 | the same page | Editor | Press **⌘Z**. | — | The section is back, with no warning. |
| 8 | the same page | Editor | Place a second section, then delete one of the two. | — | No warning: one section is still there. |
| 9 | `https://app.inflozo.com/projects/<id>/post` | Editor, Post | Delete every section on Post, one by one. | — | No warning. Post goes back to its standard recipe, marked Auto-generated. |

**And** *(from Story 7.34's Review, 2026-12-08)* **the membership pages join the comparison with a real Ghost**: a page on T1 that wears each of `custom-signup.hbs`,
`custom-signin.hbs` and `custom-member-home.hbs`, its row `pagesAt`'s in `tools/fidelity/cases.mjs`; until it is there, every A30 design FAILS
`pnpm fidelity`, every night it is tonight's

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A30). · **Frame:** `A30-<n> <Name>.dc.html` · `A30-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

#### Story 10.101: A30 — designs #5–7

As a user choosing how this part of my site looks,
I want the next designs in this category,
So that I can choose more widely within Members Pages on my own site.

**Acceptance Criteria:**

**Given** the shared content model and stylesheet delivered by this category's first story
**When** this story lands
**Then** designs #5 Contrast Band · #6 Cover · #7 Image Split are built **against that same model**, each with its own per-design control schema
**And** all of them are **Pro**, because `[Free]` is exactly the two designs the owner picked for the category (R-17 as amended, **R-212**) and nothing else, and both shipped in its first story
**And** each design's collapse behaviour follows its archetype at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A30 Members Pages - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A30-<n> <Name>.dc.html` — and the category's `A30-0 Category Proof.dc.html` tokenisation proof, stress frame and roster

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A30). · **Frame:** `A30-<n> <Name>.dc.html` · `A30-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

#### Story 10.102: A30 — designs #2, #8 and #9

As a user choosing how this part of my site looks,
I want the next designs in this category,
So that I can choose more widely within Members Pages on my own site.

**Acceptance Criteria:**

**Given** the shared content model and stylesheet delivered by this category's first story
**When** this story lands
**Then** designs #2 Split Pitch · #8 Tiers · #9 Big Type are built **against that same model**, each with its own per-design control schema *(#2 Split Pitch trades places with the owner's pick #10 Boxed, which the first story builds (R-212))*
**And** all of them are **Pro**, because `[Free]` is exactly the two designs the owner picked for the category (R-17 as amended, **R-212**) and nothing else, and both shipped in its first story
**And** each design's collapse behaviour follows its archetype at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A30 Members Pages - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A30-<n> <Name>.dc.html` — and the category's `A30-0 Category Proof.dc.html` tokenisation proof, stress frame and roster

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A30). · **Frame:** `A30-<n> <Name>.dc.html` · `A30-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

#### Story 10.103: A30 — designs #11–13 (owner gate)

As a user choosing how this part of my site looks,
I want the next designs in this category,
So that I can choose more widely within Members Pages on my own site.

**Acceptance Criteria:**

**Given** the shared content model and stylesheet delivered by this category's first story
**When** this story lands
**Then** designs #11 Rail · #12 Ledger · #13 Steps are built **against that same model**, each with its own per-design control schema
**And** all of them are **Pro**, because `[Free]` is exactly the two designs the owner picked for the category (R-17 as amended, **R-212**) and nothing else, and both shipped in its first story
**And** each design's collapse behaviour follows its archetype at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A30 Members Pages - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A30-<n> <Name>.dc.html` — and the category's `A30-0 Category Proof.dc.html` tokenisation proof, stress frame and roster
**And** **this story carries the category's owner gate** (§4). §4's automated sheet is green across **every
design in the category**: the category deployed to a real Ghost target and rendered live; NFR-6(c3)'s
canvas-vs-real-Ghost comparison green for every design under its stated exclusions; the NFR-5 accessibility scan
green on every design; compile CI and the FR-J17 quality gate green; the NFR-6(a) render matrix green across
device widths, colour modes and Style Packs; and FR-D17's preservation check green across the category's **full
design ring** — cycle it with `[` and `]` and confirm no content prop **and no control value** is lost
**And** **then the owner, by hand, as a user**: composes a page from the category's designs, deploys it with the
product's own deploy button, views it on the live Ghost site, exercises the controls, confirms the rendered
result changes as designed, and approves
**And** **the member-state pass** (**R-222**): before approving, he looks at every members-aware design in the category as **Logged out user**, **Free member** and **Paid member** through View as (FR-D16)
**And** **the automated sheet is a precondition for the owner's review, never a substitute for it — and his
review is never a substitute for the sheet**
**And** **the next category does not begin until this gate passes.**

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A30). · **Frame:** `A30-<n> <Name>.dc.html` · `A30-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

### A31 · Error and Utility — 10 designs, 3 stories

*Per-design specs: `A31 Error and Utility - Spec.md` in the export. Frames: `A31-<n> <Name>.dc.html` and `A31-0 Category Proof.dc.html`. The category's story run opens only once `python3 tools/inventory-gen.py --check` prints "current" for it.*

#### Story 10.104: A31 — the content model, the stylesheet and designs #1–4

As a user choosing how this part of my site looks,
I want this category to exist with its first designs,
So that I can start using Error and Utility on my own site.

**Acceptance Criteria:**

**Given** the category's per-design spec `A31 Error and Utility - Spec.md`, which exists today
**When** this story lands
**Then** the category's **shared content model** is authored once — the `contentSchema` union every design in A31 remaps against — and it is the domain FR-D19's park-and-restore rule operates over
**And** the category's **stylesheet** is authored as plain CSS consuming Style Pack custom properties only, outside the app's build pipeline and excluded from Tailwind
**And** designs #1 Centred · #2 Split Reason · #3 Card · #4 Boxed are built against that model — **the category's two [Free] designs, the owner's picks (#1 and #4), plus two Pro designs (#2 and #3)** (owner, 2026-09-04; **R-212**, 2026-09-28), so a Free user has something placeable in this category from its very first story
**And** each carries its **own per-design control schema**, every control in the accordion its role names — read from `packages/library/control-groups.json` — and drawn as pills only for short choices (R-113, R-114; `docs/section-authoring.md` § 2)
**And** the category's responsive collapse behaviour follows its **structural archetypes** at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A31 Error and Utility - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A31-<n> <Name>.dc.html` — and the category's `A31-0 Category Proof.dc.html` tokenisation proof, stress frame and roster
**And** the Private canvas becomes reachable: the Admin settings snapshot records Ghost's `is_private` (read in source or on T1/T3 first), the switcher offers Private only for a linked site that reports it, and a refused `/private` still answers the app's 404 synchronously (DW-192).
**And** *(from Story 7.34's Review, 2026-12-08)* **this category joins the comparison with a real Ghost**: `error.hbs` has its row in `tools/fidelity/cases.mjs`; `private.hbs`, and the
utility pages' `custom-{name}.hbs` outside `pnpm fidelity routes`, have none, so until `pagesAt` gives them one #8 and #9 (Story 10.106) FAIL every night they
are tonight's. A private site is a setting of T1's, so how `private.hbs` is compared is asked of the owner

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A31). · **Frame:** `A31-<n> <Name>.dc.html` · `A31-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

#### Story 10.105: A31 — designs #5–7

As a user choosing how this part of my site looks,
I want the next designs in this category,
So that I can choose more widely within Error and Utility on my own site.

**Acceptance Criteria:**

**Given** the shared content model and stylesheet delivered by this category's first story
**When** this story lands
**Then** designs #5 Panel · #6 Contrast Band · #7 Cover are built **against that same model**, each with its own per-design control schema
**And** all of them are **Pro**, because `[Free]` is exactly the two designs the owner picked for the category (R-17 as amended, **R-212**) and nothing else, and both shipped in its first story
**And** each design's collapse behaviour follows its archetype at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A31 Error and Utility - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A31-<n> <Name>.dc.html` — and the category's `A31-0 Category Proof.dc.html` tokenisation proof, stress frame and roster

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A31). · **Frame:** `A31-<n> <Name>.dc.html` · `A31-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

#### Story 10.106: A31 — designs #8–10 (owner gate)

As a user choosing how this part of my site looks,
I want the next designs in this category,
So that I can choose more widely within Error and Utility on my own site.

**Acceptance Criteria:**

**Given** the shared content model and stylesheet delivered by this category's first story
**When** this story lands
**Then** designs #8 Elsewhere · #9 Directory · #10 Display are built **against that same model**, each with its own per-design control schema
**And** all of them are **Pro**, because `[Free]` is exactly the two designs the owner picked for the category (R-17 as amended, **R-212**) and nothing else, and both shipped in its first story
**And** each design's collapse behaviour follows its archetype at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A31 Error and Utility - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A31-<n> <Name>.dc.html` — and the category's `A31-0 Category Proof.dc.html` tokenisation proof, stress frame and roster
**And** **this story carries the category's owner gate** (§4). §4's automated sheet is green across **every
design in the category**: the category deployed to a real Ghost target and rendered live; NFR-6(c3)'s
canvas-vs-real-Ghost comparison green for every design under its stated exclusions; the NFR-5 accessibility scan
green on every design; compile CI and the FR-J17 quality gate green; the NFR-6(a) render matrix green across
device widths, colour modes and Style Packs; and FR-D17's preservation check green across the category's **full
design ring** — cycle it with `[` and `]` and confirm no content prop **and no control value** is lost
**And** **then the owner, by hand, as a user**: composes a page from the category's designs, deploys it with the
product's own deploy button, views it on the live Ghost site, exercises the controls, confirms the rendered
result changes as designed, and approves
**And** **the member-state pass** (**R-222**): before approving, he looks at every members-aware design in the category as **Logged out user**, **Free member** and **Paid member** through View as (FR-D16)
**And** **the automated sheet is a precondition for the owner's review, never a substitute for it — and his
review is never a substitute for the sheet**
**And** **the next category does not begin until this gate passes.**

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A31). · **Frame:** `A31-<n> <Name>.dc.html` · `A31-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

### A32 · Paywall — 12 designs, 3 stories

*Per-design specs: `A32 Paywall - Spec.md` in the export. Frames: `A32-<n> <Name>.dc.html` and `A32-0 Category Proof.dc.html`. The category's story run opens only once `python3 tools/inventory-gen.py --check` prints "current" for it.*

#### Story 10.107: A32 — the content model, the stylesheet and designs #1, #3, #4 and #5

As a user choosing how this part of my site looks,
I want this category to exist with its first designs,
So that I can start using Paywall on my own site.

**Acceptance Criteria:**

**Given** the category's per-design spec `A32 Paywall - Spec.md`, which exists today
**When** this story lands
**Then** the category's **shared content model** is authored once — the `contentSchema` union every design in A32 remaps against — and it is the domain FR-D19's park-and-restore rule operates over
**And** the category's **stylesheet** is authored as plain CSS consuming Style Pack custom properties only, outside the app's build pipeline and excluded from Tailwind
**And** designs #1 Fade · #3 Panel · #4 Contrast Band · #5 Boxed are built against that model — **the category's two [Free] designs, the owner's picks (#1 and #5), plus two Pro designs (#3 and #4)** (owner, 2026-09-04; **R-212**, 2026-09-28), so a Free user has a paywall to choose in this category from its very first story — **chosen, never placed**: A32 is a treatment, selected on the **Paywall editor** Story 5.20 built (Template ▾ → Template surfaces → Paywall) and absent from the Section Picker, Layers, Shuffle and Remix (FR-H6; *Story 5.20, DW-263*) — #5 Boxed trades places with #2 Card, which Story 10.108 builds (R-212)
**And** *(Story 5.20, DW-262)* the Paywall editor gains **A32's own half**: P0·6's gate switcher with the category's declared gates (Free signup · Paid · Upgrade · Named tier), the four per-gate copy sets, the named-tier preview (a Paid member holding the one tier, Ghost 6's preview-member model, `postAccess`), and the owner's call on whether **a way back to Ghost's own box** is a control or ⌘Z alone
**And** *(Story 5.20, DW-264)* a tier's price prints through Ghost's `{{price}}` (smallest currency unit), and its `benefits` repeat — both built by Story 10.14 first, inherited here
**And** *(Story 5.20, DW-265)* A32 is built **without** the spec's "Tiers: From Ghost, all" / "All, including free" option and without greeting a member by name: FR-H6's `type:paid+visibility:public` and R-28 / AD-38 forbid both, and `tiers-unfiltered` and the `@member` refusal hold them at assembly
**And** each carries its **own per-design control schema**, every control in the accordion its role names — read from `packages/library/control-groups.json` — and drawn as pills only for short choices (R-113, R-114; `docs/section-authoring.md` § 2)
**And** the category's responsive collapse behaviour follows its **structural archetypes** at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A32 Paywall - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A32-<n> <Name>.dc.html` — and the category's `A32-0 Category Proof.dc.html` tokenisation proof, stress frame and roster

**And** *(given an owner by Story 7.27b's Review, 2026-11-30)* a stored paywall design id the app does not hold (a rollback past
one of these designs) opens as the nearest paywall design with FR-J14's note, as a placed section does: `resolveDoc` ranks
`paywallRing`'s designs for the Paywall canvas's key instead of skipping the non-placeable id, tested with the stand-ins (DW-415)
**And** *(from Story 7.34, 2026-12-08)* **the paywall joins the comparison with a real Ghost**: a members-only post on T1, as each visitor meets it. The row is `pagesAt`'s in `tools/fidelity/cases.mjs`; until it is there, every
design that targets the file FAILS

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A32). · **Frame:** `A32-<n> <Name>.dc.html` · `A32-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

#### Story 10.108: A32 — designs #2, #6, #7 and #8

As a user choosing how this part of my site looks,
I want the next designs in this category,
So that I can choose more widely within Paywall on my own site.

**Acceptance Criteria:**

**Given** the shared content model and stylesheet delivered by this category's first story
**When** this story lands
**Then** designs #2 Card · #6 Split Pitch · #7 Tiers · #8 Ledger are built **against that same model**, each with its own per-design control schema *(#2 Card trades places with the owner's pick #5 Boxed, which the first story builds (R-212))*
**And** all of them are **Pro**, because `[Free]` is exactly the two designs the owner picked for the category (R-17 as amended, **R-212**) and nothing else, and both shipped in its first story
**And** each design's collapse behaviour follows its archetype at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A32 Paywall - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A32-<n> <Name>.dc.html` — and the category's `A32-0 Category Proof.dc.html` tokenisation proof, stress frame and roster

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A32). · **Frame:** `A32-<n> <Name>.dc.html` · `A32-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

#### Story 10.109: A32 — designs #9–12 (owner gate)

As a user choosing how this part of my site looks,
I want the next designs in this category,
So that I can choose more widely within Paywall on my own site.

**Acceptance Criteria:**

**Given** the shared content model and stylesheet delivered by this category's first story
**When** this story lands
**Then** designs #9 Big Type · #10 Cover · #11 Sticky Bar · #12 Meter are built **against that same model**, each with its own per-design control schema
**And** all of them are **Pro**, because `[Free]` is exactly the two designs the owner picked for the category (R-17 as amended, **R-212**) and nothing else, and both shipped in its first story
**And** each design's collapse behaviour follows its archetype at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A32 Paywall - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A32-<n> <Name>.dc.html` — and the category's `A32-0 Category Proof.dc.html` tokenisation proof, stress frame and roster
**And** **this story carries the category's owner gate** (§4). §4's automated sheet is green across **every
design in the category**: the category deployed to a real Ghost target and rendered live; NFR-6(c3)'s
canvas-vs-real-Ghost comparison green for every design under its stated exclusions; the NFR-5 accessibility scan
green on every design; compile CI and the FR-J17 quality gate green; the NFR-6(a) render matrix green across
device widths, colour modes and Style Packs; and FR-D17's preservation check green across the category's **full
design ring** — cycle it with `[` and `]` and confirm no content prop **and no control value** is lost
**And** **then the owner, by hand, as a user**: composes a page from the category's designs, deploys it with the
product's own deploy button, views it on the live Ghost site, exercises the controls, confirms the rendered
result changes as designed, and approves
**And** **the member-state pass** (**R-222**): before approving, he looks at every members-aware design in the category as **Logged out user**, **Free member** and **Paid member** through View as (FR-D16)
**And** *(Story 5.20, DW-263 — this category is a treatment, so the two sentences above read differently for it)*: the
ring is cycled on the **Paywall editor**, with ◀ ▶ in its panel and `[` `]` on its selected box, never on a page; and
the owner **chooses** a paywall there — he places none — views a members-only post on the live Ghost site as each of
View as's three visitors, and confirms the cut and the chosen box
**And** **the automated sheet is a precondition for the owner's review, never a substitute for it — and his
review is never a substitute for the sheet**
**And** **the next category does not begin until this gate passes.**

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A32). · **Frame:** `A32-<n> <Name>.dc.html` · `A32-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

### A33 · Koenig Card Treatments — 6 designs, 2 stories

*Per-design specs: `A33 Koenig Card Treatments - Spec.md` in the export. Frames: `A33-<n> <Name>.dc.html` and `A33-0 Category Proof.dc.html`. The category's story run opens only once `python3 tools/inventory-gen.py --check` prints "current" for it.*

#### Story 10.110: A33 — the content model, the stylesheet and designs #1–4

As a user choosing how this part of my site looks,
I want this category to exist with its first designs,
So that I can start using Koenig Card Treatments on my own site.

**Acceptance Criteria:**

**Given** the category's per-design spec `A33 Koenig Card Treatments - Spec.md`, which exists today
**When** this story lands
**Then** the category's **shared content model** is authored once — the `contentSchema` union every design in A33 remaps against — and it is the domain FR-D19's park-and-restore rule operates over
**And** the category's **stylesheet** is authored as plain CSS consuming Style Pack custom properties only, outside the app's build pipeline and excluded from Tailwind
**And** designs #1 Plain · #2 Card · #3 Panel · #4 Wide are built against that model — **the category's two [Free] designs, the owner's picks (#1 and #4), plus two Pro designs (#2 and #3)** (owner, 2026-09-04; **R-212**, 2026-09-28), so a Free user has something placeable in this category from its very first story
**And** each carries its **own per-design control schema**, every control in the accordion its role names — read from `packages/library/control-groups.json` — and drawn as pills only for short choices (R-113, R-114; `docs/section-authoring.md` § 2)
**And** the category's responsive collapse behaviour follows its **structural archetypes** at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A33 Koenig Card Treatments - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A33-<n> <Name>.dc.html` — and the category's `A33-0 Category Proof.dc.html` tokenisation proof, stress frame and roster
**And** *(from Story 7.13's Create, 2026-10-15, R-118 — word for word)* **the surface matches S14b**: the Editor cards
screen's **Treatment** dropdown above its Card dropdown, the six A33 whole-set styles one active per project, the
treatment's own controls in the sidebar while no card's panel is open, the read-only **"From the {treatment} treatment"**
block (plane · space around · corners) in every card's panel (`S14 Editor Cards.dc.html` S14e), and **a card override
that a new treatment claims is dropped with a one-line notice in the panel — never silently kept and outvoted**
**And** *(from Story 7.13's Create, 2026-10-15 — word for word)* **the HTML card emits no wrapper element** so it cannot
be a target of the **Rules** values
**And** *(from Story 7.34, 2026-12-08)* **the cards join the comparison with a real Ghost**, through T1's style-guide page (NFR-6(c3)): its row is `pagesAt`'s in `tools/fidelity/cases.mjs`. **A card stands inside the post body, which the
comparison leaves out (`.gh-content`)**, so on an ordinary post the lane would pass a treatment with nothing of it compared; on the style-guide
page the body must be compared *(restated by Story 7.34's Review, 2026-12-08)*

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A33). · **Frame:** `A33-<n> <Name>.dc.html` · `A33-0 Category Proof.dc.html` · `S14 Editor Cards.dc.html` S14b. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

#### Story 10.111: A33 — designs #5–6 (owner gate)

As a user choosing how this part of my site looks,
I want the next designs in this category,
So that I can choose more widely within Koenig Card Treatments on my own site.

**Acceptance Criteria:**

**Given** the shared content model and stylesheet delivered by this category's first story
**When** this story lands
**Then** designs #5 Full Bleed · #6 Contrast Band are built **against that same model**, each with its own per-design control schema
**And** all of them are **Pro**, because `[Free]` is exactly the two designs the owner picked for the category (R-17 as amended, **R-212**) and nothing else, and both shipped in its first story
**And** each design's collapse behaviour follows its archetype at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A33 Koenig Card Treatments - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A33-<n> <Name>.dc.html` — and the category's `A33-0 Category Proof.dc.html` tokenisation proof, stress frame and roster
**And** *(from Story 7.13's Create, 2026-10-15 — word for word)* **those same three** — `header_v2`, `signup` and `cta`,
whose colours the post author sets inline — **are excluded from a Contrast Band's inversion**: a band's plane may run
behind them but their surfaces stay the author's; and **the HTML card emits no wrapper element** so it cannot be a target
of the **Contrast Band** values
**And** **this story carries the category's owner gate** (§4). §4's automated sheet is green across **every
design in the category**: the category deployed to a real Ghost target and rendered live; NFR-6(c3)'s
canvas-vs-real-Ghost comparison green for every design under its stated exclusions; the NFR-5 accessibility scan
green on every design; compile CI and the FR-J17 quality gate green; the NFR-6(a) render matrix green across
device widths, colour modes and Style Packs; and FR-D17's preservation check green across the category's **full
design ring** — cycle it with `[` and `]` and confirm no content prop **and no control value** is lost
**And** **then the owner, by hand, as a user**: composes a page from the category's designs, deploys it with the
product's own deploy button, views it on the live Ghost site, exercises the controls, confirms the rendered
result changes as designed, and approves
**And** **the member-state pass** (**R-222**): before approving, he looks at every members-aware design in the category as **Logged out user**, **Free member** and **Paid member** through View as (FR-D16)
**And** **the automated sheet is a precondition for the owner's review, never a substitute for it — and his
review is never a substitute for the sheet**
**And** **the next category does not begin until this gate passes.**

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A33). · **Frame:** `A33-<n> <Name>.dc.html` · `A33-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

### A34 · Pagination Styles — 10 designs, 3 stories

*Per-design specs: `A34 Pagination Styles - Spec.md` in the export. Frames: `A34-<n> <Name>.dc.html` and `A34-0 Category Proof.dc.html`. The category's story run opens only once `python3 tools/inventory-gen.py --check` prints "current" for it.*

#### Story 10.112: A34 — the content model, the stylesheet and designs #2, #3, #4 and #9

As a user choosing how this part of my site looks,
I want this category to exist with its first designs,
So that I can start using Pagination Styles on my own site.

**Acceptance Criteria:**

**Given** the category's per-design spec `A34 Pagination Styles - Spec.md`, which exists today, and A17's owner gate
(Story 10.58) passed — **this story runs straight after it, before A18** (R-196), so the main feed's page links are
missing only while A17's own stories are built
**When** this story lands
**Then** the category's **shared content model** is authored once — the `contentSchema` union every design in A34 remaps against — and it is the domain FR-D19's park-and-restore rule operates over
**And** the category's **stylesheet** is authored as plain CSS consuming Style Pack custom properties only, outside the app's build pipeline and excluded from Tailwind
**And** designs #2 Prev and Next · #3 Bar · #4 Pill · #9 Cards are built against that model — **the category's two [Free] designs, the owner's picks (#2 and #9), plus two Pro designs (#3 and #4)** (owner, 2026-09-04; **R-212**, 2026-09-28), so a Free user has something placeable in this category from its very first story — #9 Cards trades places with #1 Numbers, which Story 10.114 builds (R-212)
**And** *(moved word for word from Story 5.19 by **R-195**)* the main feed **alone** exposes **Pagination style:
Numbered / Load More / Infinite scroll**, and the Pagination control above D5d's **Preview page** row applies to page
2's copy of the main feed as its own section (Story 5.16, R-179)
**And** that control is built here, with its first designs: a select on the designated main feed's panel whose values
are A34's designs (A34's reconciliation, note 1); ONE project-level value, `project_treatments.pagination_design_id`
(AD-27 (a0)), rendered attached beneath the main feed on both emitters; and the same value Theme Settings offers where
no feed is placed (FR-Q9, Story 7.14)
**And** *(from Story 7.14's Create, 2026-10-16, R-118, R-195 — word for word)* Theme Settings' pagination half is built
here, with the frame `D6 Theme Settings Completed.dc.html` D6a: "the non-placeable treatments — Koenig card styling and
pagination styling — are **selectable there**"; "a template with no feed still carries a pagination treatment for when
one is added"; "**emission never depends on a host section existing**, and the selection **survives that section's
removal**"; "its pagination half offers A34's designs from the day they exist — Story 10.112 builds the Pagination style
this surface shares (R-195) — and until then draws no pagination row (R-118)"; and `partials/pagination.hbs` — "a
pagination treatment's override of Ghost's own partial — only when one is chosen" (`prd.md`'s file tree)
**And** before it is built, the owner rules the two choices still open on it: which **[Free]** design an untouched
template's pager is (DW-232 — the Synthesis Defaults name #1 Numbers, which R-212 makes Pro, and A34's [Free] pair is
the owner's #2 and #9), and which list names the select's values (DW-233 — FR-H2's three words, D5c's None ·
Older/Newer · Numbers, A17's four, or the designs themselves)
**And** each carries its **own per-design control schema**, every control in the accordion its role names — read from `packages/library/control-groups.json` — and drawn as pills only for short choices (R-113, R-114; `docs/section-authoring.md` § 2)
**And** the category's responsive collapse behaviour follows its **structural archetypes** at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A34 Pagination Styles - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A34-<n> <Name>.dc.html` — and the category's `A34-0 Category Proof.dc.html` tokenisation proof, stress frame and roster
**And** the Pagination style select above is DW-151's half of that entry (R-195); the per-value greying it also names is Story 10.54's (DW-151).

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A34). · **Frame:** `A34-<n> <Name>.dc.html` · `A34-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

#### Story 10.113: A34 — designs #5–7

As a user choosing how this part of my site looks,
I want the next designs in this category,
So that I can choose more widely within Pagination Styles on my own site.

**Acceptance Criteria:**

**Given** the shared content model and stylesheet delivered by this category's first story — which ran straight after
A17's owner gate (R-196) — and A33's owner gate passed: this story is back in inventory order
**When** this story lands
**Then** designs #5 Counter · #6 Load More · #7 Endless are built **against that same model**, each with its own per-design control schema
**And** all of them are **Pro**, because `[Free]` is exactly the two designs the owner picked for the category (R-17 as amended, **R-212**) and nothing else, and both shipped in its first story
**And** each design's collapse behaviour follows its archetype at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A34 Pagination Styles - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A34-<n> <Name>.dc.html` — and the category's `A34-0 Category Proof.dc.html` tokenisation proof, stress frame and roster

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A34). · **Frame:** `A34-<n> <Name>.dc.html` · `A34-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

#### Story 10.114: A34 — designs #1, #8 and #10 (owner gate)

As a user choosing how this part of my site looks,
I want the next designs in this category,
So that I can choose more widely within Pagination Styles on my own site.

**Acceptance Criteria:**

**Given** the shared content model and stylesheet delivered by this category's first story
**When** this story lands
**Then** designs #1 Numbers · #8 Contrast Band · #10 Slim are built **against that same model**, each with its own per-design control schema *(#1 Numbers trades places with the owner's pick #9 Cards, which the first story builds (R-212))*
**And** all of them are **Pro**, because `[Free]` is exactly the two designs the owner picked for the category (R-17 as amended, **R-212**) and nothing else, and both shipped in its first story
**And** each design's collapse behaviour follows its archetype at 1440 / 834 / 390, with no horizontal overflow
**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line in `A34 Pagination Styles - Spec.md` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` (research §7) — are **authored beside them in this story**, never deferred to a module project, and **the story is not done while a declared module is missing its no-JS degradation statement**
**And** every design is **token-driven only**, **functional with JavaScript disabled** — the server-rendered state is the real one — and passes **WCAG 2.1 AA**
**And** each design declares a **structural descriptor tuple** whose first five slots are closed vocabularies, and **no two designs in this category share one**, asserted by `tools/tuple-check.py`
**And** each design declares its `bindingContext`, `compileTarget`, `ghostCompat`, `darkCapabilities` and `previewSeed`, and `compileTarget` is a **refusal, not a hint**
**And** each renders in the NFR-6(a) matrix, compiles into a sample theme passing gscan, holds a screenshot baseline, and passes the FR-G8 Baseline checks in **both CSS and JS**
**And** each design **matches its frame** — `A34-<n> <Name>.dc.html` — and the category's `A34-0 Category Proof.dc.html` tokenisation proof, stress frame and roster
**And** #1 Numbers is built in R-109's indicator form — 'Newer posts · 5 / 11 · Older posts' — from a frame redrawn in the Claude Design project before this story opens (DW-149).
**And** **this story carries the category's owner gate** (§4). §4's automated sheet is green across **every
design in the category**: the category deployed to a real Ghost target and rendered live; NFR-6(c3)'s
canvas-vs-real-Ghost comparison green for every design under its stated exclusions; the NFR-5 accessibility scan
green on every design; compile CI and the FR-J17 quality gate green; the NFR-6(a) render matrix green across
device widths, colour modes and Style Packs; and FR-D17's preservation check green across the category's **full
design ring** — cycle it with `[` and `]` and confirm no content prop **and no control value** is lost
**And** **then the owner, by hand, as a user**: composes a page from the category's designs, deploys it with the
product's own deploy button, views it on the live Ghost site, exercises the controls, confirms the rendered
result changes as designed, and approves
**And** **the member-state pass** (**R-222**): before approving, he looks at every members-aware design in the category as **Logged out user**, **Free member** and **Paid member** through View as (FR-D16)
**And** **the automated sheet is a precondition for the owner's review, never a substitute for it — and his
review is never a substitute for the sheet**
**And** **the next category does not begin until this gate passes.**

**FRs:** FR-G1, FR-G4, FR-G5, FR-G6 (for A34). · **Frame:** `A34-<n> <Name>.dc.html` · `A34-0 Category Proof.dc.html`. · **Owner test:** yes. · **Verification:** deployed and rendered on T1 and T3 (R-82).

**The Gated Library Pipeline — 114 stories across 30 categories, 421 designs.** Counts derived from `tools/export-roster.py`, never restated.

*Exit:* **every** category in the epic has passed its own owner gate. There is no epic-level shortcut — the epic
exits when its last category does, and **a category that has not passed cannot be carried forward as a known
gap**.

---

## Epic 11: Starters

A user starts from a finished site rather than an empty canvas: ten complete pre-wired projects, two of them
Free end to end.

> **One story per starter.** A starter is a whole pre-wired project — Home, Post, Page, Tag, Author and 404 all
> designed, a pack chosen and sample content mapped — so each is its own build session and its own owner test.

### Story 11.1: The Free-tier floor, verified across the whole library

As a Free user,
I want something I can actually put on every canvas I can reach,
So that "Free" is a usable plan rather than a tour.

**Acceptance Criteria:**

**Given** the finished library
**When** the Free floor is verified
**Then** **every category ships at least 2 Free-tier designs, and `[Free]` is exactly the two the owner picked
for each category and nothing else** (R-17 as amended, **R-212**) — so the total is two per category and is **derived, never restated**
**And** where a category's designs split across `compileTarget`s or `bindingContext`s, **the Free options are
distributed across those contexts rather than clustered in one**
**And** the floor is **guaranteed for every context reachable from the seven synthesizable templates and for
`private.hbs`**
**And** it is **explicitly not guaranteed** for contexts a user reaches only by opting into an optional surface —
custom page templates created in the Routes Manager, and A30's member-home surface — where a Free user may find
only Pro options
**And** that is exactly why the exit sheet must offer **"remove the section" alongside "swap to a Free design"**,
because there is not always something to swap to
**And** each category's `[Free]` marker is read **from its own roster**, never mapped positionally onto a roster
that has since lost or gained a design
**And** verification runs over the whole library, not a sample.

**FRs:** FR-G2. · **Owner test:** none (a verification pass). · **Verification:** `tools/inventory-gen.py --check`
and `tools/export-roster.py` over the finished library.

### Story 11.2: The starter chooser

As a new user,
I want to see each starter as a whole page before I pick one,
So that I choose a site rather than a thumbnail.

**Acceptance Criteria:**

**Given** the starter chooser
**When** I browse it
**Then** each starter shows a **full-page scrollable preview with a light/dark toggle, before creation**
**And** all ten are listed, filterable, with a **"Start empty" escape**
**And** **starters are seeds**: after creation the project is an ordinary project **with no linkage back**
**And** the chooser is reachable from First Run and from the New Project Sheet — one flow, two entry points — and `STARTER_DOOR.reason` is deleted and the door's 'Ten' is derived from the roster the chooser draws (DW-88)
**And** the surface matches B23a, whose roster is Appendix E's since 2026-09-04.
**And** before the chooser is built, every starter's composition in Appendix E is re-read against `tools/export-roster.py`, and each design the 2026-09-04 merge renamed, and each one the owner's Free picks made Pro (R-212: Quiet's A25 #1 Measured), gets the owner's pick of successor — Quiet's and Ledger's among [Free] designs (FR-O4) (DW-157).

**FRs:** FR-O2, FR-O3. · **Frame:** `B Missing Surfaces.dc.html` B23a. · **Owner test:** yes.

### The ten starters — one story each, 11.3 to 11.12

Each starter is a **complete pre-wired project**: Home, Post, Page, Tag, Author and 404 all designed, its Style
Pack pre-selected, Orbit Weekly mapped. Each is its own build session and its own owner test, and each carries
the same shape of acceptance criteria against its own composition.

#### Story 11.3: Aurora — newsletter-first personal brand

As a new user whose site is a newsletter-first personal brand,
I want a starter that already looks like one,
So that I begin from a finished site rather than an empty canvas.

**Acceptance Criteria:**

**Given** the finished library
**When** **Aurora** is composed
**Then** all standard templates are designed — Home, Post, Page, Tag, Author and 404 — its Style Pack **Tangerine**
is pre-selected, and Orbit Weekly is mapped onto it
**And** its composition is Signup Hero, Issue Preview, Featured Split, Post List Editorial Rules, big-ask paywall
**And** **it ships no membership template at all — not even an undesigned one** — so Ghost's native Portal serves
those flows, **no `routes.yaml` is emitted**, and its **first deploy needs no step in Ghost Admin beyond the theme
upload itself**: the user is never sent into Ghost's page editor for a page they did not ask for, and **the
confetti moment stays uninterrupted**
**And** it deploys **0 errors / 0 warnings on gscan to all Ghost deploy targets** (T1–T3)
**And** it is a **seed**: after creation the project is an ordinary project with **no linkage back**
**And** its tier and paywall behaviour is accepted on **T1–T3 only**, because Ghost(Pro) Starter has no paid
subscriptions, so T4 can neither create tiers nor gate a post — T4's scope is the Preview-only block path and
nothing else
**And** the owner tests it on a deployed site.

**FRs:** FR-O1. · **Frame:** the starter's canvases are composed from the library's own
frames — `<ID>-<n> <Name>.dc.html` per placed design — and it is previewed through `B Missing Surfaces.dc.html`
B23a. · **Owner test:** yes. · **Verification:** deployed to T1–T3 with a 0/0 gscan result (R-82).

#### Story 11.4: Gazette — magazine

As a new user whose site is a magazine,
I want a starter that already looks like one,
So that I begin from a finished site rather than an empty canvas.

**Acceptance Criteria:**

**Given** the finished library
**When** **Gazette** is composed
**Then** all standard templates are designed — Home, Post, Page, Tag, Author and 404 — its Style Pack **Ink**
is pre-selected, and Orbit Weekly is mapped onto it
**And** its composition is Magazine Cover hero, Magazine Mixed grid, Topic Tabs, masthead authors, serif post templates
**And** **it ships no membership template at all — not even an undesigned one** — so Ghost's native Portal serves
those flows, **no `routes.yaml` is emitted**, and its **first deploy needs no step in Ghost Admin beyond the theme
upload itself**: the user is never sent into Ghost's page editor for a page they did not ask for, and **the
confetti moment stays uninterrupted**
**And** it deploys **0 errors / 0 warnings on gscan to all Ghost deploy targets** (T1–T3)
**And** it is a **seed**: after creation the project is an ordinary project with **no linkage back**
**And** its tier and paywall behaviour is accepted on **T1–T3 only**, because Ghost(Pro) Starter has no paid
subscriptions, so T4 can neither create tiers nor gate a post — T4's scope is the Preview-only block path and
nothing else
**And** the owner tests it on a deployed site.

**FRs:** FR-O1. · **Frame:** the starter's canvases are composed from the library's own
frames — `<ID>-<n> <Name>.dc.html` per placed design — and it is previewed through `B Missing Surfaces.dc.html`
B23a. · **Owner test:** yes. · **Verification:** deployed to T1–T3 with a 0/0 gscan result (R-82).

#### Story 11.5: Signal — tech blog

As a new user whose site is a tech blog,
I want a starter that already looks like one,
So that I begin from a finished site rather than an empty canvas.

**Acceptance Criteria:**

**Given** the finished library
**When** **Signal** is composed
**Then** all standard templates are designed — Home, Post, Page, Tag, Author and 404 — its Style Pack **Orbit**
is pre-selected, and Orbit Weekly is mapped onto it
**And** its composition is Split Editorial hero, Bento grid, TOC-right posts, stats band
**And** **it ships no membership template at all — not even an undesigned one** — so Ghost's native Portal serves
those flows, **no `routes.yaml` is emitted**, and its **first deploy needs no step in Ghost Admin beyond the theme
upload itself**: the user is never sent into Ghost's page editor for a page they did not ask for, and **the
confetti moment stays uninterrupted**
**And** it deploys **0 errors / 0 warnings on gscan to all Ghost deploy targets** (T1–T3)
**And** it is a **seed**: after creation the project is an ordinary project with **no linkage back**
**And** its tier and paywall behaviour is accepted on **T1–T3 only**, because Ghost(Pro) Starter has no paid
subscriptions, so T4 can neither create tiers nor gate a post — T4's scope is the Preview-only block path and
nothing else
**And** the owner tests it on a deployed site.

**FRs:** FR-O1. · **Frame:** the starter's canvases are composed from the library's own
frames — `<ID>-<n> <Name>.dc.html` per placed design — and it is previewed through `B Missing Surfaces.dc.html`
B23a. · **Owner test:** yes. · **Verification:** deployed to T1–T3 with a 0/0 gscan result (R-82).

#### Story 11.6: Foundry — startup blog + marketing home

As a new user whose site is a startup blog + marketing home,
I want a starter that already looks like one,
So that I begin from a finished site rather than an empty canvas.

**Acceptance Criteria:**

**Given** the finished library
**When** **Foundry** is composed
**Then** all standard templates are designed — Home, Post, Page, Tag, Author and 404 — its Style Pack **Slate**
is pre-selected, and Orbit Weekly is mapped onto it
**And** its composition is Center Stage hero, Features Bento, Logo Wall, Pricing Toggle Cards, CTA band
**And** **it ships no membership template at all — not even an undesigned one** — so Ghost's native Portal serves
those flows, **no `routes.yaml` is emitted**, and its **first deploy needs no step in Ghost Admin beyond the theme
upload itself**: the user is never sent into Ghost's page editor for a page they did not ask for, and **the
confetti moment stays uninterrupted**
**And** it deploys **0 errors / 0 warnings on gscan to all Ghost deploy targets** (T1–T3)
**And** it is a **seed**: after creation the project is an ordinary project with **no linkage back**
**And** its tier and paywall behaviour is accepted on **T1–T3 only**, because Ghost(Pro) Starter has no paid
subscriptions, so T4 can neither create tiers nor gate a post — T4's scope is the Preview-only block path and
nothing else
**And** the owner tests it on a deployed site.

**FRs:** FR-O1. · **Frame:** the starter's canvases are composed from the library's own
frames — `<ID>-<n> <Name>.dc.html` per placed design — and it is previewed through `B Missing Surfaces.dc.html`
B23a. · **Owner test:** yes. · **Verification:** deployed to T1–T3 with a 0/0 gscan result (R-82).

#### Story 11.7: Quiet — ultra-minimal writer

As a new user whose site is a ultra-minimal writer,
I want a starter that already looks like one,
So that I begin from a finished site rather than an empty canvas.

**Acceptance Criteria:**

**Given** the finished library
**When** **Quiet** is composed
**Then** all standard templates are designed — Home, Post, Page, Tag, Author and 404 — its Style Pack **Quiet**
is pre-selected, and Orbit Weekly is mapped onto it
**And** its composition is Center Stage hero (A4 #1), Editorial Rules list (A18 #1), Narrow Classic reading (A25 #1 — Pro under R-212's picks; its Free successor is the owner's at Story 11.2, DW-157), Author Bio Card close (A26 #1)
**And** **it ships no membership template at all — not even an undesigned one** — so Ghost's native Portal serves
those flows, **no `routes.yaml` is emitted**, and its **first deploy needs no step in Ghost Admin beyond the theme
upload itself**: the user is never sent into Ghost's page editor for a page they did not ask for, and **the
confetti moment stays uninterrupted**
**And** it deploys **0 errors / 0 warnings on gscan to all Ghost deploy targets** (T1–T3)
**And** it is a **seed**: after creation the project is an ordinary project with **no linkage back**
**And** its tier and paywall behaviour is accepted on **T1–T3 only**, because Ghost(Pro) Starter has no paid
subscriptions, so T4 can neither create tiers nor gate a post — T4's scope is the Preview-only block path and
nothing else
**And** **it is composed exclusively of [Free] designs end to end**, so a Free account can ship it with **zero swaps** — asserted against the roster, not by inspection (FR-O4)
**And** the owner tests it on a deployed site.

**FRs:** FR-O1, FR-O4. · **Frame:** the starter's canvases are composed from the library's own
frames — `<ID>-<n> <Name>.dc.html` per placed design — and it is previewed through `B Missing Surfaces.dc.html`
B23a. · **Owner test:** yes. · **Verification:** deployed to T1–T3 with a 0/0 gscan result (R-82).

#### Story 11.8: Pulse — podcast

As a new user whose site is a podcast,
I want a starter that already looks like one,
So that I begin from a finished site rather than an empty canvas.

**Acceptance Criteria:**

**Given** the finished library
**When** **Pulse** is composed
**Then** all standard templates are designed — Home, Post, Page, Tag, Author and 404 — its Style Pack **Neon**
is pre-selected, and Orbit Weekly is mapped onto it
**And** its composition is Poster Modal hero, Episode List, platform CTA band, guest showcases
**And** **it ships no membership template at all — not even an undesigned one** — so Ghost's native Portal serves
those flows, **no `routes.yaml` is emitted**, and its **first deploy needs no step in Ghost Admin beyond the theme
upload itself**: the user is never sent into Ghost's page editor for a page they did not ask for, and **the
confetti moment stays uninterrupted**
**And** it deploys **0 errors / 0 warnings on gscan to all Ghost deploy targets** (T1–T3)
**And** it is a **seed**: after creation the project is an ordinary project with **no linkage back**
**And** its tier and paywall behaviour is accepted on **T1–T3 only**, because Ghost(Pro) Starter has no paid
subscriptions, so T4 can neither create tiers nor gate a post — T4's scope is the Preview-only block path and
nothing else
**And** the owner tests it on a deployed site.

**FRs:** FR-O1. · **Frame:** the starter's canvases are composed from the library's own
frames — `<ID>-<n> <Name>.dc.html` per placed design — and it is previewed through `B Missing Surfaces.dc.html`
B23a. · **Owner test:** yes. · **Verification:** deployed to T1–T3 with a 0/0 gscan result (R-82).

#### Story 11.9: Bloom — lifestyle / food

As a new user whose site is a lifestyle / food,
I want a starter that already looks like one,
So that I begin from a finished site rather than an empty canvas.

**Acceptance Criteria:**

**Given** the finished library
**When** **Bloom** is composed
**Then** all standard templates are designed — Home, Post, Page, Tag, Author and 404 — its Style Pack **Meadow**
is pre-selected, and Orbit Weekly is mapped onto it
**And** its composition is Collage hero, Photo Square grid, Galleries Masonry, recipe-friendly posts
**And** **it ships no membership template at all — not even an undesigned one** — so Ghost's native Portal serves
those flows, **no `routes.yaml` is emitted**, and its **first deploy needs no step in Ghost Admin beyond the theme
upload itself**: the user is never sent into Ghost's page editor for a page they did not ask for, and **the
confetti moment stays uninterrupted**
**And** it deploys **0 errors / 0 warnings on gscan to all Ghost deploy targets** (T1–T3)
**And** it is a **seed**: after creation the project is an ordinary project with **no linkage back**
**And** its tier and paywall behaviour is accepted on **T1–T3 only**, because Ghost(Pro) Starter has no paid
subscriptions, so T4 can neither create tiers nor gate a post — T4's scope is the Preview-only block path and
nothing else
**And** the owner tests it on a deployed site.

**FRs:** FR-O1. · **Frame:** the starter's canvases are composed from the library's own
frames — `<ID>-<n> <Name>.dc.html` per placed design — and it is previewed through `B Missing Surfaces.dc.html`
B23a. · **Owner test:** yes. · **Verification:** deployed to T1–T3 with a 0/0 gscan result (R-82).

#### Story 11.10: Chapter — author / book site

As a new user whose site is a author / book site,
I want a starter that already looks like one,
So that I begin from a finished site rather than an empty canvas.

**Acceptance Criteria:**

**Given** the finished library
**When** **Chapter** is composed
**Then** all standard templates are designed — Home, Post, Page, Tag, Author and 404 — its Style Pack **Berry**
is pre-selected, and Orbit Weekly is mapped onto it
**And** its composition is Portrait Intro hero, book spotlight, testimonial wall, mailing-list close
**And** **it ships no membership template at all — not even an undesigned one** — so Ghost's native Portal serves
those flows, **no `routes.yaml` is emitted**, and its **first deploy needs no step in Ghost Admin beyond the theme
upload itself**: the user is never sent into Ghost's page editor for a page they did not ask for, and **the
confetti moment stays uninterrupted**
**And** it deploys **0 errors / 0 warnings on gscan to all Ghost deploy targets** (T1–T3)
**And** it is a **seed**: after creation the project is an ordinary project with **no linkage back**
**And** its tier and paywall behaviour is accepted on **T1–T3 only**, because Ghost(Pro) Starter has no paid
subscriptions, so T4 can neither create tiers nor gate a post — T4's scope is the Preview-only block path and
nothing else
**And** the owner tests it on a deployed site.

**FRs:** FR-O1. · **Frame:** the starter's canvases are composed from the library's own
frames — `<ID>-<n> <Name>.dc.html` per placed design — and it is previewed through `B Missing Surfaces.dc.html`
B23a. · **Owner test:** yes. · **Verification:** deployed to T1–T3 with a 0/0 gscan result (R-82).

#### Story 11.11: Ledger — business / finance publication

As a new user whose site is a business / finance publication,
I want a starter that already looks like one,
So that I begin from a finished site rather than an empty canvas.

**Acceptance Criteria:**

**Given** the finished library
**When** **Ledger** is composed
**Then** all standard templates are designed — Home, Post, Page, Tag, Author and 404 — its Style Pack **Paper**
is pre-selected, and Orbit Weekly is mapped onto it
**And** its composition is Split Editorial hero (A4 #2), Classic Cards grid (A17 #1), Big Number Row stats (A10 #1), Hard Stop Card paywall (A32 #2)
**And** **it ships no membership template at all — not even an undesigned one** — so Ghost's native Portal serves
those flows, **no `routes.yaml` is emitted**, and its **first deploy needs no step in Ghost Admin beyond the theme
upload itself**: the user is never sent into Ghost's page editor for a page they did not ask for, and **the
confetti moment stays uninterrupted**
**And** it deploys **0 errors / 0 warnings on gscan to all Ghost deploy targets** (T1–T3)
**And** it is a **seed**: after creation the project is an ordinary project with **no linkage back**
**And** its tier and paywall behaviour is accepted on **T1–T3 only**, because Ghost(Pro) Starter has no paid
subscriptions, so T4 can neither create tiers nor gate a post — T4's scope is the Preview-only block path and
nothing else
**And** **it is composed exclusively of [Free] designs end to end**, so a Free account can ship it with **zero swaps** — asserted against the roster, not by inspection (FR-O4)
**And** the owner tests it on a deployed site.
**And** its paywall is one of A32's [Free] pair as the finished roster marks it — 'Hard Stop Card' is no A32 design (DW-268).

**FRs:** FR-O1, FR-O4. · **Frame:** the starter's canvases are composed from the library's own
frames — `<ID>-<n> <Name>.dc.html` per placed design — and it is previewed through `B Missing Surfaces.dc.html`
B23a. · **Owner test:** yes. · **Verification:** deployed to T1–T3 with a 0/0 gscan result (R-82).

#### Story 11.12: Studio — portfolio + blog

As a new user whose site is a portfolio + blog,
I want a starter that already looks like one,
So that I begin from a finished site rather than an empty canvas.

**Acceptance Criteria:**

**Given** the finished library
**When** **Studio** is composed
**Then** all standard templates are designed — Home, Post, Page, Tag, Author and 404 — its Style Pack **Mono**
is pre-selected, and Orbit Weekly is mapped onto it
**And** its composition is Offset Card hero, Bento gallery, About Founder Letter, project collections
**And** **it ships no membership template at all — not even an undesigned one** — so Ghost's native Portal serves
those flows, **no `routes.yaml` is emitted**, and its **first deploy needs no step in Ghost Admin beyond the theme
upload itself**: the user is never sent into Ghost's page editor for a page they did not ask for, and **the
confetti moment stays uninterrupted**
**And** it deploys **0 errors / 0 warnings on gscan to all Ghost deploy targets** (T1–T3)
**And** it is a **seed**: after creation the project is an ordinary project with **no linkage back**
**And** its tier and paywall behaviour is accepted on **T1–T3 only**, because Ghost(Pro) Starter has no paid
subscriptions, so T4 can neither create tiers nor gate a post — T4's scope is the Preview-only block path and
nothing else
**And** the owner tests it on a deployed site.

**FRs:** FR-O1. · **Frame:** the starter's canvases are composed from the library's own
frames — `<ID>-<n> <Name>.dc.html` per placed design — and it is previewed through `B Missing Surfaces.dc.html`
B23a. · **Owner test:** yes. · **Verification:** deployed to T1–T3 with a 0/0 gscan result (R-82).

*Exit:* every starter deploys **0/0 gscan to all Ghost deploy targets**; at least Quiet and Ledger are Free end to
end; the Free-tier floor verified across the whole library.

---

## Epic 12: Billing & Entitlements

A user upgrades, is billed correctly by a merchant of record, keeps every Pro capability through a 7-day grace,
and — if they downgrade — is asked to resolve what is over rather than having anything deleted.

### Story 12.1: Checkout

As a user who wants Pro,
I want to pay without a dark pattern,
So that I know what I am agreeing to.

**Acceptance Criteria:**

**Given** the upgrade path
**When** I check out
**Then** checkout is **Dodo hosted, with Dodo as merchant of record** handling taxes, at **monthly $15 / yearly
$150**
**And** it **pre-selects yearly** (two months free) with **monthly one click away, and both prices always shown —
never a dark pattern**
**And** **there is no time-boxed Pro trial**: the open canvas is the trial
**And** checkout **collects explicit consent to immediate delivery of the digital service and an explicit waiver
of the statutory withdrawal right, recorded with the order** — without which the no-refund policy is not lawfully
enforceable in EU/UK markets
**And** **on return from checkout the server verifies the subscription state directly and grants `pro_active`
without waiting for the webhook**, so a paying user is never blocked at an exit gate by webhook lag
**And** the plan mix is modelled at **60% yearly / 40% monthly**, because the same fee schedule nets materially
less per month on $150 than on $15
**And** the sheet matches S12b and Pricing matches M5.

**FRs:** FR-L1. · **Frame:** `S12 Billing.dc.html` S12b · `M5 Pricing.dc.html`. · **Owner test:** yes. ·
**Verification:** a real Dodo test-mode transaction, then live-mode (R-82).

### Story 12.2: Webhooks and the entitlement state machine

As the product's single source of who may do what,
I want one resolver driven by Dodo's real events,
So that entitlement is never inferred from an event name that does not exist.

**Acceptance Criteria:**

**Given** Dodo's actual event vocabulary
**When** a webhook arrives
**Then** it is **signature-verified and handled idempotently**, over `subscription.active`,
`subscription.renewed`, `subscription.on_hold`, `subscription.failed`, `subscription.updated`,
`payment.succeeded` and `payment.failed`
**And** **there is no documented `subscription.cancelled`**: cancellation is detected from
`subscription.updated` **plus a direct read of the subscription**, never inferred from an event name that does
not exist
**And** the transitions are `free → pro_active` · `pro_active → pro_past_due` · `pro_past_due → pro_active` ·
`pro_past_due → free` on grace expiry (DW-23) · `pro_active → free` **at period end** when auto-renew has stopped ·
`pro_active → free` **immediately on a dispute being opened**
**And** **the reverse edge exists, because disputes are not all fraud**: `free → pro_active` **restored by manual
support action**, recorded with the reason and the resolving Dodo event, restoring **the remainder of the original
paid term** rather than starting a new one — and the mechanism is **deliberately manual**, because auto-restoring
on an unverified event is how an account flips twice
**And** restoration **lifts every downgrade consequence at once and sends no email**, because the user asked for
it and is present when it happens
**And** a plan switch (monthly ↔ yearly) arrives as `subscription.updated` and **changes price and period only,
never entitlement**
**And** **the 7-day grace is Inflozo's own window, reconciled against Dodo's `on_hold` state rather than assumed
equal to it**
**And** policy: **no refunds and no mid-cycle cancellation** — cancelling stops auto-renew, access continues to
the end of the paid period, then downgrades
**And** **Inflozo never auto-deletes anything, on any path**
**And** there is **one entitlement resolver and one exit gate** (AD-28), and `entitlements` has exactly three
states — `free`, `pro_active`, `pro_past_due` — with **`pro_past_due` never shown as a plan**.

**And** *(DW-399, Story 7.22's Dev, 2026-11-25)* **no account falls from Pro to Free before Story 12.4 has built the
downgrade's artifact rule**: Story 7.22's retention prunes each project to its plan's cap on every accepted upload and every
night (`pruneProject`, `api/cron/prune-artifacts`), so the first `pro_* → free` edge this story ships would prune a
downgraded project's versions past Free's 3 — the "kept, no new ones retained" Story 12.4 promises would not hold

**FRs:** FR-L2. · **Owner test:** none (a state machine). · **Verification:** real Dodo events replayed against
the live webhook endpoint, with one negative control (R-82).

### Story 12.3: The exit gates and the Pro-sections sheet

As a Free user who has been playing with Pro sections,
I want to be told exactly what is blocking me and what I can do about each one,
So that the sheet gives me a way out rather than only a price.

**Acceptance Criteria:**

**Given** a project containing Pro sections on a Free account
**When** I deploy, export, or open any surface exposing compiled theme code
**Then** it **blocks**, with an itemised "Pro sections in this design" sheet offering **per item a remediation
that actually exists for that item**
**And** **placeable sections get three**: upgrade · **swap to a Free design via Shuffle** · **remove it** — and
the third is not decorative, because some binding contexts have no Free design to swap to
**And** **the Pro non-placeable treatments get a fourth**, because none of the first three applies: they are
*selected*, not placed, Shuffle and Remix never touch them, and there is no canvas instance to remove — so the
remediation is **revert to the Free design of that treatment**, which always exists because the first-two rule
guarantees it
**And** each reverts **on its own selection surface** — the Paywall editor, the card design module, the main
feed's Pagination control — **or from Theme Settings where the host section is absent**
**And** the count of affected treatments is **derived, not asserted**, and moves if any category's Free floor moves
**And** **`routes.yaml` is exempt** from the code-surface clause: it contains no section code, and the Routes
Manager is granted to Free unconditionally
**And** **hidden sections are excluded from compilation and therefore never trigger exit gates**
**And** the canvas stays open: **Free users can place, shuffle and edit any Pro section**, marked with a subtle ✦
badge, and **there is never an upgrade sheet on clicking the badge** (UX-DR19)
**And** the sheet matches B13a as corrected.

**And** *(given an owner by Story 7.26's Create, 2026-11-27)* the export's door is the POST of `projects/[id]/export/route.ts` (`startExport`), beside Run checks' in `projects/[id]/deploy/route.ts`: the sheet blocks both before any job row is made, so "export gating mirrors deploy gating exactly" stays true.

**And** *(given an owner by Story 7.27c's Create, 2026-11-30 — FR-C5, pasted word for word, R-195)* a compatibility redeploy "is
not blocked by FR-L3's Pro-section exit rule on a lapsed account": the sheet never blocks Run checks' compatibility arm in
`projects/[id]/deploy/route.ts` (`compatOn` holds, the job's kind `compat_redeploy`), nor a Ship it or a re-activate of a
`compat_redeploy` job — and every other Run checks, Ship it and export is gated as above.

**FRs:** FR-L3 (the exit gates). · **Frame:** `B Missing Surfaces.dc.html` B13a. · **Owner test:** yes.

### Story 12.4: Downgrade, and block-until-resolved

As a user who downgraded,
I want to choose what to give up,
So that nothing of mine is deleted for me.

**Acceptance Criteria:**

**Given** an account that is over a Free limit
**When** the over-limit state applies
**Then** **existing deployed themes are never touched**
**And** **all but one project become read-only, and the user chooses which stays editable** (default: most
recently updated); read-only projects **stay viewable, stay exportable, and become editable again on Pro**
(UX-DR7)
**And** the same **block-until-resolved** pattern governs every over-limit resource: while connections exceed the
cap **deploys are blocked until the user disconnects down to it** (each site's snapshot surviving); an over-quota
asset library **goes read-only until the user deletes below the cap**; retained artifacts above Free's 3 are
**kept but no new ones are retained**
**And** **there is no dormant or frozen connection state** — a connection either counts against the cap or is
disconnected
**And** an **itemised sheet lists exactly what is over and by how much**
**And** **safety operations remain available throughout for connected sites** — rollback, snapshot restore and the
compatibility redeploy — noting that they execute via the site's Admin API, so a disconnected site has neither
until reconnected, and a reconnection performed to run a restore counts against the cap like any other
**And** the sheets match D4c itemised, D4d "Which project stays editable?" and D4e the read-only project.

**And** *(DW-399, Story 7.22's Dev, 2026-11-25)* **"kept but no new ones are retained" is built here, before Story 12.2 can
let an account fall to Free**: Story 7.22's prune (`server/retention.ts`' `pruneProject`, run when Ghost accepts an upload and
nightly by `api/cron/prune-artifacts`) keeps every pin and the newest `max(1, cap − pinned)` unpinned versions at the plan's
cap — so on a downgraded account it would prune past Free's 3 today. This story decides what "kept" means for a project over
the cap (no prune at all while over it, or every version kept and the newest replacing nothing) and changes the one rule in
`lib/retention.ts`' `prunable`, with its own test; the database's `pin_version` cap stays the plan's N−1

**And** *(DW-419, Story 7.28's Review, 2026-12-01)* **FR-J15's credit on a downgraded account**: a Pro project shipped with credits
off keeps its live site credit-less after the fall ("existing deployed themes are never touched"), and Roll back or Re-activate of a
version shipped that way puts a credit-less theme live on a Free account, because the credit is decided at compile (`creditShown`)
and a put-back compiles nothing. This story's Create asks the owner (R-83) whether those safety operations stay exempt for the
credit as they are for Pro sections (FR-J9), or refuse a credits-off version (which records the credit on the deploy row)

**And** *(given an owner by Story 7.26's Create, 2026-11-27)* D4e's **Export theme zip** (reading **Download theme**, R-297) reaches Story 7.26's export, whose route answers 423 unless the session holds a fresh edit lock (D8g's take-over from a session reading along). A read-only project over the cap must still export, so this story's Create settles which holds: its session still takes the edit lock (editing greyed by the plan, not by the lock), or the export door accepts a plan-locked project without one.

**FRs:** FR-L3 (the downgrade rules). · **Frame:** `D4 Dashboard Sheets and Blocks.dc.html` D4c · D4d · D4e. ·
**Owner test:** yes.

### Story 12.5: The billing page

As a paying customer,
I want to see what I am paying, when it renews, and my receipts,
So that I am never surprised by a charge.

**Acceptance Criteria:**

**Given** the Billing page
**When** I open it
**Then** it shows current plan, renewal date, invoices via the **Dodo customer portal link**, upgrade / cancel /
resume, and **plan-limit meters**
**And** cancelling stops auto-renew and states plainly when access ends
**And** invoices match S12d and the page matches S12a
**And** it is **fully usable at 390**, because it is one of the three things the Small Screen Notice offers, and this
story adds D4f's Billing row to that notice, which Story 5.22 built without it (R-118)
**And** **FR-A5's two Dodo calls land here with the adapter**: auto-renew stops the moment an account asks to be
deleted, and Restore offers one-click resume at the same plan and price, saying plainly when the paid period
ended meanwhile — deferred from Story 2.5 by ruling **R-97** (owner, 2026-09-07; `deferred-work.md` DW-42).

**FRs:** FR-L4. · **Frame:** `S12 Billing.dc.html` S12a · S12d. · **Owner test:** yes.

### Story 12.6: The four contextual upgrade prompts

As a Free user,
I want to be asked to upgrade only where it is relevant,
So that the product does not nag me.

**Acceptance Criteria:**

**Given** the Free plan
**When** an upgrade prompt appears
**Then** it appears at **exactly four moments**: the 2nd project, the 2nd site, quota exceeded, and a Pro-section
deploy/export block
**And** **there is never a blocking interstitial anywhere else — and never while playing with Pro sections on
canvas**
**And** each prompt routes to the Upgrade Sheet, S12b.

**FRs:** FR-L5. · **Frame:** `S12 Billing.dc.html` S12b. · **Owner test:** yes.

### Story 12.7: The grace banner and the payment-failed email

As a user whose card bounced,
I want a week and a clear message,
So that a bank decline does not strand me mid-deploy.

**Acceptance Criteria:**

**Given** `pro_past_due`
**When** the state is entered
**Then** FR-P1's email (4) is sent via Resend, and a **grace banner** appears on every surface
**And** **during grace a past-due customer keeps every Pro capability** — the rule is deliberately generous, and
withdrawing capability the moment a card bounces would be the retention dark pattern the billing policy forbids
**And** the banner states **7 days and what does not happen**, and **`pro_past_due` is never shown as a plan**
**And** a late payment recovers to `pro_active`; only grace expiry downgrades
**And** the banner matches B24 as corrected.
**And** FR-P1's notice to the previous address leaves Supabase's plain default: a branded template beside `supabase/auth/email-change.html`, pushed through `mailer_subjects_email_changed_notification` and `mailer_templates_email_changed_notification_content`, whose 'contact support' names a channel that exists — the owner is asked which (R-83, DW-39).

**FRs:** FR-P1 email (4), the FR-L2 banner. · **Frame:** `B Missing Surfaces.dc.html` B24. · **Owner test:** yes.
· **Verification:** a real Dodo failed-payment event and a real Resend send (R-82).

### Story 12.8: The annual renewal reminder, and the no-nudge rule

As an annual subscriber,
I want advance notice before I am charged again,
So that a $150 renewal is never a surprise — and so the product meets its statutory obligations.

**Acceptance Criteria:**

**Given** that **Dodo's own *Upcoming Renewal Reminder* is ~2 days ahead and off by default**
(`MEASUREMENTS.md` §23c, `SCHEMA.sql`), so **the statutory timing is Inflozo's to own** — Round 4's decision of
2026-08-20, reaffirmed as **R-88** on 2026-09-04
**When** an annual subscription approaches its auto-renewal date
**Then** Inflozo sends its own reminder **30 days ahead**, via Resend, naming the renewal date and the amount
**And** **Dodo's ~2-day reminder is left on** — the two fire at different moments and complement rather than
duplicate: ours is the heads-up, Dodo's is the final nudge, and **enabling Dodo's is a launch-checklist item**
**And** it is **automated, never a manual task**: AD-33's **seventh cron**, owned by this epic, driven off the
subscription's own renewal date rather than off a calendar someone maintains
**And** it is **idempotent as a database fact rather than as something the cron must remember**:
`renewal_reminders`' primary key `(user_id, period_end)` **is** the never-send-twice rule, and because it is
keyed on the renewal being announced, **a renewal date that moves earns a fresh reminder**
**And** **a silent failure of that job means nobody is warned at all, so it sits on the NFR-9 alerting path**
**And** it is sent for **annual renewals only** *(ruling **R-89**, 2026-09-04)* — **which withdraws the 7-day
monthly leg of the 2026-08-20 decision** — because twelve reminders a year to a monthly subscriber is precisely
the nudge pattern FR-P2 forbids and the statutory basis attaches to the annual term
**And** **no DDL changes are needed for that narrowing**: the table and its key are unchanged and monthly rows
are simply never written
**And** a subscription whose auto-renew has already been stopped **is not reminded**, there being no charge coming
**And** it is one of exactly **two non-discretionary carve-outs** from FR-P2, the other being the
Ghost-compatibility notice
**And** **"Theme updates available" is surfaced in-app only, never by email**, and the routine per-release
confirmation that the library was verified **stays in-app**.

**FRs:** FR-P1 email (6), FR-P2. · **Frame:** none — a transactional email is not a drawn surface. · **Owner
test:** yes. · **Verification:** a real Resend send against a real Dodo annual subscription approaching renewal
(R-82).

*Exit:* live-mode $15 transaction; downgrade rules verified; entitlement transitions verified against real Dodo
events.

---

## Epic 13: Suggestions, Notifications & Dashboard Completion

A user asks for what they want and votes on what others asked for; learns what happened while they were away;
and gets the dashboard whole.

> **Moved from Story 7.31 by its Question 2 (owner, 2026-12-07, R-317), word for word, so none is missed (R-195).**
>
> 1. the deploy wizard's shipping window (S8c) says "Usually under a minute. You can keep editing — we'll ping you.", and it can be
>    closed while it ships — **Story 13.4**, with the bell that keeps the promise.

### Story 13.1: The board — submit and vote

As a user with an idea,
I want to post it and vote on others,
So that what gets built is shaped by the people using it.

**Acceptance Criteria:**

**Given** the suggestions board, **custom-built on Supabase with no third-party**
**When** I use it
**Then** categories are **Section idea / Feature / Integration** and statuses are **Open / Planned / Building /
Shipped**
**And** signed-in users submit title, description and an optional image, and **upvote once per user per
suggestion**
**And** **there are no comments in v1**
**And** abuse controls apply: **per-user rate limits on submissions and votes, title and body length caps, and
harder throttling for new accounts**
**And** images go through the asset upload pipeline — type and size limits, **and server-side sanitisation**,
because an approved image reaches every visitor
**And** the board is **fully usable at 390** (UX-DR16, FR-D1)
**And** the surfaces match S13a and the submit sheet S13b, with S13c as the empty state (UX-DR6).

**FRs:** FR-M1, FR-M2. · **Frame:** `S13 Suggestions.dc.html` S13a · S13b · S13c. · **Owner test:** yes.

### Story 13.2: The public board and the in-app board

As a visitor deciding whether to sign up,
I want to see what is being built,
So that the roadmap is evidence rather than a claim.

**Acceptance Criteria:**

**Given** the board
**When** it is viewed
**Then** a **public read-only board lives on the marketing site and the identical board lives in-app**
**And** both sort by **Top / New / Status**
**And** the marketing board **fetches live data client-side**, so the marketing site stays statically generated
**And** **suggestion text appears immediately**, while **an attached image renders on the public board only after
admin approval** — until then it is visible in-app to its author and to the admin.

**FRs:** FR-M3. · **Frame:** `S13 Suggestions.dc.html` S13a. · **Owner test:** yes.

### Story 13.3: Moderation and the admin claim

As the owner,
I want to moderate the board from day one,
So that a board that ships with no admin does not ship with no one who can grant the first one.

**Acceptance Criteria:**

**Given** the admin claim
**When** the product is set up
**Then** **the first admin is seeded from the owner's own account at setup**, not granted by a flow
**And** an admin can **edit status, merge duplicates, hide spam and approve suggestion images for the public
board**
**And** *(moved from Story 8.1 by its Create, 2026-12-08, word for word, R-195)* because the client may write Storage directly,
**`suggestion-images` are sanitised again server-side before approval can be granted**, since one user's file reaches every visitor there — with
DOMPurify under 8.1's named configuration *(Story 8.3's Create, 2026-12-09: `assets` becomes the server's bucket alone; this one's two policies still let a signed-in user write to it, so
this story decides whether it follows)*
**And** the claim lives on the user row and **survives the Test → Live cutover**, which migrates suggestions and
votes — an admin claim that did not migrate would leave the live board unmoderated on day one
**And** further admins are granted by an existing admin.

**FRs:** FR-M4. · **Frame:** `S13 Suggestions.dc.html` S13a — the admin controls are extrapolated onto the board's own rows, same components, same tokens. · **Owner test:** yes.

### Story 13.4: The notifications centre

As a user who closed the tab,
I want to find out what happened,
So that a deploy outcome is never lost because I was not looking.

**Acceptance Criteria:**

**Given** the bell in the dashboard and editor top bars
**When** I open it
**Then** I see a per-user feed of **deploy outcomes, site health changes, Ghost-compatibility notices, billing
events, library "updates available" notices and product announcements**
**And** there is an **unread badge and mark-all-read**
**And** retention is **90 days — but site-health and compatibility notices are exempt from the prune** and are
retained **until read or resolved**, because the population they are written for is precisely the population that
deployed once and stopped signing in
**And** it is **in-app only except where FR-P1 names an email for the same event**
**And** it renders over the table E1 created, and **each event is written by the epic that emits it** (AD-25) —
E3's health, E7's deploys, E12's billing
**And** with nothing in it the empty state is "Nothing yet. Deploy outcomes land here even if you closed the
tab." (UX-DR6)
**And** the surfaces match S3e and B21.
**And** *(moved from Story 7.31, owner, 2026-12-07, R-317)* while a theme ships, the deploy wizard says S8c's whole line, "Usually
under a minute. You can keep editing — we'll ping you.", and **can be closed**, the ship going on without it and its outcome
reaching the bell; Cancel stays greyed with its reason, because closing the window is not stopping the deploy (FR-J8).

**FRs:** FR-B7. · **Frame:** `S3 Dashboard.dc.html` S3e · `B Missing Surfaces.dc.html` B21 · `S8 Deploy.dc.html` S8c. · **Owner test:**
yes. · **Rulings:** R-317.

### Story 13.5: The project card, completed

As a user with several projects,
I want to see at a glance which is live and where,
So that the dashboard tells me the state of my sites.

**Acceptance Criteria:**

**Given** the dashboard
**When** I view my project cards
**Then** each shows the **static Style-Pack placeholder**, project name, **linked-site badge (favicon + name) or
"Sample content" badge**, **last-deploy status chip (Live vX / Never deployed / Failed)** and updated-at
**And** a Failed chip carries **"See what failed →"** (UX-DR6)
**And** **auto-captured canvas thumbnails are deferred out of v1** and are not built — no headless browser and no
server-side render of the section runtime exists anywhere in the product, and **a wrong thumbnail on a dashboard
is worse than none**
**And** loading shows skeleton cards
**And** the card matches S3a.

**FRs:** FR-B1. · **Frame:** `S3 Dashboard.dc.html` S3a. · **Owner test:** yes.

### Story 13.6: The New Project Sheet — every creation path FR-B2 names

As a user starting something new,
I want every way in from one place,
So that starting is one decision rather than four routes.

**Acceptance Criteria:**

**Given** the "New project" action
**When** the sheet opens
**Then** it offers every path FR-B2 names: **Starter template · Blank canvas · Redesign proposals**
(for connected sites)
**And** **the Duplicate door is not built and does not return** — owner ruling **R-93** (2026-09-06):
duplicating a project is an action on a project already in front of the user and lives on its ⋯ menu
(FR-B3), so D4a's fourth door and the project picker inside it are deliberately not implemented
**And** the **Style Pack is chosen at creation and is changeable anytime**
**And** at the Free cap the sheet opens on the Upgrade Sheet path (UX-DR6)
**And** the states match D4a and D4b at the Free cap **except that door**, which the export still draws
and this story does not build — the export is never edited (R-74), and Story 1.5's spec is where the
override was first recorded and executed.

**FRs:** FR-B2. · **Frame:** `D4 Dashboard Sheets and Blocks.dc.html` D4a · D4b, less the Duplicate door
(R-93). · **Owner test:** yes.

### Story 13.7: The connected-sites strip, the asset meter and what's new

As a user with several sites,
I want their health where I already am,
So that I do not have to go looking.

**Acceptance Criteria:**

**Given** the dashboard
**When** I view it
**Then** it surfaces a **connected sites strip with health badges** showing "3 of 10", an **asset quota meter**,
and a **"What's new" changelog popover**
**And** the strip matches B25.
*(For this story's Create, from Story 8.3's, 2026-12-09: the meter is in the side menu, the only place S3 draws one, so the dashboard has it already.)*

**FRs:** FR-B6. · **Frame:** `B Missing Surfaces.dc.html` B25 · `S3 Dashboard.dc.html` S3a. · **Owner test:**
yes.

### Story 13.8: Redesign proposals

As a user who just connected an existing site,
I want to see it redesigned two or three ways with my own content,
So that the decision is made from my own data rather than from a demo.

**Acceptance Criteria:**

**Given** a connected site after auto-branding
**When** I run "redesign my site"
**Then** **2–3 whole-site starter × Style Pack combinations** are rendered **populated with my real content**
**And** **variety is an acceptance criterion: proposals must differ in layout structure, not merely palette**
**And** picking one **creates the project pre-assembled**
**And** it is **re-runnable anytime from the dashboard's New project path for any connected site**, not just
during onboarding
**And** **it is built as re-specified, not as drawn**: B22's card, its **NOW / PROPOSED pairing** and above all
its **argued-from-your-own-data sentence** are kept — **one per whole-site combination, not one per section** —
and **B22's per-section swap model is not built** (UX-DR20, ruling R-78)
**And** it lands here because the runtime, the packs and the starters it composes all exist by now.

**FRs:** FR-C7. · **Frame:** `B Missing Surfaces.dc.html` B22 as re-specified. · **UX-DRs:** UX-DR20. · **Owner
test:** yes.

*Exit:* public read + authed vote on production; notification feed live and carrying the events E3, E7 and E12
already emit; every dashboard element present.

---

## Epic 14: Marketing Site & Docs

A stranger finds Inflozo through a category page, sees every design rendered live, understands the price, reads
how to do the thing they are stuck on, and signs up.

### Story 14.1: The marketing pages and the legal set

As a stranger,
I want to understand what this is and what it costs,
So that I can decide.

**Acceptance Criteria:**

**Given** inflozo.com
**When** I browse it
**Then** the pages exist: **Home, Features, How It Works, Sections Gallery, Pricing, Suggestions, Docs, Contact,
Changelog**, plus auth entry points and legal
**And** legal includes **Terms, Privacy and a Refund & Cancellation policy** stating the no-refund and
cancel-stops-auto-renew terms — **required by Dodo, and the public statement the checkout consent refers to**
**And** everything is **statically generated on the same Next.js app**, with the suggestions board fetching live
data client-side
**And** the marketing host carries a **static CSP** while the app host carries the nonce policy — setting a CSP
header does not force dynamic rendering, so **marketing keeps SSG and still carries a policy**
**And** **privacy-respecting analytics may run here and only here** — the authenticated app ships no analytics
and no telemetry in v1
**And** every page is **fully usable at 390** (UX-DR16)
**And** Pricing matches M5 and lists **Free and Pro only**, because those are the only two anyone can buy.

**FRs:** FR-N1. · **Frame:** `M1 Home` … `M9 404`, `M5 Pricing.dc.html`. · **Owner test:** yes.

### Story 14.2: The two owner-relay flows

As someone stuck,
I want to reach a human,
So that I am not left with a FAQ.

**Acceptance Criteria:**

**Given** the Contact page and the docs
**When** I submit either
**Then** the **marketing contact form** and the docs **"Suggest an edit"** affordance relay to the owner's address
**via Resend**, with the **platform as sender and the submitter as reply-to**
**And** both carry a **honeypot and rate limiting** against spam
**And** **every docs page carries the "Suggest an edit" affordance**.

**FRs:** FR-P3. · **Frame:** `M8 Contact.dc.html` (the form) · `M7 Docs.dc.html` (the "Suggest an edit" affordance). · **Owner test:** yes. · **Verification:** a real Resend relay (R-82).

### Story 14.3: The Sections Gallery

As someone searching for "Ghost hero sections",
I want to land on a page showing them all, live,
So that I can see the product before I sign up.

**Acceptance Criteria:**

**Given** the gallery
**When** it renders
**Then** there is an **SSG page per category**, each design shown as a **live render using the same section
runtime and Orbit Weekly data**, in a **same-origin iframe — the same hosting model as the editor canvas**,
because it is the same runtime and **the gallery renders no untrusted HTML either, so a `sandbox` attribute would
buy nothing and fork the component**
**And** each preview carries a **light/dark toggle, a Free/Pro badge, the design name and a deep link**, with an
**"Open in Inflozo" CTA**
**And** category pages carry **per-category OG images and sitemap coverage**, and are the SEO engine
**And** **the gallery renders every design in the inventory**, including the non-placeable treatments, in the
host contexts declared for them
**And** copy about the library is **count-agnostic** — "hundreds of gorgeous sections" — never a number.

**FRs:** FR-N2. · **Frame:** `M4 Gallery.dc.html`; per-category pages are extrapolated from it — same components, same tokens. · **Owner test:** yes.

### Story 14.4: The home page and the editor mock

As a stranger on the home page,
I want to see the thing that makes this different,
So that I understand in five seconds.

**Acceptance Criteria:**

**Given** the home page
**When** it loads
**Then** it carries the product narrative with **an animated editor mock — the design-shuffle moment as the hero
demo** — then feature grid, how-it-works, gallery teaser, Style Pack strip, pricing teaser, FAQ and final CTA
**And** the animation **respects `prefers-reduced-motion`** (UX-DR15)
**And** it matches M1.

**FRs:** FR-N3. · **Frame:** `M1 Home.dc.html`. · **Owner test:** yes.

### Story 14.5: The docs

As a user stuck on a step,
I want a page about exactly that step,
So that I finish rather than give up.

**Acceptance Criteria:**

**Given** the docs, in MDX
**When** I browse them
**Then** every enumerated page exists and is non-empty: Getting started · **Assigning a designed template to a
Ghost page** (what the filename is, what the dropdown label will say, and **why Inflozo cannot confirm it for
you**) · Connecting your Ghost site, with the custom-integration walkthrough and screenshots, and **the Staff
Access Token as a separate, later, optional step — what it unlocks, that it is Owner-level, and exactly what a
user gives up by declining it** · Deploying & rollback · **Hosting requirements** · routes.yaml upload step ·
Theme Settings & custom settings · Style Packs · Asset Library · Plans & billing · Troubleshooting · FAQ
**And** **the Hosting requirements page does not ship claiming verified Ghost(Pro) behaviour until §4's gate
clears**, because it currently describes a Starter limitation inferred from an unobserved payload
**And** every page carries the "Suggest an edit" affordance.

**FRs:** FR-N4. · **Frame:** `M7 Docs.dc.html`; every docs page is extrapolated from it. · **Owner test:** yes. · **Depends on:** the Ghost(Pro) gate (E15) for the Hosting page's claim.

### Story 14.6: The dogfooded changelog

As a sceptic,
I want proof Inflozo builds real Ghost themes,
So that the claim is demonstrated rather than asserted.

**Acceptance Criteria:**

**Given** the changelog
**When** it is published
**Then** **the blog/changelog runs on Ghost with an Inflozo-built theme**, linked from the footer as proof
**And** the dogfood project is one of the three record sets migrated at the Test → Live cutover.

**FRs:** FR-N5. · **Frame:** the changelog runs on Ghost wearing an Inflozo-built theme, so its frames are the library's own, not an app frame. · **Owner test:** yes. · **Verification:** a real Ghost site running an Inflozo-built theme.

*Exit:* the gallery renders every design in the inventory; every docs page exists and is non-empty; **Lighthouse
≥ 95 on the marketing site** — Inflozo's own host, so the no-Lighthouse rule, which scopes to *generated themes*
running on the user's host, does not apply here.

---

## Epic 15: Hardening & Launch

Everything the Definition of Done requires that is not a feature. **Owns no new FRs; owns the launch gates.**

### Story 15.1: The E2E suite, including the keyboard-only journey

As the product,
I want a real user's journey exercised end to end,
So that the stack is tested as a user meets it.

**Acceptance Criteria:**

**Given** Playwright against the running stack — **pre-launch: production, per §4's mandate**
**When** the suite runs
**Then** it covers **auth, connect, build, shuffle, dark authoring, deploy to all Ghost deploy targets, rollback,
billing in Dodo test mode, and quotas**
**And** it carries **one keyboard-only journey — sign in, connect, place a section, cycle the ring with `]` and
`[`, deploy — run with no pointer events**, verifying the keyboard rows of the Accessibility Floor
**And** that journey is **the named verifier** for cross-boundary focus order, the `Esc` ladder, keyboard reorder
in Layers and item lists, and **single-key shortcuts being inert inside a text field** (UX-DR21)
**And** the two layers that touch a real Ghost are **serialized per target**, because theme activation is
globally stateful, so concurrent runs queue and never interleave.
**And** before the suite is trusted, DW-68's stall is diagnosed: the suite signs in against any deployment URL and each 30–60 s stall is matched to its Vercel runtime-log invocation, so a red run names the deployment, the platform or the runner (DW-68).
**And** every page under the signed-in layout is requested signed out and its reply's BODY is read: the redirect is a 307 whose body still carries what the page rendered (`/pilots` carries its sample content), so the suite proves no page puts a customer's data there (DW-319, from Story 6.1's Review, 2026-10-03).
**And** the keyboard gate's R-201 floor stop (`tools/keyboard/floor.spec.mjs`, the phone-size notice) waits for the notice to draw before it looks, the way `rendersSettle` closed DW-246 and DW-292 — it went red with no app change on 2026-10-09 and cost one deploy (DW-350)
**And** the deployed editor walk's server-action steps survive a POST that Chrome holds for tens of seconds before it reaches
Vercel, and an action answer whose body the page cancels once read: Story 7.9's Review lost three walks at step 104e's
first promote that way and reproduced a 74-second hold in a probe (DW-352)
**And** the dark logo's picture swap — CSS `content` on the stamped `<img data-site-logo>`, Story 7.11 — runs under
Firefox and WebKit too, not Chromium alone: `mode.spec.mjs`' dark built-ins page, or a reduced form of it (one pin, one
picture, the computed `content` and the centre pixel), outside `deploy`'s `needs` as the render matrix is (DW-357, from
Story 7.11's Review, 2026-10-14)
**And** *(given an owner by Story 7.18c's Review, 2026-10-20)* the lock route's page-id statements run through the route
itself on a real stack — a first acquire, a page's beat, its leave, then that page's late beat changing nothing — where today
only the production lock walk sends them through PostgREST (DW-387); and the lock walk's early stops (Hand over, the matrix's
Heartbeat, DW-240 (a)'s held reload) stop failing intermittently against production (DW-382)
**And** *(given an owner by Story 7.21's Review, 2026-11-24)* after a kept token, focus lands in the new view — its heading or
first control — when the Add token that opened D1b is gone, for D3b's and B12b's alike, with a journey that reads
`document.activeElement` (DW-398)
**And** *(given an owner by Story 7.23a's Review, 2026-11-25)* the Layers-row reveal journey (`journey.spec.mjs`, "choosing a
Layers row scrolls the canvas…") reads the scroll only once it settles — two reads 200 ms apart agreeing — with a budget CI can
meet: it failed once in CI at 111 for 24 while passing 5 of 5 locally (DW-402)
**And** *(given an owner by Story 7.23a's Review, 2026-11-25)* Story 5.23a's "every whole-page change repaints the whole page"
waits for the repaint (`rendersSettle`, DW-292) before it reads the tags at "a subject" — it timed out twice, 5 of 5 on each
re-run (DW-403)
**And** *(given an owner by Story 7.23a's Review, 2026-11-25)* the deployed walk's Ship it press that now and then sends nothing
(no request reaches Vercel) is classified from the state the walk now records — a swallowed click is a product defect, a request
dying in the browser is the harness's (DW-404)
**And** *(given an owner by Story 7.24's Review, 2026-11-27; **done by Story 7.33's Review, 2026-12-08**: a product race, fixed in
`RollBackConfirm`)* the phone card's journey 7.23c (e), "a lost answer that LANDED",
waits for the confirm's check to end and Cancel to hold focus again after its new History header is set, before it presses Roll
back — it failed once in CI with focus never on the card's heading, 4 of 4 on a local re-run (DW-406)
**And** *(given an owner by Story 7.24's Review, 2026-11-27)* walk step 121's History drawer presses that timed out on production
at a different press in each of three runs (a Roll back's click twice, the drawer's loading once) are classified from Vercel's
request rows for the `history` route at the stop — a slow or missing answer reopens it as a product defect (DW-407)
**And** *(given an owner by Story 7.25's Review, 2026-11-27)* a Ship it or Re-activate that fails as ours before entering any
shipping stage — a lock not taken at all, a deploy read failing twice — lands on S8d′ titled by the press, never "Checking failed"
for a check that passed or "Uploading to Ghost failed" for a Re-activate: the landing keyed on which press claimed the row, not on
one error code (DW-410)
**And** *(given an owner by Story 7.26's Review, 2026-11-29)* deleting a project drains its objects in `deploy-artifacts/{projectId}/`
— every stored version, the live copies and its one export — best effort and logged, so neither the nightly sweep (which touches
only objects a `deploys` row names) nor the account purge (which drains only the projects still standing) leaves them behind (DW-411)
**And** *(given an owner by Story 7.26's Review, 2026-11-29)* Ship it's ▾ menu draws S4d's two dividers (`S4 Editor.dc.html:383`
before Download theme, `:386` before History) through a separator row in the Kit's `Menu` that the arrow keys skip (DW-412)
**And** *(given an owner by Story 7.26's Review, 2026-11-29)* journey 7.23a (d)'s Re-activate, which now and then settled while every
action was held (once in CI, 3 of 110 locally), is read from a kept trace and holds the press's own request by its deploy id (DW-413)
**And** *(given an owner by Story 7.27b's Review, 2026-11-30)* a browser's kept copy naming a design the app does not hold no longer
sets aside the whole record and its unsent edits: the hydrate resolves those docs through the server's `fallbacks` first, so only
that section changes and the journal survives (DW-417)
**And** *(given an owner by Story 7.28's Review, 2026-12-01)* Theme settings' Credits switch is pressed in CI, not only by the deployed
walk: as Free, `#credits` reads `aria-checked="true"`, `aria-disabled="true"` and its reason, and Space changes nothing; as Pro, Space
saves — "Saving…", then the stored value flipped and read back (DW-420)
**And** *(given an owner by the Next.js hotfix, 2026-12-08)* the deployed editor walk passes from its first step to its last: its steps that
predate Ship it and History are re-expected, and it reads a server action's answer in the page, never by `response.text()` (DW-432)
**And** *(given an owner by Story 8.1's owner test, 2026-12-08)* a photo is uploaded on `/assets` in a real Safari, on a Mac or an iPad, and comes
out as WebP with its smaller sizes: until then the fallback encoder has run in Chromium alone (DW-438)

**Owner test:** none (automated). · **Verification:** production stack, T1–T3 (R-82).

### Story 15.2: Final render-matrix and accessibility sign-off

As the launch gate,
I want one final confirmation across the whole library and the app,
So that nothing regressed after its category gate.

**Acceptance Criteria:**

**Given** the finished library
**When** the sign-off runs
**Then** the **render matrix** runs across every design × 3 reference packs × light/dark × 3 viewports, at the 1%
threshold on the pinned renderer, **and the axe-core scan runs on those same renders at zero violations**
**And** the scope includes **the fixture renders, the six synthesised templates, and the Inflozo app itself** *(given an owner by Story 7.35's Create,
2026-12-08: Story 4.11's "the six synthesized stacks as themselves" join the matrix here, since Page and Error synthesize to nothing until Epic 10)*
**And** **this is a re-confirmation, not the first run** — every design already cleared both at its category gate
**And** axe-core additionally runs **over the app surfaces** for reason text on greyed controls, accessible names,
roles and labels (UX-DR21)
**And** **reduced motion is verified by the matrix with the query forced**, and **200% browser zoom as a viewport
case** (UX-DR21)
**And** a **manual screen-reader pass per surface** verifies the live-region announcements, once for this release
(UX-DR12, UX-DR21)
**And** any mass rebaseline requires **the owner's approval on a sampled visual review** — one design per
category, both modes — landing as its own commit touching baselines only and naming the change that caused it.
**And** *(given an owner by Story 7.18c's Review, 2026-10-20)* the screen-reader pass decides whether the save panel's sentence
— Retrying's, Signed out's and Can't sync's alike — joins the polite region, and is said again when its cause changes (DW-384)

**Owner test:** yes (the sampled visual review, if a rebaseline is needed).

### Story 15.3: NFR-6(c3) rotation coverage

As the fidelity guarantee,
I want proof every design has actually been compared against a real Ghost,
So that "within 30 days" is a fact rather than a schedule.

**Acceptance Criteria:**

**Given** the nightly risk-weighted rotating batch
**When** coverage is confirmed
**Then** **every design has been compared against real Ghost at least once**
**And** the rotation front-loads the designs most likely to diverge — anything sticky or fixed, the Koenig card
treatments, member-state-dependent sections, announcement bars and edge rails
**And** the comparison's **exclusion regions** are honoured: the post and page body, Portal's floating button,
Ghost's announcement strip, native comments, the search overlay, and any region the site's own code injection
touches
**And** animations are frozen for the comparison
**And** *(from Story 7.34, 2026-12-08)* the proof is read off `fidelity.yml`'s own nightly runs: the batch is a function of the date (`tonight`
in `tools/fidelity/cases.mjs`), tested to bring every design up twice in any thirty nights, so what is proved here is that GitHub ran them
**And** *(from Story 7.34's Review, 2026-12-08)* an approved difference (`tools/fidelity/approved.json`) does not pass a later, bigger one (DW-434)
**And** **the CI lane is a costed line item, not an aside**.

**Owner test:** none. · **Verification:** T1 and T3 (R-82).

### Story 15.4: The manual performance gate

As the performance claim,
I want it measured on the reference machine,
So that the number means something.

**Acceptance Criteria:**

**Given** NFR-1's reference environment — a mid-tier laptop at 4× CPU throttle — and the 40-section fixture
**When** the gate is run before release
**Then** editor TTI < 3 s (p75 of 10 timed runs, **warm**), all canvas interactions hold **60 fps** (p95 frame
time ≤ 16.7 ms, **no long task > 50 ms** over a 3-second trace), control-change render < 100 ms, and dashboard LCP
< 2 s
**And** the gate is **manual-only and never run on CI**, because a shared runner is not that machine and 4×
throttle on it is not reproducible — **a CI number would be noise presented as a gate**
**And** a cold first visit is **measured but not gated**.

**Owner test:** none. · **Verification:** the reference laptop.

### Story 15.5: Reliability — alarms and the restore drill

As the product's own safety net,
I want recovery exercised before launch rather than after an incident,
So that PITR is a capability rather than a setting.

**Acceptance Criteria:**

**Given** the production Supabase project
**When** reliability is verified
**Then** **Postgres point-in-time recovery is enabled for user work-product and a restore drill is exercised**
**And** **Supabase spend-cap alarms and usage dashboards** exist, with usage alerts at **60 / 80 / 95%** of
included quotas
**And** the autosave offline queue retries with backoff, and deploys are idempotent with immutable artifacts
**And** Sentry covers app and server, with structured deploy logs carrying per-stage timing and gscan output —
**and no user content, no Ghost credentials and no `codeinjection_*`, ever**.
**And** a failed scheduled job reaches a person: the account purge (which answers 500 when an account failed) and the site-health cron report each failure to Sentry as an error with an alert the owner receives, never only a red line in Vercel's log (DW-46).

**And** *(given an owner by Story 7.18c's Review, 2026-10-20)* a save the platform refuses for good outside the sync route's
own answers — a 413 for a body over the request limit — is no Retrying for ever: it is decided which such statuses are a
refusal no retry cures, in the owner's words if a new sentence is needed (DW-383)
**And** *(the same)* an editor left open on a deleted project stops asking the lock route each heartbeat, whose insert is
refused and logged as a 502 every 15 s (DW-385)
**And** *(the same)* a first opener whose save goes out before its first lock answer and meets the sync route's 423 never
rewrites the shared on-device record its holder keeps — the journal emptied in memory, as `land()` does (DW-386)
**And** *(given an owner by Story 7.19's Review, 2026-10-26)* Manage keys says a save's failures that are ours in the
Safety net's words — an unreachable site by its address, a store that will not answer as `keys_failed`, a site disconnected
mid-save landing as `keysGone` does — for all three keys alike (DW-388)
**And** *(given an owner by Story 7.20b's Review, 2026-11-24)* the snapshot orphan purge (`/api/cron/purge-snapshots`,
which answers 500 when a theme failed) reaches a person as the account purge does, and a warning email refused for good
is told from one that may yet go (DW-392); its due query pages without naming every id it tried once noticed themes are
counted in hundreds (DW-393); a site reconnected in the seconds before its warning is sent gets none (DW-394); and a late
warning's words agree with its later date, in the owner's words (DW-395)
**And** *(given an owner by Story 7.25's Review, 2026-11-27)* the per-site advisory lock's cost is measured against the pooler:
every `withSiteLock` hold pins one pooler backend for its span and every waiter one for up to 30 s, with no cap on concurrent
holds (`max_connections` 60 on production) — either concurrent holds are capped below the pool size, or the lock becomes a lease
row taken and released in two short statements, which pins nothing (DW-408)
**And** *(given an owner by Story 7.32's Review, 2026-12-07)* what History records stays true after a failure of ours: Re-activate never
records one version live over another's files — an upload Ghost kept whose answer was lost replaced them under the same name (DW-427) — and
a ship whose last write failed never leaves two versions marked Live (DW-428)
**And** *(given an owner by Story 7.33's Deploy, 2026-12-08)* every open package security alert on GitHub is updated away or dismissed
there with its reason, the pinned gscans' trees (AD-34) included (DW-430)
**And** *(given an owner by Story 7.35's Review, 2026-12-08)* an older commit is never published over a newer one, however late its checks end (DW-435)
**Owner test:** none. · **Verification:** a real restore drill on the production project (R-82).

### Story 15.6: G1 and G2, measured rather than asserted

As the only gate on the ease-and-play half of the product thesis,
I want the two goals measured with real people,
So that they are gates rather than aspirations.

**Acceptance Criteria:**

**Given** a **moderated 8-user test**
**When** it runs
**Then** it produces both p75 figures: **G1 first-deploy time**, instrumented and met on the connect path, and
**G2 the never-lose-content play loop**, green on the preservation gate
**And** **E15 owns the measurement and cannot waive it**, while the paths being measured belong to E3 (connect,
where the credential deferral is what makes G1's ten minutes reachable) and E5 (the play loop)
**And** because the app ships **no analytics and no telemetry**, this is necessarily a **manual or moderated
measurement**
**And** the beauty half of the thesis **carries no gate at all and is marked as ambition** — this is recorded so
it is not mistaken for one.

**Owner test:** yes (he runs or observes the sessions).

### Story 15.7: The Ghost(Pro) launch gate

As the one claim in this product nobody has observed,
I want a real Ghost(Pro) Starter payload captured,
So that the Preview-only path stops being documented-as-untested.

**Acceptance Criteria:**

**Given** a Ghost(Pro) Starter site — a trial suffices — **which the owner acquires when this gate opens**
**When** the gate runs
**Then** what **`GET /admin/config/` actually returns** is captured and recorded as a fixture
**And** **the Preview-only detection is verified against that recording**
**And** **a deploy attempt against T4 fails with the friendly Starter message and sets Preview-only**, and a
successful deploy elsewhere clears it — the clause carried forward from the E4/E7 joint gate
**And** **clearing this gate is what releases any marketing aimed at Ghost(Pro) users**, and the docs Hosting
Requirements page, which may not ship claiming verified Ghost(Pro) behaviour until then
**And** it is a **blocking gate before public launch**.
**And** the captured payload decides whether B15 may name the tier ('Ghost(Pro) Starter') or keeps 'this plan' (DW-60).
**And** on the same Starter site the editor's Content API reads answer VERIFY-AT-BUILD's three questions — whether an edge 429 carries `access-control-allow-origin`, the edge's limits against `REQUEST_CEILING` and the 60 s cache, and whether the `*.ghost.io` admin origin serves the Content API like the public domain (AD-23, DW-249).
**And** the **Ghost 5 pass** runs at this gate, before public launch (R-238, DW-326). The owner spins up a fresh Ghost 5 server, and everything postponed when T3 was retired on 2026-10-04 runs on it: every `T1 and T3` verification, the probe scripts' GHOST5 legs, and a re-recording of the frozen `ghost5` fixtures. NFR-7's 5.x claim is tested again, not assumed.
**And** before `tools/probe/record-mode-resolution.py` runs again on any server, its three cleanup gaps are closed (DW-332, from Story 6.5's Review, 2026-10-05): the upload sits inside the `try`, an interrupt during the restore still returns the article to draft, and the publish fallback is triggered by the missing `scheme-dark` body class rather than by the page's status alone.
**And** *(given an owner by Story 7.23a's Review, 2026-11-25)* each deploy records the Ghost major it was compiled for, and the History drawer's Roll back of a version compiled for a major the site has since left is refused, warned or allowed as this pass decides — the Ghost 5 server is the one place both majors meet (DW-401).
**And** *(given an owner by Story 7.29's Dev, 2026-12-01 — DW-421, word for word)* Ghost(Pro)'s theme-size limit is measured on a Ghost(Pro) site that uploads themes — this story's Create decides how to reach one (T4 Starter cannot upload a theme; no Publisher site, T2, is provisioned) — and recorded in MEASUREMENTS; if it is lower than `THEME_BUDGET`'s 45 MiB, the budget is recomputed by R-310's rule (90% of the lowest observed, whole MiB down) and the owner asked first.
**And** *(from Story 7.35's Create, owner, 2026-12-08, R-325)* **the joint gate's Ghost(Pro) half runs here**: on a Ghost(Pro) site that takes themes (T2, Publisher), the pilot
project deploys, rolls back and round-trips its routes, as step 134 of the production walk does on T1

**Owner test:** yes. · **Verification:** a real Ghost(Pro) Starter site (T4). · **Note:** the owner already
holds this as an action item with a trigger — buy the Starter trial when E13 closes and E14 opens.

### Story 15.8: The Test → Live cutover

As the launch itself,
I want the three record sets carried across,
So that the public board does not reset to zero on launch day.

**Acceptance Criteria:**

**Given** go-live
**When** the cutover runs
**Then** a **fresh infrastructure set is provisioned as Live** — new Supabase project, Vercel production
environment, live Dodo — and takes over the production domains
**And** the existing pre-launch stack, **including Ghost targets T1–T4, becomes the permanent Test environment**
on test domains — a **costed line item, not a pre-launch expense that ends at GA**
**And** exactly **three record sets are exported from Test and imported into Live**: **suggestions**, their
**votes**, and the **dogfood project** that builds Inflozo's own Ghost theme. **Everything else starts empty.**
**And** **the admin claim migrates with them**, or the live board is unmoderated on day one
**And** from the first customer onward, **all testing runs exclusively against Test; real-user data exists only in
Live**
**And** legal pages, including the Refund & Cancellation page, are live.
**And** Live's key-store connection is born narrow: `SUPABASE_DB_POOLER_URL` connects as a login role holding only the `vault` and `private` grants DW-49 lists, with a migration, a SCHEMA.sql block and an RLS-TEST assertion that it holds nothing else (DW-49).
**And** *(DW-440, from Story 8.3's Review, 2026-12-09)* an account cannot hold image files the meter does not count for more than a night, however many uploads it starts and leaves: the `assets` bucket holds each file to what an upload can be, and what is signed for is counted or swept within the day.

**Owner test:** yes. · **Verification:** the real cutover (R-82).

*Exit:* **Definition of Done (§4) met** — every FR implemented; **every category owner gate passed**, one per
category, the shell block's three included; every design green on the render matrix and the accessibility scan;
every emitted theme green on the quality gate; ten starters deployable end to end to all Ghost deploy targets;
marketing site live with the full gallery; billing verified with real Dodo test-mode → live-mode transactions;
rollback verified; docs complete; **the Ghost(Pro) gate cleared**; and **G1 and G2 measured, not asserted**.

---

## Validation

Run at step 4 and checked mechanically rather than by eye, because a coverage list cannot audit itself.

| Check | Result |
|---|---|
| **FR coverage** | **132 of 132.** Every FR in §5 is cited by at least one story's `FRs:` line. Extracted from the PRD and matched against the story metadata by script; nothing missing, nothing invented. |
| **Epic ownership** | 132 assigned, matching §8 exactly, with the **four** documented splits (FR-P1 per email, FR-Q6 format vs surface, FR-C1 connect vs first deploy, FR-G1/G4/G5/G6 shell block vs gated pipeline) and no others. **FR-C1 was missed on the first pass and added by the step-6 stress test, finding F5.** |
| **UX-DR coverage** | **22 of 22.** UX-DR2–UX-DR22 are cited by name in the stories that implement them. **UX-DR1 is discharged structurally rather than by citation:** **every owner-tested story that has a drawn surface names the frame it is built from**, verified by script over the metadata blocks — which is what R-74 asks for. The only owner-tested stories carrying no frame are E15's launch gates, which are procedures the owner runs rather than screens. |
| **Owner-test verdict** | **Every** story metadata block carries an explicit `Owner test:` verdict — the check is *all of them*, never a count — so no story is ambiguous about whether R-80 applies to it. |
| **Story sizing** | **266 stories.** Every story is scoped to one build session. The library runs are the R-85 shape at the owner's ruled sizing — four designs per story, the first story's four being the two [Free] plus two Pro. |
| **Starter template** | The architecture specifies **none** — the repo is greenfield and its structure is the spine's Structural Seed, which is Story 1.1. There is therefore no "set up from starter template" story to write, and its absence is deliberate rather than an omission. |

**Four of the skill's own checks fail against §8, and each is overruled by it rather than worked around.**

1. **"Tables only when needed."** Overruled for **Story 1.2** by §8's explicit whole-model instruction. §7.5 is a
   sketch; without one schema story every later epic carries an un-storied migration, and `notifications` in
   particular is written by E3, E7 and E12 long before E13 renders it.
2. **"No technical-layer epics."** Overruled for **E0, E4 and E15**. E0 is two blocking spikes that exist because
   this document has twice been damaged by building on an unverified premise; E4 is the runtime every one of the
   466 designs is authored against; E15 owns the launch gates.
3. **"No file churn across epics."** Overruled for **E1/E13** (the dashboard) — §8's cut line names exactly what
   is in and out and E13 closes it — and for **E4/E5** (the canvas), where FR-H5's contract and the canvas work
   are a deliberate work split with a single owner.
4. **"No forward dependencies."** Overruled for **E4 → E7**, which is the **E4/E7 joint compile gate**, recorded
   as **Story 7.35** *(this line named 7.33, which is compile CI; Story 7.33's review, 2026-12-07)* rather than restructured away; and for **A25 → FR-Q7**, where A25's owner gate cannot open
   until E7's card module emits. Both are §8's design.

**Within-epic story order was checked in one direction only, and that is deliberate.** Each story depends on
previous stories and never on later ones. The library epics are the strongest case: a category's stories open in
order, each after the previous is done, and no two category stories are ever in flight at once.

---

## Questions for the owner

**Both answered on 2026-09-04. The stories above are adjusted to match.** One new question follows from the
second ruling, and it is the only thing on this page still open.

### 1. How many designs should one library story carry? — ANSWERED

> **Ruled: "Four per story 2 free and 2 pro designs"** *(owner, 2026-09-04)*

**Applied.** Every story in every category carries **four designs** — a final story takes the remainder — and
**a category's first story is designs #1–4: its two [Free] designs plus its first two Pro**. The library is
therefore **126 stories**: 12 in the shell block and 114 in the gated pipeline, across 33 categories and 466
designs, all derived from `tools/export-roster.py`.

**One thing worth stating, because it is what the ruling can and cannot mean.** "2 free and 2 pro" describes a
category's **first** story only. It cannot describe the later ones: ruling **R-17** fixes `[Free]` as *exactly*
the first two designs of every category and nothing else, so a category holds two Free designs in total and both
are in its first story. Every later story is four Pro designs. **If you meant to change the Free tier itself —
more than two Free designs per category — say so and I will raise it properly**, because that would move FR-G2,
Appendix F.1, the derived Free count and FR-L3's exit sheet together, and it is not a change to make quietly.

**What the ruling improved, and it is not only cosmetic:** the Free pair now ships in a category's **first**
story rather than being split across the first two, so a Free account has something placeable in that category
the moment its first story lands.

*(**R-212**, owner, 2026-09-28 — Story 5.24's Create, Question 2, built at Story 5.24a's Dev: R-17 as amended on
2026-08-28 makes a category's two [Free] designs the owner's pick, not #1 and #2, so "designs #1–4" above no longer
describes a first story. Each first story builds the owner's pair plus two Pro designs, the pick trading places with the
design the plan had put there; every later story is still Pro, and `tools/doc-audit.py` holds the plan to the picks.)*

### 2. Does Dodo already send the annual renewal reminder? — ANSWERED

> **Ruled: "It does not. We need to send automated reminders for subscriptions"** *(owner, 2026-09-04)*

**Applied.** FR-P1's condition is resolved: the annual renewal reminder is **email #6, unconditional**, and
**Story 12.8 is unblocked and rewritten to build it** — sent automatically ahead of the charge, driven off the
subscription's own renewal date, idempotent so a webhook replay never sends a second copy, and carved out of
FR-P2's no-nudge rule as one of exactly two carve-outs.

### 3. Should the reminder cover monthly subscriptions too, or annual only? — ANSWERED

> **Ruled: "Only annually"** *(owner, 2026-09-04 — recorded as **R-89**)*

**Applied,** and it turned out to matter more than the question suggested. **This reverses the monthly leg of a
decision you took on 2026-08-20**, which was *30 days (annual) / 7 days (monthly)*. The 30-day annual reminder
stands; the 7-day monthly one is not built. No database change was needed — `renewal_reminders` and its key are
unchanged, and monthly rows are simply never written. **Say the word if you want the monthly leg back.**

### What the propagation actually found — and one correction to the answer above

**Ruling 2 was landed in the PRD, and checking the repository first changed what got written.** Grepping for the
old claim, as standing rule 7 requires, turned up two things this run had not been told:

1. **Dodo *does* have an "Upcoming Renewal Reminder"** — but it is **~2 days ahead and off by default**
   (`MEASUREMENTS.md` §23c, `SCHEMA.sql`). So "Dodo does not send it" is right about **what matters** — the
   timing is far short of a statutory annual notice, and it is off unless someone turns it on — but it is **not**
   literally true, and writing it into the PRD as a flat fact would have been exactly the external-platform claim
   standing rule 1 exists to stop. **The PRD now states the timing, not a denial**, and the outcome is unchanged:
   Inflozo sends its own at 30 days and leaves Dodo's on, because the two fire at different moments.
2. **You had already decided this on 2026-08-20.** Round 4 settled it, `renewal_reminders` is already in
   `SCHEMA.sql` with `(user_id, period_end)` as its never-send-twice rule, AD-33 already carries the cron, and
   `ARCHITECTURE-SPINE.md` already said **six** transactional emails. **Only the PRD had not been told** — which
   is precisely the R-79 failure class, and it is now closed.

**Landed as R-88 and R-89:** `prd.md` FR-P1, FR-P2, §7.6 item 6 and §8's E12 line · `SCHEMA.sql`'s comment ·
`MEASUREMENTS.md` §23c, **annotated rather than rewritten**, because a dated decision is not edited to match a
later one · the ruling ledger in `reconcile-designs-decisions.md` §A16 · and Story 12.8 above.

---


*End of the epic breakdown. Generated at step 6 from PRD §8, `ARCHITECTURE-SPINE.md`,
`reconcile-designs-decisions.md` §A10/A13/A14/B, and the `ux-Inflozo-2026-09-03` spine pair, against the design
export as it stood on 2026-09-04. Every count on this page was derived by `tools/inventory-gen.py` and
`tools/export-roster.py` at generation time and is a snapshot of a derivation, never a maintained value.*
