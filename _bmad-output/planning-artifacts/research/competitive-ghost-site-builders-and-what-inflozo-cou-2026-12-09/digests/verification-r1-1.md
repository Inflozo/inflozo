# Verification r1-1: independent spot-check of ten load-bearing claims

**Progress:** covered so far: all ten claims, final blocks, status table, closing sections (COMPLETE; budget of 20 web calls and 12 sources spent) · left to do: nothing in this file; open items are under "Leads worth chasing" (Defalt thread page 2, Ectobuilder MCP plan)

## Interim notes (saved as found; the final blocks below supersede these)

- Claim 1, primary: https://ectobuilder.com/pricing (undated, © 2026) shows Free $0 (build, AI build, preview; up to 3 themes), Pro $79 a year for 3 Ghost sites, Studio $199 a year unlimited sites; only yearly billing shown; publish to Ghost and zip download are paid. The page says payments are not refundable once a plan starts unless a fault on Ectobuilder's side stops a theme working. **No date for the refund rule on this page** ("since late October 2026" not yet evidenced). Page mentions an admin key and a staff access token; the plan that carries MCP is not stated on the pricing page.
- Claim 4, primary: https://fantasma.io/pricing (undated, © 2026 Priority Vision) shows Free (3 active projects, no ZIP, no publishing) and Pro at $99 billed yearly (shown as $8.25 a month equivalent), 50 active projects, ZIP download and publish to Ghost (by hand or through MCP). The $19 monthly price, the 2.0 version, its date and the Ghost 6 requirement are **not on this page**. Nuance already visible: on Free, publishing to Ghost is also Pro-only, not just ZIP.
- Claim 6, primary: https://pixelglass.co (undated) presents itself as a full-stack hosted publishing platform (site, newsletters, community, paid memberships) priced by email volume from $9 a month, 14-day trial; "Theme agent for Ghost" is a nav/footer link to /theme-agent-for-ghost. The home page does not name Ghost as a competitor and shows no credit packs.
- Claim 8, primary: https://ghost.org/pricing/ (undated, live page) marks custom themes and custom integrations "No" on Starter ($18 a month billed yearly) and "Yes" on Publisher ($29 a month billed yearly) and above.

- Claim 6, primary (second page): https://pixelglass.co/theme-agent-for-ghost (undated, © 2026) describes a chat-driven AI theme builder for Ghost with live preview; prepaid credits metered by usage: Studio $49.99 for 110, Bulk $99.99 for 240, Agency $199.99 for 520. **Credit packs match the claim exactly.** Install by manual upload or one-click push over the Admin API (credential not named). The page does not pitch leaving Ghost; it says the theme is a standard Ghost theme and that PixelGlass is not affiliated with Ghost Foundation. So "competes with Ghost" is an inference from the home page's hosted-platform offer, not something PixelGlass says.
- Claim 4, primary (changelog): https://fantasma.io/changelog — 2.0 dated **2026-11-11**; every builder feature on Free; Free 3 active projects, Pro 50; ZIP download **and publishing to Ghost** need Pro; Pro **$19 a month (down from $29) or $99 a year**. The 2.0 entry does **not** state a Ghost 6 requirement (only 1.2.3 says Social Links in exported themes needs Ghost 6.38+). Latest entry 2.3.0 on 2026-12-07.
- Claim 5, primary (changelog, partial): 2.0 entry says a connection takes either an Admin API key or a Staff access token; with a Staff access token publishing also uploads routes.yaml, **replacing any the site already has**. "Recommends the staff token" and "publishes straight to the live theme" not yet evidenced.
- Claim 7, lead: Defalt announced on the Ghost forum 2025-11, https://forum.ghost.org/t/a-browser-based-ghost-theme-editor/60731 , linking defalt.org; status not yet checked.
- Claim 9, lead: Ghost docs table lists Ghost 5.x end of life Jan 2026, https://docs.ghost.org/faq/major-versions-lts (seen in search summary; to be read).
- Claim 10, lead: Ghost changelog "theme editor" https://ghost.org/changelog/theme-editor/ ; forum mirror "Easy theme editing" https://forum.ghost.org/t/easy-theme-editing-ghost-changelog/62874 last updated 2026-05-20; search summary says Ghost v6.39.0, menu item "Edit code". Independent publishers seen in search: https://blog.justgoodthemes.com/making-theme-customization-easier-with-ghosts-theme-editor/ and https://www.synapsmedia.com/changelog/theme-editor-built-into-ghost-admin-now-live-for-all-synaps-media-sites/ .
- Claim 1 to 3, lead: Ectobuilder's own announcement thread, 2026-10, https://forum.ghost.org/t/ectobuilder-a-visual-theme-builder-for-ghost/64024 (maker's post plus user replies).

