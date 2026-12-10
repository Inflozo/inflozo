---
title: PixelGlass — no logged-in walk
status: record
date: 2026-12-10
---

# PixelGlass: not walked signed in, and why

*Progress — done. Nothing left that this run may do.*

The owner tried twice, on 2026-12-09, to sign in to PixelGlass in a window this run opened. "Continue with Google" was refused by Google (`accounts.google.com/v3/signin/rejected`: Google does not sign in a browser that a script opened). On the email route he reported, in his words: *"Not able to sign in PixelGlass - Cloudflare captch failed."* A captcha is never bypassed in this audit, so PixelGlass was studied from public material only.

**What the public sign-in page shows** (read signed out on 2026-12-09): an email box with a Continue button, a Google button, and a "create your site" link. No password.

**Everything else known about PixelGlass** is in the research run's digest `research/competitive-ghost-site-builders-and-what-inflozo-cou-2026-12-09/digests/d1-pixelglass-r1-1.md` and its verification file. In short, from its own pages: PixelGlass now sells mainly a hosted publishing platform of its own; its Ghost product is one page, a chat-driven "Theme agent for Ghost" sold as prepaid credit packs; no page states which Ghost credential it asks for, what a message costs in credits, or whether its themes pass Ghost's validator. **Those three things are exactly what a signed-in look would have answered, and they remain unknown.** No credit was spent and nothing was pressed there.
