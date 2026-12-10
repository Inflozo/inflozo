---
title: 'competitive research: Ghost site builders and what Inflozo could add'
type: 'competitive'
topic: 'Ghost site builders and what Inflozo could add'
decision: 'Which features and fixes should Inflozo add after launch to win Ghost publishers from the other builders?'
source: 'native run (bmad-deep-recon, Run mode, headless)'
status: complete
preset: 'deep'
validation: 'normal'
created: '2026-12-09'
updated: '2026-12-10'
claims_verified: 6
claims_unverified: 43
claims_disputed: 1
claims_total: 50
---

# competitive research: Ghost site builders and what Inflozo could add

**Decision this research serves:** Which features and fixes should Inflozo add after launch to win Ghost publishers from the other builders?

## Executive summary

**What the evidence says to do.** Compete on trust first and features second. Three other Ghost builders are live: Fantasma, Ectobuilder and PixelGlass. They are ahead on breadth and on AI. They are behind on what a publisher needs in order to feel safe paying: clear prices, support that answers, and a safe way onto the live site. In order:

1. **Be plain before any work starts** about what is free, what it costs to put a theme on Ghost, and whether this site can take a custom theme at all. Ghost's cheapest hosted plan cannot, and Ghost versions older than this year's security fixes should not [1][2].
2. **Answer support fast and in view, and show the product will still be here:** a public changelog, a named maker, a stated reply time.
3. **Add the four controls publishers ask every builder for:** a table of contents on posts, colour beyond one accent, font choice including self-hosted fonts, and control of the navigation menu [3][4][5].
4. **Then make the safety already built the headline** (backup, a check before publish, rollback), say "update without losing your changes" in those words, and open a bounded door for the customer's own AI assistant, which both visual rivals already offer free [6][7][8].

**The three findings that drive this.**

- **Rivals charge to take the theme out, refuse refunds, and surprise people.** Both visual builders are free to design in and paid to export or publish. A careful reviewer believed Ectobuilder was wholly free until she tried to export (verified by two forum users) [5]. Fantasma withdrew its free export in November 2026 [6]. All three refuse refunds [9][10][11].
- **The complaint that recurs is silence, not missing features.** The same buyer met unanswered messages from theme sellers, from Fantasma and from Ectobuilder, and decided to wait before paying [5][12]. One builder, Defalt, stopped ten weeks after selling a lifetime plan, and its site is gone (verified) [13]. Two of the three live rivals are one-person products [14][15].
- **No rival protects the live site, and Ghost's 2026 security record says that matters.** None describes a backup of the live theme or a check before publishing. Fantasma switches the new theme on at once and can replace a site's routes file [16][6]. Ghost published two advisories this year about themes that can run code on the server [17][18]. The rivals' side of this comes from their own pages and was not independently checked.

**The biggest caveat.** Almost all of this comes from one small community and from the rivals' own pages. Of the fifty load-bearing claims in the ledger, six are verified, meaning an independent source or this run's own signed-in look agreed. The publisher voice is Ghost's forum only (Reddit could not be read), and the same handful of people appear in every thread. Nobody there asked for safer publishing, so safety is a difference that has to be explained, not a demand already waiting [5]. PixelGlass could not be examined signed in, so which Ghost key it asks for is unknown [19]. Read the ranking as direction, not measurement, and re-check the rivals' prices in January 2027: both visual builders changed theirs in the last two months.

## D1. The Ghost builders

Three builders are live: Fantasma, Ectobuilder and PixelGlass. One is dead (Defalt) and one was never released. How to read the confidence words: **verified** means an independent source or this run's own signed-in walk agreed; **vendor only** means the claim was read on the maker's own pages and nowhere else (medium confidence, unverified); **low** is flagged where it applies. Two Ghost keys recur below: an *Admin API key* belongs to an integration the publisher creates and can do a fixed list of things; a *Staff access token* belongs to one staff member and can do whatever that person can (detail in D2).

### Fantasma (fantasma.io, by Priority Vision)

**Who it is for.** A visual builder of Ghost themes for people who do not write template code; it also speaks to freelancers and agencies doing client work [20]. The maker, Priority Vision, sells premium Ghost themes and says a small team builds it; no team size, founder name or funding is stated [3][21].

**Price and where it moved.** Free keeps 3 active projects and the whole builder, including a preview with the site's own Ghost content and AI agents; Pro is $19 a month or $99 a year for 50 projects and unlimited sites, and is what unlocks the ZIP download, publishing to Ghost and restoring a version [20][9]. The 3-project cap was seen on screen in this run's walk (verified) [22]; the prices are vendor only. At version 2.0 (2026-11-11) the monthly price was cut from $29 to $19, and the ZIP download, free in version 1, moved behind Pro [6]. No refunds [9]. When Pro lapses, installed themes keep running and projects stay editable [9].

**How you edit.** One pan-and-zoom board shows every template of the theme side by side as a live render [6][22]. The model is three levels deep (template, section, block), with nested groups up to ten deep and no free-form placement [6][22]. Values can be set per screen size and blocks hidden by screen [6].

**Library and style.** The home page claims 173 patterns in 20 categories [20]; the walk counted 21 categories adding up to roughly 180 [22]. Style is a raw design-token editor (fonts, colours, gradients, shadows, corners, spacing, motion) with a custom-CSS field, custom scripts, uploaded fonts, and a "used by" list showing where each block or preset is used [6][22]. Dark mode follows the reader's system setting or is set per section [20].

**How it reaches Ghost, and the key it asks for.** One box takes either an Admin API key or a Staff access token; the docs recommend the staff token, and the walk saw the box promise to show what the pasted key can do [23][22]. With the staff token it publishes the theme, uploads `routes.yaml` and redirects, and reads content for the preview; with the Admin API key it publishes the theme only [23]. The docs say the token acts as that person across the whole site [23]. Publishing uploads the theme and makes it the live one at once: no staging step, no backup of the theme that was live, and no validation step is described [16]. With the staff token a publish replaces whatever `routes.yaml` the site already has [6]. It needs Ghost 6 or later [23]. All of this is vendor only. A release on 2026-11-27 fixed Ghost keys being visible to AI agent chats (medium) [24].

**Ghost features covered.** Sign-up and sign-in forms, a paywall block, rules that limit content by member status or tier, buttons that open Ghost's Portal, a tier pricing section, native comments as a fixed section, and a preview as visitor, free member or paid member [6][22]. Beyond the theme: redirects, `robots.txt` with an AI-crawler block, cookie banners, analytics starters and site switches such as lightbox and code highlighting [20][22].

**AI.** No built-in generator. It exposes the project to the user's own AI agent over MCP (Model Context Protocol, the standard that lets an assistant such as Claude drive a tool), with separate Build and Publish permissions, instruction files the agent reads first, and no per-use charge stated [6][22].

**Versions and rollback.** Autosaved and named versions of the project, restore on Pro only [20]. The History screen lists autosaves; nothing on it concerns the theme previously live on Ghost [22]. The only live-site rollback described is re-activating an older theme in Ghost's own list [16].

**Importing a theme.** Not possible, and edits made to an exported ZIP never come back into the builder; the maker has said so twice [3][4].

**Lock-in.** The output is a standard Ghost theme that runs without Fantasma [20]; the product shows Ghost's file names and a theme version number to the user [22].

**Accessibility and speed.** No accessibility claim appears on any page read. On speed, the maker said in January 2026 that exported themes had not been tested; nothing has been published since [4].

