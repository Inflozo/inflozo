You are running Inflozo's **whole-product audit**. It covers four things: **security**, **whether the built features do what was promised**, **what other site builders offer**, and **what Inflozo could add**. It ends with **one file of findings**, plus **Epic 16** and its starting **Story 16.1** in the plan. Story 16.1 will read the file with the owner, ask him what to build, and create the next epics through BMAD.

**This run audits and records. It fixes nothing.** It changes no product code, no migration and no live setting. Its only live writes are the throwaway accounts in §2, made with the owner's go and deleted at the end. A finding that needs a fix is written down. It is never patched here.

**The run has two parts.** §2 is **the upfront sitting**: the owner is awake, and **everything** this run needs from him is asked or done there. Everything after it is **unattended**: he is asleep, and nothing waits for him (§0, *Overnight*).

## 0. Rules for this run

- Read `CLAUDE.md` and `docs/project-context.md` first. They bind you: the seven standing rules, R-74, R-80 to R-84, R-99, R-238, and the rules about keys. Your memory index is loaded too. Follow every limit in it. These notes matter most here: *grep-excludes-probe-env*, *test-site-writes-need-in-session-go*, *production-read-refusal-poisons-bash*, *t1-429-hold-is-an-hour*, *rls-session-from-a-script*, *supabase-signout-is-global*, *plant-addresses-and-ghost-theme-list*, *foreign-uncommitted-edits-stage-own-hunk*, *headless-browser-tooling*, *ghost-source-from-npm-tarball*.
- **Keys.** Read a key only into a command's environment. Never `cat`, `echo`, `printenv` or print one. Record a key by its variable name only. Every grep runs with `--exclude=.env`. When you look at processes, print `comm` only. If a value leaks into output, record which key must be rotated at the top of the morning summary.
- **Cite or execute. Never assert** (standing rule 1). A claim about Ghost, Supabase, Vercel, Next.js, Dodo, Resend or a competitor is a hypothesis until it is executed, read in source, or sourced with a URL and an access date.
- **A result whose control did not pass is not a result** (standing rule 2). Every live test runs its positive control first. Example: account A opens **its own** project (200) before trying B's (expect 403 or 404). A test whose control fails is voided and reported as voided.
- **Counts are derived, never written down** (standing rule 4). Write "every route", "each lane", or a number printed by the command that produced it.
- **Never edit a `record` document** (standing rule 5). The audit file you write is itself a `record` from the moment you commit it.
- **Every question to the owner has R-83's shape:** plain English, an example, numbered options, one marked **(RECOMMENDED)**.
- **Never give an Inflozo, T1 or customer credential to a competitor's tool.** Never connect T1 or any Ghost site to one.
- **Never spend money or credits in a competitor's tool.** PixelGlass charges credits that cost money. Never press anything that generates, builds, exports or upgrades there, and nothing else that shows a price or a credit cost. If you cannot tell whether an action costs, do not press it. Write down what it would cost, read from the screen.
- **Subagents.** Each gets a narrow brief: its goal, the files to read, what is already ruled out, and the file to write. It writes its findings to that file the moment they land and returns only a short summary. Subagents read code, docs and the public web. **Every live action runs in this main session, never in a subagent:** production calls, T1 calls, throwaway accounts, competitor logins. No subagent reads `tools/probe/.env`.

### Interruptions — the owner's plan expires at 06:30 IST on 2026-12-10 (01:00 UTC)

The run **will** be cut off then, and again by anything else that ends a session. **An interruption must never void work already done.** So:

