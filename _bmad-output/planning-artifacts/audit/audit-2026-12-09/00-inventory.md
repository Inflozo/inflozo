---
title: Whole-product audit 2026-12-09 — Phase A, the inventory
status: record
date: 2026-12-09
audited_commit: 79ea68c9c00525b7758d2b4391573cfe82c77290
---

# 00 — The inventory: what is built, what can be attacked, what Inflozo does to a customer's Ghost

*Progress — covered so far: what is built · the attack surface (routes, actions, pages, crons, proxy, CSP, storage, migrations, environment names) · the Ghost write surface. Left to do: nothing; the lanes in `private/security/` and `private/features/` go deeper.*

Everything here is **derived from the code at `79ea68c9`**, which is also the READY production deployment (read from Vercel with `VERCEL_*`; `inflozo-l6ipcgw6e-…vercel.app`). No list was copied from a document. Counts are printed by the command named beside them and are a snapshot of that command on this date.

## 1. What is built

From `implementation-artifacts/sprint-status.yaml` (each epic's stories counted by state by a script; a suffix such as `done#R-211` is the file's own annotation).

| Epic | Epic state | Stories by state | Not done |
|---|---|---|---|
| Epic 0 | done | no stories (closed by execution) | — |
| Epic 1 | in-progress | 6 done | — |
| Epic 2 | in-progress | 6 done | — |
| Epic 3 | done | 9 done | — |
| Epic 4 | done | 11 done | — |
| Epic 5 | in-progress | 31 done | — |
| Epic 6 | in-progress | 6 done | — |
| Epic 7 | done | 44 done | — |
| Epic 8 | in-progress | 4 done, 1 review | 8.5 (review) |
| Epic 9 | backlog | 12 backlog | all |
| Epic 10 | backlog | 114 backlog | all |
| Epic 11 | backlog | 12 backlog | all |
| Epic 12 | backlog | 8 backlog | all |
| Epic 13 | backlog | 8 backlog | all |
| Epic 14 | backlog | 6 backlog | all |
| Epic 15 | backlog | 8 backlog | all |

**So the audit tests Epics 1 to 8 as built** (Epic 0 closed by execution and has no stories; Story 8.5 is in review and its code is deployed), **and judges the plan for Epics 9 to 15.** Nothing of billing (Epic 12), the suggestions board (13), the marketing site beyond one page (14) or the library beyond the five pilot designs (9, 10) exists in code yet: there is no Dodo webhook route, no Sentry, and no analytics script in the tree (`grep -rhoE "process\.env\.[A-Z0-9_]+"` below lists every variable the app reads, and none of those services appears).

## 2. The attack surface, in words

**One Next.js deployment serves two hosts.** `apps/web/proxy.ts` runs on every request except `_next/`, the icons and four static folders its matcher names (`brand/`, `connect/`, `deploy/`, `orbit-weekly/`). On `app.inflozo.com` it rewrites `/x` to `/app/x`; on `inflozo.com` an `/app/...` path is redirected (308) to the app host; everything else passes. It then sets the response's `content-security-policy` and refreshes the Supabase session cookie through `@supabase/ssr` with the **publishable** key (`supabase.auth.getUser()`), refusing to let a server-action request clear the cookie. **The proxy is not the authorisation:** the signed-in tree is guarded by `app/(app)/app/(authed)/layout.tsx` (`currentUser`, `signedIn`), and every route handler and action calls `currentUser()` or `signedIn()` itself (tables below).

**The CSP (`apps/web/csp.ts`).** App host: `default-src 'self'; script-src 'self' 'nonce-…' 'strict-dynamic'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; connect-src 'self' https:; frame-ancestors 'self'; base-uri 'self'; form-action 'self'`. Marketing host: the same without `connect-src` and with `script-src 'self' 'unsafe-inline'` (its pages are prerendered and carry no nonce). `connect-src https:` and `img-src https:` are open to any https origin because the editor reads each customer's own Ghost Content API and images from the browser (P5). No other security header is set in code (`next.config.ts` has no `headers()`); what the platform adds is read live in `private/security/live.md`.