**Docs, support, cadence.** Roughly 105 help articles (the digest's own sum, medium) [25]; chat, a contact form and a vote board [9][22]. Nineteen dated releases from 2025-12-18 to 2026-12-07, five of them in the 26 days after 2.0, following a nine-week gap [24]. Version 2.0 was a forced one-way migration with listed losses [6]. In February 2026 the maker said active use was lower than hoped [4].

**What its users say.** They ask to import a theme they have already modified [3]; they met weeks of silence on a bug report before 2.0 [3]; they find the results look like Ghost's Source theme [3]; two of the users who answered the maker's question about the canvas did not want it, and it shipped as the only surface [3]. Table of contents was the most requested feature by the maker's own account; others are a second accent colour, custom and self-hosted fonts, dropdown and sticky navigation, carousels, landing pages with no header or footer, an editable 404 page and complete page sets (home, membership, newsletter, pricing) [3][4]. Nobody has replied in public to the ZIP paywall in the four weeks since (medium) [3]. Most of the praise comes from one account [3].

### Ectobuilder (ectobuilder.com, by one founder in Poland)

**Who it is for.** An AI-assisted visual theme editor for newsletter writers, businesses, and freelancers or agencies [26]. Its gallery of 19 ready-made themes, seen in the walk, is mostly small-business sites (coach, dentist, florist, restaurant), with only a few publishing shapes [7]. The operator is a single named sole trader, and he answers every forum post himself [14][5].

**Price and where it moved.** Free: build, preview and AI building, up to 3 themes, no publishing. Pro: $79 a year for publishing to 3 Ghost sites and the zip download. Studio: $199 a year for unlimited sites. Yearly billing only [26][10]. Free-to-build, pay-to-take-it-out and the $79 figure are verified by two users on the Ghost forum; the 3-theme cap was seen in the walk; $199 and yearly-only are vendor only [5][7]. The model changed on 2026-10-10 to "free to build, pay yearly to publish", and on 2026-10-25 the money-back guarantee was removed [27]. No refund unless a fault on Ectobuilder's side stops a theme working [10]. After cancelling, live themes keep working but the account can no longer download or deploy [14]. One contradiction: the home page's question-and-answer section, as relayed, says any plan can download a zip, while its plan table, its terms and a user's correction all say paid plans only; the more specific sources win [26][14][5].

**How you edit.** Click-to-edit on the page; sections are a stack reordered by dragging, elements inside a section can be reordered, and nothing indicates free-form layout [26][27]. Responsive control is phone-only settings and automatic phone layouts [27]. This run's walk did not open the editor.

**Library and style.** Its own pages disagree on size: "400+" sections on the home page, "nearly 300" on the features page [26][28]. Many sections are credited as adapted from open-source component kits (medium) [26]. Style controls are theme-wide colours, fonts, spacing, corners and shadows, plus custom fonts, custom CSS and head or footer code [27]. Dark mode is a visitor switch with the dark palette derived automatically from the brand colour; it shipped on 2026-10-13 and needed "fixes across many sections" eleven days later [27][28].

**How it reaches Ghost, and the key it asks for.** An Admin API key from a custom integration, plus an optional Staff Access Token of an Administrator for Ghost's own settings: the navigation menu, accent colour, icon, logo and cover (vendor only; no independent source) [27][29]. It says keys are encrypted and never reach the browser; that is self-reported and unaudited, and encryption at rest arrived on 2026-10-23, about six months after the first release that could deploy (medium) [27][29]. Deploy also creates Ghost pages for custom templates and edits the menu [27]. It does not deploy `routes.yaml`: a panel warns when the file has not been uploaded by hand [27]. Themes are "validated against Ghost's theme validator" since May 2026, with no result published [27]. No page states which Ghost versions are supported [10]. It says plainly that Ghost(Pro) Starter users can build but cannot go live [10].

**Ghost features covered.** Seven page types and visual custom templates, with up to 20 settings exposed in Ghost Admin for a client to change [26][28]. Pricing sections can read Ghost's tiers [28]. The Newsletter theme previewed in the walk ships Plans, Welcome and 404 templates and shows search, subscribe, sign-in, a paid-post lock mark and recommendations in place [7]. No paywall design, Portal styling or member-account pages are mentioned on any page read (medium, absence) [27]. Extras reach well past design: translation into 40 languages, cookie consent, a site audit with AI fixes, a speed test, and a beta public API [26][27].

**AI.** An MCP connector with "30+" tools lets Claude, ChatGPT or Gemini build a theme, write Ghost posts and deploy [30]. The connector exists (verified by a user's remark), and the walk saw it offered on a Free-plan account for building and editing (verified first-hand) [5][7]. The terms say a connected assistant acts with the account's full permissions; no in-product approval step is described [30][14]. Built-in AI is metered by "allowances" whose size is not published [14].

**Versions and rollback.** Version history with restore, undo after delete, and an undo for the Ghost menu; no backup of the theme previously live on the site is described [27].

**Importing a theme.** Not offered on any page read (medium, absence) [27].

**Accessibility and speed.** No conformance level is claimed; the work listed is incidental (alt text, heading levels, focus states) [27]. The only speed number is a screenshot of a score with no method (low) [28].

**Docs, support, cadence.** No docs site; help is blog guides and an in-app contact form, with no chat seen [7]. Releases were near-daily from 2026-10-07 to 2026-11-16, then nothing listed up to 2026-12-09 [27]. The maker answered one user's list of faults with a matching release a day later (medium, our inference across two sources) [27][5].

**What its users say.** Two days after launch a user could find no way to contact support; a prospective buyer's email went about two weeks without reply and she chose to wait before paying [5]. A careful reviewer believed everything was free until export [5]. Her list of faults was about rigidity: a navigation bar that could not be rearranged, no way to add an element inside a section, mobile-menu bugs, headers tied to the blog template [5]. On the thread for the maker's free browser extension, the first questions were about where the Ghost keys are kept [31]. The launch thread drew about four distinct people in a month (medium) [5].

### PixelGlass (pixelglass.co, by one former Ghost engineer)

No signed-in walk was possible (the sign-in met a captcha, which this run never bypasses), so everything here is from public pages [19]. Nothing in this subsection has an independent source: all of it is vendor only unless a forum user is named.

**What it is now.** The home page sells a hosted publishing platform of its own (site, newsletters, community, paid memberships), priced by email volume from $9 a month with a 14-day trial; Ghost appears only as a link to a page called "Theme agent for Ghost" [32][33]. On 2026-12-09 the founder published a "PixelGlass vs Ghost" comparison that does not mention his Ghost product [34]. "Competes with Ghost" is this run's reading of those two facts, not a phrase PixelGlass uses, and the theme-agent page still calls its output a standard Ghost theme. The legal pages were rewritten around the platform in late October 2026, which dates the change of focus to between August and October (medium, inferred from dates) [11][35].

**The Ghost product.** A chat: the user describes the theme, the AI writes a whole Ghost theme, and a live preview and a code view sit beside the conversation. There is no canvas, no drag and drop and no form controls [36]. No section count, category list or style panel is published [36].

**Price.** Prepaid credit packs: $49.99 for 110, $99.99 for 240, $199.99 for 520 [36]. Spend is metered per message by how much work the AI does, and the page gives no credit figure for a finished theme, so a buyer cannot know the cost in advance [36]. In July 2026 a forum user caught the pricing page saying a full theme takes about 100 credits in one place and 18 in another; the founder changed the page that day and no figure is shown now [36][37]. The cost of a finished theme has become less knowable over time. Payments are non-refundable; the terms do not mention Ghost credits at all [11].

**How it reaches Ghost, and the key it asks for.** Download and upload by hand, or a one-click push over Ghost's Admin API [36]. No public page says which Ghost credential the connect step asks for or how it is stored: the product page (read twice), the terms and the privacy policy are all silent [36][11][35].

**Everything else is unstated.** The Ghost product's page says nothing about members, Portal, paywalls, search, comments, translations, `routes.yaml`, dark mode, supported Ghost versions, validation, version history, rollback, importing a theme, accessibility or speed [36]. Saved themes can be reopened; that is all it says about history [36]. Which AI model it uses is not named, including in the privacy policy [35]. The site's own index lists about sixty guides for the platform and exactly one page for the Ghost product, with no changelog anywhere [38].

**Who builds it.** One named person, who says he was a product engineer at Ghost from 2022 to 2025 (medium, self-reported on two of his own pages) [34][15]. No team, funding or user count is published.

**What users said.** The July 2026 relaunch thread drew two outside commenters. One argued a blank prompt produces "an average of all Ghost themes" and suits designers, not ordinary publishers, and asked for guided questions instead; the other asked for screenshots as references, which the founder said had shipped [37]. The August showcase post got no reply [39]. A theme seller wrote in November that even with AI builders available most publishers still prefer a ready-made theme (medium) [40].

**Worth noting from its platform side** (not shown to apply to Ghost themes): every theme change is kept as a restorable version, a theme can be previewed before it goes live, every AI write is logged under a person's name, and no agent tool can send email or set a price (medium; index descriptions and the founder's post) [34][38].

### Defalt (dead) and the builder that never shipped

**Defalt** was a browser-based visual editor for Ghost's Source theme, announced on 2025-10-31 (UTC): drag sections into order, switch them on and off, export a ZIP [13]. It never asked for a key that can write to a Ghost site; its only connection read content for the preview (medium) [13][41]. Its maker made it open source on 2025-12-04, giving as his reason that a tool touching users' sites should be transparent, and the same day required sign-up and put paid sections and export behind $9 a month or $69 for life [13]. He announced on 2026-02-16 that active development was stopping, about ten weeks after selling a lifetime plan [13]. Its domain did not resolve on 2026-12-09 (verified first-hand by the verification pass, with a control lookup). The stop date is the maker's own post on page 2 of the thread, read by two of this run's assistants; the verification pass read page 1 only and could not confirm it, so it stays primary-only. The code remains on GitHub with 3 stars, 1 fork and no releases [41].

What its short life showed: users asked on day one for an editor that works on any theme they already have; its way of placing content by tagging Ghost pages confused them; one user named the job as safe edits for "people who already like their theme"; and another said he would trust Fantasma more because it came from an established theme maker [13]. Fantasma's maker wrote in the Defalt thread that he was prototyping a near-identical builder, and opened his beta five weeks later [13].

**A page builder inside the Ghost editor** (shown 2025-02-07, stale) wrote its output into one HTML card of a Ghost page. It was never released; its maker said paid client work came first [42].

**Bloxear (formerly GhostBlocks)** was announced on 2025-07-02 as a drag-and-drop builder whose layouts Ghost would render with no theme upload. It never explained how, published no price, postponed its launch in December 2025, and a user wrote on 2026-09-01 that it "seems this fizzled out" with no reply from the maker [43].

**No other live Ghost builder was found.** Five searches (the forum, GitHub, AI tools, theme shops, Product Hunt) surfaced only the three live builders above, the dead and stalled ones, one repository that now returns "not found", and two unread names (Calligraphy, Ghost Spirit) that remain unverified (medium) [43].

### The substitutes: what publishers use when they use no builder

**Ghost's own settings.** A theme may expose at most 20 custom settings of five simple types in Ghost Admin; that is the ceiling on how far any bought theme can be changed without code [44]. Renaming a setting's key in a new theme version loses the publisher's saved value, a constraint on any builder that regenerates themes [44].

**Ghost's "Edit code".** Since 2026-05-14 Ghost Admin can edit the live theme's code in the browser (verified; see D2) [45]. The entry mentions no preview, versioning or rollback [45].

**Premium themes.** The pains are documented by a rival who sells against them (one licence per site, support that lapses, layout changes that need template code, updates that overwrite customisations because Ghost has no child themes) and by buyers themselves (D3) [12][8][46].

**AI coding assistants.** Publishers with no coding knowledge are already building whole themes with Claude Code; one published four in June 2026 [47]. Opinion in the same thread is split: one user rated new themes "poor to medium results", another found AI better at "small, targeted changes" [47]. Nobody in that thread names a no-code builder: on this evidence the two groups are separate conversations (medium) [47].

### The three live builders side by side

"Not stated" means no page read says it; it is not proof of absence. Vendor-only cells are medium confidence unless marked.

| | Fantasma | Ectobuilder | PixelGlass (Ghost theme agent) |
|---|---|---|---|
| Aimed at | Non-coders; freelancers and agencies [20] | Newsletter writers, businesses, agencies; gallery is mostly small-business sites [26][7] | Founder says creators, agencies, enterprise; commenters say designers who cannot code [37] |
| Cheapest way to get a theme onto Ghost | $19 a month or $99 a year [9] | $79 a year (verified) [10][5] | $49.99 credit pack; cost per theme not published [36] |
| What is free | Whole builder, 3 projects (verified), no export or publish [9][22] | Whole editor and AI building, 3 themes (verified), no export or publish [10][7] | Looking around; no free generation shown [36] |
| Which way price moved | Monthly cut $29 to $19; free ZIP withdrawn, 2026-11 [6] | Free tier added 2026-10-10; money-back guarantee removed 2026-10-25 [27] | Per-theme credit estimate removed after a user challenged it [36][37] |
| Refunds | None [9] | None unless their fault stops a theme working [10] | None [11] |
| Editing model | Board of all templates; template, section, block; not free-form [6][22] | Click-to-edit; stacked sections; not free-form [26][27] | Chat with live preview and code view; no canvas [36] |
| Library | 173 patterns claimed; about 180 counted in the walk [20][22] | "400+" or "nearly 300" sections (its pages disagree); 19 ready themes seen [26][28][7] | No count published [36] |
| Style controls | Raw tokens, custom CSS, scripts, uploaded fonts, "used by" lists [6][22] | Theme-wide tokens, custom fonts, custom CSS, head and footer code [27] | Whatever the user asks for in chat [36] |
| Dark mode | Follows system, or palette per section [20] | Visitor switch; dark palette derived automatically; needed fixes [27][28] | Not stated [36] |
| Ghost credential | Admin API key or Staff access token; token recommended [23] | Admin API key; staff token optional for Ghost's settings [29] | Not stated anywhere public [36][11][35] |
| What publish does | Uploads and activates at once; no staging [16] | One-click deploy; also sets accent colour, creates pages, edits the menu [27] | One-click push or manual upload [36] |
| Backup of the theme that was live | None described [16] | None described [27] | Not stated [36] |
| `routes.yaml` | Uploaded with staff token, replacing the site's file; by hand with Admin key [23][6] | Never uploaded; a panel warns to do it by hand [27] | Not stated [36] |
| Validation before publish | None described [16] | "Validated against Ghost's validator"; no result shown [27] | Not stated [36] |
| Ghost versions | Ghost 6 or later [23] | Not stated [10] | Not stated [36] |
| Ghost(Pro) plan needed | Not stated [20] | Says Starter cannot go live; Publisher and above [10] | Not stated on the product page [36] |
| Members and paywall | Paywall block, tier rules, Portal buttons, preview as member [6][22] | Tier-linked pricing; Plans and Welcome templates in ready themes; no paywall design stated [28][7] | Subscribe calls to action only [36] |
| AI | Bring your own agent over MCP; Build and Publish permissions split [6] | MCP connector on Free (verified first-hand); built-in AI with unpublished allowances [14][7] | The product is the AI; model not named [35] |
| Versions and rollback | Project autosaves; restore is paid [20][22] | Version history with restore [27] | "Saved themes can be reopened" [36] |
| Import an existing theme | No (maker's statement) [3] | Not offered on any page read [27] | Not stated [36] |
| Output and lock-in | Standard theme; runs without it [20] | Standard theme; after cancelling, no download or deploy [14] | Standard theme the user owns [36] |
| Accessibility claim | None [20] | None; incidental fixes only [27] | None [38] |
| Speed evidence | None; "not tested" in 2026-01 [4] | A screenshot score, no method (low) [28] | None [38] |
| Docs and support | About 105 articles, chat, vote board [25][22] | Blog guides, contact form, no chat [7] | One page, founder's mailbox, no docs [36][38] |
| Release cadence | 19 releases in a year; five in 26 days after 2.0 [24] | Near-daily for six weeks, then silent from 2026-11-16 [27] | No changelog [38] |
| Who builds it | Priority Vision, "a small team" [21] | One founder [14] | One founder, ex-Ghost engineer (self-reported) [15] |
| What users complain about | No import, support silence, sameness, forced canvas [3] | Support silence, paywall surprise at export, rigid sections and navigation [5] | Unknowable cost, generic output, wrong audience for a prompt box [37] |


## D2. Ghost itself

Everything here is from Ghost's own pages, repository and security advisories unless marked. Those are the authoritative source for these facts, so confidence is high, but apart from the two items marked verified none was checked against an independent publisher.

### What Ghost 6 changed for a theme builder

**Must support.** Ghost 6.0 (2025-08-04) removed AMP and stopped serving files without an extension from the theme root [48]. It removed `?limit=all`: a request for more than 100 items now silently returns 100, so anything that lists content must paginate (that this covers a theme's own data helper is the digest's reading, medium) [48]. The theme changes that break an old theme came at Ghost 5.0, not 6.0 [48]. A theme's custom settings must follow fixed rules (at most 20, five types, stable keys), and an unknown type fails validation [44].

**Can now offer.** The 6.0 baseline includes native comments, native search, recommendations, an announcement bar, tips, and automatic translation of Ghost's own interface in 60+ languages [49]. Ghost's own heading and body font pickers sit outside the 20-setting cap and reach any theme that uses two named CSS variables [44]. Newer items: per-card web or email visibility (v6.79.0) and member custom fields (2026-11-10); whether a theme can read custom fields was not checked [50][51].

**Pace.** Ghost ships a minor release roughly weekly; the newest was v6.82.0 on 8 December 2026 [50]. Recent releases fix things on a builder's path: v6.77.0 fixed an "Unknown setting" error after a theme upload, and v6.81.0 fixed pages hanging on themes with recursive layouts [50].

**Ghost 5.** Ghost's version table gives Ghost 5 an end of life of January 2026 and says a version past that date "should be considered insecure" (primary only; the verification pass found no independent source) [52]. Consistent with it, none of roughly 45 advisories read from August to November 2026 lists a Ghost 5 fix, though most affect Ghost 5 (the pattern is high confidence; "Ghost 5 gets no fixes" is inferred, medium) [1].

**The validator.** The 6.0 announcement says Ghost's theme validator (gscan) was updated for 6.0; its current major version and recent rule changes could not be established [49].

### Security advisories that matter to a tool that uploads themes

CVE and GHSA numbers are the public identifiers of a security flaw; the GHSA one is GitHub's.

| Id | What it is | Published | Affected | Fixed in |
|---|---|---|---|---|
| CVE-2026-29053 / GHSA-cgc2-rcrh-qr5x | A crafted theme, once installed, runs code on the Ghost server | 2026-03-02 | up to 6.19.0 | 6.19.1 [17] |
| CVE-2026-26980 / GHSA-w52v-v783-gw97 | Anyone can read the database through the public Content API (critical) | 2026-02-16 | 3.24.0 to 6.19.0 | 6.19.1 [53] |
| CVE-2026-105677 / GHSA-jj74-hc2q-xrvm | An Administrator can run code through a theme's translation files | 2026-09-17 | 6.10.3 to before 6.64.0 | 6.64.0 [18] |
| CVE-2026-105676 / GHSA-m382-6jw4-fmp6 | An Administrator can read files outside the theme folder through the locale setting | 2026-09-17 | before 6.64.0 | 6.64.0 [1] |
| GHSA-6v8p-3jx9-8chr | Any visitor could read a theme's template files | 2026-08-13 | before 6.20.0 | 6.20.0 [1] |
| GHSA-299g-j426-ff48 | Certain text in a rendered page stops the whole site until restart | 2026-11-13 | before 6.77.0 | 6.77.0 [54] |
| GHSA-994c-84qf-j7q9 | Members-only text returned by the public Content API | 2026-11-13 | 5.109.0 to before 6.77.0 | 6.77.0 [55] |
| GHSA-q98w-jm4q-wch7 | Low-privilege staff could read API keys | 2026-08-12 | before 6.23.0 | 6.23.0 [1] |
| GHSA-jj85-wvj2-r86m | A staff token could get round post-editing limits | 2026-08-20 | before 6.58.0 | 6.58.0 [1] |
| GHSA-8jqq-qq46-c657 | An Administrator's staff token could create an unremovable Owner through an import | 2026-11-13 | before 6.76.0 | 6.76.0 [1] |

**Which CVE is which (corrections).** CVE-2026-22594 is not a theme or API flaw: it is a bypass of the staff two-factor check, fixed in 6.11.0 and in 5.130.6 (medium; three trackers agree, the advisory itself was not read) [56]. The malicious-theme code execution is CVE-2026-29053. Ghost's advisory for it does not name the template helper that third-party write-ups blame, so "code execution through a malicious theme" is high confidence and the helper attribution is medium [17]. The translation-file flaw is CVE-2026-105677; aggregators also showed CVE-2026-104418, which the primary source does not carry [18].

**What follows for a builder.**
- The floor that closes all of the above is 6.77.0; 6.19.1 closes the two worst [1].
- "A tool that uploads themes" is exactly the trust position the two code-execution advisories are about; Ghost's stated workaround is not to install themes from untrusted sources [17].
- The Content API advisory tells site owners to rotate their API keys after patching, so any key a third-party tool stored for a site that ran an affected version should be treated as possibly exposed (the second half is the digest's inference) [53].
- On unpatched Ghost, a theme that prints member-supplied data such as a member's name lets an ordinary member trigger the site-stopping flaw; Ghost's default themes do not print it [54].
- Image and SVG uploads were a repeated attack surface in autumn 2026 (medium; read from advisory titles only) [57].

### Ghost(Pro) plans and what a third-party tool needs

Ghost(Pro) Starter ($18 a month billed yearly) allows no custom themes, no custom integrations and no Admin API; all three start at Publisher ($29 a month billed yearly) (verified: Ghost's pricing page and a different publisher agree) [2][58]. So no builder can put a theme on a Starter site. Whether a Staff Access Token works on Starter where an integration key does not could not be found either way.

The Admin API has three ways in: an integration's Admin API key, a Staff Access Token that acts as that user, and a user login [59]. An integration key may upload and activate themes but reaches no settings; an Owner's or Administrator's staff token reaches the whole Admin API [59]. There is no OAuth or app-install flow: a tool gets in only by the publisher pasting a key (medium, absence on one page) [59]. Which credential may upload `routes.yaml`, and what happens to the previous file, was not established from Ghost's own pages; Fantasma's docs say an integration key cannot [16].

### Ghost's built-in customisation and its direction

**Today.** Without code a publisher can change brand settings, two fonts, navigation, and whatever the active theme declared in its 20 settings. Adding, removing or reordering sections is not possible (medium: the cap is documented, the rest is inferred from the five setting types) [44]. Since 2026-05-14 "Edit code" lets a publisher edit the live theme's code in the browser (verified); the entry names no plan tiers, so whether Starter gets it is not established [45].

**Direction.** The ten newest changelog entries (27 August to 8 December 2026) are all about members, payments and automation; none concerns site design, themes, a visual editor, AI or MCP [51]. That is weak evidence of intent (medium): older entries were not read. In ten builder and theme threads on Ghost's forum, no reply is identifiable as Ghost staff speaking for or against third-party builders (medium) [13]. A community member relays that Ghost has no child themes and none planned; Ghost did not say so in that thread (medium) [8]. An official MCP server exists only as community proposals, and one aggregator's claim of an official command-line tool with an MCP mode is contradicted by another secondary source (low, unresolved) [60].


## D3. What Ghost publishers say

All of this is from Ghost's own forum. Reddit refused the search tool, and Hacker News, X and Indie Hackers were not searched, so this is one community's voice. Quotes were relayed by a summarising reader and were not checked character by character. Statements are the users' own posts (high confidence for what was said); none was cross-checked against a second community, so each stays unverified as a measure of how common the view is.

**Who they are.** The people asking for a builder are mostly non-developers who already customise: a web designer with client sites, a designer who knows typography but does not code, an owner maintaining a heavily edited theme, a no-code expert new to Ghost (medium) [13]. Developers in the same threads advise and doubt; they do not buy [13]. The vocal audience is small and overlapping: the same two or three names appear in every builder thread, so thread counts overstate distinct demand (medium) [5]. No staffed publication appeared in any thread read.

**The jobs they name.** In rough order of how often they came up: colour control beyond one accent colour; font choice, including self-hosted fonts for European privacy law; a table of contents on posts; navigation control (dropdowns, sticky, spacing, mobile menu); a homepage built from blocks; landing pages with no header or footer; extra page templates (directory, resources, 404); carousels; multi-column card grids; and editing a theme they already have (medium; the digest's tally) [4][13]. Translating theme text, designing a membership or pricing page, and placing a newsletter sign-up did not come up as requests in the threads read (medium) [13]. One Fantasma user did say she would switch only for complete page sets including membership and pricing pages [3].

**What stops them.**
- *Theme updates wipe their changes.* A non-developer with a customised theme asked for a simple way to stay current: "I don't want to lose my existing customizations" (AmberJ) [8]. The community's answer was developer tooling: fork the theme, keep branches, merge on every release [8]. Another member said he had asked the same thing years before and "nobody seemed to have a solution" [8]. A Ghost developer noted in 2025 that many people simply skip theme updates (stale) [61].
- *Fear of breaking the live site.* One Ghost(Pro) owner edited a bought theme and its routes file, uploaded the zip, and reported his site down for nine hours: "This single incident has forced me to find a new host for my platform" [62]. The cause was never established and a Ghost developer doubted an invalid theme could do it, so this is one owner's account, not an established Ghost behaviour (medium) [62]. The advice he got was to run Ghost's validator and test on a local install first: tools a non-coder does not have [62].
- *Ghost's own settings stop short.* A newcomer could not find "any blocks that i can add to my main page" (stale, 2024) [63].
- *Silence from sellers.* See below.

**What they do instead.** Code Injection for visual changes, because it survives theme updates [8]. A bought theme edited by hand [62]. An AI assistant: verdicts range from "poor to medium results on new theme" to "works very well" for personal sites, and they reconcile on scope: AI produces a valid theme and fixes single problems, and falls down on visual design unless handed one [47]. A Ghost theme developer named the failure: "AI tends to try to write generic handlebars, not Ghost's dialect" (borderline stale, 2025-12) [64].

**What they say about the builders.** Detail is in D1. The pattern across all of them: the trust complaint is silence and abandonment, not credentials. "I get worried when builders do not get back to you or abandon their themes" (AmberJ) [5]. The same buyer met silence three times: from paid-theme sellers in 2025 (stale), from Fantasma in October 2026 and from Ectobuilder in November 2026 [3][5][12]. She is an undecided buyer who said she would watch before paying, not a customer who switched [5]. In no builder thread did a user question handing over an Admin API key or staff token; that is absence in a small sample, and custody was the first question on the thread for Ectobuilder's browser extension [5][31]. Users also weigh the maker: one trusted Fantasma over Defalt because its maker had a track record in Ghost themes [13]. Praise in a thread is not adoption: Fantasma's maker said use was lower than hoped, and PixelGlass's second thread drew no reply [4][39]. Two theme sellers said in November 2026 that most publishers still prefer a ready-made theme and that some want niche themes (medium) [40].

**Willingness to pay.** Evidence is thin. One user said of a table of contents: "I would definitely buy the PRO version if I could implement features" [4]. The prices users themselves named are $79 a year for Ectobuilder and about 100 credits for a PixelGlass theme [5][37]. No post was found in which a publisher names what they paid a freelancer; Ghost's experts directory shows minimum budgets from about $100 to $2,500 (low; a search summary) [65]. One blog owner asked whether AI could replace a paid theme because he had "no budget" (borderline stale) [64]. Review-site summaries repeat that deeper customisation needs coding skill (low; undated) [66].


## D4. Mainstream builders (light pass)

Five products were looked at for ideas only: Webflow, Framer, Wix Studio, Elementor and Beehiiv's website builder. Webflow's own site refused automated reading, so Webflow items rest on an agency write-up and search summaries of its help pages (medium at best). Each idea below carries a fit line against a builder that outputs a Ghost theme made of a strict stack of ready-made sections with named options. The fit lines are the research assistants' judgement, not evidence.

### Patterns seen in three or more of the five

| Pattern | Where | Fit |
|---|---|---|
| A built-in AI that makes or changes a page from a prompt | All five (Beehiiv at low confidence) [67][68][69] | Reduced: the prompt picks and orders ready-made sections, picks a style pack and writes first copy; it never writes layout or CSS |
| A door for the customer's own AI tool (MCP) | Webflow, Framer, Wix, Elementor [67][68][69] | Reduced: limited to the same named options the editor offers. Elementor makes each such change undoable as a revision (medium) [69] |
| Saved AI instructions applied to every project ("skills") | Framer, Wix, Elementor (planned) [67][68][69] | Reduced: one brand note per workspace that any AI helper obeys |
| A design system with restricted choices on top, instead of free styling | Webflow, Framer, Wix, Elementor [70][69] | Fits as is. It is the constrained builder's own model; the professional tools are moving toward it (medium) |
| Script-light interactive basics: carousel, accordion, popover | Webflow, Framer, Elementor [67][69][71] | Fits as is: each can be built with native browser features and no runtime service |

Across the pages read, no product launched anything in the last six months for accessibility checking, speed audits, version history or onboarding; recent release energy is almost wholly AI agents and MCP (absence on the pages read, not proof) [67][69].

### Other ideas that fit

- **The guided mode is where a free-form vendor went next.** Beehiiv, having acquired a free-form builder, now ships a simpler builder beside it that keeps a design inside a template's colours, fonts and options [72]. *Fit: validates the constrained model.*
- **A publisher's own shelf.** Save a configured section and reuse it on another page (Beehiiv's "Mine" tab) [73]. *Fits as is.*
- **The previous live design is kept as a draft to go back to** [73]. *Fits as is.*
- **Version history at three levels** (whole site, one page, the shared header and footer), a read-only look before restoring, and a restore that can itself be undone [74]. *Fits as is.*
- **Restoring first saves where you are**, and a restore point is made automatically every 50th auto-save (Webflow; medium) [75]. *Fits as is.*
- **"Deploy this version" beside each history entry**, with a permanent link per version to send for sign-off (Framer; medium) [76]. *Fits; the link only if the builder hosts the preview.*
- **A pre-publish check that sees inside every section.** Webflow's Audit panel flags missing image descriptions, vague link text and skipped headings, but by Webflow's own account cannot look inside components or check colour contrast (medium) [77]. *Fits as is and can be done better: a builder that owns every section can check inside them all and settle contrast once per style pack.*
- **Two lists before publish, "found for you" and "check by hand"** (Wix's Accessibility Wizard; medium) [78]. *Fits as is.* Elementor sells its checker as a separate metered plugin (medium) [79].
- **Default styles for every post-body element**, set once from the design system (Elementor) [69]. *Fits as is.*
- **Feed options** such as "every Nth post is a feature card" and "filter by tag" (Elementor) [69]. *Fits as is.*
- **Every breakpoint of a page shown side by side** (Webflow; medium) [70]. *Fits as is, as a view.*
- **Comments pinned to a section on a shareable preview, and a reviewer who can comment but not change** (Framer, Webflow; low to high) [67]. *Reduced form fits.*
- **Hand a project to a freelancer or agency and get it back** (Wix) [68]. *Reduced form fits.*
- **Say "no lock-in" aloud.** Wix now sells export of a project as standard code that can be hosted elsewhere [68]. *Already the nature of a builder whose output is a standard Ghost theme.*

**Beehiiv against Ghost.** On Beehiiv's free plan a publisher can lay out the home page and custom pages from ready-made sections, redesign post, tag and author pages, place sign-up forms and gates, switch template without losing the old design, and roll back [73][74]. A Ghost publisher can do none of these without a third-party builder or code (medium; an inference across Beehiiv's help pages and one Ghost docs page) [44].

### Safe publishing compared

"?" means could not find after a light search, not "does not have".

| | Version history and restore | Staging or preview before publish | Accessibility checker | Search-engine (SEO) or speed audit |
|---|---|---|---|---|
| Webflow | Has: backups; a restore is reversible [75] | Has: a staging address [80] | Has: Audit panel, blind inside components and to contrast [77] | SEO partly; speed ? [77] |
| Framer | Has: version history panel [81] | Has, only with a custom domain [76] | ? (its lesson says check by hand) [76] | ? |
| Wix Studio | ? | ? | Has: partial coverage, primary language only [78] | ? |
| Elementor | Has: a revision per save, per page [82] | ? (left to the host) | Has, as a separate metered plugin [79] | ? |
| Beehiiv | Has: three levels, all plans [74] | Preview has; separate staging ? [73] | ? (no help article) [73] | SEO settings has; audit ? |

No product was shown to have all four, and no built-in speed audit was evidenced anywhere. Compare D1: none of the three Ghost builders describes a backup of the live theme or a check before publish.

### Entry prices

| Product | Cheapest paid plan | Confidence |
|---|---|---|
| Framer | Basic $10 a month; staging and branching appear at Pro, $30 a month [83] | high |
| Beehiiv | The builder, including the AI one, is on the Free plan; Lite is $49 a month billed yearly [84] | high |
| Elementor | "From $60 a year", an introductory price [85] | medium |
| Webflow | About $15 a month billed yearly [86] | low (third-party comparison sites) |
| Wix Studio | $12 a month or $19 a month billed yearly [86] | low and **disputed**: two comparison sites disagree; Wix's own page was unreadable |

Beehiiv bundles its builder into the platform fee at no extra cost, so a Ghost builder's price is an extra on top of Ghost hosting where Beehiiv's is zero [84].


## Cross-dimension insights

These are what only the combination of dimensions shows.

1. **Safe publishing is the rivals' open flank, and nobody is asking for it yet.** No live Ghost builder describes a backup of the live theme, a staging step or a visible check before publish; Fantasma activates at once and can replace a site's routes file [16][6][27]. Mainstream builders all keep version history and most offer a preview or staging step [74][75][76]. Ghost's own 2026 record makes this matter: two advisories are about themes that run code on the server, and Ghost's advice is not to install untrusted themes [17][18]. Yet in no builder thread did a user raise it; the one recorded fear is a single owner's outage story [5][62]. So safety is a real difference that has to be shown and explained; it will not sell itself.

2. **The update problem is solved by any builder that regenerates the theme, and no builder says so.** Publishers lose their changes on every theme update, Ghost has no child themes, and the forum's only answer is Git [8]. A builder holds the design outside the theme, which removes the problem as long as the design is never lost and setting keys stay stable [44]. None of the three rivals uses the publisher's own words for this. The matching unmet job is the reverse direction: importing the theme a publisher already has, asked of Defalt on day one and of Fantasma twice, and refused each time [3][13].

3. **Buyers are asked to prepay, without refunds, to makers whose staying power they doubt.** All three rivals refuse refunds; one bills yearly only, one sells credits [9][10][11]. Two are one-person products and the third is a small team; one builder stopped ten weeks after selling a lifetime plan; one has turned to its own platform; one's changelog has been silent since 2026-11-16 [27][14][32][13]. The same buyer met silence three times and said she would wait [5][12]. Continuity and reachable support are competitive features here, not hygiene.

4. **The AI that fits this audience is guided and bounded, and it needs its own safety.** Prompt-driven AI and a door for the customer's own AI tool are standard in mainstream builders, and both live Ghost visual builders ship that door on their free plans [6][7][69]. But Ghost forum users say a blank prompt gives an average theme and ask for guided questions; theme sellers say most publishers still want something ready-made [37][40]. The door also carries risk the rivals have already shown: Fantasma exposed Ghost keys to agent chats for about two weeks, and Ectobuilder's connected assistant acts with the account's full permissions with no approval step described [24][30][14].

5. **A "can this site take a custom theme at all" check would prevent the surprise users already complain about.** Starter sites cannot take any custom theme (verified), Fantasma needs Ghost 6, and the advisories set a floor of 6.77.0 for a fully patched site [23][1][2]. Only Ectobuilder states the Starter limit up front [10]. The one recorded pricing complaint is of the same kind: finding out at export that getting the theme out costs money [5].

6. **The constrained model is endorsed by vendors and complained about by users, at different levels.** Beehiiv added a guided builder after buying a free-form one, and Webflow is adding restricted choices [70][72]. Fantasma's users resisted more freedom (the canvas) [3]. But Ectobuilder's reviewer listed exactly the limits a strict section model produces: no way to add an element inside a section, a navigation bar that cannot be rearranged [5]. The combination says where constraint is accepted (layout) and where it is not (navigation, colour beyond one accent, fonts, an extra element in a section).

7. **Published proof of quality is an empty position, with demand shown only for speed.** None of the three rivals publishes a validator result, an accessibility level or a measured speed figure [4][27][38]. Mainstream checkers exist but have stated blind spots, and none has a speed audit [77][78]. A Fantasma user asked about speed twice and got no measurement [4]. No user in the threads read asked about accessibility.

## Contrary evidence

The red-team pass was off for this run (validation normal), so no separate search for disconfirming evidence was made. The digests themselves hold the following counter-evidence.

- **Safety may not be a buying trigger.** No user in any builder thread questioned handing over a Ghost key or reported a site broken by a builder; the trust complaints are all about silence (absence in a small sample) [5]. The nine-hour outage is one account whose cause was never established and which a Ghost developer doubted [62].
- **The market may be small.** Fantasma's maker said use was lower than hoped; PixelGlass's second thread drew no reply; Ectobuilder's launch thread drew about four people; the same few names recur in every thread [4][5][39]. Theme sellers report that most publishers still prefer a ready-made theme and see no obvious change in buyers from AI tools [40].
- **The substitute is improving.** Non-coders are already building whole Ghost themes with AI coding assistants, and the more recent reports are the more positive ones [47].
- **Rigid sections are a recorded complaint**, not only a virtue (insight 6) [5].
- **Ghost could move.** "Nothing on site design in ten changelog entries" is weak evidence of intent, and Ghost did ship "Edit code" in May 2026 [45][51].
- **Ectobuilder's pace is hard to match:** near-daily releases for six weeks and a user's list answered in a day, with translation into 40 languages, a site audit and an AI door already shipped (vendor only) [27].
- **Some jobs a builder might assume were not asked for** in any thread read: designing a membership or pricing page, translating theme text, placing a sign-up form [13].
- **Claims this report could confirm only on the vendor's own page** (so medium, unverified): Fantasma's prices, credential and publish behaviour; Ectobuilder's credentials, $199 plan and yearly-only billing; PixelGlass's credit packs and its position (where "competes with Ghost" is this run's inference); Ghost 5's end-of-life date. Defalt's stop date is the maker's own post, which the verification pass could not reach.

## Recommendations

Each is bound to the decision: what a new Ghost builder should add or fix after launch to win publishers from the other builders. Must, Should and Could reflect the strength of the evidence, not preference. "Vendor only" and "users' own posts" both mean unverified by an independent source. These feed the PRD (differentiation), the brief (alternatives) and positioning.

### Must (verified, or several primary sources that agree)

1. **Say before any work starts what is free and what it costs to get a theme onto Ghost.** The one pricing complaint on record against a rival is a careful reviewer who believed everything was free until export; Fantasma withdrew a free export its loudest advocate had praised. *Basis: verified (two forum users, and the walk) for Ectobuilder [5][7]; vendor only for Fantasma's change [6].*
2. **Check the site's Ghost(Pro) plan and Ghost version at connect, and say plainly when a site cannot take the theme.** Starter cannot take custom themes; a fully patched site is 6.77.0 or later, and 6.19.1 closes the two worst flaws. *Basis: Starter limit verified [2]; version floors from Ghost's own advisories, high confidence, not independently checked [1]. Whether to support Ghost 5 at all rests on an end-of-life date that is primary only [52].*
3. **Answer every support message fast and visibly, and show staying power:** a public changelog, a named maker, a stated reply time. Silence is the complaint that recurs across theme sellers, Fantasma and Ectobuilder, and one builder died ten weeks after selling a lifetime plan. *Basis: users' own posts in three threads, read by two assistants [3][5][12]; Defalt's death verified first-hand [13].*
4. **Cover the four most-asked design controls: a table of contents on posts; colour beyond one accent; font choice including self-hosted fonts; and navigation control (dropdown, sticky, spacing, mobile menu).** Each was asked by two or more distinct users across two or more products, and a table of contents is the most requested feature by Fantasma's maker's own account. *Basis: users' own posts [3][4][5]; the voices are few and overlapping, so this shows what is asked, not how many ask.*

### Should (primary sources, single-publisher or absence-based)

5. **Make safe publishing the visible headline:** a backup of the live theme, a check before publish, one-press rollback, never replacing a site's routes file silently, and a plain sentence saying exactly what a publish will change. *Basis: the rivals' gap is vendor only and partly absence [16][6][27]; the risk is Ghost's own advisories [17][18]; demand is thin (one account, medium) [62]. Rests partly on absence of evidence.*
6. **Say "update without losing your customisations" in those words, and keep custom-setting keys stable across regenerated themes.** *Basis: users' own posts in one thread [8]; Ghost's docs [44].*
7. **Open a door for the customer's own AI tool, bounded to the editor's named options,** with building and publishing as separate permissions, every AI change one undoable version, and Ghost keys never visible to the agent. *Basis: Ectobuilder's connector verified first-hand on a Free account [7]; Fantasma's is vendor only [6]; mainstream pattern medium [69]; the risks are the rivals' own changelog and terms [24][14].*
8. **Offer a guided start: complete starting sites (home, membership, newsletter, pricing, 404) previewable template by template before committing,** and questions instead of a blank page. *Basis: users' own posts [3][37]; theme sellers (medium) [40]; Ectobuilder's preview seen in the walk [7].*
9. **Explain at the moment a key is pasted what it allows, ask for the least powerful key that does the job, and tell customers to rotate keys after a Ghost security fix.** *Basis: Fantasma's credential box seen in the walk [22]; Ghost's docs and advisory [53][59]; custody was users' first question on one thread [31].*
10. **Publish proof: the validator result, the supported Ghost versions, and a measured speed figure per release.** No rival publishes any; a user asked about speed twice. *Basis: absence across three vendors (medium) [4][27][38]. An accessibility statement has the same absence behind it but no recorded user demand.*

### Could (low confidence, single mainstream source, or demand without feasibility)

11. **A monthly price or a refund window.** All three rivals refuse refunds and one bills yearly only. *Basis: vendor only [9][10][11]; no user has complained about refunds as such.*
12. **A way in for a publisher's existing theme.** The most repeated request, and every maker has called it infeasible. *Basis: demand is users' own posts [3][13]; no evidence that any reduced form would satisfy it.*
13. **A check before publish that sees inside every section** and sorts findings into "found for you" and "check by hand". *Basis: search summaries of Webflow's and Wix's help pages (medium) [77][78].*
14. **History refinements from mainstream builders:** restore saves the current state first; "deploy this version" beside each entry; a shelf of the publisher's own saved sections. *Basis: Beehiiv's help centre (high) [73][74]; Webflow and Framer via search summaries (medium) [75][76].*
15. **A "used by" view for a shared style, and site switches such as lightbox and code highlighting.** *Basis: seen in the Fantasma walk [22]; no user demand recorded.*
16. **Starting sites for small businesses and niche publishers.** *Basis: Ectobuilder's gallery in the walk [7]; two theme sellers (medium) [40].*
17. **Translation of the theme's own strings.** *Basis: Ectobuilder's changelog, vendor only [27]; no user asked for it in the threads read [13]. Low.*

## Open questions

| What is not known | What it would take |
|---|---|
| Which Ghost credential PixelGlass asks for, what a message costs in credits, whether new accounts get free credits, whether a validator runs | A person signing in by hand; no public page says [36][19] |
| The top requests and vote counts on Fantasma's request board | A real browser; the page is drawn by script |
| Whether a Staff Access Token works on Ghost(Pro) Starter where an integration key does not | A test on a real Starter site, or a statement from Ghost |
| Whether "Edit code" is available on Starter | The same |
| Which credential may upload `routes.yaml`, and whether Ghost keeps the previous file | Reading Ghost's Admin API reference or source, then executing it |
| How many publishers are still on Ghost 5, or on Starter | No source found; Ghost does not publish it |
| The validator's current major version and its rule changes in the last year | Its package page or repository tags; the releases page is stale |
| Whether rivals' output passes the validator, and how it scores on speed and accessibility | Running public tools against live sites built with each (one Ectobuilder-built site is named in its thread [5]) |
| User reaction to Fantasma's ZIP paywall | Re-reading its thread in a few weeks; nobody had replied by 2026-12-09 [3] |
| Whether Ectobuilder answered its hesitant buyer, and whether its changelog silence since 2026-11-16 is a pause or a slowdown | Re-reading the thread and changelog |
| Whether the PixelGlass Ghost product is still maintained | Any dated sign of work after 2026-08-02 |
| Anything said on Reddit, X or Hacker News | A route to those sites; the search tool refused Reddit |
| Any statement by Ghost's staff or founders on visual builders, child themes or an official MCP server | A direct search of Ghost's forum, blog and repository; only relayed or secondary sources were found [8][60] |
| Ghost advisories from January to early August 2026 | Reading the rest of the advisory list; only August to November was read in full [1] |
| Whether themes can read the new member custom fields | Ghost's theme docs |
| Whether Ghost previews a theme before activation | Ghost's docs; decides whether staging can use Ghost's own machinery |
| Confirmed entry prices for Webflow, Wix Studio and Elementor | A person opening three script-drawn pricing pages [86] |
| What publishers actually pay freelancers for theme work | No post found; an interview or survey |
| The two unread builder names (Calligraphy, Ghost Spirit) | One search each [43] |


## Source appendix

Sources are numbered in the order the report first cites them, reading from the top. "Accessed" is the date the run read the page. Confidence is for the source as evidence of the finding named, not for the publisher in general.

| [n] | Claim or finding it supports | Publisher | Pub date | Accessed | Confidence |
|---|---|---|---|---|---|
| [1] | Other 2026 advisories; no Ghost 5 fix listed; the version floors | [TryGhost/Ghost, advisory API](https://api.github.com/repos/TryGhost/Ghost/security-advisories?per_page=100) | 2026-08 to 2026-11 | 2026-12-09 | high for each advisory; medium for the Ghost 5 inference |
| [2] | Ghost(Pro) plans; Starter has no custom themes, integrations or Admin API | [Ghost, pricing](https://ghost.org/pricing/) | undated (live page) | 2026-12-09 | high for the limits; medium for prices (yearly figures only) |
| [3] | Fantasma users: import ask, support silence, sameness, canvas pushback, requests; no reply to the paywall | [Ghost Forum, topic 62984](https://forum.ghost.org/t/fantasma-visual-ghost-theme-builder/62984) | 2026-05 to 2026-11 | 2026-12-09 | high (users' own posts) |
| [4] | Fantasma beta: requests, export defects, untested performance, "use lower than hoped" | [Ghost Forum, topic 61234](https://forum.ghost.org/t/fantasma-ghosts-source-theme-on-steroids-visual-builder/61234) | 2025-12 to 2026-06 | 2026-12-09 | high (stale for sentiment before 2025-12-10: none) |
| [5] | Ectobuilder users: $79 a year, free plan cannot export, support silence, rigidity list, advocate's switch | [Ghost Forum, topic 64024](https://forum.ghost.org/t/ectobuilder-a-visual-theme-builder-for-ghost/64024) | 2026-10 to 2026-11 | 2026-12-09 | high (users' own posts) |
| [6] | Fantasma 2.0: price cut, ZIP behind Pro, forced migration, editing model, members blocks, MCP permissions, routes.yaml replaced | [Fantasma, 2.0 release note](https://www.fantasma.io/docs/updates/fantasma-2-0-b79yf) | 2026-11 | 2026-12-09 | medium (vendor) |
| [7] | Ectobuilder as seen signed in: 3-theme meter, 19 gallery themes, template-tab preview, AI connector on Free, contact form | [first-hand walk, this run](imports/walk-ectobuilder.md) | 2026-12 | 2026-12-09 | high (first-hand, read-only) |
| [8] | Updating a customised theme: the community's answer is Git | [Ghost Forum, topic 63689](https://forum.ghost.org/t/63689) | 2026-09 | 2026-12-09 | high (users' own posts) |
| [9] | Fantasma: Free 3 projects, Pro 50, what Pro unlocks, no refunds, lapse behaviour, support scope | [Fantasma, pricing](https://www.fantasma.io/pricing) | undated (© 2026) | 2026-12-09 | medium (vendor) |
| [10] | Ectobuilder: yearly-only prices, refund terms, Ghost(Pro) Starter cannot go live, no Ghost version named | [Ectobuilder, pricing](https://www.ectobuilder.com/pricing/) | undated (© 2026) | 2026-12-09 | medium (vendor; re-read by the verification pass) |
| [11] | PixelGlass: no refunds; terms silent on Ghost and credits | [PixelGlass, terms](https://pixelglass.co/terms) | 2026-10 | 2026-12-09 | high (legal text) |
| [12] | A buyer's complaint about paid themes and silent sellers | [Ghost Forum, topic 57775](https://forum.ghost.org/t/57775) | 2025-05 | 2026-12-09 | high for what it says; stale (over 12 months) |
| [13] | Defalt: launch, open source, lifetime plan, stop on 2026-02-16; what its users asked for | [Ghost Forum, topic 60731](https://forum.ghost.org/t/a-browser-based-ghost-theme-editor/60731) | 2025-11 to 2026-02 | 2026-12-09 | high (maker's and users' posts; partly stale for sentiment) |
| [14] | Ectobuilder: operator, renewal, after-cancel rights, assistant permissions, AI allowances | [Ectobuilder, terms](https://www.ectobuilder.com/terms/) | 2026-10 | 2026-12-09 | high (legal text) |
| [15] | PixelGlass founder: product engineer at Ghost 2022 to 2025 | [founder's personal site](https://ronaldlangeveld.com/) | undated (© 2026) | 2026-12-09 | medium (self-reported) |
| [16] | Fantasma: publish activates at once, no staging, no backup, no validation step described | [Fantasma, docs: publish your theme](https://www.fantasma.io/docs/publish-theme-a4bv9) | undated | 2026-12-09 | medium (vendor) |
| [17] | CVE-2026-29053: code execution through a malicious theme | [TryGhost/Ghost, GHSA-cgc2-rcrh-qr5x](https://github.com/TryGhost/Ghost/security/advisories/GHSA-cgc2-rcrh-qr5x) | 2026-03 | 2026-12-09 | high (official advisory) |
| [18] | CVE-2026-105677: code execution through theme translation files | [TryGhost/Ghost, GHSA-jj74-hc2q-xrvm](https://github.com/TryGhost/Ghost/security/advisories/GHSA-jj74-hc2q-xrvm) | 2026-09 | 2026-12-09 | high (official advisory, read through the advisory API) |
| [19] | Why PixelGlass was not walked signed in | [first-hand note, this run](imports/walk-pixelglass.md) | 2026-12 | 2026-12-10 | high |
| [20] | Fantasma: audience, plans, canvas, patterns claim, dark mode, standard-theme output | [Fantasma, home page](https://www.fantasma.io/) | undated (© 2026) | 2026-12-09 | medium (vendor) |
| [21] | A Fantasma-built site; maker says a small team builds it | [Ghost Forum, topic 62729](https://forum.ghost.org/t/62729) | 2026-04 | 2026-12-09 | high |
| [22] | Fantasma as seen signed in: 3-project meter, board, 21 pattern categories, styles, one credential box, History | [first-hand walk, this run](imports/walk-fantasma.md) | 2026-12 | 2026-12-10 | high (first-hand, read-only) |
| [23] | Fantasma: Admin API key or Staff access token, token recommended, what each can do, Ghost 6 floor | [Fantasma, docs: connect your Ghost site](https://www.fantasma.io/docs/connect-ghost-xcw5e) | undated | 2026-12-09 | medium (vendor; re-read by the verification pass) |
| [24] | Fantasma: release dates and cadence; the 2.2.1 key-exposure fix | [Fantasma, updates](https://www.fantasma.io/docs/updates) | 2026-12 | 2026-12-09 | medium (vendor) |
| [25] | Fantasma: size and shape of the help centre | [Fantasma, docs index](https://www.fantasma.io/docs) | undated | 2026-12-09 | medium (vendor) |
| [26] | Ectobuilder: audience, plans, 400+ sections claim, editing model, extras | [Ectobuilder, home page](https://www.ectobuilder.com) | undated (© 2026) | 2026-12-09 | medium (vendor) |
| [27] | Ectobuilder: timeline, pricing change, guarantee removed, staff token scope, routes.yaml manual, validator, versions, cadence | [Ectobuilder, changelog](https://www.ectobuilder.com/changelog/) | 2026-04 to 2026-11 | 2026-12-09 | medium (vendor; read through a summarising fetch) |
| [28] | Ectobuilder: "nearly 300" sections, derived dark palette, tiers in pricing sections, speed screenshot | [Ectobuilder, features](https://www.ectobuilder.com/features/) | undated | 2026-12-09 | medium (vendor); low for the speed score |
| [29] | Ectobuilder: which Ghost credentials, how they are stored | [Ectobuilder, security](https://www.ectobuilder.com/security/) | undated | 2026-12-09 | medium (self-reported, unaudited) |
| [30] | Ectobuilder: MCP connector tools, assistants, no approval step described | [Ectobuilder, MCP page](https://www.ectobuilder.com/mcp/) | undated | 2026-12-09 | medium (vendor) |
| [31] | Ectobuilder's browser extension: credentials, users' custody questions | [Ghost Forum, topic 64252](https://forum.ghost.org/t/free-chrome-extension-open-any-live-ghost-post-in-the-editor-with-one-click/64252) | 2026-11 | 2026-12-09 | high |
| [32] | PixelGlass: home page sells a hosted platform; Ghost is one link | [PixelGlass, home page](https://pixelglass.co) | undated (© 2026) | 2026-12-09 | medium (vendor; re-read by the verification pass) |
| [33] | PixelGlass platform plans by email volume; no theme-agent pricing on the main page | [PixelGlass, pricing](https://pixelglass.co/pricing) | undated | 2026-12-09 | medium (vendor) |
| [34] | PixelGlass sells against Ghost(Pro); founder's Ghost background; agent guard rails | [PixelGlass, "PixelGlass vs Ghost"](https://pixelglass.co/blog/pixelglass-vs-ghost) | 2026-12 | 2026-12-09 | medium (competitor's comparison page) |
| [35] | PixelGlass: no AI provider named; nothing on Ghost keys | [PixelGlass, privacy](https://pixelglass.co/privacy) | 2026-10 | 2026-12-09 | high (legal text) |
| [36] | PixelGlass theme agent: chat model, credit packs, routes to Ghost, what the page does not say | [PixelGlass, "Theme agent for Ghost"](https://pixelglass.co/theme-agent-for-ghost) | undated (© 2026) | 2026-12-09 | medium (vendor; packs re-read by the verification pass) |
| [37] | PixelGlass relaunch; the credit contradiction; "average" output; guided-questions ask | [Ghost Forum, topic 63276](https://forum.ghost.org/t/ai-theme-builder-for-ghost/63276) | 2026-07 | 2026-12-09 | high (users' own posts) |
| [38] | PixelGlass: one page for the Ghost product, no changelog; platform version history | [PixelGlass, llms.txt](https://pixelglass.co/llms.txt) | undated | 2026-12-09 | medium (vendor index) |
| [39] | PixelGlass showcase post with no reply; "automatically update" claim | [Ghost Forum, topic 63484](https://forum.ghost.org/t/pixelglass-build-ghost-themes-using-ai/63484) | 2026-08 | 2026-12-09 | high |
| [40] | Theme sellers: publishers still prefer ready-made themes; some want niche themes | [Ghost Forum, topic 64166](https://forum.ghost.org/t/64166) | 2026-11 | 2026-12-09 | medium |
| [41] | Defalt's repository: features, adoption, no write credential named | [GitHub, ifrederico/defalt](https://github.com/ifrederico/defalt) | undated | 2026-12-09 | high for counts; medium for the credential reading |
| [42] | The unreleased page builder inside the Ghost editor | [Ghost Forum, topic 55062](https://forum.ghost.org/t/55062) | 2025-02 | 2026-12-09 | high for what it says; stale |
| [43] | Bloxear stalled; the full set of builders found | [Ghost Forum, topic 58520](https://forum.ghost.org/t/coming-soon-no-code-ghost-site-builder-prototype-beta/58520) | 2025-07 to 2026-09 | 2026-12-09 | high for Bloxear; medium for "no other builder" (a search sweep) |
| [44] | Ghost custom settings: 20 at most, five types; renaming a key loses the value | [Ghost, developer docs: custom settings](https://docs.ghost.org/themes/custom-settings) | undated | 2026-12-09 | high (official docs) |
| [45] | Ghost "Edit code", 2026-05-14 | [Ghost, changelog: theme editor](https://ghost.org/changelog/theme-editor/) | 2026-05 | 2026-12-09 | high (verified by two independent publishers) |
| [46] | A rival's case against bought themes | [Ectobuilder, "Best Ghost themes"](https://www.ectobuilder.com/blog/best-ghost-themes/) | 2026-10 | 2026-12-09 | medium (vendor content with affiliate links) |
| [47] | Publishers building themes with AI coding assistants; split opinion | [Ghost Forum, topic 63125](https://forum.ghost.org/t/ai-and-ghost-themes-content-creation-automation-editing/63125) | 2026-06 to 2026-08 | 2026-12-09 | high (users' own posts) |
| [48] | Ghost 6.0 breaking changes | [Ghost, docs: breaking changes](https://docs.ghost.org/changes/) | undated (live docs) | 2026-12-09 | high |
| [49] | Ghost 6.0: what shipped, the feature baseline, validator updated | [Ghost, changelog: Ghost 6.0](https://ghost.org/changelog/6/) | 2025-08 | 2026-12-09 | high; old but still the major's baseline |
| [50] | Ghost release cadence, v6.82.0, theme-facing fixes | [TryGhost/Ghost, GitHub releases](https://github.com/TryGhost/Ghost/releases) | 2026-12 | 2026-12-09 | high (year inferred from sequence) |
| [51] | Ghost's changelog August to December 2026: members, payments, automation | [Ghost, changelog](https://ghost.org/changelog/) | 2026-08 to 2026-12 | 2026-12-09 | high for the list; medium as a sign of direction |
| [52] | Ghost 5 end of life, January 2026 | [Ghost, docs: major versions](https://docs.ghost.org/faq/major-versions-lts) | undated (live docs) | 2026-12-09 | medium (primary only; the table still labels 5.x "LTS") |
| [53] | CVE-2026-26980: SQL injection in the Content API; rotate keys | [TryGhost/Ghost, GHSA-w52v-v783-gw97](https://github.com/TryGhost/Ghost/security/advisories/GHSA-w52v-v783-gw97) | 2026-02 | 2026-12-09 | high (official advisory) |
| [54] | GHSA-299g: theme-renderer denial of service, fixed 6.77.0 | [TryGhost/Ghost, GHSA-299g-j426-ff48](https://github.com/TryGhost/Ghost/security/advisories/GHSA-299g-j426-ff48) | 2026-11 | 2026-12-09 | high (official advisory) |
| [55] | GHSA-994c: members-only text through the Content API, fixed 6.77.0 | [TryGhost/Ghost, GHSA-994c-84qf-j7q9](https://github.com/TryGhost/Ghost/security/advisories/GHSA-994c-84qf-j7q9) | 2026-11 | 2026-12-09 | high (official advisory) |
| [56] | CVE-2026-22594 is a two-factor bypass, not a theme flaw | [NVD, CVE-2026-22594](https://nvd.nist.gov/vuln/detail/CVE-2026-22594) | 2026-01 | 2026-12-09 | medium (search summaries of three trackers that agree) |
| [57] | The 2026 advisory stream; image and SVG upload advisories | [TryGhost/Ghost, security advisories list](https://github.com/TryGhost/Ghost/security/advisories) | 2026-09 to 2026-11 | 2026-12-09 | high for titles and dates; medium for the pattern |
| [58] | Independent confirmation that Starter has no Admin API | [Ectobuilder, "Ghost(Pro) pricing"](https://www.ectobuilder.com/blog/ghost-pro-pricing/) | 2026 | 2026-12-09 | medium (seen in a search summary, not read in depth) |
| [59] | Admin API: three credentials and what each reaches | [Ghost, docs: Admin API](https://docs.ghost.org/admin-api) | undated (live docs) | 2026-12-09 | high |
| [60] | An official MCP server exists only as community proposals | [Ghost Forum, topic 62774](https://forum.ghost.org/t/proposal-first-party-mcp-model-context-protocol-server-for-the-admin-api/62774) | 2026-05 | 2026-12-09 | low (search summary; thread not opened) |
| [61] | Many people skip theme updates; overrides are replaced on upload | [Ghost Forum, topic 59782](https://forum.ghost.org/t/preserving-custom-theme-changes-across-updates-how-often-do-themes-update/59782) | 2025-08 | 2026-12-09 | high for what it says; stale (16 months) |
| [62] | One owner's site down nine hours after a theme zip upload; the advice was developer tooling | [Ghost Forum, topic 61516](https://forum.ghost.org/t/minor-change-in-theme-template-causes-site-to-crash/61516) | 2026-01 | 2026-12-09 | medium (one account; cause not established) |
| [63] | A no-code newcomer finds no blocks for the homepage | [Ghost Forum, topic 45137](https://forum.ghost.org/t/adding-blocks-to-main-page-not-possible/45137) | 2024-02 | 2026-12-09 | high for what it says; stale (34 months) |
| [64] | Can AI create a Ghost theme: valid but generic; "no budget" | [Ghost Forum, topic 61104](https://forum.ghost.org/t/can-ai-create-ghost-theme/61104) | 2025-12 | 2026-12-09 | high for what it says; borderline stale |
| [65] | Minimum budgets for hiring a Ghost expert | [Ghost, experts directory](https://ghost.org/experts/haunted-themes) | undated | 2026-12-09 | low (search summary; pages not opened) |
| [66] | Review-site summaries: customisation needs coding skill | [Capterra, Ghost reviews](https://www.capterra.com/p/151947/Ghost/reviews/) | undated | 2026-12-09 | low (search summary; review dates not seen) |
| [67] | Framer: agent-centred updates, comments, carousel effect, MCP localisation | [Framer, updates](https://www.framer.com/updates) | 2026-12 | 2026-12-09 | high |
| [68] | Wix Studio Two: AI agent, saved skills, export as standard code, agency takeover | [Wix, press release](https://www.wix.com/press-room/home/post/wix-introduces-studio-two-a-truly-open-ai-native-visual-editor-for-professional-web-creation) | 2026-11 | 2026-12-09 | high (year inferred) |
| [69] | Elementor: AI page creation, MCP server and undoable MCP changes, default styles, loops | [Elementor, public roadmap](https://elementor.com/roadmap/) | 2026 (live roadmap) | 2026-12-09 | high; medium for the undo detail |
| [70] | Webflow Conf 2026: restricted "style props", breakpoint canvas, AI components | [We-R (Webflow agency), Conf 2026 write-up](https://www.we-r.co/en/blog/nouveautes-designer-webflow-conf-2026) | 2026-12 | 2026-12-09 | medium (secondary) |
| [71] | Webflow: native popovers, breakpoint canvas | [Webflow, 2026 builder keynote](https://webflow.com/blog/2026-builder-keynote) | 2026-09 | 2026-12-09 | medium (search summary; site refused direct reading) |
| [72] | Beehiiv: a guided builder beside the free-form one | [Beehiiv help centre, choosing a builder](https://www.beehiiv.com/support/article/34513430065431.md) | 2026-11 | 2026-12-09 | high |
| [73] | Beehiiv Advanced builder: what can be designed, "Mine" shelf, draft and publish | [Beehiiv help centre, Advanced builder](https://www.beehiiv.com/support/article/29745846234647.md) | 2026-11 | 2026-12-09 | high |
| [74] | Beehiiv: version history at three levels with restore | [Beehiiv help centre, version history](https://www.beehiiv.com/support/article/35382777485079.md) | 2026-11 | 2026-12-09 | high |
| [75] | Webflow: backups, reversible restore, automatic restore points | [Webflow help, backups](https://help.webflow.com/hc/en-us/articles/33961244069395) | undated | 2026-12-09 | medium (search summary of the help article) |
| [76] | Framer: staging, a permanent link per version, Deploy beside a version | [Framer help, staging and versions](https://www.framer.com/help/articles/staging-and-versions/) | undated | 2026-12-09 | medium (search summary) |
| [77] | Webflow: Audit panel and its stated blind spots | [Webflow help, Audit panel](https://help.webflow.com/hc/en-us/articles/33961313088531) | undated | 2026-12-09 | medium (search summary) |
| [78] | Wix Studio: Accessibility Wizard and its limits | [Wix support, Accessibility Wizard](https://support.wix.com/en/article/accessibility-about-the-accessibility-wizard-in-the-studio-editor) | undated | 2026-12-09 | medium (search summary) |
| [79] | Elementor: accessibility checker as a separate metered plugin | [Elementor help, accessibility assistant](https://elementor.com/help/get-started-with-the-accessibility-assistant/) | undated | 2026-12-09 | medium (search summary) |
| [80] | Webflow: staging address | [Webflow help, staging](https://help.webflow.com/hc/en-us/articles/33961419650067) | undated | 2026-12-09 | medium (search summary) |
| [81] | Framer: version history panel | [Framer help, revert to a previous version](https://www.framer.com/help/articles/how-can-i-revert-to-a-previous-working-version-of-my-file/) | undated | 2026-12-09 | medium (search summary) |
| [82] | Elementor: a revision per save or publish | [Elementor help, revisions](https://elementor.com/help/?p=63) | undated | 2026-12-09 | medium (search summary) |
| [83] | Framer: Basic $10 a month; staging and branching at Pro | [Framer, pricing](https://www.framer.com/pricing) | undated (live page) | 2026-12-09 | high |
| [84] | Beehiiv: builder on the Free plan; Lite $49 a month billed yearly | [Beehiiv, pricing](https://www.beehiiv.com/pricing) | undated (live page) | 2026-12-09 | high |
| [85] | Elementor: plan list; "from $60 a year" | [Elementor, pricing](https://elementor.com/pricing/) | undated (live page) | 2026-12-09 | high for plans; medium for the price |
| [86] | Third-party entry prices for Webflow and Wix Studio | [Comparlify, Wix Studio vs Webflow](https://comparlify.com/wixstudio-vs-webflow) | 2026-10 to 2026-11 | 2026-12-09 | low (aggregator; figures disputed) |

## Staleness map

Computed by the skill's helper from the claims ledger (`claims.json`, built from `.memlog.md`), not by hand. Windows: prices, features, credentials and Ghost-platform facts 3 months; trajectory and mainstream ideas 6 months; what users say 12 months. The clock runs from the publication month; for an undated live page it runs from December 2026, the month this run read it. Today is 2026-12-10.

**Already past their window (9 of 50 claims).** Most of these are dated events (a security advisory, a product stopping, a feature shipping) that stay true; re-checking them means looking for what has happened since.

| Re-check was due | Class | Published | Claim | Source |
|---|---|---|---|---|
| 2026-04-01 | ghost-platform | 2026-01 | CVE-2026-22594 (GHSA-5fp7-g646-ccf4) is a bypass of the staff two-factor check, not a theme or API flaw | [56] |
| 2026-05-01 | ghost-platform | 2026-02 | CVE-2026-26980 (GHSA-w52v-v783-gw97): unauthenticated SQL injection through the Content API, critical, affected 3.24.0 to 6.19.0, fixed in 6.19.1 | [53] |
| 2026-05-01 | sentiment | 2025-05 | The recurring trust complaint is silence and abandonment, not credentials: the same buyer met unanswered messages from paid-theme sellers… | [12] |
| 2026-06-01 | ghost-platform | 2026-03 | CVE-2026-29053 (GHSA-cgc2-rcrh-qr5x): a crafted theme, once installed, runs code on the Ghost server | [17] |
| 2026-08-01 | trajectory | 2026-02 | Defalt is dead: its domain did not resolve on 2026-12-09 | [13] |
| 2026-08-01 | ghost-platform | 2026-05 | Ghost added "Edit code", in-browser editing of the live theme's code, on 2026-05-14 | [45] |
| 2026-12-01 | feature | 2026-09 | Fantasma cannot import an existing Ghost theme and edits to an exported ZIP never sync back | [3] |
| 2026-12-01 | ghost-platform | 2026-09 | CVE-2026-105677 (GHSA-jj74-hc2q-xrvm): an Administrator can run code through a theme's translation files | [18] |
| 2026-12-01 | sentiment | 2025-12 | AI assistants produce a technically valid Ghost theme but a poor look unless handed a design, per forum users | [64] |

**Still inside their window.**

| Re-check by | Class | Claims | Sources |
|---|---|---|---|
| 2027-01-01 | sentiment | Fantasma's users asked most for a table of contents; One Ghost(Pro) owner reported his site down for nine hours after uploading an edited theme zip and said it made him look for a new host | [4][62] |
| 2027-01-01 | pricing | 3 claims: Ectobuilder is free to build and preview and charges to publish or dow…; Ectobuilder moved to free-build, pay-yearly-to-publish on 2026-10-10 a…; After cancelling Ectobuilder the account can no longer download or dep… | [10][27][14] |
| 2027-01-01 | credential | PixelGlass's privacy policy and terms say nothing about how a connected Ghost site's key is stored and name no AI model provider | [35] |
| 2027-02-01 | pricing | 3 claims: Fantasma Pro is $19 a month or $99 a year; At version 2.0 (2026-11-11) Fantasma cut its monthly price from $29 to…; Wix Studio's cheapest paid plan is $12 a month per one comparison site… | [9][6][86] |
| 2027-02-01 | ghost-platform | The Ghost version that closes every theme-relevant advisory read is 6.77.0 (6.19.1 closes the two worst, 6.20.0 stops theme source being served,…; GHSA-299g-j426-ff48: before 6.77.0 certain text in a rendered page stops the site until restart, and a theme that prints member-supplied data lets… | [1][54] |
| 2027-03-01 | pricing | 6 claims: Fantasma's free plan holds 3 projects; PixelGlass sells its Ghost theme agent as prepaid credit packs ($49.99…; Ghost(Pro) Starter ($18 a month billed yearly) allows no custom themes…; No publisher-stated price for freelance Ghost theme work was found; Beehiiv includes its website builders, the AI one too, on its Free pla…; Framer's cheapest paid site plan is Basic at $10 a month, and staging… | [22][36][2][65][84][83] |
| 2027-03-01 | credential | 3 claims: Fantasma accepts a Ghost Admin API key or a Staff access token and rec…; Ectobuilder asks for a Ghost Admin API key from a custom integration,…; Ghost's Admin API takes an integration's Admin API key (may upload and… | [23][29][59] |
| 2027-03-01 | feature | Fantasma's publish uploads and activates the theme on the live site at once with no staging, no backup of the previously live theme and no…; Ectobuilder offers its MCP connector for building and editing themes on a Free-plan account, and the Free plan holds 3 themes | [16][7] |
| 2027-03-01 | trajectory | No live Ghost builder exists beyond Fantasma, Ectobuilder and PixelGlass: Bloxear stalled, a GrapesJS page builder never shipped, two names remain… | [43] |
| 2027-03-01 | ghost-platform | 3 claims: A Ghost theme may expose at most 20 custom settings of five types, and…; Ghost 5 reached end of life in January 2026 and should be considered i…; Ghost 6.0 removed AMP, stopped serving extensionless files from the th… | [44][52][48] |
| 2027-05-01 | idea | 3 claims: A built-in prompt-driven AI (all five mainstream builders) and an MCP…; Beehiiv, after acquiring a free-form builder, added a simpler guided b…; Beehiiv's Advanced builder keeps version history at three levels (site… | [69][72][74] |
| 2027-06-01 | trajectory | 3 claims: Fantasma shipped 19 dated releases between 2025-12-18 and 2026-12-07,…; PixelGlass's home page now sells a hosted publishing platform of its o…; Ghost's ten newest changelog entries (2026-08-27 to 2026-12-08) are al… | [24][32][51] |
| 2027-06-01 | idea | 3 claims: Four of five mainstream builders now put restricted choices on top of…; Webflow's pre-publish Audit panel flags image descriptions, link text…; Webflow's restore first saves the current state so it can be reversed,… | [70][77][75] |
| 2027-07-01 | sentiment | Forum users told PixelGlass a blank prompt yields an average-looking theme and suits designers, not ordinary publishers, and asked for guided… | [37] |
| 2027-08-01 | sentiment | Ghost publishers with no coding knowledge are building whole themes with AI coding assistants, with split verdicts on quality | [47] |
| 2027-09-01 | sentiment | Updating a customised Ghost theme without losing the changes is an old, unsolved problem for non-developers: the forum's only answer is Git, and… | [8] |
| 2027-11-01 | sentiment | 3 claims: Ectobuilder's prospective buyer had an email unanswered for about two…; On the thread for Ectobuilder's free browser extension the first subst…; Two Ghost theme sellers said most publishers still prefer a ready-made… | [5][31][40] |

**Earliest re-check.** The helper's earliest date is 2026-04-01, already past: the note on which flaw CVE-2026-22594 is. The earliest date still ahead is **2027-01-01**: Ectobuilder's prices, terms and refund rule, PixelGlass's silence on Ghost keys, and two pieces of user sentiment from January 2026. Fantasma's prices and the Ghost version floor follow on 2027-02-01, and every claim read from an undated live page on 2027-03-01. Given that both visual rivals changed their pricing within the last two months, re-read the three pricing pages first.
