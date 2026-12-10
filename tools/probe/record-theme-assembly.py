#!/usr/bin/env python3
"""Stories 7.1 to 7.29's recorder — the five pilots, compiled by `compileTheme` to the formatting contract with the
`package.json` it writes, since Story 7.3 every standard template synthesized where untouched, since Story 7.4 the
pairing's fonts, the licences and the stripped stylesheet with one section's dark hook, since Story 7.5 the theme's
`main.js` behind its `defer` tag and its `README.md`, and since Story 7.6 Ghost's article around each post's sections and
WebP `srcset`s, rendered by a REAL Ghost (T1); Story 7.3's paywall mechanism, on two hand-written probe themes; and since
Story 7.7 the gscan gate (`@inflozo/theme-compiler/gate`): a customer's words, inert to gscan, read on a real page, and
Ghost 6's own checker answering three probe uploads as the gate says; since Story 7.8 the emitted-theme quality gate
(`qualityGate`) against Ghost's own pages, a planted probe, and Ghost's Casper and Source as its negative control; since
Story 7.10 promoted settings in Ghost's own Design panel; since Story 7.11 the three dark built-ins every theme
declares — Color scheme, Dark accent color and Dark logo — each changed in Ghost and drawn on the next load; and since
Story 7.12 the locale files every theme ships — `en.json`, and the project language's beside it — read by Ghost under its
own Publication Language, and what Ghost does with a label 5.4.3 cannot parse; and since Story 7.13 `cards.css` on every
theme and a designed callout, toggle and gallery switched off in Ghost's own card bundle, styled and run by the theme's
own `cards.css` and `cards.js` — `cards.js`'s first real Ghost; and since Story 7.16b (§83) a Routes Manager template the
compiler writes FLAT, drawing its section at a static route added to T1's own `routes.yaml` (put back and read back byte for
byte), where the same template hand-wrapped in the entry form — `{{#post}}` and the article — draws nothing (F1); and since
Story 7.16c (§84) a collection's and a channel's templates LISTED — the collection listing its own `limit:` of the posts it
owns and Home none of them, and one `noindex` guard naming a feed-less channel's context beside a tag's (F1–F5); and since
Story 7.29 (§94) the owner's pictures bundled into the theme — four WebP files named from the picture's hash, served byte for
byte and picked by width in a real browser — and the theme's real size limits on T1 and in our store, a theme at
`THEME_BUDGET.zip` accepted by both.

    python3 tools/probe/record-theme-assembly.py
    LOCAL_ONLY=1 python3 tools/probe/record-theme-assembly.py   # step 20's local half alone: no T1, no store, no key read

It takes no flags. Like every recorder here, an argument it does not know is NOT a no-op: any argument prints this
text and exits, so `--help` uploads nothing. Run it only on the owner's go in the session itself, and in the main
session — never through a subagent (RESET-PROTOCOL.md § Ghost; the classifier refused a subagent's approved writes at
Story 5.24c).

T1 ONLY (R-238, owner, 2026-10-04): T3 was hacked and retired from testing, so no Ghost 5 leg runs; §72 says that half is
DW-326's, at Story 15.7. Both gscans still run locally, so the Ghost 5 checker judges the theme before anything uploads.

WHY (R-82, standing rule 1). `compileTheme` writes every section to a partial named by its layer, a boundary comment
`{{!-- {Layer name} · {Category} · {Design} --}}` before each invocation, `default.hbs` around `{{{body}}}`, a
`screen.css` that opens with the token block — all formatted over the DOM to a contract that claims it never changes
what renders — and `package.json` (Story 7.2). Since Story 7.3 it compiles every standard template, an untouched one
from its Synthesis Default, an archive's designed page 2 inside `{{#is "paged"}}`, `<main id="site-main">` around
`{{{body}}}`, FR-H2's `noindex` guard in `default.hbs`'s head, and a designed paywall as `partials/content-cta.hbs` with
no explicit `{{> "content-cta"}}`. Since Story 7.4 it ships the pairing's pool woff2 files in `assets/fonts/`, preloaded
and faced in `default.hbs`'s head through one `{{asset}}` address each, each family's licence at the root, and a
`screen.css` whose token block declares AD-18's two `--gh-font-*` variables and a section's dark override on its hook.
Since Story 7.5 it writes `assets/js/main.js` (`bundle()` of `core` and every declared module that has a file — `core`
alone on the pilots, whose `nav-drawer` and `member-form` have none yet and ship at rest) behind `MAIN_JS_TAG`, a `defer`
tag in `default.hbs`'s head after the stylesheet, and `README.md`'s Scripts section. `cards.js` is uploaded by §81's own
tree (step 17): the pilots design no card. Since Story 7.6 every template whose
matrix row opens `{{#post}}` wraps its sections in `POST_ARTICLE` — `<article class="{{post_class}}{{#unless access}}
post-access-{{visibility}}{{/unless}}">` — and every `srcset` candidate carries `format="webp"`; since Story 7.12 it
writes `locales/en.json` (the catalog's English) and, for a project language other than `en`, that language's file beside
it, every value judged by `overrideRefusal`. `check-snapshots` holds the compiled tree in CI; until a real Ghost reads
it, that Ghost reads it as claimed is a hypothesis.

  1. It compiles, through Node 24's type stripping and `tools/pilot-theme.mjs` (the project CI holds): the site doc's
     A1 #1, Home's A4 #13 · A17 #1 (main feed) · A22 #1, Home's page 2's A17 #1 (index.hbs), post.hbs's A24 #1 and an
     A22 #1 with Home's content, so it hoists to `partials/sections/shared/`; Tag's page 2 (A17 #1 at `per-row: two`)
     over an untouched Tag page 1, so `tag.hbs` splits; and an Author page whose one A17 #1 is hidden, so `author.hbs` is
     its layout line alone and its page 2 carries `noindex`. Two words come from this run's nonce: a PAGE word, A4 #13's
     eyebrow, and a LAYER word, in every layer name, which reaches only the boundary comments. One layer name is hostile
     (`--}}` then markup then `{{@site.title}}`), and A22 #1's text carries AD-5's shapes. Paper, the English strings.
     Story 7.4: Paper's pairing (D1) and the pool's own files, on a Light + Dark project, A4 #13's Background set to
     Contrast in Dark — so the theme carries fonts, licences and one hook.
     The compile is handed a theme — `THEME_NAME` · `1.0.0` · a fixed description — and a `posts_per_page` of
     min(12, the published total − 1, each chosen archive's count − 1), so `/page/2/`, the tag's and the author's page 2
     exist. The tag and the author are the ones with the most published posts; the run is void when either has fewer
     than two. `package.json` is compiled, never scaffolded.
  2. It adds the scaffold — new files only, named for the story that owns it: a stand-in `page.hbs` (Story 10.79's:
     GS110's page-builder switch — the compile leaves an untouched `page.hbs` the library cannot fill out, Story 7.3's
     Question 1, ruled option 1, so the stand-in stays until A24 sits on `page.hbs`) — `SCAFFOLD`, from
     tools/pilot-theme.mjs, the copy CI's clean-verdict control uses. Since Story 7.13 the compiler writes
     `assets/css/cards.css` itself (D12's two widths on tokens, on every theme), so the scaffold no longer carries one. It gates
     the theme through the PRODUCT gate (Story 7.7: `gscanGate`, through Node 24, as `compiled()` calls
     tools/pilot-theme.mjs): an empty, unblocked verdict — 0 errors AND 0 warnings, after mapping — on gscan 4.49.7 at
     `v5` and 6.4.2 at `v6`, or nothing uploads; the gate naming anything the scaffold does not answer is a question for
     the owner, never a widened scaffold. Each checker's own
     `GS001-DEPR-*` rules are among them, so no helper Ghost deprecates uploads (Story 7.6).
  3. BEFORE THE UPLOAD, under the site's own theme: `GET themes/` gives that theme's `package` — it must carry no marker
     and no 750 width in its `image_sizes` (the controls' premise), and its `card_assets` is recorded; the picture's
     `size/w750/` is redirected to the original; and the `cards.min.css?v=` hash `{{ghost_head}}` writes on `/` is
     read. The picture is the newest published post's feature image (the Content API's `feature_image:-null`), hosted
     on T1; with none — T1's posts carry Ghost's sample pictures from static.ghost.org — the run uses its own, a
     1000-px-wide PNG of a few KB attached to no post (owner, 2026-10-06, Story 7.2's Question 4): this month's
     `/content/images/YYYY/MM/inflozo-probe-rendition.png` if a run already uploaded it, else it uploads one. That
     happens after `start_guard` and the local controls, so a run about to be refused writes nothing.
  4. On T1, behind record-shim.py's `start_guard`, the theme is uploaded and activated INSIDE the `try` whose `finally`
     is `restore_and_delete` (DW-332: the probe's name is the zip's, known before the upload, so an upload whose answer
     is lost is still deleted), and `/` read until it shows the page word. It then reads `/`, `/page/2/`, the newest
     published post, the gated post and the newest public post (Story 7.6), `/page/{last}/` and `/page/{last+1}/`
     (`last` = the Content API's published total over `posts_per_page`, rounded up), `/tag/{t}/` and its page 2,
     `/author/{a}/` and its page 2, `/{nonce}-missing/`, `GET themes/`, and the picture's `size/w750/` and `size/w751/`,
     each also with `format/webp/` (Story 7.6).
  5. ROWS, on each page: the page word where Home draws A4 #13; every placed section's root class, once each, in doc
     order; no `{{`, `}}`, `{{!--`, C0 character or layer word in the HTML; A22 #1's hostile text as its literal
     characters; `<html lang>` equal to the site's locale. Story 7.2's: the probe's `package` deep-equals the compiled
     `package.json`, marker included; `/` lists exactly `posts_per_page` A17 #1 cells; `/page/{last}/` answers 200 and
     `/page/{last+1}/` 404; `size/w750/` is served at that path; and the `cards.min.css?v=` hash equals step 3's whenever
     the site theme's `card_assets` is `true`. Story 7.3's: the tag's page 1 draws A17 #1 at `data-per-row="three"` and
     its page 2 at `"two"`; the author's page 2 carries `<meta name="robots" content="noindex">` inside `<head>` and its
     page 1 does not; the tag's page 2 carries none; every theme page has exactly one `<main id="site-main">`, the page's
     section roots inside it and the header's outside; Ghost's canonical on the author's page 2 is its own URL, once —
     which is why the theme writes none; and `/{nonce}-missing/` answers 404 with Ghost's own error page (`error-content`)
     and none of this theme's `screen.css`, because the compiled tree carries no `error.hbs` (Question 1, ruled).
     Story 7.4's: `/`'s head carries two preloads, each `as="font" type="font/woff2" crossorigin` and each `href`, verbatim,
     the `src` of an `@font-face` rule in the page's own `<style>`; every font address answers 200 as `font/woff2` with
     the sha256 `pool.json` records; each `/LICENSE-{family}.txt` answers 200 with its family's licence as compiled; the
     served `screen.css` equals the compiled one byte for byte, with both `var(--gh-font-…, …)` forms, the base rule and
     the `[data-instance="<hook>"]` rules; and A4 #13's root on `/` carries `data-instance="<hook>"`, the hook computed
     here through `hookOf(sectionKey('home', …))`.
     Story 7.5's: `/`'s head carries the theme's script tag exactly once, as Ghost renders `MAIN_JS_TAG` —
     `<script defer src="/assets/js/main.js?v=…"></script>`; that address answers 200 with a JavaScript content type
     (recorded as served), and its body is the compiled `main.js`, byte for byte. gscan reads `.js` too (`read-theme.js`,
     both pinned versions — `GS060-JS-GUA` matches in it; corrected at Story 7.7, whose dated notes sit under §74 and §75),
     so `main.js` is among what the local gate checks.
     Story 7.6's (§75): the gated post (`/probe-gated-post/`) signed out and the newest PUBLIC post (the Content API's
     `filter=visibility:public`) each carry exactly one `<article>`, the page's section roots inside it and the header's
     outside, its class Ghost's `post_class` computed here from the Content API's record of that post — `post`, then
     `tag-<slug>` per tag in the API's order, then `featured` and `no-image` where they apply — ending ` post-access-
     <visibility>` on the gated post and with nothing after it on the public one; every theme page's `<body>` class
     carries Ghost's template class (`home-template` on `/`, `post-template` on a post, `tag-template tag-<t>` and
     `author-template author-<a>` on the archives, `paged` on each page 2) and never the bare class `post`; every theme
     page's `<head>` carries Ghost's generator meta once and Portal's `portal.min.js` script once; every `data-portal` on
     `/` matches `PORTAL_PAGE` (read from the library, never restated), their count recorded; the picture's
     `size/w750/format/webp/` answers 200 as `image/webp` at its own path; and A1 #1's More label on `/` prints the English
     "More" from the shipped `en.json` (§75 recorded `nav.more`, Ghost's answer for a key no locale file holds; Story 7.12
     turned it).
  6. THE CONTROLS (standing rule 2), each voiding the run: the layer word IS in the uploaded templates and the hostile
     layer name is in the uploaded `home.hbs`, so their absence from every page is the comments' doing; the `noindex`
     meta IS in the uploaded `default.hbs` and no `error.hbs` is; every page read is this run's theme — `/` by its page
     word, the others by the same `screen.css?v=` asset hash `/` carried; every page 2 read answers 200; the site
     theme's `package` lacks the marker; and `size/w751/` — a width no theme declares — is redirected to the original,
     as `size/w750/` was before the upload. Story 7.4's: `/assets/fonts/{nonce}.woff2` and `/LICENSE-{nonce}.txt` answer
     404, so a 200 is the file's own; and A17 #1's root on `/` carries no hook. Story 7.5's: `main.js` and its tag ARE in
     the uploaded tree before anything uploads, and `/assets/js/{nonce}.js` answers 404, so the 200 is `main.js`'s own.
     Story 7.6's: the uploaded `post.hbs` carries `POST_ARTICLE` and every uploaded `srcset` asks for WebP; no uploaded
     file writes a generator meta or names `portal.min.js`, so both are `{{ghost_head}}`'s; `locales/en.json` and no other
     locale file is uploaded (Story 7.12), so the label row reads `en.json`;
     the Content API says the gated post is not public and the other is; `/` carries at least one `data-portal`; and
     `size/w751/format/webp/` — a width no theme declares — is redirected to the original.
  7. Its `finally` is record-shim.py's `restore_and_delete` — the previous theme re-activated and read back, the probe
     theme DELETED and read back, whichever step failed.
  8. THE PAYWALL MECHANISM (Story 7.3, settling MEASUREMENTS §15b's library rule): two HAND-WRITTEN probe themes, never
     compiled, each behind its own `start_guard` and `restore_and_delete`, read `/probe-gated-post/` signed out. The
     POSITIVE carries `partials/content-cta.hbs` with this run's marker, invokes one other partial from `default.hbs`,
     and invokes `content-cta` nowhere: the marker renders, and Ghost's own `gh-post-upgrade-cta` does not. The CONTROL
     is the same theme with that one invocation removed, so it invokes no partial at all: Ghost's own
     `gh-post-upgrade-cta` renders and the marker does not, as in §15b. Premise: the Content API says the post is not
     public. Every read is that theme's own (a `<meta>` naming it and the nonce). Both carry the scaffold's two widths
     and their own two `--gh-font-*` reads (`PROBE_FONTS_CSS`, Story 7.3's bytes), since they have no `screen.css`.

  9. STORY 7.7 (§76) — A CUSTOMER'S WORDS ON A REAL GHOST: the page word is the nonce's word, then the four brace-free
     words gscan counts as errors (`currency_symbol @site.lang @labs.members ghost.url.api`), and the layer word carries
     `currency_symbol`; every earlier row still finds `/` by the nonce's word, its first part. The CONTROLS: the uploaded
     templates carry each word's inert form (`currency&#95;symbol`, `&#64;site.lang`, `&#64;labs.members`,
     `ghost&#46;url.api`) and none raw, and the local gate gave an empty verdict on both checkers. The ROW: `/` renders A4
     #13's eyebrow as exactly the typed words.
 10. STORY 7.7 (§76) — GHOST 6'S OWN CHECKER AGAINST THE GATE: three probe uploads under their own names, none activated,
     each deleted in a `finally` that encloses its upload (`restore_and_delete`), the active theme read back after each.
     (a) The compiled pilot theme, unscaffolded and (since Story 7.13, which compiles one) its `cards.css` taken out, so
     the two Koenig width rules fire as §76 recorded them: T1 answers 200, and the `errors` on its theme record carry the same codes
     and `fatal` flags as `runGscan(files, 6)`'s errors (`GS050-CSS-KGWF`, `-KGWW`). Its `warnings` are empty in
     production (Ghost's `validate.js`), while the gate reports `GS110-NO-MISSING`: the row records both, and a warning
     list T1 does return must match. (b) A fatal probe — the pilot theme plus `custom-probe-fatal.hbs` invoking
     `{{> "no-such-partial"}}`: T1 answers 422 `ThemeValidationError`, its `errors[0].details.errors` (Ghost's
     `errorDetails`, as `@tryghost/mw-error-handler` 1.0.13 writes it) carry the gate's codes and flags — `GS005-TPL-ERR`,
     fatal, with the two `GS050`s — the gate's verdict is blocked, and `GET themes/` lists no such theme. (c) The cascade
     probe — the pilot theme with `config.custom.probe_setting`, a two-option select whose `visibility` is `"true"`, read
     once in `default.hbs`: T1 answers 200 with `GS010-PJ-PARSE` and the cascade, the same codes as `runGscan`'s, and
     `gscanGate` returns one `package_check_failed` naming `probe_setting`. Premise: the active theme's custom settings
     read the same before and after.
 11. STORY 7.8 (§77) — THE QUALITY GATE AGAINST GHOST'S OWN PAGES: before anything uploads, `qualityGate` (Paper's pack,
     the library on disk) gives the uploaded tree an empty verdict, or the run stops for the owner. After the upload,
     axe-core — the version `QUALITY_RULES` follows, refused if another is installed — runs `QUALITY_RULES`' own axe ids
     in jsdom (`tools/pilot-theme.mjs`'s `axeOn`, the one CI runs) over `/`, `/page/2/`, a post, the busiest tag and the
     busiest author as Ghost served them: no violation. Each page's heading levels, consecutive repeats collapsed, are
     one of `readPages`' alternatives for its template. `<html lang>` is the site's locale (step 5's row).
 12. STORY 7.8 (§77) — THE PROBE: `inflozo-probe-quality`, the uploaded tree plus an `<h4>` carrying the nonce and an
     `<a href="#"></a>` right after A24 #1's invocation in `post.hbs`. Locally the gate reports exactly `heading_skip`
     and `name_missing` for `post.hbs`; uploaded, activated and read on the newest post, axe-core reports exactly
     `heading-order` and `link-name`. In a `finally` that encloses the upload, the site's theme is activated again and
     the probe deleted (`restore_and_delete`), and the active theme read back.
 13. STORY 7.8 (§77) — THE NEGATIVE CONTROL: Ghost 6.58.0's npm tarball (read only) gives Casper and Source; gscan 6.4.2
     at `v6`, their own Ghost's checker, passes each 0/0 (the CONTROL), and `node tools/quality-gate.mjs` fails each on at
     least one rule, every finding located at its line in the theme's own source. Their stylesheets' warnings through the
     root `stylelint.config.mjs` are counted and recorded, never gated.

 14. STORY 7.10 (§78) — PROMOTED SETTINGS ON A REAL GHOST (FR-Q3, FR-Q4): four trees compiled under one name,
     `inflozo-probe-custom-settings` — `start` (the pilots with A4 #13's Primary action and Headline size, its Sub, A17
     #1's Title on Home and the accent promoted, `tools/pilot-theme.mjs`'s `pilotSettings`, plus the controls fixture's
     feature row with its picture promoted and no picture of its own), `restarted` (Headline size moved to Display on the
     canvas — a new start), `without_sub` and `bare` — each gated 0/0 on both pinned gscans and the start's quality verdict
     empty, every declared key read in its own tree, before anything uploads. On T1, behind `start_guard`: `bare` first
     (a CONTROL — nothing listed, so every value read is this run's); `start`, and `GET custom_theme_settings/` lists
     each key at its start; the page draws each start (both root attributes, the two texts, `--setting-accent`, no
     picture element); a `PUT` per kind — Medium, two texts, the accent, the picture — reaches the page; the button off
     hides Headline size in Ghost and its reader draws the start while Ghost still stores Medium (a CONTROL); Sub
     emptied leaves the page; `restarted` keeps every stored value under its new default; `without_sub` loses Sub, and
     `start` again brings it back at its start (Questions 1 and 2's facts). Its `finally` activates `bare`, which clears
     the probe's stored settings — Ghost deletes a theme's files and never its `custom_theme_settings` rows (read in
     source, 6.58.0 `themes/storage.js` `destroy`) — then `restore_and_delete`. Since Story 7.11 every one of the four
     trees also declares the three dark built-ins (after the user's settings), which the bare tree declares too, so the
     run puts them back to the bare tree's starts at its start (the CONTROL then reads them there) and in its `finally`.

 15. STORY 7.11 (§79) — THE THREE DARK BUILT-INS ON A REAL GHOST (FR-Q5, AD-17): two trees compiled under one name,
     `inflozo-probe-dark-built-ins`, with no user setting — `light_only` (the pilots on a Light only project) and
     `light_dark` — each gated 0/0 on both pinned gscans with an empty quality verdict, each declaring exactly the three
     built-ins and reading each, their `default.hbs` byte-identical, before anything uploads. On T1, behind `start_guard`,
     with the site's logo read first: `light_only`, its built-ins put to their starts (a CONTROL then lists them there),
     and `/` carries `scheme-light`; a `PUT` of Color scheme Auto writes no class, Dark writes `scheme-dark`, and Chromium
     reads `/` resolving dark on a light and a dark device (the dark ground, the dark accent Ghost seeded); a `PUT` of the
     Dark accent color reaches the head and `--accent`; a `PUT` of the Dark logo (a published post's own picture, its URL
     free of the characters Handlebars writes as entities) with the site's logo cleared stamps no picture and draws the
     header's wordmark; with the site's logo then set to the run's picture, the stamped logo picture draws the Dark logo
     pinned Dark and Ghost's logo
     pinned Light; then `light_dark` is deployed and Ghost keeps every stored value under the new start (Question 2's
     fact). Its `finally` puts the built-ins back to their starts, restores the site's logo and reads it back (a CONTROL),
     then `restore_and_delete`.

 16. STORY 7.12 (§80) — THE LOCALE FILES ON A REAL GHOST (FR-Q6, FR-Q8, DW-142, VERIFY-AT-BUILD 32): the pilots compiled
     in German with `tools/pilot-theme.mjs`'s `PILOT_DE` overrides and in Russian, under `inflozo-probe-locales`, each
     gated 0/0 on both pinned gscans with an empty quality verdict before anything uploads — `en.json` and `de.json` with
     equal key sets, and the Russian tree carrying a whole face (§D.b). Three probe trees are made from the German one,
     never compiled: `valid` adds one `post.hbs`-only label (`{{t "post.share"}}`, "Teilen" in its `de.json`), and
     `broken_default` and `broken_post` are `valid` with `Mehr {` on `nav.more` (printed by `default.hbs`'s header on every
     page) or `Teilen {` on `post.share` (printed on a post only) — both passed by both gscans locally (no ICU check, a
     row), which is why Inflozo's own judge must stop them. On T1, behind `start_guard`, the site's Publication Language
     read first: the German tree under locale `de` prints "Mehr" and the reading time in German (`<html lang>` the CONTROL);
     under `fr`, which no file names, it prints `en.json`'s "More" (VERIFY-AT-BUILD 32's file fallback); then, under `de`,
     `valid` answers 200 on `/` and a post with both labels (the CONTROL twin), `broken_default` errors both pages, and
     `broken_post` errors the post while `/` answers 200 — each status and the page's first words recorded (DW-142's
     observation; the source reading is a 400, `IncorrectUsageError`). Its `finally` puts the site's locale back and reads
     it back (a CONTROL), then `restore_and_delete`.

 17. STORY 7.13 (§81) — `cards.css` AND `cards.js` ON A REAL GHOST (FR-Q7, FR-J2, FR-J3, AD-18): the pilots compiled
     under `inflozo-probe-cards` with a designed callout, toggle and gallery (`CARD_PROBE`, each one value off its start),
     §73's scaffold beside them, gated 0/0 on both pinned gscans — every `GS050-CSS-KG*` rule the three restore answered by
     Ghost's own copy in `cards.css` — with an empty quality verdict, and `card_assets.exclude`, `cards.css`'s copied
     chunks, `cards.js`'s two scripts and the head's link order held before anything uploads. Under the site's own theme
     first, Ghost's `cards.min.css` and `cards.min.js` carry the three (the CONTROL). On T1, behind `start_guard`: the tree
     uploaded and activated; `/` links `cards.css` before `screen.css`, both before `{{ghost_head}}`'s bundle; `cards.css`
     and `cards.js` answer at their `{{asset}}` addresses byte for byte as compiled (a script the theme does not carry
     answers 404, the CONTROL), `LICENSE-ghost.txt` as compiled; Ghost's `cards.min.css` no longer carries the three while
     the bookmark's chunk stays (the CONTROL), and `cards.min.js` neither the toggle's nor the gallery's script while
     audio's or video's stays (the CONTROL). Then Chromium reads `record-cards.py`'s style-guide page (C.4's article as a
     Ghost page, a draft) through its preview link, rendered by the stand-in `page.hbs`: the toggle opens on a click, every
     gallery image's flex is its own width over height, the callout's emoji is hidden, the toggle's corner is the pack's
     `--radius-card` and the gallery's gap the Loose gutter's — and with the theme's `cards.js` refused, the toggle stays
     shut and nothing proportions (the CONTROL). Its `finally` is `restore_and_delete`, the site's theme read back.

 18. STORY 7.16b (§83) — A ROUTES MANAGER TEMPLATE AT ITS STATIC ROUTE (F1, DW-126): the pilots with `custom-probe-template.hbs`
     designed (A22 #1, its heading this run's ROUTE word), compiled with the route naming it, so the file is the ROUTE form —
     flat, no `{{#post}}`, no article — under `inflozo-probe-route-template`; and its CONTROL tree, `inflozo-probe-route-entry`,
     the same with that one file hand-wrapped in the entry form (`{{#post}}` + `POST_ARTICLE`). Both gated 0/0 on both pinned
     gscans before anything uploads. T1's own `routes.yaml` is read and kept, and `/inflozo-probe-template/` must answer 404
     (the CONTROL). On T1, behind `start_guard`: the route tree uploaded and activated, T1's file uploaded with ONE line added
     under `routes:` (as `routesYaml` spells it), the address read until it draws A22 #1 with the ROUTE word; then the control
     tree uploaded and activated, the address answering 200 with the header drawn and none of A22 #1, the word or an article.
     Its `finally` uploads T1's own file back and reads it back byte for byte, then `restore_and_delete`; the address answers
     404 again.

 19. STORY 7.16c (§84) — A COLLECTION'S AND A CHANNEL'S TEMPLATES, LISTED (F1–F5, FR-H2, FR-H3, DW-344): read only first, a
     Primary tag with posts on both sides of it — two or more of its own, so the collection has a page 2, and as many as
     possible among Home's newest — and a relative window in days cut in a gap of two days between two posts' ages. The
     pilots with `custom-probe-list.hbs` holding A17 #1 UNFLAGGED on the collection `/inflozo-probe-list/` (that tag,
     `limit: 1`) — the rule makes it the main feed (`lists`) — `custom-probe-bare.hbs` holding A22 #1 alone on the channel
     `/probe-channel/` (the window, `limit: 1`; its path carries no `inflozo` because its context reaches `default.hbs`'s
     guard and the fingerprint scan refuses the builder's name), and `tag.hbs` with its one feed hidden, compiled under
     `inflozo-probe-list-template` and gated 0/0 on both pinned gscans, its guard `{{#is "tag, author, probe-channel"}}`
     checked before anything uploads. Read only on the Content API: the index filter lists exactly, by id, the posts whose
     primary tag EXISTS and is not the collection's — Ghost's SQL (`post.js:291-310`), so a post with no primary is in
     neither `primary_tag:x` nor `primary_tag:-x` (DW-364, found by §84's first run) — the channel's window lists exactly the
     posts published inside it, and a malformed filter answers 400 (the CONTROL). Both addresses answer 404 first (the CONTROL). On T1, behind `start_guard`: the tree uploaded and
     activated, `/` read under T1's own routing and showing a post the collection will take (the CONTROL); T1's
     `routes.yaml` replaced by `routesYaml`'s file for the probe routing; then the collection lists exactly one post, whose
     Primary tag is that tag, and has a page 2 with no `noindex` (the CONTROL: a listed template with a feed adds no
     context); `/` lists none of the collection's posts; the channel's page 1 carries no `noindex` and its page 2 does; and
     the busiest tag's page 1 carries none and its page 2 does; and, where T1 publishes a post with no primary tag, it is on
     none of Home's pages nor the collection's while its own address answers (the index OWNS it in memory — DW-364; with
     none, a printed note). Its `finally` uploads T1's own file back and reads it back byte for byte, then
     `restore_and_delete`; both addresses answer 404 again.

 20. STORY 7.29 (§94) — THE OWNER'S PICTURES IN THE THEME, AND THE THEME'S REAL SIZE LIMITS (FR-J3, FR-J5, FR-K5, AD-12, R-310):
     LOCALLY, before anything uploads (and alone under `LOCAL_ONLY=1`, which reads no key and reaches nothing but the pinned
     Ghost tarball on npm): Chromium (the repository's Playwright) makes the probe picture with AD-12's own encoder,
     `canvas.toBlob('image/webp', 0.82)` — a 2400 × 1600 original and its 400, 800 and 1600 px renditions drawn from the decoded
     original — each WebP decoding at its width; Ghost 6.58.0's three `theme.uploadLimits` are read in its pinned tarball with
     the lines that read them. The pilots and `picture-probe-design.json` beside this file — never a library design: one `<img>`
     with an image prop and `sizes="100vw"`, held to `validateDesign` and `assembleEntry` — placed on Home with the picture as
     Story 8.1's contract hands it (its `hash` the original's sha256, its objects in a made-up owner's folder), compiled under
     `inflozo-probe-pictures`: `themeFailures`, both pinned gscans 0/0 and the quality gate empty; exactly the four
     `assets/images/{hash16}[-{key}].webp` files, each the very bytes Chrome made; `src` the original's `{{asset}}` and `srcset`
     the four candidates ascending, `sizes` untouched, no `image_sizes` candidate and no address; the compile's record naming
     the picture. The PRODUCT's zip (`zipTheme`) weighed by `themeBudget`, inside; the LARGEST theme — the same tree and one
     incompressible file sized until the product's zip is exactly `THEME_BUDGET.zip` — judged inside and, one byte heavier,
     over (the CONTROL), gated 0/0; the per-entry probe (one zero entry one byte past the source's limit, FIRST, then the tree)
     and its 1 MiB control built and read back as an unzipper meets them — both headers' sizes, every byte zero, the CRC; and
     Chromium picking 400w at a 400 px viewport and 1600w at 1600 px (DPR 1) over the compiled partial served locally. Read in
     source, so the unpacked total is never probed: `onEntry` (`@tryghost/zip`'s `extract.js:175-188`, gscan's 3.5.0, identical
     to Ghost's 3.5.1) refuses an entry's declared size before writing it but sums the total entry by entry, and `extract-zip`
     2.0.1 writes each entry before reading the next — so nine 500 MiB entries would write about 4 GiB to T1 first.
     On T1, behind `start_guard`, ONE `finally` enclosing every upload (`restore_and_delete` over every §94 name): the picture
     theme uploaded and activated, `/` read until it shows the page word; the probe `<img>`'s `src` and `srcset` name the four
     files at Ghost's asset addresses, each answering 200 with the bundled bytes; a planted candidate for a file the theme does
     not carry answers 404 (the CONTROL); Chromium at 400 and 1600 px reads `currentSrc` naming `-400` and `-1600`, each
     decoded at that width. Then the limits: the per-entry probe answered `ENTRY_TOO_LARGE` with `limitBytes` the source's, its
     1 MiB control accepted; a POST declaring `Content-Length` one byte past Ghost's compressed limit answered nginx's 413 before
     any byte of its body is sent, the same POST carrying a ~1 KiB zip that is no theme answered otherwise (the CONTROL); and the
     largest theme accepted, none of them activated. After the restore: the site's theme active, no §94 theme installed, and
     T1's `routes.yaml` byte for byte as §94 found it (nothing here writes it). In OUR STORE (production, R-82): the project's
     `fileSizeLimit` through the Management API (`SUPABASE_ACCESS_TOKEN`), then the largest theme put to
     `deploy-artifacts/probe-theme-budget/{nonce}.zip` with the service key (`SUPABASE_SECRET_KEY`) — the path free first (the
     CONTROL) — read back byte for byte, removed in a `finally` and read back absent. The record holds 90% of the lowest limit
     observed in each dimension, whole MiB down, beside `THEME_BUDGET` and what the ruled table assumed, and says plainly when a
     limit was observed lower or the budget sits above the rule.

What it writes to the SERVER: three theme uploads, their activations and deletes; Story 7.8's quality probe, its
activation and delete; Story 7.7's three probe uploads, none activated, and their deletes; the `w750` rendition, and the one
`w750` WebP rendition, Ghost saves the first time it is asked for each; and — only when T1 hosts no picture of its own —
one probe picture, which stays (Ghost's API deletes no picture); Story 7.10's probe theme, uploaded and activated for
each tree it deploys (the bare theme, `start`, `restarted`, `without_sub`, `start` again, and the bare theme to clear it),
its own `custom_theme_settings` written through Ghost's API and cleared again before it is deleted; Story 7.11's probe
theme, uploaded and activated Light only and then Light + Dark, its three built-ins written through Ghost's API and put
back to their starts before it is deleted; the site's logo (`PUT settings/`), set to the run's picture for the Dark
logo rows, restored and read back in a `finally`; and Story 7.12's probe theme (`inflozo-probe-locales`), uploaded and
activated four times (German, `valid`, `broken_default`, `broken_post`) and deleted, with the site's Publication Language
(`PUT settings/` `locale`) set to `de`, `fr` and `de` and put back and read back in a `finally`; and Story 7.13's probe
theme (`inflozo-probe-cards`), uploaded, activated and deleted; and Story 7.16b's two probe themes
(`inflozo-probe-route-template`, `inflozo-probe-route-entry`), each uploaded, activated and deleted, with T1's own
`routes.yaml` (`POST settings/routes/yaml/`) given one line and put back and read back byte for byte in a `finally`; and
Story 7.16c's probe theme (`inflozo-probe-list-template`), uploaded, activated and deleted, with T1's `routes.yaml` replaced
by `routesYaml`'s file for the probe routing and put back and read back byte for byte in a `finally`; and Story 7.29's five
probe uploads, every one deleted in one `finally` that encloses them and the site's theme read back — `inflozo-probe-pictures`
(activated), `inflozo-probe-entry-limit` (refused, leaving gscan's extraction directory in T1's tmp, empty: its zero entry
is first), `inflozo-probe-entry-control` and `inflozo-probe-largest` (a zip of exactly `THEME_BUDGET.zip`), neither
activated, and `inflozo-probe-compressed-control` (a ~1 KiB zip that is no theme) — plus one POST declaring a body one byte
past Ghost's compressed limit, of which no byte is sent — no content, no other site setting, no key; the style-guide page is
read through its preview link and never written. In our STORE (production, Story 7.29): one object of exactly
`THEME_BUDGET.zip` bytes put to `deploy-artifacts/probe-theme-budget/{nonce}.zip`, read back, removed in a `finally` and read
back absent; the Management API is only read. Keys are read by variable name and no URL that carries one is printed. To disk
it writes MEASUREMENTS.md §94 alone, replacing an earlier §94 of its own so a re-run re-records; §70 to §84 stay Stories
7.1's to 7.16c's records (§82 is `record-routes.mjs`'s, Story 7.16a's), and §85 to §93 other recorders' and stories'. The
Ghost 5 half is DW-326's, and Ghost(Pro)'s theme limit DW-421's.
"""
import os, re, io, sys, json, time, html, uuid, base64, struct, hashlib, datetime, secrets, shutil, zipfile, subprocess, tarfile, tempfile, importlib.util
import http.client, urllib.error, urllib.parse, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
MEASUREMENTS = os.path.join(ROOT, '_bmad-output', 'planning-artifacts', 'architecture',
                            'architecture-Inflozo-2026-08-19', 'MEASUREMENTS.md')
COMMAND = 'python3 tools/probe/record-theme-assembly.py'
THEME_NAME = 'inflozo-probe-theme-assembly'   # Ghost names a theme by its zip's filename (VERIFY-AT-BUILD 30)
# package.json's identity, handed to the compile (Story 7.2); the description must pass themeFailures' fingerprint scan
THEME = {'name': THEME_NAME, 'version': '1.0.0', 'description': 'The five pilots, compiled'}
SECTION = '94'   # §70 to §84 stay Stories 7.1's to 7.16c's records (§82 is record-routes.mjs's, Story 7.16a's); §85 to §93 are other recorders' and stories'
# Story 7.7: the four brace-free words gscan counts as errors (its spec's Facts 7), typed after the nonce's page word, and
# the inert form the runtime's escaper writes for each (`GSCAN_INERT`, AD-36)
TYPED = 'currency_symbol @site.lang @labs.members ghost.url.api'
INERT = {'currency_symbol': 'currency&#95;symbol', '@site.lang': '&#64;site.lang', '@labs.members': '&#64;labs.members',
         'ghost.url.api': 'ghost&#46;url.api'}
POOL = os.path.join(ROOT, 'packages', 'library', 'fonts', 'pool.json')
MARKER = 'inflozo'   # FR-J13's marker key, THEME_MARKER in packages/theme-compiler
C0 = re.compile(r'[\x00-\x08\x0b\x0c\x0e-\x1f]')


def _load(name, file):
    spec = importlib.util.spec_from_file_location(name, os.path.join(HERE, file))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


shim = _load('record_shim', 'record-shim.py')
contexts = _load('record_contexts', 'record-contexts.py')
core = _load('run_verify_core', 'run-verify-core.py')
Void = contexts.Void