**Who may call what.**
- **Signed-in customers:** every route under `(authed)/` and every server action (tables below). The session is a Supabase cookie; data access goes through `supabaseServer()` (the customer's own JWT, so RLS applies) except where a route also imports `supabaseAdmin()` (the **secret key**, RLS bypassed), which the table flags as `SECRET(supabaseAdmin)`. Those are the places lane S2 checks for an ownership re-check.
- **Nobody signed in:** `/sign-in` and its actions (`sendMagicLink`, `startPasskeySignIn`, `finishPasskeySignIn`, `signOut`), `/auth/confirm` (the magic-link landing), `/restore`, `/snapshots/[id]/download` (it sits outside `(authed)/` and guards itself), the marketing page, and the four cron routes.
- **The cron routes** (`/api/cron/*`, listed below with their schedules) check a bearer against `CRON_SECRET` through `lib/cron-auth.ts`, and all four use the secret key.
- **The harness** (`/harness/*` pages, two routes and fourteen actions) is a no-database editor for tests. It is gated on `INFLOZO_HARNESS === '1'` (`lib/harness.ts`), a variable the production build does not set. Whether a production request can reach any of it is a live check in `private/security/live.md`.

**Keys, by name, and where each is used.**
- `SUPABASE_PUBLISHABLE_KEY` — the proxy and `supabaseServer()`: the browser-safe key, with the customer's session.
- `SUPABASE_SECRET_KEY` — `supabaseAdmin()` only (`lib/supabase/server.ts`): the crons, account actions (deletion, passkeys), project actions, sites actions, the deploy/history/export download routes and the snapshot download.
- `SUPABASE_DB_POOLER_URL` — `server/ghost-admin/db.ts` only: a direct Postgres connection used to reach **Supabase Vault**, where each site's Ghost Admin key and Staff Access Token live (`private.site_credentials` holds the ids).
- `CRON_SECRET` — the four cron routes (and named in the sites and harness action files).
- `RESEND_API_KEY`, `RESEND_FROM` — `lib/email.ts`, the transactional emails.
- **No `NEXT_PUBLIC_*` variable exists.** Nothing is compiled into the browser bundle from the environment except `INFLOZO_CANVAS_V`, a commit hash.

**Rate limits found by name in the code** (the lanes verify each): the sign-in actions, the account actions, the sites actions, and the deploy and export routes carry rate-limit logic in the file itself (column *In the file itself*, `rate/limit`). Auth-email limits are Supabase's own, project-wide, and are read from its config, never tested live.

**Storage.** Four private buckets, created in `20260904120000_complete_schema.sql`: `assets`, `deploy-artifacts`, `site-snapshots`, `suggestion-images`. None is public. `20261209120100_assets_server_only.sql` dropped the `assets_owner` policy, so the browser reaches an image only through a link the server signs. Two `suggestion-images` policies remain on `storage.objects` (Epic 13 is not built). Signed-URL lifetimes are in `lib/signed-download.ts` and `server/asset-io.ts` (lane S2).

**Third parties the browser talks to** (from the code; confirmed live in `private/security/live.md`): the customer's own Ghost site (Content API reads and images, any https origin), Supabase Storage through signed URLs, and nothing else by design. Fonts are checked by lane S6.

## 3. What Inflozo does to a customer's Ghost site

Every Admin API call goes through one chokepoint, `apps/web/server/ghost-admin/index.ts` (`call`, `fetchWithKey`), which mints a JWT per call (`admin-rule.ts`: HS256, `exp = iat + 300`, `aud: '/admin/'`) from the credential it reads out of Vault. **Writes are a literal allow-list of four** (`ADMIN_WRITES` in `admin-rule.ts`); anything else is refused before any network call:

| Write | Method and path | What it can change on the customer's site | Called from |
|---|---|---|---|
| `theme_upload` | `POST themes/upload/` | adds a theme zip to the site (does not activate it) | `server/deploy/run.ts` |
| `theme_activate` | `PUT themes/<name>/activate/` | switches the live theme: the whole public site's look | `server/deploy/run.ts` (deploy, rollback, restore) |
| `routes_upload` | `POST settings/routes/yaml/` | replaces `routes.yaml`: which address shows which template | `server/routes-upload.ts` (Staff Access Token) |
| `announcement_clear` | `PUT settings/` limited to three announcement keys | clears Ghost's own announcement bar | Story 3.3's connect-time answer |

**Reads:** `GET config/`, `GET site/`, `GET settings/` (connect, health, brand), `GET themes/` and the theme download (snapshot, drift), `GET users/me/?include=roles` (validating a Staff Access Token), `GET settings/routes/yaml/` (backup), `GET pages/` (paywall preview). **The Content API** is read from the customer's browser (`lib/live-content.ts`) and once from the server at connect (`content/settings/`).

**No theme delete exists in the code** (`grep` for a `DELETE` method on the Ghost path returns nothing), and nothing creates, edits or deletes posts, pages, tags, members or tiers (P8). The credential itself is all-or-nothing on Ghost's side: an Admin API key can do everything an integration can, and a Staff Access Token everything its staff user can. Inflozo's allow-list is the only narrowing, which is why lanes S3 and S6 audit the chokepoint.

## 4. The derived tables

Produced by a script over the tree (`find apps/web/app -name "route.ts*"`, a grep for top-of-file `'use server'`, a regex over `supabase/migrations/*.sql`). The policy list is what a `create policy` regex finds; policies created inside a `do $$ … $$` loop appear in lane S2's read of the SQL, not here.

### Route handlers — 26 files (`find apps/web/app -name "route.ts*"`)

| Host | Path | Methods | In the file itself | Imports from server/ and lib/ | File |
|---|---|---|---|---|---|
| app | `/assets/delete` | POST | currentUser, supabaseServer | lib/plan, lib/supabase/server, lib/zod, server/asset-io, server/asset-usage, server/retention | `apps/web/app/(app)/app/(authed)/assets/delete/route.ts` |
| app | `/assets/download` | GET | currentUser, supabaseServer | lib/assets, lib/signed-download, lib/supabase/server, server/asset-io | `apps/web/app/(app)/app/(authed)/assets/download/route.ts` |
| app | `/assets/link` | POST | currentUser, supabaseServer | lib/assets, lib/supabase/server, lib/zod, server/asset-io | `apps/web/app/(app)/app/(authed)/assets/link/route.ts` |
| app | `/assets/list` | GET | currentUser, supabaseServer | lib/assets, lib/editor, lib/supabase/server, server/asset-list | `apps/web/app/(app)/app/(authed)/assets/list/route.ts` |
| app | `/assets/rename` | POST | currentUser, supabaseServer | lib/supabase/server, lib/zod, server/asset-upload | `apps/web/app/(app)/app/(authed)/assets/rename/route.ts` |
| app | `/assets/upload` | POST | currentUser, supabaseServer | lib/plan, lib/supabase/server, server/asset-io, server/asset-upload, server/retention | `apps/web/app/(app)/app/(authed)/assets/upload/route.ts` |
| app | `/assets/usage` | GET | currentUser, supabaseServer | lib/assets, lib/editor, lib/supabase/server, server/asset-usage | `apps/web/app/(app)/app/(authed)/assets/usage/route.ts` |
| app | `/canvas` | GET | currentUser, supabaseServer | lib/canvas, lib/editor, lib/pilots, lib/style-guide, lib/supabase/server, server/asset-io | `apps/web/app/(app)/app/(authed)/canvas/route.ts` |
| app | `/controls/frame` | GET | currentUser | lib/controls-review, lib/supabase/server | `apps/web/app/(app)/app/(authed)/controls/frame/route.ts` |
| app | `/projects/[id]/deploy/live` | GET | currentUser, supabaseServer, SECRET(supabaseAdmin) | lib/deploy, lib/drift, lib/editor, lib/signed-download, lib/supabase/server | `apps/web/app/(app)/app/(authed)/projects/[id]/deploy/live/route.ts` |
| app | `/projects/[id]/deploy` | GET, POST | currentUser, supabaseServer, rate/limit | lib/deploy, lib/editor, lib/library-updates, lib/supabase/server, server/deploy/deploy-io, server/deploy/project-input, server/deploy/run, server/edit-lock, server/library-updates | `apps/web/app/(app)/app/(authed)/projects/[id]/deploy/route.ts` |
| app | `/projects/[id]/export/download` | GET | currentUser, supabaseServer, SECRET(supabaseAdmin) | lib/deploy, lib/editor, lib/signed-download, lib/supabase/server | `apps/web/app/(app)/app/(authed)/projects/[id]/export/download/route.ts` |
| app | `/projects/[id]/export` | GET, POST | currentUser, supabaseServer, rate/limit | lib/editor, lib/supabase/server, server/deploy/deploy-io, server/deploy/run, server/edit-lock | `apps/web/app/(app)/app/(authed)/projects/[id]/export/route.ts` |
| app | `/projects/[id]/history/live` | GET | currentUser, supabaseServer, SECRET(supabaseAdmin) | lib/deploy, lib/drift, lib/editor, lib/signed-download, lib/supabase/server | `apps/web/app/(app)/app/(authed)/projects/[id]/history/live/route.ts` |
| app | `/projects/[id]/history` | GET, POST | currentUser, supabaseServer, SECRET(supabaseAdmin), rpc | lib/connect-rule, lib/editor, lib/entitlement, lib/retention, lib/supabase/server, server/deploy/put-back, server/deploy/put-back-io | `apps/web/app/(app)/app/(authed)/projects/[id]/history/route.ts` |
| app | `/projects/[id]/lock` | POST | currentUser, signedIn, supabaseServer | lib/editor, lib/lock, lib/supabase/server | `apps/web/app/(app)/app/(authed)/projects/[id]/lock/route.ts` |
| app | `/projects/[id]/sync` | POST | currentUser, signedIn, supabaseServer, rpc | lib/cards, lib/editor, lib/journal, lib/lock, lib/pack-edit, lib/pilots, lib/style-pack, lib/supabase/server, server/asset-usage | `apps/web/app/(app)/app/(authed)/projects/[id]/sync/route.ts` |
| app | `/style-guide/frame` | GET | currentUser | lib/style-guide, lib/supabase/server | `apps/web/app/(app)/app/(authed)/style-guide/frame/route.ts` |
| app | `/auth/confirm` | GET | — | lib/supabase/cookies | `apps/web/app/(app)/app/auth/confirm/route.ts` |
| app | `/harness/canvas` | GET | currentUser | lib/canvas, lib/controls-review, lib/harness, lib/pilots, lib/style-guide | `apps/web/app/(app)/app/harness/canvas/route.ts` |
| app | `/harness/style-guide/frame` | GET | — | lib/harness, lib/style-guide | `apps/web/app/(app)/app/harness/style-guide/frame/route.ts` |
| app | `/snapshots/[id]/download` | GET | currentUser, signedIn, supabaseServer, SECRET(supabaseAdmin) | lib/signed-download, lib/supabase/server, lib/zod | `apps/web/app/(app)/app/snapshots/[id]/download/route.ts` |
| both | `/api/cron/prune-artifacts` | GET | SECRET(supabaseAdmin), cron-bearer, rpc | lib/artifact-sweep, lib/connect-rule, lib/cron-auth, lib/deploy, lib/supabase/server, lib/template-binding, server/asset-io, server/deploy/run, server/deploy/tell-io, server/retention, server/retention-io | `apps/web/app/api/cron/prune-artifacts/route.ts` |
| both | `/api/cron/purge-accounts` | GET | SECRET(supabaseAdmin), cron-bearer | lib/cron-auth, lib/storage-drain, lib/supabase/server | `apps/web/app/api/cron/purge-accounts/route.ts` |
| both | `/api/cron/purge-snapshots` | GET | SECRET(supabaseAdmin), cron-bearer | lib/connect-rule, lib/cron-auth, lib/email, lib/orphan-email, lib/orphan-rule, lib/storage-drain, lib/supabase/server | `apps/web/app/api/cron/purge-snapshots/route.ts` |
| both | `/api/cron/site-health` | GET | SECRET(supabaseAdmin), cron-bearer | lib/cron-auth, lib/health-rule, lib/supabase/server, server/site-health | `apps/web/app/api/cron/site-health/route.ts` |

### Server actions — 9 `'use server'` modules exporting 71 functions (grep for a top-of-file `'use server'`)

| Module | Exports | Names | In the file itself | Imports from server/ and lib/ |
|---|---|---|---|---|
| `apps/web/app/(app)/app/(authed)/account/actions.ts` | 10 | startPasskeyRegistration, finishPasskeyRegistration, renamePasskey, revokePasskey, dismissPasskeyNudge, changeEmail, signOutEverywhere, requestDeletion, restoreAccount, setAutosave | signedIn, supabaseServer, SECRET(supabaseAdmin), rate/limit, rpc | lib/deletion-email, lib/email, lib/flags, lib/passkey-name, lib/supabase/server, lib/zod |
| `apps/web/app/(app)/app/(authed)/projects/[id]/(editor)/actions.ts` | 11 | setPreviewSubject, setViewedStates, recheckSite, switchSite, addSafetyToken, declineSafetyNet, confirmBackup, downloadLiveTheme, downloadRoutes, markBinding, sawBinding | signedIn, quietSession, supabaseServer, SECRET(supabaseAdmin) | lib/connect-rule, lib/deploy, lib/editor, lib/preview-subject, lib/probe-rule, lib/site-switch, lib/supabase/server, lib/template-binding, lib/view-as, server/edit-lock, server/routes-io, server/routes-upload, server/site-lock, server/site-probe, server/snapshot, server/snapshot-io, server/staff-token |
| `apps/web/app/(app)/app/(authed)/projects/[id]/routes/actions.ts` | 5 | saveRoutes, resetRoutes, createTemplate, deleteTemplate, restoreTemplate | signedIn, supabaseServer, rpc | lib/editor, lib/journal, lib/pilots, lib/routes, lib/supabase/server, server/asset-usage |
| `apps/web/app/(app)/app/(authed)/projects/[id]/settings/actions.ts` | 7 | setProjectMode, clearProjectDarkOverrides, setCredits, setPostsPerPage, promoteControl, updateSetting, deleteSetting | signedIn, supabaseServer, rpc | lib/editor, lib/entitlement, lib/supabase/server, lib/theme-settings, server/asset-usage |
| `apps/web/app/(app)/app/(authed)/projects/[id]/settings/translations/actions.ts` | 3 | saveOverride, resetOverride, setLanguage | signedIn, supabaseServer | lib/editor, lib/supabase/server |
| `apps/web/app/(app)/app/(authed)/projects/actions.ts` | 4 | createProject, renameProject, duplicateProject, deleteProject | signedIn, supabaseServer, SECRET(supabaseAdmin) | lib/entitlement, lib/plan, lib/projects, lib/style-pack, lib/supabase/server |
| `apps/web/app/(app)/app/(authed)/sites/actions.ts` | 13 | connectSite, dismissInjectionNotice, answerPortal, answerPlan, recheckPlan, recheckConnection, useBrand, skipBrand, disconnectSite, saveKeys, removeToken, testConnection, verifyRoutesAction | signedIn, supabaseServer, SECRET(supabaseAdmin), cron-bearer, pooler/vault, rate/limit, rpc | lib/action-redirect, lib/connect-rule, lib/entitlement, lib/plan, lib/probe-rule, lib/projects, lib/routes-upload, lib/style-pack, lib/supabase/server, lib/zod, server/ghost-admin, server/ghost-admin/admin-rule, server/routes-io, server/routes-upload, server/site-health, server/site-probe, server/site-settings, server/staff-token |
| `apps/web/app/(app)/app/harness/editor/actions.ts` | 14 | harnessReread, harnessSwitch, harnessAddToken, harnessDecline, harnessConfirm, harnessTheme, harnessRoutes, harnessHistory, harnessRestore, harnessAct, harnessCheck, harnessPin, harnessMark, harnessSaw | cron-bearer | lib/connect-rule, lib/deploy, lib/drift, lib/harness, lib/probe-rule, lib/retention, lib/site-switch, server/staff-token |
| `apps/web/app/(app)/app/sign-in/actions.ts` | 4 | sendMagicLink, signOut, startPasskeySignIn, finishPasskeySignIn | supabaseServer, rate/limit | lib/flags, lib/supabase/server |

Inline `'use server'` inside a function body: 0 place(s).
```

```

### Pages — 32 `page.tsx`

| Host | Path | Session call in the page | File |
|---|---|---|---|
| app | `/` | currentUser, supabaseServer | `apps/web/app/(app)/app/(authed)/(dashboard)/page.tsx` |
| app | `/[...unbuilt]` | — | `apps/web/app/(app)/app/(authed)/[...unbuilt]/page.tsx` |
| app | `/account` | currentUser, supabaseServer | `apps/web/app/(app)/app/(authed)/account/page.tsx` |
| app | `/assets` | currentUser, supabaseServer | `apps/web/app/(app)/app/(authed)/assets/page.tsx` |
| app | `/controls` | currentUser | `apps/web/app/(app)/app/(authed)/controls/page.tsx` |
| app | `/kit` | — | `apps/web/app/(app)/app/(authed)/kit/page.tsx` |
| app | `/pilots` | — | `apps/web/app/(app)/app/(authed)/pilots/page.tsx` |
| app | `/projects/[id]/[template]` | — | `apps/web/app/(app)/app/(authed)/projects/[id]/(editor)/[template]/page.tsx` |
| app | `/projects/[id]` | — | `apps/web/app/(app)/app/(authed)/projects/[id]/(editor)/page.tsx` |
| app | `/projects/[id]/routes` | supabaseServer | `apps/web/app/(app)/app/(authed)/projects/[id]/routes/page.tsx` |
| app | `/projects/[id]/settings` | supabaseServer | `apps/web/app/(app)/app/(authed)/projects/[id]/settings/(theme)/page.tsx` |
| app | `/projects/[id]/settings/translations` | — | `apps/web/app/(app)/app/(authed)/projects/[id]/settings/translations/page.tsx` |
| app | `/sites` | currentUser, supabaseServer | `apps/web/app/(app)/app/(authed)/sites/(list)/page.tsx` |
| app | `/sites/brand` | — | `apps/web/app/(app)/app/(authed)/sites/brand/page.tsx` |
| app | `/sites/connect` | — | `apps/web/app/(app)/app/(authed)/sites/connect/page.tsx` |
| app | `/sites/disconnect` | supabaseServer | `apps/web/app/(app)/app/(authed)/sites/disconnect/page.tsx` |
| app | `/sites/keys` | — | `apps/web/app/(app)/app/(authed)/sites/keys/page.tsx` |
| app | `/start` | currentUser | `apps/web/app/(app)/app/(authed)/start/page.tsx` |
| app | `/style-guide` | — | `apps/web/app/(app)/app/(authed)/style-guide/page.tsx` |
| app | `/style-guide/variations` | — | `apps/web/app/(app)/app/(authed)/style-guide/variations/page.tsx` |
| app | `/harness/assets` | — | `apps/web/app/(app)/app/harness/assets/page.tsx` |
| app | `/harness/brand` | — | `apps/web/app/(app)/app/harness/brand/page.tsx` |
| app | `/harness/card` | — | `apps/web/app/(app)/app/harness/card/page.tsx` |
| app | `/harness/connect` | — | `apps/web/app/(app)/app/harness/connect/page.tsx` |
| app | `/harness/editor/[template]` | — | `apps/web/app/(app)/app/harness/editor/[template]/page.tsx` |
| app | `/harness/editor` | — | `apps/web/app/(app)/app/harness/editor/page.tsx` |
| app | `/harness/error` | — | `apps/web/app/(app)/app/harness/error/page.tsx` |
| app | `/harness/keys` | — | `apps/web/app/(app)/app/harness/keys/page.tsx` |
| app | `/harness/pilots` | — | `apps/web/app/(app)/app/harness/pilots/page.tsx` |
| app | `/restore` | signedIn, supabaseServer | `apps/web/app/(app)/app/restore/page.tsx` |
| app | `/sign-in` | currentUser | `apps/web/app/(app)/app/sign-in/page.tsx` |
| www? | `/` | — | `apps/web/app/(marketing)/page.tsx` |

### Layouts (where a guard that redirects must live)

- `apps/web/app/(app)/app/(authed)/(dashboard)/layout.tsx` — currentUser
- `apps/web/app/(app)/app/(authed)/layout.tsx` — currentUser, signedIn, supabaseServer
- `apps/web/app/(app)/app/(authed)/projects/[id]/(editor)/[template]/layout.tsx` — —
- `apps/web/app/(app)/app/(authed)/projects/[id]/(editor)/layout.tsx` — —
- `apps/web/app/(app)/app/(authed)/projects/[id]/layout.tsx` — —
- `apps/web/app/(app)/app/(authed)/projects/[id]/settings/layout.tsx` — —
- `apps/web/app/(app)/app/(authed)/sites/brand/layout.tsx` — pooler/vault
- `apps/web/app/(app)/app/(authed)/start/layout.tsx` — currentUser
- `apps/web/app/(app)/app/harness/editor/layout.tsx` — —
- `apps/web/app/(app)/app/layout.tsx` — —
- `apps/web/app/layout.tsx` — —

### Cron routes (`apps/web/vercel.json`)

- `/api/cron/purge-accounts` at `15 3 * * *` (UTC)
- `/api/cron/site-health` at `40 5 * * *` (UTC)
- `/api/cron/purge-snapshots` at `30 4 * * *` (UTC)
- `/api/cron/prune-artifacts` at `50 6 * * *` (UTC)

### Environment variables the app and packages read (names only; `grep -rhoE "process\.env\.[A-Z0-9_]+"`)

```
      5 process.env.CRON_SECRET
      1 process.env.GITHUB_SHA
      2 process.env.INFLOZO_CANVAS_V
      2 process.env.INFLOZO_HARNESS
      4 process.env.NODE_ENV
      6 process.env.RESEND_API_KEY
      6 process.env.RESEND_FROM
      5 process.env.SUPABASE_DB_POOLER_URL
      2 process.env.SUPABASE_PUBLISHABLE_KEY
      2 process.env.SUPABASE_URL
      2 process.env.VERCEL_GIT_COMMIT_SHA
```

`NEXT_PUBLIC_*` variables: **none** — the grep returns nothing

### Migrations — 31 files in `supabase/migrations/`

| File | Tables created | Policies created | SECURITY DEFINER functions | Grants / revokes | Buckets |
|---|---|---|---|---|---|
| `20260904120000_complete_schema.sql` | public.profiles, public.passkey_labels, public.sites, private.site_credentials, public.site_snapshots, public.projects, public.project_templates, public.project_template_prefs, public.custom_templates, public.deployed_template_names, public.custom_settings, public.translation_overrides, public.routes_config, public.assets, public.asset_usages, public.deploy_jobs, public.deploys, public.project_site_bindings, public.exports, public.template_binding_checklist, public.edit_locks, public.subscriptions, public.renewal_reminders, public.entitlements, private.billing_events, public.checkout_consents, public.suggestions, public.suggestion_votes, public.notifications, public.project_treatments, public.feature_flags, private.credential_audit | 17 | 7 | 43 | assets |
| `20260907120000_drop_passkey_labels.sql` | — | 0 | 0 | 0 | — |
| `20260907150000_account_deletion_window.sql` | — | 0 | 4 | 4 | — |
| `20260907200000_vault_secret_lifecycle.sql` | — | 0 | 2 | 1 | — |
| `20260909180000_credential_audit_and_key_id.sql` | — | 0 | 0 | 0 | — |
| `20260911100000_sweep_constraints.sql` | — | 0 | 0 | 0 | — |
| `20260919120000_doc_sync_and_template_key_shape.sql` | — | 0 | 2 | 2 | — |
| `20260922120000_page_two_template_keys.sql` | — | 0 | 0 | 0 | — |
| `20260926120000_paywall_template_key.sql` | — | 0 | 0 | 0 | — |
| `20260929120000_session_guard.sql` | — | 0 | 2 | 3 | — |
| `20261004120000_sync_style_pack_preset.sql` | — | 0 | 1 | 2 | — |
| `20261004200000_sync_style_pack_packs.sql` | — | 0 | 1 | 2 | — |
| `20261010120000_delete_custom_setting.sql` | — | 0 | 0 | 2 | — |
| `20261016120000_card_designs.sql` | — | 0 | 1 | 2 | — |
| `20261018120000_routes_fallback.sql` | — | 0 | 0 | 0 | — |
| `20261019120000_deploy_wizard.sql` | — | 0 | 0 | 0 | — |
| `20261020120000_preflight_facts.sql` | — | 0 | 0 | 0 | — |
| `20261021120000_edit_lock_page.sql` | — | 0 | 0 | 2 | — |
| `20261022120000_staff_token_decline.sql` | — | 0 | 0 | 0 | — |
| `20261027120000_backup_gate.sql` | — | 0 | 0 | 0 | — |
| `20261027120100_snapshot_cancel.sql` | — | 1 | 0 | 0 | — |
| `20261028120000_snapshot_orphans.sql` | — | 0 | 0 | 0 | — |
| `20261125120000_pin_version.sql` | — | 0 | 0 | 2 | — |
| `20261125120100_deploys_accepted_at.sql` | — | 0 | 0 | 0 | — |
| `20261126120000_site_snapshots_theme_version.sql` | — | 0 | 0 | 0 | — |
| `20261130120000_deploys_edits_sha256.sql` | — | 0 | 0 | 0 | — |
| `20261201120000_template_binding.sql` | — | 0 | 0 | 0 | — |
| `20261209120000_asset_quota.sql` | — | 0 | 2 | 6 | — |
| `20261209120100_assets_server_only.sql` | — | 0 | 0 | 0 | — |
| `20261209120200_asset_replace.sql` | — | 0 | 0 | 4 | — |
| `20261209120300_asset_replace_shrinks.sql` | — | 0 | 0 | 2 | — |

### Every `create policy` in the migrations — 18 statements

| Table | Policy | Migration |
|---|---|---|
| `public.` | %1$s_owner | `20260904120000_complete_schema.sql` |
| `public.` | %1$s_owner_read | `20260904120000_complete_schema.sql` |
| `public.` | %1$s_parent_owned | `20260904120000_complete_schema.sql` |
| `public.deploy_jobs` | deploy_jobs_owner_cancel | `20260904120000_complete_schema.sql` |
| `public.deploy_jobs` | deploy_jobs_owner_cancel | `20261027120100_snapshot_cancel.sql` |
| `public.notifications` | notifications_owner_mark | `20260904120000_complete_schema.sql` |
| `public.notifications` | notifications_owner_read | `20260904120000_complete_schema.sql` |
| `public.profiles` | profiles_owner | `20260904120000_complete_schema.sql` |
| `public.profiles` | profiles_owner_update | `20260904120000_complete_schema.sql` |
| `public.suggestion_votes` | votes_owner | `20260904120000_complete_schema.sql` |
| `public.suggestion_votes` | votes_public_count | `20260904120000_complete_schema.sql` |
| `public.suggestions` | suggestions_author_update | `20260904120000_complete_schema.sql` |
| `public.suggestions` | suggestions_author_write | `20260904120000_complete_schema.sql` |
| `public.suggestions` | suggestions_public_read | `20260904120000_complete_schema.sql` |
| `public.template_binding_checklist` | tbc_owner_mark | `20260904120000_complete_schema.sql` |
| `storage.objects` | assets_owner | `20260904120000_complete_schema.sql` |
| `storage.objects` | suggestion_images_owner_manage | `20260904120000_complete_schema.sql` |
| `storage.objects` | suggestion_images_owner_write | `20260904120000_complete_schema.sql` |