- **Every agent saves as it goes, never at the end.** This means the main session and every subagent. Append each finding to its file the moment it is confirmed. Keep a progress line at the top of the file: *covered so far · left to do*. Never hold findings in memory to write up later. **Put this rule word for word in every subagent's brief.** A subagent cut off mid-lane then loses only the finding it was on.
- **Only durable places.** Notes and findings go in the audit folder. Browser profiles go in `tools/probe/out/audit/profiles/<tool>/`, and screenshots and other run output in `tools/probe/out/audit/shots/`. Both are gitignored and never committed. **Never use the session scratchpad:** a new session cannot see it.
- **`STATUS.md` is updated after every step, not only every phase.** It holds: his answers word for word; the phases done; each lane as *done* or *partial* (with what is left); and the live state still out there (throwaway accounts, the T1 connection, signed-in profiles). It is the one file a resume reads first.
- **Check the clock** (`TZ=Asia/Kolkata date`) at every phase boundary. **From 06:00 IST**, start no live action that would be left half-done: no new account, no connect, no sign-in. Finish the step you are on, save everything, and update `STATUS.md`. (If today is already past 2026-12-10, this deadline has passed; ignore it.)
- **Nothing is committed or pushed before §10.** Files on disk survive an interruption, while a partial commit would put an unfinished record on `main`. Resuming is §12.

### Overnight — from the good-night line in §2 to the end

- **Never wait for the owner, and never end your turn on a question.** Work through every phase to the commit and the morning summary.
- **A decision that is genuinely his and only appears now** (standing rule 6): take the option that changes least and risks nothing, and never the riskier one. Write it under `## Questions for the owner` at the end of `epics.md` in R-83's shape, with `**Ruled:** _(awaiting the owner)_` and a line *"Taken for now, overnight: option N, because …"*. Then keep going.
- **A live action the permission check refuses:** do not retry it another way (no other tool, script or subagent). Record it under *Not tested and why*, and keep going.
- **A competitor session that expires, or a captcha or 2FA that appears:** stop that walk, never bypass it, finish that tool from public material, and record it under *Not tested and why*.
- **A Critical or High security finding** is handled the way §2's Q2 ruled. Nothing is fixed in this run.
- **A gate that stays red** after you have fixed what is yours: never push it. Leave the work in the tree, update `STATUS.md`, and put it first in the morning summary.
- **Another session's edits appearing in the tree:** stage only this run's own files and hunks, and never revert theirs.

## 1. The owner's rulings for this run (2026-12-09, in his words)

Record each one in §10 as the next free R-number, in the shape `reconcile-designs-decisions.md` already uses (title, "ruled option N (owner, 2026-12-09, in his words …)", Why, The rule, Declined, Targets).

- **(a) Live testing — "Code + gentle live".** *"Read all the code, then run careful live tests using throwaway accounts it creates and deletes afterwards. No flooding, no fuzzing, read-only on the Ghost test site T1. It asks your go once before the first live test."* Declined: *Code only*; *Full pen-test* (flooding rate limits, fuzzing).
- **(b) Research breadth — "Ghost deep + mainstream light".** *"Every Ghost builder it can find, studied in depth (features, pricing, changelogs, forum complaints). Then a lighter pass over about five mainstream builders, looking only for ideas that would fit Inflozo."* Declined: *Ghost builders only*; *Ghost + mainstream deep*.
- **(c) Competitor access — "I'll give competitor logins".** Public material and any editor that opens without signing up, plus the trial or paid accounts he puts in `tools/probe/.env` as `COMPETITOR_<TOOL>_URL / _EMAIL / _PASSWORD`, used read-only. Nothing is ever signed up for in his name. Declined: *public + no-signup tools only*; *public pages only*. **His note, the same day:** Ectobuilder signs in with an email and password. Fantasma and PixelGlass sign in by magic link with no password, so he signs in himself in a window the run opens. PixelGlass's credits cost money, so none is spent.
- **(d) When Story 16.1 runs — "At the very end".** *"16.1 waits until Epic 15 is done. The audit file is still written now, but nothing it finds changes the plan before launch."* Declined: *right after Story 8.5*; *audit now, decide later*.
- **(e) The ask itself.** A new epic after every existing one, whose starting story reads this audit, asks him what to build, suggests, and then creates further epics and stories through the proper BMAD chain with no shortcuts. Its story does no implementing.
- **(f) One sitting, then unattended.** *"Whatever is required from me for this prompt's work can you ask upfront because after that I will go to sleep and you can continue working on it. … This applies only for the work to be done as part of this prompt … Not the actual work that will be done as part of the stories that are created."* So §2 asks everything at once, and the rest of this run never waits for him. Story 16.1 and every story after it ask him in the normal way.
- **(g)** His answers in §2 are recorded as rulings too, in the same shape.

