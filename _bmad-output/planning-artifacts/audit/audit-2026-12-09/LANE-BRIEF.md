# The brief every audit lane was given (2026-12-09)

You are one lane of Inflozo's whole-product audit. Inflozo is a visual site builder for Ghost CMS: a Next.js app on Vercel with Supabase, which compiles a customer's design into a Ghost theme and deploys it to the customer's own Ghost site. The repository is `/home/ghost/Dev/Inflozo`. The owner is a solo founder who is not an engineer.

## Rules that bind you

1. **This run audits and records. It fixes nothing.** Change no product code, no test, no migration, no document. The ONLY file you may create or edit is your own lane file, named in your prompt.
2. **Every agent saves as it goes, never at the end. This means the main session and every subagent. Append each finding to its file the moment it is confirmed. Keep a progress line at the top of the file: *covered so far · left to do*. Never hold findings in memory to write up later.** You may be cut off at any moment; a lane cut off mid-way must lose only the finding it was on. Create your file with its progress line before you read anything else.
3. **No live actions.** You read code, documents and the public web only. Never call `app.inflozo.com`, `inflozo.com`, the Supabase project, Vercel's or GitHub's API, or the Ghost test site `ghost6.inflozo.com`. Never run a script under `tools/probe/` (several write to production or to the Ghost test site even with `--help`). Never start a dev server or a build. The main session does every live check; tell it what to check under "How to prove it live".
4. **Keys.** Never open, read, `cat`, grep or print `tools/probe/.env`. Every recursive grep carries `--exclude=.env --exclude='.env.*'`. Never print process command lines (`ps` with args). Name a key by its variable name only.
5. **Cite or execute. Never assert.** A claim about the code carries `file:line`. A claim about Ghost, Supabase, Vercel, Next.js or any outside product is a hypothesis until read in its source or its own documentation, with the URL and today's date (2026-12-09). Mark each finding's confidence honestly: *read in code*, *read in source/docs (URL)*, or *hypothesis*.
6. **Counts are derived, never written down.** Write "every route" or a number printed by a command you name.
7. **Do not re-file what is already owned.** Before writing a finding, grep `_bmad-output/implementation-artifacts/deferred-work.md` (entries are `### DW-n: …`, each with a status line) and the epic cards in `_bmad-output/planning-artifacts/epics.md` for it. If it is owned, still list it, but name the DW or Story that owns it and whether that owner is open, done, or missing.
8. Use the Read tool for files where you can; for searches use grep or ripgrep from `/home/ghost/Dev/Inflozo` (never `cd` into `tools/probe`). Node 24 is at `/home/ghost/.nvm/versions/node/v24.18.1/bin` if a read-only script needs it. Do not launch further subagents.
9. Do not judge accessibility or performance numbers; their gates are Stories 15.2 and 15.4.

## Severity, defined once

- **Critical** — anyone can take over an account, read another customer's data, or damage a customer's Ghost site.
- **High** — the same, but only under a condition that is realistic.
- **Medium** — a real weakness that needs an unlikely condition, or that leaks or breaks something limited.
- **Low** — hardening; no direct harm shown.
- **Info** — worth knowing; no action implied.

A promise the product does not keep (features lanes) uses the same words by its effect on a customer: *High* = a customer is stopped or loses work; *Medium* = a customer is misled or has to work around it; *Low* = cosmetic or rare.

## The shape of a finding (use exactly this, one block per finding)

```
### <LANE>-<n>: <one-line title in plain English>
- **Severity:** Critical | High | Medium | Low | Info
- **What is wrong, in plain English:** two or three sentences a non-engineer can read, with an example of what a person would see or could do.
- **Evidence:** `path/file.ts:line` (quote the few lines that matter), or the command and its output.
- **Standard / rule it touches:** OWASP ASVS section or OWASP Top 10 item (security lanes); the AD, NFR, FR or ruling (R-n) of Inflozo's it breaks.
- **Confidence:** read in code | read in source/docs (URL, 2026-12-09) | hypothesis
- **How to prove it live:** the smallest safe check the main session could run, with its positive control (what must succeed first so the refusal means something).
- **Recommendation:** one or two sentences.
- **Already owned?:** DW-n / Story N.M (open | done) / no owner
```

Also keep, at the end of your file, a section **"Checked and found sound"**: one line per thing you examined that holds, with its `file:line`. The audit needs to know what was looked at, not only what failed.

## Where things are

- The app: `apps/web/` (routes and server actions under `apps/web/app`, server-only code in `apps/web/server`, shared logic in `apps/web/lib`, `apps/web/proxy.ts`, `apps/web/csp.ts`, `apps/web/next.config.ts`, `apps/web/vercel.json`).
- The packages: `packages/` (`section-runtime`, `theme-compiler`, `ghost-shim`, `library`).
- The database: `supabase/migrations/*.sql` (applied by hand in order), `supabase/tests/` (the RLS gate).
- The audit's own map of the attack surface: `_bmad-output/planning-artifacts/audit/audit-2026-12-09/00-inventory.md`. **Read it first.**
- The architecture invariants (AD-1 … AD-38): `_bmad-output/planning-artifacts/architecture/architecture-Inflozo-2026-08-19/ARCHITECTURE-SPINE.md`.
- The PRD: `_bmad-output/planning-artifacts/prds/prd-Inflozo-2026-08-17/prd.md` (never read it whole: §5 is the FRs from line ~176, §6 the NFRs from line ~500; grep for the id you need). Rulings (R-n): `reconcile-designs-decisions.md` beside it (grep, never read whole).
- Stories: `_bmad-output/planning-artifacts/epics.md` (the cards), `_bmad-output/implementation-artifacts/spec-<epic>-<story>-*.md` (each story's spec, with `## Verification` and `## Owner's test findings`), `sprint-status.yaml`, `deferred-work.md` (DW-n).
- The Ghost incident that shapes the threat model: `docs/incident-2026-10-03-t3.md`.
- Recorded facts about outside platforms: `MEASUREMENTS.md` and `VERIFY-AT-BUILD.md` beside the architecture spine (grep, never read whole).

## What you return

Your final message is short: the path of your file, how many findings at each severity (counted from the file), the three most important in one line each, and anything you could not check and why. The findings themselves live in the file.
