---
title: Ectobuilder — the logged-in walk (read-only)
status: record
date: 2026-12-09
---

# Ectobuilder, walked signed in (read only)

*Progress — done: home, Gallery, Live on a site, Contact, Preview, Account, AI connector (see §6 for what was not walked and why).*

**How this was done.** The owner's own Free-plan account, signed in headless on a profile kept in `tools/probe/out/audit/profiles/ectobuilder/` (gitignored, deleted at the end of the run). Read only: nothing was published, generated, exported, upgraded, bought, invited or connected, and no Ghost site or key of any kind was given to it. Features and ideas are recorded in this audit's own words; none of Ectobuilder's copy, designs or code is reproduced. Each screen is one section, written as it was seen on 2026-12-09.

## 1. Home (editor.ectobuilder.com, after sign-in)

- Sign-in offers email + password and "Continue with Google". No captcha or second factor appeared.
- The home screen is a theme list with three filters (all themes, favourites, "live on a site"), a search box, a sort ("last edited") and a grid/list switch.
- A left rail shows the plan and two meters: **themes 0 of 3** and **Ghost sites 0 of unlimited** on the Free plan, with an Upgrade button beside them. So the Free plan limits how many themes you keep, not how many sites you connect.
- Two ways to start: **New theme** (pick sections, set a style) or **start from a ready-made theme in a Gallery** (the rail counts 19 of them).
- Help is a Guides link and a "What's new" changelog link to the public site, plus a Contact button.
- The empty state's one-line promise is: pick sections, set your style, deploy to Ghost in one click.

## 2. Gallery (19 ready-made themes)

- Each card has a name, a category label, a paragraph saying what the theme contains, a **Preview** button and a **Use this theme** button.
- **The gallery is aimed well beyond publishers.** Most of the nineteen are small-business sites: coach, swimming school, nail salon, dentist, florist, real-estate agent, architecture studio, yoga studio, restaurant, wedding photographer, language tutor. Only a few are publishing shapes (Magazine, Newsletter, Podcast, Writer Portfolio). Category labels seen: Local business, Podcast, Portfolio.
- The descriptions promise sections Inflozo's library does not plan as such: a booking button that opens the customer's booking page over the site, a contact form with a map, treatments and prices in tabs, steps that play by themselves, opening hours, galleries, review walls, FAQ, packages with prices. Several themes ship with extra pages (About, Services, Contact) already made.
- *Idea for Inflozo:* complete, vertical-specific starting sites described in one plain paragraph ("what you get"), and business sections (booking, map, opening hours, price tabs) as a way to reach Ghost users who are not newsletter writers.

## 3. "Live on a site" and Contact

- "Live on a site" filters the list to themes currently deployed; empty, it says to open a theme and press Deploy. So a theme knows whether it is live on a Ghost site, and one account can see at a glance which of its themes are live.
- Contact is an in-app form (name, email, subject, message) that says a real person reads and replies by email. No chat widget, no status page link, no community link seen.

## 4. A ready-made theme's Preview (opened on "Newsletter")

- Preview is full-screen, with one bar across the top: the theme's name, **a tab per template** (Home, Blog, Post, Page, Tag, Author, Not found (404), About, Plans, Welcome), a **Desktop / Tablet / Mobile** switch, "Use this theme" and a close button.
- So before committing to a theme a visitor can see **every template it ships**, including the membership pages (Plans, Welcome) and the 404, at three widths, filled with believable sample content (a named publication, dated posts, an author, recommendations).
- The Newsletter theme's home shows Ghost-native pieces in place: search, Subscribe and Sign in in the header, a paid-post lock mark beside a date, a subscribe box, a Recommendations list.
- Each gallery card's thumbnail is a live render of the theme, not a picture (the page loads each theme's own preview document).
- *Idea for Inflozo:* a whole-site preview with a tab per template and a device switch, reachable before a project exists (Epic 11's starters; Epic 14's gallery).

## 5. Account menu: Account, Plan & billing, AI connector

- **Account:** email, a "get a link by email" password change, a newsletter opt-in, a usage line (plan, how many Ghost sites deployed to), and a danger zone that deletes the account and every theme at once, stated as not undoable. No grace period is mentioned.
- **AI connector** (on the Free plan): one address to paste into an AI assistant as a custom connector, with three sets of steps (Claude, Claude Code, Other). The assistant signs in as the user and is allowed to **build and edit that user's themes**. The screen says new tools appear after an update when the connector is reconnected, and suggests allowing the editor's domain for faster image uploads.
- **Access tokens:** a "Create token" button for automation tools and scripts that cannot sign in, and the same token works with a REST API. (Not pressed.)
- *What this means:* Ectobuilder treats "an AI assistant edits my theme through the builder" as a standard account feature, and exposes its builder as an API. Neither is in Inflozo's plan; PRD Appendix G lists "AI copy or layout suggestions" as deferred.
- Plan & billing was not opened (its menu row sits beside Upgrade; nothing that shows a price was pressed). Pricing is taken from the public site in the research run.

## 6. Not walked, and why

- **The editor itself** (New theme / Use this theme): either button creates a theme in the owner's account, which is a write; this walk is read-only. The editor is described from Ectobuilder's public guides in the research run instead.
- **Ghost sites / Deploy:** the "which Ghost credential" form opens from inside a theme's Deploy, so it was not reached. The public guide says an Admin API key from a custom integration, with an optional staff access token (research digest `d1-ectobuilder-r1-1.md`).

*Progress — covered: home, Gallery, Live on a site, Contact, Preview, Account, AI connector. Left: nothing this walk may do read-only.*