## 2. The upfront sitting — the owner is awake for this part only

Be quick, and ask nothing outside this list. Take the steps in this order.

1. **The working tree.** `git status`. If another session has uncommitted edits, ask: 1. stop now, and he pastes the prompt again once that story's phase is committed **(RECOMMENDED)**; 2. go ahead, staging only this run's own files and hunks.
2. **Make the audit folder first, so every later step has somewhere to save.** Create `_bmad-output/planning-artifacts/audit/audit-<today>/`. Write this prompt into it verbatim as `PROMPT.md`, and write the first `STATUS.md`. **Add the catalogue rows now:** a `GROUPS` row in `tools/doc-audit.py` for `planning-artifacts/audit/` (status `record`) and one for `planning-artifacts/research/`. A run cut short then never leaves the documentation gate red for the next session.
3. **Ask the remaining questions together, in one message,** each in R-83 shape:
   - **Q1 — the live go.** First check that the `+alias` addresses are not already on production. List every live action this run will take:
     1. create two or three throwaway production accounts (`umngkmr+audit-a`, `+audit-b`, `+audit-c`), and delete them at the end the way the `tools/probe/plant-*.mjs` plants are cleaned up (read those scripts first);
     2. connect T1 to one throwaway account to test cross-account isolation (read-only on T1: **no deploy, no theme upload, no T1 setting changed**), and disconnect it at the end;
     3. walk the live app as a stranger with a throwaway account (sign in, first run, connect, place sections, style pack, preview), stopping before Deploy;
     4. send small, bounded requests that should be refused (§5's live step);
     5. log in to each competitor, read-only, spending nothing.

     Options: 1. all of the above **(RECOMMENDED)**; 2. all but the competitor logins; 3. none, code and public research only.
   - **Q2 — a serious security hole found overnight.** Example: *account A can open account B's project by changing a number in the address.* Options:
     1. record it at the top of `AUDIT-FINDINGS.md` and the morning summary, with the hotfix question waiting under *Questions for the owner* in `epics.md`; nothing else happens until he reads it **(RECOMMENDED)**;
     2. the same, and also add it to the card of the story that owns that area now, as a dated "*(given an owner by the audit …)*" clause, so it is not left for Epic 16;
     3. leave it for Epic 16, as ruling (d) has it.
   - **Q3** — anything else this run would otherwise have to ask later. If you can foresee no such question, ask none.
4. **The sign-ins, now, while he is awake** (only what Q1 allowed). Use Playwright from the repo with Node 24 (see *headless-browser-tooling*), with one persistent profile folder per tool in `tools/probe/out/audit/profiles/<tool>/` (gitignored), never in the scratchpad.
   - **Ectobuilder** (`_EMAIL` and `_PASSWORD` filled): sign in headless, reading the two values only into the script's environment. If a captcha or 2FA appears, he is awake, so ask him.
   - **Fantasma, PixelGlass** (only `_URL` filled): open a **headed** browser on that tool's profile at its sign-in page. Tell him in one line: *type your email in that window, then copy the link from the email into that window's address bar, and say "signed in"*. Never ask him to paste the link into the chat. If no display is available, ask him how to proceed now.
   - Confirm each tool reaches a signed-in page, and close the windows. Overnight, reuse the profiles headless.
5. **The throwaway accounts, now** (only if Q1 allowed). Create them and sign each in from a script (*rls-session-from-a-script*), and connect T1 to one. If any of this fails, it fails while he can still answer. Write each one into `STATUS.md` the moment it exists.
6. **Record his answers** to Q1–Q3 in `STATUS.md` word for word, as soon as he gives them.
7. **Say exactly:** *"That's everything I need. You can go to sleep. If I stop when your plan renews at 6:30 AM IST, nothing is lost: after renewing, type `continue` here. When I finish, read my summary; anything waiting on you is at the top of AUDIT-FINDINGS.md and at the end of epics.md."* **From here, §0's *Overnight* rules hold.**

## 3. Reading (overnight, first)

Record what is audited:
- `git rev-parse HEAD`;
- the live production deployment and its commit (Vercel READY, read with `VERCEL_*`);
- the latest CI runs on `main` for every workflow in `.github/workflows/` (read with `GITHUB_TOKEN`).

If HEAD is not what is deployed, say which one each finding was made against.

Then read the following. The PRD is read by section, never whole:
- `INDEX.md`, `HANDOVER.md`, and `build-sequence.md` step 7;
- `epics.md`'s Epic List, Epic 15 and *Questions for the owner*;
- `sprint-status.yaml`, and `deferred-work.md` (every open DW);
- `ARCHITECTURE-SPINE.md`;
- the PRD's §2 (principles), §5 (FR headings), §6 (NFR-3, NFR-4, NFR-8, NFR-9), Appendix F (plans and limits) and Appendix G (deferred);
- `MEASUREMENTS.md`, `VERIFY-AT-BUILD.md`, and `docs/incident-2026-10-03-t3.md`.

**How the phases run.** Phase A comes first. Then Phase B's code lanes, Phase C's lanes and Phase D's research are independent, so launch them together. The live steps follow in this main session, using what §2 allowed.

## 4. Phase A — the inventory (main session) → `00-inventory.md`

Derive everything from the code. Copy no list from a document.
- **What is built.** Stories `done` in sprint-status; epics in flight; epics not started. The audit tests what is built and judges the plan for the rest.
- **The attack surface.** Every route and server action under `apps/web/app` (count them with `find`), and for each one: who may call it, what it reads and writes, which keys it uses (secret key, pooler, Vault, Ghost Admin), and its rate limit. Add every cron route and its bearer, every webhook, `apps/web/proxy.ts`, `next.config.ts`, `csp.ts`, `vercel.json`, every Storage bucket and its policies, every migration in `supabase/migrations/` and every RLS policy, every third party the browser talks to, and every `NEXT_PUBLIC_*` variable (names only).
- **What Inflozo does to a customer's Ghost site.** Every Admin API call and every staff-token call, and what each one can change.

## 5. Phase B — security (subagents for code, then the main session for live)

**Code lanes, run in parallel.** Each lane writes `security/<lane>.md`. Anchor each finding to the current OWASP ASVS or OWASP Top 10, and to the AD or NFR it breaks. Give each finding its file:line evidence, a severity (scale in §8), and how it could be proved live.

- **S1 Sign-in and sessions.** Magic link, passkeys (WebAuthn: origin and RP ID checks, challenge single-use and expiry), email change, sign out everywhere, account deletion and the purge, cookie flags, CSRF on server actions and route handlers, open redirects through any `next=` or return URL, and account enumeration through the sign-in replies.
- **S2 Who can reach what.** RLS on every table against AD-6, AD-7, AD-8, AD-9 and AD-31. Every code path that uses the secret key, the pooler or `service_role`, and whether it re-checks ownership before acting. Every route that takes an id (projects, assets download/link/rename/replace, deploys, history, the lock route): can another account's id be used? Storage policies against AD-32, and every signed-URL lifetime (R-329's 7-day link included). PostgREST's exposed schemas and what the publishable key can do.
- **S3 Secrets and Ghost credentials.** Vault use and the Admin chokepoint (`apps/web/server/ghost-admin/`), JWT minting (lifetime, audience), the staff token's full-Administrator scope and whether FR-C3 discloses it. Secrets in logs, in Sentry, in error envelopes (AD-24), in the client bundle (build it, then grep `.next/static` for secret-shaped strings), and in git history (read-only scan; report, never rewrite). NFR-3's "no Admin key ever reaches a theme".
- **S4 Untrusted input reaching an interpreter** (AD-36, AD-5). The theme compiler (Handlebars injection, brace-safe emission, the `{{#get}}` filter rule from the T3 incident), text-plus-marks (AD-4), SVG sanitisation and upload checks (type sniffing, size, decompression bombs, FR-K2), the routes.yaml upload, code-injection fields, the canvas iframe (sandbox attributes, `postMessage` origin checks), and CSP (`csp.ts`, `tools/probe/csp`). One question above the rest: **can anything a customer types reach another customer's site, or turn a theme Inflozo ships into the weapon T3 was hit with?**
- **S5 Platform and supply chain.** Security headers (CSP, HSTS, frame-ancestors, Referrer-Policy, Permissions-Policy). Vercel preview deployments: are they public, and which database do they reach? Cron bearers (`CRON_SECRET`), Dodo webhook signature and replay checks if billing exists yet, Supabase Auth settings read with `SUPABASE_ACCESS_TOKEN` (OTP expiry, redirect allow-list, rate limits). `pnpm audit --prod`, plus open GitHub security alerts read with `GITHUB_TOKEN` (DW-430 owns some of these: cross-reference, do not re-file). CI workflow permissions, third-party actions pinned by SHA, secrets in logs. The installed Next.js, React and Supabase versions against their own published security advisories (cite each advisory). NFR-3's deploy and upload rate limits.
- **S6 The customer's Ghost site and privacy.** Can an Inflozo bug damage a customer's site? Check the backup gate, drift, rollback, restore original, the routes overwrite and theme deletion. AD-38 (no member data server-rendered). NFR-8: no analytics or telemetry in the app, and no third-party tracker anywhere. Load the built pages and list every third-party request.
- **S7 NFR evidence, the BMAD way (main session, once the lanes are back).** Run `/bmad-testarch-nfr` over NFR-3, NFR-4, NFR-8 and NFR-9 against the evidence that exists. Use its headless mode where it has one. Answer its menus from this prompt. A choice that is the owner's follows §0's *Overnight* rule. Its report goes in this folder.