COMPILE = r'''
const root = process.env.ROOT
const pilots = await import(`${root}/tools/pilot-theme.mjs`)
const lib = await import(`${root}/packages/library/src/index.ts`)
const rt = await import(`${root}/packages/section-runtime/src/index.ts`)
const { POST_ARTICLE, THEME_MARKER } = await import(`${root}/packages/theme-compiler/src/index.ts`)
const { MAIN_JS_TAG } = await import(`${root}/packages/library/src/modules.ts`)
if (THEME_MARKER !== process.env.MARKER) throw new Error(`the recorder reads the marker as ${process.env.MARKER}, the compiler writes ${THEME_MARKER}`)
const words = { pageWord: process.env.PAGE_WORD, layerWord: process.env.LAYER_WORD }
const find = pilots.library()
const { files, templates, pageTwo, instanceIds } = pilots.compilePilots(words, { theme: JSON.parse(process.env.THEME), postsPerPage: Number(process.env.PER_PAGE), find })
// the root classes each page places, in doc order — an untouched page 1 its Synthesis Default, a page 2 pageTwoStack's
// (Story 7.3); the site doc's split as the compiler splits it: headers before {{{body}}}, A3 footers after
// (isSiteFooter), hidden instances never
const stacks = pilots.pageStacks(templates, pageTwo, find)
const roots = (instances, keep = () => true) => instances.filter((i) => !i.hidden && keep(i)).map((i) => i.designId.replace('/', '-'))
const order = Object.fromEntries(Object.entries(stacks).map(([page, instances]) => [page, roots(instances)]))
order['default.hbs'] = roots(stacks['default.hbs'], (i) => !lib.isSiteFooter(i.designId))
order['default.hbs#footers'] = roots(stacks['default.hbs'], (i) => lib.isSiteFooter(i.designId))
// Story 7.4: A4 #13's hook, by the runtime's one builder and hash — the key the editor hashes for Home's page 1
const a4 = templates['home.hbs'].instances.find((i) => i.designId === 'a4/13')
process.stdout.write(JSON.stringify({
  // a font is bytes, and JSON carries text: each crosses as base64 and is written back as the bytes it was
  files: Object.fromEntries(Object.entries(files).map(([p, b]) => [p, typeof b === 'string' ? b : { base64: Buffer.from(b).toString('base64') }])),
  order, failures: pilots.themeFailures(files, instanceIds), hostileLayer: pilots.HOSTILE_LAYER,
  hostileText: Object.values(pilots.HOSTILE_TEXT), hook: rt.hookOf(rt.sectionKey('home', a4.instanceId)), base: rt.BASE_CSS,
  // Story 7.5: the tag as the compiler writes it — the recorder's premise reads it, never a copy of its own
  mainTag: MAIN_JS_TAG,
  // Story 7.6: the article and Portal's pages as the compiler and the library spell them — read, never restated
  postArticle: POST_ARTICLE, portalPage: lib.PORTAL_PAGE.source,
  // Story 7.7: §73's scaffold, the one copy CI's clean-verdict control uses too
  scaffold: pilots.SCAFFOLD,
}))
'''


def compiled(nonce, per_page):
    """The compiled pilot theme, the classes each template places in order, and the check CI runs on it."""
    # Story 7.7: the four brace-free words gscan counts as errors follow the nonce's word, and the layer word carries
    # currency_symbol — every earlier row finds `/` by the nonce's word, so it stays the first part
    words = {'PAGE_WORD': f'Page{nonce} {TYPED}', 'LAYER_WORD': f'Layer{nonce} currency_symbol'}
    run = subprocess.run([core.node24(), '--input-type=module', '-e', COMPILE], capture_output=True, text=True, timeout=180,
                         env={**os.environ, 'ROOT': ROOT, 'PER_PAGE': str(per_page), 'THEME': json.dumps(THEME),
                              'MARKER': MARKER, **words})
    if run.returncode != 0:
        raise Void(f'the compile did not run:\n{run.stderr[-1500:]}')
    out = json.loads(run.stdout)
    out['files'] = {p: base64.b64decode(b['base64']) if isinstance(b, dict) else b for p, b in out['files'].items()}
    if out['failures']:
        raise Void('the compiled theme fails the check CI holds it to:\n      ' + '\n      '.join(out['failures']))
    return {**out, 'page_word': f'Page{nonce}', 'layer_word': f'Layer{nonce}', 'typed_page': words['PAGE_WORD']}


# D12's two Koenig widths, for the two HAND-WRITTEN paywall probes, which are no compiled theme and carry no screen.css —
# so these bytes stay theirs, byte for byte as Story 7.3 uploaded them: since Story 7.13 the compiler writes every theme's
# own `cards.css` (on tokens, `KOENIG_WIDTHS`), and the scaffold no longer carries one. Never shrink or share this: a
# probe without the two widths fails gscan's GS050-CSS-KGWW/-KGWF (memory: the paywall probes voided at 7.4 on it)
CARDS_CSS = '.kg-width-wide { max-width: 1000px; }\n.kg-width-full { max-width: 100%; }\n'
# The two HAND-WRITTEN paywall probes are no compiled theme and carry no screen.css, so they keep the two Ghost
# custom-font reads they uploaded at Story 7.3 — their own GS051 answer, byte for byte what they carried then. The
# compiled theme's scaffold stays without them: its screen.css answers GS051 (Story 7.4's first T1 run voided here,
# 2026-10-08, when the probes still borrowed CARDS_CSS for it)
PROBE_FONTS_CSS = ('body { font-family: var(--gh-font-body, var(--font-body)); }\n'
                   'h1, h2, h3 { font-family: var(--gh-font-heading, var(--font-heading)); }\n')


def scaffold(c):
    """New files only, each named for its story; never a compiled file changed. `package.json` is compiled (Story 7.2).
    The files are tools/pilot-theme.mjs's `SCAFFOLD` — Story 10.79's stand-in `page.hbs` alone, which reads GS110's
    page-builder switch until A24 sits on `page.hbs` (the owner's ruling on Story 7.1's Question 1; the compile leaves an
    untouched `page.hbs` out, Story 7.3's Question 1). Since Story 7.13 `cards.css` is compiled on every theme (DW-334)."""
    added = c['scaffold']
    clash = [p for p in added if p in c['files']]
    if clash:
        raise Void(f'the scaffold would replace compiled files: {clash}')
    return {**c['files'], **added}


# Story 7.7: the PRODUCT gate, through Node 24 — each tree on both pinned checkers: gscan's raw results (`runGscan`, the
# one caller of gscan) and the verdict (`gscanGate`). A font crosses as base64 and is written back as the bytes it was.
GATE = r'''
const gate = await import(`${process.env.ROOT}/packages/theme-compiler/gate/index.ts`)
const chunks = []
for await (const c of process.stdin) chunks.push(c)
const trees = JSON.parse(Buffer.concat(chunks).toString('utf8'))
const out = {}
for (const [name, enc] of Object.entries(trees)) {
  const files = Object.fromEntries(Object.entries(enc).map(([p, b]) => [p, typeof b === 'string' ? b : Buffer.from(b.base64, 'base64')]))
  out[name] = {}
  for (const major of Object.keys(gate.GSCAN).map(Number)) {
    const raw = await gate.runGscan(files, major).catch((e) => ({ failed: String(e?.message ?? e) }))
    out[name][major] = { gscan: gate.GSCAN[major].version, checkVersion: gate.GSCAN[major].checkVersion, raw, verdict: await gate.gscanGate(files, major) }
  }
}
process.stdout.write(JSON.stringify(out))
'''


def gated(trees):
    """Each tree — `{name: files}` — through the product gate on both pinned checkers: `{name: {major: {gscan, checkVersion,
    raw, verdict}}}`, majors as strings. A checker that failed is a Void, never a pass (standing rule 2)."""
    enc = {n: {p: b if isinstance(b, str) else {'base64': base64.b64encode(b).decode()} for p, b in f.items()} for n, f in trees.items()}
    run = subprocess.run([core.node24(), '--input-type=module', '-e', GATE], input=json.dumps(enc), capture_output=True, text=True,
                         timeout=600, env={**os.environ, 'ROOT': ROOT})
    if run.returncode != 0:
        raise Void(f'the gate did not run:\n{run.stderr[-1500:]}')
    out = json.loads(run.stdout)
    for name, majors in out.items():
        for major, r in majors.items():
            if 'failed' in r['raw']:
                raise Void(f'gscan {r["gscan"]} (Ghost {major}) failed on {name}: {r["raw"]["failed"]}')
            v = r['verdict']
            print(f'    gate {name}: Ghost {major} via gscan {r["gscan"]} ({r["checkVersion"]}) -> {len(v["errors"])} error(s) / '
                  f'{len(v["warnings"])} warning(s){" — BLOCKED" if v["blocked"] else ""}')
    return out


def clean(local, name):
    """An empty, unblocked verdict on both checkers, after mapping. Anything the gate names is a question for the owner,
    never a widened scaffold."""
    loud = {m: [f'{f["code"]} {f.get("rule", "")}'.strip() for f in r['verdict']['errors'] + r['verdict']['warnings']]
            for m, r in local[name].items() if r['verdict']['errors'] or r['verdict']['warnings']}
    if loud:
        raise Void(f'the gate names findings on {name} ({loud}) — STOP AND ASK the owner before the scaffold grows (the spec\'s Ask First)')
    return [{'major': m, 'gscan': r['gscan'], 'checkVersion': r['checkVersion'], 'errors': 0, 'warnings': 0} for m, r in local[name].items()]


def site(c, page):
    """A page's root classes in doc order: the site doc's headers, the page's own, the site doc's footers."""
    return c['order']['default.hbs'] + c['order'][page] + c['order']['default.hbs#footers']


def rows(page, body, c, want, locale, asset_v):
    """[(ok, page, what, detail)] for one page."""
    out = []
    text = html.unescape(re.sub(r'<[^>]+>', ' ', body))
    if want.get('page_word'):
        out.append((c['page_word'] in body, page, "the page word (in A4 #13's eyebrow on Home) is on the page", c['page_word']))
    # the FIRST class token: a root may carry a modifier beside its root class ({root}--x, the class rule)
    got = [cls for cls in re.findall(r'class="(a\d+-\d+)(?:\s|")', body)]
    out.append((got == want['roots'], page, 'every placed section\'s root class, once each, in doc order', f'{got} (expected {want["roots"]})'))
    for what, bad in (('`{{`', '{{' in body), ('`}}`', '}}' in body), ('`{{!--`', '{{!--' in body),
                      ('C0 character', bool(C0.search(body))), ('layer word', c['layer_word'] in body)):
        out.append((not bad, page, f'no {what} in the HTML', 'absent' if not bad else 'PRESENT'))
    if want.get('hostile'):
        flat = re.sub(r'\s+', ' ', text)
        for t in c['hostileText']:
            out.append((re.sub(r'\s+', ' ', t) in flat, page, 'A22 #1\'s hostile text as its literal characters', t))
    lang = re.search(r'<html[^>]*\blang="([^"]*)"', body)
    out.append(((lang.group(1) if lang else None) == locale, page, '`<html lang>` is the site\'s locale', f'{lang.group(1) if lang else None!r} (site {locale!r})'))
    v = re.search(r'/assets/css/screen\.css\?v=([0-9A-Za-z_-]+)', body)
    out.append((v is not None and (asset_v is None or v.group(1) == asset_v), page, 'CONTROL — this run\'s theme (screen.css asset hash)', v.group(1) if v else None))
    return out, (v.group(1) if v else None)


CARDS_V = re.compile(r'/public/cards\.min\.css\?v=([0-9A-Za-z_-]+)')   # card-assets.js: base64url of a SHA-256
RESIZED = ('.jpg', '.jpeg', '.png', '.webp')   # extensions Ghost's image transform resizes, so a w750 can be served


def landed(g, path):
    """(HTTP status, the path the request ended on). urllib follows Ghost's redirect, so a size Ghost refuses lands on
    the original picture (handle-image-sizes.js, `redirectToOriginal`)."""
    req = urllib.request.Request(g.url + path, headers={'User-Agent': 'inflozo-probe'})
    try:
        with urllib.request.urlopen(req, timeout=45) as r:
            r.read()
            return r.status, urllib.parse.unquote(urllib.parse.urlparse(r.geturl()).path)
    except urllib.error.HTTPError as e:
        return e.code, urllib.parse.unquote(urllib.parse.urlparse(e.geturl()).path)


def fetched(g, url):
    """(HTTP status, Content-Type, the body's bytes) for a path or an address on the site — a font or a stylesheet is read
    as bytes, never decoded (Story 7.4)."""
    u = urllib.parse.urlparse(html.unescape(url))
    req = urllib.request.Request(g.url + u.path + (f'?{u.query}' if u.query else ''), headers={'User-Agent': 'inflozo-probe'})
    try:
        with urllib.request.urlopen(req, timeout=45) as r:
            return r.status, r.headers.get('Content-Type', ''), r.read()
    except urllib.error.HTTPError as e:
        return e.code, e.headers.get('Content-Type', ''), e.read()


PRELOAD = re.compile(r'<link rel="preload" href="([^"]+)" as="font" type="font/woff2" crossorigin>')
# Story 7.5: MAIN_JS_TAG as Ghost renders it — `{{asset}}` resolved to the theme's address with its mixed-case `?v=` hash
MAIN_TAG = re.compile(r'<script defer src="(/assets/js/main\.js\?v=[0-9A-Za-z_-]+)"></script>')
JS_TYPES = ('application/javascript', 'text/javascript')
FACE_SRC = re.compile(r"src: url\(([^)]+)\) format\('woff2'\);")


def root_tag(body, cls):
    """The start tag of the page's first root whose first class is `cls`, or ''."""
    m = re.search(r'<[a-z]+\s[^>]*?\bclass="' + re.escape(cls) + r'"[^>]*>', body)
    return m.group(0) if m else ''


def attrs_of(tag, *names):
    """The attributes a row tests, as the tag carries them, on one line — the evidence a table cell can hold. Story 7.10's
    review (2026-10-10): `tag[:110]` of a multi-line start tag broke §78's table and was cut before the attribute tested."""
    found = [m.group(0) for n in names for m in [re.search(re.escape(n) + r'="[^"]*"', tag)] if m]
    return ' '.join(found) if found else f'none of {", ".join(names)}'


def theme_package(g, name):
    """A theme's parsed package.json as Ghost's `GET themes/` returns it (core/server/lib/package-json, `filter`)."""
    found = [t for t in g.api('GET', 'themes/')['themes'] if t['name'] == name]
    if not found:
        raise Void(f'GET themes/ lists no theme {name!r}')
    return found[0].get('package') or {}


NOINDEX = '<meta name="robots" content="noindex">'
MAIN = '<main id="site-main">'
SECTION_ROOT = re.compile(r'class="(a\d+-\d+)(?:\s|")')   # a section root's FIRST class token, as `rows` reads it


def archives(g):
    """Story 7.3: the tag and the author with the most published posts, as (slug, count) — the Content API's own total
    for the filter each archive lists (`tag:`, `author:`), so the count is the archive's."""
    picked = {}
    for kind, plural in (('tag', 'tags'), ('author', 'authors')):
        st, listed = g.content(f'{plural}/?limit=all&fields=slug')
        slugs = sorted(x['slug'] for x in ((listed or {}).get(plural) or []))
        if st != 200 or not slugs:
            raise Void(f'the Content API lists no {plural} (HTTP {st})')
        counts = []
        for slug in slugs:
            st, got = g.content(f'posts/?limit=1&fields=id&filter={kind}:{slug}')
            if st != 200:
                raise Void(f'the Content API did not count {kind} {slug!r}\'s posts (HTTP {st})')
            counts.append((((got.get('meta') or {}).get('pagination') or {}).get('total') or 0, slug))
        count, slug = max(counts)   # the most posts; on a tie, the last slug in code-unit order
        if count < 2:
            raise Void(f'T1\'s busiest {kind} ({slug!r}) has {count} published post(s) — its page 2 needs at least two')
        picked[kind] = (slug, count)
    return picked


def per_row(body):
    """A17 #1's `data-per-row` on the page's first A17 #1 root, or None."""
    root = re.search(r'<[a-z]+\s[^>]*?\bclass="a17-1"[^>]*>', body)
    m = root and re.search(r'\bdata-per-row="(\w+)"', root.group(0))
    return m.group(1) if m else None


def main_row(path, body, c, page):
    """One `<main id="site-main">`, the page's section roots inside it and the site doc's header roots before it."""
    count = body.count(MAIN)
    what = 'exactly one <main id="site-main">, the page\'s section roots inside it and the header\'s outside'
    if count != 1:
        return (False, path, what, f'{count} found')
    before, rest = body.split(MAIN, 1)
    inside = rest.split('</main>', 1)[0]
    got = (SECTION_ROOT.findall(before), SECTION_ROOT.findall(inside))
    want = (c['order']['default.hbs'], c['order'][page])
    return (got == want, path, what, f'before {got[0]}, inside {got[1]} (expected {want[0]}, {want[1]})')


# ── Story 7.6 (§75): Ghost's article, body class, head and Portal, the WebP rendition and the labels ──────────────────

def post_class(post):
    """Ghost's `{{post_class}}` for a Content API post record (`frontend/helpers/post_class.js`, identical in 5.0.0, 5.130.6
    and 6.58.0, read in source): `post`, then `tag-<slug>` per tag in order, then `featured`, then `no-image` when there is
    no feature image. `page` is a page's alone, and the recorder reads posts."""
    classes = ['post'] + [f'tag-{t["slug"]}' for t in (post.get('tags') or [])]
    if post.get('featured'):
        classes.append('featured')
    if not post.get('feature_image'):
        classes.append('no-image')
    return ' '.join(classes)


ARTICLE = re.compile(r'<article\b[^>]*>')
GENERATOR = re.compile(r'<meta name="generator" content="Ghost [^"]*"')
PORTAL_SCRIPT = re.compile(r'<script\b[^>]*\bsrc="[^"]*/portal\.min\.js[^"]*"')
DATA_PORTAL = re.compile(r'\sdata-portal="([^"]*)"')
SRCSET = re.compile(r'\ssrcset="((?:\{\{.*?\}\}|[^"{])*)"')   # a template's srcset value, each mustache (quotes and all) one unit


def article_row(path, body, c, want_class):
    """One `<article>`, its class `want_class`, the page's section roots inside it and the site doc's header roots before it."""
    what = ("exactly one <article>, its class Ghost's post_class computed from the Content API's record, the page's "
            "section roots inside it and the header's outside")
    found = ARTICLE.findall(body)
    if len(found) != 1:
        return (False, path, what, f'{len(found)} found')
    cls = re.search(r'\bclass="([^"]*)"', found[0])
    before, rest = body.split(found[0], 1)
    inside = rest.split('</article>', 1)[0]
    got = (SECTION_ROOT.findall(before), SECTION_ROOT.findall(inside), cls.group(1) if cls else None)
    want = (c['order']['default.hbs'], c['order']['post.hbs'], want_class)
    return (got == want, path, what, f'class {got[2]!r} (expected {want_class!r}); before {got[0]}, inside {got[1]}')


def body_classes(body):
    """The class tokens of the page's `<body>`, or []."""
    m = re.search(r'<body\b[^>]*\bclass="([^"]*)"', body)
    return m.group(1).split() if m else []


def served_as(g, path):
    """(HTTP status, the path the request ended on, its Content-Type) — `landed` with the type it was served as."""
    req = urllib.request.Request(g.url + path, headers={'User-Agent': 'inflozo-probe'})
    try:
        with urllib.request.urlopen(req, timeout=45) as r:
            r.read()
            return r.status, urllib.parse.unquote(urllib.parse.urlparse(r.geturl()).path), r.headers.get('Content-Type', '')
    except urllib.error.HTTPError as e:
        return e.code, urllib.parse.unquote(urllib.parse.urlparse(e.geturl()).path), e.headers.get('Content-Type', '')