- Claim 1, independent: forum thread 64024 (first post by the maker "herrfaust", 2026-10-20). Users, not the maker: weemediahq on 2026-10-22 reports an annual $79 fee to put a theme on a Ghost site; AmberJ on 2026-11-01 corrects herself that the free plan cannot export themes. $199 and any refund rule are **not** in the thread. Maker offered a 30% first-year code until 29 November.
- Claim 2, primary (via site-restricted search summary of ectobuilder.com pages, e.g. https://www.ectobuilder.com/blog/connect-claude-to-ectobuilder/): an Admin API key from a custom integration, added under Settings → Integrations; an optional Ghost staff token lets the assistant change Ghost's own settings such as site title and menu. Forum thread: maker says deploy "through the Ghost Admin API (recommended)", no credential type named by any user. No independent source for the credential types.
- Claim 3, partial: maker's forum post and ectobuilder.com pages confirm an MCP connector (address under editor.ectobuilder.com) for Claude, ChatGPT, Gemini. **Which plan carries it is not stated** on the pricing page, in the thread, or in the search summary; the pricing page lists "Build with AI" as free; a troubleshooting note says the assistant cannot deploy unless the plan includes publishing.
- Claim 5, conflict to resolve: site-restricted search summary of fantasma.io docs (https://www.fantasma.io/docs/install/connect-ghost , https://www.fantasma.io/docs/install/routes-yaml) describes the connection as an **Admin API key from a custom integration** and routes.yaml as something the user uploads by hand under Labs; the 2.0 changelog says either credential works and the staff token route uploads routes.yaml and replaces the site's. Docs page to be read.
- Claim 7, primary/independent: forum thread 60731, opened by maker "frederico" on 2025-10-31, last maker post 2025-11-07 (new features), last post in thread 2025-11-08. **Nothing in the thread says the maker stepped away, and nothing mentions February 2026.** DNS check run this session: `defalt.org` and `www.defalt.org` return no address; control `ghost.org` resolved in the same command. So "domain no longer resolves" is evidenced first-hand; "stepped away in February 2026" is not yet evidenced.
- Claim 9, primary: https://docs.ghost.org/faq/major-versions-lts (undated live page) lists Ghost 5.x released 2022, end of life **Jan 2026**; Ghost 6.x current. It says a version past end of life "should be considered insecure" and that the LTS line receives only critical security and stability fixes (until its end of life).
- Claim 10, primary: https://ghost.org/changelog/theme-editor/ published **2026-05-14**, "Easy theme editing": an "Edit code" item to change theme files in the browser; Ghost(Pro) at once, self-hosters on the latest version. No plan tiers named on the entry.
- Claim 8, independent (seen in search summary only): Ectobuilder's own blog on Ghost(Pro) pricing, https://www.ectobuilder.com/blog/ghost-pro-pricing/ , says the Admin API is not available on Starter and Publisher or higher is needed.
- Note on dates: the system clock passed midnight during this run; the last fetches were made within minutes of 2026-12-09/10. Access date is recorded as 2026-12-09 as the brief instructs.

- Claim 5, primary (docs, read): https://www.fantasma.io/docs/install/connect-ghost (undated) accepts a Staff access token or an Admin API key from a custom integration and **recommends the Staff access token**; the token route publishes the theme and uploads routes.yaml and redirects, the key route publishes the theme only; **publishing uploads the theme and makes it the active one**; needs **Ghost 6 or later** on a public https address; publishing needs Fantasma Pro. This resolves the conflict noted above: both credentials are documented, the token is the recommended one.
- Claim 1 to 3, primary (changelog, read): https://www.ectobuilder.com/changelog/ — first entry April 2026, latest 2026-11-16. 2026-10-07 to 10: Free tier to build and preview, Pro and Studio yearly plans to publish. 2026-10-08: MCP connector (build, edit, deploy, publish posts); **no plan named**. 2026-10-23: staff token is optional, for changing Ghost's own settings; keys stored encrypted server-side. 2026-10-25: **money-back guarantee removed** because building and previewing are free. Staff token also needed for accent colour on deploy (10-26), icon, logo and cover upload (11-04), adding a Blog link to Ghost's menu (11-16).
- Claim 7, further lead (search summary only, budget spent before it could be read): the Defalt thread has a **second page** (https://forum.ghost.org/t/a-browser-based-ghost-theme-editor/60731?page=2) which the search summary says includes a note that development slowed, that Defalt went open source under MIT, and a reply wishing the maker well "for the future". My read above covered page 1 only, so "nothing in the thread says he stepped away" holds for page 1 only.

**Budget spent here: 20 web tool calls, 12 sources read in depth. Research stopped; final blocks follow.**

---

## Final blocks

### 1. Ectobuilder pricing
- **Claim:** free to build and preview; pay only to publish to Ghost or download a zip; Pro $79 a year for 3 Ghost sites; Studio $199 a year unlimited; yearly billing only; no refunds since late October 2026.
- **Status:** **verified** for free-to-build, pay-to-take-it-out and the $79 a year figure; **confirmed at primary only** for $199, 3 sites, yearly-only and the refund date.
- **Primary:** https://ectobuilder.com/pricing (undated live page, © 2026; accessed 2026-12-09) and https://www.ectobuilder.com/changelog/ (entries 2026-10-07 to 10 for the plans, 2026-10-25 for refunds; accessed 2026-12-09).
- **Independent:** https://forum.ghost.org/t/ectobuilder-a-visual-theme-builder-for-ghost/64024 — user weemediahq, 2026-10-22, reports the $79 annual fee to put a theme on a Ghost site; user AmberJ, 2026-11-01, confirms the free plan cannot export (accessed 2026-12-09).
- **Correction to wording:** the refund change is dated **2026-10-25** and is the removal of a money-back guarantee; the pricing page keeps one exception, a fault on Ectobuilder's side that stops a theme working. Free is capped at 3 themes. Prices include tax except in the US, Canada and India. "Yearly only" rests on the pricing page showing no monthly option, not on a statement that monthly was removed.

### 2. Ectobuilder credentials
- **Claim:** asks for a Ghost Admin API key from a custom integration to deploy, with an optional staff access token for navigation and site settings.
- **Status:** **confirmed at primary only.**
- **Primary:** https://www.ectobuilder.com/changelog/ (2026-10-23: staff token optional, for Ghost's own settings; accessed 2026-12-09); https://ectobuilder.com/pricing (names an admin key and a staff access token); "from a custom integration" seen in a site-restricted search summary of https://www.ectobuilder.com/blog/connect-claude-to-ectobuilder/ (undated; not read in depth).
- **Independent:** none found. The forum thread has only the maker saying deploy goes through the Ghost Admin API.
- **Correction to wording:** the staff token's reach is wider than "navigation and site settings": the changelog also ties it to the accent colour on deploy, uploading icon, logo and cover, and adding a menu link. The "custom integration" phrase was not seen on a page read in depth.

### 3. Ectobuilder MCP connector on the free plan
- **Claim:** offers an MCP connector (an AI assistant such as Claude can build and edit themes) on its free plan.
- **Status:** connector exists: **verified**. "On its free plan": **could not check** — no page read names the plan.
- **Primary:** https://www.ectobuilder.com/changelog/ (2026-10-08 entry; accessed 2026-12-09); https://ectobuilder.com/pricing lists "Build with AI" under Free but does not say which plan carries the MCP connector.
- **Independent:** forum thread 64024 — user weemediahq, 2026-10-20, remarks on the product shipping with MCP (accessed 2026-12-09). No user states the plan.
- **Correction to wording:** safest wording is "an MCP connector, with AI building listed as free; deploying through it needs a paid plan" (a troubleshooting note surfaced in search says the assistant cannot deploy unless the plan includes publishing). Free-plan access to the connector itself is likely but unproven.

### 4. Fantasma 2.0
- **Claim:** 2.0 released on or about 2026-11-11; builder free for up to 3 projects; ZIP download moved behind Pro at $19 a month or $99 a year; requires Ghost 6 or later.
- **Status:** **confirmed at primary only.**
- **Primary:** https://fantasma.io/changelog (2.0 entry dated 2026-11-11; accessed 2026-12-09); https://fantasma.io/pricing (undated, © 2026 Priority Vision); https://www.fantasma.io/docs/install/connect-ghost (undated; Ghost 6 or later).
- **Independent:** none found (forum thread https://forum.ghost.org/t/fantasma-visual-ghost-theme-builder/62984 seen only as a search hit, not read).
- **Correction to wording:** the date and both prices are exact. Three nuances: (a) the 3-project Free cap and 50-project Pro cap were **unchanged** by 2.0; what changed is that every builder feature moved to Free; (b) **publishing to Ghost** is Pro-only too, not just ZIP download; (c) the monthly price was **cut from $29 to $19**. "Ghost 6 or later" is in the docs for connecting a site, not in the 2.0 entry; one feature needs 6.38+.

### 5. Fantasma credential and publishing behaviour
- **Claim:** recommends a Ghost Staff access token, publishes straight to the live theme, and replaces an existing routes.yaml.
- **Status:** **confirmed at primary only.**
- **Primary:** https://www.fantasma.io/docs/install/connect-ghost (undated; accessed 2026-12-09): recommends the Staff access token, publishing makes the theme the active one; https://fantasma.io/changelog (2.0, 2026-11-11): with a Staff access token publishing uploads routes.yaml and replaces the site's existing one.
- **Independent:** none found.
- **Correction to wording:** an Admin API key from a custom integration is also accepted, and on that route routes.yaml and redirects are **not** touched (the user uploads them by hand). The token route also uploads **redirects**. The docs warn the token acts as the user across the whole site, and Editor, Author and Contributor tokens cannot publish. No pre-publish safety step is described on the page.

### 6. PixelGlass positioning and credit packs
- **Claim:** now mainly a hosted publishing platform that competes with Ghost; its Ghost product is a chat-driven "Theme agent for Ghost" sold as prepaid credit packs (about $49.99 for 110, $99.99 for 240, $199.99 for 520).
- **Status:** **confirmed at primary only**; one phrase is an inference.
- **Primary:** https://pixelglass.co (undated; accessed 2026-12-09) and https://pixelglass.co/theme-agent-for-ghost (undated, © 2026; accessed 2026-12-09).
- **Independent:** none found (forum thread https://forum.ghost.org/t/ai-theme-builder-for-ghost/63276 seen only as a search hit).
- **Correction to wording:** the three packs match to the cent (named Studio, Bulk, Agency), and credits are metered by task size. "Competes with Ghost" is **our inference**: the home page sells a full hosted platform (site, newsletters, community, paid memberships, from $9 a month by email volume, 14-day trial) but never names Ghost as a rival, and the theme-agent page says the output is a standard Ghost theme and disclaims affiliation with Ghost Foundation. Install is by manual upload or a one-click push over the Admin API; the credential type is not named.

### 7. Defalt
- **Claim:** no longer maintained; maker stepped away in February 2026; domain no longer resolves.
- **Status:** "domain no longer resolves": **verified first-hand** (DNS lookup of defalt.org and www.defalt.org returned no address on 2026-12-09, with ghost.org resolving in the same command as the control). "Stepped away in February 2026": **could not check**.
- **Primary:** https://forum.ghost.org/t/a-browser-based-ghost-theme-editor/60731 (maker "frederico", opened 2025-10-31; page 1 read, last maker post there 2025-11-07; accessed 2026-12-09). The product's own site cannot be read because it does not resolve.
- **Independent:** none read. A search summary of page 2 of the same thread reports slower development, a move to open source under MIT, and a farewell-toned reply; this fits the claim but was not read and gives no date.
- **Correction to wording:** keep "domain does not resolve (checked 2026-12-09)"; mark "February 2026" as unverified until page 2 of the thread is read. One resolver at one moment is the limit of the DNS evidence.

### 8. Ghost(Pro) Starter
- **Claim:** Starter does not allow custom themes or custom integrations; Publisher is needed for a third-party builder to upload a theme.
- **Status:** **verified** (independent source seen in a search summary, not read in depth).
- **Primary:** https://ghost.org/pricing/ (undated live page; accessed 2026-12-09): Starter marked No for custom themes and custom integrations; Publisher Yes.
- **Independent:** https://www.ectobuilder.com/blog/ghost-pro-pricing/ (Ectobuilder, a different publisher, 2026; seen via search summary): Admin API not available on Starter, Publisher or higher needed.
- **Correction to wording:** none to the substance. Prices seen: Starter $18 a month and Publisher $29 a month, both billed yearly.

### 9. Ghost 5 end of life
- **Claim:** Ghost 5 reached end of life in January 2026 and no longer receives security fixes.
- **Status:** **confirmed at primary only.**
- **Primary:** https://docs.ghost.org/faq/major-versions-lts (undated live page; accessed 2026-12-09): Ghost 5.x, released 2022, end of life Jan 2026.
- **Independent:** none found within budget.
- **Correction to wording:** the page gives a month, not a day. It does not literally say "no security fixes"; it says an end-of-life version "should be considered insecure" and that only the LTS line gets critical security fixes, which amounts to the same thing.

### 10. Ghost "Edit code"
- **Claim:** Ghost added an in-Admin "Edit code" theme editing feature in May 2026.
- **Status:** **verified** (independent sources seen as search results, not read in depth).
- **Primary:** https://ghost.org/changelog/theme-editor/ (published 2026-05-14; accessed 2026-12-09).
- **Independent:** https://alternativeto.net/news/2026/5/ghost-introduces-in-browser-theme-code-editing-for-easier-customization/ (AlternativeTo, 2026-05) and https://blog.justgoodthemes.com/making-theme-customization-easier-with-ghosts-theme-editor/ (Just Good Themes, 2026); both seen via search.
- **Correction to wording:** exact date 2026-05-14; search summaries put it in Ghost 6.39.0. Available on Ghost(Pro) at once and to self-hosters on the latest version; the entry names no plan tiers, so whether Starter gets it is **not** established here. Some hosts (Magic Pages, Synaps Media) shipped their own in-browser editors around April 2026.

## Status table

| # | Claim | Status |
|---|---|---|
| 1 | Ectobuilder pricing and refunds | verified ($79 a year, pay to publish); $199, yearly-only and the 2026-10-25 refund change at primary only |
| 2 | Ectobuilder credentials | confirmed at primary only |
| 3 | Ectobuilder MCP on the free plan | connector verified; "on the free plan" could not check |
| 4 | Fantasma 2.0, prices, Ghost 6 | confirmed at primary only (three wording nuances) |
| 5 | Fantasma staff token, live theme, routes.yaml | confirmed at primary only |
| 6 | PixelGlass positioning and credit packs | confirmed at primary only; "competes with Ghost" is an inference |
| 7 | Defalt unmaintained | domain not resolving verified first-hand; "February 2026" could not check |
| 8 | Ghost(Pro) Starter limits | verified |
| 9 | Ghost 5 end of life January 2026 | confirmed at primary only |
| 10 | Ghost "Edit code", May 2026 | verified (2026-05-14) |

No claim was overturned or disputed.

## Leads worth chasing
- Page 2 of the Defalt thread (https://forum.ghost.org/t/a-browser-based-ghost-theme-editor/60731?page=2): the step-away post, its date, and the MIT repository.
- Ectobuilder user complaints in thread 64024 (AmberJ and weemediahq, 2026-10-22 to 11-01): fixed navigation menu, mobile menu failing on some styles, no way to reach support, an email unanswered for about two weeks ("they did not respond", AmberJ, same URL). Decision-relevant sentiment.
- Whether Ectobuilder's MCP connector works on Free: its AI connector page and https://www.ectobuilder.com/blog/ectobuilder-mcp-workflows/ .
- Whether Ghost's "Edit code" is available on Ghost(Pro) Starter.
- Fantasma's cadence: five releases between 2026-11-12 and 2026-12-07, latest 2.3.0.

## Contradictions between sources
- Ectobuilder zip on Free: the pricing page and a user (AmberJ, 2026-11-01) say zip download is paid; a search summary of Ectobuilder's own blog said Free users download a zip and upload it by hand. Likely a stale blog post from before the October pricing change, or a summariser error. The pricing page is the more recent and wins.
- Fantasma credential: a search summary of the docs described only the Admin API key route; the docs page itself, read directly, documents both and recommends the Staff access token. The direct read wins.

## Looked for and could not find
- A plan named for Ectobuilder's MCP connector (pricing page, changelog, forum thread, site-restricted search "Ectobuilder connect Ghost Admin API key custom integration staff access token MCP free plan").
- Any statement that Defalt's maker stepped away in February 2026 (searches "Defalt Ghost theme builder" and "Defalt Ghost theme editor frederico no longer maintained 2026"; page 1 of its thread).
- An independent source for Ghost 5's end-of-life date (search "Ghost 5 end of life security" returned only Ghost's own docs).
- Any independent user account of Fantasma 2.0's pricing or of PixelGlass's credit packs.
- PixelGlass naming Ghost as a competitor on its home page or theme-agent page.

Accessed date for every source: 2026-12-09. Budget: 12 sources read in depth, 20 web tool calls (searches and fetches; saves to this file are not counted). Statuses: verified · confirmed at primary only · disputed · overturned · could not check.