**Live checks (main session, only what Q1 allowed).** Prove each High or Critical code finding live where that is possible, with a control. Also run these checks: cross-account reads and writes with accounts A and B on every id-taking route from the inventory, server actions included; response headers; source maps served in production; anything exposed under `/_next`, `/.well-known` or `/api`; whether the sign-in reply differs for an account that exists and one that does not. **Limits that bind:** never more than the documented limit + 2 requests to show a rate limit exists, and only from a throwaway account. **Never test any auth-email rate limit live.** Supabase's email limit is project-wide, and tripping it could lock the owner out of signing in. Read that config instead. Never call T1's Content API in a loop (the hour-long 429 hold). If a `signOut` is ever needed, use `scope: 'local'` only. Every live check goes in `security/live.md`: command (keys by name), control result, test result, verdict.

**An adversarial verifier.** Give a fresh subagent only the lane files and the code, without your reasoning, and ask it to refute every Critical and High finding. A finding it refutes is downgraded or dropped, and the reason is kept.

## 6. Phase C — do the built features do what was promised? (subagents, one per built epic)

For each epic with `done` stories, one lane writes `features/epic-<n>.md`. It reads that epic's cards, the specs' `## Verification` and `## Owner's test findings`, and today's code. It reports:
- any acceptance criterion the code no longer meets: regressions, dead code paths, a ruling not yet in the code (the ledger's ☐ targets);
- open DW entries whose owning story is `done` or who have no owner at all;
- dead ends a user can reach: an error with no way out, a control that does nothing, copy that names something that does not exist (R-170's one name per thing).

The main session adds **the stranger's walk** (Q1 item 3) to `features/live-walk.md`: every point of friction, timed roughly, with screenshots in `tools/probe/out/audit/shots/`, never committed. It also adds the latest CI results for every workflow (check, rls, matrix, themes, fidelity, keyboard). **Accessibility and performance are not re-measured here.** Their gates exist (Story 15.2, Story 15.4). Name them under *Not tested and why*.

## 7. Phase D — other builders and what Inflozo could add (`/bmad-deep-recon`, Run mode)

Invoke `/bmad-deep-recon` in **Run** mode, type **competitive**, decision shape **explore**, headless. The decision it serves: *which features and fixes should Inflozo add after launch to win Ghost publishers from the other builders?* The scope is already ruled (§1 b, c), so skip its opening questions and checkpoints; the owner is asleep. Its run folder is its own default under `_bmad-output/planning-artifacts/research/`. Keep its firewall: research subagents get no project files.

- **Ghost builders, in depth.** Start with Fantasma (fantasma.io), Ectobuilder, PixelGlass (pixelglass.co) and Defalt. Then **find the rest**: forum.ghost.org (the Marketplace category and the builder threads), Product Hunt, GitHub, Reddit r/Ghost, and Ghost's own marketplace of customisable themes. For each one record: positioning and audience; pricing and plan limits; the editing model (inline or form, drag and drop, AI generation); the size of the section library and its style controls; how it gets to Ghost (zip export, publish by API, and **which Ghost credential it asks for**); coverage of Ghost features (members, tiers, newsletters, Portal, search, comments, translations, routes, custom templates, Koenig cards); AI features (Ectobuilder's MCP connector, PixelGlass's credits); analytics integrations; versioning and rollback; importing an existing theme; lock-in and hand-editable output; accessibility and performance claims; docs and support; how fast its changelog moves; and **what its users complain about**.
- **Ghost itself.** Ghost's changelog and roadmap: what Ghost 6 has shipped or deprecated that a theme builder must support or can now offer.
- **User voice.** Forum and Reddit threads where Ghost publishers ask for a builder or complain about customising themes.
- **Mainstream, light.** Webflow, Framer, Wix Studio, Elementor and Beehiiv's site builder. Only the ideas that could fit a **Ghost theme** with Inflozo's principles.
- **Logged-in walks (main session), on the profiles signed in at §2.** Read only, everywhere: never publish, generate, export, upgrade, buy, invite or connect a site, and never spend a credit (§0). Write notes in `competitors/<tool>.md` as you go, one screen at a time. Keep screenshots in `tools/probe/out/audit/shots/` and never commit them.
- **Never copy.** Record the feature and the idea, never their words, designs or code. Inflozo's surfaces come only from its own design export (R-74).

## 8. Phase E — the one file Story 16.1 reads: `AUDIT-FINDINGS.md`

Write it in plain English for the owner first and an engineer second. Front matter: `status: record`, the date, the commit and deployment audited, what was live-tested, and what was not.

1. **Waiting on you** — first, and only if there is any: each Critical or High security finding with its question (Q2's ruling), each overnight decision taken provisionally, and any key to rotate.
2. **In plain English** — at most ten lines: how safe it is, what is broken, and the three biggest openings against other builders.
3. **Severity, defined once.** *Critical*: anyone can take over an account, read another customer's data, or damage a customer's Ghost site. *High*: the same, but only under a condition that is realistic. *Medium*, *Low* and *Info* follow. Ideas use *Must / Should / Could / Won't*, an effort of S/M/L, and a principle fit against PRD §2.
4. **The findings table.** One row per finding with a stable ID: `SEC-n` security, `FEAT-n` a promise not kept, `OPS-n` reliability and operations, `GAP-n` something other builders do that Inflozo does not, `IDEA-n` a new idea. Columns: ID · title · severity or priority · evidence (file:line, or command + output with keys by name, or URL + access date) · **how it was confirmed** (*executed live with a control*, *read in code*, *sourced*, or *hypothesis*) · recommendation · the document it would change (FR, NFR, AD, EXPERIENCE.md) · already owned? (DW-n or Story N.M: cross-reference, never re-file) · Ghost feasibility (*executed on T1*, *read in source*, or *hypothesis*) · whether a ruling or Appendix G already declined it (name the R-number).
5. **The comparison matrix.** Each capability: Inflozo (built / planned in Epic N / not planned) against each builder, every cell sourced.
6. **Draft questions for Story 16.1**, in R-83 shape, grouped by theme. They are **not asked in this run**.
7. **Not tested and why.**

**Each Critical or High security finding** gets an R-83 question under `## Questions for the owner` at the end of `epics.md`, with `**Ruled:** _(awaiting the owner)_`. Options: 1. a Hotfix in its own session, before anything else ships **(RECOMMENDED for Critical)**; 2. add it to an existing story's card, which you name; 3. leave it for Epic 16. If Q2 ruled option 2, also add the dated clause to that story's card now. Do not fix anything yourself.

## 9. Phase F — Epic 16 and Story 16.1 in the plan

Write them as `/bmad-create-epics-and-stories` would, in `epics.md`'s own shape.

- **Epic List:** add `### Epic 16: After the Audit — What Inflozo Builds Next`. Goal: the owner reads what the audit found, decides what Inflozo builds after launch, and that decision becomes new epics and stories through BMAD's own chain. **FRs covered:** none; its one story writes the ones that follow. Runs after Epic 15 (cite ruling (d)'s R-number). The new stories follow AD-26's post-launch path (Test first).
- **The epic's section** goes after Epic 15's and before `## Validation`, with this card, numbers and paths filled in:

> ### Story 16.1: Read the audit with the owner, and plan what comes next
>
> As the owner,
> I want the audit's findings re-checked, explained to me, and turned into a plan only after I decide,
> So that what Inflozo builds after launch is my choice, made from evidence, and planned the BMAD way.
>
> **Acceptance Criteria:**
>
> **Given** sprint-status.yaml
> **When** this story's Create runs
> **Then** it refuses to plan while any Epic 15 story is not `done`, and names which ones (R-⟨d⟩)
>
> **Given** `⟨audit folder⟩/AUDIT-FINDINGS.md` and the research run it cites
> **When** the Create runs
> **Then** it reads both whole and re-checks every finding against that day's code and live product. Each is marked *still open*, *fixed by Story N.M* (with the commit), *changed* or *no longer applies*, with evidence, in the spec's own `## The audit re-checked` table. The audit file is a record and is never edited.
> **And** a competitor or Ghost claim older than the research pack's freshness window is refreshed with `/bmad-deep-recon`'s refresh intent on the same run folder before the owner sees it. If he rules not to refresh, it is shown with its date and marked stale.
>
> **Given** the re-checked findings
> **When** they are put to the owner
> **Then** they are grouped into themes: security first, then broken or missing behaviour, then new features. Each theme is one question under `## Questions for the owner` in R-83's shape, with an example of what a customer would see, numbered options (1. the recommended set **(RECOMMENDED)** · 2. all · 3. none · 4. pick by number), and `**Ruled:** _(awaiting the owner)_`. Inside a theme, every item carries a one-line recommendation (build now · later · never) and why, its effort, and its source.
> **And** an item that an earlier ruling or PRD Appendix G declined is shown with that ruling's number, and the question asks whether to reopen it. It is never offered as new.
> **And** each item's Ghost feasibility is stated (*executed on T1*, *read in Ghost's source*, or *hypothesis*). Before an item the owner picks enters the PRD, a hypothesis is settled: executed on T1, read in source, or put to the Ghost Build Room (`/bmad-party-mode --party ghost-build-room`).
>
> **Given** every question is ruled (the Record prompt writes each `Ruled:` line)
> **When** the Dev phase runs
> **Then** each ruling becomes an R-number in `reconcile-designs-decisions.md` with its targets ledger
> **And** BMAD's chain runs in this order, each skill invoked by name, none skipped, none replaced by hand-editing: (1) `/bmad-correct-course`, a Sprint Change Proposal from the ruled items; (2) `/bmad-prd` update, putting new FRs and NFRs in §5 and §6, the epic list in §8, and what was ruled *later* or *never* in Appendix G, then `/bmad-prd` validate; (3) `/bmad-architecture` update, only where an invariant, `SCHEMA.sql` or `RLS-TEST.sql` changes, with an RLS proof for every new data shape; (4) `/bmad-ux`, putting every new surface and flow in EXPERIENCE.md and DESIGN.md, plus a Claude Design prompt per new surface (R-74) for the owner to run in the same Claude Design project; a story with that surface names its frame and cannot be Created before the export lands, and its card says so; (5) `/bmad-create-epics-and-stories`, appending the new epics after Epic 16 in the file's card shape, security first, every story with its owner-test and Verification lines, and every security story with a negative-control test; (6) `/bmad-sprint-planning`, the readiness gate, then the new rows in sprint-status.yaml in order
> **And** every phase commits under R-81. A question mid-chain halts as `Story 16.1 - Blocked - …` and resumes through the Record prompt.
>
> **Given** the new epics and stories
> **When** Review runs
> **Then** `/bmad-review` (the adversarial and edge-case lenses) proves: every item ruled *build* lands in exactly one story; nothing unruled was added; every story with a screen names its frame or its pending Claude Design prompt; no count is written down. The spec carries the traceability table: ruled item → R-number → FR/NFR → story.
>
> **Owner test:** none (no screen). His rulings are the acceptance. · **Verification:** the gate green twice, the story board regenerated, and `/bmad-sprint-planning`'s readiness verdict.

- **sprint-status.yaml:** add `epic-16: backlog`, the `16-1-…` key in the file's own slug convention, and `epic-16-retrospective: optional`, after Epic 15's block. Then check it with `/bmad-sprint-planning`'s validate view.
- **PRD §8:** add a dated one-line note that Epic 16 exists, citing its R-number. Do not restructure it.
- **Propagate** (standing rule 7). Grep the live documents and the tools for whatever says the epics end at 15: `E0 through E15`, `Sixteen epics`, `E15` as the last epic, and any hardcoded epic count in `tools/`. Reword each one so it cannot go stale, rather than writing a new number.
- **`.env.example`:** add a `COMPETITOR_*` section with the three names and no values.

## 10. Rulings, gate, cleanup and commit

1. **Record the rulings** of §1 (a)–(f) and §2's answers in `reconcile-designs-decisions.md`, with their Targets ledgers ticked as they land.
2. **Clean up the live writes:** delete the throwaway accounts (check that they are gone), confirm T1 is untouched apart from the connection made and removed, and delete `tools/probe/out/audit/` (the profiles and screenshots). Record each one in `STATUS.md`, including any made by an earlier, interrupted session.
3. `python3 tools/doc-audit.py --generate`, then `python3 tools/story-board.py`, then `python3 tools/doc-audit.py --check` twice. Never push a red gate. Never use `--no-verify`.
4. Stage **only** what this run wrote. Check the staged diff for secret values (the pre-commit scan does too).
5. Commit and push to `main`: `Step 6 - Create - the whole-product audit, Epic 16 and its starting Story 16.1`, ending with the attribution lines this session's system tells you to use. Mark `STATUS.md` complete.

## 11. The morning summary (your last message, short, plain English)

- **Waiting on you**, first: every open question (security holes, overnight decisions taken provisionally), each in R-83 shape and pointing to where it is written; any key to rotate; a red gate, if any.
- How safe Inflozo is today, in three lines, and the count of findings per severity, **printed from the file**.
- The three biggest openings against other builders, each with one example.
- What was not tested and why, including anything the permission check refused or a login that expired.
- The commit hash, and: *reload STORY-BOARD.html; Epic 16 is at the end, and Story 16.1 runs after Epic 15 is done.*

## 12. Resuming after an interruption

When the owner types `continue`, or a new session is told to resume the audit:

1. **Read `STATUS.md`, then `PROMPT.md`.** `PROMPT.md` is this prompt, verbatim, and it still binds in full: §0, the rulings, and the limits.
2. **A resume opens with a short sitting, the way §2 does.** The owner is there, because he just typed the resume. Ask everything the rest of the run will need, in one message, then never wait again:
   - **In a new session, ask the live go again** for the live actions still left. Quote his earlier answer from `STATUS.md`. A go given in one session does not carry to the next.
   - **Check each competitor profile is still signed in.** If one is not, ask him to sign in again in its window, the way §2 step 4 does.
   - Then say: *"That's everything I need. I'll carry on alone."* §0's *Overnight* rules hold again.
3. **Never redo finished work.** A lane marked *done* is kept as it is. A *partial* lane is relaunched with only its *left to do* list and appends to the same file. `/bmad-deep-recon` resumes its own run folder rather than starting a new one. A finding already on file is not searched for again.
4. **The clean-up carries over.** Every throwaway account, T1 connection and profile listed in `STATUS.md` is removed at §10, whichever session made it.
5. If another interruption comes, the same rules apply again: save as you go, keep `STATUS.md` current, and resume from it.
