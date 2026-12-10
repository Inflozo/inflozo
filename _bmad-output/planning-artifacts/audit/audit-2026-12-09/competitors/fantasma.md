---
title: Fantasma — the logged-in walk (read-only)
status: record
date: 2026-12-10
---

# Fantasma, walked signed in (read only)

*Progress — done: every screen that can be read without writing (see the last line for what was not walked).*

**How this was done.** The owner signed in himself by magic link in a window this run opened (2026-12-09 23:29 IST); the session is kept on a profile in `tools/probe/out/audit/profiles/fantasma/` (gitignored, deleted at the end of the run) and reused headless. Read only: nothing was published, downloaded, generated, upgraded, bought, invited or connected, and no Ghost site or key was given to it. Fantasma made one project ("My project") by itself at first sign-in; the walk opened that project and created nothing. Features and ideas are recorded in this audit's own words; none of Fantasma's copy, designs or code is reproduced.

## 1. Projects

- A plain project list with a meter: **1 of 3 projects used** on the free plan. Each project has its own menu; a new account starts with a ready project rather than an empty state.

## 2. The editor's frame

- **A pan-and-zoom board that shows every template of the theme side by side** (Homepage, Collections, Post, Page, Tag, Author), each a live render filled with demo posts; a zoom control (it opened at 56%), a fullscreen button per template, and "select this page".
- A left rail of seven areas: **Templates, Layouts, Patterns, Blocks, Styles, Media library, Project settings**.
- Templates list their sections; each section takes **blocks** ("Add block" under every section). So the model is three levels deep: template → section → block. Inflozo's is two (page → section).
- The top bar: Undo and Redo, a device switch, a **preview colour scheme** switch ("follow theme"), a "clean view", a zoom, **"Preview data: demo"** (the content the board is filled with), and **Download**.
- The right-hand panel describes what is selected. For the home template it says which Ghost page it renders, **the file it becomes (`home.hbs`)**, how many sections it has and which layout wraps it. The product shows Ghost's own file names to the user as a feature.

## 3. Layouts

- A **layout** is the shared frame around templates: navigation, the template's own sections, a newsletter band, a footer, and overlays (a mobile menu). One "Default" layout is used by all six templates; layouts can be duplicated and deleted, so different templates can have different chrome.
- *Compare:* Inflozo's shell block (Epic 9) is one site-wide header and footer; per-template chrome is not in its plan.

## 4. Patterns (the ready-made section library)

- Twenty-one categories with a count beside each, as shown on 2026-12-10: Header 6, Hero 17, Authors 17, Newsletter 6, Products 5, Features 13, Stats 9, Testimonials 6, FAQ 6, Pricing 3, CTA 9, Forms 4, Logo Cloud 7, Gallery 4, Posts 12, Tags 15, Recommendations 9, Content 24, Footer 5, Dialogs 2, Cookie banner 4. That is roughly 180 patterns.
- Categories Inflozo's export has no direct match for, to check at Story 16.1: **Products, Forms, Recommendations, Dialogs, Cookie banner, Logo Cloud**.

## 5. Blocks

- Small parts placed inside sections, grouped: Custom (About, Byline, Post Meta, Form field, Widget Title, Recommendations List), Text (Heading, Paragraph, List), Actions (Button, Icon Link, Share Link), Navigation (Menu Link, Dropdown, Dropdown Link, Pagination), Social, Decoration (Icon, Separator, Rating), Recommendations, Forms (Input, Textarea, Select, Checkbox, Radio), Controls (Search).
- A block has **variants** (for a button: filled, secondary, outline, link; default, hover, pressed states; sizes) and a **"used by" list**: selecting the Button block shows the eighteen places in the theme that use it. Change the block once and every use follows.
- *Idea for Inflozo:* a "used by" view for a shared style or component, so a customer sees what a change will touch before making it.

## 6. Styles

- Seven groups: **Typography** (fonts, text styles, font sizes), **Colors** (palette, gradients), **Shadows**, **Corners**, **Layout** (containers, spacing), **Motion** (page transition, timing) and **Custom CSS**, plus a **Style book** page that shows them all.
- Opening a size, text style, gradient, shadow, corner or spacing shows what uses it.
- This is a design-token editor with raw values and a custom-CSS escape hatch: more freedom than Inflozo's named options (P2: "No CSS knowledge, ever"), and with it the ability to make an ugly or broken theme.

## 7. Project settings → General