def record(g, zipped, files, c, per_page, total, arch, nonce):
    print(f'\n{"=" * 72}\nGhost {g.major} — {g.url}\n{"=" * 72}')
    version = g.api('GET', 'config/')['config']['version']
    st, settings = g.content('settings/')
    locale = ((settings or {}).get('settings') or {}).get('locale')
    if st != 200 or not locale:
        raise Void(f'the Content API settings did not answer a locale (HTTP {st})')
    st, listed = g.content('posts/?limit=1&fields=url,title')
    post = ((listed or {}).get('posts') or [{}])[0]
    if st != 200 or not post.get('url'):
        raise Void(f'the Content API lists no published post (HTTP {st}) — there is no post page to read')
    post_path = urllib.parse.urlparse(post['url']).path
    compiled_pkg = json.loads(files['package.json'])
    last = -(-total // per_page)
    # the CONTROLS that hold before anything uploads: the words the pages must NOT show are in what is uploaded
    if not any(c['layer_word'] in b for p, b in files.items() if p.endswith('.hbs')):
        raise Void('the layer word is in no uploaded template — its absence from a page would prove nothing')
    if re.sub(r'[{}]', '', c['hostileLayer']) not in files['home.hbs']:
        raise Void('the hostile layer name is not in the uploaded home.hbs — the comment would hold nothing to drop')
    if 750 not in [v.get('width') for v in compiled_pkg['config']['image_sizes'].values()]:
        raise Void('the compiled image_sizes declares no 750 width — the rendition rows would prove nothing')
    # Story 7.3: the guard IS uploaded, so its absence from a page is Ghost's reading of it; and no error.hbs is, so the
    # 404 is Ghost's own page by the compile's doing
    if NOINDEX not in files['default.hbs'] or '{{#is "paged"}}' not in files['default.hbs']:
        raise Void('the uploaded default.hbs carries no noindex guard — its rows would prove nothing')
    if 'error.hbs' in files:
        raise Void('the uploaded tree carries an error.hbs — the 404 row would not be Ghost\'s own page')
    # Story 7.4: the hook IS on A4 #13's uploaded partial and its rules ARE in the uploaded screen.css, so the page rows
    # read what Ghost served of them; and the fonts and licences ARE in the tree, so a 200 there is theirs
    if not any(isinstance(b, str) and f'data-instance="{c["hook"]}"' in b for p, b in files.items() if p.startswith('partials/sections/')):
        raise Void('the uploaded partials carry no A4 #13 hook — the hook row would prove nothing')
    if f'[data-instance="{c["hook"]}"]' not in files['assets/css/screen.css']:
        raise Void('the uploaded screen.css carries no rule for the hook — the stylesheet row would prove nothing')
    if not any(p.startswith('assets/fonts/') for p in files) or not any(p.startswith('LICENSE-') for p in files):
        raise Void('the uploaded tree carries no font or no licence — the font rows would prove nothing')
    # Story 7.5: main.js and its tag ARE uploaded, so the script rows read what Ghost served of them
    if 'assets/js/main.js' not in files or files['default.hbs'].count(c['mainTag']) != 1:
        raise Void('the uploaded tree carries no main.js, or default.hbs does not carry its tag once — the script rows would prove nothing')
    # Story 7.6: the article and the WebP candidates ARE uploaded; no uploaded file writes Ghost's generator meta or Portal's
    # script, so a page carrying them has them from {{ghost_head}}; and (Story 7.12) en.json is uploaded and no other locale
    # file, so the label row reads en.json
    texts = {p: b for p, b in files.items() if isinstance(b, str)}
    if c['postArticle'] not in files['post.hbs']:
        raise Void('the uploaded post.hbs carries no POST_ARTICLE — the article rows would prove nothing')
    sets = [v for b in texts.values() for v in SRCSET.findall(b)]
    if not sets or any(re.search(r'\{\{img_url(?![^}]*format="webp")[^}]*\}\}', v) for v in sets):
        raise Void('the uploaded templates carry no srcset, or a candidate that does not ask for WebP — the WebP row would prove nothing')
    if any('name="generator"' in b or 'portal.min.js' in b for b in texts.values()):
        raise Void('an uploaded file writes a generator meta or names portal.min.js — the head row would not be {{ghost_head}}\'s')
    if sorted(p for p in files if p.startswith('locales/')) != ['locales/en.json']:
        raise Void('the uploaded tree does not carry locales/en.json alone — the label row would not read en.json')
    # Story 7.7: the customer's words ARE uploaded, each inert and none raw — so a page reading them back is the escaper's
    # doing, and the local gate's empty verdict on this tree is theirs
    hbs = [b for p, b in texts.items() if p.endswith('.hbs')]
    missing_inert = [w for w, inert in INERT.items() if not any(inert in b for b in hbs)]
    raw_left = [w for w in INERT if any(w in b for b in hbs)]
    if missing_inert or raw_left:
        raise Void(f'the uploaded templates lack the inert form of {missing_inert} or carry {raw_left} raw — the words row would prove nothing')
    portal_page = re.compile(c['portalPage'])
    st, got = g.content(f'posts/slug/{GATED.strip("/")}/?include=tags')
    gated_post = (((got or {}).get('posts') or [{}])[0])
    st2, got2 = g.content('posts/?limit=1&filter=visibility:public&include=tags')
    public_post = (((got2 or {}).get('posts') or [{}])[0])
    if st != 200 or gated_post.get('visibility') in (None, 'public'):
        raise Void(f'the Content API says {GATED} is {gated_post.get("visibility")!r} (HTTP {st}) — the gated article row needs a post that is not public')
    if st2 != 200 or public_post.get('visibility') != 'public' or not public_post.get('url'):
        raise Void(f'the Content API lists no public post (HTTP {st2}) — the public article row needs one')
    public_path = urllib.parse.urlparse(public_post['url']).path
    tag, author = arch['tag'][0], arch['author'][0]
    tag1, tag2, au1, au2 = f'/tag/{tag}/', f'/tag/{tag}/page/2/', f'/author/{author}/', f'/author/{author}/page/2/'
    missing = f'/{nonce}-missing/'
    previous = shim.start_guard(g)
    # {picture}: the newest published post's feature image, hosted on T1 — a width only the theme declares is served.
    # Found AFTER the guard and the local controls, because finding none uploads a file: a run about to be refused writes nothing.
    st, listed = g.content('posts/?limit=1&filter=feature_image:-null&fields=feature_image')
    picture = (((listed or {}).get('posts') or [{}])[0]).get('feature_image') or ''
    images, uploaded = f'{g.url}/content/images/', None
    if st != 200:
        raise Void(f'the Content API did not list posts with a feature image (HTTP {st})')
    if not picture.startswith(images) or not picture.lower().endswith(RESIZED):
        # T1's posts carry Ghost's sample pictures from static.ghost.org, so it hosts none of its own. The owner ruled
        # (2026-10-06, Story 7.2's Question 4) that the run uploads one: 1000 px wide, so w750 is a real downscale, a few
        # KB, attached to no post. Ghost's API deletes no picture, so the file stays — and is REUSED by every later run
        # that month (Ghost files an upload under /content/images/YYYY/MM/); a new month uploads one more.
        own = f'/content/images/{datetime.date.today():%Y/%m}/inflozo-probe-rendition.png'
        if landed(g, own) == (200, own):
            print(f'    the newest feature image is not T1\'s ({picture or "none"!r}) — reusing this month\'s probe picture {own}')
            picture = g.url + own
        else:
            print(f'    the newest feature image is not T1\'s ({picture or "none"!r}) — uploading the probe picture')
            st, up = g.upload_image(shim.make_png(1000, 10), 'inflozo-probe-rendition.png')
            picture = (((up or {}).get('images') or [{}])[0]).get('url') or ''
            if not picture.startswith(images):
                raise Void(f'the probe picture upload answered HTTP {st} with no T1 URL ({picture!r}) — there is no rendition to read')
            uploaded = urllib.parse.urlparse(picture).path
    rel = urllib.parse.unquote(urllib.parse.urlparse(picture).path)[len('/content/images/'):]
    original, sized = f'/content/images/{rel}', (lambda w: f'/content/images/size/w{w}/{rel}')
    # ── before the upload, under the site's own theme: the controls' premise ──
    site_pkg = theme_package(g, previous)
    site_cards = (site_pkg.get('config') or {}).get('card_assets')
    site_widths = [v.get('width') for v in ((site_pkg.get('config') or {}).get('image_sizes') or {}).values()]
    _, home = g.page('/')
    before = {'w750': landed(g, sized(750)), 'cards': CARDS_V.search(home)}
    premise = [
        (MARKER not in site_pkg, f'theme {previous}', 'CONTROL — the site theme\'s package carries no marker',
         f'keys {list(site_pkg)}'),
        (750 not in site_widths, f'theme {previous}', 'CONTROL — the site theme declares no 750 width', f'widths {site_widths}'),
        (before['w750'] == (200, original), sized(750), 'CONTROL — under the site theme, w750 is redirected to the original',
         f'HTTP {before["w750"][0]} at {before["w750"][1]}'),
        (site_cards is not True or before['cards'] is not None, '/', 'CONTROL — under the site theme, ghost_head links '
         'cards.min.css' + ('' if site_cards is True else ' (not read: its card_assets is not true, so the hash row is skipped)'),
         f'card_assets {site_cards!r}, ?v={before["cards"].group(1) if before["cards"] else None}'),
    ]
    for ok, page, what, detail in premise:
        print(f'    {"PASS" if ok else "FAIL"}  {page:<40} {what} — {detail}')
    if not all(ok for ok, *_ in premise):
        raise Void('A CONTROL FAILED before the upload — nothing here is a result')
    read = {}
    try:
        st, res = g._multipart('themes/upload/', [('file', f'{THEME_NAME}.zip', 'application/zip', zipped)])
        name = res['themes'][0]['name']
        print(f'    Ghost {version}: theme uploaded HTTP {st} -> {name!r} (previous active: {previous!r})')
        if name != THEME_NAME:
            raise Void(f'Ghost named the upload {name!r}, not {THEME_NAME!r} — the finally would not delete it')
        g.api('PUT', f'themes/{name}/activate/')
        for _ in range(10):
            time.sleep(2)
            st, body = g.page('/')
            if c['page_word'] in body:
                break
        else:
            raise Void(f'/ never served this run\'s theme (last HTTP {st}) — nothing read there is a result')
        for path in dict.fromkeys(('/', '/page/2/', post_path, GATED, public_path, f'/page/{last}/', f'/page/{last + 1}/', tag1, tag2, au1, au2, missing)):   # once each: last may be 2, and the newest post is the gated one
            st, body = g.page(path)
            read[path] = (st, body)
            print(f'    read {path} -> HTTP {st}, {len(body)} bytes')
        probe_pkg = theme_package(g, THEME_NAME)
        after = {w: landed(g, sized(w)) for w in (750, 751)}
        # Story 7.6: the rendition every srcset candidate asks for, and a width no theme declares
        webp = {w: served_as(g, sized(w).replace(f'/size/w{w}/', f'/size/w{w}/format/webp/')) for w in (750, 751)}
        # ── Story 7.4: the fonts, the licences and the stylesheet, as Ghost serves them ──
        head74 = read['/'][1].split('</head>', 1)[0]
        faces = {src: fetched(g, src) for src in dict.fromkeys(FACE_SRC.findall(head74))}
        licences = {p: fetched(g, f'/{p}') for p in files if p.startswith('LICENSE-')}
        sheet_at = re.search(r'href="([^"]*/assets/css/screen\.css\?v=[^"]+)"', read['/'][1])
        sheet = fetched(g, sheet_at.group(1)) if sheet_at else (None, '', b'')
        misses = {'font': fetched(g, f'/assets/fonts/{nonce}.woff2'), 'licence': fetched(g, f'/LICENSE-{nonce}.txt'),
                  'script': fetched(g, f'/assets/js/{nonce}.js')}
        # ── Story 7.5: the script tag in the head, and the file at its address ──
        tags75 = MAIN_TAG.findall(head74)
        main_js = fetched(g, tags75[0]) if len(tags75) == 1 else (None, '', b'')
        # review (2026-10-08): "core loads on every page" is read, not inferred — the tag once in every 200 page's head
        tag_pages = {p: len(MAIN_TAG.findall(b.split('</head>', 1)[0])) for p, (st, b) in read.items() if st == 200}
    finally:
        shim.restore_and_delete(g, previous, [THEME_NAME])
    # the page each path renders, by the key `order` holds it under (a page 2 as `{file}#2`)
    pages = {'/': 'home.hbs', '/page/2/': 'index.hbs', post_path: 'post.hbs', GATED: 'post.hbs', public_path: 'post.hbs',
             tag1: 'tag.hbs', tag2: 'tag.hbs#2', au1: 'author.hbs', au2: 'author.hbs#2'}
    want = {
        '/': {'roots': site(c, 'home.hbs'), 'page_word': True, 'hostile': True},
        '/page/2/': {'roots': site(c, 'index.hbs')},
        post_path: {'roots': site(c, 'post.hbs'), 'hostile': True},
        **{path: {'roots': site(c, 'post.hbs')} for path in (GATED, public_path) if path != post_path},
        **{path: {'roots': site(c, pages[path])} for path in (tag1, tag2, au1, au2)},
    }
    verdicts, asset_v = list(premise), None
    for path in want:
        st, body = read[path]
        if st != 200:
            raise Void(f'{path} answered HTTP {st} — a CONTROL failed, nothing here is a result')
        got, v = rows(path, body, c, want[path], locale, asset_v)
        asset_v = asset_v or v
        verdicts += got
    # ── Story 7.2's rows: Ghost reads the compiled package.json ──
    cells = len(re.findall(r'class="[^"]*\ba17-1__cell\b[^"]*"', read['/'][1]))
    cards = CARDS_V.search(read['/'][1])
    verdicts += [
        (probe_pkg == compiled_pkg, f'theme {THEME_NAME}', "GET themes/ returns the compiled package.json, marker included",
         f'{MARKER}={probe_pkg.get(MARKER)!r}, keys {list(probe_pkg)}'),
        (cells == per_page, '/', 'Home lists exactly posts_per_page A17 #1 cells', f'{cells} cells (posts_per_page {per_page})'),
        (read[f'/page/{last}/'][0] == 200, f'/page/{last}/', f'the last page answers 200 ({total} posts over {per_page})',
         f'HTTP {read[f"/page/{last}/"][0]}'),
        (read[f'/page/{last + 1}/'][0] == 404, f'/page/{last + 1}/', 'the page past the last answers 404',
         f'HTTP {read[f"/page/{last + 1}/"][0]}'),
        (after[750] == (200, sized(750)), sized(750), 'w750, a width only this theme declares, is served at its path',
         f'HTTP {after[750][0]} at {after[750][1]}'),
        (after[751] == (200, original), sized(751), 'CONTROL — w751, a width no theme declares, is redirected to the original',
         f'HTTP {after[751][0]} at {after[751][1]}'),
    ]
    if site_cards is True:
        verdicts.append((cards is not None and cards.group(1) == before['cards'].group(1), '/',
                         "cards.min.css's hash equals the site theme's: every card, as Ghost's own default gives it",
                         f'{cards.group(1) if cards else None} (site theme {before["cards"].group(1)})'))
    else:
        print(f'    note: the site theme\'s card_assets is {site_cards!r}, not true — the cards hash is not compared')
    # ── Story 7.3's rows: the synthesized archive, the split, the guard, <main> and the 404 ──
    head = lambda path: read[path][1].split('</head>', 1)[0]
    canonical = re.findall(r'<link rel="canonical" href="([^"]+)"', head(au2))
    st404, body404 = read[missing]
    verdicts += [
        (read[tag2][0] == 200 and read[au2][0] == 200, f'{tag2} {au2}', 'CONTROL — every page 2 read answers 200',
         f'HTTP {read[tag2][0]}, {read[au2][0]}'),
        (per_row(read[tag1][1]) == 'three', tag1, "the tag's page 1, untouched, draws its Synthesis Default's A17 #1 at per-row three",
         f'data-per-row={per_row(read[tag1][1])!r}'),
        (per_row(read[tag2][1]) == 'two', tag2, "the tag's page 2, designed, draws its own A17 #1 at per-row two — the {{#is \"paged\"}} split",
         f'data-per-row={per_row(read[tag2][1])!r}'),
        (NOINDEX in head(au2), au2, "the author's page 2 (no visible feed) carries the noindex meta inside <head>", 'present' if NOINDEX in head(au2) else 'ABSENT'),
        (NOINDEX not in read[au1][1], au1, "the author's page 1 carries no noindex meta", 'absent' if NOINDEX not in read[au1][1] else 'PRESENT'),
        (NOINDEX not in read[tag2][1], tag2, "the tag's page 2 (a visible feed) carries no noindex meta", 'absent' if NOINDEX not in read[tag2][1] else 'PRESENT'),
        (canonical == [g.url + au2], au2, "Ghost's own canonical is the page's own URL, once — so the theme writes none", f'{canonical}'),
        (st404 == 404 and 'error-content' in body404 and '/assets/css/screen.css' not in body404, missing,
         "a missing page answers 404 with Ghost's own error page and none of this theme's screen.css (no error.hbs)",
         f'HTTP {st404}, error-content {"in" if "error-content" in body404 else "NOT in"} it, screen.css {"PRESENT" if "/assets/css/screen.css" in body404 else "absent"}'),
    ]
    verdicts += [main_row(path, read[path][1], c, page) for path, page in pages.items()]
    # ── Story 7.4's rows: the fonts, the licences, the stylesheet and the hook ──
    with open(POOL, encoding='utf8') as f:
        pool = {x['file']: x['sha256'] for face in json.load(f)['faces'].values() for x in face['files']}
    preloads, srcs = PRELOAD.findall(head74), FACE_SRC.findall(head74)
    shipped = sorted(p[len('assets/fonts/'):] for p in files if p.startswith('assets/fonts/'))
    faced = sorted(os.path.basename(urllib.parse.urlparse(html.unescape(s)).path) for s in faces)
    css_text = sheet[2].decode('utf8', 'replace')
    a4, a17 = root_tag(read['/'][1], 'a4-13'), root_tag(read['/'][1], 'a17-1')
    verdicts += [
        (len(preloads) == files['default.hbs'].count('<link rel="preload" ') > 0 and all(srcs.count(h) == 1 for h in preloads), '/',
         '<head> carries the compiled preloads, each as="font" type="font/woff2" crossorigin, each href verbatim the src of one @font-face rule in the page\'s own <style>',
         f'{len(preloads)} preload(s), {len(srcs)} src(s): {", ".join(os.path.basename(urllib.parse.urlparse(html.unescape(h)).path) for h in preloads)}'),
        (faced == shipped, '/', 'every font file the theme ships is a face the page names', f'{len(faced)} faced, {len(shipped)} shipped'),
        (misses['font'][0] == 404, f'/assets/fonts/{nonce}.woff2', 'CONTROL — a font the theme does not carry answers 404', f'HTTP {misses["font"][0]}'),
        (misses['licence'][0] == 404, f'/LICENSE-{nonce}.txt', 'CONTROL — a licence the theme does not carry answers 404', f'HTTP {misses["licence"][0]}'),
    ]
    for src, (st, ctype, body) in faces.items():
        name = os.path.basename(urllib.parse.urlparse(html.unescape(src)).path)
        ok = st == 200 and ctype.split(';')[0].strip() == 'font/woff2' and hashlib.sha256(body).hexdigest() == pool.get(name)
        verdicts.append((ok, f'/assets/fonts/{name}', "a font address answers 200 as font/woff2 with pool.json's sha256",
                         f'HTTP {st}, {ctype}, sha256 {"equal" if hashlib.sha256(body).hexdigest() == pool.get(name) else "DIFFERS"}'))
    for path, (st, _, body) in licences.items():
        verdicts.append((st == 200 and body.decode('utf8', 'replace') == files[path], f'/{path}', "the family's licence, as compiled",
                         f'HTTP {st}, {len(body)} bytes'))
    verdicts += [
        (sheet[0] == 200 and sheet[2] == files['assets/css/screen.css'].encode('utf8'), '/assets/css/screen.css',
         'the served screen.css equals the compiled one, byte for byte', f'HTTP {sheet[0]}, {len(sheet[2])} bytes'),
        (all(x in css_text for x in ('var(--gh-font-heading, ', 'var(--gh-font-body, ', c['base'], f'[data-instance="{c["hook"]}"]')),
         '/assets/css/screen.css', "it carries both var(--gh-font-…) forms, the base rule and the hook's rules", c['hook']),
        (f'data-instance="{c["hook"]}"' in a4, '/', "A4 #13's root carries the hook computed here, hookOf(sectionKey('home', …))",
         re.sub(r'\s+', ' ', a4)[:120]),
        (a17 != '' and 'data-instance=' not in a17, '/', 'CONTROL — A17 #1\'s root carries no hook', re.sub(r'\s+', ' ', a17)[:120]),
    ]
    # ── Story 7.5's rows: main.js behind its defer tag, served as compiled ──
    compiled_main = files['assets/js/main.js'].encode('utf8')
    verdicts += [
        (len(tags75) == 1, '/', '<head> carries the theme\'s script tag once, as Ghost renders MAIN_JS_TAG: <script defer src="/assets/js/main.js?v=…"></script>',
         f'{len(tags75)} found {tags75}'),
        (main_js[0] == 200 and main_js[1].split(';')[0].strip() in JS_TYPES, '/assets/js/main.js', 'main.js answers 200 with a JavaScript content type (as served)',
         f'HTTP {main_js[0]}, {main_js[1]!r}'),
        (main_js[2] == compiled_main, '/assets/js/main.js', 'its body is the compiled main.js, byte for byte',
         f'{len(main_js[2])} bytes served, {len(compiled_main)} compiled'),
        (misses['script'][0] == 404, f'/assets/js/{nonce}.js', 'CONTROL — a script the theme does not carry answers 404', f'HTTP {misses["script"][0]}'),
        (len(tag_pages) > 1 and all(n == 1 for n in tag_pages.values()), 'every 200 page', 'each page read carries the tag once in its head — core loads on every page',
         ', '.join(f'{p}: {n}' for p, n in tag_pages.items())),
    ]
    # ── Story 7.6's rows (§75): the article, the body class, Ghost's head, Portal, WebP and the labels ──
    gated_class = f'{post_class(gated_post)} post-access-{gated_post["visibility"]}'
    templates_of = {'/': ['home-template'], '/page/2/': ['paged'], post_path: ['post-template'], GATED: ['post-template'],
                    public_path: ['post-template'], tag1: ['tag-template', f'tag-{tag}'], tag2: ['tag-template', f'tag-{tag}', 'paged'],
                    au1: ['author-template', f'author-{author}'], au2: ['author-template', f'author-{author}', 'paged']}
    portals = DATA_PORTAL.findall(read['/'][1])
    more = re.search(r'class="a1-1__more-trigger"[^>]*>\s*([^<]*?)\s*<', read['/'][1])
    verdicts += [
        (True, GATED, 'CONTROL — the Content API says the gated post is not public', f'visibility {gated_post["visibility"]!r}'),
        (True, public_path, 'CONTROL — the Content API says the newest public post is public', f'visibility {public_post["visibility"]!r}'),
        article_row(GATED, read[GATED][1], c, gated_class),
        article_row(public_path, read[public_path][1], c, post_class(public_post)),
    ]
    for path, want_tokens in templates_of.items():
        tokens = body_classes(read[path][1])
        verdicts.append((all(t in tokens for t in want_tokens) and 'post' not in tokens, path,
                         f"<body>'s class carries Ghost's template class ({' '.join(want_tokens)}) and never the bare class post",
                         ' '.join(tokens)))
    for path in dict.fromkeys(pages):
        head = read[path][1].split('</head>', 1)[0]
        gen, portal = len(GENERATOR.findall(head)), len(PORTAL_SCRIPT.findall(head))
        verdicts.append((gen == 1 and portal == 1, path, "<head> carries Ghost's generator meta once and Portal's portal.min.js script once — {{ghost_head}}'s",
                         f'generator {gen}, portal.min.js {portal}'))
    verdicts += [
        (len(portals) > 0, '/', 'CONTROL — / carries at least one data-portal, so the Portal row reads something', f'{len(portals)} found'),
        (all(portal_page.fullmatch(v) for v in portals), '/', 'every data-portal on / names a page both majors\' Portal opens (PORTAL_PAGE)',
         f'{len(portals)}: {", ".join(sorted(set(portals)))}'),
        (webp[750][:2] == (200, sized(750).replace('/size/w750/', '/size/w750/format/webp/')) and webp[750][2].split(';')[0].strip() == 'image/webp',
         sized(750).replace('/size/w750/', '/size/w750/format/webp/'), 'the WebP rendition every srcset candidate asks for answers 200 as image/webp at its own path',
         f'HTTP {webp[750][0]} at {webp[750][1]}, {webp[750][2]!r}'),
        (webp[751][:2] == (200, original), sized(751).replace('/size/w751/', '/size/w751/format/webp/'),
         'CONTROL — size/w751/format/webp/, a width no theme declares, is redirected to the original', f'HTTP {webp[751][0]} at {webp[751][1]}'),
        ((more.group(1) if more else None) == json.loads(files['locales/en.json'])['nav.more'], '/',
         "A1 #1's More label prints en.json's English — §75's `nav.more`, Ghost's answer for a key no locale file held, turned by Story 7.12",
         repr(more.group(1) if more else None)),
    ]
    # ── Story 7.7's row (§76): a customer's words, inert to gscan, read back as typed ──
    eyebrow = re.search(r'<p class="a4-13__eyebrow"[^>]*>(.*?)</p>', read['/'][1], re.S)
    shown = re.sub(r'\s+', ' ', html.unescape(eyebrow.group(1))).strip() if eyebrow else None
    verdicts.append((shown == c['typed_page'], '/', "A4 #13's eyebrow reads exactly the typed words — gscan's four brace-free error words among them, written inert",
                     repr(shown)))
    for ok, page, what, detail in verdicts[len(premise):]:
        print(f'    {"PASS" if ok else "FAIL"}  {page:<40} {what} — {detail}')
    bad = [v for v in verdicts if v[2].startswith('CONTROL') and not v[0]]
    if bad:
        raise Void('A CONTROL FAILED — nothing here is a result:\n      ' + '\n      '.join(f'{p}: {w} — {d}' for _, p, w, d in bad))
    # Story 7.8: the five pages §77's quality rows read, each with the template it renders, as Ghost served them
    rendered = {path: {'template': pages[path].split('#')[0], 'body': read[path][1]} for path in ('/', '/page/2/', post_path, tag1, au1)}
    return {'rendered': rendered, 'version': version, 'gated': gated_class, 'public': public_path, 'portals': len(portals), 'site': g.url, 'locale': locale, 'post': post_path, 'verdicts': verdicts,
            'previous': previous, 'site_cards': site_cards, 'per_page': per_page, 'total': total, 'picture': rel,
            'uploaded': uploaded, 'arch': arch}


# ── Story 7.3: the paywall mechanism, on two hand-written probe themes ──────────────────────────────────────────────
GATED = '/probe-gated-post/'   # T1's paid post since Round 3 (run-verify-all.py, item 11)
PAYWALL = 'inflozo-probe-paywall'
PAYWALL_CONTROL = 'inflozo-probe-paywall-control'


def paywall_theme(name, nonce, invoke):
    """A minimal theme, never compiled: `partials/content-cta.hbs` with this run's marker, and — on the positive only —
    `default.hbs` invoking ONE other partial. Neither invokes `content-cta`. The `<meta>` names the theme and the nonce,
    so a read is known to be this theme's."""
    default = ('<!DOCTYPE html>\n<html lang="{{@site.locale}}">\n<head>\n<meta charset="utf-8">\n<title>{{meta_title}}</title>\n'
               '<meta name="inflozo-probe" content="NAME-NONCE">\n{{ghost_head}}\n</head>\n<body class="{{body_class}}">\n'
               + ('{{> "probe-mark"}}\n' if invoke else '') + '{{{body}}}\n{{ghost_foot}}\n</body>\n</html>\n')
    return {
        'package.json': json.dumps({'name': name, 'version': '1.0.0', 'description': 'A paywall probe',
                                    'engines': {'ghost': '>=5.0.0'}, 'author': {'name': 'Inflozo', 'email': 'hello@inflozo.com'},
                                    'keywords': ['ghost-theme'], 'config': {'posts_per_page': 12, 'card_assets': True}}, indent=2) + '\n',
        'default.hbs': default.replace('NAME', name).replace('NONCE', nonce),
        'index.hbs': '{{!< default}}\n{{#foreach posts}}<a href="{{url}}">{{title}}</a>{{/foreach}}\n',
        'post.hbs': '{{!< default}}\n{{#post}}<article>{{content}}</article>{{/post}}\n',
        'page.hbs': '{{!< default}}\n{{#post}}{{#if @page.show_title_and_feature_image}}<h1>{{title}}</h1>{{/if}}{{content}}{{/post}}\n',
        'partials/probe-mark.hbs': '<i id="probe-mark"></i>\n',
        'partials/content-cta.hbs': f'<div id="probe-cta">CTA-{nonce}</div>\n',
        'assets/css/cards.css': CARDS_CSS + PROBE_FONTS_CSS,   # the scaffold's widths and the probes' own GS051 answer, so both gscans pass it 0/0 too
    }


def paywall(g, nonce):
    """§15b's library rule, settled: the theme's `content-cta.hbs` wins whenever a template invokes ANY partial."""
    st, got = g.content('posts/slug/probe-gated-post/?fields=slug,visibility')
    visibility = (((got or {}).get('posts') or [{}])[0]).get('visibility')
    if st != 200 or visibility in (None, 'public'):
        raise Void(f'the Content API says {GATED} is {visibility!r} (HTTP {st}) — a public post shows no paywall, so nothing here is a result')
    out = [(True, GATED, 'CONTROL — the Content API says the post is not public', f'visibility {visibility!r}')]
    marker = f'CTA-{nonce}'
    themes = [(name, invoke, paywall_theme(name, nonce, invoke)) for name, invoke in ((PAYWALL, True), (PAYWALL_CONTROL, False))]
    local = gated({name: files for name, _, files in themes})
    for name, _, _ in themes:
        clean(local, name)   # both gate clean before either uploads
    for name, invoke, files in themes:
        previous = shim.start_guard(g)
        body, st = '', None
        try:
            st, res = g._multipart('themes/upload/', [('file', f'{name}.zip', 'application/zip', contexts.zip_bytes(files))])
            if res['themes'][0]['name'] != name:
                raise Void(f'Ghost named the upload {res["themes"][0]["name"]!r}, not {name!r}')
            g.api('PUT', f'themes/{name}/activate/')
            for _ in range(10):
                time.sleep(2)
                st, body = g.page(GATED)
                if f'{name}-{nonce}' in body:
                    break
            else:
                raise Void(f'{GATED} never served {name} (last HTTP {st}) — nothing read there is a result')
            print(f'    read {GATED} under {name} -> HTTP {st}, {len(body)} bytes')
        finally:
            shim.restore_and_delete(g, previous, [name])
        # Ghost's own box is the ELEMENT `<aside class="gh-post-upgrade-cta">` (`helpers/tpl/content-cta.hbs`): the bare
        # name is on every page anyway, in the `<style id="gh-members-styles">` `{{ghost_head}}` injects
        # (`ghost_head.js:146`, `tpl/styles.js`) — the first §72 run's matcher read that and voided the positive row
        theirs, ours = 'class="gh-post-upgrade-cta"' in body, marker in body
        where = f'{GATED} ({name})'
        out.append((st == 200, where, 'CONTROL — the read is this theme\'s, signed out', f'HTTP {st}'))
        if invoke:
            out.append((ours and not theirs, where, "one other partial invoked from default.hbs, no content-cta invocation: the theme's content-cta.hbs renders, Ghost's own does not",
                        f'marker {"rendered" if ours else "ABSENT"}, gh-post-upgrade-cta {"PRESENT" if theirs else "absent"}'))
        else:
            out.append((theirs and not ours, where, "CONTROL — no partial invoked anywhere: Ghost's own gh-post-upgrade-cta renders, the theme's does not",
                        f'gh-post-upgrade-cta {"rendered" if theirs else "ABSENT"}, marker {"PRESENT" if ours else "absent"}'))
    for ok, page, what, detail in out:
        print(f'    {"PASS" if ok else "FAIL"}  {page:<40} {what} — {detail}')
    bad = [v for v in out if v[2].startswith('CONTROL') and not v[0]]
    if bad:
        raise Void('A PAYWALL CONTROL FAILED — nothing here is a result:\n      ' + '\n      '.join(f'{p}: {w} — {d}' for _, p, w, d in bad))
    return out


# ── Story 7.7 (§76): Ghost 6's own checker against the gate, on three probe uploads ─────────────────────────────────
GATE_PILOT = 'inflozo-probe-gate-pilot'       # the compiled pilot theme, unscaffolded
GATE_FATAL = 'inflozo-probe-gate-fatal'       # plus a template invoking a partial it lacks
GATE_CASCADE = 'inflozo-probe-gate-cascade'   # plus a theme setting whose visibility names no key
FATAL_FILE = 'custom-probe-fatal.hbs'
PROBE_SETTING = 'probe_setting'


def probe_trees(c):
    """The three probe trees, each the COMPILED pilot theme (no scaffold) with one change. Story 7.13: the compiler now
    writes `cards.css`, which answers gscan's two Koenig width rules; it is taken out of each probe, so `GATE_PILOT`'s
    comparison still reads the two `GS050` errors §76 recorded rather than an empty list (its CONTROL)."""
    files = {p: b for p, b in c['files'].items() if p != 'assets/css/cards.css'}
    pkg = json.loads(files['package.json'])
    # Story 7.11: beside the three dark built-ins every compile declares (and reads), so the probe still changes one thing
    pkg['config'].setdefault('custom', {})[PROBE_SETTING] = {'type': 'select', 'options': ['One', 'Two'], 'default': 'One', 'visibility': 'true'}
    if files['default.hbs'].count('{{{body}}}') != 1:
        raise Void('default.hbs carries no single {{{body}}} — the cascade probe has nowhere to read its setting')
    return {
        GATE_PILOT: dict(files),
        GATE_FATAL: {**files, FATAL_FILE: '{{!< default}}\n{{> "no-such-partial"}}\n'},
        GATE_CASCADE: {**files, 'package.json': json.dumps(pkg, indent=2) + '\n',
                       'default.hbs': files['default.hbs'].replace('{{{body}}}', f'<i hidden>{{{{@custom.{PROBE_SETTING}}}}}</i>{{{{{{body}}}}}}', 1)},
    }


def flags(results):
    """[(code, fatal)] in code order — what Ghost's answer and the gate's raw report are compared on."""
    return sorted((r['code'], bool(r.get('fatal'))) for r in results or [])


def gate_probes(g, trees, local):
    """Each probe uploaded under its own name, never activated, deleted in a `finally` that encloses its upload, the
    active theme read back after each; Ghost 6's answer compared with the gate's own on the same files."""
    out = []
    for name in (GATE_PILOT, GATE_FATAL, GATE_CASCADE):
        six = local[name]['6']
        want_err = flags(r for r in six['raw']['results'] if r['level'] == 'error')
        want_warn = flags(r for r in six['raw']['results'] if r['level'] == 'warning')
        before = g.api('GET', 'custom_theme_settings/').get('custom_theme_settings') if name == GATE_CASCADE else None
        previous = shim.start_guard(g)
        st, body, listed = None, {}, []
        try:
            try:
                st, body = g._multipart('themes/upload/', [('file', f'{name}.zip', 'application/zip', contexts.zip_bytes(trees[name]))])
            except urllib.error.HTTPError as e:   # the fatal probe's 422 is an answer, not a failure
                st, body = e.code, json.loads(e.read() or b'{}')
            listed = [t['name'] for t in g.api('GET', 'themes/')['themes']]
            print(f'    probe {name}: HTTP {st}')
        finally:
            shim.restore_and_delete(g, previous, [name])
        active = shim.active_theme(g)
        out.append((active == previous, name, "CONTROL — the active theme read back after the probe is the site's own: no probe was activated",
                    f'{active!r} (before {previous!r})'))
        if name in (GATE_PILOT, GATE_CASCADE):
            theme = ((body or {}).get('themes') or [{}])[0]
            got_err, got_warn = flags(theme.get('errors')), flags(theme.get('warnings'))
            out += [
                (st == 200 and theme.get('name') == name, name, 'T1 answers 200 and installs it: no result is fatal', f'HTTP {st}, {theme.get("name")!r}'),
                (got_err == want_err, name, "the errors on its theme record carry the same codes and fatal flags as runGscan(files, 6)'s",
                 f'T1 {got_err} · gate {want_err}'),
                (got_warn in ([], want_warn), name, "its warnings: Ghost empties them in production (validate.js), so [] is that premise; any it returns match the gate's",
                 f'T1 {got_warn} · gate {want_warn}'),
            ]
        if name == GATE_PILOT:
            out.append((('GS050-CSS-KGWF', False) in want_err and ('GS050-CSS-KGWW', False) in want_err, name,
                         "CONTROL — the gate's raw errors carry the two GS050 widths, so the comparison reads something", f'{want_err}'))
        if name == GATE_FATAL:
            err = ((body or {}).get('errors') or [{}])[0]
            got_err = flags(((err.get('details') or {}).get('errors')))
            out += [
                (('GS005-TPL-ERR', True) in want_err, name, "CONTROL — the gate's raw errors carry GS005-TPL-ERR, fatal", f'{want_err}'),
                (st == 422 and err.get('type') == 'ThemeValidationError', name, 'T1 answers 422 ThemeValidationError: a fatal result refuses the theme',
                 f'HTTP {st}, {err.get("type")!r}'),
                (got_err == want_err, name, "its errorDetails.errors carry the gate's codes and fatal flags — GS005-TPL-ERR fatal, with the two GS050s",
                 f'T1 {got_err} · gate {want_err}'),
                (six['verdict']['blocked'], name, "gscanGate's verdict is blocked", f'{[f["code"] + " " + f.get("rule", "") for f in six["verdict"]["errors"]]}'),
                (name not in listed, name, 'GET themes/ lists no such theme after the 422', f'{len(listed)} theme(s) listed'),
            ]
        if name == GATE_CASCADE:
            after = g.api('GET', 'custom_theme_settings/').get('custom_theme_settings')
            failed = [f for f in six['verdict']['errors'] if f['code'] == 'package_check_failed']
            pj = [f for f in six['verdict']['errors'] + six['verdict']['warnings'] if (f.get('rule') or '').startswith('GS010-PJ-') and f['code'] != 'package_check_failed']
            out += [
                (('GS010-PJ-PARSE', False) in want_err and sum(c.startswith('GS010-PJ-') for c, _ in want_err) > 1, name,
                 "CONTROL — the gate's raw report carries GS010-PJ-PARSE and the cascade", f'{[c for c, _ in want_err if c.startswith("GS010-")]}'),
                (len(failed) == 1 and f'“{PROBE_SETTING}”' in failed[0]['message'] and not pj, name,
                 f'gscanGate returns one package_check_failed naming {PROBE_SETTING}, and no GS010-PJ-* finding',
                 failed[0]['message'] if failed else f'{[f["code"] for f in six["verdict"]["errors"]]}'),
                (before == after, name, "CONTROL — the active theme's custom settings read the same before and after", f'{len(before or [])} setting(s)'),
            ]
    for ok, page, what, detail in out:
        print(f'    {"PASS" if ok else "FAIL"}  {page:<40} {what} — {detail}')
    bad = [v for v in out if v[2].startswith('CONTROL') and not v[0]]
    if bad:
        raise Void('A GATE-PROBE CONTROL FAILED — nothing here is a result:\n      ' + '\n      '.join(f'{p}: {w} — {d}' for _, p, w, d in bad))
    return out


# ── Story 7.8 (§77): the quality gate against Ghost's own pages ──────────────────────────────────────────────────
QUALITY_PROBE = 'inflozo-probe-quality'   # the pilots plus a planted heading skip and a nameless link, never the site's
GHOST_TARBALL = 'https://registry.npmjs.org/ghost/-/ghost-6.58.0.tgz'   # Ghost 6.58.0's own Casper and Source, read only
# its `dist.integrity` (`npm view ghost@6.58.0 dist.integrity`): the run voids on any other bytes, so §77's negative
# control is always over the Casper and Source it records (Story 7.8's review; the pattern is `tools/vendor-icons.py`'s)
GHOST_TARBALL_INTEGRITY = 'sha512-4upiXdkeXgDl6gUpTs/rFm6qGSwrR7J0N4TWHQuOHftSNxwxH+1OqM76xqPNl1kdL6/8lR5h0FRjvBk5kBPXtQ=='

# The quality gate, readPages' heading alternatives and axe-core, through Node 24 — each tree the PRODUCT gate's verdict
# (`qualityGate`, Paper's pack, the library on disk), each page axe-core's violations of QUALITY_RULES' own axe ids
# (`tools/pilot-theme.mjs`'s `axeOn`, the one CI runs). A font crosses as base64.
QUALITY = r"""
const root = process.env.ROOT
const gate = await import(`${root}/packages/theme-compiler/gate/index.ts`)
const pilots = await import(`${root}/tools/pilot-theme.mjs`)
const { REFERENCE_PACK } = await import(`${root}/packages/section-runtime/src/reference.ts`)
const chunks = []
for await (const c of process.stdin) chunks.push(c)
const job = JSON.parse(Buffer.concat(chunks).toString('utf8'))
const library = pilots.library()
const ids = pilots.axeIds(gate.QUALITY_RULES)
const out = { axeVersion: pilots.AXE_VERSION, axeCore: gate.AXE_CORE, ids, trees: {}, pages: {} }
for (const [name, enc] of Object.entries(job.trees ?? {})) {
  const files = Object.fromEntries(Object.entries(enc).map(([p, b]) => [p, typeof b === 'string' ? b : new Uint8Array(Buffer.from(b.base64, 'base64'))]))
  out.trees[name] = { verdict: gate.qualityGate(files, { pack: REFERENCE_PACK, library }), headings: Object.fromEntries(gate.readPages(files).map((p) => [p.file, p.headings])) }
}
for (const [path, body] of Object.entries(job.pages ?? {})) out.pages[path] = await pilots.axeOn(body, ids)
process.stdout.write(JSON.stringify(out))
"""


def quality(trees=None, pages=None):
    """`{axeVersion, axeCore, ids, trees: {name: {verdict, headings}}, pages: {path: [axe ids]}}` — a failed run is a Void."""
    enc = {n: {p: b if isinstance(b, str) else {'base64': base64.b64encode(b).decode()} for p, b in f.items()} for n, f in (trees or {}).items()}
    run = subprocess.run([core.node24(), '--input-type=module', '-e', QUALITY], input=json.dumps({'trees': enc, 'pages': pages or {}}),
                         capture_output=True, text=True, timeout=600, env={**os.environ, 'ROOT': ROOT})
    if run.returncode != 0:
        raise Void(f'the quality gate did not run:\n{run.stderr[-1500:]}')
    out = json.loads(run.stdout)
    if out['axeVersion'] != out['axeCore']:
        raise Void(f'axe-core {out["axeVersion"]} is installed where QUALITY_RULES follows {out["axeCore"]} — nothing it says agrees with the gate')
    return out


def said(v):
    """A verdict's findings, one line each: level, code, refs."""
    return [f'{f["level"]} {f["code"]} {",".join(f["refs"])}' for f in v['errors'] + v['warnings']]


def quality_probe_tree(files, nonce):
    """The uploaded tree plus, in post.hbs right after A24 #1's invocation (its <h1>), an <h4> carrying this run's nonce
    and an <a href="#"></a> — a heading skip and a nameless link the gate and axe must each name, and nothing else."""
    m = re.search(r'^( *)\{\{> "sections/post/[^"]+"\}\}$', files['post.hbs'], re.M)
    if not m:
        raise Void('post.hbs carries no section invocation to plant after — the probe would plant nothing')
    plant = f'{m.group(0)}\n{m.group(1)}<h4>Probe{nonce}</h4>\n{m.group(1)}<a href="#"></a>'
    return {**files, 'post.hbs': files['post.hbs'].replace(m.group(0), plant, 1)}


def levels(body):
    """A rendered page's heading levels in document order, consecutive repeats collapsed — a repeat's body, which the
    gate reads once, renders once per post."""
    seq = re.findall(r'<h([1-6])\b', re.sub(r'<(script|style)\b.*?</\1>', '', body, flags=re.S | re.I))
    return ' '.join(f'h{l}' for i, l in enumerate(seq) if i == 0 or seq[i - 1] != l)


def collapse(seq):
    words = seq.split()
    return ' '.join(w for i, w in enumerate(words) if i == 0 or words[i - 1] != w)


def quality_rows(rec, local):
    """§77's rows (1): axe-core over the five pages Ghost rendered under the compiled theme, and their heading levels
    against the gate's alternatives for each page's template."""
    tree = local['trees']['pilots']
    out = [(not tree['verdict']['errors'] and not tree['verdict']['warnings'], 'local', 'CONTROL — the gate gave the uploaded tree an empty verdict before anything uploaded',
            '; '.join(said(tree['verdict'])) or 'no finding'),
           (len(local['ids']) > 0, 'local', f'CONTROL — axe-core {local["axeVersion"]} runs QUALITY_RULES\' own axe ids', ', '.join(local['ids']))]
    axe = quality(pages={p: r['body'] for p, r in rec['rendered'].items()})['pages']
    for path, r in rec['rendered'].items():
        out.append((axe[path] == [], path, f'axe-core reports no violation of QUALITY_RULES\' axe ids on Ghost\'s rendered page ({r["template"]}), as the gate\'s empty verdict says',
                    ', '.join(axe[path]) or 'none'))
        alts = sorted({collapse(a) for a in tree['headings'].get(r['template'], [])})
        got = levels(r['body'])
        out.append((got in alts, path, f'its heading levels are one of the gate\'s alternatives for {r["template"]} (consecutive repeats collapsed)',
                    f'{got or "none"} · gate {alts}'))
    return out


def quality_probe(g, files, nonce, post_path, local):
    """§77's rows (2): the probe uploaded under its own name and activated, a post read, axe-core and the gate each naming
    exactly the two planted findings; restored and deleted in a `finally` that encloses the upload, the active theme
    read back."""
    probe = local['trees'][QUALITY_PROBE]['verdict']
    want = ['warning heading_skip post.hbs,post.hbs', 'warning name_missing post.hbs,post.hbs']
    out = [(sorted(said(probe)) == want, 'local', 'the gate reports exactly heading_skip and name_missing for post.hbs on the probe tree',
            '; '.join(said(probe)) or 'nothing')]
    tree = quality_probe_tree(files, nonce)
    previous = shim.start_guard(g)
    st, body = None, ''
    try:
        st, res = g._multipart('themes/upload/', [('file', f'{QUALITY_PROBE}.zip', 'application/zip', contexts.zip_bytes(tree))])
        if res['themes'][0]['name'] != QUALITY_PROBE:
            raise Void(f'Ghost named the upload {res["themes"][0]["name"]!r}, not {QUALITY_PROBE!r}')
        g.api('PUT', f'themes/{QUALITY_PROBE}/activate/')
        for _ in range(10):
            time.sleep(2)
            st, body = g.page(post_path)
            if f'Probe{nonce}' in body:
                break
        else:
            raise Void(f'{post_path} never served {QUALITY_PROBE} (last HTTP {st}) — nothing read there is a result')
        print(f'    read {post_path} under {QUALITY_PROBE} -> HTTP {st}, {len(body)} bytes')
    finally:
        shim.restore_and_delete(g, previous, [QUALITY_PROBE])
    active = shim.active_theme(g)
    axe = quality(pages={post_path: body})['pages'][post_path]
    out += [
        (active == previous, QUALITY_PROBE, "CONTROL — the active theme read back after the probe is the site's own", f'{active!r} (before {previous!r})'),
        (st == 200 and f'Probe{nonce}' in body, post_path, "CONTROL — the read is the probe's own: its planted heading carries this run's nonce", f'HTTP {st}'),
        (axe == ['heading-order', 'link-name'], post_path, 'axe-core reports exactly heading-order and link-name on Ghost\'s rendered probe post',
         ', '.join(axe) or 'none'),
    ]
    return out


def evidence(root, f):
    """A finding's line in the theme's own source — `file:line: text` — or None: the file it names, searched for the
    element the rule judged."""
    path = f['refs'][1] if len(f['refs']) > 1 else f['refs'][0]
    try:
        text = open(os.path.join(root, path), encoding='utf8').read()
    except OSError:
        return None
    rule, msg, detail = f.get('rule'), f['message'], f.get('detail') or ''
    level = re.search(r'a level-(\d) heading', msg)
    ident = re.search(r'the id “([^”]+)”', detail)
    at = re.search(r'at line (\d+)', detail)
    pattern = {
        'html-has-lang': r'<html(?![^>]*\blang=)[^>]*>',
        'heading-order': rf'<h{level.group(1)}\b' if level else None,
        # a link or button whose content is only tags and partials — never a picture, whose alt may name it
        'link-name': r'<a\b[^>]*>(?:\s|<(?!img\b)[^>]*>|\{\{>[^}]*\}\})*</a>',
        'button-name': r'<button\b[^>]*>(?:\s|<(?!img\b)[^>]*>|\{\{>[^}]*\}\})*</button>',
        'duplicate-id': rf'id="{re.escape(ident.group(1))}"' if ident else None,
        'one-main': r'<main\b',
        'image-alt': r'<img(?![^>]*\balt=)[^>]*>',
        'meta-viewport': r'<head\b',
        'build-leftover': r'\S',
    }.get(rule)
    if rule == 'build-leftover' and 'a partial no template uses' in detail:
        # the evidence is the ABSENCE of a reference: no other template invokes it in any spelling (`{{> "name"}}`,
        # `{{> 'name'}}`, `{{> name}}`, `{{#> name}}`); a dynamic `{{> (concat …)}}` is the gate's stated ceiling
        name = re.escape(path[len('partials/'):-len('.hbs')])
        ref = re.compile(r'\{\{~?#?>\s*(?:"' + name + r'"|\'' + name + r"'|" + name + r'(?=[\s}~]))')
        for dirpath, _, files in os.walk(root):
            for fn in files:
                p = os.path.join(dirpath, fn)
                if fn.endswith('.hbs') and os.path.relpath(p, root) != path and ref.search(open(p, encoding='utf8').read()):
                    return None
        return f'{path}: no template invokes it ({len([1 for _, _, fs in os.walk(root) for f in fs if f.endswith(".hbs")])} templates read)'
    if at:
        line = int(at.group(1))
    elif pattern:
        m = re.search(pattern, text, re.S)
        if not m:
            return None
        line = text.count('\n', 0, m.start()) + 1
    else:
        return None
    return f'{path}:{line}: {text.split(chr(10))[line - 1].strip()[:90]}'


GSCAN6 = r"""
const gate = await import(`${process.env.ROOT}/packages/theme-compiler/gate/index.ts`)
const { readdirSync, readFileSync } = await import('node:fs')
const { join, relative, sep } = await import('node:path')
const out = {}
for (const dir of JSON.parse(process.env.DIRS)) {
  const files = {}
  const walk = (at) => { for (const e of readdirSync(at, { withFileTypes: true })) { if (e.name === 'node_modules' || e.name === '.git') continue; const p = join(at, e.name); if (e.isDirectory()) walk(p); else files[relative(dir, p).split(sep).join('/')] = readFileSync(p) } }
  walk(dir)
  out[dir] = (await gate.runGscan(files, 6)).results.map((r) => `${r.level} ${r.code}`)
}
process.stdout.write(JSON.stringify(out))
"""


def ghost_tarball(tmp, prefixes):
    """Ghost 6.58.0's npm tarball, read only and refused unless it is the pinned one, with the files under `prefixes`
    extracted into `tmp`: the package's root. §77's Casper and Source and, since Story 7.29, §94's limits read it."""
    tgz = os.path.join(tmp, 'ghost.tgz')
    with urllib.request.urlopen(GHOST_TARBALL, timeout=300) as r, open(tgz, 'wb') as f:
        shutil.copyfileobj(r, f)
    got = 'sha512-' + base64.b64encode(hashlib.sha512(open(tgz, 'rb').read()).digest()).decode()
    if got != GHOST_TARBALL_INTEGRITY:
        raise Void(f'the Ghost tarball is not the pinned one: integrity {got[:24]}… (pinned {GHOST_TARBALL_INTEGRITY[:24]}…)')
    with tarfile.open(tgz) as t:
        members = [m for m in t.getmembers() if m.name.startswith(prefixes) and m.isfile() and '..' not in m.name.split('/')]
        t.extractall(tmp, members=members, filter='data')
    return os.path.join(tmp, 'package')


def negative_control():
    """§77's rows (3): Ghost 6.58.0's own Casper and Source, from its npm tarball (read only), through
    `tools/quality-gate.mjs` — each fails at least one rule, every finding shown at its line in the theme's own source —
    and gscan 6.4.2 at `v6`, their own Ghost's checker, passing each 0/0. Returns `(rows, themes)`."""
    tmp = tempfile.mkdtemp(prefix='inflozo-negative-')
    try:
        base = os.path.join(ghost_tarball(tmp, ('package/content/themes/',)), 'content', 'themes')
        dirs = [os.path.join(base, n) for n in ('casper', 'source')]
        run = subprocess.run([core.node24(), '--input-type=module', '-e', GSCAN6], capture_output=True, text=True, timeout=600,
                             env={**os.environ, 'ROOT': ROOT, 'DIRS': json.dumps(dirs)})
        if run.returncode != 0:
            raise Void(f'gscan did not run on Ghost\'s own themes:\n{run.stderr[-1500:]}')
        gscan6 = json.loads(run.stdout)
        rows, themes = [], {}
        for d in dirs:
            version = json.load(open(os.path.join(d, 'package.json')))['version']
            name = f'{os.path.basename(d)} {version}'
            r = subprocess.run([core.node24(), os.path.join(ROOT, 'tools', 'quality-gate.mjs'), d], capture_output=True, text=True, timeout=600, cwd=ROOT)
            if r.returncode != 0:
                raise Void(f'tools/quality-gate.mjs did not run on {name}:\n{r.stderr[-1500:]}')
            got = json.loads(r.stdout)
            findings = got['verdict']['errors'] + got['verdict']['warnings']
            rows.append((gscan6[d] == [], name, 'CONTROL — gscan 6.4.2 at v6, its own Ghost\'s checker, passes it 0/0', ', '.join(gscan6[d]) or '0/0'))
            rows.append((len(findings) > 0, name, 'it fails at least one rule of the quality gate', f'{len(findings)} finding(s)'))
            for f in findings:
                ev = evidence(d, f)
                rows.append((ev is not None, name, f'{f["level"]} {f["code"]} ({f.get("rule")}) is real: its line in the theme\'s own source', ev or f'NOT FOUND in {f["refs"]}'))
            sheet = got.get('stylesheet') or {}
            by_rule = {}
            for w in sheet.get('warnings', []):
                by_rule[w['rule']] = by_rule.get(w['rule'], 0) + 1
            themes[name] = {'findings': findings, 'sheet': sheet.get('file'), 'css': by_rule}
        return rows, themes
    finally:
        shutil.rmtree(tmp, ignore_errors=True)


# ── Story 7.10 (§78): promoted settings, on a real Ghost ────────────────────────────────────────────────────────────
SETTINGS_THEME = 'inflozo-probe-custom-settings'   # its own name, so its stored settings are its own (Ghost keys them by theme)
SETTINGS_ACCENT = '#1A2B3C'   # the colour this run picks in Ghost, a valid `#rrggbb` (custom-theme-settings-service.js:127-133)
COMPILE_SETTINGS = r"""
const root = process.env.ROOT
const pilots = await import(`${root}/tools/pilot-theme.mjs`)
const gate = await import(`${root}/packages/theme-compiler/gate/index.ts`)
const { REFERENCE_PACK } = await import(`${root}/packages/section-runtime/src/reference.ts`)
const rt = await import(`${root}/packages/section-runtime/src/index.ts`)
const theme = { name: process.env.SETTINGS_THEME, version: '1.0.0', description: 'The pilots, promoted' }
const words = { pageWord: process.env.PAGE_WORD, layerWord: process.env.LAYER_WORD }
const base = { theme, postsPerPage: Number(process.env.PER_PAGE), find: pilots.library(), fixture: true }
// the canvas moved: A4 #13's Headline size set to Display, so the redeploy carries a new start
const display = (project) => { project.templates['home.hbs'].instances.find((i) => i.designId === 'a4/13').controls['headline-size'] = 'display' }
const start = pilots.compilePilots(words, { ...base, settings: true })
const variants = {
  start,
  restarted: pilots.compilePilots(words, { ...base, settings: true, edit: display }),
  without_sub: pilots.compilePilots(words, { ...base, settings: pilots.pilotSettings(start.templates).filter((r) => r.key !== 'sub') }),
  bare: pilots.compilePilots(words, base),
}
const q = gate.qualityGate(start.files, { pack: REFERENCE_PACK, library: start.find })
process.stdout.write(JSON.stringify({
  variants: Object.fromEntries(Object.entries(variants).map(([name, v]) => [name, {
    files: Object.fromEntries(Object.entries(v.files).map(([p, b]) => [p, typeof b === 'string' ? b : { base64: Buffer.from(b).toString('base64') }])),
    custom: v.custom, failures: pilots.themeFailures(v.files, v.instanceIds),
  }])),
  quality: [...q.errors, ...q.warnings].map((f) => `${f.code} ${f.refs.join(',')}`),
  scaffold: pilots.SCAFFOLD,
  builtIns: rt.RESERVED_SETTING_KEYS,
}))
"""
READS_CUSTOM = re.compile(r'@custom\.([a-z0-9_]+)')


def unset(v):
    """An empty setting in either of Ghost's spellings — '' from the service's cache, null from the database (§78) — as
    None; every other value, a boolean's False included, as it is."""
    return None if v == '' else v


def settings_compiled(nonce, per_page):
    """Story 7.10's four trees, compiled under SETTINGS_THEME with the run's page word: `start` (five pilot settings and
    the fixture's picture promoted, at the canvas's start), `restarted` (A4 #13's Headline size moved to Display on the
    canvas — a new start), `without_sub` (Sub no longer promoted) and `bare` (nothing promoted) — each with §73's
    scaffold, each passing the check CI holds a theme to, and the start's quality verdict empty. The controls that hold
    before anything uploads are checked here: every declared key is read in the same tree, and each variant differs from
    `start` in exactly what it is for."""
    words = {'PAGE_WORD': f'Page{nonce}', 'LAYER_WORD': f'Layer{nonce}'}
    run = subprocess.run([core.node24(), '--input-type=module', '-e', COMPILE_SETTINGS], capture_output=True, text=True, timeout=300,
                         env={**os.environ, 'ROOT': ROOT, 'PER_PAGE': str(per_page), 'SETTINGS_THEME': SETTINGS_THEME, **words})
    if run.returncode != 0:
        raise Void(f'the settings compile did not run:\n{run.stderr[-1500:]}')
    out = json.loads(run.stdout)
    if out['quality']:
        raise Void(f'the quality gate names findings on the promoted pilots ({out["quality"]}) — STOP AND ASK the owner')
    trees, custom = {}, {}
    for name, v in out['variants'].items():
        if v['failures']:
            raise Void(f'the {name} tree fails the check CI holds it to:\n      ' + '\n      '.join(v['failures']))
        files = {p: base64.b64decode(b['base64']) if isinstance(b, dict) else b for p, b in v['files'].items()}
        clash = [p for p in out['scaffold'] if p in files]
        if clash:
            raise Void(f'the scaffold would replace compiled files in {name}: {clash}')
        trees[name] = {**files, **out['scaffold']}
        custom[name] = (json.loads(files['package.json']).get('config') or {}).get('custom') or {}
        read = {k for p, b in files.items() if isinstance(b, str) and p.endswith('.hbs') for k in READS_CUSTOM.findall(b)}
        if read != set(custom[name]):
            raise Void(f'the {name} tree declares {sorted(custom[name])} and reads {sorted(read)} — GS100/GS090 would decide, not Ghost')
    # Story 7.11: every tree also declares the three dark built-ins, after the user's settings
    want = ['show_the_button', 'headline_size', 'sub', 'title', 'accent_colour', 'picture', *out['builtIns']]
    if list(custom['start']) != want or 'default' in custom['start']['picture']:
        raise Void(f'the start tree declares {list(custom["start"])} — the rows below are written for {want}, the picture with no start')
    if (custom['start']['headline_size'].get('default'), custom['restarted']['headline_size'].get('default')) != ('Large', 'Display'):
        raise Void('the restarted tree does not carry a new start for Headline size — the keep row would prove nothing')
    if 'sub' in custom['without_sub'] or list(custom['bare']) != out['builtIns']:
        raise Void('the without_sub tree still declares sub, or the bare tree declares more than the three built-ins — the forget and clear rows would prove nothing')
    return {'trees': trees, 'custom': custom, 'page_word': words['PAGE_WORD']}


def settings_phase(g, nonce, picture_path, sc):
    """§78 on T1, behind `start_guard` and a `finally` that clears the probe theme's stored settings (Ghost deletes a
    theme's files and never its `custom_theme_settings` rows, read in source: `themes/storage.js` `destroy`; activating it
    with nothing declared destroys every row its config no longer names, `_syncRepositoryWithTheme`) and then restores
    the site's theme and deletes the probe (`restore_and_delete`). Returns the rows."""
    rows = []
    starts = sc['custom']['start']

    def row(ok, page, what, detail):
        rows.append((bool(ok), page, what, detail))
        print(f'    {"PASS" if ok else "FAIL"}  {page:<26} {what} — {str(detail)[:120]}')

    def deploy(variant):
        st, res = g._multipart('themes/upload/', [('file', f'{SETTINGS_THEME}.zip', 'application/zip', contexts.zip_bytes(sc['trees'][variant]))])
        if res['themes'][0]['name'] != SETTINGS_THEME:
            raise Void(f'Ghost named the upload {res["themes"][0]["name"]!r}, not {SETTINGS_THEME!r} — the finally would not delete it')
        # an upload over the ACTIVE theme activates it again (themes/storage.js, `activateFromAPIOverride`), which syncs its
        # settings; the first upload is activated here
        if shim.active_theme(g) != SETTINGS_THEME:
            g.api('PUT', f'themes/{SETTINGS_THEME}/activate/')
        print(f'    deployed {variant} -> HTTP {st}')

    def listed():
        return {x['key']: x for x in g.api('GET', 'custom_theme_settings/')['custom_theme_settings']}

    def put(**values):
        g.api('PUT', 'custom_theme_settings/', {'custom_theme_settings': [{'key': k, 'value': v} for k, v in values.items()]})

    # Story 7.11: every tree declares the three dark built-ins, which activating the bare tree cannot clear (it declares
    # them too), and Ghost keeps a deleted theme's stored values — so they are put back to the bare tree's starts instead
    built_in_starts = {k: sc['custom']['bare'][k].get('default') for k in sc['custom']['bare']}

    def home(until):
        body = ''
        for _ in range(10):
            time.sleep(2)
            _, body = g.page('/')
            if sc['page_word'] in body and until(body):
                break
        return body

    words = lambda body, tag, cls: html.unescape(m.group(1)) if (m := re.search(f'<{tag} class="{cls}">(.*?)</{tag}>', body, re.S)) else None
    accent = lambda body: m.group(1) if (m := re.search(r'--setting-accent:\s*(#[0-9A-Fa-f]{6})', body)) else None
    picture = lambda body: m.group(0) if (m := re.search(r'<img class="cx__picture"[^>]*>', body)) else ''
    previous = shim.start_guard(g)
    try:
        # (0) a run that failed before its cleanup left stored values under this name: the bare theme, activated, clears them
        deploy('bare')
        put(**built_in_starts)
        bare = listed()
        # an unset picture is empty in two spellings, '' from the service's cache and null from the database (§78's finding)
        row(sorted(bare) == sorted(built_in_starts) and all(unset(bare[k].get('value')) == unset(v) for k, v in built_in_starts.items()), 'custom_theme_settings',
            'CONTROL — the probe theme declaring no user setting lists only the three dark built-ins, at their starts, so every value read below is this run\'s',
            {k: bare[k].get('value') for k in bare})
        # (1) each key at the start the canvas holds (Question 1)
        deploy('start')
        body = home(lambda b: 'data-headline-size=' in b)
        row(sc['page_word'] in body, '/', 'CONTROL — / serves this run\'s promoted theme', f'page word {"found" if sc["page_word"] in body else "ABSENT"}')
        got = listed()
        for key, entry in starts.items():
            row(key in got and unset(got[key].get('value')) == unset(entry.get('default')), 'custom_theme_settings', f'`{key}` listed at its start',
                f'type {got.get(key, {}).get("type")!r}, value {got.get(key, {}).get("value")!r}, start {entry.get("default")!r}')
        a4 = root_tag(body, 'a4-13')
        row('data-primary-action="on"' in a4 and 'data-headline-size="large"' in a4, '/', 'the switch and the choice draw their start', attrs_of(a4, 'data-primary-action', 'data-headline-size'))
        row('data-secondary-action="on"' in a4, '/', 'CONTROL — the secondary action, which follows the promoted primary (its disabledBy), is on while the primary is', attrs_of(a4, 'data-primary-action', 'data-secondary-action'))
        row(words(body, 'p', 'a4-13__sub') == starts['sub']['default'], '/', 'the promoted rich text prints its start, its words alone', words(body, 'p', 'a4-13__sub'))
        row(words(body, 'h2', 'a17-1__title') == starts['title']['default'], '/', 'the promoted title prints its start', words(body, 'h2', 'a17-1__title'))
        row((accent(body) or '').lower() == starts['accent_colour']['default'].lower(), '/', '`--setting-accent` is the pack\'s light accent', accent(body))
        row(picture(body) == '', '/', 'a picture setting unset, on a section with no picture of its own: the element is left out', picture(body) or 'no <img class="cx__picture">')
        # (2) a change per kind, made in Ghost, reaches the page
        put(show_the_button=True, headline_size='Medium', sub=f'Sub {nonce}', title=f'Title {nonce}', accent_colour=SETTINGS_ACCENT, picture=g.url + picture_path)
        body = home(lambda b: f'Sub {nonce}' in b and f'Title {nonce}' in b)
        a4 = root_tag(body, 'a4-13')
        row('data-headline-size="medium"' in a4, '/', 'Headline size set to Medium in Ghost: the root reads medium', attrs_of(a4, 'data-headline-size'))
        row(words(body, 'p', 'a4-13__sub') == f'Sub {nonce}', '/', 'Sub changed in Ghost: the page prints Ghost\'s words', words(body, 'p', 'a4-13__sub'))
        row(words(body, 'h2', 'a17-1__title') == f'Title {nonce}', '/', 'Title changed in Ghost: the page prints Ghost\'s words', words(body, 'h2', 'a17-1__title'))
        row((accent(body) or '').lower() == SETTINGS_ACCENT.lower(), '/', 'the accent changed in Ghost: `--setting-accent` carries it', accent(body))
        row(picture_path in picture(body), '/', 'a picture chosen in Ghost: the section shows it', picture(body))
        # (3) a setting its condition hides renders as null, so the root draws the start — while Ghost still stores Medium
        put(show_the_button=False)
        body = home(lambda b: 'data-primary-action="off"' in root_tag(b, 'a4-13'))
        a4 = root_tag(body, 'a4-13')
        row('data-primary-action="off"' in a4 and 'data-headline-size="large"' in a4, '/', 'the button off hides Headline size in Ghost: its reader draws the start', attrs_of(a4, 'data-primary-action', 'data-headline-size'))
        row('data-secondary-action="off"' in a4, '/', 'the primary off in Ghost: the secondary action follows it off, so it never stands alone (a4/13\'s disabledBy)', attrs_of(a4, 'data-primary-action', 'data-secondary-action'))
        row(listed()['headline_size'].get('value') == 'Medium', 'custom_theme_settings', 'CONTROL — Ghost still stores Medium, so the start above is the hidden setting\'s', listed()['headline_size'].get('value'))
        # (4) a text emptied in Ghost is left out (DW-349's rule, "delete means delete")
        put(sub='')
        body = home(lambda b: 'a4-13__sub' not in b)
        row('class="a4-13__sub"' not in body, '/', 'Sub emptied in Ghost: the line is left out', 'absent' if 'class="a4-13__sub"' not in body else 'PRESENT')
        held = listed()
        # An emptied text is EMPTY in two spellings (6.58.0, read in source): the API answers '' from the service's cache,
        # which keeps the value as sent (`custom-theme-settings-service.js:153`), while the base model writes null to the
        # database (`setEmptyValuesToNull`, `core/server/models/base/plugins/data-manipulation.js:16-19`), which the next
        # activation reads back. `{{#if}}` reads both as empty, so the claim below is "still empty", not one spelling of it
        row(held['sub'].get('value') in ('', None), 'custom_theme_settings', 'Sub emptied in Ghost is held empty', repr(held['sub'].get('value')))
        # (5) a redeploy with a NEW start keeps every stored value (Question 1's fact): the start is a fresh install's
        deploy('restarted')
        got = listed()
        row(got['headline_size'].get('default') == 'Display' and got['headline_size'].get('value') == 'Medium', 'custom_theme_settings',
            'a redeploy whose canvas starts at Display keeps the stored Medium', f'default {got["headline_size"].get("default")!r}, value {got["headline_size"].get("value")!r}')
        row(got['accent_colour'].get('value') == SETTINGS_ACCENT and got['sub'].get('value') in ('', None)
            and all(got[k].get('value') == held[k].get('value') for k in held if k not in ('headline_size', 'sub')),
            'custom_theme_settings', 'and every other value Ghost holds stays — the emptied Sub still empty, never its start again',
            f'accent {got["accent_colour"].get("value")!r}, sub {got["sub"].get("value")!r}, unchanged {sorted(k for k in held if got[k].get("value") == held[k].get("value"))}')
        # (6) a deploy that leaves a key out loses its value, and the next brings it back at its start (Question 2's fact)
        deploy('without_sub')
        row('sub' not in listed(), 'custom_theme_settings', 'a deploy without Sub: Ghost no longer lists it', sorted(listed()))
        deploy('start')
        got = listed()
        row(got.get('sub', {}).get('value') == starts['sub']['default'], 'custom_theme_settings',
            'promoted again and deployed: Sub returns at its start, not the value set before', got.get('sub', {}).get('value'))
    finally:
        try:
            deploy('bare')   # Ghost keeps a deleted theme's stored settings, so they are cleared while it is still active
            put(**built_in_starts)   # Story 7.11: the built-ins stay declared, so they are put back to their starts
            print(f'    the probe theme\'s stored settings cleared -> {sorted(listed())}, the built-ins at their starts')
        except Exception as e:  # the restore below still runs, and decides
            print(f'    clearing the probe theme\'s stored settings FAILED ({type(e).__name__}: {e}) — restoring anyway')
        shim.restore_and_delete(g, previous, [SETTINGS_THEME])
    bad = [r for r in rows if r[2].startswith('CONTROL') and not r[0]]
    if bad:
        raise Void('A SETTINGS CONTROL FAILED — nothing here is a result:\n      ' + '\n      '.join(f'{p}: {w} — {d}' for _, p, w, d in bad))
    return rows


# ── Story 7.11 (§79): the three dark built-ins, on a real Ghost ────────────────────────────────────────────────────
BUILT_INS_THEME = 'inflozo-probe-dark-built-ins'   # its own name, so its stored settings are its own (Ghost keys them by theme)
DARK_ACCENT = '#3366FF'   # the Dark accent color this run picks in Ghost, a valid `#rrggbb` (custom-theme-settings-service.js:127-133)
COMPILE_BUILT_INS = r"""
const root = process.env.ROOT
const pilots = await import(`${root}/tools/pilot-theme.mjs`)
const gate = await import(`${root}/packages/theme-compiler/gate/index.ts`)
const rt = await import(`${root}/packages/section-runtime/src/index.ts`)
const { REFERENCE_PACK } = await import(`${root}/packages/section-runtime/src/reference.ts`)
const theme = { name: process.env.BUILT_INS_THEME, version: '1.0.0', description: 'The pilots, with the dark built-ins' }
const words = { pageWord: process.env.PAGE_WORD, layerWord: process.env.LAYER_WORD }
const base = { theme, postsPerPage: Number(process.env.PER_PAGE), find: pilots.library() }
const variants = { light_only: pilots.compilePilots(words, { ...base, darkEnabled: false }), light_dark: pilots.compilePilots(words, { ...base, darkEnabled: true }) }
const enc = (files) => Object.fromEntries(Object.entries(files).map(([p, b]) => [p, typeof b === 'string' ? b : { base64: Buffer.from(b).toString('base64') }]))
process.stdout.write(JSON.stringify({
  variants: Object.fromEntries(Object.entries(variants).map(([name, v]) => {
    const q = gate.qualityGate(v.files, { pack: REFERENCE_PACK, library: v.find })
    return [name, { files: enc(v.files), custom: v.custom, failures: pilots.themeFailures(v.files, v.instanceIds), quality: [...q.errors, ...q.warnings].map((f) => `${f.code} ${f.refs.join(',')}`) }]
  })),
  scaffold: pilots.SCAFFOLD,
  builtIns: rt.RESERVED_SETTING_KEYS, schemeClass: rt.SCHEME_CLASS, stamp: rt.SITE_LOGO_ATTR,
  pack: { light: { accent: REFERENCE_PACK.light.accent, background: REFERENCE_PACK.light.background }, dark: { accent: REFERENCE_PACK.dark.accent, background: REFERENCE_PACK.dark.background } },
}))
"""


def built_ins_compiled(nonce, per_page):
    """Story 7.11's two trees, compiled under BUILT_INS_THEME with the run's page word and NO user setting: `light_only`
    (the pilots on a Light only project) and `light_dark` (the same project, Light + Dark) — each with §73's scaffold,
    each passing the check CI holds a theme to with an empty quality verdict. The controls that hold before anything
    uploads: each declares exactly the three built-ins and reads each, Color scheme starts on Light and on Auto, the two
    `default.hbs` are byte-identical (no special case), and the header's logo picture carries the stamp."""
    words = {'PAGE_WORD': f'Page{nonce}', 'LAYER_WORD': f'Layer{nonce}'}
    run = subprocess.run([core.node24(), '--input-type=module', '-e', COMPILE_BUILT_INS], capture_output=True, text=True, timeout=300,
                         env={**os.environ, 'ROOT': ROOT, 'PER_PAGE': str(per_page), 'BUILT_INS_THEME': BUILT_INS_THEME, **words})
    if run.returncode != 0:
        raise Void(f'the built-ins compile did not run:\n{run.stderr[-1500:]}')
    out = json.loads(run.stdout)
    trees, custom = {}, {}
    for name, v in out['variants'].items():
        if v['failures']:
            raise Void(f'the {name} tree fails the check CI holds it to:\n      ' + '\n      '.join(v['failures']))
        if v['quality']:
            raise Void(f'the quality gate names findings on the {name} tree ({v["quality"]}) — STOP AND ASK the owner')
        files = {p: base64.b64decode(b['base64']) if isinstance(b, dict) else b for p, b in v['files'].items()}
        clash = [p for p in out['scaffold'] if p in files]
        if clash:
            raise Void(f'the scaffold would replace compiled files in {name}: {clash}')
        trees[name] = {**files, **out['scaffold']}
        custom[name] = (json.loads(files['package.json']).get('config') or {}).get('custom') or {}
        read = {k for p, b in files.items() if isinstance(b, str) and p.endswith('.hbs') for k in READS_CUSTOM.findall(b)}
        if list(custom[name]) != out['builtIns'] or read != set(out['builtIns']):
            raise Void(f'the {name} tree declares {list(custom[name])} and reads {sorted(read)} — not exactly the three built-ins')
    starts = (custom['light_only']['color_scheme'].get('default'), custom['light_dark']['color_scheme'].get('default'))
    if starts != ('Light', 'Auto'):
        raise Void(f'Color scheme starts on {starts} — Question 1 rules Light (Light only) and Auto (Light + Dark)')
    if trees['light_only']['default.hbs'] != trees['light_dark']['default.hbs']:
        raise Void('default.hbs differs between the two trees — the readers took a special case, and the keep row would read two themes')
    if f'{out["stamp"]}=""' not in ''.join(b for p, b in trees['light_only'].items() if isinstance(b, str) and p.startswith('partials/')):
        raise Void(f'no partial carries {out["stamp"]} — the dark logo rows would read a picture nothing stamps')
    return {**out, 'trees': trees, 'custom': custom, 'page_word': words['PAGE_WORD']}


# Chromium (the repository's Playwright) reading `/` as a visitor's browser does, on a device in light or dark: the pins
# on <body>, the media query, `--accent` and `--bg-page` on :root, and the stamped picture's computed `content` and `src`;
# with every stylesheet disabled, `--accent` reads empty (the CONTROL: the values are the theme's).
BUILT_INS_DRIVER = r"""
const { chromium } = require(process.env.PLAYWRIGHT)
const job = JSON.parse(process.env.JOB)
;(async () => {
  const browser = await chromium.launch()
  const out = []
  try {
    for (const device of job.devices) {
      const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, colorScheme: device })
      const page = await context.newPage()
      const response = await page.goto(job.url, { waitUntil: 'load' })
      const read = await page.evaluate(({ stamp, word }) => {
        const html = document.documentElement
        const img = document.querySelector(`img[${stamp}]`)
        const r = {
          ours: document.body.innerHTML.includes(word),
          pins: [...document.body.classList].filter((c) => /^scheme-/.test(c)),
          dark: matchMedia('(prefers-color-scheme: dark)').matches,
          accent: getComputedStyle(html).getPropertyValue('--accent').trim(),
          page: getComputedStyle(html).getPropertyValue('--bg-page').trim(),
          logo: img === null ? null : { content: getComputedStyle(img).content, src: img.getAttribute('src') },
        }
        for (const s of document.styleSheets) s.disabled = true
        r.withoutStyles = getComputedStyle(html).getPropertyValue('--accent').trim()
        for (const s of document.styleSheets) s.disabled = false
        return r
      }, { stamp: job.stamp, word: job.word })
      out.push({ device, status: response.status(), ...read })
      await context.close()
    }
  } finally {
    await browser.close()
  }
  process.stdout.write(JSON.stringify(out))
})().catch((e) => { process.stderr.write(String((e && e.stack) || e)); process.exit(2) })
"""


def drawn(g, bi, devices=('light', 'dark')):
    """`/` read in Chromium on each device — a list of readings, one per device."""
    run = subprocess.run(['node', '-e', BUILT_INS_DRIVER], capture_output=True, text=True, timeout=300,
                         env={**os.environ, 'PLAYWRIGHT': core.PLAYWRIGHT,
                              'JOB': json.dumps({'url': g.url + '/', 'devices': list(devices), 'stamp': bi['stamp'], 'word': bi['page_word']})})
    if run.returncode != 0:
        raise Void(f'the Chromium driver failed:\n{run.stderr[-2000:]}')
    return json.loads(run.stdout)


def site_logo(g):
    """The site's own logo setting, read through the staff token (`GET settings/`)."""
    return next((x.get('value') for x in g.api('GET', 'settings/')['settings'] if x.get('key') == 'logo'), None)


def set_site_logo(g, value):
    g.api('PUT', 'settings/', {'settings': [{'key': 'logo', 'value': value}]})


def built_ins_phase(g, bi, logo_url, dark_logo_url):
    """§79 on T1, behind `start_guard`, the site's logo read first, and a `finally` that puts the probe's three built-ins
    back to the Light only tree's starts (Ghost keeps a deleted theme's stored values), restores the site's logo and reads
    it back, then restores the site's theme and deletes the probe (`restore_and_delete`). Returns the rows."""
    rows = []
    starts = {k: e.get('default') for k, e in bi['custom']['light_only'].items()}
    light, dark = bi['schemeClass']['light'], bi['schemeClass']['dark']
    pack = bi['pack']

    def row(ok, page, what, detail):
        rows.append((bool(ok), page, what, detail))
        print(f'    {"PASS" if ok else "FAIL"}  {page:<26} {what} — {str(detail)[:120]}')

    def deploy(variant):
        st, res = g._multipart('themes/upload/', [('file', f'{BUILT_INS_THEME}.zip', 'application/zip', contexts.zip_bytes(bi['trees'][variant]))])
        if res['themes'][0]['name'] != BUILT_INS_THEME:
            raise Void(f'Ghost named the upload {res["themes"][0]["name"]!r}, not {BUILT_INS_THEME!r} — the finally would not delete it')
        if shim.active_theme(g) != BUILT_INS_THEME:
            g.api('PUT', f'themes/{BUILT_INS_THEME}/activate/')
        print(f'    deployed {variant} -> HTTP {st}')

    def listed():
        return {x['key']: x for x in g.api('GET', 'custom_theme_settings/')['custom_theme_settings']}

    def put(**values):
        g.api('PUT', 'custom_theme_settings/', {'custom_theme_settings': [{'key': k, 'value': v} for k, v in values.items()]})

    def pins(body):
        m = re.search(r'<body[^>]*\sclass="([^"]*)"', body)
        return [c for c in (m.group(1).split() if m else []) if c.startswith('scheme-')]

    def home(until):
        body = ''
        for _ in range(10):
            time.sleep(2)
            _, body = g.page('/')
            if bi['page_word'] in body and until(body):
                break
        return body

    def by_device(readings):
        return {r['device']: r for r in readings}

    logo_before = site_logo(g)
    print(f'    the site\'s logo before the run: {logo_before!r}')
    # Story 7.11's review: a run that died between setting the probe's logo and its `finally` leaves it as the site's, and
    # "restoring" to it would pass the CONTROL below — so the run refuses before it writes anything
    if unset(logo_before) is not None and urllib.parse.urlparse(str(logo_before)).path == urllib.parse.urlparse(logo_url).path:
        raise Void(f'the site\'s logo is already the probe\'s picture ({logo_before!r}) — an earlier run died before its restore; '
                   'set T1\'s logo back by hand (Settings → Design) and run again')
    previous = shim.start_guard(g)
    try:
        # (0) Light only: each built-in at its start — Ghost keeps a deleted theme's stored values under its name, so they
        # are put back to the starts first and the value rows read that put; the `default` rows are Ghost's own reading of
        # the declared start, and Ghost seeding a NEW key from its default is §78's row (the review, 2026-10-14)
        deploy('light_only')
        put(**starts)
        got = listed()
        row(sorted(got) == sorted(starts), 'custom_theme_settings', 'CONTROL — the probe lists exactly the three built-ins', sorted(got))
        for key, start in starts.items():
            # an unset picture is empty in two spellings ('' from the cache, null from the database — §78), so both read as none
            row(key in got and unset(got[key].get('value')) == unset(start) and unset(got[key].get('default')) == unset(start), 'custom_theme_settings',
                f'`{key}` declared at its Light only start (Ghost\'s `default`) and put back to it', f'type {got.get(key, {}).get("type")!r}, value {got.get(key, {}).get("value")!r}, default {got.get(key, {}).get("default")!r}')
        body = home(lambda b: light in pins(b))
        row(bi['page_word'] in body, '/', 'CONTROL — / serves this run\'s theme', f'page word {"found" if bi["page_word"] in body else "ABSENT"}')
        row(pins(body) == [light], '/', 'Color scheme at its Light only start: <body> carries scheme-light', pins(body))
        # (1) the pin, changed in Ghost: Auto writes no class, Dark writes scheme-dark — and the page resolves dark under it
        put(color_scheme='Auto')
        body = home(lambda b: pins(b) == [])
        row(pins(body) == [], '/', 'Color scheme set to Auto in Ghost: no scheme class', pins(body) or 'none')
        put(color_scheme='Dark')
        body = home(lambda b: pins(b) == [dark])
        row(pins(body) == [dark], '/', 'Color scheme set to Dark in Ghost: <body> carries scheme-dark', pins(body))
        seen = by_device(drawn(g, bi))
        for device, r in seen.items():
            row(r['ours'] and r['status'] == 200, f'/ ({device} device)', 'CONTROL — Chromium reads this run\'s theme', f'HTTP {r["status"]}')
            row(r['dark'] == (device == 'dark'), f'/ ({device} device)', 'CONTROL — the media query reports the emulated device', r['dark'])
            row(r['withoutStyles'] == '', f'/ ({device} device)', 'CONTROL — with the stylesheets off `--accent` reads empty, so the values below are the theme\'s', repr(r['withoutStyles']))
            row(r['pins'] == [dark] and r['page'].lower() == pack['dark']['background'].lower() and r['accent'].lower() == pack['dark']['accent'].lower(),
                f'/ ({device} device)', 'pinned Dark: the page resolves dark on either device — the dark ground and the dark accent Ghost seeded',
                f'pins {r["pins"]}, --bg-page {r["page"]}, --accent {r["accent"]}')
        # (2) the dark accent, changed in Ghost: it reaches the head and `--accent` in dark
        put(dark_accent_color=DARK_ACCENT)
        body = home(lambda b: DARK_ACCENT in b)
        row(f'--setting-dark-accent: {DARK_ACCENT}' in body, '/', 'Dark accent color set in Ghost: the head\'s settings <style> carries it', 'present' if f'--setting-dark-accent: {DARK_ACCENT}' in body else 'ABSENT')
        seen = by_device(drawn(g, bi, ('light',)))
        row(seen['light']['accent'].lower() == DARK_ACCENT.lower(), '/ (light device)', 'pinned Dark: `--accent` is the colour set in Ghost', seen['light']['accent'])
        # (3) the dark logo with NO site logo: nothing prints a logo for `content` to replace, so the wordmark shows pinned Dark
        set_site_logo(g, None)
        put(dark_logo=dark_logo_url)
        body = home(lambda b: dark_logo_url in b)
        stamped, wordmark = f'{bi["stamp"]}=' in body, 'class="a1-1__wordmark"' in body
        row(dark_logo_url in body and not stamped and wordmark, '/',
            'Dark logo set, the site has no logo: no picture carries the stamp and the header draws its wordmark',
            f'dark logo {"in the head" if dark_logo_url in body else "ABSENT"}, stamp {"PRESENT" if stamped else "none"}, wordmark {"drawn" if wordmark else "ABSENT"}')
        # then the site's logo set for the run — the Dark logo drawn in dark, Ghost's in light
        set_site_logo(g, logo_url)
        body = home(lambda b: f'{bi["stamp"]}=""' in b and dark_logo_url in b)
        row(f'{bi["stamp"]}=""' in body, '/', 'the site has a logo: the header\'s logo picture carries the stamp', 'stamped' if f'{bi["stamp"]}=""' in body else 'ABSENT')
        row(f'--setting-dark-logo: url(&quot;{dark_logo_url}' in body or f'--setting-dark-logo: url("{dark_logo_url}' in body, '/',
            'Dark logo set in Ghost: the head\'s settings <style> carries it as a url()', 'present' if dark_logo_url in body else 'ABSENT')
        seen = by_device(drawn(g, bi, ('light',)))
        logo = seen['light']['logo'] or {}
        row(dark_logo_url in (logo.get('content') or '') and logo.get('src') == logo_url, '/ (light device)',
            'pinned Dark: the logo picture draws the Dark logo, its own `src` still Ghost\'s logo', f'content {str(logo.get("content"))[:60]}, src {logo.get("src")}')
        put(color_scheme='Light')
        home(lambda b: pins(b) == [light])
        seen = by_device(drawn(g, bi))
        for device, r in seen.items():
            logo = r['logo'] or {}
            row(r['pins'] == [light] and logo.get('content') == 'normal' and logo.get('src') == logo_url, f'/ ({device} device)',
                'pinned Light: the logo picture draws Ghost\'s logo — `content` is `normal`', f'pins {r["pins"]}, content {logo.get("content")}, src {logo.get("src")}')
        # (4) Question 2's fact, re-executed: the project switched to Light + Dark and deployed again — Ghost keeps the stored
        # values under the new start
        deploy('light_dark')
        got = listed()
        row(got['color_scheme'].get('default') == 'Auto' and got['color_scheme'].get('value') == 'Light', 'custom_theme_settings',
            'a Light + Dark deploy (start Auto) keeps the stored Light', f'default {got["color_scheme"].get("default")!r}, value {got["color_scheme"].get("value")!r}')
        row(got['dark_accent_color'].get('value') == DARK_ACCENT and got['dark_logo'].get('value') == dark_logo_url, 'custom_theme_settings',
            'and keeps the Dark accent color and the Dark logo set in Ghost', f'{got["dark_accent_color"].get("value")!r}, {str(got["dark_logo"].get("value"))[:60]!r}')
        body = home(lambda b: pins(b) == [light])
        row(pins(body) == [light], '/', 'so the redeployed site is still pinned Light', pins(body))
    finally:
        try:
            # Story 7.11's review: only into the probe — a failed upload or activation leaves the site's own theme active,
            # and Casper declares a `color_scheme` of its own
            if shim.active_theme(g) != BUILT_INS_THEME:
                raise Void(f'the active theme is {shim.active_theme(g)!r}, not the probe — nothing put back')
            put(**starts)
            back = {k: v.get('value') for k, v in listed().items()}
            print(f'    the probe\'s built-ins put back to their starts -> {back}')
            rows.append((all(unset(back.get(k)) == unset(v) for k, v in starts.items()), 'custom_theme_settings',
                         'CONTROL — the probe\'s built-ins read back at their starts', back))
        except Exception as e:  # the restores below still run, and decide
            print(f'    putting the built-ins back FAILED ({type(e).__name__}: {e}) — restoring anyway')
        try:
            set_site_logo(g, logo_before)
            back = site_logo(g)
            print(f'    the site\'s logo restored -> {back!r}')
            rows.append((unset(back) == unset(logo_before), 'settings', 'CONTROL — the site\'s logo read back as it was before the run (no logo read as none in either spelling)', f'{back!r} (before {logo_before!r})'))
        except Exception as e:
            rows.append((False, 'settings', 'CONTROL — the site\'s logo read back as it was before the run', f'FAILED: {type(e).__name__}: {e}'))
        shim.restore_and_delete(g, previous, [BUILT_INS_THEME])
    bad = [r for r in rows if r[2].startswith('CONTROL') and not r[0]]
    if bad:
        raise Void('A BUILT-INS CONTROL FAILED — nothing here is a result:\n      ' + '\n      '.join(f'{p}: {w} — {d}' for _, p, w, d in bad))
    return rows


# ── Story 7.12 (§80): the locale files, on a real Ghost ────────────────────────────────────────────────────────────
LOCALES_THEME = 'inflozo-probe-locales'   # its own name, so nothing of the pilots' theme is touched
POST_ONLY = 'post.share'   # a label the probe prints on post.hbs alone (no pilot prints it anywhere)
POST_ONLY_LINE = f'<p class="probe-post-only">{{{{t "{POST_ONLY}"}}}}</p>'
# the I/O matrix's apostrophe row said 5.4.3 "quotes" this; executed locally it prints `'5' Min. Lesezeit`, as the shim does —
# planted in `valid` (and so in both broken probes) to read what T1's own 5.4.3 prints (the owner's Question 3)
APOSTROPHE = "'{minutes}' Min. Lesezeit"
COMPILE_LOCALES = r"""
const root = process.env.ROOT
const pilots = await import(`${root}/tools/pilot-theme.mjs`)
const lib = await import(`${root}/packages/library/src/index.ts`)
const gate = await import(`${root}/packages/theme-compiler/gate/index.ts`)
const { REFERENCE_PACK } = await import(`${root}/packages/section-runtime/src/reference.ts`)
const theme = { name: process.env.LOCALES_THEME, version: '1.0.0', description: 'The pilots, in another language' }
const words = { pageWord: process.env.PAGE_WORD, layerWord: process.env.LAYER_WORD }
const base = { theme, postsPerPage: Number(process.env.PER_PAGE), find: pilots.library() }
const variants = {
  de: pilots.compilePilots(words, { ...base, language: 'de', strings: lib.resolveStrings(pilots.PILOT_DE) }),
  ru: pilots.compilePilots(words, { ...base, language: 'ru' }),
}
const enc = (files) => Object.fromEntries(Object.entries(files).map(([p, b]) => [p, typeof b === 'string' ? b : { base64: Buffer.from(b).toString('base64') }]))
process.stdout.write(JSON.stringify({
  variants: Object.fromEntries(Object.entries(variants).map(([name, v]) => {
    const q = gate.qualityGate(v.files, { pack: REFERENCE_PACK, library: v.find })
    return [name, { files: enc(v.files), failures: pilots.themeFailures(v.files, v.instanceIds), quality: [...q.errors, ...q.warnings].map((f) => `${f.code} ${f.refs.join(',')}`) }]
  })),
  scaffold: pilots.SCAFFOLD,
  overrides: pilots.PILOT_DE,
  english: { 'nav.more': lib.CATALOG.keys['nav.more'].en, [process.env.POST_ONLY]: lib.CATALOG.keys[process.env.POST_ONLY].en },
}))
"""


def locales_compiled(nonce, per_page):
    """Story 7.12's trees under LOCALES_THEME, with the run's page word: `de` (the pilots in German with `PILOT_DE`) and
    `ru` (the pilots in Russian, for the local gate and §D.b's whole faces), each with §73's scaffold and passing the check
    CI holds a theme to with an empty quality verdict; and three probe trees made from `de`, never compiled — `valid` (one
    post-only label planted, "Teilen" in its `de.json`), `broken_default` (`Mehr {` on `nav.more`) and `broken_post`
    (`Teilen {` on the planted label). The controls that hold before anything uploads: the two locale files and their equal
    key sets, the overrides in `de.json`, a whole face in `ru`, and each probe differing from `valid` in its one value."""
    words = {'PAGE_WORD': f'Page{nonce}', 'LAYER_WORD': f'Layer{nonce}'}
    run = subprocess.run([core.node24(), '--input-type=module', '-e', COMPILE_LOCALES], capture_output=True, text=True, timeout=300,
                         env={**os.environ, 'ROOT': ROOT, 'PER_PAGE': str(per_page), 'LOCALES_THEME': LOCALES_THEME, 'POST_ONLY': POST_ONLY, **words})
    if run.returncode != 0:
        raise Void(f'the locales compile did not run:\n{run.stderr[-1500:]}')
    out = json.loads(run.stdout)
    trees = {}
    for name, v in out['variants'].items():
        if v['failures']:
            raise Void(f'the {name} tree fails the check CI holds it to:\n      ' + '\n      '.join(v['failures']))
        if v['quality']:
            raise Void(f'the quality gate names findings on the {name} tree ({v["quality"]}) — STOP AND ASK the owner')
        files = {p: base64.b64decode(b['base64']) if isinstance(b, dict) else b for p, b in v['files'].items()}
        clash = [p for p in out['scaffold'] if p in files]
        if clash:
            raise Void(f'the scaffold would replace compiled files in {name}: {clash}')
        locales = sorted(p for p in files if p.startswith('locales/'))
        if locales != sorted(['locales/en.json', f'locales/{name}.json']):
            raise Void(f'the {name} tree carries {locales} — not en.json and {name}.json')
        if list(json.loads(files['locales/en.json'])) != list(json.loads(files[f'locales/{name}.json'])):
            raise Void(f'the {name} tree\'s two locale files hold different keys (V3)')
        trees[name] = {**files, **out['scaffold']}
    de = json.loads(trees['de']['locales/de.json'])
    if any(de.get(k) != v for k, v in out['overrides'].items()) or json.loads(trees['de']['locales/en.json'])['nav.more'] != out['english']['nav.more']:
        raise Void('de.json does not carry PILOT_DE, or en.json does not carry the English — the label rows would read nothing of ours')
    if not any(p.endswith('-full.woff2') for p in trees['ru']):
        raise Void('the ru tree ships no whole face — §D.b\'s coverage would be unexercised')
    if any(f'"{POST_ONLY}"' in b for p, b in trees['de'].items() if isinstance(b, str) and p.endswith('.hbs')):
        raise Void(f'the compiled tree already prints {POST_ONLY} — the post-only probe would not be post-only')

    def probe(values):
        t = dict(trees['de'])
        if not t['post.hbs'].startswith('{{!< default}}\n'):
            raise Void('post.hbs does not open with its layout line — the planted label has no place to go')
        t['post.hbs'] = t['post.hbs'].replace('{{!< default}}\n', '{{!< default}}\n' + POST_ONLY_LINE + '\n', 1)
        t['locales/de.json'] = json.dumps({**de, **values}, indent=2, ensure_ascii=False) + '\n'
        return t
    valid = {'nav.more': de['nav.more'], POST_ONLY: 'Teilen', 'post.reading_time': APOSTROPHE}
    probes = {'valid': probe(valid), 'broken_default': probe({**valid, 'nav.more': 'Mehr {'}),
              'broken_post': probe({**valid, POST_ONLY: 'Teilen {'})}
    return {'trees': trees, 'probes': probes, 'valid': valid, 'english': out['english'], 'overrides': out['overrides'],
            'page_word': words['PAGE_WORD']}


def site_locale(g):
    """The site's Publication Language, read through the staff token (`GET settings/`)."""
    return next((x.get('value') for x in g.api('GET', 'settings/')['settings'] if x.get('key') == 'locale'), None)


def set_locale(g, value):
    g.api('PUT', 'settings/', {'settings': [{'key': 'locale', 'value': value}]})


MORE_LABEL = re.compile(r'class="a1-1__more-trigger"[^>]*>\s*([^<]*?)\s*<')


def words_of(body):
    """A page's first words, tags dropped — what an error page says."""
    return re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', ' ', body))).strip()[:120]


def locales_phase(g, lc, post_path, local):
    """§80 on T1, behind `start_guard`, the site's locale read first, and a `finally` that puts it back and reads it back,
    then restores the site's theme and deletes the probe (`restore_and_delete`). Returns the rows."""
    rows = []

    def row(ok, page, what, detail):
        rows.append((bool(ok), page, what, detail))
        print(f'    {"PASS" if ok else "FAIL"}  {page:<26} {what} — {str(detail)[:120]}')

    def deploy(tree, label):
        st, res = g._multipart('themes/upload/', [('file', f'{LOCALES_THEME}.zip', 'application/zip', contexts.zip_bytes(tree))])
        if res['themes'][0]['name'] != LOCALES_THEME:
            raise Void(f'Ghost named the upload {res["themes"][0]["name"]!r}, not {LOCALES_THEME!r} — the finally would not delete it')
        if shim.active_theme(g) != LOCALES_THEME:
            g.api('PUT', f'themes/{LOCALES_THEME}/activate/')
        print(f'    deployed {label} -> HTTP {st}')

    def read(path, until, tries=12):
        st, body = 0, ''
        for _ in range(tries):
            time.sleep(2)
            st, body = g.page(path)
            if until(st, body):
                break
        return st, body

    def lang(body):
        m = re.search(r'<html[^>]*\blang="([^"]*)"', body)
        return m.group(1) if m else None

    def more(body):
        m = MORE_LABEL.search(body)
        return m.group(1) if m else None

    word = lc['page_word']
    # the local half, recorded beside the T1 rows: both pinned gscans pass a de.json whose value 5.4.3 cannot parse
    for name in ('broken_default', 'broken_post'):
        for major, r in local[f'locales-{name}'].items():
            v = r['verdict']
            row(not v['errors'] and not v['warnings'], f'gscan {r["gscan"]}', f'gscan passes `{name}`\'s de.json — it parses JSON and reads no ICU, so only Inflozo\'s judge refuses the value',
                f'{len(v["errors"])} error(s) / {len(v["warnings"])} warning(s)')
    locale_before = site_locale(g)
    print(f'    the site\'s locale before the run: {locale_before!r}')
    if not locale_before:
        raise Void('the site reports no locale — there is nothing to put back')
    previous = shim.start_guard(g)
    try:
        # (1) the German tree under locale de: Ghost reads locales/de.json, exactly named
        deploy(lc['trees']['de'], 'de')
        set_locale(g, 'de')
        st, body = read('/', lambda s, b: word in b and lang(b) == 'de')
        row(word in body and lang(body) == 'de', '/', 'CONTROL — this run\'s theme, under locale de (`<html lang>`)', f'HTTP {st}, lang {lang(body)!r}')
        row(more(body) == lc['overrides']['nav.more'], '/ (locale de)', 'A1 #1\'s More label prints de.json\'s override', repr(more(body)))
        st, body = read(post_path, lambda s, b: lang(b) == 'de')
        german = lc['overrides']['post.reading_time'].split('}', 1)[1].strip()
        row(st == 200 and german in body and 'min read' not in body, f'{post_path} (locale de)', 'the post\'s reading time prints de.json\'s override', f'HTTP {st}, {german!r} {"found" if german in body else "ABSENT"}')
        # (2) locale fr, which no file names: Ghost falls back to en.json (VERIFY-AT-BUILD 32's file fallback)
        set_locale(g, 'fr')
        st, body = read('/', lambda s, b: lang(b) == 'fr')
        row(word in body and lang(body) == 'fr', '/', 'CONTROL — this run\'s theme, under locale fr (`<html lang>`)', f'HTTP {st}, lang {lang(body)!r}')
        row(more(body) == lc['english']['nav.more'], '/ (locale fr)', 'with no fr.json, the More label prints en.json\'s English — the file fallback', repr(more(body)))
        # (3) DW-142's observation, under de: the valid twin, then a broken value on every page's label and on a post's alone
        set_locale(g, 'de')
        deploy(lc['probes']['valid'], 'valid')
        st_home, home = read('/', lambda s, b: lang(b) == 'de' and more(b) == lc['valid']['nav.more'])
        st_post, post = read(post_path, lambda s, b: lc['valid'][POST_ONLY] in b)
        row(st_home == 200 and word in home and more(home) == lc['valid']['nav.more'], '/ (valid)', 'CONTROL — the valid twin answers 200 with its More label', f'HTTP {st_home}, {more(home)!r}')
        row(st_post == 200 and f'>{lc["valid"][POST_ONLY]}<' in post, f'{post_path} (valid)', 'CONTROL — the valid twin answers 200 on a post with the planted label', f'HTTP {st_post}')
        quoted = re.search(r"'(\d+)' Min\. Lesezeit", html.unescape(post))
        literal = '{minutes}' in html.unescape(post)
        row(quoted is not None and not literal, f'{post_path} (valid)', f'`{APOSTROPHE}` prints its placeholder filled, the apostrophes kept — as 5.4.3 (parser 2.1.3) and the shim print it locally, so 5.4.3 does not quote it',
            repr(quoted.group(0)) if quoted else ('the placeholder printed literally' if literal else 'no reading time found'))
        deploy(lc['probes']['broken_default'], 'broken_default')
        st_home, home = read('/', lambda s, b: s != 200)
        st_post, post = read(post_path, lambda s, b: s != 200, tries=4)
        row(st_home != 200, '/ (broken_default)', '`Mehr {` on a label default.hbs prints on every page: `/` errors', f'HTTP {st_home} — {words_of(home)!r}')
        row(st_post != 200, f'{post_path} (broken_default)', 'and so does a post', f'HTTP {st_post} — {words_of(post)!r}')
        deploy(lc['probes']['broken_post'], 'broken_post')
        st_post, post = read(post_path, lambda s, b: s != 200)
        st_home, home = read('/', lambda s, b: s == 200 and word in b, tries=6)
        row(st_post != 200, f'{post_path} (broken_post)', '`Teilen {` on a label only a post prints: the post errors', f'HTTP {st_post} — {words_of(post)!r}')
        row(st_home == 200 and word in home, '/ (broken_post)', 'while `/`, which does not print it, answers 200 — "every page that shows it"', f'HTTP {st_home}')
    finally:
        try:
            set_locale(g, locale_before)
            back = site_locale(g)
            print(f'    the site\'s locale restored -> {back!r}')
            rows.append((back == locale_before, 'settings', 'CONTROL — the site\'s locale read back as it was before the run', f'{back!r} (before {locale_before!r})'))
        except Exception as e:  # the theme restore below still runs, and decides
            rows.append((False, 'settings', 'CONTROL — the site\'s locale read back as it was before the run', f'FAILED: {type(e).__name__}: {e}'))
        shim.restore_and_delete(g, previous, [LOCALES_THEME])
    bad = [r for r in rows if r[2].startswith('CONTROL') and not r[0]]
    if bad:
        raise Void('A LOCALES CONTROL FAILED — nothing here is a result:\n      ' + '\n      '.join(f'{p}: {w} — {d}' for _, p, w, d in bad))
    return rows


# ── Story 7.13 (§81): cards.css and cards.js on a real Ghost ─────────────────────────────────────────────────────────
CARDS_THEME = 'inflozo-probe-cards'   # its own name, so nothing of the pilots' theme is touched
# a designed callout, toggle and gallery (the spec's Tasks): one static card and the two scripted cards the browser rows
# drive; each value is one the registry offers, and none is its start, so each card is excluded
CARD_PROBE = {'callout': {'emoji': 'off'}, 'toggle': {'chevron': 'left'}, 'gallery': {'gutter': 'loose'}}
# record-cards.py's own page — C.4's article created as a Ghost PAGE, a draft between its runs — read through its preview
# link (`/p/<uuid>/`), which Ghost renders through the ACTIVE theme's `page.hbs` (the stand-in, which prints `{{content}}`;
# no pilot prints a post's body yet). The article carries a callout, a toggle and a five-image gallery (corpus.json).
STYLE_GUIDE_PAGE = 'inflozo-style-guide-page'
COMPILE_CARDS = r"""
const root = process.env.ROOT
const pilots = await import(`${root}/tools/pilot-theme.mjs`)
const lib = await import(`${root}/packages/library/src/index.ts`)
const gate = await import(`${root}/packages/theme-compiler/gate/index.ts`)
const { CARDS_JS_TAG } = await import(`${root}/packages/library/src/modules.ts`)
const { REFERENCE_PACK } = await import(`${root}/packages/section-runtime/src/reference.ts`)
const theme = { name: process.env.CARDS_THEME, version: '1.0.0', description: 'The pilots, with designed cards' }
const words = { pageWord: process.env.PAGE_WORD, layerWord: process.env.LAYER_WORD }
const cardDesigns = JSON.parse(process.env.CARD_DESIGNS)
const v = pilots.compilePilots(words, { theme, postsPerPage: Number(process.env.PER_PAGE), cardDesigns })
const q = gate.qualityGate(v.files, { pack: REFERENCE_PACK, library: v.find })
const enc = (files) => Object.fromEntries(Object.entries(files).map(([p, b]) => [p, typeof b === 'string' ? b : { base64: Buffer.from(b).toString('base64') }]))
const ghost = pilots.ghostCards()
const designed = lib.designedCards(lib.parseCardDesigns(cardDesigns))
process.stdout.write(JSON.stringify({
  files: enc(v.files), failures: pilots.themeFailures(v.files, v.instanceIds), quality: [...q.errors, ...q.warnings].map((f) => `${f.code} ${f.refs.join(',')}`),
  scaffold: pilots.SCAFFOLD,
  // the registry's own words, read, never restated here: each designed card's root, Ghost's chunk names, the scripts
  roots: Object.fromEntries(designed.map((c) => [c.key, c.root])),
  exclude: lib.excludedChunks(lib.parseCardDesigns(cardDesigns), Object.keys(ghost.styles)),
  scripted: lib.excludedChunks(lib.parseCardDesigns(cardDesigns), Object.keys(ghost.scripts)),
  kept: Object.keys(ghost.styles).filter((n) => !lib.excludedChunks(lib.parseCardDesigns(cardDesigns), Object.keys(ghost.styles)).includes(n)),
  keptScripts: Object.keys(ghost.scripts).filter((n) => !lib.excludedChunks(lib.parseCardDesigns(cardDesigns), Object.keys(ghost.scripts)).includes(n)),
  ghostHead: lib.GHOST_BLOCK_HEAD, cardsJsTag: CARDS_JS_TAG, widths: lib.KOENIG_WIDTHS,
}))
"""


def cards_compiled(nonce, per_page):
    """Story 7.13's tree under CARDS_THEME, with the run's page word: the pilots with `CARD_PROBE` designed, §73's scaffold
    beside it, passing the check CI holds a theme to with an empty quality verdict. The controls that hold before anything
    uploads: `card_assets.exclude` names exactly the three's Ghost chunks; `cards.css` opens with D12's widths and carries
    Ghost's block with each of the three's chunk and no other; `cards.js` carries the two scripted cards' chunks alone;
    `default.hbs`'s head links `cards.css` before `screen.css` and carries the cards tag."""
    words = {'PAGE_WORD': f'Page{nonce}', 'LAYER_WORD': f'Layer{nonce}'}
    run = subprocess.run([core.node24(), '--input-type=module', '-e', COMPILE_CARDS], capture_output=True, text=True, timeout=300,
                         env={**os.environ, 'ROOT': ROOT, 'PER_PAGE': str(per_page), 'CARDS_THEME': CARDS_THEME,
                              'CARD_DESIGNS': json.dumps(CARD_PROBE), **words})
    if run.returncode != 0:
        raise Void(f'the cards compile did not run:\n{run.stderr[-1500:]}')
    out = json.loads(run.stdout)
    if out['failures']:
        raise Void('the cards tree fails the check CI holds it to:\n      ' + '\n      '.join(out['failures']))
    if out['quality']:
        raise Void(f'the quality gate names findings on the cards tree ({out["quality"]}) — STOP AND ASK the owner')
    files = {p: base64.b64decode(b['base64']) if isinstance(b, dict) else b for p, b in out['files'].items()}
    clash = [p for p in out['scaffold'] if p in files]
    if clash:
        raise Void(f'the scaffold would replace compiled files in the cards tree: {clash}')
    tree = {**files, **out['scaffold']}
    exclude = (json.loads(files['package.json']).get('config') or {}).get('card_assets')
    if exclude != {'exclude': out['exclude']} or sorted(out['exclude']) != sorted(CARD_PROBE):
        raise Void(f'card_assets is {exclude!r}, not {{"exclude": {out["exclude"]}}} naming the three cards — the rows below would read another exclusion')
    css, js = files.get('assets/css/cards.css', ''), files.get('assets/js/cards.js', '')
    copied = sorted(re.findall(r'^/\* ([a-z0-9_]+)\.css \*/$', css, re.M))
    if not css.startswith(out['widths']) or out['ghostHead'] not in css or copied != sorted(out['exclude']):
        raise Void(f'cards.css copies {copied} — not exactly the three cards\' chunks after D12\'s widths')
    scripts = sorted(re.findall(r'^/\* ([a-z0-9_]+)\.js \*/$', js, re.M))
    if scripts != sorted(out['scripted']) or not out['scripted']:
        raise Void(f'cards.js carries {scripts}, not {out["scripted"]} — the browser rows would drive another script')
    head = files['default.hbs'].split('</head>')[0]
    link = '<link rel="stylesheet" href="{{asset "css/cards.css"}}">'
    if head.count(link) != 1 or head.find(link) > head.find('{{asset "css/screen.css"}}') or head.count(out['cardsJsTag']) != 1:
        raise Void('default.hbs\'s head does not link cards.css once before screen.css with the cards tag — nothing below would read the theme\'s own files')
    return {**out, 'tree': tree, 'files': files, 'page_word': words['PAGE_WORD']}


# Chromium (the repository's Playwright) on the preview page, as a visitor's browser: the toggle's state before and after a
# click on its heading, each gallery image's flex against its own width and height, the callout's emoji and corner, the
# gallery's gap, and which card scripts the page asked for. With `block`, every request for the theme's `cards.js` is
# refused — the CONTROL: then the toggle must stay shut and no gallery image proportion, so what the first pass read is
# the theme's own script, never Ghost's.
CARDS_DRIVER = r"""
const { chromium } = require(process.env.PLAYWRIGHT)
const job = JSON.parse(process.env.JOB)
;(async () => {
  const browser = await chromium.launch()
  const out = []
  try {
    for (const block of [false, true]) {
      const context = await browser.newContext({ viewport: { width: 1280, height: 900 } })
      const page = await context.newPage()
      const asked = []
      page.on('request', (r) => { if (/\/(assets\/js\/cards\.js|public\/cards\.min\.js)/.test(r.url())) asked.push(new URL(r.url()).pathname) })
      if (block) await page.route('**/assets/js/cards.js*', (r) => r.abort())
      const response = await page.goto(job.url, { waitUntil: 'load' })
      await page.waitForTimeout(600)
      const before = await page.evaluate((r) => {
        const t = document.querySelector(r.toggle)
        return { theme: !!document.querySelector('link[href*="/assets/css/cards.css"]'), toggles: document.querySelectorAll(r.toggle).length, state: t && t.getAttribute('data-kg-toggle-state') }
      }, job.roots)
      let after = null
      if (before.toggles > 0) {
        await page.click(`${job.roots.toggle} .kg-toggle-heading`)
        await page.waitForTimeout(1200)
        after = await page.evaluate((r) => {
          const t = document.querySelector(r.toggle)
          const c = t.querySelector('.kg-toggle-content')
          return { state: t.getAttribute('data-kg-toggle-state'), height: c ? c.getBoundingClientRect().height : 0 }
        }, job.roots)
      }
      const read = await page.evaluate((r) => {
        const images = [...document.querySelectorAll(`${r.gallery} .kg-gallery-image`)].map((el) => {
          const img = el.querySelector('img')
          return { flex: el.style.flex, ratio: img ? Number(img.getAttribute('width')) / Number(img.getAttribute('height')) : null }
        })
        const callout = document.querySelector(r.callout)
        const emoji = callout && callout.querySelector('.kg-callout-emoji')
        const gallery = document.querySelector(r.gallery)
        const root = getComputedStyle(document.documentElement)
        return {
          images,
          emoji: emoji ? getComputedStyle(emoji).display : null,
          // the toggle's corner: Ghost's own is 4px (toggle.css), so the pack's reads apart from it
          radius: document.querySelector(r.toggle) ? getComputedStyle(document.querySelector(r.toggle)).borderTopLeftRadius : null,
          radiusCard: root.getPropertyValue('--radius-card').trim(),
          gap: gallery ? getComputedStyle(gallery).getPropertyValue('--gap').trim() : null,
        }
      }, job.roots)
      out.push({ block, status: response.status(), asked, before, after, ...read })
      await context.close()
    }
  } finally {
    await browser.close()
  }
  process.stdout.write(JSON.stringify(out))
})().catch((e) => { process.stderr.write(String((e && e.stack) || e)); process.exit(2) })
"""


def card_bundle(body, ext):
    """The address `{{ghost_head}}` writes for Ghost's own card bundle (`/public/cards.min.css?v=…`, `…js`), or None."""
    m = re.search(r'(/public/cards\.min\.' + ext + r'\?v=[0-9A-Za-z_-]+)', body)
    return m.group(1) if m else None


def cards_phase(g, cc, local):
    """§81 on T1: before anything uploads, Ghost's own card bundle under the site's theme carries the three (the CONTROL);
    then, behind `start_guard` and a `finally` that restores the site's theme and deletes the probe (`restore_and_delete`,
    Casper read back), the cards tree is uploaded and activated, and `/` and the style-guide page's preview are read: the
    theme's `cards.css` and `cards.js` served at their `{{asset}}` addresses as compiled, Ghost's own bundle no longer
    carrying the three, and in Chromium the toggle opening and the gallery proportioning from the theme's own script —
    which stop when that one file is refused (the CONTROL). Returns the rows."""
    rows = []

    def row(ok, page, what, detail):
        rows.append((bool(ok), page, what, detail))
        print(f'    {"PASS" if ok else "FAIL"}  {page:<26} {what} — {str(detail)[:120]}')

    # the local half: both pinned gscans over the uploaded tree, after mapping
    for major, r in local['cards'].items():
        v = r['verdict']
        row(not v['errors'] and not v['warnings'] and not v['blocked'], f'gscan {r["gscan"]}', 'the designed callout, toggle and gallery gate 0/0 — every GS050 rule each restores is answered by its copy in cards.css',
            f'{len(v["errors"])} error(s) / {len(v["warnings"])} warning(s)')
    found = g.api('GET', f'pages/slug/{STYLE_GUIDE_PAGE}/').get('pages') or []
    if not found or not found[0].get('uuid'):
        raise Void(f'T1 holds no {STYLE_GUIDE_PAGE} — record-cards.py makes it; ask the owner before running that recorder')
    preview = f'/p/{found[0]["uuid"]}/'
    print(f'    the style-guide page ({found[0].get("status")}) previews at its own link')
    css_bundle, js_bundle = 'cards.min.css', 'cards.min.js'
    # BEFORE: under the site's own theme, Ghost's bundle carries the three — so their absence after is the exclusion's doing
    st, home = g.page('/')
    before_css = fetched(g, card_bundle(home, 'css') or '/public/none.css')
    before_js = fetched(g, card_bundle(home, 'js') or '/public/none.js')
    before_text = before_css[2].decode('utf8', 'replace')
    row(before_css[0] == 200 and all(f'{cc["roots"][k]}' in before_text for k in CARD_PROBE), f'{css_bundle} (site theme)',
        'CONTROL — under the site\'s own theme, Ghost\'s bundle carries the callout, the toggle and the gallery', f'HTTP {before_css[0]}, {len(before_text)} bytes')
    row(before_js[0] == 200 and all(f'kg-{k}' in before_js[2].decode('utf8', 'replace') for k in cc['scripted']), f'{js_bundle} (site theme)',
        'CONTROL — and its script bundle carries the toggle\'s and the gallery\'s', f'HTTP {before_js[0]}')
    previous = shim.start_guard(g)
    try:
        st, res = g._multipart('themes/upload/', [('file', f'{CARDS_THEME}.zip', 'application/zip', contexts.zip_bytes(cc['tree']))])
        if res['themes'][0]['name'] != CARDS_THEME:
            raise Void(f'Ghost named the upload {res["themes"][0]["name"]!r}, not {CARDS_THEME!r} — the finally would not delete it')
        g.api('PUT', f'themes/{CARDS_THEME}/activate/')
        print(f'    deployed the cards tree -> HTTP {st}')
        for _ in range(12):
            time.sleep(2)
            st, home = g.page('/')
            if cc['page_word'] in home:
                break
        row(cc['page_word'] in home, '/', 'CONTROL — this run\'s theme, by its page word', f'HTTP {st}')
        head = home.split('</head>')[0]
        link_css = re.search(r'<link rel="stylesheet" href="(/assets/css/cards\.css\?v=[0-9A-Za-z_-]+)">', head)
        link_screen = re.search(r'<link rel="stylesheet" href="/assets/css/screen\.css\?v=[0-9A-Za-z_-]+">', head)
        bundle_at = head.find('/public/cards.min.css')
        row(link_css is not None and link_screen is not None and link_css.start() < link_screen.start() and (bundle_at == -1 or link_screen.start() < bundle_at), '/',
            'the head links cards.css before screen.css, both before {{ghost_head}}\'s card bundle', f'cards.css at {link_css.start() if link_css else None}, screen.css at {link_screen.start() if link_screen else None}, bundle at {bundle_at}')
        st_css, type_css, body_css = fetched(g, link_css.group(1)) if link_css else (None, '', b'')
        row(st_css == 200 and type_css.startswith('text/css') and body_css.decode('utf8') == cc['files']['assets/css/cards.css'], 'assets/css/cards.css',
            'served at its {{asset}} address as text/css, byte for byte the compiled cards.css', f'HTTP {st_css}, {type_css}, {len(body_css)} bytes')
        tag = re.search(r'<script defer src="(/assets/js/cards\.js\?v=[0-9A-Za-z_-]+)"></script>', head)
        st_js, type_js, body_js = fetched(g, tag.group(1)) if tag else (None, '', b'')
        row(tag is not None and head.count('/assets/js/cards.js') == 1 and st_js == 200 and type_js.split(';')[0] in JS_TYPES and body_js.decode('utf8') == cc['files']['assets/js/cards.js'],
            'assets/js/cards.js', 'its tag once, defer, and its {{asset}} address answers a JavaScript type with the compiled cards.js — its first real Ghost',
            f'HTTP {st_js}, {type_js}, {len(body_js)} bytes')
        st_none = fetched(g, f'/assets/js/{CARDS_THEME}-{secrets.token_hex(4)}.js')[0]
        row(st_none == 404, 'assets/js/', 'CONTROL — a script the theme does not carry answers 404, so the 200 above is cards.js\'s own', f'HTTP {st_none}')
        st_lic, _, body_lic = fetched(g, '/LICENSE-ghost.txt')
        row(st_lic == 200 and body_lic.decode('utf8') == cc['files']['LICENSE-ghost.txt'], 'LICENSE-ghost.txt', 'Ghost\'s licence, served at the root as compiled', f'HTTP {st_lic}')
        after_css = fetched(g, card_bundle(home, 'css') or '/public/none.css')
        after_text = after_css[2].decode('utf8', 'replace')
        gone = [k for k in CARD_PROBE if cc['roots'][k] not in after_text]
        row(after_css[0] == 200 and gone == list(CARD_PROBE), css_bundle, 'Ghost\'s own bundle no longer carries the callout, the toggle or the gallery',
            f'HTTP {after_css[0]}, absent: {gone}')
        kept = [n for n in cc['kept'] if f'.kg-{n}' in after_text]
        row(after_css[0] == 200 and '.kg-bookmark-card' in after_text, css_bundle, 'CONTROL — it is still Ghost\'s bundle: a card not designed (the bookmark) is in it',
            f'{len(after_text)} bytes, {len(kept)} undesigned chunk(s) found')
        after_js = fetched(g, card_bundle(home, 'js') or '/public/none.js')
        js_text = after_js[2].decode('utf8', 'replace')
        row(after_js[0] == 200 and all(f'kg-{k}' not in js_text for k in cc['scripted']), js_bundle, 'Ghost\'s own script bundle no longer carries the toggle\'s or the gallery\'s',
            f'HTTP {after_js[0]}, {len(js_text)} bytes')
        row(after_js[0] == 200 and any(f'kg-{k}' in js_text for k in cc['keptScripts']), js_bundle, 'CONTROL — it is still Ghost\'s bundle: an undesigned card\'s script (audio, video) is in it',
            ', '.join(k for k in cc['keptScripts'] if f'kg-{k}' in js_text) or 'none')
        run = subprocess.run(['node', '-e', CARDS_DRIVER], capture_output=True, text=True, timeout=300,
                             env={**os.environ, 'PLAYWRIGHT': core.PLAYWRIGHT, 'JOB': json.dumps({'url': g.url + preview, 'roots': cc['roots']})})
        if run.returncode != 0:
            raise Void(f'the Chromium driver failed:\n{run.stderr[-2000:]}')
        live, blocked = json.loads(run.stdout)
        where = f'{STYLE_GUIDE_PAGE} (preview)'
        row(live['status'] == 200 and live['before']['theme'] and live['before']['toggles'] > 0 and live['images'], where,
            'CONTROL — the preview is this theme\'s (its cards.css linked) and draws a toggle and a gallery', f'HTTP {live["status"]}, {live["before"]["toggles"]} toggle(s), {len(live["images"])} image(s)')
        row('/assets/js/cards.js' in live['asked'], where, 'the page asked for the theme\'s cards.js', ', '.join(sorted(set(live['asked']))))
        row(live['before']['state'] == 'close' and (live['after'] or {}).get('state') == 'open' and (live['after'] or {}).get('height', 0) > 0, where,
            'the toggle opens: closed as rendered, open with its content shown after a click on its heading', f'{live["before"]["state"]} -> {live["after"]}')
        def proportioned(i):
            parts = i['flex'].split(' ')
            try:
                # the browser serialises the flex grow to six significant figures (`1.77778`), so it is compared to that
                return bool(i['ratio']) and parts[1:] == ['1', '0%'] and abs(float(parts[0]) - i['ratio']) < 1e-4
            except ValueError:
                return False
        row(live['images'] and all(proportioned(i) for i in live['images']), where, 'the gallery proportions: every image\'s flex is its own width over its height, as gallery.js sets it',
            ', '.join(i['flex'] for i in live['images'][:5]))
        row(live['emoji'] == 'none', where, 'the callout\'s emoji is hidden — the designed value\'s rule in cards.css reached the page', repr(live['emoji']))
        row(live['radius'] == live['radiusCard'] and live['radius'] not in (None, '', '4px'), where, 'the toggle\'s corner is the pack\'s `--radius-card`, re-pointed after Ghost\'s copy (its own 4px), FR-Q7',
            f'{live["radius"]} (--radius-card {live["radiusCard"]})')
        row(live['gap'] == '2rem', where, 'the gallery\'s gap is the Loose gutter\'s', repr(live['gap']))
        row(blocked['before']['state'] == 'close' and (blocked['after'] or {}).get('state') == 'close' and all(i['flex'] == '' for i in blocked['images']), where,
            'CONTROL — with the theme\'s cards.js refused, the toggle stays shut and no image proportions: the rows above are that file\'s doing',
            f'{blocked["before"]["state"]} -> {blocked["after"]}, flex {[i["flex"] for i in blocked["images"][:3]]}')
    finally:
        shim.restore_and_delete(g, previous, [CARDS_THEME])
    active = shim.active_theme(g)
    rows.append((active == previous, 'themes/', 'CONTROL — the site\'s own theme read back as active after the probe was deleted', f'{active!r} (before {previous!r})'))
    print(f'    the site\'s theme read back -> {active!r}')
    bad = [r for r in rows if r[2].startswith('CONTROL') and not r[0]]
    if bad:
        raise Void('A CARDS CONTROL FAILED — nothing here is a result:\n      ' + '\n      '.join(f'{p}: {w} — {d}' for _, p, w, d in bad))
    return rows



# ── Story 7.16b (§83): a ROUTES MANAGER TEMPLATE at its static route (F1) ──────────────────────────────────────────────────
# The pilots with one Routes Manager template designed — A22 #1, its heading this run's ROUTE word — compiled with the route
# naming it (`routed`), so the template is the ROUTE form: flat, with no `{{#post}}` and no article (`matrixKey`'s route row).
# T1's own `routes.yaml` gains ONE line, the static route to it, spelled as `routesYaml` spells one; nothing else of T1's file
# changes, and it is put back and read back byte for byte. The CONTROL tree is the same template hand-wrapped in the ENTRY
# form — `{{#post}}` and `POST_ARTICLE` around the same sections, as a membership page compiles — which must print nothing at
# the route's address, because a static route with no `data:` renders `{}` (`controllers/static.js:47-69`,
# `rendering/format-response.js:11-64`, read on 6.58.0 at the Create).
ROUTE_THEME = 'inflozo-probe-route-template'          # each tree its own name, so nothing of the pilots' theme is touched
ROUTE_CONTROL_THEME = 'inflozo-probe-route-entry'
# no `inflozo` in the file's name: its partials' paths carry it, and the theme's fingerprint scan refuses the builder's name
ROUTE_FILE = 'custom-probe-template.hbs'
ROUTE_PATH = '/inflozo-probe-template/'
COMPILE_ROUTE = r"""
const root = process.env.ROOT
const pilots = await import(`${root}/tools/pilot-theme.mjs`)
const rt = await import(`${root}/packages/section-runtime/src/index.ts`)
const routes = await import(`${root}/packages/section-runtime/src/routes.ts`)
const { POST_ARTICLE } = await import(`${root}/packages/theme-compiler/src/index.ts`)
const file = process.env.ROUTE_FILE
const words = { pageWord: process.env.PAGE_WORD, layerWord: process.env.LAYER_WORD }
const find = pilots.library()
const e = find('a22/1')
const edit = (project) => {
  project.templates[file] = rt.parseDoc({ schemaVersion: 1, instances: [{
    instanceId: 'route-01-x9q', layerName: `Route probe ${words.layerWord}`, designId: 'a22/1',
    content: { ...rt.defaultContent(e.contentSchema), heading: process.env.ROUTE_WORD }, controls: {}, data: {}, darkOverrides: {},
  }] }, file)
}
const { files, templates, pageTwo } = pilots.compilePilots(words, { theme: JSON.parse(process.env.THEME), postsPerPage: Number(process.env.PER_PAGE), find, edit, routed: [file] })
const own = files[file]
// the CONTROL: the route template's own sections, hand-wrapped in the ENTRY form a membership page compiles to
const body = own.replace(/^\{\{!< default\}\}\n\n/, '').replace(/\n$/, '')
const indent = (t, by) => t.split('\n').map((l) => (l === '' ? l : `${by}${l}`)).join('\n')
const entry = `{{!< default}}\n\n{{#post}}\n  ${POST_ARTICLE}\n${indent(body, '    ')}\n  </article>\n{{/post}}\n`
// the one line routes.yaml gains: the static route as `routesYaml` spells it, under its `routes:` key
const yaml = routes.routesYaml({ collections: [], routes: [{ path: process.env.ROUTE_PATH, template: file }], taxonomies: { ...routes.DEFAULT_TAXONOMIES } })
const lines = yaml.split('\n')
const routeLine = lines[lines.indexOf('routes:') + 1]
const docs = [...Object.values(templates), ...Object.values(pageTwo)]
process.stdout.write(JSON.stringify({
  files: Object.fromEntries(Object.entries(files).map(([p, b]) => [p, typeof b === 'string' ? b : { base64: Buffer.from(b).toString('base64') }])),
  own, entry, routeLine, postArticle: POST_ARTICLE, scaffold: pilots.SCAFFOLD,
  failures: pilots.themeFailures(files, docs.flatMap((d) => d.instances.map((i) => i.instanceId))),
}))
"""


def route_compiled(nonce, per_page):
    """§83's two trees, each the pilots with §73's scaffold: `tree`, the Routes Manager template as the compiler writes it,
    and `control`, the same with that one file in the entry form. The controls that hold before anything uploads: the
    compiled template opens no `{{#post}}` and no `<article`, and invokes its section's partial; the control file opens both
    around the same invocation; the partial carries the ROUTE word; and the route line names the template's stem."""
    words = {'PAGE_WORD': f'Page{nonce}', 'LAYER_WORD': f'Layer{nonce}'}
    route_word = f'Route{nonce}'
    run = subprocess.run([core.node24(), '--input-type=module', '-e', COMPILE_ROUTE], capture_output=True, text=True, timeout=300,
                         env={**os.environ, 'ROOT': ROOT, 'PER_PAGE': str(per_page), 'THEME': json.dumps({**THEME, 'name': ROUTE_THEME}),
                              'ROUTE_FILE': ROUTE_FILE, 'ROUTE_PATH': ROUTE_PATH, 'ROUTE_WORD': route_word, **words})
    if run.returncode != 0:
        raise Void(f'the route compile did not run:\n{run.stderr[-1500:]}')
    out = json.loads(run.stdout)
    if out['failures']:
        raise Void('the route tree fails the check CI holds it to:\n      ' + '\n      '.join(out['failures']))
    files = {p: base64.b64decode(b['base64']) if isinstance(b, dict) else b for p, b in out['files'].items()}
    clash = [p for p in out['scaffold'] if p in files]
    if clash:
        raise Void(f'the scaffold would replace compiled files in the route tree: {clash}')
    own, entry = out['own'], out['entry']
    invoke = re.search(r'\{\{> "sections/[^"]+"\}\}', own or '')
    partial = invoke and files.get(f'partials/{invoke.group(0)[5:-3]}.hbs', '')
    if own is None or '{{#post}}' in own or '<article' in own or invoke is None:
        raise Void(f'{ROUTE_FILE} is not the flat route form with its section invoked:\n{own}')
    if not entry.startswith('{{!< default}}\n\n{{#post}}\n') or out['postArticle'] not in entry or invoke.group(0) not in entry:
        raise Void(f'the control is not the entry form around the same invocation:\n{entry}')
    if not partial or route_word not in partial or 'a22-1' not in partial:
        raise Void(f'the template\'s partial does not carry A22 #1 with the ROUTE word {route_word}')
    stem = ROUTE_FILE[:-len('.hbs')]
    if out['routeLine'] != f'  {ROUTE_PATH}: {stem}':
        raise Void(f'routesYaml spells the route {out["routeLine"]!r}, not "  {ROUTE_PATH}: {stem}"')
    tree = {**files, **out['scaffold']}
    return {'tree': tree, 'control': {**tree, ROUTE_FILE: entry}, 'own': own, 'entry': entry, 'route_word': route_word,
            'route_line': out['routeLine'], 'invoke': invoke.group(0)}


def routes_yaml_get(g):
    """T1's `routes.yaml`, as bytes (`GET settings/routes/yaml/`, the staff token)."""
    req = urllib.request.Request(f'{g.url}/ghost/api/admin/settings/routes/yaml/', headers=g._h())
    with urllib.request.urlopen(req, timeout=45) as r:
        return r.read()


def routes_yaml_post(g, data):
    """The upload Ghost Admin's Labs page makes — field `routes`, `routes.yaml`, `text/yaml` — answering its status."""
    bnd = '----inflozo' + uuid.uuid4().hex
    body = (f'--{bnd}\r\nContent-Disposition: form-data; name="routes"; filename="routes.yaml"\r\nContent-Type: text/yaml\r\n\r\n'
            .encode() + data + f'\r\n--{bnd}--\r\n'.encode())
    req = urllib.request.Request(f'{g.url}/ghost/api/admin/settings/routes/yaml/', data=body, method='POST',
                                 headers=g._h({'Content-Type': f'multipart/form-data; boundary={bnd}'}))
    with urllib.request.urlopen(req, timeout=90) as r:
        return r.status


def with_route(original, line):
    """T1's own file with ONE line added under its `routes:` key, everything else as it was — or a Void naming why not."""
    text = original.decode('utf8')
    m = re.search(r'^routes:[ \t]*(\{\})?[ \t]*$', text, re.M)
    if m is None:
        raise Void("T1's routes.yaml has no top-level `routes:` line to add the probe's route under — nothing is written")
    return (text[:m.start()] + 'routes:\n' + line + text[m.end():]).encode('utf8')


def route_phase(g, rc):
    """§83 on T1, behind `start_guard` and a `finally` that restores BOTH the site's theme (`restore_and_delete`) and T1's own
    `routes.yaml` (uploaded back and read back byte for byte): the route tree activated with the route added, its address
    reading A22 #1 with the ROUTE word; then the CONTROL tree — the entry form — activated, the same address answering 200
    and reading none of it. Returns the rows."""
    rows = []

    def row(ok, page, what, detail):
        rows.append((bool(ok), page, what, detail))
        print(f'    {"PASS" if ok else "FAIL"}  {page:<26} {what} — {str(detail)[:120]}')

    original = routes_yaml_get(g)
    if not original:
        raise Void("T1 answered an empty routes.yaml — nothing to restore, so nothing is written")
    added = with_route(original, rc['route_line'])
    st0, before = g.page(ROUTE_PATH)
    if st0 != 404:
        raise Void(f'{ROUTE_PATH} answered HTTP {st0} before the upload — a segment this run needs is taken')
    row(True, ROUTE_PATH, 'CONTROL — the address is free before the upload (404)', f'HTTP {st0}')
    previous = shim.start_guard(g)
    wrote = False
    try:
        st, res = g._multipart('themes/upload/', [('file', f'{ROUTE_THEME}.zip', 'application/zip', contexts.zip_bytes(rc['tree']))])
        g.api('PUT', f'themes/{res["themes"][0]["name"]}/activate/')
        wrote = True
        row(routes_yaml_post(g, added) in (200, 201), 'settings/routes/yaml/', f'T1\'s own file with one line added ("{rc["route_line"].strip()}") uploads', len(added))
        for _ in range(30):
            st, body = g.page(ROUTE_PATH)
            if st == 200 and rc['route_word'] in body:
                break
            time.sleep(2)
        row(st == 200, ROUTE_PATH, 'answers 200 under the route tree', f'HTTP {st}')
        row(rc['route_word'] in body and 'class="a22-1' in body, ROUTE_PATH, 'F1 — the flat template draws A22 #1 with this run\'s ROUTE word at the route\'s root', rc['route_word'])
        row('{{' not in body and '}}' not in body, ROUTE_PATH, 'no `{{` or `}}` reaches the page', 'clean')
        # the CONTROL: the entry form, the only change — the same route, the same partial, inside {{#post}} and the article
        st, res = g._multipart('themes/upload/', [('file', f'{ROUTE_CONTROL_THEME}.zip', 'application/zip', contexts.zip_bytes(rc['control']))])
        g.api('PUT', f'themes/{res["themes"][0]["name"]}/activate/')
        for _ in range(15):
            st, body = g.page(ROUTE_PATH)
            if shim.active_theme(g) == ROUTE_CONTROL_THEME and st == 200 and 'class="a1-1' in body:
                break
            time.sleep(2)
        row(shim.active_theme(g) == ROUTE_CONTROL_THEME and st == 200 and 'class="a1-1' in body, ROUTE_PATH,
            'CONTROL — the entry-form tree is active and the address still answers 200 with the site header drawn', f'HTTP {st}')
        row(rc['route_word'] not in body and 'class="a22-1' not in body and '<article' not in body, ROUTE_PATH,
            'CONTROL — in the entry form `{{#post}}` prints NOTHING at the route\'s root: no A22 #1, no ROUTE word, no article', 'none drawn')
    finally:
        if wrote:
            try:
                routes_yaml_post(g, original)
                now = routes_yaml_get(g)
                row(now == original, 'settings/routes/yaml/', "T1's own routes.yaml restored and read back byte for byte", f'{len(now)} bytes')
            except Exception as err:
                row(False, 'settings/routes/yaml/', "T1's own routes.yaml restored — RESTORE IT BY HAND", f'{type(err).__name__}: {err}')
        shim.restore_and_delete(g, previous, [ROUTE_THEME, ROUTE_CONTROL_THEME])
    st, _ = g.page(ROUTE_PATH)
    row(st == 404, ROUTE_PATH, 'after the restore the address is free again (404) — T1 routes as it did', f'HTTP {st}')
    return rows



# ── Story 7.16c (§84): a COLLECTION'S and a CHANNEL'S template, LISTED (F1–F5) ────────────────────────────────────────────
# The pilots with two Routes Manager templates and T1's `routes.yaml` replaced by `routesYaml`'s own file for them: a
# COLLECTION at `/inflozo-probe-list/` — a Primary tag derived from T1's posts, with posts on both sides of it, `limit: 1` —
# naming `custom-probe-list.hbs`, which holds A17 #1, its MAIN feed by the rule (`lists`, `designate`); and a CHANNEL naming
# `custom-probe-bare.hbs`, which holds A22 #1 alone (feed-less), its filter a relative date chosen from T1's own posts,
# `limit: 1`; and `tag.hbs` feed-less (its one A17 #1 hidden). So the guard names `tag`, `author` (the pilots' hidden author
# feed) and the channel's context — the comma form with a custom context, executed for the first time — and not the
# collection's, which has a feed (the CONTROL). The channel's path carries no `inflozo`: its context is written into
# `default.hbs`'s guard, and the theme's fingerprint scan refuses the builder's name in any file (§83's reason for its file).
LIST_THEME = 'inflozo-probe-list-template'   # its own name, so nothing of the pilots' theme is touched
LIST_FILE = 'custom-probe-list.hbs'
BARE_FILE = 'custom-probe-bare.hbs'
LIST_PATH = '/inflozo-probe-list/'
CHANNEL_PATH = '/probe-channel/'
COMPILE_LIST = r"""
const root = process.env.ROOT
const pilots = await import(`${root}/tools/pilot-theme.mjs`)
const rt = await import(`${root}/packages/section-runtime/src/index.ts`)
const routes = await import(`${root}/packages/section-runtime/src/routes.ts`)
const words = { pageWord: process.env.PAGE_WORD, layerWord: process.env.LAYER_WORD }
const find = pilots.library()
const [LIST, BARE] = [process.env.LIST_FILE, process.env.BARE_FILE]
const config = {
  collections: [{ path: process.env.LIST_PATH, filter: { match: 'all', conditions: [{ field: 'primary_tag', op: 'any', values: [process.env.LIST_TAG] }] }, template: LIST, limit: 1 }],
  routes: [{ path: process.env.CHANNEL_PATH, channel: { match: 'all', conditions: [{ field: 'published_at', op: '>', at: { ago: Number(process.env.AGO_DAYS), unit: 'd' } }] }, template: BARE, limit: 1 }],
  taxonomies: { ...routes.DEFAULT_TAXONOMIES },
}
const problems = routes.validateRoutes(config, { templates: [LIST, BARE] })
if (problems.length > 0) throw new Error(`the probe routing does not validate: ${JSON.stringify(problems)}`)
// the one list (`listsOf`): each listed file and its contexts, as Story 7.18a hands the compiler `lists`
const lists = Object.fromEntries([...routes.listsOf(config)].map(([file, ls]) => [file, ls.map((l) => l.context)]))
const one = (file, instanceId, designId, layer, over = {}) => rt.parseDoc({ schemaVersion: 1, instances: [{
  instanceId, layerName: `${layer} ${words.layerWord}`, designId, content: { ...rt.defaultContent(find(designId).contentSchema), ...(over.content ?? {}) },
  controls: {}, data: {}, darkOverrides: {}, ...(over.hidden === undefined ? {} : { hidden: over.hidden }),
}] }, file)
const edit = (project) => {
  // the collection's template: A17 #1, UNFLAGGED — the rule designates it, as `listedStart` writes it flagged at creation
  project.templates[LIST] = one(LIST, 'list-01-x9q', 'a17/1', 'List probe')
  project.templates[BARE] = one(BARE, 'bare-01-x9q', 'a22/1', 'Channel probe', { content: { heading: process.env.CHANNEL_WORD } })
  // a feed-less Tag page: its one feed hidden, its page 2 following
  project.templates['tag.hbs'] = one('tag.hbs', 'tag-01-x9q', 'a17/1', 'Tag feed', { hidden: true })
  delete project.pageTwo['tag.hbs']
}
const { files, templates, pageTwo } = pilots.compilePilots(words, { theme: JSON.parse(process.env.THEME), postsPerPage: Number(process.env.PER_PAGE), find, edit, routed: routes.routedOf(config), lists })
const docs = [...Object.values(templates), ...Object.values(pageTwo)]
process.stdout.write(JSON.stringify({
  files: Object.fromEntries(Object.entries(files).map(([p, b]) => [p, typeof b === 'string' ? b : { base64: Buffer.from(b).toString('base64') }])),
  yaml: routes.routesYaml(config), lists, scaffold: pilots.SCAFFOLD,
  index: routes.indexFilter(config.collections), channel: routes.filterNql(config.routes[0].channel), list: routes.filterNql(config.collections[0].filter),
  failures: pilots.themeFailures(files, docs.flatMap((d) => d.instances.map((i) => i.instanceId))),
}))
"""


def all_posts(g, query=''):
    """Every published post the Content API lists for `query` (`filter=…&` or ''), paged at Ghost 6's 100: `[{id, slug,
    published_at}]`, or a Void naming the status."""
    out, page = [], 1
    while True:
        st, got = g.content(f'posts/?{query}limit=100&page={page}&fields=id,slug,published_at')
        if st != 200:
            raise Void(f'the Content API did not list posts for {query or "all"} (HTTP {st})')
        out += got.get('posts') or []
        pages = ((got.get('meta') or {}).get('pagination') or {}).get('pages') or 1
        if page >= pages:
            return out
        page += 1


def primaries(g):
    """Every published post with Ghost's own computed `primary_tag` (the Content API's, with `include=tags` — null for a post
    with no tags or whose first tag is internal, `post.js:1059-1064`): `[{id, slug, path, primary, tags}]`, paged at 100,
    asked with `formats=mobiledoc` so no body comes back (§51). Read only."""
    out, page = [], 1
    while True:
        st, got = g.content(f'posts/?include=tags&formats=mobiledoc&limit=100&page={page}')
        if st != 200:
            raise Void(f'the Content API did not list posts with their tags (HTTP {st})')
        for p in got.get('posts') or []:
            out.append({'id': p['id'], 'slug': p['slug'], 'path': urllib.parse.urlparse(p.get('url') or '').path or f"/{p['slug']}/",
                        'primary': (p.get('primary_tag') or {}).get('slug'), 'tags': len(p.get('tags') or [])})
        pages = ((got.get('meta') or {}).get('pagination') or {}).get('pages') or 1
        if page >= pages:
            return out
        page += 1


def instant(iso):
    """A Content API timestamp as an aware UTC datetime."""
    return datetime.datetime.fromisoformat(iso.replace('Z', '+00:00')).astimezone(datetime.timezone.utc)


def list_inputs(g, per_page):
    """§84's inputs, read from T1 (read only): the Primary tag the collection takes — posts on both sides of it, at least two
    of its own so the list has a page 2, and as many as possible among the newest `per_page` so Home's first page shows one
    before the routing moves it (the CONTROL) — and the channel's relative window in days, cut in a gap of two days or more
    between two posts' ages, so the request's own clock cannot move a post across it."""
    everything = all_posts(g)
    if len(everything) < 3:
        raise Void(f'T1 publishes {len(everything)} post(s) — a collection with a page 2 and a Home left over needs three')
    newest = {p['slug'] for p in sorted(everything, key=lambda p: p['published_at'], reverse=True)[:per_page]}
    st, listed = g.content('tags/?limit=all&fields=slug')
    slugs = sorted(x['slug'] for x in ((listed or {}).get('tags') or []))
    if st != 200 or not slugs:
        raise Void(f'the Content API lists no tags (HTTP {st})')
    best = None
    for slug in slugs:
        own = {p['slug'] for p in all_posts(g, f'filter={urllib.parse.quote(f"primary_tag:{slug}", safe="")}&')}
        if len(own) < 2 or len(own) >= len(everything):
            continue
        score = (len(own & newest), len(own), slug)
        if best is None or score > best[0]:
            best = (score, slug, own)
    if best is None or best[0][0] == 0:
        raise Void("no Primary tag on T1 has two posts of its own, a post outside it, and one among Home's newest — §84 needs one")
    now = datetime.datetime.now(datetime.timezone.utc)
    ages = sorted((now - instant(p['published_at'])).total_seconds() / 86400 for p in everything)
    # the window: the widest cut with at least two posts inside it and a gap of two days either side of its edge, else
    # every post (a whole number of days past the oldest)
    cuts = [int(ages[i]) + 1 for i in range(1, len(ages) - 1) if ages[i + 1] - ages[i] >= 2 and int(ages[i]) + 1 - ages[i] >= 0.5 and ages[i + 1] - (int(ages[i]) + 1) >= 0.5]
    ago = max(cuts) if cuts else int(ages[-1]) + 2
    if ago > 999:
        raise Void(f'the channel\'s window would be {ago} days — past the Routes Manager\'s 999 (AGO.max), so §84 cannot cut one on T1')
    # what the index filter LISTS, as Ghost's SQL means it (`post.js:291-310`'s `filterExpansions`): DW-364, measured by §84's
    # first run, found `primary_tag:-'<tag>'` alone listed only a primary that exists and is not the tag, so a post with no
    # primary was on no page while the index still OWNED it in memory (`router-filter.js`, `lazy-url-service.js:285-303`).
    # STORY 7.18a (R-260): the index filter now also lists a post with no public primary tag (`routes.ts`' `NO_PRIMARY`), so
    # the index LISTS exactly what it OWNS — every post whose primary is not the collection's tag, a missing one included
    rich = primaries(g)
    index_ids = sorted(p['id'] for p in rich if p['primary'] != best[1])
    unreached = sorted((p for p in rich if p['primary'] is None), key=lambda p: (p['tags'], p['slug']))
    return {'tag': best[1], 'owned': sorted(best[2]), 'total': len(everything), 'ago': ago, 'index_ids': index_ids, 'unreached': unreached}


def list_compiled(nonce, per_page, li):
    """§84's tree: the pilots with the two listed templates and a feed-less Tag page, §73's scaffold beside them, and the
    routing as `routesYaml` writes it. The controls that hold before anything uploads: the collection's template opens no
    block and carries its feed over the native posts (`{{#foreach posts}}`, no `{{#get}}`) and its pager; the channel's
    template carries A22 #1 with the CHANNEL word and no feed; the guard names `tag`, `author` and the channel's context and
    not the collection's; and the file names the collection's filter, its `limit: 1` and the index's inverse."""
    words = {'PAGE_WORD': f'Page{nonce}', 'LAYER_WORD': f'Layer{nonce}'}
    channel_word = f'Channel{nonce}'
    run = subprocess.run([core.node24(), '--input-type=module', '-e', COMPILE_LIST], capture_output=True, text=True, timeout=300,
                         env={**os.environ, 'ROOT': ROOT, 'PER_PAGE': str(per_page), 'THEME': json.dumps({**THEME, 'name': LIST_THEME}),
                              'LIST_FILE': LIST_FILE, 'BARE_FILE': BARE_FILE, 'LIST_PATH': LIST_PATH, 'CHANNEL_PATH': CHANNEL_PATH,
                              'LIST_TAG': li['tag'], 'AGO_DAYS': str(li['ago']), 'CHANNEL_WORD': channel_word, **words})
    if run.returncode != 0:
        raise Void(f'the listed-template compile did not run:\n{run.stderr[-1500:]}')
    out = json.loads(run.stdout)
    if out['failures']:
        raise Void('the listed-template tree fails the check CI holds it to:\n      ' + '\n      '.join(out['failures']))
    files = {p: base64.b64decode(b['base64']) if isinstance(b, dict) else b for p, b in out['files'].items()}
    clash = [p for p in out['scaffold'] if p in files]
    if clash:
        raise Void(f'the scaffold would replace compiled files in the listed-template tree: {clash}')
    def invoked(file):
        m = re.search(r'\{\{> "(sections/[^"]+)"\}\}', files.get(file) or '')
        return files.get(f'partials/{m.group(1)}.hbs', '') if m else ''
    channel_context = CHANNEL_PATH.strip('/')
    want_guard = f'{{{{#is "tag, author, {channel_context}"}}}}'
    feed, bare, shell = invoked(LIST_FILE), invoked(BARE_FILE), files.get('default.hbs', '')
    if '{{#post}}' in (files.get(LIST_FILE) or '') or '{{#foreach posts}}' not in feed or '{{#get' in feed or 'pagination' not in feed:
        raise Void(f'{LIST_FILE} is not the listed form — its feed over the native posts, pager and all:\n{files.get(LIST_FILE)}\n{feed}')
    if channel_word not in bare or 'a22-1' not in bare or '{{#foreach' in bare or '{{#get' in bare:
        raise Void(f'{BARE_FILE} does not carry A22 #1 alone with the CHANNEL word {channel_word}')
    if want_guard not in shell or LIST_PATH.strip('/') in shell:
        raise Void(f'the guard is not {want_guard} — the collection, which has a feed, must add none:\n{shell}')
    yaml = out['yaml']
    for line in (f'  {LIST_PATH}:', f'    filter: "{out["list"]}"', '    limit: 1', f'    filter: "{out["index"]}"', f'  {CHANNEL_PATH}:', '    controller: channel', f'    filter: "{out["channel"]}"'):
        if f'\n{line}\n' not in f'\n{yaml}':
            raise Void(f'routesYaml\'s file lacks the line {line!r}:\n{yaml}')
    return {'tree': {**files, **out['scaffold']}, 'yaml': yaml, 'guard': want_guard, 'channel_word': channel_word,
            'index': out['index'], 'channel': out['channel'], 'list': out['list'], 'lists': out['lists'], 'context': channel_context}


CARD_HREF = re.compile(r'<a\b[^>]*\bclass="a17-1__card"[^>]*>')


def card_slugs(body):
    """The post slugs A17 #1's cards link to on a page, in order — each href's last path segment."""
    out = []
    for tag in CARD_HREF.findall(body):
        m = re.search(r'\bhref="([^"]*)"', tag)
        if m:
            out.append(m.group(1).rstrip('/').rsplit('/', 1)[-1])
    return out


def head_of(body):
    return body.split('</head>', 1)[0]


def list_phase(g, lt, li, arch):
    """§84 on T1, behind `start_guard` and a `finally` that puts T1's own `routes.yaml` back (read back byte for byte) and
    then `restore_and_delete`: the tree activated, Home read under T1's own routing (the CONTROL: it shows a post the
    collection will take), `routesYaml`'s file uploaded, then the collection, Home, both page 2s and a tag's read, and a post
    with no primary tag looked for on every page and at its own address (DW-364); and the Content API read with the emitted
    filters (read only) — the index's compared by id with what Ghost's SQL means — a malformed one its CONTROL. Returns the rows."""
    rows = []

    def row(ok, page, what, detail):
        rows.append((bool(ok), page, what, detail))
        print(f'    {"PASS" if ok else "FAIL"}  {page:<30} {what} — {str(detail)[:120]}')

    owned = set(li['owned'])
    tag = arch['tag'][0]
    original = routes_yaml_get(g)
    if not original:
        raise Void("T1 answered an empty routes.yaml — nothing to restore, so nothing is written")
    for path in (LIST_PATH, CHANNEL_PATH):
        st, _ = g.page(path)
        if st != 404:
            raise Void(f'{path} answered HTTP {st} before the upload — a segment this run needs is taken')
        row(True, path, 'CONTROL — the address is free before the upload (404)', f'HTTP {st}')
    # read only, before anything is written: the Content API takes each emitted filter, and refuses a malformed one
    # the index filter, as Ghost's SQL LISTS it: exactly the posts whose primary tag is not the collection's, by id — since
    # Story 7.18a (R-260) a post with no primary (no tags, or an internal first tag) included, which `primary_tag:-x` alone
    # left out (DW-364)
    index_ids = {p['id'] for p in all_posts(g, f'filter={urllib.parse.quote(lt["index"], safe="")}&')}
    want_ids = set(li['index_ids'])
    row(index_ids == want_ids, 'content API posts/', f'the index filter `{lt["index"]}` lists exactly the {len(want_ids)} posts whose primary tag is not `{li["tag"]}` (SQL) — R-260: the {len(li["unreached"])} with no primary among them',
        f'{len(index_ids)} listed, {len(index_ids ^ want_ids)} differ')
    now = datetime.datetime.now(datetime.timezone.utc)
    expected = {p['id'] for p in all_posts(g) if instant(p['published_at']) > now - datetime.timedelta(days=li['ago'])}
    got_ids = {p['id'] for p in all_posts(g, f'filter={urllib.parse.quote(lt["channel"], safe="")}&')}
    row(got_ids == expected and len(expected) >= 2, 'content API posts/', f'the channel\'s window (now-{li["ago"]}d) lists exactly the posts published since, two or more (its page 2 exists)', f'{len(got_ids)} of {li["total"]}')
    st, _ = g.content(f'posts/?filter={urllib.parse.quote("tag:" + chr(39) + "x", safe="")}&limit=1&fields=id')
    row(st == 400, 'content API posts/', 'CONTROL — a malformed filter (an unclosed quote) answers 400, so a 200 above is the filter read', f'HTTP {st}')
    previous = shim.start_guard(g)
    wrote = False
    try:
        st, res = g._multipart('themes/upload/', [('file', f'{LIST_THEME}.zip', 'application/zip', contexts.zip_bytes(lt['tree']))])
        g.api('PUT', f'themes/{res["themes"][0]["name"]}/activate/')
        wrote = True
        for _ in range(15):
            st, body = g.page('/')
            if shim.active_theme(g) == LIST_THEME and st == 200 and 'class="a1-1' in body:
                break
            time.sleep(2)
        before = card_slugs(body)
        row(st == 200 and bool(owned & set(before)), '/', f'CONTROL — under T1\'s own routing Home lists a post whose Primary tag is `{li["tag"]}`', ', '.join(sorted(owned & set(before))))
        row(routes_yaml_post(g, lt['yaml'].encode('utf8')) in (200, 201), 'settings/routes/yaml/', "routesYaml's file for the probe routing uploads", f'{len(lt["yaml"])} bytes')
        for _ in range(30):
            st, body = g.page(LIST_PATH)
            if st == 200 and 'class="a17-1' in body:
                break
            time.sleep(2)
        cards = card_slugs(body)
        row(st == 200 and len(cards) == 1, LIST_PATH, 'F5 — the collection lists exactly its own `limit: 1`', f'HTTP {st}, {len(cards)} card(s)')
        row(len(cards) == 1 and cards[0] in owned, LIST_PATH, f'F3/F4 — the one post it lists has `{li["tag"]}` as its Primary tag', ', '.join(cards))
        row(NOINDEX not in head_of(body), LIST_PATH, 'page 1 carries no noindex', 'none')
        st, body = g.page(f'{LIST_PATH}page/2/')
        row(st == 200 and len(card_slugs(body)) == 1 and 'class="a1-1' in body, f'{LIST_PATH}page/2/', 'the collection has a page 2, this theme\'s, with its next post', f'HTTP {st}')
        row(NOINDEX not in head_of(body), f'{LIST_PATH}page/2/', 'CONTROL — a listed template WITH a feed adds no context to the guard: no noindex on its page 2', 'none')
        st, body = g.page('/')
        home = card_slugs(body)
        row(st == 200 and len(home) > 0 and not (owned & set(home)), '/', f'FR-H3 — Home lists none of the posts the collection owns (its index filter `{lt["index"]}`)', f'{len(home)} card(s)')
        st, body = g.page(CHANNEL_PATH)
        row(st == 200 and lt['channel_word'] in body and 'class="a22-1' in body and NOINDEX not in head_of(body), CHANNEL_PATH, 'the channel draws its feed-less template, and page 1 carries no noindex', f'HTTP {st}')
        st, body = g.page(f'{CHANNEL_PATH}page/2/')
        row(st == 200 and lt['channel_word'] in body and NOINDEX in head_of(body), f'{CHANNEL_PATH}page/2/', f'F1/F2 — the channel\'s page 2 carries noindex: the comma form `{lt["guard"]}` names its own context', f'HTTP {st}')
        st, body = g.page(f'/tag/{tag}/')
        row(st == 200 and 'class="a1-1' in body and NOINDEX not in head_of(body), f'/tag/{tag}/', 'the feed-less Tag page 1 carries no noindex', f'HTTP {st}')
        st, body = g.page(f'/tag/{tag}/page/2/')
        row(st == 200 and 'class="a1-1' in body and NOINDEX in head_of(body), f'/tag/{tag}/page/2/', 'the feed-less Tag page 2 carries noindex in the same guard', f'HTTP {st}')
        # R-260 (Story 7.18a), read only: a post with no primary tag is LISTED on Home's pages — the index owns it and now lists
        # it too (DW-364 fixed) — and never on the collection's; its own address answers
        if li['unreached']:
            u = li['unreached'][0]

            def walked(base):
                seen, n = [], 1
                while n <= li['total'] + 2:
                    st, body = g.page(base if n == 1 else f'{base}page/{n}/')
                    if st != 200:
                        return seen, n - 1
                    seen += card_slugs(body)
                    n += 1
                return seen, n - 1
            in_list, list_pages = walked(LIST_PATH)
            on_home, home_pages = walked('/')
            row(u['slug'] not in in_list and u['slug'] in on_home and home_pages >= 1, '/ and ' + LIST_PATH,
                f'R-260 — the post with no primary tag (`{u["slug"]}`, {u["tags"]} tag(s)) is on Home\'s {home_pages} page(s) and not on the collection\'s {list_pages}', f'{len(on_home)} card(s) on Home')
            st, body = g.page(u['path'])
            row(st == 200 and 'class="a1-1' in body, u['path'], 'its own address still answers, this theme\'s: the index OWNS it in memory', f'HTTP {st}')
        else:
            print('    note  R-260 — T1 publishes no post without a primary tag, so the untagged-post rows are not read')
    finally:
        if wrote:
            try:
                routes_yaml_post(g, original)
                now_yaml = routes_yaml_get(g)
                row(now_yaml == original, 'settings/routes/yaml/', "T1's own routes.yaml restored and read back byte for byte", f'{len(now_yaml)} bytes')
            except Exception as err:
                row(False, 'settings/routes/yaml/', "T1's own routes.yaml restored — RESTORE IT BY HAND", f'{type(err).__name__}: {err}')
        shim.restore_and_delete(g, previous, [LIST_THEME])
    for path in (LIST_PATH, CHANNEL_PATH):
        st, _ = g.page(path)
        row(st == 404, path, 'after the restore the address is free again (404) — T1 routes as it did', f'HTTP {st}')
    return rows

# ── Story 7.29 (§94): the owner's PICTURES bundled into the theme, and the theme's REAL size limits ───────────────────────
# A probe design beside this file (`picture-probe-design.json` — never a library design: one `<img>` with an image prop and
# `sizes="100vw"`) placed on Home of the pilots and handed ONE picture as Story 8.1's contract will hand it: WebP made by Chrome's
# own encoder (`canvas.toBlob('image/webp', 0.82)`, AD-12's) at the fixed widths from a 2400 px original, its `hash` the sha256
# of the original's bytes, its objects in a made-up owner's folder. The compile bundles exactly the files its markup names and
# writes `src`/`srcset` as `{{asset}}`s; the PRODUCT's zip (`zipTheme`, Story 7.18a's writer) carries them to T1, which must serve
# each byte for byte and let a browser pick by width. Then the limits on the path, each beside its control, and a theme whose
# zip is exactly `THEME_BUDGET.zip` — accepted by T1 and stored by `deploy-artifacts`.
PICTURE_THEME = 'inflozo-probe-pictures'
ENTRY_THEME = 'inflozo-probe-entry-limit'                # a valid theme plus one zero entry ONE byte past Ghost's per-entry limit
ENTRY_CONTROL_THEME = 'inflozo-probe-entry-control'      # the same with that entry at 1 MiB — the CONTROL
LARGEST_THEME = 'inflozo-probe-largest'                  # the picture theme padded until its zip is exactly THEME_BUDGET.zip
COMPRESSED_CONTROL = 'inflozo-probe-compressed-control'  # a ~1 KiB zip that is no theme: Ghost's answer, never nginx's 413
PICTURE_THEMES = [PICTURE_THEME, ENTRY_THEME, ENTRY_CONTROL_THEME, LARGEST_THEME, COMPRESSED_CONTROL]
PICTURE_DESIGN = os.path.join(HERE, 'picture-probe-design.json')
PICTURE_ROOT = 'probe-1__picture'   # the probe's <img>, by its class
ORIGINAL_W, ORIGINAL_H, WEBP_QUALITY = 2400, 1600, 0.82   # the original's size; 0.82 is AD-12's quality
RENDITIONS = ['400', '800', '1600']   # the widths Chrome makes; the compile refuses them unless they ARE the runtime's RENDITION_KEYS
PICKED = (400, 1600)   # the two viewports (DPR 1) whose `currentSrc` must name their own rendition under `sizes="100vw"`
ZERO_ENTRY = 'assets/probe-zero.bin'
MIB = 1024 * 1024
UPLOAD_LIMITS = ('compressedBytes', 'entryUncompressedBytes', 'totalUncompressedBytes')
STORE_BUCKET = 'deploy-artifacts'
CURL_UA = {'User-Agent': 'curl/8.5.0'}   # configure-supabase-auth.py: Cloudflare answers urllib's own agent with a 1010
# WHY THE UNPACKED TOTAL IS NEVER PROBED (the spec's Design Notes § Probe, step 1), read in the npm tarballs at Story 7.29's Dev
# (2026-12-01), read only:
EXTRACT_CITE = (
    "Ghost 6.58.0's `core/server/services/themes/validate.js` hands its two unpacked limits to `gscan.checkZip`, gscan 6.4.2's "
    "`lib/checker.js:109` to `readZip`, and `lib/read-zip.js:39-41` to `@tryghost/zip`'s `extract` — 3.5.0, gscan's own pin, as "
    "Ghost's `pnpm-lock.yaml` resolves it (Ghost's direct dependency is 3.5.1; the two `lib/extract.js` are byte-identical). Its "
    "`onEntry` (`extract.js:175-188`) refuses an entry whose DECLARED size passes the per-entry limit before that entry is written "
    "(`throwOnEntryTooLarge`, :75-90), but adds to the running total entry by entry (`throwOnTotalTooLarge`, :92-108); and "
    "`extract-zip` 2.0.1 reads one entry at a time, writing each before it reads the next (`index.js:22` `lazyEntries`, `:84-85` "
    "`onEntry`, `:132` the write, `:67` the next read). So every entry before the one that crosses the total is already on T1's "
    "disk — nine 500 MiB entries would write about 4 GiB first. The total is recorded from source, never probed.")


def ghost_limits():
    """Ghost 6.58.0's three theme-upload limits as its own source sets them — `theme.uploadLimits` in
    `core/shared/config/defaults.json` — and every line that reads each (the upload's multer for the compressed size, gscan's
    zip extract for the two unpacked ones), from the pinned tarball, read only: `{key: {bytes, set, read}}`. A key set or read
    otherwise is a Void: the source moved, and nothing here would be Ghost's."""
    tmp = tempfile.mkdtemp(prefix='inflozo-limits-')
    try:
        defaults = 'core/shared/config/defaults.json'
        readers = ('core/server/services/themes/validate.js', 'core/server/web/api/middleware/upload.js')
        root = ghost_tarball(tmp, tuple(f'package/{p}' for p in (defaults, *readers)))
        text = open(os.path.join(root, defaults), encoding='utf8').read()
        values = json.loads(text)['theme']['uploadLimits']
        lines = {r: open(os.path.join(root, r), encoding='utf8').read().split('\n') for r in readers}
        out = {}
        for key in UPLOAD_LIMITS:
            at = [n for n, line in enumerate(text.split('\n'), 1) if f'"{key}"' in line]
            read = [f'{r}:{n}' for r, ls in lines.items() for n, line in enumerate(ls, 1) if f'theme:uploadLimits:{key}' in line]
            if len(at) != 1 or not read or not isinstance(values.get(key), int):
                raise Void(f'Ghost 6.58.0 sets theme.uploadLimits.{key} at {at} and reads it at {read} — re-read the source before probing it')
            out[key] = {'bytes': values[key], 'set': f'{defaults}:{at[0]}', 'read': read}
        return out
    finally:
        shutil.rmtree(tmp, ignore_errors=True)


# Chromium (the repository's Playwright) as an upload's encoder: the original drawn with detail at every scale, encoded, DECODED,
# and each rendition drawn from the decoded picture and encoded again — as Epic 8 resizes an upload in the browser (AD-12).
RENDITIONS_DRIVER = r"""
const { chromium } = require(process.env.PLAYWRIGHT)
const job = JSON.parse(process.env.JOB)
;(async () => {
  const browser = await chromium.launch()
  try {
    const page = await browser.newPage()
    const made = await page.evaluate(async ({ w, h, widths, quality }) => {
      const encode = (canvas) => new Promise((ok) => canvas.toBlob(ok, 'image/webp', quality))
      const read = async (blob) => {
        const bytes = new Uint8Array(await blob.arrayBuffer())
        let s = ''
        for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
        const back = await createImageBitmap(blob)
        return { type: blob.type, w: back.width, h: back.height, base64: btoa(s) }
      }
      const big = Object.assign(document.createElement('canvas'), { width: w, height: h })
      const g = big.getContext('2d')
      const ground = g.createLinearGradient(0, 0, w, h)
      ground.addColorStop(0, '#1d3557'); ground.addColorStop(0.5, '#e9c46a'); ground.addColorStop(1, '#e76f51')
      g.fillStyle = ground; g.fillRect(0, 0, w, h)
      g.strokeStyle = 'rgba(255, 255, 255, 0.35)'
      for (let x = 0; x < w; x += 24) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke() }
      for (let y = 0; y < h; y += 24) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke() }
      for (let r = 40; r < h / 2; r += 60) { g.beginPath(); g.arc(w / 2, h / 2, r, 0, 2 * Math.PI); g.stroke() }
      const original = await encode(big)
      const out = { original: await read(original) }
      const bitmap = await createImageBitmap(original)
      for (const width of widths) {
        const c = Object.assign(document.createElement('canvas'), { width, height: Math.round(h * width / w) })
        c.getContext('2d').drawImage(bitmap, 0, 0, c.width, c.height)
        out[String(width)] = await read(await encode(c))
      }
      return out
    }, job)
    process.stdout.write(JSON.stringify(made))
  } finally {
    await browser.close()
  }
})().catch((e) => { process.stderr.write(String((e && e.stack) || e)); process.exit(2) })
"""


def renditions():
    """The probe picture by AD-12's own encoder: `{key: bytes}` — `original` (2400 × 1600) and each of RENDITIONS — and the
    rows that hold each as WebP (the blob's type, its `RIFF … WEBP` header) decoding at its own width."""
    run = subprocess.run(['node', '-e', RENDITIONS_DRIVER], capture_output=True, text=True, timeout=300,
                         env={**os.environ, 'PLAYWRIGHT': core.PLAYWRIGHT,
                              'JOB': json.dumps({'w': ORIGINAL_W, 'h': ORIGINAL_H, 'widths': [int(k) for k in RENDITIONS], 'quality': WEBP_QUALITY})})
    if run.returncode != 0:
        raise Void(f'Chromium did not encode the probe picture:\n{run.stderr[-2000:]}')
    made, rows = {}, []
    for key, m in json.loads(run.stdout).items():
        b = base64.b64decode(m['base64'])
        want = ORIGINAL_W if key == 'original' else int(key)
        rows.append((m['type'] == 'image/webp' and b[:4] == b'RIFF' and b[8:12] == b'WEBP' and m['w'] == want, f'picture {key}',
                     f"Chrome's canvas.toBlob('image/webp', {WEBP_QUALITY}) made WebP that decodes {want} px wide", f'{m["type"]}, {m["w"]}×{m["h"]}, {len(b)} B'))
        made[key] = b
    rows.append((len(set(made.values())) == len(made) == len(RENDITIONS) + 1, 'picture', 'each of the four is its own bytes', f'{len(set(made.values()))} distinct'))
    return made, rows


# The pilots plus the probe design on Home, holding the probe picture; the tree zipped by the PRODUCT's writer and weighed by the
# one judge; and the LARGEST theme — the same tree and one incompressible file (AES-256-CTR's keystream over zeros, the same every
# run) sized until the product's zip is exactly THEME_BUDGET.zip. A stored deflate block costs 5 bytes, so a size the zip steps
# over is reached with a longer file name (2 bytes a character: local header and directory).
COMPILE_PICTURES = r"""
const root = process.env.ROOT
const { readFileSync, writeFileSync } = await import('node:fs')
const { join } = await import('node:path')
const { createCipheriv } = await import('node:crypto')
const pilots = await import(`${root}/tools/pilot-theme.mjs`)
const lib = await import(`${root}/packages/library/src/index.ts`)
const { iconDrawing } = await import(`${root}/packages/library/src/icons.ts`)
const rt = await import(`${root}/packages/section-runtime/src/index.ts`)
const { REFERENCE_PACK } = await import(`${root}/packages/section-runtime/src/reference.ts`)
const gate = await import(`${root}/packages/theme-compiler/gate/index.ts`)
const { THEME_BUDGET, themeBudget } = await import(`${root}/packages/theme-compiler/src/index.ts`)
const { zipTheme, LIVE_MAX_BYTES } = await import(`${root}/apps/web/server/deploy/zip.ts`)
const { LIVE_COPY_MAX_BYTES } = await import(`${root}/apps/web/lib/drift.ts`)
const chunks = []
for await (const c of process.stdin) chunks.push(c)
const job = JSON.parse(Buffer.concat(chunks).toString('utf8'))
if (JSON.stringify(rt.RENDITION_KEYS) !== JSON.stringify(job.keys)) throw new Error(`the runtime's fixed set is ${rt.RENDITION_KEYS}, and the recorder made ${job.keys}`)
// the probe design, held to the library's own validator and assembler — as tools/pilot-theme.mjs holds the controls fixture
const p = JSON.parse(readFileSync(job.design, 'utf8'))
const failures = lib.validateDesign({ html: p.html, design: p.design, content: p.content, icons: iconDrawing, css: p.css })
if (failures.length > 0) throw new Error(`the picture probe does not validate: ${failures.map((f) => f.code).join(', ')}`)
const probe = lib.assembleEntry({ dir: p.dir, design: p.design, content: p.content, html: p.html, css: p.css })
if (typeof probe === 'string') throw new Error(`the picture probe does not assemble: ${probe}`)
const library = pilots.library()
if (library(probe.id) !== undefined) throw new Error(`${probe.id} is a library design — the probe must never be one`)
const find = (id) => (id === probe.id ? probe : library(id))
find.ids = [...library.ids, probe.id]
const objects = new Map(Object.entries(job.objects).map(([o, b64]) => [o, new Uint8Array(Buffer.from(b64, 'base64'))]))
const words = { pageWord: job.pageWord, layerWord: job.layerWord }
const edit = (project) => {
  project.templates['home.hbs'].instances.push(rt.parseDoc({ schemaVersion: 1, instances: [{
    instanceId: 'pics-01-x9q', layerName: `Picture probe ${words.layerWord}`, designId: probe.id,
    content: { ...rt.defaultContent(probe.contentSchema), picture: job.id }, controls: {}, data: {}, darkOverrides: {},
  }] }, probe.id).instances[0])
}
const c = pilots.compilePilots(words, { theme: job.theme, postsPerPage: job.perPage, find, edit, pictures: { [job.id]: job.row }, pictureBytes: (o) => objects.get(o) })
const clash = Object.keys(pilots.SCAFFOLD).filter((f) => Object.hasOwn(c.files, f))
if (clash.length > 0) throw new Error(`the scaffold would replace compiled files: ${clash}`)
const tree = { ...c.files, ...pilots.SCAFFOLD }
const record = { pictures: c.pictures, iconBytes: c.iconBytes }
const zip = zipTheme(tree)
writeFileSync(join(job.dir, 'pictures.zip'), zip)
const pad = createCipheriv('aes-256-ctr', Buffer.alloc(32), Buffer.alloc(16)).update(Buffer.alloc(THEME_BUDGET.zip))
let largest = null
for (let extra = 0; extra < 4 && largest === null; extra++) {
  const name = `assets/probe-pad${'0'.repeat(extra)}.bin`
  let n = THEME_BUDGET.zip - zip.length - 256
  for (let i = 0; i < 6; i++) {
    const made = zipTheme({ ...tree, [name]: pad.subarray(0, n) })
    if (made.length === THEME_BUDGET.zip) { largest = { name, n, zip: made }; break }
    n += THEME_BUDGET.zip - made.length
  }
}
if (largest === null) throw new Error(`no padding lands the product's zip on THEME_BUDGET.zip (${THEME_BUDGET.zip} B) exactly`)
writeFileSync(join(job.dir, 'largest.zip'), largest.zip)
const large = { ...tree, [largest.name]: pad.subarray(0, largest.n) }
process.stdout.write(JSON.stringify({
  files: Object.fromEntries(Object.entries(tree).map(([f, b]) => [f, typeof b === 'string' ? b : { base64: Buffer.from(b).toString('base64') }])),
  failures: pilots.themeFailures(c.files, c.instanceIds),
  quality: gate.qualityGate(tree, { pack: REFERENCE_PACK, library: find }),
  partial: Object.keys(tree).find((f) => f.startsWith('partials/sections/') && typeof tree[f] === 'string' && tree[f].includes(job.root)) ?? null,
  pictures: c.pictures, iconBytes: c.iconBytes, zip: zip.length, verdict: themeBudget(tree, zip.length, record),
  largest: { file: largest.name, bytes: largest.n, zip: largest.zip.length, verdict: themeBudget(large, largest.zip.length, record), over: themeBudget(large, largest.zip.length + 1, record) },
  budget: THEME_BUDGET, liveMax: LIVE_MAX_BYTES, liveCopyMax: LIVE_COPY_MAX_BYTES,
}))
"""


def zero_entry_zip(files, size):
    """`ZERO_ENTRY` — `size` zero bytes, deflated as they stream, never held whole, so one byte past 512 MiB packs to about half
    a megabyte — then `files` (DEFLATE, as `contexts.zip_bytes` zips). The zero entry is FIRST: a refused probe is refused
    before a byte of anything is written, and Ghost removes only a CHECKED theme's extraction (`storage.js:149-157`), so a
    refusal later in the zip would leave the files before it in T1's tmp. The output is seekable, so zipfile writes the sizes
    into the local header too (no data descriptor), and below 2 GiB there is no ZIP64."""
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as z:
        chunk, left = bytes(MIB), size
        with z.open(ZERO_ENTRY, 'w') as f:
            while left:
                f.write(chunk[:min(left, MIB)])
                left -= min(left, MIB)
        for rel, body in sorted(files.items()):
            z.writestr(rel, body)
    return buf.getvalue()


def entry_header(zipped):
    """`ZERO_ENTRY` as an unzipper meets it: the central directory's sizes, the local header's own (the size Ghost's extract
    judges before it writes a byte), and what it inflates to — counted as it streams, every byte zero, zipfile checking the CRC at
    the end — so the header's claim is the entry's."""
    with zipfile.ZipFile(io.BytesIO(zipped)) as z:
        info = z.getinfo(ZERO_ENTRY)
        local = struct.unpack('<IHHHHHIIIHH', zipped[info.header_offset:info.header_offset + 30])
        n, zero = 0, True
        with z.open(ZERO_ENTRY) as f:
            while chunk := f.read(MIB):
                zero = zero and chunk.count(0) == len(chunk)
                n += len(chunk)
    return {'central': info.file_size, 'local': local[8], 'packed': info.compress_size, 'inflated': n, 'zero': zero,
            'flags': local[2], 'zip': len(zipped)}


# Chromium at one viewport width after another (DPR 1, a fresh context each, so no candidate is cached): the probe <img>
# scrolled into view and loaded, then its `currentSrc` and `naturalWidth`. Handed `serve`, it answers `http://probe.test/` from
# that map alone — §94's LOCAL dry run over the compiled partial, before T1 renders it.
CURRENT_SRC_DRIVER = r"""
const { chromium } = require(process.env.PLAYWRIGHT)
const job = JSON.parse(require('fs').readFileSync(0, 'utf8'))
;(async () => {
  const browser = await chromium.launch()
  const out = []
  try {
    for (const width of job.widths) {
      const context = await browser.newContext({ viewport: { width, height: 900 }, deviceScaleFactor: 1 })
      if (job.serve) {
        await context.route('http://probe.test/**', (route) => {
          const path = new URL(route.request().url()).pathname
          const body = job.serve[path]
          return body === undefined ? route.fulfill({ status: 404, body: '' })
            : route.fulfill({ status: 200, contentType: path === '/' ? 'text/html' : 'image/webp', body: Buffer.from(body, 'base64') })
        })
      }
      const page = await context.newPage()
      const response = await page.goto(job.url, { waitUntil: 'load' })
      const img = page.locator(job.selector).first()
      await img.scrollIntoViewIfNeeded()
      await page.waitForFunction((s) => { const i = document.querySelector(s); return i !== null && i.complete && i.naturalWidth > 0 }, job.selector, { timeout: 20000 })
      const read = await page.evaluate(({ selector, word }) => {
        const i = document.querySelector(selector)
        return { ours: document.documentElement.outerHTML.includes(word), dpr: devicePixelRatio, inner: innerWidth, currentSrc: i.currentSrc, natural: i.naturalWidth }
      }, { selector: job.selector, word: job.word })
      out.push({ width, status: response.status(), ...read })
      await context.close()
    }
  } finally {
    await browser.close()
  }
  process.stdout.write(JSON.stringify(out))
})().catch((e) => { process.stderr.write(String((e && e.stack) || e)); process.exit(2) })
"""


def current_src(job):
    run = subprocess.run(['node', '-e', CURRENT_SRC_DRIVER], input=json.dumps(job), capture_output=True, text=True, timeout=300,
                         env={**os.environ, 'PLAYWRIGHT': core.PLAYWRIGHT})
    if run.returncode != 0:
        raise Void(f'the Chromium driver failed:\n{run.stderr[-2000:]}')
    return json.loads(run.stdout)


def picked(readings, h16, where):
    """[(ok, page, what, detail)]: at each width the `<img>`'s `currentSrc` is that width's rendition, and it decoded at it."""
    out = []
    for r in readings:
        want = f'/assets/images/{h16}-{r["width"]}.webp'
        got = urllib.parse.urlparse(r['currentSrc'] or '').path
        out.append((r['status'] == 200 and r['ours'] and r['dpr'] == 1 and got == want and r['natural'] == r['width'], f'{where} @ {r["width"]} px',
                    f'at a {r["width"]} px viewport (DPR 1) Chromium picks the {r["width"]}w candidate under sizes="100vw"',
                    f'currentSrc …{got[-24:]}, natural {r["natural"]} px, innerWidth {r["inner"]}, DPR {r["dpr"]}'))
    return out


def pictures_local(nonce, per_page):
    """§94's LOCAL half — no T1, no store, no key, before anything uploads; a row that does not hold voids the run. The probe
    picture made by Chrome; Ghost's limits read in its pinned tarball; the pilots plus the probe design compiled with the picture
    (themeFailures, both pinned gscans 0/0, the quality gate empty), the four files in the tree with the very bytes Chrome made and
    the `src`/`srcset` text as the runtime writes it; the product's zip weighed by `themeBudget`; the largest theme's zip exactly
    THEME_BUDGET.zip, judged inside and one byte more outside (the CONTROL), gated 0/0; the per-entry probe and its control built
    and their headers read back; and Chromium picking each width over the compiled partial. Returns everything §94's T1 half,
    store half and record need."""
    rows = []

    def row(ok, page, what, detail):
        rows.append((bool(ok), page, what, detail))
        print(f'    {"PASS" if ok else "FAIL"}  {page:<34} {what} — {str(detail)[:140]}')

    made, made_rows = renditions()
    for r in made_rows:
        row(*r)
    limits = ghost_limits()
    for key, v in limits.items():
        print(f'    note  Ghost 6.58.0 {key} = {v["bytes"]} B, set at {v["set"]}, read at {", ".join(v["read"])}')
    pid, owner = str(uuid.uuid4()), str(uuid.uuid4())
    h = hashlib.sha256(made['original']).hexdigest()
    h16 = h[:16]
    objects = {k: f'{owner}/{pid}/{k}.webp' for k in made}
    words = {'pageWord': f'Page{nonce}', 'layerWord': f'Layer{nonce}'}
    tmp = tempfile.mkdtemp(prefix='inflozo-pictures-')
    try:
        job = {**words, 'dir': tmp, 'design': PICTURE_DESIGN, 'root': PICTURE_ROOT, 'keys': RENDITIONS, 'id': pid, 'perPage': per_page,
               'theme': {**THEME, 'name': PICTURE_THEME},
               'row': {'name': 'Probe picture', 'mime': 'image/webp', 'w': ORIGINAL_W, 'hash': h, 'renditions': objects},
               'objects': {objects[k]: base64.b64encode(b).decode() for k, b in made.items()}}
        run = subprocess.run([core.node24(), '--input-type=module', '-e', COMPILE_PICTURES], input=json.dumps(job), capture_output=True,
                             text=True, timeout=900, env={**os.environ, 'ROOT': ROOT})
        if run.returncode != 0:
            raise Void(f'the picture compile did not run:\n{run.stderr[-1500:]}')
        out = json.loads(run.stdout)
        zipped = open(os.path.join(tmp, 'pictures.zip'), 'rb').read()
        largest = open(os.path.join(tmp, 'largest.zip'), 'rb').read()
    finally:
        shutil.rmtree(tmp, ignore_errors=True)
    if out['failures']:
        raise Void('the picture tree fails the check CI holds it to:\n      ' + '\n      '.join(out['failures']))
    tree = {p: base64.b64decode(b['base64']) if isinstance(b, dict) else b for p, b in out['files'].items()}
    # ── the files and the markup ──
    want = {f'assets/images/{h16}{"" if k == "original" else "-" + k}.webp': b for k, b in made.items()}
    shipped = {p: b for p, b in tree.items() if p.startswith('assets/images/')}
    row(sorted(shipped) == sorted(want), 'assets/images/', 'exactly the four files, named from the hash (images/{hash16}[-{key}].webp)', ', '.join(sorted(shipped)))
    row(all(shipped.get(p) == b for p, b in want.items()), 'assets/images/', 'each file is the very bytes Chrome made — copied, never decoded (AD-12)',
        f'{sum(len(b) for b in shipped.values())} B')
    partial = tree.get(out['partial'] or '', '')
    tag = re.search(r'<img\b[^>]*\bclass="' + PICTURE_ROOT + r'"[^>]*>', partial)
    tag = tag.group(0) if tag else ''
    want_src = f'src="{{{{asset "images/{h16}.webp"}}}}"'
    want_set = ('srcset="' + ', '.join(f'{{{{asset "images/{h16}-{k}.webp"}}}} {k}w' for k in RENDITIONS)
                + f', {{{{asset "images/{h16}.webp"}}}} {ORIGINAL_W}w"')
    # an attribute as the template carries it, each mustache (its own quotes and all) one unit — `attrs_of` stops at the first quote
    shown = lambda a: m.group(0).strip() if (m := re.search(r'\s' + a + r'="(?:\{\{.*?\}\}|[^"{])*"', tag)) else 'absent'
    row(want_src in tag, out['partial'], "src is the original through {{asset}}", shown('src'))
    row(want_set in tag, out['partial'], "srcset is the fixed widths and the original's, ascending, each through {{asset}}", shown('srcset'))
    row('sizes="100vw"' in tag, out['partial'], "the design's own sizes is untouched", shown('sizes'))
    row(not re.search(r'img_url|image_sizes|https?:|' + re.escape(owner), partial), out['partial'], 'no image_sizes candidate, no address and no object name in the template', 'none')
    rec = (out['pictures'] or {}).get(pid) or {}
    row(rec.get('files') == sorted(shipped) and rec.get('bytes') == sum(len(b) for b in shipped.values()) and rec.get('templates') == ['home.hbs'],
        'record', "the compile's record names the picture, its four files, their bytes and home.hbs", json.dumps({k: rec.get(k) for k in ('name', 'bytes', 'templates')}))
    # ── the gates ──
    row(not said(out['quality']), PICTURE_THEME, 'the quality gate gives the picture tree an empty verdict', ', '.join(said(out['quality'])) or 'empty')
    entry_limit = limits['entryUncompressedBytes']['bytes']
    entry_zip, entry_control_zip = zero_entry_zip(tree, entry_limit + 1), zero_entry_zip(tree, MIB)
    with zipfile.ZipFile(io.BytesIO(largest)) as z:   # the pad as the product's zip holds it — read back through its CRC
        large_tree = {**tree, out['largest']['file']: z.read(out['largest']['file'])}
    local = gated({'pictures': tree, 'pictures-entry-control': {**tree, ZERO_ENTRY: bytes(MIB)}, 'pictures-largest': large_tree})
    gates = clean(local, 'pictures')
    clean(local, 'pictures-entry-control')
    clean(local, 'pictures-largest')
    row(True, PICTURE_THEME, 'both pinned gscans give the picture tree, the entry control and the largest theme 0 errors / 0 warnings',
        ' · '.join(f'gscan {g["gscan"]} at {g["checkVersion"]}' for g in gates))
    # ── the budget, judged on the product's zip ──
    budget = out['budget']
    row(len(zipped) == out['zip'] and out['verdict'] is None, PICTURE_THEME, "the product's zip of the picture tree is inside THEME_BUDGET (themeBudget: null)", f'{len(zipped)} B')
    lg = out['largest']
    row(len(largest) == lg['zip'] == budget['zip'], LARGEST_THEME, "the product's zip of the largest theme is exactly THEME_BUDGET.zip", f'{len(largest)} B ({lg["file"]}, {lg["bytes"]} B of keystream)')
    row(lg['verdict'] is None, LARGEST_THEME, 'themeBudget judges it inside — the limit is the most a theme may weigh, never less', 'null')
    row((lg['over'] or {}).get('over') == 'zip', LARGEST_THEME, 'CONTROL — the same theme judged one byte heavier is over the zip budget',
        json.dumps({k: (lg['over'] or {}).get(k) for k in ('over', 'size', 'limit')}))
    # ── the per-entry probe and its control, read back as an unzipper reads them ──
    for name, zipped_entry, size in ((ENTRY_THEME, entry_zip, entry_limit + 1), (ENTRY_CONTROL_THEME, entry_control_zip, MIB)):
        e = entry_header(zipped_entry)
        row(e['central'] == e['local'] == e['inflated'] == size and e['zero'] and not e['flags'] & 0x08, name,
            f'{ZERO_ENTRY} declares {size} B in its local header and the directory, and inflates to exactly that many zero bytes',
            f'packed {e["packed"]} B, zip {e["zip"]} B')
    # ── the dry run: Chromium picks each width over the compiled partial, served locally (T1 renders the same markup) ──
    page = (f'<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width">'
            f'<meta name="probe" content="{words["pageWord"]}"></head><body>'
            + re.sub(r'\{\{[^}]*\}\}', '', re.sub(r'\{\{asset "(images/[^"]+)"\}\}', r'/assets/\1', partial)) + '</body></html>')
    serve = {'/': base64.b64encode(page.encode()).decode(), **{'/' + p: base64.b64encode(b).decode() for p, b in shipped.items()}}
    for r in picked(current_src({'url': 'http://probe.test/', 'widths': list(PICKED), 'selector': f'img.{PICTURE_ROOT}', 'word': words['pageWord'], 'serve': serve}), h16, 'local'):
        row(*r)
    if not all(r[0] for r in rows):
        raise Void('a §94 LOCAL row did not hold — nothing uploads:\n      ' + '\n      '.join(f'{p}: {w} — {d}' for ok, p, w, d in rows if not ok))
    return {'rows': rows, 'gates': gates, 'tree': tree, 'zip': zipped, 'largest': largest, 'largest_file': lg['file'], 'entry_zip': entry_zip,
            'entry_control_zip': entry_control_zip, 'h16': h16, 'id': pid, 'limits': limits, 'budget': budget, 'liveMax': out['liveMax'],
            'liveCopyMax': out['liveCopyMax'], 'page_word': words['pageWord'], 'partial': out['partial'], 'tag': tag, 'sizes': {k: len(b) for k, b in made.items()}}


def uploaded(g, name, data, timeout=180):
    """(status, answer) of a theme upload under `name` — a refusal's answer too, never raised."""
    try:
        return g._multipart('themes/upload/', [('file', f'{name}.zip', 'application/zip', data)], timeout=timeout)
    except urllib.error.HTTPError as e:
        raw = e.read()
        try:
            return e.code, json.loads(raw)
        except ValueError:
            return e.code, {'raw': raw[:300].decode('utf8', 'replace')}


def declared(g, length, data=None, name=COMPRESSED_CONTROL):
    """A POST to the theme upload DECLARING `Content-Length: length`: with `data`, the whole multipart body of that zip (its
    own length); without, no byte of a body at all — nginx judges the declared length against `client_max_body_size` (§15h: 1g
    on the SSL vhost) before it reads one. (status, Server header, the answer's first bytes); status None when nothing answers
    within a minute, which is no 413."""
    bnd = '----inflozo' + uuid.uuid4().hex
    body = b'' if data is None else (f'--{bnd}\r\nContent-Disposition: form-data; name="file"; filename="{name}.zip"\r\n'
                                     'Content-Type: application/zip\r\n\r\n').encode() + data + f'\r\n--{bnd}--\r\n'.encode()
    u = urllib.parse.urlparse(g.url)
    conn = http.client.HTTPSConnection(u.hostname, u.port or 443, timeout=60)
    try:
        conn.putrequest('POST', '/ghost/api/admin/themes/upload/', skip_accept_encoding=True)
        for k, v in g._h({'Content-Type': f'multipart/form-data; boundary={bnd}', 'Content-Length': str(length if data is None else len(body)),
                          'User-Agent': 'inflozo-probe'}).items():
            conn.putheader(k, v)
        conn.endheaders()
        if body:
            conn.send(body)
        r = conn.getresponse()
        return r.status, r.getheader('Server') or '', r.read(600)
    except (OSError, http.client.HTTPException) as err:
        return None, '', f'{type(err).__name__}: {err}'.encode()
    finally:
        conn.close()


def pictures_phase(g, pc):
    """§94 on T1, behind `start_guard` and ONE `finally` enclosing every upload — `restore_and_delete` over every §94 name (a
    refused one is a 404 there, which counts as gone): the picture theme uploaded and activated, `/` read, every `src`/`srcset`
    file fetched and compared byte for byte, a planted candidate for a missing file (the CONTROL), and Chromium's `currentSrc` at
    each PICKED width; then the limits — the per-entry probe and its control, the compressed POST and its control, and the
    largest theme — none activated. After the restore: the site's theme active and none of §94's installed, and T1's
    `routes.yaml` as §94 found it (nothing here writes it). Returns (rows, what Ghost and nginx answered)."""
    rows, seen = [], {}

    def row(ok, page, what, detail):
        rows.append((bool(ok), page, what, detail))
        print(f'    {"PASS" if ok else "FAIL"}  {page:<34} {what} — {str(detail)[:140]}')

    def name_of(res):
        return ((res.get('themes') or [{}])[0]).get('name')

    limits = pc['limits']
    routes_before = routes_yaml_get(g)
    previous = shim.start_guard(g)
    seen['previous'] = previous
    try:
        st, res = uploaded(g, PICTURE_THEME, pc['zip'])
        if st != 200 or name_of(res) != PICTURE_THEME:
            raise Void(f'T1 answered the picture theme HTTP {st} ({json.dumps(res)[:300]}) — nothing to read')
        g.api('PUT', f'themes/{PICTURE_THEME}/activate/')
        for _ in range(15):
            st, body = g.page('/')
            if st == 200 and pc['page_word'] in body:
                break
            time.sleep(2)
        else:
            raise Void(f'/ never served the picture theme (last HTTP {st}) — nothing read there is a result')
        row(True, '/', "CONTROL — / is this run's picture theme (its page word)", f'HTTP {st}')
        tag = re.search(r'<img\b[^>]*\bclass="' + PICTURE_ROOT + r'"[^>]*>', body)
        tag = tag.group(0) if tag else ''
        get = lambda a: html.unescape(m.group(1)) if (m := re.search(r'\s' + a + r'="([^"]*)"', tag)) else ''
        path = lambda u: urllib.parse.urlparse(u).path
        src, srcset, sizes = get('src'), get('srcset'), get('sizes')
        cands = [c.strip().rsplit(' ', 1) for c in srcset.split(',') if c.strip()]
        h16 = pc['h16']
        row(path(src) == f'/assets/images/{h16}.webp', '/', "src is the original at Ghost's asset address", src)
        row([(path(u), w) for u, w in cands] == [(f'/assets/images/{h16}-{k}.webp', f'{k}w') for k in RENDITIONS] + [(f'/assets/images/{h16}.webp', f'{ORIGINAL_W}w')],
            '/', "srcset is the fixed widths and the original's, ascending, each at Ghost's asset address", srcset)
        row(sizes == '100vw', '/', "the design's sizes reaches the page", sizes)
        for address in dict.fromkeys([src] + [u for u, _ in cands]):
            st, ctype, got = fetched(g, address)
            bundled = pc['tree'].get(path(address).lstrip('/'))
            row(st == 200 and bundled is not None and got == bundled, path(address), 'answers 200 with the bundled bytes, byte for byte',
                f'HTTP {st}, {ctype}, {len(got)} B (bundled {len(bundled or b"")} B)')
        miss = f'/assets/images/{secrets.token_hex(8)}-400.webp'
        st, _, _ = fetched(g, miss)
        row(st == 404, miss, 'CONTROL — a planted candidate for a file the theme does not carry answers 404', f'HTTP {st}')
        for r in picked(current_src({'url': g.url + '/', 'widths': list(PICKED), 'selector': f'img.{PICTURE_ROOT}', 'word': pc['page_word']}), h16, '/'):
            row(*r)
        # ── the limits: per entry (Ghost's extract refuses the DECLARED size before it writes the entry) ──
        st, res = uploaded(g, ENTRY_THEME, pc['entry_zip'], timeout=600)
        err = (res.get('errors') or [{}])[0]
        details = err.get('details') if isinstance(err.get('details'), dict) else {}
        seen['entry'] = details.get('limitBytes')
        seen['entry_answer'] = f'HTTP {st} {err.get("type")} {err.get("code")}'
        row(st != 200 and err.get('code') == 'ENTRY_TOO_LARGE' and seen['entry'] == limits['entryUncompressedBytes']['bytes'], f'themes/upload/ {ENTRY_THEME}',
            f'one entry of {limits["entryUncompressedBytes"]["bytes"] + 1} B (one past the source\'s limit, {len(pc["entry_zip"])} B zipped) is refused ENTRY_TOO_LARGE with its limit',
            f'{seen["entry_answer"]}, details {json.dumps(details)[:160]}')
        st, res = uploaded(g, ENTRY_CONTROL_THEME, pc['entry_control_zip'])
        row(st == 200 and name_of(res) == ENTRY_CONTROL_THEME, f'themes/upload/ {ENTRY_CONTROL_THEME}', f'CONTROL — the same theme with that entry at {MIB} B is accepted',
            f'HTTP {st} -> {name_of(res)!r}')
        # ── compressed: nginx reads the declared length before any byte of the body ──
        st, server, head = declared(g, limits['compressedBytes']['bytes'] + 1)
        seen['nginx'] = f'HTTP {st}, Server {server!r}'
        row(st == 413 and 'nginx' in (server + head.decode('latin-1')).lower(), 'themes/upload/ (declared)',
            f'a POST declaring {limits["compressedBytes"]["bytes"] + 1} B (one past Ghost\'s compressed limit) is refused 413 by nginx before any byte of its body is sent',
            seen['nginx'])
        small = io.BytesIO()
        with zipfile.ZipFile(small, 'w', zipfile.ZIP_STORED) as z:
            z.writestr('probe.bin', os.urandom(900))
        st, server, head = declared(g, None, small.getvalue())
        seen['compressed_control'] = f'HTTP {st}'
        row(st is not None and st != 413, 'themes/upload/ (declared)', f'CONTROL — the same POST carrying a {len(small.getvalue())} B zip, its own length declared, is no 413',
            f'HTTP {st}, Server {server!r}, {head[:120].decode("utf8", "replace")!r}')
        # ── the largest theme: exactly THEME_BUDGET.zip, the product's zip ──
        st, res = uploaded(g, LARGEST_THEME, pc['largest'], timeout=1800)
        row(st == 200 and name_of(res) == LARGEST_THEME, f'themes/upload/ {LARGEST_THEME}', f'a theme whose zip is exactly THEME_BUDGET.zip ({len(pc["largest"])} B) is accepted',
            f'HTTP {st} -> {name_of(res)!r}')
    finally:
        shim.restore_and_delete(g, previous, PICTURE_THEMES)
    left = [t['name'] for t in g.api('GET', 'themes/')['themes']]
    active = shim.active_theme(g)
    row(active == previous and not set(PICTURE_THEMES) & set(left), 'themes/', f'after the restore `{previous}` is active and no §94 probe theme is installed (read back)',
        f'active {active!r}, installed {left}')
    after = routes_yaml_get(g)
    row(after == routes_before, 'settings/routes/yaml/', "T1's routes.yaml is as §94 found it, byte for byte (nothing here writes it)", f'{len(after)} bytes')
    return rows, seen


def store_phase(env, largest, nonce):
    """§94's store rows, on PRODUCTION (R-82: only on the owner's go, in the main session): the project's storage
    `fileSizeLimit` through the Management API (`SUPABASE_ACCESS_TOKEN`), then the largest theme — exactly THEME_BUDGET.zip — put
    to a probe path in `deploy-artifacts` with the service key (`SUPABASE_SECRET_KEY`), read back byte for byte, removed in a
    `finally` and read back absent. Keys are read by name and never printed, and no address carries one. Returns (rows,
    fileSizeLimit)."""
    rows = []

    def row(ok, page, what, detail):
        rows.append((bool(ok), page, what, detail))
        print(f'    {"PASS" if ok else "FAIL"}  {page:<34} {what} — {str(detail)[:140]}')

    base = env['SUPABASE_URL'].rstrip('/')
    ref = urllib.parse.urlparse(base).hostname.split('.')[0]
    req = urllib.request.Request(f'https://api.supabase.com/v1/projects/{ref}/config/storage',
                                 headers={'Authorization': f'Bearer {env["SUPABASE_ACCESS_TOKEN"]}', **CURL_UA})
    with urllib.request.urlopen(req, timeout=60) as r:
        limit = json.load(r).get('fileSizeLimit')
    row(isinstance(limit, int) and limit >= len(largest), 'config/storage', "the project's fileSizeLimit holds a theme at THEME_BUDGET.zip", f'{limit} B')
    path = f'probe-theme-budget/{nonce}.zip'
    key = env['SUPABASE_SECRET_KEY']

    def call(method, data=None, extra=None):
        req = urllib.request.Request(f'{base}/storage/v1/object/{STORE_BUCKET}/{path}', data=data, method=method,
                                     headers={'apikey': key, 'Authorization': f'Bearer {key}', **CURL_UA, **(extra or {})})
        try:
            with urllib.request.urlopen(req, timeout=900) as r:
                return r.status, r.read()
        except urllib.error.HTTPError as e:
            return e.code, e.read()

    # absent is Storage's own not-found answer — a refused key is a 400 too, and would make both rows hold on nothing
    absent = lambda st, body: st in (400, 404) and re.search(rb'not[ _]found', body.lower()) is not None
    st, body = call('GET')
    row(absent(st, body), f'{STORE_BUCKET}/{path}', 'CONTROL — the probe path is free before the put (Storage answers not found)', f'HTTP {st}')
    try:
        st, body = call('POST', largest, {'Content-Type': 'application/zip', 'x-upsert': 'false'})
        row(st == 200, f'{STORE_BUCKET}/{path}', f'the store accepts an object of exactly THEME_BUDGET.zip ({len(largest)} B, the largest theme)',
            f'HTTP {st}' + ('' if st == 200 else f' {body[:160]!r}'))
        st, body = call('GET')
        row(st == 200 and body == largest, f'{STORE_BUCKET}/{path}', 'read back byte for byte', f'HTTP {st}, {len(body)} B')
    finally:
        st, _ = call('DELETE')
        print(f'    note  DELETE {STORE_BUCKET}/{path} -> HTTP {st}')
        st, body = call('GET')
        row(absent(st, body), f'{STORE_BUCKET}/{path}', 'removed, and read back absent (Storage answers not found)', f'HTTP {st}')
    return rows, limit


def ruled(pc, seen, store_limit):
    """The spec's rule (Design Notes § Ruled values) over what §94 observed — 90% of the lowest limit in each dimension, whole
    MiB down, one file also bounded by all files — beside THEME_BUDGET and the lowest the table ASSUMED: `[(dimension, lowest,
    where, assumed, rule, budget)]`."""
    rule = lambda b: b * 9 // 10 // MIB * MIB
    gh = {k: v['bytes'] for k, v in pc['limits'].items()}
    dims = [
        ('zip', [(store_limit, "our store's `fileSizeLimit` (Management API)"), (gh['compressedBytes'], "Ghost's `COMPRESSED_TOO_LARGE` and nginx `1g` (413 one byte past it)")],
         pc['liveCopyMax']),
        ('unpacked', [(pc['liveMax'], "our drift reader's `LIVE_MAX_BYTES`"), (gh['totalUncompressedBytes'], "Ghost's `TOTAL_TOO_LARGE` (source; never probed)")], pc['liveMax']),
        ('entry', [(seen['entry'], "Ghost's `ENTRY_TOO_LARGE` `limitBytes` (probed)")], gh['entryUncompressedBytes']),
    ]
    out = []
    for dim, seen_at, assumed in dims:
        lowest, where = min((v, w) for v, w in seen_at if isinstance(v, int))
        r = rule(lowest) if dim != 'entry' else min(rule(lowest), out[1][4])
        out.append((dim, lowest, where, assumed, r, pc['budget'][dim]))
    return out


LIMIT_NAMES = {'zip': 'The zip (compressed)', 'entry': 'One file, unpacked', 'unpacked': 'All files, unpacked'}


def ruled_words(rules):
    """`ruled`'s verdict in words: a limit observed LOWER than the table assumed, or a budget above the rule, said plainly."""
    lower = [r for r in rules if r[1] < r[3]]
    above = [r for r in rules if r[5] > r[4]]
    words = []
    if lower:
        words.append('**A limit was observed LOWER than the ruled table assumes:** ' + '; '.join(
            f'{LIMIT_NAMES[d]} — {lo} B, where the table assumed {a} B' for d, lo, _, a, _r, _b in lower) + '.')
    if above:
        words.append('**`THEME_BUDGET` sits ABOVE the rule** (90% of the lowest observed, whole MiB down): ' + '; '.join(
            f'`{d}` {b} B against {r} B' for d, _lo, _w, _a, r, b in above)
                     + '. Recompute the row by the same rule (the spec\'s Design Notes § Ruled values) and say so in the Dev commit.')
    if not words:
        words.append('No limit was observed lower than the ruled table assumes, and `THEME_BUDGET` sits at or below the rule — 90% '
                     'of the lowest observed, whole MiB down — in every dimension.')
    return ' '.join(words)


def pictures_section(pc, pic_rows, seen, store_rows, store_limit, rules):
    """§94's subsection (m): what was compiled and uploaded, every row, the limits with their sources, and the ruled table."""
    lim = pc['limits']
    mib = lambda b: f'{b / MIB:g} MiB'
    tag = re.sub(r'\s+', ' ', pc['tag'])
    out = ['', f'### (m) The owner\'s pictures, bundled — `{PICTURE_THEME}` — and the theme\'s real size limits (Story 7.29)', '',
           f'The pilots with the probe design (`tools/probe/{os.path.basename(PICTURE_DESIGN)}`, never a library design: one `<img>` '
           'with an image prop and `sizes="100vw"`, held to `validateDesign` and `assembleEntry`) placed on Home, holding one picture as '
           f'Story 8.1\'s contract hands it — WebP from Chrome\'s own encoder (`canvas.toBlob(\'image/webp\', {WEBP_QUALITY})`, AD-12\'s), '
           f'a {ORIGINAL_W} × {ORIGINAL_H} original and its ' + ', '.join(f'{k} px' for k in RENDITIONS) + ' renditions drawn from the '
           'decoded original (' + ', '.join(f'{k} {v} B' for k, v in pc['sizes'].items()) + '), its `hash` the sha256 of the '
           'original\'s bytes, its objects in a made-up owner\'s folder. The compile wrote '
           f'`{tag}` and shipped exactly the four `assets/images/{pc["h16"]}…webp` files, the very bytes '
           f'Chrome made; the product\'s own zip (`zipTheme`) was {len(pc["zip"])} B, inside `THEME_BUDGET`. Gated 0/0 on both pinned '
           'gscans with an empty quality verdict, and Chromium picking each width over the same markup served locally, before '
           'anything uploaded.', '']
    out += table(pc['rows'] + pic_rows + store_rows)
    out += ['', '**The limits.** Ghost 6.58.0 sets three in `theme.uploadLimits`: ' + '; '.join(
                f'`{k}` {v["bytes"]} B at `{v["set"]}`, read at ' + ', '.join(f'`{r}`' for r in v['read']) for k, v in lim.items()) + '. '
            f'**Per entry, probed:** one zero entry of {lim["entryUncompressedBytes"]["bytes"] + 1} B, first in a valid theme '
            f'({len(pc["entry_zip"])} B zipped), was answered {seen["entry_answer"]} with `limitBytes` {seen["entry"]}; the same entry '
            f'at {MIB} B was accepted (the control). **Compressed:** a POST declaring one byte past `compressedBytes` was answered '
            f'{seen["nginx"]} before any byte of its body was sent; the same POST carrying a ~1 KiB zip, its own length declared, '
            f'{seen["compressed_control"]} (the control). **The unpacked total, NOT probed:** ' + EXTRACT_CITE
            + f' **Our store:** `fileSizeLimit` {store_limit} B through the Management API. **The largest theme** — the picture tree '
            f'and `{pc["largest_file"]}`, incompressible, so the product\'s zip is exactly `THEME_BUDGET.zip`, {len(pc["largest"])} B — '
            f'was accepted by T1 and stored in `{STORE_BUCKET}`, each then deleted and read back. A refused per-entry probe leaves '
            'gscan\'s extraction directory in T1\'s tmp (Ghost removes only a checked theme\'s, `storage.js:149-157`); its zero entry '
            'is the zip\'s first, so nothing was written into it.', '',
            '| Limit | Lowest observed | Where | The table assumed | 90%, whole MiB down | `THEME_BUDGET` |', '|---|---|---|---|---|---|']
    for dim, lowest, where, assumed, r, b in rules:
        out.append(f'| {LIMIT_NAMES[dim]} | {lowest} B ({mib(lowest)}) | {where} | {assumed} B ({mib(assumed)}) | {r} B ({mib(r)}) | {b} B ({mib(b)}) |')
    out += ['', ruled_words(rules)]
    return out


# ── §72 ───────────────────────────────────────────────────────────────────────
def table(rows):
    out = ['| Page | Row | Held |', '|---|---|---|']
    for ok, page, what, detail in rows:
        shown = str(detail)[:60].replace('|', '\\|')   # the detail tells the three hostile rows apart (review)
        out.append(f'| `{page}` | {what} — `{shown}` | {"yes" if ok else "**NO**"} |')
    return out


def section(rec, gates, files, c, pay, probes, local, q, promoted, built, loc, carded, route, listing, pictured):
    today = datetime.date.today().isoformat()
    gline = ' · '.join(f'Ghost {g["major"]} via gscan {g["gscan"]} at `{g["checkVersion"]}` — {g["errors"]} errors / {g["warnings"]} warnings' for g in gates)
    parts = sorted(p for p in files if p.startswith('partials/'))
    templates = sorted(p for p in files if p.endswith('.hbs') and not p.startswith('partials/') and p not in ('page.hbs',))
    fonts = sorted(p for p in files if p.startswith('assets/fonts/'))
    licences = sorted(p for p in files if p.startswith('LICENSE-'))
    (tag, tag_n), (author, author_n) = rec['arch']['tag'], rec['arch']['author']
    qrows, qprobe, neg_rows, neg = q
    built_rows, logo_url, dark_logo_url = built
    loc_rows, lc = loc
    card_rows, cc = carded
    route_rows, rtc = route
    list_rows, lt, li = listing
    pc, pic_rows, seen, store_rows, store_limit = pictured
    rules = ruled(pc, seen, store_limit)
    out = [f'## {SECTION}. The owner\'s pictures bundled into the theme on T1 — four WebP files named from the picture\'s hash, served '
           f'byte for byte at their `{{{{asset}}}}` addresses and picked by width in a real browser — and the theme\'s real size limits: '
           f'Ghost\'s per-entry refusal probed, nginx\'s 413 one byte past 1 GiB, our store\'s `fileSizeLimit`, and a theme at the '
           f'{pc["budget"]["zip"] // MIB} MiB budget accepted by T1 and stored — beside '
           f'a collection\'s and a channel\'s templates LISTED on T1 — the collection listing exactly its own `limit:` of '
           f'the posts it owns and Home none of them, and the `noindex` guard naming a feed-less channel\'s context beside a tag\'s in '
           f'one comma list while the collection\'s page 2, which has a feed, carries none — with T1\'s own `routes.yaml` put back byte '
           f'for byte — beside a Routes Manager template compiled FLAT — no `{{{{#post}}}}`, no article — drawing its section at a static '
           f'route on T1, where the same template in the entry form draws nothing (F1), with T1\'s own `routes.yaml` put back byte '
           f'for byte — beside `cards.css` on every theme, and a designed callout, toggle and gallery switched off in Ghost\'s own '
           f'card bundle — styled by Ghost\'s own copy in the theme\'s `cards.css` and run by the theme\'s own `cards.js`, the '
           f'toggle opening and the gallery proportioning in a real browser — beside the locale files under Ghost\'s own Publication Language — `en.json` on every theme and the '
           f'language\'s file beside it, read exactly by name with `en.json` the fallback, and a label 5.4.3 cannot parse '
           f'erroring every page that shows it and no other — beside the three dark built-ins in Ghost\'s own Design panel — a Light only site starting pinned Light, '
           f'Color scheme, the Dark accent color and the Dark logo each changed in Ghost and drawn on the next load, and Ghost '
           f'keeping each stored value across a Light + Dark redeploy — beside promoted settings: every kind at the canvas\'s start, a change per kind '
           f'reaching the page, a hidden setting drawing its start, Ghost keeping a value across a new start and forgetting a dropped '
           f'key — beside the emitted-theme quality gate: axe-core on Ghost\'s own pages agreeing with `qualityGate`, a '
           f'planted probe named by both, and Ghost\'s Casper and Source as its negative control, beside the gscan gate, a '
           f'customer\'s words inert to gscan and the pilots compiled with Ghost\'s article, WebP `srcset`s, `main.js`, '
           f'Paper\'s fonts, their licences, a section\'s dark hook, every standard template and the paywall mechanism, '
           f'rendered by Ghost, T1 · {today}', '',
           f'**Command.** `{COMMAND}` — three theme uploads (the compiled pilots, then two hand-written paywall probes), each '
           'activated, the previous theme restored and the probe theme deleted in a `finally` that encloses the upload '
           '(DW-332), both read back; Story 7.8\'s quality probe (the pilots plus a planted heading skip and a nameless '
           'link), activated, then restored and deleted the same way; Story 7.7\'s three probe uploads (the compiled pilots unscaffolded, a fatal probe, a '
           'cascade probe), none activated, each deleted in a `finally` that encloses its upload and the active theme read back '
           'after each; Story 7.10\'s probe theme (`inflozo-probe-custom-settings`), uploaded and activated for each tree it deploys — the bare theme, `start`, `restarted`, `without_sub`, `start` again and the bare theme to clear it — its '
           'own `custom_theme_settings` written through Ghost\'s API and cleared by activating it with nothing declared, '
           'then restored and deleted the same way; Story 7.11\'s probe theme (`' + BUILT_INS_THEME + '`), uploaded and activated '
           'Light only and then Light + Dark, its three built-ins written through Ghost\'s API and put back to their starts '
           'before it was deleted, and the site\'s logo set to the run\'s picture for the Dark logo rows, then restored and read '
           'back; Story 7.12\'s probe theme (`' + LOCALES_THEME + '`), uploaded and activated four times (the German pilots, '
           '`valid`, `broken_default`, `broken_post`) with the site\'s Publication Language set to `de`, `fr` and `de` through '
           '`PUT /ghost/api/admin/settings/`, then the locale put back and read back and the theme restored and deleted the same way; '
           'Story 7.13\'s probe theme (`' + CARDS_THEME + '`), uploaded, activated, then restored and deleted the same way, with '
           f'`{STYLE_GUIDE_PAGE}` read through its preview link and never written; '
           'Story 7.16b\'s two probe themes (`' + ROUTE_THEME + '`, then `' + ROUTE_CONTROL_THEME + '`), each uploaded and activated, '
           f'and T1\'s own `routes.yaml` uploaded with one line added (`{rtc["route_line"].strip()}`), then put back and read back '
           'byte for byte, and the themes restored and deleted the same way; '
           'Story 7.16c\'s probe theme (`' + LIST_THEME + '`), uploaded and activated, with T1\'s `routes.yaml` replaced by '
           '`routesYaml`\'s file for the probe routing, then put back and read back byte for byte, and the theme restored and '
           'deleted the same way; the Content API read with the emitted filters and one malformed one (a 400); '
           f'Story 7.29\'s probe themes — `{PICTURE_THEME}` uploaded and activated, `{ENTRY_THEME}` refused, `{ENTRY_CONTROL_THEME}` and '
           f'`{LARGEST_THEME}` ({len(pc["largest"])} B) uploaded, none of them activated, and a ~1 KiB zip that is no theme '
           f'(`{COMPRESSED_CONTROL}`) — the site\'s theme restored and every one deleted in one `finally` that encloses the uploads, '
           'read back; one POST declaring a body one byte past Ghost\'s compressed limit, of which no byte was sent; and in our '
           f'store one object of exactly `THEME_BUDGET.zip` bytes put to `{STORE_BUCKET}/probe-theme-budget/…`, read back, removed '
           'and read back absent; '
           'the one `w750` rendition and the one `w750` WebP rendition Ghost saves '
           'the first time it is asked for each; no content, no other site setting and no key written. The picture is '
           + (f'`{rec["uploaded"]}`, uploaded by this run because T1 hosts no picture of its own (owner, 2026-10-06, '
              'Story 7.2\'s Question 4) — it stays, as Ghost\'s API deletes no picture' if rec['uploaded'] else
              f'`/content/images/{rec["picture"]}`') + '. T1 only (R-238); the Ghost 5 half is DW-326\'s, at Story 15.7. '
           "§70 to §84 are Stories 7.1's to 7.16c's records (§82 is Story 7.16a's routes recorder; §85 to §93 are other recorders' and "
           "stories'); this re-runs their rows beside Story 7.29's. Ghost 6.58.0's npm "
           f"tarball (`{GHOST_TARBALL}`) is read, never installed, for Casper and Source.", '',
           '**Why.** Story 7.3\'s compiler resolves every standard template through `designate`, `synthesize` and '
           '`pageTwoStack`, writes an archive\'s designed page 2 inside `{{#is "paged"}}`, wraps `{{{body}}}` in '
           '`<main id="site-main">`, puts FR-H2\'s `noindex` guard in `default.hbs`\'s head, and leaves out an untouched '
           '`error.hbs` the library cannot fill (Question 1, ruled option 1). It writes a designed paywall as '
           '`partials/content-cta.hbs` with no explicit `{{> "content-cta"}}`, on the strength of a source reading that '
           'corrects §15b. Story 7.4\'s ships the pairing\'s pool woff2 files in `assets/fonts/`, preloads the two roman '
           'faces and writes their `@font-face` rules in `default.hbs`\'s head through one `{{asset}}` address each, puts '
           'each family\'s licence at the root, and writes `screen.css` as the token block — AD-18\'s two `--gh-font-*` '
           'variables, then A4 #13\'s dark override on its hook — the canvas\'s base, and each design\'s sheet stripped to '
           'what its placed roots reach. Story 7.5\'s writes `assets/js/main.js` — `core` and each declared module with a '
           'file, `core` alone on the pilots, whose `nav-drawer` and `member-form` have no file yet and ship at rest — behind '
           'one `defer` tag in `default.hbs`\'s head after the stylesheet, and `README.md`\'s Scripts section. Story 7.6\'s '
           'wraps the sections of every template whose matrix row opens `{{#post}}` in `POST_ARTICLE` — '
           f'`{c["postArticle"]}` — and asks Ghost for WebP in every `srcset` candidate (`format="webp"`); since Story 7.12 '
           'every theme ships `locales/en.json`, so a `{{t}}` label prints its English where §75 printed its key. Story 7.7\'s gate, `gscanGate` '
           '(`@inflozo/theme-compiler/gate`), runs each Ghost major\'s own pinned gscan over a compiled theme and maps it '
           'through one table (AD-24); the runtime\'s escaper and the boundary comment write gscan\'s brace-free trigger '
           'words inert (AD-36), so the page word carried the four error words after its nonce and the layer word '
           '`currency_symbol`. '
           '`check-snapshots` holds the tree in CI; this is a real Ghost reading it. Gate — the product\'s own, `gscanGate` '
           '(gscan reads `.js` too, so `main.js` is checked; §74 and §75 said otherwise, and carry a dated correction), '
           f'with the scaffold (the stand-in `page.hbs`, Story 10.79\'s, for GS110; since Story 7.13 the compiler writes '
           f'`cards.css` itself, D12\'s two widths on tokens): {gline}.', '',
           f'**The tree uploaded** ({len(files)} files): ' + ', '.join(f'`{p}`' for p in templates)
           + f', `assets/css/cards.css`, `assets/css/screen.css`, `assets/js/main.js`, `README.md`, `package.json`, {len(fonts)} font files — ' + ', '.join(f'`{p}`' for p in fonts)
           + ' — the licences ' + ', '.join(f'`{p}`' for p in licences)
           + f', and {len(parts)} partials — ' + ', '.join(f'`{p}`' for p in parts)
           + ' — compiled; then the scaffold, `page.hbs`. `package.json` was handed '
           f'`{THEME["name"]}` · `{THEME["version"]}` · "{THEME["description"]}" and `posts_per_page` {rec["per_page"]} '
           f'(T1 publishes {rec["total"]} posts; the tag `{tag}` {tag_n} and the author `{author}` {author_n}, each the '
           'busiest of its kind).', '',
           "**The controls, each of which voids the run:** the layer word is in the uploaded templates and the hostile layer "
           "name in the uploaded `home.hbs`, so their absence from the pages is the comments' doing; the `noindex` meta is "
           "in the uploaded `default.hbs` and no `error.hbs` was uploaded; every page read was this run's theme (`/` by its "
           "page word, the others by the same `screen.css` asset hash); every page 2 read answered 200; under the site's "
           f"own theme (`{rec['previous']}`), its `package` carries no marker and no 750 width, and `w750` was redirected to "
           'the original; after activation, `w751` was redirected to the original; a font and a licence the theme does not '
           'carry answered 404, so each 200 read was the file\'s own; A17 #1\'s root carried no hook, so A4 #13\'s is '
           'the override\'s doing; `main.js` and its tag were in the uploaded tree, and a script the theme does not carry '
           'answered 404, so the 200 read at the tag\'s address was `main.js`\'s own; the uploaded `post.hbs` carried the '
           'article and every uploaded `srcset` candidate asked for WebP, no uploaded file wrote a generator meta or named '
           '`portal.min.js`, and `locales/en.json` and no other locale file was uploaded; the Content API said the gated post is not public and the other '
           'post is; `/` carried at least one `data-portal`; and `size/w751/format/webp/` was redirected to the original. '
           'For the paywall: the Content API says '
           'the post is not public, each read carried its own theme\'s marker, and the control theme rendered Ghost\'s own '
           'call to action. Story 7.7\'s: the uploaded templates carried each typed word\'s inert form and none raw, and the '
           'local gate gave the scaffolded tree an empty verdict on both checkers; for the three probes, the active theme read '
           'back after each was the site\'s own, the gate\'s raw report carried what each probe plants (the two `GS050`s, '
           '`GS005-TPL-ERR` fatal, `GS010-PJ-PARSE` with the cascade), and the active theme\'s custom settings read the same '
           'before and after the cascade probe. Every one held.', '',
           f'### (a) The compiled pilots — T1 `{rec["site"].replace("https://", "")}` ({rec["version"]}), locale `{rec["locale"]}`', '']
    out += table(rec['verdicts'])
    out += ['', '### (b) The paywall mechanism — two hand-written probe themes, signed out', '',
            f'Both carry `partials/content-cta.hbs` with this run\'s marker and invoke `content-cta` nowhere. `{PAYWALL}` '
            f'invokes one other partial from `default.hbs`; `{PAYWALL_CONTROL}` is the same theme with that line removed.', '']
    out += table(pay)
    g5 = {n: local[n]['5']['verdict'] for n in (GATE_PILOT, GATE_FATAL, GATE_CASCADE)}
    out += ['', "### (c) Ghost 6's own checker against the gate — three probe uploads, none activated", '',
            f'`{GATE_PILOT}` is the compiled pilot theme with no scaffold; `{GATE_FATAL}` adds `{FATAL_FILE}` invoking '
            f'`{{{{> "no-such-partial"}}}}`; `{GATE_CASCADE}` adds `config.custom.{PROBE_SETTING}`, a two-option select whose '
            '`visibility` is `"true"`, read once in `default.hbs`. Each row compares T1\'s answer with `runGscan(files, 6)` and '
            '`gscanGate` on the same files. The Ghost 5 half is DW-326\'s; gscan 4.49.7 judged the same trees locally: '
            + '; '.join(f'`{n}` {"blocked" if v["blocked"] else "not blocked"} — {", ".join(f["code"] + (" " + f["rule"] if f.get("rule") else "") for f in v["errors"] + v["warnings"]) or "nothing"}' for n, v in g5.items())
            + '.', '']
    out += table(probes)
    out += ['', "### (d) The quality gate against Ghost's own pages — the pilots as T1 renders them", '',
            'axe-core, the version `QUALITY_RULES` follows, runs `QUALITY_RULES`\' own axe ids in jsdom over `/`, `/page/2/`, a '
            'post, the busiest tag and the busiest author, as Ghost served them under the compiled theme; each page\'s heading '
            'levels are compared with `readPages`\' alternatives for its template, consecutive repeats collapsed (a repeat\'s '
            'body, which the gate reads once, renders once per post).', '']
    out += table(qrows)
    out += ['', f'### (e) The probe — `{QUALITY_PROBE}`: the pilots, plus an `<h4>` and an `<a href="#"></a>` after A24 #1\'s '
            '`<h1>` in `post.hbs`', '']
    out += table(qprobe)
    out += ['', "### (f) The negative control — Ghost 6.58.0's own Casper and Source, through `tools/quality-gate.mjs`", '',
            'Paper\'s pack and an empty library (a theme Inflozo did not compile has none, so the required set is '
            '`REQUIRED_TEMPLATES`). Every finding is shown at its line in the theme\'s own source. Their stylesheets, through '
            'the root `stylelint.config.mjs` (FR-G8\'s floor), warned: '
            + '; '.join(f'{n} (`{t["sheet"]}`) ' + (', '.join(f'`{r}` ×{k}' for r, k in sorted(t['css'].items())) or 'nothing') for n, t in neg.items())
            + ' — recorded, never gated: Ghost\'s themes are not held to Inflozo\'s floor.', '']
    out += table(neg_rows)
    out += ['', f'### (g) Promoted settings — `{SETTINGS_THEME}`: the pilots with A4 #13\'s switch and choice, its Sub, A17 #1\'s '
            'Title, the accent and the controls fixture\'s picture promoted (Story 7.10)', '',
            'Four trees compiled under one name, each gated 0/0 on both pinned gscans before anything uploaded: `start` (each '
            'setting at the start the canvas holds), `restarted` (A4 #13\'s Headline size moved to Display on the canvas), '
            '`without_sub` (Sub no longer promoted) and `bare` (nothing promoted), deployed in that story\'s order; each change '
            f'made through `PUT /ghost/api/admin/custom_theme_settings/`, with the accent `{SETTINGS_ACCENT}` and the picture '
            '`/content/images/' + rec['picture'] + '`. The run began and ended by activating `bare`, so the probe\'s stored '
            'user settings were cleared before the theme was deleted (Ghost deletes a theme\'s files, never its settings); since '
            'Story 7.11 every tree also declares the three dark built-ins, which `bare` declares too, so they were put back to '
            'their starts instead.', '']
    out += table(promoted)
    out += ['', f'### (h) The three dark built-ins — `{BUILT_INS_THEME}`: the pilots with no user setting, compiled Light only and '
            'then Light + Dark (Story 7.11)', '',
            'Two trees, each gated 0/0 on both pinned gscans with an empty quality verdict before anything uploaded, their '
            '`default.hbs` byte-identical (no special case): Color scheme starts on Light and on Auto. Each change was made '
            f'through `PUT /ghost/api/admin/custom_theme_settings/` — Auto, Dark, the Dark accent color `{DARK_ACCENT}`, the '
            f'Dark logo `{dark_logo_url}` and Light — with the site\'s logo set to `{logo_url}` for the run through '
            '`PUT /ghost/api/admin/settings/` and restored after. Chromium (the repository\'s Playwright) read `/` as a '
            'visitor\'s browser does on a light and a dark device.', '']
    out += table(built_rows)
    out += ['', f'### (i) The locale files — `{LOCALES_THEME}`: the pilots compiled in German with two overrides, and three probes '
            'made from it (Story 7.12)', '',
            'Two trees compiled under one name, each gated 0/0 on both pinned gscans with an empty quality verdict before anything '
            'uploaded: German (`' + ', '.join(f'{k} = "{v}"' for k, v in lc['overrides'].items()) + '`; `en.json` and `de.json` '
            'with equal key sets) and Russian (Inter\'s whole faces beside Fraunces\' latin pair, §D.b — gated locally only). Three '
            f'probes were made from the German tree, never compiled: `valid` adds `{POST_ONLY_LINE}` to `post.hbs` with '
            f'"{lc["valid"][POST_ONLY]}" in its `de.json`; `broken_default` puts `Mehr {{` on `nav.more`, which A1 #1 prints in '
            f'`default.hbs`\'s header on every page; `broken_post` puts `{lc["valid"][POST_ONLY]} {{` on `{POST_ONLY}`, which only '
            'a post prints. The site\'s Publication Language was set through `PUT /ghost/api/admin/settings/` and put back.', '']
    out += table(loc_rows)
    out += ['', f'### (j) Designed cards — `{CARDS_THEME}`: the pilots with a designed callout, toggle and gallery (Story 7.13)', '',
            'One tree, gated 0/0 on both pinned gscans with an empty quality verdict before anything uploaded: `card_assets` '
            f'`{{"exclude": {json.dumps(cc["exclude"])}}}`, `cards.css` D12\'s two widths, then Ghost\'s own '
            + ' · '.join(f'`{n}.css`' for n in cc['exclude']) + ' under one header naming Ghost, then this theme\'s rules '
            f'(the record `{json.dumps(CARD_PROBE)}`), and `cards.js` Ghost\'s ' + ' · '.join(f'`{n}.js`' for n in cc['scripted'])
            + f'. Chromium (the repository\'s Playwright) read `{STYLE_GUIDE_PAGE}` — C.4\'s article as a Ghost page, a '
            'draft, `record-cards.py`\'s — through its preview link, which Ghost renders with the active theme\'s `page.hbs`; '
            'then again with every request for the theme\'s `cards.js` refused.', '']
    out += table(card_rows)
    out += ['', f'### (k) A Routes Manager template at its static route — `{ROUTE_THEME}` and its control `{ROUTE_CONTROL_THEME}` (Story 7.16b)', '',
            f'The pilots with `{ROUTE_FILE}` designed — A22 #1, its heading this run\'s ROUTE word — compiled with the route naming '
            'it, so the template is the ROUTE form (`matrixKey`\'s route row): its sections flat, with no `{{#post}}` and no '
            f'article. The control is the same tree with that one file hand-wrapped in the ENTRY form a membership page compiles '
            f'to — `{{{{#post}}}}` and `POST_ARTICLE` around the same `{rtc["invoke"]}`. Both gated 0/0 on both pinned gscans before '
            f'anything uploaded. T1\'s own `routes.yaml` gained one line, `{rtc["route_line"].strip()}`, spelled as `routesYaml` '
            'spells it.', '']
    out += table(route_rows)
    out += ['', f'### (l) A collection\'s and a channel\'s templates, listed — `{LIST_THEME}` (Story 7.16c)', '',
            f'The pilots with `{LIST_FILE}` holding A17 #1 (unflagged — the rule designated it) on the collection `{LIST_PATH}` '
            f'(Primary tag `{li["tag"]}`, which {len(li["owned"])} of T1\'s {li["total"]} published posts carry, `limit: 1`), '
            f'`{BARE_FILE}` holding A22 #1 alone on the channel `{CHANNEL_PATH}` (`{lt["channel"]}`, `limit: 1`), and `tag.hbs` with its '
            f'one feed hidden; `lists` was `{json.dumps(lt["lists"])}`, as `listsOf` gives it. Gated 0/0 on both pinned gscans before '
            f'anything uploaded, its guard `{lt["guard"]}`. The file T1 was given is `routesYaml`\'s own:', '', '```yaml',
            lt['yaml'].rstrip('\n'), '```', '']
    out += table(list_rows)
    out += pictures_section(pc, pic_rows, seen, store_rows, store_limit, rules)
    cards_line = ("its `cards.min.css` hash equals the site theme's, whose `card_assets` is `true`" if rec['site_cards'] is True else
                  f"the cards hash was not compared: the site theme's `card_assets` is `{rec['site_cards']!r}`, not `true`")
    out += ['', '### What it means', '',
            '- **The owner\'s pictures travel inside the theme, and a browser picks by width.** T1 served every `src` and `srcset` '
            'file at its `{{asset}}` address byte for byte as bundled, a candidate for a file the theme does not carry answered 404, '
            'and Chromium at ' + ' and '.join(f'{w} px' for w in PICKED) + ' (DPR 1, `sizes="100vw"`) took the ' + ' and '.join(f'{w}w' for w in PICKED)
            + ' files — no address to Inflozo and no `image_sizes` candidate (FR-J3, FR-J5, AD-12). The compile copied bytes and '
            'decoded none.',
            f'- **A theme at the budget fits every ceiling on its path.** A theme whose zip is exactly `THEME_BUDGET.zip` '
            f'({len(pc["largest"])} B) was accepted by T1 and stored by `{STORE_BUCKET}`, and `themeBudget` judges one byte more '
            'over. ' + ruled_words(rules),
            '- **A collection\'s or a channel\'s template is a list page, and Ghost fills it as the canvas does.** The collection '
            'listed exactly its own `limit:` of the posts whose Primary tag it names, Home listed none of them under the index '
            'collection\'s inverse filter, and each had a page 2 that renders the same file. Ghost reads one filter two ways: '
            'a page LISTS by SQL, where `primary_tag:-x` means a primary tag that exists and is not x, and a router OWNS by '
            'in-memory NQL, where it also holds on a post with none — so a post with no primary tag is on no page at all once '
            'a collection filters by Primary tag, though its own address answers (DW-364, the canvas cuts the same way). A feed-less template\'s page 2 — the '
            'channel\'s — and a feed-less Tag page\'s carried `noindex` from ONE guard naming both contexts in a comma list, while '
            'the collection\'s, which has a feed, carried none: Ghost names a collection\'s or channel\'s page by its path without '
            'slashes, and `{{#is}}` reads the list as OR (F1, F2). The Content API answered the emitted index and relative-date '
            'filters with the posts they mean, and refused a malformed one.',
            '- **A Routes Manager template is the route form, and Ghost draws it there.** A static route with no `data:` hands '
            'its template a root with no `post`, so a section inside `{{#post}}` printed nothing at the route\'s address — the '
            'control — while the same section written flat drew at its root. The editor offers such a canvas only what a flat '
            'root can show (`@site`, `@config` and a get\'s rows), and the compiler writes it flat whether or not a route names it, '
            'so adding or removing a route later never strands a section (DW-126, F1).',
            '- **A designed card is the theme\'s, and only it.** Excluding the callout, the toggle and the gallery took '
            'them out of the stylesheet and the script bundle Ghost injects, while the cards no one designed stayed in both; '
            'the theme\'s `cards.css` and `cards.js` were served as compiled at their `{{asset}}` addresses, and on a real '
            'page the toggle opened, the gallery proportioned and the designed values took effect — the toggle\'s corner the '
            'pack\'s — from the theme\'s own files, since refusing `cards.js` alone stopped both. `cards.css` is linked '
            'before `screen.css`, both before `{{ghost_head}}`\'s bundle, so the theme\'s own rules come after Ghost\'s copy '
            'and a section\'s after both (AD-18). Both pinned gscans pass the tree: each rule an excluded card restores is '
            'answered by Ghost\'s own copy, and the names Ghost\'s CSS lacks by the theme\'s own lines.',
            '- **A theme speaks its project\'s language, under Ghost\'s own setting.** With the Publication Language `de`, Ghost '
            'read `locales/de.json` and printed the overrides; with `fr`, which no file names, it printed `en.json`\'s English — '
            'a file is read only by its exact name, and `en.json` is the fallback, so every theme ships it. A label Ghost\'s '
            'intl-messageformat 5.4.3 cannot parse errored exactly the pages that print it (the statuses are in the table), and '
            'both pinned gscans passed the file that carried it: Inflozo\'s own judge, `overrideRefusal`, at entry and again at '
            'compile, is what keeps such a value off a site (FR-Q8).',
            '- **Every theme carries the three dark built-ins, and each works the moment it is changed in Ghost.** A Light '
            'only site with Color scheme at its start was pinned Light; Color scheme set to Auto wrote no class and set to Dark pinned the page dark on '
            'a light device and a dark one alike; the Dark accent color reached the head and `--accent` in dark; and the '
            'Dark logo replaced Ghost\'s logo in dark while the picture drew Ghost\'s own in light — each on the next load, '
            'with no redeploy. Deployed again as Light + Dark, the site kept every value Ghost stored, so it stayed pinned '
            'Light (Question 2, which Story 7.18b\'s Pre-flight says).',
            '- **A promoted setting reaches Ghost\'s own Design panel and the page reads it.** Every key Inflozo declared was '
            'listed at the start the canvas holds; a switch, a choice, two texts, the accent and a picture each changed in Ghost '
            'and the page followed; a choice its condition hides drew its start while Ghost still stored the other value; and a '
            'text emptied in Ghost left the page. A redeploy with a new start kept every stored value, and a deploy that left a '
            'key out made Ghost forget it — promoted again, it came back at its start (Questions 1 and 2, as ruled).',
            '- **The quality gate reads a theme as Ghost renders it.** On the five pages read, axe-core found nothing the '
            'gate\'s empty verdict did not already say, and every page\'s heading levels were one of the gate\'s alternatives '
            'for its template. With a heading skip and a nameless link planted, axe-core on Ghost\'s own page and the gate on '
            'the files named exactly those two.',
            '- **Ghost\'s own themes pass gscan and fail this gate.** Casper and Source score 0/0 on their own Ghost\'s '
            'checker, and each fails at least one quality rule — every finding shown at its line in their source. That is '
            'the gap FR-J17 exists for: gscan certifies a Ghost theme, not a good one.',
            '- **A customer\'s words never trip Ghost\'s checker, and visitors read them as typed.** The four words gscan '
            'counts as errors with no brace at all were typed into A4 #13\'s eyebrow and `currency_symbol` into every layer '
            'name; the templates carried each with one character as its HTML code, the gate found nothing on either checker, '
            'and `/` read the eyebrow back exactly as typed.',
            '- **Ghost 6\'s own checker answers as the gate says.** On the same files, the errors on T1\'s theme record — or, '
            'for the fatal probe, in its 422 `ThemeValidationError` — carried the codes and `fatal` flags `runGscan` gave; a '
            'fatal result refused the theme and left nothing installed, while non-fatal errors installed it. T1 returned no '
            'warnings, as Ghost empties them in production, so the page switch the gate warns on is never Ghost\'s to show. '
            'The cascade probe reported every `package.json` rule broken on T1, and the gate said it as one sentence naming '
            f'`{PROBE_SETTING}`.',
            f'- **Each post\'s page sits in Ghost\'s article.** The gated post, signed out, and the newest public post '
            f'(`{rec["public"]}`) each carried one `<article>` around the page\'s sections, with the header outside, and its '
            'class was Ghost\'s `post_class` exactly as computed from the Content API\'s record — ending '
            f'` post-access-…` on the gated post (`{rec["gated"]}`) and with nothing after it on the public one. So a site '
            'owner\'s own CSS can style a members-only, featured or tagged post. Nothing in Ghost styles these classes itself.',
            '- **Ghost\'s helpers sit where Ghost expects them.** Every page\'s `<body>` carried Ghost\'s template class and '
            'never the bare `post`, and every `<head>` carried Ghost\'s generator meta and Portal\'s script once each — '
            '`{{ghost_head}}`\'s, since the theme writes neither.',
            f'- **Every `data-portal` on `/` opens a real Portal page** ({rec["portals"]} read, each matching `PORTAL_PAGE`).',
            '- **Pictures are offered as WebP.** The rendition every `srcset` candidate asks for was served at its own path '
            'as `image/webp`, while a width no theme declares was redirected to the original; `src` keeps the picture\'s own '
            'format.',
            '- **Labels go through `{{t}}`, and `en.json` answers them.** A1 #1\'s More label printed the English from the '
            'shipped `en.json`, where §75 printed `nav.more`. No visitor sees this yet: nothing deploys before Story 7.18a.',
            '- **The theme\'s script reaches the page as built.** `/`\'s head carried `main.js`\'s tag once, `defer`, in the '
            'form `{{asset}}` resolves to, and its address answered with a JavaScript type and the compiled bytes — so '
            '`core` loads on every page without holding it up.',
            '- **The theme carries its own fonts, and Ghost serves them as built.** Each font address in the page\'s own '
            '`<style>` answered `font/woff2` with the bytes `pool.json` records, and each preload `href` was, verbatim, one '
            'face\'s `src` — one `{{asset}}` address, so the preload is the fetch. No visitor\'s browser asks a font host.',
            '- **The licences travel with the fonts**, served at the root as compiled.',
            '- **`screen.css` is served as compiled**, byte for byte: AD-18\'s two Ghost font variables (so a font picked '
            'in Ghost Admin wins, and GS051 is answered with no scaffold), the canvas\'s base, and A4 #13\'s dark rules on '
            'the hook its root carries — the key the editor hashes for Home\'s page 1.',
            '- **Every standard template ships.** An untouched Tag page compiled from its Synthesis Default and rendered its '
            'feed; a designed Tag page 2 rendered its own design inside `{{#is "paged"}}` while page 1 kept the default; '
            'an Author page whose one feed is hidden rendered its layout alone.',
            '- **FR-H2\'s guard is Ghost\'s to read.** The author\'s page 2 carried `noindex` in its `<head>` and its '
            'page 1 did not; the tag\'s page 2, which has a feed, carried none. Ghost\'s own canonical on that page 2 is '
            'the page\'s own URL, so a theme canonical "to page 1" would have been a second, contradicting one.',
            '- **`<main id="site-main">` wraps the page alone**, once on every page, with the header outside it — Story '
            '9.1a\'s skip link lands there.',
            '- **A missing `error.hbs` is Ghost\'s own error page**, served with a 404 and none of the theme\'s styles '
            '(Question 1, until Epic 10 brings an error design).',
            "- **The paywall partial wins whenever a template invokes any partial**, with no explicit `{{> \"content-cta\"}}`; "
            "with no partial invoked, Ghost's own call to action shows. §15b's library rule is corrected (its dated note).",
            f'- **Stories 7.1\'s and 7.2\'s rows still hold** on the larger tree: user text inert, comments shipped to no '
            f'visitor, `package.json` read whole, and {cards_line}.',
            "- **What this does NOT say.** The scaffold is Story 10.79's, nothing here deployed "
            "through Inflozo's own path (Story 7.18a), no paywall was compiled (no paywall design exists until Story "
            "10.107), and Ghost 5's half is DW-326's, at Story 15.7 (R-238: T3 retired) — Ghost 5's prefix glob, which "
            "makes `header` drop `header_v2` too, is read in source, and a Ghost 5 site with all four scripted cards "
            "designed linking a `cards.min.js` it never wrote is recorded for that pass. The cards were read on a draft "
            "page's preview through the stand-in `page.hbs`: no pilot prints a post's body before A25. What "
            "`main.js` does in a browser is `core.test.mjs`'s and §42's, not a page read here. Ghost's post labels sit on "
            "each post's own page only, never on a card in a list (Story 7.6's Question 1, ruled option 1), so no list was "
            "read for them; gscan's deprecation rules are the local gate's, not a page read. Two shapes the compiler "
            "writes were not rendered here (Story 7.3's review, 2026-10-08): the compiled `page.hbs` (the stand-in was "
            "uploaded; Story 10.79's run renders the compiler's own), and the `index` context — §84's guard carries `tag`, "
            "`author` and a channel's context, rendered on their page 2s, while `index` rests on `helpers/is.js` read in "
            "source (Home's page 2 has a feed here). Ghost 5 names a collection's context by the same rule "
            "(`CollectionRouter.js`), read in source, not rendered (DW-326). Story 7.4's dark rule was read as "
            "served, never drawn: which mode a visitor sees is the token block's, held in Chromium by the keyboard gate "
            "(`mode.spec.mjs`), and the strip's soundness is CI's (`cssFailures`), not a page read. Story 7.29's unpacked total is "
            "Ghost's source, never probed (it would write about 4 GiB to T1 first), and nginx's 413 shows only that one byte past "
            "1 GiB is refused; no picture was uploaded through Inflozo (Epic 8), so the probe's row is planted to Story 8.1's "
            "contract; Ghost(Pro)'s theme limit is DW-421's, at Story 15.7.", '']
    return '\n'.join(out)


def write_section(text):
    """Replace an earlier section SECTION written by this command IN PLACE, or append — a re-run re-records rather than leaving two,
    and never moves the section past a later one."""
    body = open(MEASUREMENTS, encoding='utf8').read().rstrip('\n')
    at = body.find(f'\n## {SECTION}. ')
    head, tail = (body, '') if at == -1 else (body[:at], body[at + 1:].partition('\n## ')[2])
    with open(MEASUREMENTS, 'w', encoding='utf8') as f:
        f.write(head.rstrip('\n') + '\n\n' + text.rstrip('\n') + '\n' + (f'\n## {tail}\n' if tail else ''))


if __name__ == '__main__':
    if sys.argv[1:]:
        print(__doc__)   # a recorder that ran on `--help` would upload to T1; the docstring is the help
        sys.exit(0)
    nonce = secrets.token_hex(8)
    if os.environ.get('LOCAL_ONLY') == '1':
        # Story 7.29: §94's LOCAL half alone — no T1 read (so posts_per_page is compilePilots' own default, CI's), no store, no
        # key read, nothing written to disk but temporary files; the only network is the pinned Ghost tarball from npm
        try:
            pc = pictures_local(nonce, 12)
        except (Void, RuntimeError, urllib.error.URLError, OSError, KeyError, subprocess.SubprocessError, ValueError) as err:
            print(f'\n  ** LOCAL HALF VOID. {type(err).__name__}: {err}')
            sys.exit(1)
        print(f'\n    §94 local half: {len(pc["rows"])} row(s) held, 0 failed; the picture zip {len(pc["zip"])} B, the largest '
              f'{len(pc["largest"])} B (THEME_BUDGET.zip {pc["budget"]["zip"]} B), the per-entry probe {len(pc["entry_zip"])} B. '
              'Nothing uploaded, nothing written.')
        sys.exit(0)
    env = shim.load_env()
    try:
        g = shim.Ghost(env['GHOST6_URL'], env['GHOST6_STAFF_ACCESS_TOKEN'], '6', env['GHOST6_CONTENT_API_KEY'])
        st, listed = g.content('posts/?limit=1&fields=id')
        total = (((listed or {}).get('meta') or {}).get('pagination') or {}).get('total') or 0
        if st != 200 or total < 2:
            raise Void(f'T1 publishes {total} post(s) (HTTP {st}) — a /page/2/ needs at least two')
        # Story 7.29's Dev (2026-12-01): T1 was found invite-only, so A22 #1's form and A1 #1's ask (`@site.allow_self_signup`)
        # rendered nothing and §70's hostile-text and data-portal CONTROL rows voided the run. Every record assumes "Anyone can
        # sign up" (the owner set it back that day); say so plainly instead of failing a control. Read only.
        if shim.staff_setting(g, 'members_signup_access') != 'all':
            raise Void("T1's Subscription access is not \"Anyone can sign up\" (members_signup_access != 'all'), so every sign-up ask "
                       'hides itself and the sign-up rows read nothing — ask the owner to set it back (Settings → Membership)')
        arch = archives(g)
        # T1's published posts overflow it, and so do the busiest tag's and author's, so each has a page 2
        per_page = min(12, total - 1, arch['tag'][1] - 1, arch['author'][1] - 1)
        # Story 7.16c: the collection's Primary tag and the channel's window, read from T1's posts (read only)
        li = list_inputs(g, per_page)
        c = compiled(nonce, per_page)
        files = scaffold(c)
        # Story 7.7: the scaffolded tree and the three probe trees through the product gate, before anything uploads
        trees = probe_trees(c)
        # Story 7.10: the promoted trees, compiled and gated with the rest, before anything uploads
        sc = settings_compiled(nonce, per_page)
        # Story 7.11: the Light only and Light + Dark trees with no user setting, the same way
        bi = built_ins_compiled(nonce, per_page)
        # Story 7.12: the German and Russian trees and the three locale probes, the same way
        lc = locales_compiled(nonce, per_page)
        # Story 7.13: the designed callout, toggle and gallery, the same way
        cc = cards_compiled(nonce, per_page)
        # Story 7.16b: a Routes Manager template, flat, and its entry-form control, the same way
        rtc = route_compiled(nonce, per_page)
        # Story 7.16c: a collection's and a channel's templates, listed, and a feed-less Tag page, the same way
        lt = list_compiled(nonce, per_page, li)
        # Story 7.29: §94's local half — the picture tree, the largest theme and the per-entry probes, every local row held
        pc = pictures_local(nonce, per_page)
        local = gated({'pilots': files, 'cards': cc['tree'], 'route': rtc['tree'], 'route-entry': rtc['control'], 'list': lt['tree'], **trees, **{f'settings-{n}': t for n, t in sc['trees'].items()},
                       **{f'built-ins-{n}': t for n, t in bi['trees'].items()},
                       **{f'locales-{n}': t for n, t in lc['trees'].items()}, **{f'locales-{n}': t for n, t in lc['probes'].items()}})
        gates = clean(local, 'pilots')
        for n in sc['trees']:
            clean(local, f'settings-{n}')
        for n in bi['trees']:
            clean(local, f'built-ins-{n}')
        for n in [*lc['trees'], 'valid']:
            clean(local, f'locales-{n}')
        clean(local, 'cards')
        clean(local, 'route')
        clean(local, 'route-entry')
        clean(local, 'list')
        # the Dark logo is a picture that is not the site's logo: a published post's own, never one this run uploads
        st, pics = g.content('posts/?limit=all&filter=feature_image:-null&fields=feature_image')
        # one Handlebars writes as it is: `&` and `=` reach the CSS as entities (compile.ts's stated ceiling) and would not load
        dark_logo_url = next((p['feature_image'] for p in (pics or {}).get('posts', []) if p.get('feature_image') and not re.search(r'[&=<>"\'`\s]', p['feature_image'])), None)
        if st != 200 or dark_logo_url is None:
            raise Void(f'T1 has no published post with a picture (HTTP {st}) — the Dark logo rows need a picture other than the logo')
        # Story 7.8: the quality gate over the same tree and the probe's, before anything uploads — a finding on the
        # pilots is a question for the owner (the spec's Ask First), never a result
        local_q = quality(trees={'pilots': files, QUALITY_PROBE: quality_probe_tree(files, nonce)})
        if said(local_q['trees']['pilots']['verdict']):
            raise Void(f'the quality gate names findings on the pilots ({said(local_q["trees"]["pilots"]["verdict"])}) — STOP AND ASK the owner')
        rec = record(g, contexts.zip_bytes(files), files, c, per_page, total, arch, nonce)
        pay = paywall(g, nonce)
        probes = gate_probes(g, trees, local)
        qrows = quality_rows(rec, local_q)
        qprobe = quality_probe(g, files, nonce, rec['post'], local_q)
        neg_rows, neg = negative_control()
        promoted = settings_phase(g, nonce, f'/content/images/{rec["picture"]}', sc)
        logo_url = f'{g.url}/content/images/{rec["picture"]}'
        if dark_logo_url == logo_url:
            raise Void('the Dark logo would be the site\'s own logo — the rows could not tell the two pictures apart')
        built_ins = built_ins_phase(g, bi, logo_url, dark_logo_url)
        locales = locales_phase(g, lc, rec['post'], local)
        cards = cards_phase(g, cc, local)
        routed = route_phase(g, rtc)
        listed = list_phase(g, lt, li, arch)
        # Story 7.29: the pictures on T1 and the limits there, then our store (production, R-82)
        pic_rows, seen = pictures_phase(g, pc)
        store_rows, store_limit = store_phase(env, pc['largest'], nonce)
    except (Void, RuntimeError, urllib.error.HTTPError, urllib.error.URLError, OSError, KeyError, subprocess.SubprocessError, ValueError) as err:
        detail = err.read()[:400].decode('utf8', 'replace') if isinstance(err, urllib.error.HTTPError) else ''
        print(f'\n  ** RUN VOID — nothing written. {type(err).__name__}: {err} {detail}')
        sys.exit(1)
    failed = [v for v in rec['verdicts'] + pay + probes + qrows + qprobe + neg_rows + promoted + built_ins + locales + cards + routed + listed
              + pc['rows'] + pic_rows + store_rows if not v[0]]
    if failed:
        print(f'\n  ** {len(failed)} row(s) did not hold — nothing written. STOP AND ASK: Ghost does not render the '
              'compiled theme as the compiler claims.')
        sys.exit(1)
    write_section(section(rec, gates, files, c, pay, probes, local, (qrows, qprobe, neg_rows, neg), promoted, (built_ins, logo_url, dark_logo_url), (locales, lc), (cards, cc), (routed, rtc), (listed, lt, li),
                          (pc, pic_rows, seen, store_rows, store_limit)))
    print(f'\n    MEASUREMENTS.md §{SECTION} written — every row held on T1, behind its controls.')
    sys.exit(0)