- Tabs: **General, Features, Custom code, Agent instructions, SEO, Redirects, Ghost, Community Gallery, History**.
- General shows the project name, **the theme's name as Ghost will show it** (`fantasma-<project>`), **a version number** that moves when the theme or Fantasma changes, usage meters (**images 0 of 50 files, fonts 0 of 8 families**), "Duplicate project: make a copy to try something risky", and "Move to trash: restore it from the dashboard for 14 days".
- So Fantasma has: custom fonts (up to eight families; Inflozo's Appendix G defers font uploads), custom code, redirects managed in the builder, an "agent instructions" page (it expects an AI agent to edit the project), a community gallery, and a history tab.

## 8. Project settings → Ghost (the credential)

- Two fields: the Ghost site or Admin address, and **"Admin API key or Staff access token"** in one box. The screen says it works out which of the two was pasted and **shows what that credential can do**, and that it is stored encrypted and never shown again. One button: save and verify. (Nothing was typed or saved.)
- *Compare:* Inflozo asks for the Admin key and Content key at connect and the Staff Access Token later, at first deploy, with its full-Administrator scope disclosed (FR-C1, FR-C3). Fantasma takes either in one box and explains the difference after the paste. *Idea:* show, after the paste, a short "this key lets Inflozo do exactly these things" list.

## 9. Project settings → Features, Custom code, Agent instructions, Community Gallery, History

- **Features** are site-wide switches: posts per page, a default date format, open external links in a new tab, an image **lightbox**, **code highlighting**, **featured video** on posts and a video preview on cards.
- **Custom code:** add scripts (analytics, a chat widget, anything) that run on the site and never in the builder; custom CSS lives under Styles.
- **Agent instructions:** Markdown files (a `DESIGN.md` is suggested) that the user's AI agent reads before it works on the project. The builder is designed to be driven by an outside AI agent as well as by hand.
- **Community Gallery:** not open yet; a form to submit one's own theme for others to start from, with a rights declaration. A user-to-user template marketplace is being prepared.
- **History:** a dated list of autosaves ("Yesterday · Autosave · 11:30 PM"). Versions are of the *project*, inside the builder; nothing on this screen speaks of the theme previously live on the Ghost site.

## 10. Preview data, SEO, Redirects, Help, account

- **Preview data** has two sources, demo data or the **connected site**, and a **"preview as"** switch: visitor, free member, paid member, and a locked post. (Inflozo has the same idea: the content-source pill, View as, and the paywall preview, Stories 5.13 to 5.16.)
- **SEO:** a "block AI crawlers" switch (it names four) and an editable `robots.txt`; when off, the site keeps Ghost's own rules.
- **Redirects:** a table of from / to / type, paste-many, and a file to upload in Ghost by hand (with the staff token the research run found it uploads them itself).
- **Help:** docs, a live chat with the team, a feedback-and-bugs board with votes, and a "what's new" link showing the running version (2.3.0 on 2026-12-10).
- **Account:** settings and sign out; no plan or price was opened.
- The public feature-request board renders nothing readable to a signed-out page read (its list is drawn by script), so the top requests and their votes were **not** captured.

## 11. What stands out against Inflozo (ideas, not copies)

| Fantasma has | Inflozo today | Note |
|---|---|---|
| A board showing every template at once | one template at a time, with a template switcher | a whole-site overview is a cheap orientation aid |
| Blocks inside sections, raw style tokens, custom CSS, custom scripts | named options only, no raw values (P2), no code fields | deliberate difference: Inflozo's promise is "impossible to make ugly" |
| Custom fonts (8 families) | 30 curated pairings; uploads deferred (Appendix G) | the forum's most-asked items include fonts |
| Layouts: different chrome per template | one site-wide shell | |
| "Used by" for a block or a style | none | fits Inflozo's token model well |
| Site features as switches: lightbox, code highlighting, featured video, external links, date format | posts per page and credits only (Theme settings) | small, visible wins |
| Redirects and `robots.txt` (AI-crawler block) managed in the builder | not planned | Ghost-presentation adjacent; check P8 before adopting |
| Agent instructions + an MCP door for the user's own AI | not planned (Appendix G defers AI suggestions) | the whole field moved here in late 2026 |
| A community gallery of user themes (not open yet) | starters by Inflozo only (Epic 11); marketplace deferred | |
| Project history of autosaves; trash with 14-day restore; "duplicate to try something risky" | undo journal, deploy History with rollback, duplicate (which copies the row only: finding E1-9) | Inflozo's deploy-side safety (backup, drift, rollback, restore original) has no counterpart seen in Fantasma |
| The credential box explains what the pasted key can do | scope disclosed in prose at the token step | |
| Shows Ghost file names (`home.hbs`) and a theme version number | hidden | speaks to the "hand-editable theme" audience |

*Progress — done. Not walked: Download (an export, and Pro-only), anything that publishes or connects, the Media library (empty), Add template / Add section / Add block (each writes to the project).*
