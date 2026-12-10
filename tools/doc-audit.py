#!/usr/bin/env python3
"""Inflozo — the documentation gate.

    python3 tools/doc-audit.py --generate    # rebuild INDEX.md and INDEX.html from disk
    python3 tools/doc-audit.py --check       # verify; EXIT NON-ZERO if anything drifted

Why this exists, and it is not tidiness.

Three propagation audits were run by hand (MEASUREMENTS §24a, §27, §27e). Every one of them found
something, and every one found it in the thing added most recently:

    audit 1  a finding was written up in MEASUREMENTS and reached no owning invariant
    audit 2  two "class" assertions had hardcoded their members and had already drifted
    audit 3  the human-facing document still described a decision that had since been made

The pattern is stable enough to automate, and a checklist nobody runs is not a control. This is the
same contract as `RLS-TEST.sql`: it either passes or it exits non-zero, and CI keys on that. It is
deliberately allowed to be noisy about things it cannot judge — a false alarm costs a minute, and a
missed propagation costs a round.
"""
import os, re, sys, subprocess, html, datetime, importlib.util

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PLAN = os.path.join(ROOT, '_bmad-output', 'planning-artifacts')
ARCH = os.path.join(PLAN, 'architecture', 'architecture-Inflozo-2026-08-19')
PRD  = os.path.join(PLAN, 'prds', 'prd-Inflozo-2026-08-17')

# ─────────────────────────────────────────────────────────────────────────────
# The catalogue. A doc with no entry here FAILS --check: adding a document to the
# project means saying what it is, in the same commit.
# ─────────────────────────────────────────────────────────────────────────────
STATUS = {'live': 'Current and authoritative', 'record': 'Dated record — do not edit',
          'tool': 'Runnable', 'retired': 'Superseded'}

DOCS = [
 # ── step 5's UX spines ───────────────────────────────────────────────────────
 ('ux-designs/ux-Inflozo-2026-09-03/DESIGN.md', 'live', 'The visual spine',
  "Inflozo's own visual identity, in the Google Labs DESIGN.md shape: tokens in frontmatter, "
  'rationale in prose. It is a TRANSCRIPTION of the Claude Design export — `Calibration Set` and '
  '`Editor Sidebar Kit` are its source, and on any disagreement THE EXPORT IS RIGHT AND THIS FILE '
  'IS THE BUG (ruling R-74). It governs the app and the marketing site; the generated sites are the '
  "Style Packs' business, not this file's."),
 ('ux-designs/ux-Inflozo-2026-09-03/EXPERIENCE.md', 'live', 'The experience spine — journeys and flows',
  'Step 5. The information architecture, the state patterns, the accessibility floor, the four '
  'journeys and the eight flows. EVERY SURFACE HAS ONE STABLE NAME and either points at a drawn '
  'frame by filename or names the frame it extrapolates from — step 5b keys its prototype pages off '
  'those names (R-75). Its Appendix A carries the Claude Design prompts that drew the undrawn surfaces and corrected the frames — run, and landed 2026-09-04, verified in reconcile-designs-decisions.md §A15 — A9, the corrections pass for that export’s misses, ran and landed the same day. '
  'Also the record of §37.7 re-verified against the export: the Paywall editor turned out to be '
  'drawn at C Post Body C3a.'),
 ('ux-designs/WALK-NOTES.md', 'live', "The owner's walk notes — an optional notebook",
  'THE OWNER\'S FILE, and optional: a heading per journey and per flow on step 5b\'s front door with '
  'room for a line per screen, plus a section for how 5c feels. "Walked" is the date on the line under '
  'build-sequence.md step 5b, The walk — his to write, and no session writes it (R-75, §A13). What he '
  'found on the walk is fixed inside the stories that own the screens, from his own test of each '
  'deployed story (R-80 as amended 2026-09-04), so nothing here is an input a story waits for.'),
 ('ux-designs/review-5b-5c-2026-09-03.md', 'record', 'The step-5b/5c review — verdict and decisions',
  'The twelve-lens review of the static prototype and the walkthrough before the owner walked them: '
  'the verdict (not ready to walk as they stood — every blocker a generator or document fix, none '
  'a design change), the ten blockers by id, the six decisions with their options and the owner\'s '
  'choice on each (option 1 throughout), and where the finding data lives. The decisions themselves '
  'are reconcile-designs-decisions.md §A12; this is the dated record of the review that raised them.'),
 # ── the spine and its runnable companions ────────────────────────────────────
 ('architecture/.../ARCHITECTURE-SPINE.md', 'live', 'The architecture',
  'Every invariant (AD-1 upward — the file is the count) that every epic is built from. Each carries '
  'what it Binds, what it '
  'Prevents, and its Rule. This is the highest-authority build document — if code and spine '
  'disagree, the spine is wrong or the code is, never "it depends".'),
 ('architecture/.../SCHEMA.sql', 'live', 'The database, complete',
  'Every table, policy, grant, trigger and storage bucket, with the reasoning inline. Applies clean '
  'to a bare PostgreSQL 17 container and to hosted Supabase. The comments are load-bearing: several '
  'record traps that cost a round to find (a column REVOKE is a no-op under a table GRANT, TRUNCATE '
  'ignores RLS).'),
 ('architecture/.../RLS-TEST.sql', 'live', 'The security gate',
  'E1\'s exit criterion and the acceptance test for a restore — the file is the count of its own '
  'assertions. It ABORTS on failure; it used to print FAIL and exit 0, which is why six holes '
  'survived three rounds. Mutation-tested: reverting any fix turns it red. Pure SQL, so it runs in '
  'psql or the Supabase dashboard editor.'),
 ('architecture/.../PRELUDE.sql', 'live', 'Container stand-ins',
  'Fakes the Supabase-provided objects (auth, storage, the roles) so the schema and its proof run '
  'against a bare Postgres container. NEVER run against hosted Supabase — its auth.uid() stub would '
  'overwrite the real one with a NULL-returning function and silently disable every policy.'),
 ('architecture/.../MEASUREMENTS.md', 'live', 'Everything executed',
  'The evidence file: everything actually run against real infrastructure — the file is the count — '
  'each with the command and its output. Five confident claims in this project have been falsified by execution; '
  'this is where the executions live. The spine cites it rather than restating its numbers.'),
 ('architecture/.../VERIFY-AT-BUILD.md', 'live', 'External-facts register',
  'Every claim about Ghost, Supabase, Vercel or Dodo that code depends on, each with an owning epic '
  'and a status. Started at 21 items and grows whenever the project rests on a new external fact — '
  'the file is the count. The rows marked ⛔ are the ones that block something; both Ghost(Pro) rows '
  'block public launch.'),

 # ── procedures and specifications ────────────────────────────────────────────
 ('architecture/.../RESTORE-RUNBOOK.md', 'live', 'How to restore the database',
  'The procedure, written down because the first drill FAILED: a public-only dump orphans every row '
  'behind 13 broken foreign keys while reporting success, and the conventional restore flags throw '
  'away every grant. Step 5 is the point — a restore is complete when RLS-TEST passes, not when '
  'pg_restore exits.'),
 ('architecture/.../BACKUP-GATE.md', 'live', 'The pre-deploy backup gate',
  'Inflozo is not a backup tool. Before the first deploy to a site the customer is blocked until '
  'they confirm they hold their own backup, with a checkbox per item and the exact Ghost menu path '
  'for each. Records the two facts most people get wrong: Ghost\'s content export excludes images, '
  'and Ghost-hosted customers cannot download theirs at all.'),
 ('architecture/.../ARCHITECTURE-IN-PLAIN-ENGLISH.html', 'live', 'The architecture, for a human',
  'The whole system explained without jargon, with diagrams. Written for the owner and for anyone '
  'being brought in — a designer, an investor, a first engineer. Every number in it is measured.'),
 ('architecture/.../ROUND-4-FINDINGS.html', 'record', 'Round 4 decision sheet',
  'The security findings as a clickable sheet: plain-language explanation, numbered options, one '
  'recommended, a box for questions, and a Copy-my-reply button. The artifact the owner actually used '
  'to decide, and every decision taken from it is applied — so it is a dated record of that round, '
  'alongside ROUND-4-REPORT.md. Its blank is tools/probe/report-template.html.'),

 # ── the PRD and its normative companions ─────────────────────────────────────
 ('prds/.../prd.md', 'live', 'The PRD — v4.1, final',
  'What Inflozo is: every functional and non-functional requirement, the binding build order and the '
  'epic sequence. Since the 2026-08-31 merge it states no library count of its own — Appendix I is '
  'generated from the design export. Never read whole: §4 build order, §5 FRs, §6 NFRs, §7 '
  'architecture, §8 epics, appendices after that.'),
 ('prds/.../addendum.md', 'live', 'Normative for mechanism',
  'Two mechanisms the PRD body states too loosely to build from: AD1 local-first persistence (the '
  'op-log, the revision comparison) and AD2 the edit-lock protocol. Outranks the PRD body on both.'),
 ('prds/.../sections-inventory.md', 'live', 'Normative for scope',
  'The library: one declaration per category, its roster, its `Content:` / `Controls:` / `Data:` '
  'union — the storage contract park-and-restore runs on — and the two-layer schema each design '
  'specification slots into. Appendix A\'s totals, every roster and every union line are GENERATED '
  'from the design export by tools/inventory-gen.py and gated by --check, so the file cannot drift '
  'from what was drawn. Two [Free] per category, by rule (R-17).'),
 ('prds/.../appendix-b1-template-contexts.md', 'live', 'Ghost template contexts',
  'Which Ghost helpers and variables are available inside which template, recorded per context. The '
  'reference the binding vocabulary is built against.'),
 ('prds/.../appendix-h1-string-catalog.md', 'live', 'The string catalog',
  'Every compiler-generated visitor-facing string, with its permanent dotted key (namespaced by '
  'function, not by category) and its English default. Append-only and never reworded in place, '
  'because a superseded key orphans every user override built on it. §3 is the normative table and '
  'packages/library/strings/catalog.json its machine copy (Story 4.9), held equal by '
  'tools/check-catalog.mjs, which also prints the totals no heading carries any more.'),
 ('prds/.../verify-mechanical-ghost-claims.md', 'live', 'Ghost claims, mechanically checked',
  'Highest precedence in the whole project on any Ghost fact — above the research companions and '
  'far above the PRD body. Exists because four confident assertions about Ghost entered the PRD as '
  'normative text and were later proven false.'),
 ('prds/.../verify-mechanical-theme-and-math.md', 'live', 'Theme and arithmetic, checked',
  'The same treatment for emitted-theme structure and the numbers in the financial model.'),

 # ── research companions ──────────────────────────────────────────────────────
 ('prds/.../research-ghost-binding-contexts.md', 'live', 'Research · data binding',
  'How Ghost exposes data to a theme, per context. Outranks the PRD body on any Ghost fact.'),
 ('prds/.../research-ghost-empty-values.md', 'live', 'Research · empty states',
  'What Ghost actually renders when a field is missing — the basis for every empty-state rule.'),
 ('prds/.../research-ghost-koenig-cards.md', 'live', 'Research · Koenig cards',
  'Ghost\'s editor card markup and the CSS a theme must ship to style it.'),
 ('prds/.../research-ghost-membership-pages.md', 'live', 'Research · memberships',
  'Portal, tiers, paywalls and member-state rendering. Several claims here were only settled by '
  'running them against a real Ghost.'),
 ('prds/.../research-canvas-iframe-geometry.md', 'live', 'Research · the canvas iframe',
  'How the editing surface is sized, scrolled and scaled — the basis for AD-21.'),
 ('prds/.../research-contested-variants.md', 'live', 'Research · contested designs',
  'Designs whose feasibility was disputed, resolved one at a time.'),
 ('prds/.../research-section-js-libraries.md', 'live', 'Research · behaviour modules',
  'The behaviour-module registry — §2.1 is the list AND the count, never a number written elsewhere. Each row carries its no-JS degradation, whether it is edit-safe, and the designs that declare it (re-derived from the export 2026-08-31). §3 and §4 are the analysis that produced it, left as the record. Also: what needs no JavaScript at all.'),

 # ── process ──────────────────────────────────────────────────────────────────
 ('build-sequence.md', 'live', 'The build sequence',
  'The steps from finished PRD to the development loop, what each needs from the owner, and a runnable '
  'prompt for each. Steps 1–5, 5b and 5c are COMPLETE; the owner walked 5b on 2026-09-04; step 6 (the '
  'story breakdown) is OPEN; step 7 is the loop every story runs through, and its phase prompts — with '
  'the plain-English briefing before each — are what the story board copies. One step-2 prompt contains '
  'an instruction later proven FALSE, flagged in place rather than deleted.'),
 ('design/claude-design-prompt.md', 'record', 'Design prompt 1 — run',
  'Produced the 27 interface mockups.'),
 ('design/claude-design-prompt-2.md', 'record', 'Design prompt 2 — run',
  'Produced the responsive archetypes, the missing app surfaces and the paywall editor. Run and '
  'exported (S1–S14, M1–M9, verified 2026-08-21), which is what unblocked step 5.'),
 ('design/claude-design-prompt-3-library.md', 'record', 'Design prompt 3 — run',
  'Run once per category, producing that category\'s designs AND their full specifications in one '
  'pass. Complete 2026-08-25; the export is now the authority on what it produced, and the specs have '
  'been patched twice since — the controls pass, then the design patch pass. It states the library '
  'size as it stood when written.'),
 ('design/claude-design-prompt-a24-14-share-redraw.md', 'live', 'Design prompt — A24 #14 Share Row redraw (OWED)',
  'NOT RUN — the owner runs it in Claude Design before Story 10.82 opens (DW-360). It redraws Post Headers #14 to '
  'ruling R-244: one Share trigger to Ghost\'s own share panel, with Copy link and Email on an older Ghost. The '
  'same prompt is kept in Story 7.15\'s spec. Once run and exported, this row becomes record.'),
 ('design/derived-fields-A1-A12.md', 'retired', 'Derived fields — A1 through A12',
  'SUPERSEDED WHOLESALE at the 2026-08-27 inventory merge (ruling R-16). It derived four missing '
  'fields for the first 12 exported categories by reading the export\'s prose; all 33 live '
  'categories now carry those fields natively, so its 186 hand-derived tuples are both partial and '
  'outranked. tools/tuple-check.py reads the export through tools/export-roster.py instead. Kept '
  'for provenance — do not build from it.'),

 # ── round records ────────────────────────────────────────────────────────────
 ('architecture/.../STRESS-TEST-PROMPT.md', 'record', 'Round 1 brief', 'The first stress test.'),
 ('architecture/.../STRESS-TEST-R2.md', 'record', 'Round 2 brief + round 1 decisions',
  'Also carries Round 1\'s 33 decisions in Part 3.'),
 ('architecture/.../STRESS-TEST-R3.md', 'record', 'Round 3 brief', 'Handover into round 3.'),
 ('architecture/.../STRESS-TEST-R4.md', 'record', 'Round 4 brief',
  'The security, performance and real-infrastructure round.'),
 ('architecture/.../ROUND-2-DECISIONS.md', 'record', 'Round 2 decisions', '16, all applied.'),
 ('architecture/.../ROUND-3-DECISIONS.md', 'record', 'Round 3 decisions', '13 plus A and B.'),
 ('architecture/.../ROUND-3-REPORT.md', 'record', 'Round 3 findings', '15 findings, all four passes.'),
 ('architecture/.../ROUND-4-REPORT.md', 'record', 'Round 4 findings',
  '17 findings, 15 executed. The technical companion to the decision sheet.'),
 ('architecture/.../R2-APPLY-1-SCHEMA.md', 'record', 'Round 2 apply · schema', 'Application batch.'),
 ('architecture/.../R2-APPLY-2-SPINE.md', 'record', 'Round 2 apply · spine', 'Application batch.'),
 ('architecture/.../R2-APPLY-3-GSCAN.md', 'record', 'Round 2 apply · gscan', 'Application batch.'),
 ('architecture/.../R2-APPLY-4-PRD-LIBRARY.md', 'record', 'Round 2 apply · library', 'Application batch.'),
 ('prds/.../validation-report.md', 'record', 'PRD validation', 'Full validation pass.'),
 ('prds/.../validation-report-v2.1.md', 'record', 'PRD validation v2.1', 'Superseded.'),
 ('prds/.../validation-report-v2.3.md', 'record', 'PRD validation v2.3', 'Superseded.'),
 ('prds/.../reconcile-mockups.md', 'record', 'Mockups vs PRD',
  'Found ~31 disagreements; the precedent for the design-reconciliation step.'),
 ('prds/.../reconcile-design-prompt.md', 'record', 'Design reconciliation brief', 'How that pass was run.'),
 ('prds/.../reconcile-designs.md', 'record', 'Designs vs PRD, architecture and Ghost',
  'Step 4a (2026-08-27): all 34 category specs, P0 and the S/M screens reconciled — 1,086 findings, '
  '41 probe families, 1,078 owner-flag rows (the Ghost Build Room agenda), the PRD amendments by FR. '
  'Its findings array is reconcile-designs.findings.json beside it.'),
 ('prds/.../reconcile-designs-decisions.md', 'live', 'Ghost Build Room rulings',
  'Step 4b (2026-08-27, extended through 2026-09-04: §A5-§A9 the library review, the open-questions sheet, the architect rulings, the stress-test rulings and pass five; §A10 the two STANDING rulings R-74/R-75 — export fidelity till project end, and the static-prototype gate on step 6): the owner\'s rulings on everything 4a could not settle '
  'by reading, each naming the documents that must move. §A the room\'s rulings · §A2 the design '
  'patch pass · §A3 the §F asks, all now ruled · §A4 §37.7 re-verified for step 5 · §B FOUR APPROVED '
  'DECISIONS SUPERSEDED (D3 native search, D17 accent seeding, D26 gap names, D27 in half) — read it '
  'before trusting any D-number · §C the Ghost facts executed that night · §E the remaining probe '
  'list · §A11 step 5\'s four rulings R-76 … R-79 · §A12 the step-5b/5c review\'s six decisions '
  '(2026-09-03) · §A13 the walk and R-80 amended · §A14 R-81…R-84 (2026-09-04). R-30 … R-38 propagated '
  'on 2026-08-31 — §A3 is the ledger.'),
 ('prds/.../encode-propagation-map.md', 'record', 'Encode propagation map',
  'Where each requirement change had to land. The origin of "propagate, never localise".'),
 ('prds/.../encode-report-batch1.md', 'record', 'Encode report', 'Batch record.'),

 # ── runnable tools ───────────────────────────────────────────────────────────
 ('tools/stress/compile.js', 'tool', 'The compiler — now a thin adapter',
  'Story 4.2 MOVED the pipeline into `packages/section-runtime` (`src/core.ts` is the shared walk, '
  '`src/marks.ts` AD-4\'s serializer, `src/index.ts` the two emitters, `reference-tokens.css` the '
  'custom-property contract). What is left here is the CommonJS adapter `build.js` needs: the same '
  'exported names over one implementation. The two proofs moved with it — the agreement proof is '
  '`packages/section-runtime/src/agreement.test.ts` and AD-36\'s is `src/ad36.test.ts` — because '
  '`tools/stress/` is a separate npm project whose `node_modules` CI never installs, so a proof left '
  'here ran on a laptop and nowhere else. Both now run under `pnpm check`, and the package\'s test '
  'run prints its own count.'),
 ('tools/stress/build.js', 'tool', 'The stress fixture',
  'Builds a deliberately heavy stress theme, prints its own section count and the compile budget. The measurement '
  'behind AD-11. Since Story 7.35 (DW-296) every render names its target, so a section on a template whose scope '
  'refuses it stops the build.'),
 ('tools/stress/gate.js', 'tool', 'The stress fixture\'s gscan run',
  'Runs the gscan version each Ghost major actually BUNDLES — 4.49.7 for Ghost 5, 6.4.2 for Ghost 6 — over the stress '
  'fixture, on tools/stress\'s own npm install. Running one gscan twice with different flags looks equivalent and is not. '
  'Since Story 7.7 it is the stress fixture\'s alone: the product\'s gate is '
  '@inflozo/theme-compiler/gate (gscanGate, runGscan), which CI and the theme-assembly recorder run.'),
 ('tools/stress/sections.js', 'tool', 'Fixture sections', 'The annotated HTML the fixture compiles, and the templates each kind may stand on.'),
 ('tools/stress/test-vocabulary.mjs', 'tool', 'Proof the vocabulary describes what was executed',
  "Story 4.1's control. Runs packages/library's validator over sections.js's eight EXECUTED "
  'archetypes and over the on-disk reference fixture: if the settled grammar cannot describe the '
  'sections that were compiled and gated for four rounds, it does not describe the thing that was '
  'proven to work. It lives here and not in the package because a test in a core package cannot '
  'read a file (AD-1 bans node:fs there), which is also what makes it the place the in-memory '
  'reference markup and the on-disk fixture are checked against each other. .mjs because '
  'tools/stress is CommonJS and the packages are ESM. Since Story 6.1 it holds Appendix D §D.0 to the engine\'s '
  'TOKEN_ROWS, and since Story 6.2 the rest of Appendix D: §D.d to packages/library/packs/ and §D.c to the font pool\'s '
  'pool.json, both ways; every pool file to its sha256, with nothing else in files/; §D.a rule 5\'s budget as read '
  '(faces ≤ 5, latin files ≤ 200 KB per pairing); OFL or Apache 2.0 with the licence text beside the files; roman-only '
  'headings and roman-and-italic bodies; and no file under apps/web, packages or tools/matrix naming a Google font host — '
  'each check behind a control that must fail it.'),
 ('tools/probe/check-access.py', 'tool', 'Credential check',
  'Verifies every live credential works. Prints verdicts only — it has no code path that can reach '
  'a secret, written that way after two keys leaked into a transcript. Since Story 5.24b (DW-90) it '
  'reads the read-only GitHub token\'s expiry off GitHub\'s own github-authentication-token-expiration '
  'header on GET /rate_limit and prints the date — warn inside 30 days, FAIL on anything but a 200 '
  'carrying that header — and exits 1 on any FAIL. Its Resend line sends one real email, so '
  '--self-check holds the GitHub verdict both ways with no network and no email.'),
 ('tools/probe/RESET-supabase.sql', 'tool', 'Supabase reset',
  'Clears the probe project for a clean schema apply. Deletes storage files through the dashboard '
  'first, because a SQL cascade removes the row and leaves the bytes billed.'),
 ('tools/probe/RESET-PROTOCOL.md', 'live', 'Reset protocol',
  'Inventory, owner confirms, then clear — in that order, every time. Since Story 5.24c (DW-237) its § Ghost '
  'binds every T1/T3 theme uploader to record-shim.py\'s one restore-and-delete, read back, and to a refusal '
  'to start while a probe theme is active; run-verify-ghostpro.py is the one exception. Since Story 5.24d (DW-299) '
  'it names the owner\'s hand changes on T3 — kept, recorded in ghost5.json — and that Ghost\'s actions log records '
  'an edit made in Ghost Admin and never a staff-token write (MEASUREMENTS §61).'),
 ('tools/probe/seed-ghost.py', 'tool', 'Ghost fixture seeder',
  'Seeds both Ghosts identically. --check (Story 5.24d, DW-298) HEADs every image address it seeds and exits 1 naming '
  'any that does not answer 200; read-only, no key.'),
 ('tools/probe/provision-ghost.sh', 'tool', 'Ghost provisioning', 'Builds a probe Ghost from scratch.'),
 ('tools/probe/server-triage.sh', 'tool', 'Test-server intrusion check',
  'Read-only: the planted-process, outbound-connection, SSH, theme-upload-by-IP, SQL-in-filter and Ghost actions-log reads '
  'that found how T3 was taken over (R-238). The owner runs it; the classifier refuses Claude\'s own SSH reads.'),
 ('tools/probe/run-verify-all.py', 'tool', 'Register probes', 'Executes register items against real Ghosts; its probe theme is restored, deleted and read back whatever fails, and it refuses to start on a probe theme (DW-237).'),
 ('tools/probe/record-shim.py', 'tool', 'Ghost helper-shim recorder',
  "AD-23's recorder for the Ghost helper shim (Story 4.3). Uploads one image and a probe theme "
  'carrying FR-J2\'s NORMATIVE image_sizes map — read from packages/library, never restated, '
  "because NFR-6(c2) says Ghost's resize behaviour follows the theme's own map — renders every "
  'FR-H5 helper into a parseable block on both majors, and writes '
  'packages/ghost-shim/fixtures/ghost{5,6}/ with the capture date and the command. It restores the '
  'previous theme, deletes the probe theme and reads both back whichever failed — restore_and_delete, with '
  'start_guard refusing a run while a probe theme is active; every T1/T3 uploader imports both, and '
  '--self-check (in pnpm test) holds them offline against a fake Ghost answering as storage.js does (DW-147, '
  'DW-237) — and REDACTS the Content API key to its shape. SINCE STORY 5.20 IT WRITES TWO THINGS '
  'AND PUTS BOTH BACK: its MEMBERS group creates two Paid-members-only probe posts per server with the '
  'staff token (a long one with a Public preview marker, a short one without) and deletes both in a '
  'finally, each read back gone; and on T3 alone it sets Subscription access to Nobody, re-renders the '
  'members post, and restores the setting in a finally and reads it back (MEASUREMENTS §54). Its Admin '
  'settings read keeps five member keys and no Stripe value. Its generated fixtures/index.ts imports only the recordings '
  'carrying ITS OWN command (Story 5.21), so a file another recorder writes beside them — record-ghost-surfaces.cjs\'s '
  'surfaces.json — never joins RECORDINGS. It is what makes `packages/ghost-shim/src/contract.test.ts` a recording rather than a '
  'paraphrase; the recorded facts that mattered are that a Ghost-hosted absolute URL comes back '
  'RELATIVE, and that `size="800"` silently returns the ORIGINAL image.'),
 ('tools/probe/record-cards.py', 'tool', 'Style-guide fixture recorder',
  "AD-23's recorder for Story 4.4's style-guide body. Reads packages/library/orbit-weekly/corpus.json "
  '(one Lexical corpus), creates it on T1 and T3 as a post, a variation-sheet post and a page, reads the '
  'rendered html back through the Content API, returns all three to draft in a finally, and splits the '
  'body per block losslessly. Since Story 5.24c (DW-103) it also owns two posts and two tags '
  '(inflozo-defaults-*), created on its first run, published with the three documents and drafted in the same '
  'finally, so the Content API default order and limit are read through its own rows by id:[…]. Writes '
  'packages/library/orbit-weekly/fixtures/ghost{5,6}/ with the capture '
  'date, command, Ghost and renderer versions and the Content API default order and limit the Source '
  'resolver is asserted against, plus variations.html and a generated index.ts; vendors Ghost\'s card '
  'CSS and JS chunks verbatim from T1 over SSH. The control (the four documented root classes on both '
  'majors) and every per-block check void the run and write nothing. Since Story 5.24d (DW-301) its own rows are '
  'published FIRST and each is checked to be the row it designed — a tag\'s name before any post is published, each '
  'owned post\'s published_at and first tag in Ghost\'s answer to the write — a mismatch voiding the run naming the '
  'slug, the post still drafted; --self-check holds all three. Also covers '
  'packages/library/src/orbit-weekly.test.ts, which the catalogue cannot index under packages/.'),
 ('tools/probe/record-contexts.py', 'tool', 'Template context recorder',
  "AD-23's recorder for Story 4.6's Template Context Matrix (FR-H7). Generates a probe theme FROM "
  'packages/library/contexts/matrix.json — every field of every scope printed beside its {{#if}} '
  'truthiness, a number beside its includeZero=true guard, a list or object as its truthiness and first '
  'row, a helper into a raw block — gates it through tools/stress/gate.js, uploads and activates it on T1 '
  'and T3, fetches the home page, page 2, three posts (one carrying a custom excerpt), a page, a tag archive, an '
  'author archive and a 404 — and last, since Story 5.24c on the owner\'s ruling, PRIVATE MODE for under a minute: '
  'is_private and a throwaway password switched on, /private/ and a wrong password\'s page fetched, both settings '
  'put back in a finally and read back (Ghost stores an empty password as null, read as the same) — '
  'and in a finally restores the previous theme and deletes the probe theme, reading both back '
  '(record-shim.py\'s restore_and_delete); it refuses to start while a probe theme is active. Reads the whole '
  "Content API row behind every frame, and Ghost's own public.js, default-settings.json and the two "
  'template-options middleware files at the floor, both servers\' versions, every gate in the matrix and '
  'the release before each. Controls (a root {{title}} on post.hbs empty beside the {{#post}} title; a '
  'misspelt field empty everywhere), a non-200 page or a theme that did not come back void the run and '
  'write nothing. Writes packages/library/contexts/fixtures/ghost5.json, ghost6.json, ghost-source.json and the '
  'generated index.ts a core test imports them through (--index rebuilds it from disk alone). '
  'Also covers packages/library/src/contexts.ts and contexts.test.ts and '
  'packages/section-runtime/src/contexts.test.ts, which the catalogue cannot index under packages/.'),
 ('tools/probe/record-edit-lock.py', 'tool', 'Edit-lock protocol recorder',
  "Story 5.17's recorder (standing rule 1, R-82): the four facts FR-D18's protocol rests on, executed against the "
  'real Supabase project before a line of the choreography was written, through the authenticated role under RLS and '
  'the column grants — never the service key, which cannot see edit_locks at all. (a) a PostgREST filtered UPDATE '
  'with Prefer: return=representation returns the row it changed and an EMPTY ARRAY at HTTP 200 when the filter '
  "misses; (b) two real sessions of one account firing the same lock_generation N->N+1 CAS at one barrier, exactly "
  'one winning, with the uncontended CAS immediately before as its control; (c) guard_lock_takeover answering 42501 '
  'to a holder change at an unchanged generation, controlled by the same change with the generation advanced; (c2) '
  'lock_generation outside the INSERT grant, defaulting to 1, and a second INSERT for one project as 23505; (d) a '
  'Supabase Realtime BROADCAST channel per project, public and private, with the round trip measured and another '
  "project's channel as the isolation control. One throwaway account and its own projects, deleted in a finally with "
  'the Admin-API user count read before and after. Writes MEASUREMENTS.md §50 and nothing else. Its verdict decided '
  'that the story has NO Schema phase. Since Story 5.24d (DW-245) fixture() deletes the account it made if anything '
  'after it fails, and a void run and a probe bug are told apart: Void, SubprocessError and OSError are RUN VOID (exit '
  '1), anything else PROBE ERROR with its traceback (exit 2); --self-check, offline and in pnpm test, holds both.'),
 ('tools/probe/record-content-api.py', 'tool', 'Content API recorder',
  "Story 5.18's recorder (standing rule 1, R-82): the Content API facts the editor's live reads rest on, executed "
  'read-only on T3 and then T1 before a line of the read layer was written, every request carrying the editor\'s own '
  'Origin and Accept-Version. (a) a real-key read of settings/ as the control; (b) access-control-allow-origin on the 200 '
  'AND a 401 of posts/ pages/ tags/ authors/ settings/, and the preflight allowing accept-version; (c) Cache-Control; '
  '(d) formats=mobiledoc against a plain read on every post and page — no html, plaintext, lexical or mobiledoc, '
  'reading_time and excerpt identical, the bytes of both, with the plain read carrying html as its control — then a '
  "quoted filter=slug:'…' read, and a slug no post holds answering 200 [] rather than a 404; (e) fields= dropping "
  'reading_time; (f) past an archive\'s last page answering 200 [] for a tag and a writer, page 1\'s total as the '
  'control; (g) order=count.posts desc on tags/ and authors/; (h) filter=id:[…] answering in Ghost\'s order; (i) the '
  'NAMES /settings/ carries, never a value. LAST, on T1 only: 100 reads with a key Ghost never issued, then one with the '
  'real key — the 429, its message, whether it carries access-control-allow-origin, and the time; T1 then refuses this '
  'machine for about an hour by Ghost\'s own config, which the run does not measure, and the script says when it began. Keys by variable name only; no URL that carries one is '
  'ever printed; writes nothing to either server and MEASUREMENTS.md §51 alone, replacing an earlier §51 of its own.'),
 ('tools/probe/record-ghost-surfaces.cjs', 'tool', 'Ghost-surfaces recorder',
  "Story 5.21's recorder (standing rule 1, R-82): Ghost's two surfaces on a real page, recorded BEFORE the canvas shims "
  'were written. Anonymous, in @playwright/test\'s chromium, a fresh context per page, at 1440x900, 834x1112 and 390x844, '
  'on T3 and T1: with the announcement bar as run-verify-all.py item 21 left it (it refuses to start otherwise), '
  "#announcement-bar-root's place among the body's children, the verbatim <style> Ghost's script appends, the bar's, "
  "close button's and words' boxes and computed look, the body's font, and no Portal trigger while portal_button is off "
  "(the control); then portal_button switched ON with the staff token and each of Ghost's three portal_button_style "
  "values: #ghost-portal-root's place, the trigger iframe's inline style and box, the button's box, height, radius, "
  "background and shadow, the label's font and box, the icon's markup, the frame's own stylesheet, and no trigger at "
  '390 beside the one at 834; then announcement_visibility set to [] — no script and no bar root. Every setting it '
  'switched is put back in a finally and READ BACK. States the spec\'s Ask First findings either way and exits 3 if one '
  'goes against the plan. Writes packages/ghost-shim/fixtures/ghost{5,6}/surfaces.json (MEASUREMENTS §55), which '
  'apps/web/ghost-surfaces.test.ts holds the shims to; its header is its help, and any flag (--help included) prints it and exits without running (review, 2026-09-26).'),
 ('tools/probe/record-page-number.py', 'tool', 'Page-number guard recorder',
  "Story 5.16a's recorder (standing rule 1, R-82): R-186's page-1 guard, executed on T1 and T3 before "
  'anything is emitted for it. Generates a probe theme whose default.hbs — the layout, where a site-wide '
  'section compiles — prints {{pagination.page}}, {{pagination.prev}}, the same two under @root, and both '
  'spellings of the guard {{#if …pagination.prev}}{{…pagination.page}}{{/if}}, plus a second pair inside '
  '{{#foreach posts}}. Gates it through tools/stress/gate.js, RECORDING the expected '
  'GS120-NO-UNKNOWN-GLOBALS on the @root markers (the finding: gscan refuses @root on both majors, so the '
  'emitted constant cannot spell it) and refusing any other error; gates the same theme without them at 0 '
  'errors. Uploads and activates on T1 and T3, falling back to the @root-free theme if Ghost refuses or '
  'never serves the first, fetches /, /page/2/, /page/3/, a post, a public page and a 404, and in a finally '
  'restores the previous theme and deletes every probe theme it uploaded, reading both back (record-shim.py\'s '
  'restore_and_delete); it refuses to start while a probe theme is active. Controls (the guard empty at / and the '
  "page's own number from /page/2/ on, pagination.page printing 1·2·3 beside it, the probe's own layout "
  'actually served, the {{#foreach}} block printing a title) void the run and write nothing. Writes '
  "MEASUREMENTS.md §49 alone, replacing an earlier §49 of its own so a re-run re-records."),
 ('tools/probe/record-token-links.py', 'tool', 'Token-block link recorder',
  "Story 6.1's recorder (standing rule 1, R-82): R-173's link rule and R-229 — a plain link in a post's body takes the "
  "pack's look — executed in the first theme that ships the token block. Refuses unless reference-tokens.css is "
  "byte-for-byte what referenceTokensCss() emits, then builds a probe theme carrying it inline in default.hbs beside a "
  'contrast-ground section (a plain and a classed link) and a page-ground plain link, post.hbs wrapping {{content}} in '
  'article.gh-content; gates it through tools/stress/gate.js at 0 errors on both majors. On T3 and T1, behind '
  "record-shim.py's start_guard, uploads and activates it, waits for this run's nonce, and reads record-cards.py's own "
  "draft article through Ghost's draft preview /p/{uuid}/ — or, if that is not the probe theme's page, publishes it for "
  "the run and returns it to draft in the same finally, read back. Chromium (the repository's Playwright) reads each "
  "link's color, text-decoration-line and -color in light and dark. Controls (the nonce, --link-color resolving on :root, "
  'the classed link keeping its own colour, the plain link changing colour with the token <style> disabled, a plain '
  'body link to read) void the run; a row that does not hold writes nothing. Restores the previous theme and deletes '
  "the probe in a finally (restore_and_delete), reading both back. Run on the owner's in-session go, in the main "
  'session. Any argument prints its docstring and exits. Writes MEASUREMENTS.md §68 alone, replacing an earlier §68 of '
  'its own.'),
 ('tools/probe/record-mode-resolution.py', 'tool', 'Mode-resolution recorder',
  "Story 6.5's recorder (standing rule 1, R-82; DW-318): FR-E4's three mode inputs read one at a time on a real Ghost — "
  "the owner's pin as a scheme-* body class composed with {{body_class}}, the visitor's data-mode, the device — and a "
  "section's dark override reaching a visitor through darkOverrideCss (DW-195). Refuses unless reference-tokens.css is "
  'byte-for-byte what referenceTokensCss() emits, then builds a probe theme whose default.hbs carries it inline, '
  "darkOverrideCss for A22 #1 (Base in light, Contrast in dark) and that section's canvas render with its stylesheet, "
  "§68's contrast-ground and page-ground links, inside a body class that pins the post Dark and an author page Light "
  'through {{#is}}; gates it through tools/stress/gate.js at 0 errors on both majors. On T1 ONLY (R-238), behind '
  "record-shim.py's start_guard, uploads and activates it, waits for this run's nonce, and reads /, record-cards.py's "
  "own draft article through /p/{uuid}/ (or published for the run and returned to draft in the same finally, read back) "
  'and the first author the Content API lists. Chromium (the repository\'s Playwright) reads device × page × data-mode: '
  "every per-mode property on :root, the two plain links and the section's ground, against R-239's ruled table. "
  'Controls (the nonce, the body carrying exactly its page\'s pin, the media query, --bg-page empty with the token '
  "<style> disabled, the classed link's own colour, the section on its light ground with the overrides <style> "
  'disabled) void the run; a value that does not hold writes nothing. Restores the previous theme and deletes the probe '
  "in a finally (restore_and_delete), reading both back. Run on the owner's in-session go, in the main session. Any "
  'argument prints its docstring and exits. Writes MEASUREMENTS.md §69 alone, replacing an earlier §69 of its own.'),
 ('tools/probe/record-navigation-partial.py', 'tool', 'Navigation-partial recorder',
  "Story 9.1a's recorder (R-111, AD-23, DW-231; standing rule 1, R-82): Inflozo's own partials/navigation.hbs, which the "
  "compiler writes for a theme whose header declares navigation and which Ghost's {{navigation}} helper renders in place of its "
  "default. Compiles through tools/pilot-theme.mjs's compileProject — the product's own compile — three probe themes of the "
  "site doc's A1 #1 Rail alone: Nav children Authored in Inflozo (About holding Team, Team holding Alumni, and a child whose "
  "words are markup and braces), From Ghost navigation for Ghost 6, and the CONTROL, that tree with the partial taken out so "
  "Ghost's own default partial prints the same items; a fourth, From Ghost navigation for Ghost 5, is judged locally only and "
  "must carry no split. Each carries §73's scaffold, new files only. LOCALLY first (and alone under LOCAL_ONLY=1, which reads "
  "no key): both pinned gscans pass each tree with nothing to say. On T1, on the owner's go in the main session: reads the "
  "active theme and the navigation setting to put back, sets a probe navigation (a + parent with two - children, one "
  "-Long--form, About, and the busiest tag's archive), uploads and activates each theme in turn — the control first — and "
  "reads /, the newest post, the tag's archive and its page 2, comparing the header's first <ul class=\"nav\"> with the "
  "canvas's own markup for that page (menu.ts's menuDom over menuNodes). Void unless the control is Ghost's flat list with "
  "its prefixes, unless each partial equals the canvas on every page, and unless the tag's page 2 marks nav-current-parent. "
  "Puts the navigation and the theme back in a finally and reads both back. Any argument prints the docstring and exits. "
  "Writes MEASUREMENTS §100."),
 ('tools/probe/record-theme-assembly.py', 'tool', 'Theme-assembly recorder',
  "Stories 7.1 to 7.8's recorder (standing rule 1, R-82): the five pilots compiled by compileTheme to the "
  "formatting contract, its own package.json included, every standard template synthesized where untouched, since "
  "Story 7.4 Paper's pool woff2 files, their licences and a stripped screen.css with AD-18's variables and one dark hook, "
  "since Story 7.5 main.js (core alone on the pilots) behind its defer tag and README.md's Scripts section, and since "
  "Story 7.6 POST_ARTICLE around each post's sections and WebP srcsets, rendered by a real Ghost; and Story 7.3's paywall mechanism on two hand-written probe themes. Compiles tools/pilot-theme.mjs's "
  "project through Node 24 — the site doc's A1 #1, Home's A4 #13 · A17 #1 (main feed) · A22 #1, Home's page 2's A17 #1 "
  "(index.hbs), post.hbs's A24 #1 and a hoisted A22 #1, a Tag page 2 at per-row two over an untouched Tag page 1, and an "
  "Author page whose one feed is hidden — with a page word from this run's nonce in A4 #13's eyebrow, a layer word in "
  "every layer name, one hostile layer name and AD-5's shapes in A22 #1's text, handed a theme (its probe name · 1.0.0 · "
  "a fixed description) and a posts_per_page of min(12, the published total − 1, the busiest tag's and author's counts "
  "− 1), void when either has fewer than two; refuses unless the theme passes the check CI holds it to (themeFailures). "
  "A font's bytes cross the compile's JSON as base64 and are written as bytes. "
  "Adds the scaffold, new files only, named for its story: a stand-in page.hbs "
  "reading @page.show_title_and_feature_image (Story 10.79's: the compile leaves an untouched page.hbs out, Story 7.3's "
  "Question 1, ruled) — tools/pilot-theme.mjs's SCAFFOLD since Story 7.7; package.json is compiled, never "
  "scaffolded (Story 7.2), and since Story 7.13 so is assets/css/cards.css, on every theme (AD-18's two widths, DW-334). Gates through the PRODUCT gate since Story 7.7 (gscanGate, @inflozo/theme-compiler/gate, "
  "through Node 24) to an empty, unblocked verdict on gscan 4.49.7 at v5 and 6.4.2 at v6 — anything the gate names is a "
  "question for the owner, never a widened scaffold. Story 7.7 (§76): the page word carries the four brace-free words "
  "gscan counts as errors after its nonce and the layer word currency_symbol — the uploaded templates carry each inert "
  "and none raw (a control), and / reads A4 #13's eyebrow back exactly as typed; then three probe uploads under their own "
  "names, none activated, each deleted in a finally around its upload with the active theme read back — the pilots "
  "unscaffolded (200, its theme record's errors the codes and fatal flags runGscan(files, 6) gives, its warnings empty in "
  "production or equal), a fatal probe (422 ThemeValidationError whose details.errors match, GS005-TPL-ERR fatal, the "
  "gate blocked, nothing listed) and a cascade probe (200 with GS010-PJ-PARSE and the cascade, gscanGate's one "
  "package_check_failed naming probe_setting, the active theme's custom settings the same before and after). On T1 ONLY (R-238), behind record-shim.py's start_guard: under the site's own theme it reads GET themes/ "
  "(that theme's package: no marker, no 750 width, its card_assets), the newest published post's T1-hosted feature image "
  "— or, when T1 hosts none, a 1000-px probe PNG it uploads, which stays (Ghost's API deletes no picture; the owner's "
  "ruling of Story 7.2's Question 4) — at size/w750/ (redirected to the original) and the cards.min.css hash on /; then "
  "uploads and activates the theme inside the try whose finally is restore_and_delete (DW-332: the name is the zip's, "
  "known before the upload), waits for the page word on /, and reads /, /page/2/, the newest published post, "
  "/page/{last}/, /page/{last+1}/, the tag's and the author's pages 1 and 2 and /{nonce}-missing/: the page word, every "
  "placed section's root class once each in doc order, no {{ }} {{!-- C0 or layer word in the HTML, the hostile text as "
  "literal characters, <html lang> the site's locale; Story 7.2's rows — GET themes/ returns the compiled package.json "
  "marker included, / lists exactly posts_per_page A17 #1 cells, the last page 200 and the next 404, size/w750/ served "
  "at its path, and the cards hash unchanged when the site theme's card_assets is true; and Story 7.3's — the tag's page "
  "1 at per-row three and its page 2 at two, noindex in the author's page 2's head and on neither the author's page 1 nor "
  "the tag's page 2, one <main id=\"site-main\"> per page around the page's sections with the header outside, Ghost's "
  "own canonical on the author's page 2 its own URL once, and the missing page a 404 with Ghost's own error page and none "
  "of the theme's screen.css; and Story 7.4's — / carries the compiled preloads, each href verbatim one @font-face src in "
  "its own <style>, every font address 200 as font/woff2 with pool.json's sha256, each LICENSE-{family}.txt 200 as "
  "compiled, the served screen.css equal to the compiled one with both var(--gh-font-…) forms, the base rule and the "
  "hook's rules, and A4 #13's root carrying hookOf(sectionKey('home', …)) computed locally; and Story 7.5's — /'s head "
  "carries main.js's tag once as Ghost renders MAIN_JS_TAG (<script defer src=\"/assets/js/main.js?v=…\">), and that "
  "address answers 200 with a JavaScript content type and the compiled main.js byte for byte; and Story 7.6's — the gated "
  "post signed out and the newest public post each carry one <article> around the page's sections with the header "
  "outside, its class Ghost's post_class computed from the Content API's record (post, tag-<slug> per tag, featured, "
  "no-image), ending post-access-<visibility> on the gated post only; every page's <body> class carries Ghost's template "
  "class and never the bare post; every <head> carries the generator meta and portal.min.js once; every data-portal on / "
  "matches PORTAL_PAGE; size/w750/format/webp/ answers 200 as image/webp at its own path; and A1 #1's More label prints "
  "nav.more (no locales/ until Story 7.12). Then two hand-written themes, each behind its own start_guard and restore_and_delete, read "
  "/probe-gated-post/ signed out: one invoking a partial from default.hbs renders its content-cta.hbs marker, and the "
  "control invoking none renders Ghost's own gh-post-upgrade-cta. Controls (the layer word, the hostile name and the "
  "noindex meta ARE in the uploaded templates and no error.hbs is; every page is this run's theme by its page word or "
  "the same screen.css asset hash; every page 2 answers 200; the site theme's package carries no marker; w750 redirected "
  "before the upload and w751 after it; a font, a licence and a script the theme does not carry answer 404; main.js and "
  "its tag ARE in the uploaded tree; A17 #1's root carries no hook; the gated post is not public; each paywall read carries its theme's marker; "
  "POST_ARTICLE and WebP candidates ARE uploaded, no uploaded file writes a generator meta or names portal.min.js, no "
  "locales/ is; the Content API says the gated post is not public and the other is; / carries a data-portal; "
  "size/w751/format/webp/ is redirected to the original) void "
  "the run; a row that does not hold writes nothing. Writes T1 three theme uploads, their activations and deletes, the "
  "one w750 rendition and the one w750 WebP rendition Ghost saves and, only when T1 hosts no picture, that probe picture. "
  "Run on the owner's in-session go, in the main session. Any argument prints its docstring and exits. Writes "
  "MEASUREMENTS.md's newest section alone (§94 since Story 7.29), replacing an earlier one of its own; §70 to §81, §83 "
  "and §84 stay Stories 7.1's to 7.16c's records. Story 7.29 (§94): the pilots plus a probe design beside the recorder "
  "(tools/probe/picture-probe-design.json, never the library) holding one owner's picture, its 400/800/1600 renditions and "
  "2400 original made by Chromium's canvas.toBlob WebP, gate 0/0 on both pins with only its four bundled files; on T1 every "
  "src and srcset file is served byte-equal, currentSrc picks -400 at 400 px and -1600 at 1600 px, a planted missing file "
  "404s (the control); Ghost's per-entry limit (ENTRY_TOO_LARGE, its 1 MiB control accepted) and nginx's 413 on a declared "
  "1 GiB + 1 are probed, the total recorded from source (@tryghost/zip writes before it checks it), a theme at "
  "THEME_BUDGET.zip accepted, and our store's fileSizeLimit read with a 45 MiB put and removal in deploy-artifacts — each "
  "probe deleted in a finally and read back; LOCAL_ONLY=1 runs the local half alone, touching neither T1 nor our store (it reads npm tarballs only). Story 7.13 (§81): the pilots with a designed callout, toggle and gallery "
  "(inflozo-probe-cards) gate 0/0 locally, then on T1 Ghost's own card bundle under the site's theme carries the three "
  "(the control), the probe is uploaded and activated, cards.css, cards.js and LICENSE-ghost.txt are served byte-equal "
  "at their {{asset}} addresses with cards.css linked before screen.css, Ghost's bundle no longer carries the three, and "
  "Chromium on the style-guide page's preview (record-cards.py's draft, read never written) opens the toggle and "
  "proportions the gallery from the theme's own script — both stop when that file is refused (the control); restored "
  "and deleted in a finally, the active theme read back. "
  "Since Story 7.7 it also writes T1 the three gate probes' uploads and deletes. Since Story 7.8 (§77): before anything "
  "uploads, qualityGate (Paper's pack, the library on disk) must give the uploaded tree an empty verdict or the run stops "
  "for the owner; after the upload, axe-core (the version QUALITY_RULES follows, refused otherwise) runs QUALITY_RULES' own "
  "axe ids in jsdom over /, /page/2/, a post, the busiest tag and the busiest author as Ghost served them (no violation) "
  "and each page's heading levels, consecutive repeats collapsed, are one of readPages' alternatives for its template; a "
  "quality probe (inflozo-probe-quality: an <h4> carrying the nonce and an empty link planted after A24 #1 in post.hbs) is "
  "uploaded and activated, the gate naming exactly heading_skip and name_missing locally and axe exactly heading-order "
  "and link-name on Ghost's rendered post, restored and deleted in a finally and the active theme read back; and the "
  "negative control reads Ghost 6.58.0's npm tarball (read only) for Casper and Source — gscan 6.4.2 at v6 passes each "
  "0/0 (the control) and tools/quality-gate.mjs fails each on at least one rule, every finding located at its line in the "
  "theme's own source, their stylesheets' warnings counted and recorded, never gated."),
 ('tools/probe/record-deploy.mjs', 'tool', 'Deploy recorder',
  "Story 7.18a's recorder (standing rule 1, R-82, MEASUREMENTS §86): the deploy's theme upload on T1. Node 24 with "
  "--experimental-strip-types; it imports the product's own pieces — tools/pilot-theme.mjs's pilot theme, the deploy's zip "
  "writer (apps/web/server/deploy/zip.ts), the request builder (adminRequest), Ghost's answers (uploadAnswer, "
  "activateAnswer) and routes.ts' indexFilter. THE LOCAL HALF (no flag, writes nothing): the pilot theme and a planted "
  "fatal one (GS005-TPL-ERR) each zipped twice to the same bytes and gated on both pinned gscans and the quality gate — "
  "the pilot 0 errors, the planted one blocked (the control). THE --t1 HALF (the owner's go, the main session only): "
  "record-shim.py's guards; the pilot theme uploaded and activated with the ADMIN key; R-264's fact — an upload under the "
  "ACTIVE name answers themes[0].active true and goes live with no PUT, the first upload under an inactive name false; two "
  "concurrent uploads of one name and the planted theme's 422, each read by uploadAnswer; R-260's index filter listing every post with no primary tag "
  "on Ghost's SQL with the old filter as its control; the previous theme restored and every probe deleted, read back; "
  "then R-260 on Home itself — the emitted routes.yaml uploaded with the staff token, every such post linked from a page "
  "of /, the old-filter control leaving it on none, and T1's own routes.yaml restored byte for byte in a finally; "
  "§86 written only when every row held. Any argument but --t1 prints the header and exits 2."),
 ('tools/probe/record-staff-token.mjs', 'tool', 'Staff token recorder',
  "Story 7.19's recorder (standing rule 1, R-82, R-280, MEASUREMENTS §88): whose Staff Access Token it is, asked of T1 "
  "exactly as the Safety net and Manage keys ask it. Node 24 with --experimental-strip-types; every request is built by "
  "the product's adminRequest and every reading is addStaffToken's own (apps/web/server/staff-token.ts), handed an io whose "
  "store records and writes nothing. THE LOCAL HALF (no flag, no request, writes nothing): the read is a GET of "
  "users/me/?include=roles at v6.0; the flipped control token is well-formed and one digit off; addStaffToken over a fake "
  "Ghost reads an Owner's 200 as kept, an Editor's as token_role, a 401 as token_unknown and a 404 NotFoundError as "
  "token_integration. THE --t1 HALF (the owner's go, the main session only; read only, three GETs): the staff token is "
  "200 with an Owner's or an Administrator's role and kept, the same token with its last digit flipped is 401 (the "
  "control), and the integration's Admin API key is 404 NotFoundError — status, errors[0].type and role printed, keys read "
  "from tools/probe/.env in-process by name; §88 written only when every row held. Any argument but --t1 prints the "
  "header and exits 2."),
 ('tools/probe/record-snapshot.mjs', 'tool', 'Snapshot recorder',
  "Story 7.20a's recorder (standing rule 1, R-82, FR-J13, MEASUREMENTS §89): the live theme's capture, asked of T1 exactly "
  "as server/snapshot.ts asks it. Node 24 with --experimental-strip-types; every request is built by the product's "
  "adminRequest with the download's own read budget, and the reading is captureSnapshot's own, handed an io whose store "
  "records and writes nothing. THE LOCAL HALF (no flag, no request, writes nothing): GET themes/ and GET "
  "themes/casper/download/ at v6.0 with no body and a redirect never followed; the flipped control token one digit off; "
  "captureSnapshot over a fake Ghost reads a staff list and zip as captured (object before row), a marked theme as marked, "
  "the Admin key's 403 and 501 as the one code snapshot_needs_token, and a staff 401 as snapshot_token_refused. THE --t1 "
  "HALF (the owner's go, the main session only; read only): the staff list names the active theme and its marker, the "
  "staff download is a direct 200 application/zip attachment opening with PK, the flipped token is 401 (the control), the "
  "Admin key is 403 on the download and on the list, and GET settings/routes/yaml/ with the Admin key is 200 — status, "
  "type, disposition, length and a sha256 printed, keys read from tools/probe/.env in-process by name; §89 written only "
  "when every row held. Any argument but --t1 prints the header and exits 2."),
 ('tools/probe/record-drift.mjs', 'tool', 'Drift recorder',
  "Story 7.21's recorder (standing rule 1, R-82, FR-J16, R-287, MEASUREMENTS §90, VERIFY-AT-BUILD 79): the drift check's "
  "comparison, asked of T1 exactly as the deploy asks it. Node 24 with --experimental-strip-types; every manifest is the "
  "product's own (apps/web/lib/drift.ts' contentManifest, liveManifest and compareManifests) and every zip the product's "
  "(apps/web/server/deploy/zip.ts' zipTheme and unzipTheme). THE LOCAL HALF (no flag, no request, writes nothing): the "
  "pilot theme zipped, read back and compared at zero differences; an archiver-shaped zip read; a hand-edited copy showing "
  "exactly one changed, one added and one removed file; a CRLF-only copy and a moved partial clean — each beside its "
  "control. THE --t1 HALF (the owner's go, the main session only; writes under a probe theme name, never activated): the "
  "pilot uploaded and downloaded with the staff token at zero differences (the zero-false-positive control), naming any "
  "entry Ghost adds; a hand-edited copy and a copy missing a file uploaded under the same inactive name, the download "
  "showing exactly those (a full replacement, storage.js:95-107); a flipped token 401, the Admin key 403 and an unknown "
  "name 400 (R-288: Ghost's answer for a theme it does not hold); the probe deleted and the active theme read back as found; §90 written only when every row held. --help "
  "exits 2 before anything."),
 ('tools/probe/record-rollback.mjs', 'tool', 'Rollback recorder',
  "Story 7.23a's recorder (standing rule 1, R-82, FR-J9, R-264, MEASUREMENTS §91, VERIFY-AT-BUILD 10's rollback half): Roll "
  "back and Re-activate asked of T1 exactly as the put-back asks. Node 24 with --experimental-strip-types; every request is "
  "the product's adminRequest, every answer its uploadAnswer and activateAnswer, every zip its zipTheme and every "
  "comparison its drift check's contentManifest, liveManifest and compareManifests. THE LOCAL HALF (no flag, no request, "
  "writes nothing): two versions of the pilot theme differing in home.hbs alone, each read back at zero differences and "
  "v2 against v1 exactly that file (the control); the pinned v6 gscan clean on v1 and blocking a planted fatal theme on "
  "GS005-TPL-ERR (the control). THE --t1 HALF (the owner's go, the main session only; writes under a probe theme name and "
  "makes it T1's live theme for about a minute): v1 uploaded inactive (active false, the control) and activated, its "
  "download equal to v1; v2 and then v1's same zip uploaded under the active name, each live with no PUT and downloaded "
  "as that version; the fatal theme under the active name refused with a 422 ThemeValidationError read as "
  "ghost_theme_refused with Ghost's detail, the download still v1 and the probe still active; casper made live, then the "
  "probe's activation alone making v1 live again; in a finally the start's theme re-activated, the probe deleted and both "
  "read back; §91 written only when every row held. Any argument but --t1 prints the header and exits 2."),
 ('tools/probe/record-site-lock.mjs', 'tool', 'Site lock recorder',
  "Story 7.25's recorder (standing rule 1, R-82, AD-19, MEASUREMENTS §92): the four hypotheses apps/web/server/site-lock.ts' "
  "withSiteLock rests on, executed with the app's own driver (postgres.js through apps/web), the product's LOCK_WAIT_MS and "
  "STALLED_MS (imported, Node 24) and its own statements on a max: 1, prepare: false connection with no idle_timeout, on a "
  "probe key naming no site — no table read or written. H1: a second holder of one key gives up with 55P03 after "
  "lock_timeout while another key is taken at once and the key is free once its holder commits (the controls); H2: a "
  "holder SIGKILLed mid-hold frees its key (the control: a 2 s waiter refused before the kill); H3: a transaction idle "
  "150 s keeps its lock and commits with no 25P01 notice, the role's statement_timeout and "
  "idle_in_transaction_session_timeout recorded; H4: a local idle ceiling ends an abandoned holder (the control: none set, "
  "it still holds). --local runs on a throwaway postgres:17 container and writes nothing; --pooler (the owner's go, the "
  "main session only) runs the local half and then the production pooler, the URL read from tools/probe/.env in-process "
  "and never printed, and writes §92 only when every row held. Any other argument prints the header and exits 2."),
 ('tools/probe/run-verify-snapshot-orphans.py', 'tool', 'Snapshot orphan purge harness',
  "Story 7.20b's harness (standing rule 1, R-82, FR-C6, R-285): AD-33's E7 cron, purge-snapshots, called on the deployed "
  "route and read back off the wire, in run-verify-account-purge.py's shape and with its helpers (redirects disabled, a 401 "
  "that must come from the route). The app's own CRON_PATH, ORPHAN_SNAPSHOT_DAYS, ORPHAN_NOTICE_DAYS, dueSince, decide, "
  "purgeDateOf, ORPHANS and orphanEmail are evaluated out of apps/web with node --experimental-strip-types, never retyped. "
  "--check is offline: the keys by name, the app's figures and words, vercel.json's daily schedule with its route.ts, decide "
  "over the four fixture shapes, and the email composed (not sent). The full run (Review, Deploy) seeds one fixture user — a "
  "+orphan-harness- alias of RESEND_TEST_INBOX, so the one real email lands in the test inbox — with four disconnected-site "
  "records, each an object under site-snapshots/{user}/{site}/ and its row: not yet due, notice due, purge due with the "
  "notice n+1 days old, and a reconnected control holding an old notice. It REFUSES to call the route unless the route's own "
  "due query, fifteen minutes ahead, selects exactly its notice and purge fixtures. Then the 401 controls with nothing moved; "
  "the bearer's 200 {noticed 1, purged 1, failed 0} with no-store; the notice stamped in the run's window; the purge "
  "fixture's prefix listing empty and its row gone; the other two byte-identical; a second call acting on nothing; and the "
  "cleanup counted back. --owner-test <alias> is Deploy's, on the owner's go: it plants his three sites, guards the due set, "
  "runs the route once, reads back, and prints the two dates his manual test names. --url points a Review run at a "
  "deployment; it defaults to the apex, never app.inflozo.com."),
 ('tools/probe/record-routes.mjs', 'tool', 'Routes recorder',
  "Story 7.16a's recorder (standing rule 1, R-82): every routes.yaml the Routes Manager writes, read by Ghost's own "
  "route-settings code, and one emitted file on T1. Node 24; it imports packages/section-runtime/src/routes.ts and "
  "routes-fixtures.ts, so the files judged are routesYaml's own. THE LOCAL HALF (no flag, read only): Ghost 6.58.0's and "
  "5.130.6's npm tarballs, each refused unless its sha512 is the pin and the registry's dist.integrity, into a fresh temp "
  "dir with only the packages their route-settings files require at each Ghost's own pins (--ignore-scripts); every "
  "ROUTES_FIXTURES file through 6's yaml-parser.js and route-settings-parser.js and 5's yaml-parser.js and validate.js, "
  "each accepted AND read back as meant — collection order with / last, every filter the fixture's hand-written NQL, "
  "limits, templates, routes, taxonomies. Controls: limit: abc refused by Ghost 6 (Ghost 5's answer recorded, F3), and a "
  "collection with no permalink refused by both. THE --t1 HALF (the owner's go, the main session, T1 only — R-238): T1's "
  "own routes.yaml saved before any write; a public tag with at least three published posts, one on / under T1's routing; then one "
  "emitted file (a tag collection at limit 2, a featured channel, the index last) uploaded and read back anonymously — "
  "each tagged post at /<collection>/<slug>/, two per page, none on /, the channel's /rss/ serving; the control (Ghost's "
  "default index first, its inverse filter dropped) leaving the collection empty; T1's own file restored in a finally and "
  "read back byte for byte. Writes T1 three routes.yaml uploads and nothing else (Ghost itself keeps a dated backup of "
  "each file an upload replaces, in content/settings — 6.58.0's FileStore.js, read at 7.16a's Review), and "
  "MEASUREMENTS.md §82 alone after a "
  "full pass, replacing an earlier §82 of its own. Keys are read from tools/probe/.env in-process and never printed; any "
  "argument but --t1 prints its header and exits 2."),
 ('tools/probe/run-verify-core.py', 'tool', 'Register probe · core in real Chromium',
  "Story 4.7's probe (R-82): `core` proven where it will run. Bundles a minimal probe theme whose main.js is "
  'bundle() over the REAL packages/library/modules/core.js plus probe rows (plain, animating, a :768 width, '
  'throwing), and asserts as its control that checkThemeJs REFUSES that theme while passing bundle([]) over '
  "the repo's sources. Gates it through tools/stress/gate.js, uploads and activates it on T3 and T1, waits "
  "for this run's nonce on /, and drives the machine's Chromium through JavaScript on and off, reduced "
  'motion and 1024 -> 600 -> 1024 px, expecting no page error but the probe\'s own; restores the previous '
  'theme in a finally, re-reads it, then deletes the probe theme and re-reads the list (owner, Q1), through '
  'record-shim.py\'s restore_and_delete, and refuses to start while a probe theme is active. Creates no content, touches no '
  'setting and writes nothing to disk; a page without the nonce voids the run. Also '
  'covers packages/library/modules/core.js, core.d.ts, registry.json and core.test.mjs, and '
  'packages/library/src/modules.ts and modules.test.ts, which the catalogue cannot index under packages/.'),
 ('tools/vendor-icons.py', 'tool', 'Tabler icon vendoring',
  "Story 4.5's vendoring of every Tabler icon as data (R-26, R-92, R-104): downloads @tabler/icons at a "
  'pinned version from the npm registry and refuses to write unless the tarball\'s sha512 is the pinned '
  'integrity and its LICENSE is MIT. Reads the category and tags from icons.json, the outline drawings '
  'from tabler-nodes-outline.json and the filled ones from tabler-nodes-filled.json, and refuses a set '
  'with an outline name already ending -filled, a filled drawing with no outline, an icon with no '
  'category, or a drawing node that is not a path with allowed attributes and brace-free values. Writes '
  'packages/library/icons/tabler.json (version, capture date, command, integrity, the licence text and '
  'every icon) and LICENSE-tabler.txt verbatim; a rerun at the same version keeps the capture date, so '
  'it changes nothing. @tabler/icons is never installed. Also covers packages/library/src/icons.ts and '
  'icons.test.ts, which the catalogue cannot index under packages/.'),
 ('tools/probe/configure-supabase-auth.py', 'tool', 'Supabase Auth configuration',
  "Writes the live project's Auth settings — Resend as custom SMTP, the 15-minute OTP expiry, the "
  'branded sign-in template and the branded email-change template, the site URL, Supabase\'s own '
  'passkey switch, and the two switches around an email change: secure-change OFF so the new '
  'address\'s link alone lands it, and the changed-notice ON so the OLD address is told (R-95) '
  '— and PROVES each one by reading it back; --expect breaks one expectation on '
  'purpose so a green run can be told from a run that checks nothing. Never prints smtp_pass. '
  'Since Story 5.24b (DW-14) it asks for nothing the plan cannot hold: the paid idle-timeout field, '
  'its 402 retry and its stated-not-applied line are gone. Stories 1.4, 2.1, 2.3.'),
 ('tools/probe/run-verify-13.py', 'tool', 'Register probe · item 13', 'Docs-versus-code conflicts; its probe theme is restored, deleted and read back whatever fails (DW-237).'),
 ('tools/probe/run-verify-47.py', 'tool', 'Register probe · item 47', 'The {{#get}} abort threshold. Found there is none per template — Ghost races each get against 5000 ms on both majors — and measured the real marginal cost of a hand-picked item. --identical isolates Ghost 6 query dedup from real query cost. Its probe theme is restored, deleted and read back whatever fails (DW-237).'),
 ('tools/probe/run-verify-a33-cards.py', 'tool', 'Register probe · Koenig card selectors',
  'Reads the class names Ghost\'s own card renderers emit, on both majors, to settle the six '
  'selectors A33 had marked unverified. A SOURCE read rather than a render, and deliberately: the '
  'renderer is the authority, and it covers cards a fixture cannot exercise — the email card never '
  'renders on the web, so no post could ever have shown its class. Its control (four documented '
  'classes must come back) caught a real error on the first run: the probe had assumed Ghost 6\'s '
  'node path and Ghost 5 uses another, so Ghost 5 returned zero cards and the probe refused to '
  'report the unknowns. Reads only — creates nothing, uploads nothing, changes nothing.'),
 ('tools/probe/run-verify-e2.py', 'tool', 'Register probe · E-2 captions',
  'feature_image_caption: its stored shape, {{ }} versus {{{ }}}, and gscan on the triple stash. '
  'Carries TWO controls because the answer turns on a non-difference: a plain-text caption must '
  'render identically both ways, and the same theme must produce an identical gscan rule set with '
  'and without the triple stash. Found the field is a SafeString on both majors — so R-10 #7\'s '
  'carve-out is withdrawn — and that Ghost 6 sanitises it at render while Ghost 5 emits a <script> '
  'straight into the page. Deletes its own posts, then restores the previous theme and deletes its probe theme, reading both '
  'back (record-shim.py\'s restore_and_delete, since Story 5.24c); it refuses to start on a probe theme.'),
 ('tools/probe/run-verify-comment-count.py', 'tool', 'Register probe · the comment count',
  'Whether {{comment_count}} substitutes a placeholder, and what it renders with JS off. Its FIRST '
  'control failed and that was the finding: the helper substitutes nothing server-side, so the probe '
  'could not tell `%` from {count} and refused to report a result. Re-shaped around the real '
  'contract — the count is PREPENDED client-side — which makes "% comment" render as "1 % comment". '
  'Confirms R-10 #8 and falsifies the reason appendix-h1 gave for the opposite.'),
 ('tools/probe/run-f8-storage.py', 'tool', 'Storage sanitizer probe',
  'Proves the only sanitizer in the product is advisory — a client that skips it uploads raw bytes.'),
 ('tools/probe/run-verify-ghostpro.py', 'tool', 'Ghost(Pro) probe',
  'Written and waiting for a Ghost(Pro) Starter trial. Blocks public launch.'),
 ('tools/probe/run-verify-sign-out-everywhere.py', 'tool', 'Sign-out-everywhere harness',
  "FR-A6's sign-out-everywhere, driven through the deployed UI on app.inflozo.com with TWO real "
  'sessions for one user and read back off the wire: the Sessions button measured against the '
  "frame's tokens at 1440 and re-measured at the row's end at 390, the confirm opening on Cancel and "
  'closing on Escape, on Cancel and on a backdrop click with nothing sent, the '
  "primary pressed, and then both access tokens asked of GET /auth/v1/user directly. Its CONTROL "
  'runs FIRST and is the ordinary avatar-menu Sign out: device A signs out and device B must STILL '
  'be signed in — a run where B is signed out has found the pre-2.4 defect (auth-js defaults '
  "signOut() to scope=global) still in place and fails, because signing every device out is also "
  'what the broken build did. rest-refused asserts R-223 (Story 5.24b, DW-40): both former tokens '
  'answer 401 session_not_found directly at /rest/v1 on a read and on a write and the row is '
  'unchanged, while a live ticket, the secret key and anon still read — its control the same ticket '
  'reading its own row just before the press. Since Story 5.24b (DW-41) the press sends scope=others '
  'and then scope=local rather than one scope=global, so a failed first call leaves this device '
  'signed in. Records the project jwt_exp off the Management API, and '
  'proves a magic link after a global sign-out still signs in with the 30-day cookie — a global '
  'sign-out ends sessions, never the account. Plus axe-core at WCAG 2.1 AA over /account closed '
  'and with the confirm open, and over /sign-in?signed-out=all, each at 1440 and 390. Creates one '
  'fixture user and deletes it, comparing the Admin-API user count before and after so a leak is '
  'loud. --check is the plumbing alone and needs no browser and no deployment. Story 2.4.'),
 ('tools/probe/run-verify-email-change.py', 'tool', 'Email-change harness',
  "FR-A4's email change, driven through the deployed UI on app.inflozo.com and read back off the "
  'wire through the Admin API: the frame\'s button measured, the dialog\'s focus, a non-address '
  'and the account\'s own address refused without a request leaving the browser, a fresh address '
  'sent, the second send throttled with GoTrue\'s own seconds, the link redeemed in a browser with '
  'no cookies, and a magic link to the new address landing in the same account — plus axe-core at '
  'WCAG 2.1 AA in three states at 1440 and 390. Its CONTROL is read off the wire before the browser '
  'starts: A\'s own access token, PUT /user with B\'s address, and email_change_sent_at compared '
  'either side — FR-A4 asks for the refusal to happen BEFORE any verification email is sent, and '
  'nothing in the DOM can see that. Creates fixture users A and B and deletes them, comparing the '
  'Admin-API user count before and after so a leak is loud; --to points the run\'s one real send at '
  'an inbox a human can read, because DW-22 says no key here can. --check is the plumbing alone and '
  'needs no browser and no deployment. Story 2.3.'),
 ('tools/probe/run-verify-account-deletion.py', 'tool', 'Account-deletion harness',
  "FR-A5's 14-day deletion window, driven through the deployed UI on app.inflozo.com and read back "
  'off the wire: the Danger zone button measured against the frame\'s tokens at 1440 and at 390, the '
  'confirm opening on Cancel and closing on Escape, on Cancel and on a backdrop click with nothing '
  'sent, a wrong phrase leaving the red button aria-disabled with Enter sending nothing, the phrase '
  'typed and the deadline read straight out of PostgREST as deleted_at + the app\'s own '
  'DELETION_WINDOW_DAYS, the shell\'s door closing on / and /account, the snapshot listed with its '
  'site and downloaded through a 303 to a short-lived Storage signed URL whose bytes are compared '
  'with the seeded ones, Restore clearing both columns on the profile AND the snapshot, and — with '
  'purge_after moved into the past by the secret key, the one state no browser could reach in '
  'fourteen days — the page saying "being deleted" while restore_account() answers false. Its '
  'CONTROLS run first and alongside: both functions called with NO bearer must be refused, B\'s real '
  "session calling restore_account() must not touch A's rows, and B asking for A's snapshot must be "
  '404 rather than a 403 that confirms the id exists. Creates fixture users A and B, a sites row, a '
  'site_snapshots row and one object in the server-only site-snapshots bucket, then deletes the '
  'object BEFORE the users and lists the prefix to prove nothing outlived the account, comparing the '
  'Admin-API user count before and after so a leak is loud. It does not assert that the email '
  'arrived: the app logs Resend\'s status and id and the owner reads the inbox. DW-22 CLOSED '
  '2026-09-11 (Story 3.9) — a reading key now exists and `last_event` is readable, so this is a gap '
  'in the harness rather than in the credentials, and Epic 12 is where a harness first asserts it. '
  'Plus '
  'axe-core at WCAG 2.1 AA over /account closed and with the confirm open, /restore in both states '
  'and /?restored=1, each at 1440 and 390. Since the review it also reads the dialog\'s sentence for '
  'an account with one project, proves a cancelled confirm reopens disarmed, replays the captured '
  'server-action POST with a wrong phrase to reach the server\'s own check, and visits /restore both '
  'signed out and as a restored account; --to points the run\'s one real send at an inbox a human '
  'can read. --check is the plumbing alone, including one real Storage put-list-delete, and needs no '
  'browser and no deployment. Story 2.5.'),
 ('tools/probe/run-verify-account-purge.py', 'tool', 'Account-purge harness',
  "FR-A5's purge — AD-33's one cron for Epic 2 — called on the deployed route and read back off "
  'the wire. Seeds three fixture users: A due (purge_after yesterday), B pending but not due, C '
  'never deleted; A with a row in every table the cascade must empty, a suggestion carrying an '
  'approved image, a vote on C\'s suggestion, and one object in EACH of the four buckets, the '
  'assets one nested two folders deep. Its CONTROLS run first: the route called with no '
  'Authorization header and then with a wrong bearer must each answer 401 with A untouched, so a '
  'green purge proves the bearer is what let it through. Then the real bearer: 200 {"purged": 1, '
  '"failed": 0}, A\'s GoTrue user 404, every one of A\'s rows gone, every prefix listing empty, C\'s '
  'vote_count decremented by sync_vote_count firing inside the cascade, A\'s suggestion still there '
  'with user_id null and anonymized_at set and the image dropped, B and C untouched, and a second '
  'call {"purged": 0, "failed": 0}. It REFUSES to call the route if the route\'s own due query '
  'selects any account this run did not create, so a real pending account stops the run rather than '
  'being purged by a test. --check is the plumbing alone — keys, one admin create-read-delete, and '
  'one put -> list-v2 -> delete under a harness prefix in each of the four buckets, which is also '
  'the first execution of the list-v2 hypothesis lib/storage-drain.ts rests on — and needs no '
  'deployment. --url points a Review run at a deployment URL; it defaults to the apex, which '
  'routing.ts passes through to the same handler Vercel invokes. Story 2.6.'),
 ('tools/probe/run-verify-assets.mjs', 'tool', 'Image library walk',
  "Story 8.1's I/O matrix in a browser against the app and the live Supabase (R-82): a photo, a see-through PNG, a photo "
  'its camera turned and a hostile SVG go up through the page, and each row is held to the bucket\'s own listing and to the '
  'bytes read back and decoded; the same photo again with toBlob made to answer a PNG, so Safari\'s path and its wasm encoder '
  'run under the real content-security policy; a cut connection and Try again, the same image twice, a forged last call '
  'beside the true one, the hour\'s limit, every refusal; S10a, S10b and D8d photographed, axe at 1440, 834 and 390. Story '
  "8.4's steps: two projects saved through the app's own save and the usage index read back, the chip, S10c listing both, the "
  "delete held to Storage's listing, the row, its index rows and the meter, the route signed out and with another account's id, "
  "and readPictures on production naming a deleted id missing. Story 8.5's steps: an upload keeping its source, S10d's facts, "
  "Download's Content-Disposition and bytes, Copy URL fetched with no session and its token's life, a replace through S10d "
  "reaching both projects (the row's new folder and hash, the index rows kept, the meter by the difference, the old files left "
  "named by no row, the canvas address redirecting into the new folder, readPictures' new hash), the same file, another image's "
  "and a growth past the limit refused, a rename read back, a session's update of hash refused, and the three routes with "
  "another account's id and signed out. WRITES "
  'TO PRODUCTION (two throwaway accounts and their files, all deleted at the end), so it needs the owner\'s go in that '
  'session. APP_ORIGIN and APP_PREFIX point it at a local build.'),
 ('tools/probe/plant-assets-83.mjs', 'tool', 'Story 8.3 owner-test plant',
  "Story 8.3's Deploy: makes the two accounts the owner's manual test signs in as — photos uploaded through the app's own "
  "Upload, then one row's stored_bytes raised so one library is 20 KB short of Free's limit and the other over it — and "
  'checks the meter, the gold bar, lighthouse.jpg refused with nothing sent, and the greyed Upload. --check only says '
  "whether either address exists. WRITES TO PRODUCTION and deletes nothing, so it needs the owner's go in that session; "
  'keys through --env-file, none printed.'),
 ('tools/probe/plant-assets-84.mjs', 'tool', 'Story 8.4 owner-test plant',
  "Story 8.4's Deploy: makes the account the owner's manual test signs in as — harbour.jpg, street.jpg and portrait.jpg "
  "uploaded through the app's own Upload, two projects (Orbit Weekly, Field Notes) whose Home pages are saved through the app's "
  "own save naming harbour.jpg in both and street.jpg in one, so the usage index is written by the code under test, then the "
  "harbour's counted size raised over Free's limit — and checks the index's rows, the meter, the greyed Upload and the three "
  "chips. --check only says whether the address exists. WRITES TO PRODUCTION and deletes nothing, so it needs the owner's go "
  'in that session; keys through --env-file, none printed.'),
 ('tools/probe/plant-assets-85.mjs', 'tool', 'Story 8.5 owner-test plant',
  "Story 8.5's Deploy: makes the account the owner's manual test signs in as — harbour.jpg and garden.jpg uploaded through the "
  "app's own Upload, each row keeping the customer's own file (source type and size), and two projects (Orbit Weekly, Field "
  "Notes) whose Home pages are saved through the app's own save naming harbour.jpg, so the usage index is written by the code "
  "under test — and checks the sources, the index's rows, the chip and S10d opened on the harbour, and that lighthouse.jpg and "
  "photo.jpg are there for his steps; it prints each file's size for the test's text. --check only says whether the address "
  "exists. WRITES TO PRODUCTION and deletes nothing, so it needs the owner's go in that session; keys through --env-file, none "
  'printed.'),
 ('tools/probe/run-verify-first-run.mjs', 'tool', 'First Run harness',
  "Story 3.8's I/O matrix executed against the DEPLOYED app and the live Supabase (R-82): a GoTrue "
  'fixture account with nothing answers 307 -> /start on a bare /, 200 on any query string, the doors '
  'in the frame order with Recommended on the first; a site row, a disconnected site row and a project '
  'row each flip the answer the way the rule says, and /start sends an account with anything back to / '
  '(the reverse guard the review added). Raw HTTP, no browser: the two halves of the rule meet at '
  'runtime in a header the proxy writes and a layout reads, and no pure test can see that join. Creates '
  'and deletes its own account. Run at Review and Deploy; APP_ORIGIN points it at a local build.'),
 ('tools/probe/run-verify-site-health.py', 'tool', 'Daily site-health harness',
   # DW-73, as the row above: a subject line and one bullet per concern. No text deleted.
   (
    "FR-C5's daily health check, its cron door, AD-25's notification row and FR-P1's third email, "
    'executed against T1, T3, the live Supabase, the real Resend and the deployed route (R-82).',
    "Story 3.7. Its docstring's step list is DERIVED from a STEPS table in its own source and a "
    "steps-listed assertion fails the run if the two ever disagree — the sibling harness's "
    'hand-typed list went stale three times inside one story.',
    "What it executes: the app's own copy, read out of lib/connect-rule.ts and lib/health-rule.ts "
    'with node --experimental-strip-types and printed rather than retyped, the rolling cap and '
    'the batch size with it; GET /admin/config/ 200 on both majors as the HEALTHY CONTROL first '
    '(standing rule 2), each version recorded; GET /settings/routes/yaml/ 200 on both majors with '
    'the ADMIN key alone — no Staff token — the sha256 of the bytes recorded (that is what '
    'routes_live_sha256 holds) and the body recorded as NOT JSON, which is why CallResult had to '
    "start carrying text; a TAMPERED copy of T3's key — one hex digit of its kid, a key Ghost has "
    'never issued — answering 401 UNKNOWN_ADMIN_API_KEY, so the unhealthy CAUSE is executed with '
    "T3 untouched and nothing to reset; then the app's own whole chain over what the wire just "
    'said, ghostCode(401, envelope) -> ghost_unknown_key -> unhealthy with its sentence, plus '
    '4.48.0 -> ghost_too_old (DW-63, the branch no server can produce since neither test Ghost is '
    "a Ghost 4) and ghost_unreachable -> UNDECIDED, which is what keeps FR-P2's no-nudges true "
    "when somebody's Ghost is briefly offline. The first writing of that step fed Ghost's own "
    'code straight into healthOf and went red, correctly.',
    "due-select runs the CRON'S OWN QUERY against the live table — two claims about PostgREST "
    'that no unit test can reach and that would each have failed as a 400 at 05:40 with nobody '
    'watching: the jsonb filter credentials_present->>admin=eq.true, and a NULLS FIRST order on '
    "last_checked_at, which is what makes the first run DW-62's backfill; it records how many "
    'sites are due and how many have never been checked at all.',
    'notice-rls is the one claim no other gate covers: two throwaway users, one site_health row '
    "written for the first with the service role, then read back through EACH ONE'S OWN session — "
    'the owner sees it, the other sees nothing, an insert and a delete from a user session are '
    'both 403, and the resolve is stamped THROUGH THE data->>site_id FILTER resolveNotice really '
    "uses — notifications is FR-B7's table and has no site_id column, so a jsonb path in an "
    'UPDATE filter is a claim about PostgREST and a 400 there would mean recovery never resolved '
    'anything in production — after which the row leaves the open set the card reads; every '
    'fixture is deleted in a finally and the Admin-API user count is the control.',
    "schedule reads both sides and restates neither: vercel.json's crons carries the path "
    "lib/health-rule.ts's CRON_PATH names and a route.ts is really there. resend sends FR-P1's "
    "third email FOR REAL, composed by the app's own healthEmail, RESEND_FROM -> "
    'RESEND_TEST_INBOX, its id recorded (a User-Agent is set because Resend sits behind '
    "Cloudflare bot protection that answers urllib's default with 403 \"error code 1010\" — "
    'check-access.py:45-49 records the same quirk). Then, with a deployment: the cron with no '
    'Authorization and with a wrong bearer are both 401 from THE ROUTE — body Unauthorized, '
    'x-matched-path naming it, cache-control no-store, so a platform 401 cannot pass for the '
    'control — and the real bearer is RECORDED rather than asserted green, because a real account '
    'whose Ghost is genuinely unhealthy makes 500 the correct answer.',
    'WHAT IT DELIBERATELY DOES NOT DO: it never regenerates a key and never disconnects anything, '
    'so it proves the CAUSE and not the round trip — the card going amber, the email arriving, '
    "the second press sending nothing and the recovery clearing it are the owner's manual test on "
    "the deployed site, which is R-80's gate for a UI story and the one place a real regenerate "
    'belongs. No key, no address and no site title is ever printed. --check runs everything but '
    'the deployed cron and needs no deployment. Story 3.7.',
   )),
 ('tools/probe/run-verify-controls.cjs', 'tool', 'Controls review page harness',
  "Story 4.5's owner's manual test executed against the DEPLOYED /controls page and the live Supabase "
  '(R-82): a throwaway account signed in through the Auth Admin API, every step of the walk at 1440x900 '
  'with real scrollbars, keyboard-only reorder with its announcement, axe-core at WCAG 2.1 AA at 1440 and '
  '390 with a positive control, and the control stamp and content re-render timed under 4x CPU throttle; '
  'the account deleted with the user count read before and after. Committed at Review so the deployed '
  "checks that re-verified the owner's nine findings can be re-run from a clone. Since Story 5.11 it also walks "
  "the design ring over the controls fixture's designs (R-158), and since Story 5.23 the ring's long way round "
  'carries Image position — a setting the next design shares — back exactly as it was left (R-205), besides Card tint. '
  "Since Story 5.24d it takes the repository's own Playwright and axe, measures the dice's pips through "
  "tools/probe/die-pips.cjs (DW-216), and waits for `load` and each page's landmark, never `networkidle` (DW-287)."),
 ('tools/probe/run-verify-pilots.cjs', 'tool', 'Pilots review page harness',
  "Story 4.10's deployed walk of /pilots and the live Supabase (R-82): a throwaway account signed in through the "
  'Auth Admin API, then every pilot at Light and Dark, Desktop 1440, Tablet 834 and Phone 390, and each View as, '
  'switched in the canvas chrome and screenshotted for comparison by eye against the frames, with axe-core at WCAG '
  '2.1 AA inside each canvas (a positive control first), the member arms and Show to read back off the canvas, '
  "Latest Post's panel checked for no number of posts, and Three Up's four feed pages; the account deleted with the "
  'user count read before and after. Since Story 5.24d (DW-287) every load waits for `load` and its own landmark, never '
  '`networkidle`.'),
 ('tools/probe/run-verify-editor.cjs', 'tool', 'Editor shell harness',
  "Story 5.1's deployed walk of the editor at /projects/{id} and the live Supabase (R-82): two throwaway accounts through "
  'the Auth Admin API, A seeded with seed-editor-project.mjs and B given one bare project; the card opens the editor and '
  "S4a's regions are measured at 1440x900 with screenshots for the owner; zero data-inflozo-* at rest with the chrome "
  "stylesheet's live control; every section root's outerHTML equal to /pilots' render; the CSP session with an init "
  "script recording securitypolicyviolation in every frame and new Function('') run from a script carrying each "
  "document's own nonce as the control; the URL scheme's statuses, identical 404s and Back; the canvas scrolling while "
  'the window cannot; axe-core at WCAG 2.1 AA after a positive control; and the skeleton in the raw stream. Both accounts '
  'deleted with the user count read before and after. Refuses a dirty tree or a deployment that is not HEAD. Story 5.15 '
  "adds step 91 inside the CSP session — core run from the editor against the canvas window while designing and in "
  "Preview, B3a's pill and B3b's bar measured, a link and a submit in Preview, the header's menu only in Preview at "
  "Mobile — and step 5's second control, eval called from the editor on the canvas window throwing EvalError. Story "
  "5.18 (DW-230) amends step 4: on the Post canvas the header is told the post's own address, so its root equals "
  "/pilots' with the nav-current class aside, and that class is asserted on its own — none in the editor, Home in "
  "/pilots, which draws a site-wide design at `/`. Story 5.20 adds step 95: the Paywall canvas on the sample — the ink "
  "bar with NOT A PAGE SECTION and Back to post and no Remix or Preview, Layers holding C3a's card alone, the cut and "
  "Ghost's own box for a logged out user and a free member, S4d's gated label for a paid member, the Design block absent "
  "while the library holds no paywall design, the switcher's Template surfaces group — and takes `paywall` off step 6's "
  "404 list, since it is a canvas now. Story 5.21 adds step 96: the seeded project links no site, so every canvas the walk "
  "paints is read for [data-ghost-surface] as it lands and none may appear, with a planted surface as the count's control. "
  "Story 5.23a adds to step 60, on its planted 40-section Home: ⌥↓ on a planted row keeps every section root the same "
  "node and moves one, with the longest task noted; a word typed into a planted heading on the canvas and taken back, the "
  "repaint that ends the session drawing that section fresh and keeping every other root; and Preview in and out, whose "
  "full repaint must equal the canvas node for node — then, since the step now edits the plant, it sends the owed work "
  "with ⌘S and waits for Synced before leaving the editor and putting Home back, so no departing flush lands behind the "
  "restore. Story 5.24d makes its waits the conditions they mean: every idempotent signed-in load — page loads, reloads "
  "and the contexts' own GETs — is retried once with a `stall` note carrying its ISO time, method and path, and a magic "
  "link and goBack never are (DW-183), a HARNESS ERROR carries its time (DW-204); a server action in flight is waited out "
  "before step 89's reload and step 90's read-back (DW-291, DW-284); step 89 replays the captured subject save, valid and "
  "then forged seven ways, and walks Author and Page (DW-219); 66b waits the app's own sync budget (DW-220); step 36 "
  "measures against the section hovered when the scroll settles (DW-222); the screencast decoders skip and count a frame "
  "that will not decode (DW-236); step 6 asks both frame routes signed out (DW-117); the CSP reads no longer leave "
  "Projects out (DW-174); and step 88's pips are tools/probe/die-pips.cjs (DW-216)."),
 ('tools/probe/run-verify-saving.cjs', 'tool', 'Autosave toggle harness',
  "Story 5.8: FR-D10's autosave toggle on /account against the real services (R-82) — the one surface of that story "
  'run-verify-editor.cjs cannot reach, because it is not in the editor. Its own throwaway account through the Auth '
  'Admin API, signed in by magic link and deleted again in a finally. Asserts the Saving card is drawn in its '
  "neighbours' own shell (R-74), that its sentence says the work is always kept on the device and also sent every few "
  "minutes, that turning it OFF asks first in the app's one 460px dialog opening on Cancel (R-115, UX-DR14) and that "
  "the dialog states what it costs (AD-15: the timer alone stops), that Cancel writes nothing, that confirming writes "
  'profiles.autosave_enabled = false per USER, and that turning it back on asks nothing. Every assertion is read back '
  'off the database rather than off the switch. Takes APP_ORIGIN/APP_PREFIX for a local build.'),
 ('tools/probe/run-verify-lock.cjs', 'tool', 'Edit-lock harness',
  "Story 5.17: FR-D18's whole choreography on the deployed editor (R-82), in TWO browser contexts of ONE account — "
  'which is what "two sessions" means here, because a project carries one user_id and team seats are out of v1 '
  '(R-189). Its own throwaway account and seeded "Pilot sections" project, deleted in a finally with the user count '
  'read before and after. Walks every row of the I/O matrix that has a screen: the first opener inserting at '
  "lock_generation 1; the heartbeat carrying AD-16's EDIT count; the second opener getting B5a's bar in the ruled "
  "words, its settings sidebar at 55% and aria-disabled rather than hidden, and commit() refusing so no row moves; "
  'Request editing writing the nudge; B5b arriving as a POPOVER at 440, announced assertively, stating its sync '
  'position before asking; F-079 — focusing the card RESTARTING the countdown rather than stopping it; Hand over '
  'flushing BEFORE the row is deleted; the unanswered request offering the take-over; B5c opening with focus on Wait, '
  'naming the count, never itemising the loss and naming nobody; the CAS advancing the generation by exactly one; and '
  "the displaced session flipping to read-only, told assertively, with its journal cleared unconditionally. Every "
  "expectation is imported from apps/web/lib/lock.ts's LOCK_COPY and constants rather than restated (R-170, standing "
  'rule 4). Refuses a dirty tree or a deployment that is not HEAD; takes APP_ORIGIN/APP_PREFIX for a local build.'),
 ('tools/probe/run-verify-live-content.cjs', 'tool', 'Live content harness',
  "Story 5.18: the connected site's own content on the deployed editor, against real Ghosts on BOTH majors (R-82). Its "
  'own throwaway account with site rows for T3 and T1 (keys from the environment, never printed), a row with a key Ghost '
  'never issued, three unreadable rows (disconnected, no key, plain http) and an unlinked control, each with its own '
  'seeded "Pilot sections"-shaped project, all deleted in a finally with the user count read before and after. Per '
  "major: the editor opening on the site's newest post and its menu under B9's connected pill (solid, mint, 24px); "
  "D5e's SOURCE group; Sample content and back, announced and costing no request inside 60 s, journalling nothing "
  '(Undo still asleep) and storing nothing (a reload reopens on the site); the Section Picker\'s '
  "Latest Post card showing the site's newest post; the Link Picker finding the site's own post; the Post canvas's "
  "SUBJECT rows led by the style-guide entry and a chosen post rendering with no Home marked (DW-230), stored with the "
  "site's mark; the Page canvas's own pages; R-193's starting tag and writer; the panel's shortfall note and R-194's "
  'Preview with sample content, which lands focus on the pill — and, in a second context of the same account '
  "READING ALONG (B5a's bar up), that button and the SOURCE group still live (R-192); Home's page 2; R-98's busy "
  'row on a subject and on the SOURCE row, WATCHED with a MutationObserver from before the press rather than '
  'sampled; and the network cut with page.route — the one simulated condition, named as such — twice: one failed '
  'read, SILENT (nothing new in #editor-said, no "no longer there"), and a new session opened with the network '
  'cut, which must send exactly FAILURES_TO_STOP reads one at a time, stop, and name it. Then a real 401 costing '
  'exactly ONE request and greying the row, the '
  'unreadable rows greyed with their reasons and reading nothing, and the unlinked control reading nothing. LAST, on '
  'T1: a real 429 earned from this machine the way the recorder earns it, and the editor naming it. Across the walk: '
  'no key Ghost answered is asked for again inside 60 s, no answer carries html or plaintext, neither the Content API '
  'key nor codeinjection is in the canvas markup, the page\'s policy refuses nothing, and the full walk\'s request '
  "count is recorded. Every expectation is read from apps/web/lib/live-content.ts and lib/preview-subject.ts or from "
  'the site itself (standing rule 4). Story 5.20 adds, per major, the Paywall canvas on the site\'s own content — '
  "Ghost's box in the site's accent, the tier line counted from the site's public tiers, Tiers in Ghost admin at its "
  "anchor — and, on T3's row, the members record SEEDED to Nobody through the service key (never the Ghost): C3b, the "
  "bar's MEMBERS OFF chip, Re-check refused with its sentence and the record unchanged, the Sites notice and a placed "
  "sign-up section's line, the record put back after. Story 5.21 adds, on T1, Ghost's two surfaces on the canvas: first "
  "from a SEEDED snapshot on T1's row (the strip as the body's first child with #canvas below it, Ghost's three marks and "
  "two vectors kept inert, Portal's button, View as, 834 against 390, Sample content keeping both, the Paywall drawing "
  "neither), then from T1 itself — its Admin key through Manage keys, the re-read on open writing T1's own settings, T1's "
  "button switched ON and its bar's audience emptied with the staff token for about a minute, the canvas compared with "
  "T1's own home page at the same device (the bar within 1px, the button's box within 2px), both put back and read back "
  "in a finally. Since Story 5.24d (DW-251), before T1's 429 step, a simulated condition named as such: the list's own "
  "answer with `meta.pagination.total` raised past LIST_LIMIT, so D5e's capped line on the Post canvas and the Link "
  "Picker's are read for lib/live-content.ts's words, with the same session unrouted as the control. Refuses a dirty tree "
  "or a deployment that is not HEAD; takes APP_ORIGIN/"
  'APP_PREFIX for a local build, MAJORS=5|6 for one major and NO_429=1 to leave out the step that costs T1 an hour.'),
 ('tools/probe/die-pips.cjs', 'tool', "The die's pips, measured once",
  "Story 5.24d (DW-216): the one measurement of where Site Remix's die draws its pips, which had been written three "
  "times. A self-contained function each gate hands to Playwright's evaluateAll over the six .remix-dice__face elements "
  "— the keyboard journey imports it, the editor walk (step 88) and the controls walk require it — returning per face "
  "how many pips it declares, how many different places they land in and its box. It computes each pip's centre from "
  "the face's box and the layer's size rather than reading background-size back, so R-164's regression "
  "(background-size: auto) collapses every face to one place and the journey's stop goes red naming the face."),
 ('tools/probe/seed-editor-project.mjs', 'tool', 'Pilot sections project seeder',
  'Story 5.1: seed({ email, name }) adds one "Pilot sections" project to an account — the slug and style pack made the '
  "way createProject makes them, and site, home and post project_templates rows holding the pilots at their default "
  "content, every doc parsed through AD-27's doc-schema before insert. Writes nothing if the account already has a "
  'project of that name. The harness fixture, and run ONCE for the owner at Story 5.1 Deploy (Question 1, option 1) so '
  'Stories 5.2 to 5.9 test on it. The CLI refuses without --email and prints the URL, never a key.'),
 ('tools/probe/run-verify-dashboard.py', 'tool', 'Dashboard invariants and guards harness',
  # DW-73's shape from the start: a subject line and one bullet per concern.
  (
   "The dashboard's two repeatable controls, driven through the real UI on the deployed site with "
   'two throwaway accounts and read back off the transaction pooler. Story 3.9.',
   'DW-16, the browser-only half: the ⋯ project menu, the New Project Sheet and the account menu '
   'are each NOT VISIBLE and NOT IN THE TAB ORDER before their trigger is pressed — measured with '
   "the platform's own checkVisibility and by trying to focus every control inside — and each "
   'appears when it is, which is the control (an assertion that something is hidden proves nothing '
   'unless the showing is proved too). The modal is CENTRED, read off its rendered box against the '
   'viewport rather than off a class name, because flush-to-the-top-left was the defect and a '
   'class list is not a position; and the delete confirm opens with focus on Cancel, which only '
   "kit/dialog.ts's openOnCancel makes true. Every one of these survives pnpm lint, pnpm "
   'typecheck, pnpm test and the RLS gate.',
   'DW-20, the guards half: the four project actions are CONSULTED, not merely correct. A second '
   'project at the Free cap is refused and the account still holds one row; a delete with the '
   'wrong name typed is refused and the row survives, then the exact name deletes it so the '
   'refusal is a refusal and not a delete that never ran; and a SECOND account\'s project id '
   "forged into this account's rename and delete forms writes nothing, the stranger's row "
   'byte-identical afterwards. Every assertion is the row count or the row itself off the pooler, '
   'never the sentence on screen.',
   "STORY 3.9's not-found with them, because the destinations are on this screen: every drawn "
   'destination the app has no page for — DERIVED from the shell\'s NAV and the account menu\'s '
   'rows, never listed — plus one nonsense URL, each rendering Inflozo\'s own not-found INSIDE '
   'the shell with the sentence in <main>, the sidebar drawn and a way home. The HTTP status is '
   'RECORDED beside it (DW-67) and the blocked-script count asserted zero (DW-18\'s app half: the '
   'catch-all is dynamic and carries the nonce, where the prerendered root not-found had every '
   'script on it blocked). axe-core at WCAG 2.1 AA at 1440, 834 and 390.',
   "STORY 5.24b's DW-27: clear-search — once cap has left one project, /?q=zzzz and /sites?q=zzzz "
   "(a sites row seeded through the service role, so the no-match line and not the empty screen is "
   "what is tested) each say the app's own sentence ending in its Clear search link, and the click "
   'lands on the page without ?q=, the field empty and the card back — the card coming back is the '
   'control. axe-core at WCAG 2.1 AA over both no-match lines at 1440, 834 and 390.',
   '--check is the plumbing alone — keys present, playwright, axe and the postgres driver '
   "resolvable, the app's own sentences evaluated out of lib/{projects,plan,not-found,connect-rule}.ts, and one "
   'real admin create-read-delete — so it runs before the story is deployed. No key is ever '
   'printed, and both fixture accounts are deleted in a finally with the Admin-API user count read '
   'before and after, so a leak is loud.',
  )),
 ('tools/probe/run-verify-ghost-admin.py', 'tool', 'Connect wizard and Admin chokepoint harness',
   # DW-73: a subject line and one bullet per story, rendered into the cell as the subject then
   # `<br>`-separated lines (`cell()` above). NO TEXT WAS DELETED when this was broken up on
   # 2026-09-11 — it was one literal of 11,006 characters, rendered into ONE INDEX.md table cell.
   (
    'FR-C1/FR-C2 driven through the real UI on the deployed site, and read back off the wire and '
    'off the transaction pooler.',
    'Story 3.1 drove a bearer-gated verify route because the Admin chokepoint had no product '
    'caller; Story 3.2 built that caller — the connect wizard — deleted the route (DW-48) and '
    'retargeted this harness at the product. One throwaway Free account signs in from a generated '
    'magic link and drives /sites: with nothing connected the page is the EMPTY SCREEN the owner '
    'asked for at his test (finding 7, 2026-09-08) — his own title and subtitle, read out of the '
    'app rather than retyped, a drawing and two "Connect site" buttons — over the shell top bar '
    'Sites now shares with Projects, whose field says "Search sites…" and which carries no bell '
    "(Story 13.4's). Its button opens S11b, and the sheet is measured at BOTH steps: one box, "
    'because a box that shrank 57px between them was findings 1 and 2. "Where do I find these?" '
    "is a link, not the frame's bordered box (finding 3).",
    '/sites/connect is S2b·1 with the integration screenshot really served, "Done — next" is a '
    'link to S2b·2 with three fields and no Staff Access Token, an http:// address warns under '
    'the field as it is typed, a malformed Admin key is refused before Vault and before the '
    'network, a kid Ghost never issued answers ghost_unknown_key (§37 — keys do not expire), and '
    'a wrong Content API key is caught by the BROWSER with zero POSTs leaving the page (counted, '
    'not assumed). Then T1 connects for real and the wire shows the sites row with its '
    'ghost_version, content_key, site_settings.public_url and credentials_present, the pooler a '
    'private.site_credentials row and a live vault.secrets row behind its ref, and '
    'private.credential_audit an admin_read for config/ with a NULL site_id and then one for '
    'site/ carrying the new id. The card is read off its rendered boxes for the layout the owner '
    'finalised (findings 4 and 6): the new-tab glyph on the address, and "Connected" below the '
    "pills and just above \"Checked …\". The shell's field on Sites finds a site by its title and "
    'by its address. The same address again answers already_connected; T3 on the Free account '
    "answers Appendix F.1's own cap sentence, composed from PLANS rather than typed here. "
    'axe-core at WCAG 2.1 AA over every surface it drives at 1440 and 390. Then GoTrue deletes '
    'the user and the secret must be gone — the cascade path of DW-44 — and every response body '
    'the run received is swept for the keys it typed. Its CONTROLS: §21j re-executed over '
    'PostgREST (vault and the private table 404, /rest/v1/sites 200) and the Admin-API user count '
    'before and after. --check is the keys, that control, and whether playwright, axe and the '
    'postgres driver resolve; it creates nothing and needs no deployment. DW-54 records the Story '
    '3.1 proofs that lost their driver with the route and which story re-drives each; `re-adopt` '
    'here already re-drives the key rotation.',
    'STORY 3.3 ADDED THE PROBES, and with them the decrypt path DW-54 had left with no product '
    "caller: the connect action now runs FR-C2's four probes on the STORED key through call(), so "
    'a connect leaves two vault_decrypt rows and two more admin_read rows carrying the site id, '
    'and the row comes back capability full / source probe (hostSettings is absent on both '
    'majors, so self-hosted and unlimited) with site_settings carrying one code_injection '
    "boolean, portal_button and its source, and the announcement's three values beside 3.2's "
    'public_url. settings-keys re-executes, every run, that the INTEGRATION key really answers '
    'all six keys the probes read — §15h item 21 measured the announcement three with a staff '
    'token. injection-live is the ONE write this project makes to a test Ghost, ruled by the '
    'owner on 2026-09-08: the harness sets the Site-footer code-injection box on BOTH servers '
    'with its own staff token — the integration key is refused, 403 on Ghost 6 and 501 on Ghost 5 '
    "— and restores exactly what it found in a finally, passing or failing. The product's "
    'allowlist is untouched and still denies every non-GET. no-payload-leak then proves neither '
    'codeinjection payload reaches the row, a response body or the rendered HTML; '
    'injection-notice drives the one-time sky notice and its Got it; portal-question and '
    "plan-question drive the only two questions FR-C8 allows, each seeded on the fixture's own "
    'row through the service role because no Ghost and no Ghost(Pro) plan can produce them here '
    '(⛔ §4 T4); and preview-notice reads B15 off the deployed card at 1440, 834 and 390 — the '
    'chip on the STATE line beside Connected (DW-57), Ship it greyed with its reason and Download theme '
    'only when a project links the site (Story 7.26, DW-60, R-297) — then presses Re-check plan and watches a self-hosted Ghost '
    'clear itself back to full. The review of 2026-09-08 added ownership, which forges a SECOND '
    "account's site id into a notice form and proves the row does not move: the four new actions "
    'write under the service role, so one .eq(user_id) inside the action is the whole guard '
    'between two accounts and nothing had ever executed it.',
    "STORY 3.4 ADDED FR-C4's BRAND: brand-keys re-executes, in both modes, that the keys "
    'BRAND_KEYS names (the brand reader takes them off the same settings payload the announcement '
    'reader already reads) are really there on both majors, and records the CONTAINER of each — '
    'navigation is a JSON string, as announcement_visibility is (MEASUREMENTS §40) — and a '
    'connect whose site has a brand now lands on S2c rather than the list, so every connect in '
    'the run passes through it. brand-screen reads S2c against the row the probe just wrote (the '
    'swatch really painted in the accent and captioned with the HEX, the menu as text pills with '
    'no links), brand-js-off proves both its controls are forms, axe-brand runs at 1440 and 390, '
    'brand-skip proves Skip writes nothing and leaves the offer on the card, brand-seed drives '
    'the offer link and Use your brand to a project named from the site with linked_site_id set — '
    "FR-B5's first writer — the pack in force's light accent equal to the site's (no brand key since Story 6.6), the card's tally at \"1 "
    "project\" and the dashboard card computed in that colour, brand-atcap proves the owner's "
    'Question 1 ruling live (the caption NAMES the project before the press and nothing else '
    'about it moves), brand-rerun presses the offer a SECOND time on Pro — the one state in the '
    'run with room to spare, and until the review of 2026-09-08 the one that made a second '
    'project for the same site — and brand-none proves a site with nothing to offer draws no link '
    'and renders the NOT-FOUND page, as does a ?site= naming a row no account carries — both a '
    'real HTTP 404 since Story 5.24b, because sites/brand/layout.tsx decides above the segment\'s '
    'own loading.tsx, before anything streams (DW-67; until then the status was 200, the shell '
    'having streamed before notFound() threw, measured rather than excused).',
    "brand-picker drives the owner's Question 3 ruling — with more than one project the second "
    "press ASKS instead of telling and draws a card per project carrying that project's own 64x44 "
    "wireframe in its own Style-Pack colours (FR-B1's placeholder, no preview claimed), the card "
    'for this site pre-selected so touching nothing writes what Question 1 ruled, and the two '
    'drawings asserted DISTINCT with getComputedStyle. brand-stale posts the EMPTY decision S2c '
    'itself emits at the cap and proves nothing is written and the caption comes back true — the '
    "paywall's own half of useBrand's guard, which every other step walks past by pressing a real "
    'button; brand-picker-js-off reads the chooser off a FRESH document and finds real radio '
    'inputs inside the posting form, one pre-checked, because axe-brand and brand-js-off both run '
    'before any project exists and so had never seen a chooser; axe-brand-picker runs axe with '
    "the cards drawn; and brand-atcap-picker proves the owner's Question 4 ruling in the only "
    'state that reaches it — a DOWNGRADE, Pro with two projects and then Free — where the ticked '
    "card is the site's own project and carries the This site's project label, printing the row "
    'the PRE-RULING rule would have ticked as its discriminating control, and carrying the '
    "owner's Question 6 ruling too — the caption over the cards keeps the limit and names NO "
    'project, because the cards do, asserted with the control that the naming sentence is gone '
    'from that screen while brand-atcap proves it alive at the cap with one project.',
    'brand-logo renders the <img> HALF of the logo slot — what a customer whose Ghost carries a '
    'logo sees, and the branch no run had ever drawn because logo is an empty string on both '
    'majors (MEASUREMENTS §40); the row is patched through the SERVICE ROLE and put back in a '
    "finally, so no Ghost is written. brand-failed-line proves the matrix's insert fails -> the "
    "page says so BOTH WAYS: useBrand's failure branches all redirect to &failed=1, and the "
    'sentence they redirect to had been asserted by its own string length and nothing else at any '
    'level. brand-ownership asks the cross-account question of the two ACTIONS, which is not '
    "ownership's: a second account's real site id is forged into S2c's own Use your brand and "
    "Skip forms and submitted from the fixture's session, and the caller's projects are "
    "byte-identical afterwards with none linked to the stranger's site — these write through the "
    "caller's own session, so RLS is the guard rather than an .eq(user_id). --check also parses "
    'the embedded Playwright script before it spends anything (browser-js): the script is a '
    'Python string until node reads it, so no test in the repository can see a redeclaration in '
    'it, and one surfaced only mid-run. It catches a REDECLARATION and not the shadowing class '
    'beside it — a block-scoped const that puts an earlier caller in its temporal dead zone is '
    'valid syntax and node --check exits 0 on it, executed rather than assumed (review 3, '
    '2026-09-08).',
    "STORY 3.4's OWNER TEST ADDED R-98's OWN TWO, and brand-forged-project with them: busy-label "
    "HOLDS the POST and reads S2c's pressed button inside the hold — it swaps to the app's own "
    'busy sentence with aria-busy and aria-disabled and never disabled, while the button in the '
    "OTHER form is untouched, which is useFormStatus being a form's status and not a page's; "
    'skeleton-shape reads the STREAMED DOCUMENT of / and of /sites and asserts each carries its '
    "own loading sentence and its own fallback drawing and NOT the other's — the pair is the "
    "control, because before the route groups /sites streamed the dashboard's project cards; "
    'skeleton-soft-nav RECORDS, and deliberately does not assert, the path a sidebar press takes '
    'between two commits; and brand-forged-project posts a project_id the caller does not carry '
    "and proves nothing is written — the !picked half of useBrand's guard, which every step that "
    'presses a real button walks past, and with the clause gone the post makes a project past the '
    'Free cap.',
    'STORY 5.24b GAVE IT --only BLOCK[,BLOCK…] (DW-92), so a story that changes one step no longer '
    "pays for the whole run: the blocks the browser half registers in BLOCKS run alone, each on the "
    "seeds it names — sign-in, Pro, T1 or T3 connected from the empty account through the full-page "
    "keys step, the stranger's row — and the full sequence calls the same functions. An unknown name "
    'exits 2 before any key is read; an --only run never runs injection-live, so it writes nothing '
    'to T1 or T3; and in both modes every step prints as it lands, the parent reading the child line '
    "by line under a kill timer. moved-domains gained DW-83's control, moved-order-term: "
    "findSiteByAdminKeyId's own query, read out of server/ghost-admin/index.ts and run read-only, "
    'picks the newer disconnected record without its first order term and the older live decoy '
    "with it. And the full run's own hang was found by reading: from Story 3.7's review press() "
    'called itself, so no full run could pass brand-popup; it is fixed, and a full run is owed. '
    "The story's own steps are blocks too. connect-paths: path-refused types https://example.com/blog "
    "and reads R-219's sentence under API URL with no row written, the root asked and answering 404; "
    "path-page connects T1 by a post's own address and gets T1's root, the positive control (R-226); "
    'address-blocked types https://127.0.0.1.nip.io and reads the audit row\'s detail.blocked (DW-58). '
    'keys-two-fields, inside manage-keys, posts two credential fields to Manage keys and lands on '
    'keys_failed with the row, the credential and the audit count unchanged (DW-81). search-kept '
    'opens both windows over /sites?q= and closes each by ✕, Escape, Cancel, a save and a refusal, '
    'the filter kept every time (DW-82); keys-escape holds the save\'s POST and presses Escape — the ✕ '
    'and Cancel aria-disabled, the window neither closed nor reopened (DW-84). keys-screen reads the '
    'roll hint through Custom (DW-86); keys-test-refused types a 403 and a ghost_unavailable (DW-52). '
    '--check gains pinned-ca: the pooler over SUPABASE_DB_POOLER_URL with the PEM read out of '
    'server/ghost-admin/db.ts connects, and with tls.rootCertificates[0] it is refused '
    'SELF_SIGNED_CERT_IN_CHAIN (DW-50); brand-keys reads the three keys the brand reader keeps (DW-71).',
    'STORY 5.24d GAVE --check schemas-off-rest (DW-294): GET /rest/v1/ on a table that does not exist, with the '
    'publishable key and Accept-Profile private, storage and vault, answers 406 PGRST106 each, the hint naming '
    'exactly public, graphql_public; those two answer 404 PGRST205, the control (MEASUREMENTS §60) — the half '
    'RLS-TEST.sql cannot see. Since Story 5.24e (DW-302) the step calls tools/probe/check-schemas-off-rest.py, the '
    "one copy of the rule, which CI's rls job runs on every push.",
    'Note that --check is no longer plumbing alone — it re-executes settings-keys and brand-keys '
    'against the live Ghost, and since Story 6.6 it evaluates brand-seed-rule (T1\'s live accent seeded into Paper '
    "by the app's own brandSeed); it still starts no browser and creates nothing. Stories 3.2, 3.3 and 3.4.",
    "STORY 6.6 (FR-E5, DW-327, DW-70) ADDED THREE BLOCKS AND MADE --check AND --only T1-ONLY (R-238, DW-326): both read "
    'GHOST6_* alone and name every T3 leg as POSTPONED — settings-keys and brand-keys, a block whose seeds need T3, '
    "and keys-foreign-key — while the full run still connects T3 and waits for DW-326's Ghost 5 pass. brand-pack: a "
    "fresh T1 connect and S2c's Use your brand make one linked project whose style_pack is {preset: paper, packs: "
    "{paper}} with no brand, Paper's record equal to brandSeed's for T1's live accent; the dashboard card, the "
    "editor's canvas --accent, S4a's sixth dot and the Style Pack list's From your site row all wear it. "
    "brand-pack-rerun: Paper planted blue beside a Tangerine record and a mode key, then the popup's press — Paper "
    'seeded again, Tangerine and mode byte-equal, the revision up by exactly one (the compare-and-set). brand-many: '
    "Pro's cap of projects (PLANS), S2c's cards scrolling inside the rail with the caption and both presses in view "
    'at 1440 and 834 in the window and on the full page, the list no scroller of its own at 390, and the projects '
    'and entitlement put back. brand-seed, brand-atcap and brand-picker read the seeded pack instead of '
    'style_pack.brand, and wait with the full run.',
   )),
 ('tools/probe/check-schemas-off-rest.py', 'tool', 'The exposed schemas, checked on every push',
  "Story 5.24e's check of DW-302, run by CI's rls job after run-rls-gate.sh. Hosted Supabase keeps the schemas "
  'PostgREST exposes outside the database, so RLS-TEST.sql cannot see them; this reads them over the wire: GET '
  '/rest/v1/ on a table that does not exist with the publishable key, Accept-Profile private, storage and vault '
  'answering 406 PGRST106 each, public and graphql_public 404 PGRST205 (the control), and the hint naming exactly '
  'public, graphql_public (MEASUREMENTS §60). SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY come from the environment, '
  "else from Vercel's production env with the deploy job's own secrets — the env list, then a by-id GET for each "
  'of those two names and no other — so GitHub holds no new secret. Stdlib only. It prints one line and never a '
  'value, and fails closed: a Vercel or Supabase it could not ask exits 1 saying COULD NOT ASK, told apart from a '
  "schema that is exposed. run-verify-ghost-admin.py --check's schemas-off-rest calls its check(), so the rule "
  'has one copy.'),
 ('tools/probe/run-verify-passkeys.py', 'tool', 'Passkey ceremony harness',
  "The passkey round trip, driven through the deployed UI on app.inflozo.com with a Chrome virtual "
  'authenticator: register, the name it is born with, rename, revoke, and what the revoked '
  'credential does at sign-in — each read back off the wire through the Admin API rather than out '
  'of the DOM. Its CONTROL is a 121-character rename, which the server must refuse; a run whose '
  'control passes proves nothing. Creates its own fixture user from a generated magic link and '
  'deletes it afterwards, comparing the Admin-API user count before and after, so a leak is loud. '
  '--check is the plumbing alone — keys present, Playwright resolvable, one real create-read-delete '
  'against Supabase — and needs no browser and no deployment. Also records whether GoTrue '
  'rate-limits /passkeys/authentication/options under a burst wider than its window. Closed DW-32 (3) '
  'at Dev and DW-32 (4) and DW-33 (1) on the Deploy run of 2026-09-07, whose answers the ledger records. '
  'Story 5.24b adds DW-32 (1) and (2) and DW-91\'s card half: auto-name ASSERTS the fallback Passkey '
  '(the virtual authenticator sends an AAGUID the list does not carry), which is the control for '
  'named-aaguid — a second registration whose getAuthenticatorData() comes back as a copy of the real buffer with '
  'bytes 37-52 set to the first AAGUID in lib/passkey-aaguids.ts, the row then carrying that entry\'s name; then '
  'kill-mid-ceremony signs in with that passkey holding only the finish POST, switches the passkeys row off over the '
  'pooler and lets it go — S1\'s switched-off sentence (read out of sign-in/actions.ts) in the red banner, still on '
  '/sign-in, no sb-*-auth-token cookie — with switch-on, the same press signing in once the row is back, as its '
  'control; inside the hold the card is inert and aria-hidden and neither focus() nor Tab reaches it, and after '
  'the release both do (inert-held, inert-released). PASSKEYS ARE OFF ON PRODUCTION FOR A FEW SECONDS: the row is '
  'read before anything is created and that value is put back three times — at once, in the browser half\'s '
  'finally and in this file\'s, which reads it back and fails the run if it is not as found. --check also reads '
  'the row (never writes it) and needs SUPABASE_DB_POOLER_URL. '
  'Playwright is resolved from the machine, not this repository; PLAYWRIGHT_DIR '
  'overrides. Since Story 5.24d (DW-287) every load waits for `load` and then for the App Router to have hydrated (its '
  'route announcer), never `networkidle`. Story 2.2.'),
 ('tools/probe/report-template.html', 'tool', 'Decision-sheet template',
  'Copy it, replace the findings array, change nothing else.'),
 ('planning-artifacts/INDEX.md', 'live', 'Document index (for AI)',
  'Every document in the project with a one-line brief, generated from disk. Read this first when '
  'picking up the project cold.'),
 ('planning-artifacts/INDEX.html', 'live', 'Document index (for humans)',
  'The same index, browsable and grouped by status.'),
 ('planning-artifacts/CATEGORY-PROMPTS.html', 'live', 'Category prompts, one per category',
  'The prompts that BUILT the library, kept for a re-run of a single category. Every category has '
  'been designed, so nothing here is outstanding work; A23 is marked deleted and has no copy button. '
  'Generated by tools/category-prompts.py, so the master brief inside them cannot drift from the '
  'prompt file. The design work has moved on twice since — the controls pass '
  '(CONTROL-PROMPTS.html) and the design patch pass (DESIGN-PATCH-PROMPTS.html).'),
 ('planning-artifacts/CONTROL-PROMPTS.html', 'live', 'Controls-reconciliation prompts',
  'The controls audit of the whole export against the PRD and Ghost\'s data surface: one primitives '
  'session (P0) plus one patch prompt per category, the 39 recorded decisions D1-D39 (all ruled by '
  'the owner 2026-08-24), and the architect carry-forwards. The pass itself has RUN (2026-08-25); '
  'what keeps the file live is that it is the home of the D-numbers cited across the project, and '
  'some have since been REVERSED and are marked in place — D3, D17, D26 and D27-in-half (2026-08-27), '
  'and D15 (2026-10-16, ruling R-244). '
  'Hand-authored, no generator.'),
 ('tools/category-prompts.py', 'tool', 'Category prompt generator',
  'Extracts the master brief and the category table from the prompt file, reads which categories '
  'exist in the design export, and emits one prompt per category. Asserts it parsed EVERY table row '
  'rather than a count — the first version silently matched a third of them because the notes column '
  'is optional, and a later version asserted `len(names) == 31` over the module registry and duly '
  "broke when the registry moved. Both are derived now. Its date is the page's last content change, through this "
  "gate's `dated()` (DW-132)."),
 ('planning-artifacts/HANDOVER.md', 'live', 'Handover for a fresh session',
  'Everything a new chat needs to continue without reading the previous conversation: where the '
  'project stands, the immediate task, the standing rules, and how the owner wants to work. Update '
  'it whenever the immediate task changes.'),
 ('planning-artifacts/BUILD-BOARD.html', 'live', 'Build board',
  'Where the project stands, what to do next, and every prompt with a copy button. The prompts are '
  'EXTRACTED from build-sequence.md rather than retyped, so the two cannot drift. Historical prompts '
  'deliberately have no copy button — one of them contains an instruction execution disproved.'),
 ('tools/build-board.py', 'tool', 'Build board generator',
  'Reads build-sequence.md and emits BUILD-BOARD.html. Status is declared in the script rather than '
  'parsed, because "is this step done" is a judgement about the world, not a string in a document. '
  "Its date is the page's last content change, through this gate's `dated()` (DW-132)."),
 ('tools/svg-check.py', 'tool', 'Diagram geometry checker',
  'The architecture diagrams are hand-written SVG, and a browser will draw text straight through a '
  'box without complaining. Finds text that overflows its frame, text crossing a shape it does not '
  'belong to, and connector lines cutting through unrelated boxes. Written after a real overlap was '
  'reported — and its first version missed the worst case by only parsing two-point paths.'),
 ('tools/design-patch-prompts.py', 'tool', 'Per-category design patch prompts',
  'Generates DESIGN-PATCH-PROMPTS.html — one self-contained Claude Design prompt per category plus P0, each carrying the four Ghost facts, the ten library-wide rules, its own roster and its own work list, because Claude Design cannot read this repo and each prompt is pasted into a fresh chat. Rosters DERIVE from the export via export-roster.py so design numbers cannot drift; only the rulings are authored here. **Its FACTS, OUTPUT and CSS are imported by every later pass**, so the standing instruction in OUTPUT — never ask the owner mid-session, record the question as OPEN FOR THE OWNER and carry on — reaches all of them from this one place.'),
 ('tools/design-patch-prompts-2.py', 'tool', 'Design patch prompts — pass two',
  'Generates DESIGN-PATCH-PROMPTS-2.html: the SPEC half of every ruling taken after pass one — '
  'R-30 to R-38, the carried-forward R-2/R-10/R-29, and two findings that came out of execution '
  'rather than a ruling (the caption difference between majors, and the comment count rendering '
  'nothing without JS). A SEPARATE file rather than an edit to pass one, because pass one is the '
  'record of what was actually sent and a record is not rewritten. Imports the four Ghost facts, '
  'the output contract and the page CSS from design-patch-prompts.py; rosters DERIVE from the '
  'export. Only the work lists are authored, because a ruling cannot be derived.'),
 ('tools/design-patch-prompts-5.py', 'tool', 'Design patch prompts — pass five',
  'Generates DESIGN-PATCH-PROMPTS-5.html. Mostly one mechanical job repeated: the Image-focus sweep, '
  'whose category list is DERIVED by the same test pass four uses. Three categories carry one extra '
  'item — A33\'s card selectors settled by execution, and A4 and A6, whose CATEGORY LAYERS still '
  'describe the Actions control as it was before the 2026-08-31 split while their own patch notes '
  'have it right. That pair was found by reading the layer rather than counting matches: A1, A2 and '
  'A32 quote the old value list too, but only as the mapping, which is correct.'),
 ('planning-artifacts/DESIGN-PATCH-PROMPTS-5.html', 'live', 'Design patch prompts, pass five',
  'The owner-facing page for the fifth patch pass. Runnable in any order; nothing depends on '
  'anything else. RAN — verified by tools/verify-design-pass.py.'),
 ('tools/design-patch-prompts-4.py', 'tool', 'Design patch prompts — pass four',
  'Generates DESIGN-PATCH-PROMPTS-4.html: the spec-side half of R-48 to R-59, over eight categories. '
  'Carries the FIVE questions that needed no ruling at all — the pack tokens, the main-feed '
  'designation, the dependency declaration, hand-picked order and multi-module designs — in every '
  'prompt, because each was raised in more than one category. Names one job it starts and does not '
  'finish: Image focus is enumerated separately in 21 specs instead of being one shared control, so '
  'P0 gains the definition and the rest need a sweep. That sweep list is DERIVED from the export, '
  'never typed, because a hand-written list of private copies is one more thing to go stale.'),
 ('planning-artifacts/DESIGN-PATCH-PROMPTS-4.html', 'live', 'Design patch prompts, pass four',
  'The owner-facing page for the fourth patch pass — eight prompts, P0 first because it holds two '
  'shared controls every category inherits. RAN — verified by tools/verify-design-pass.py.'),
 ('tools/design-patch-prompts-3.py', 'tool', 'Design patch prompts — pass three',
  'Generates DESIGN-PATCH-PROMPTS-3.html: the six spec-side halves of the owner\'s nine rulings of '
  '2026-09-02, over seven categories. Small by design — four of the seven close a question the '
  'pass-two session raised rather than answered, which is the behaviour the prompts asked for. '
  'Imports everything shared from the pass-two generator, which imports its own from pass one; only '
  'the work lists are authored. A third file rather than an edit to the second for the same reason '
  'the second was not an edit to the first: each is the record of what was actually sent.'),
 ('planning-artifacts/LIBRARY-QUESTIONS.html', 'record', 'Open questions — the decision sheet, answered',
  'Every question every category specification still leaves open after the 2026-09-02 rulings, as a '
  'sheet the owner answers in the browser: plain-language explanation, numbered options with one '
  'recommended, a note box per item, and a Copy-my-reply button that assembles the lot. Built from '
  'tools/probe/report-template.html, which is the pattern ROUND-4-FINDINGS.html used and the one the '
  'owner has actually decided from before. **ANSWERED 2026-09-03** — seventeen on the recommendation, one (D11) returned as a better answer than either option offered. The rulings are R-48 to R-59 in reconcile-designs-decisions.md §A6; this file is the dated record of what was asked and how it was put, and is not edited.'),
 ('planning-artifacts/DESIGN-PATCH-PROMPTS-3.html', 'live', 'Design patch prompts, pass three',
  'The owner-facing page for the third patch pass — seven prompts, runnable in any order because '
  'nothing here depends on anything else. Carries the six spec-side rulings of 2026-09-02 (R-39 to '
  'R-47, less the three that changed a requirement and landed directly). RAN — verified by '
  'tools/verify-design-pass.py.'),
 ('planning-artifacts/DESIGN-PATCH-PROMPTS-2.html', 'live', 'Design patch prompts, pass two',
  'The owner-facing page for the second patch pass — one prompt per category that has work, P0 '
  'first because the greyed-control treatment is drawn there once and every later category points '
  'at it. RAN — verified by tools/verify-design-pass.py. Nothing in it is a question: the normative half of every item is already in '
  'the PRD and the spine, and this carries it into the designs. Copy buttons and browser-stored '
  'progress ticks; verify each returned export with tools/verify-design-pass.py.'),
 ('planning-artifacts/DESIGN-PATCH-PROMPTS.html', 'live', 'Design patch prompts, per category',
  'The owner-facing page for the design patch pass — one prompt per category plus P0, with copy '
  'buttons and browser-stored progress ticks. THE PASS RAN on 2026-08-31 and '
  'tools/verify-design-pass.py confirms it: every structural check passes. Kept live because it is '
  'generated and gated, and because re-patching one category is a copy-button away. Rosters DERIVE '
  'from the export, so the design numbers in it cannot drift.'),
 ('tools/appendix-a-prompts.py', 'tool', 'Appendix A prompts — generator',
  'Generates APPENDIX-A-PROMPTS.html by extracting the fenced prompt under every ### A heading of '
  'EXPERIENCE.md Appendix A — retyped nowhere, so the page cannot drift from the spine — grouped as '
  'the two sessions the preamble names: A7 with A8, then the rest in heading order. The export '
  'warning and the Handlebars line are lifted from the preamble the same way. --check fails when '
  'the page is stale against the spine, and the gate runs it.'),
 ('planning-artifacts/APPENDIX-A-PROMPTS.html', 'live', 'Appendix A prompts — the page',
  'The owner-facing page for the Appendix A Claude Design prompts, with copy buttons and '
  'browser-stored progress ticks, extracted from the spine so it cannot drift. A7 with A8 first, '
  'then A1 to A6; export the whole project once, after the last session, then run the export runbook '
  'on the build board once. RAN \u2014 both sessions, export landed 2026-09-04; kept as the record of what was asked.'),
 ('tools/derive-control-lines.py', 'tool', 'Derive the Controls: union',
  'Attempts each category\'s Controls: line and does NOT succeed: the specs declare controls in at least four shapes (a per-design `Control | Values` table, a prose line with names before colons, another with names before brackets, and typed enum rows), the granularity differs by an order of magnitude between them — 53 names for one category, 3 for another — and eight categories carry nothing readable at all. Kept because it MEASURES the gap and names the eight, and because the fix is cheap: if every spec carried the per-design Control|Values table A1-A3 already use, this becomes reliable. Do not land its output as-is.'),
 ('tools/derive-module-reach.py', 'tool', 'Which designs declare which script',
  'Re-derives research §2.1\'s "Designs requiring it" and "Trigger in the inventory" columns from the export — they named designs the export superseded (row 2 cited "A1 #11 Sidebar Trigger" when A1 #11 is Side Rail). Counts a module only where a design\'s OWN declaration names it: the per-design Behaviour-module line, or the roster table\'s Module/Declares column. A name appearing in category prose is not a declaration, which is what stops every A1 design claiming accordion by association. A17, A18 and A19 declare only in prose and are reported as gaps rather than guessed at. --check (Story 4.7) reads no export and keeps FR-G7\'s one table one table: packages/library/modules/registry.json\'s names must be §2.1\'s live rows in order, each editSafe must be its §7 yes/no, every other live §7 row must be core or cards.js, and cards.js must have one; pnpm test runs it, and a flipped editSafe turns it red naming the module.'),
 ('tools/check-baseline.mjs', 'tool', 'The Baseline floor, checked by execution',
  "Story 4.8's check of FR-G8, run by pnpm test and therefore by CI and the Vercel build. Controls first: "
  "new ImageCapture() linted as a module must be refused by eslint-plugin-compat at the floor's Safari (proof the pin "
  'reaches the lint — ImageCapture ships in Safari 17.4, which an unpinned floor passes), AD-1\'s core ban linted as a core file '
  '(since Story 5.24c, DW-4: a Date\'s argument-less .toString() refused, n.toString(16) clean, and a disable comment '
  'refused its effect — .localeCompare() still refused under /* eslint-disable */, because the core block sets noInlineConfig), '
  'a second notBaseline entry must be refused '
  'naming R-105, an entry whose css names something other than its feature must be refused, text-wrap-pretty gaining '
  'a low date must be refused asking for its date, '
  "an altered Tier-2 date must be refused naming both dates, size-limit at 1 B must report "
  'passed: false, and stylelint-plugin-use-baseline is diffed against web-features at the pin over every '
  'identifier-shaped css.properties row, through the real config, naming every row wider or narrower. Then it '
  'prints the floor computed two ways (browserslist for a module file, research §A3 over web-features) and fails '
  'on any browser that disagrees; confirms no browserslist key reaches the root or apps/web; recomputes every '
  'Tier-2 widely date as baseline_low_date + 30 months; runs the matrix\'s Tier 1/2/3, @supports, nesting and '
  "prefix rows and the repository's own stylesheets through stylelint (Ghost's vendored card CSS ignored); and "
  "measures bundle()'s maximal main.js with size-limit at NFR-2's budget — 40,960 bytes, gzip level 9 (DW-140) — "
  "as a warning, its size held equal to zlib's own gzip and NFR-2's sentence held to naming it. Also covers "
  'the pin in the root package.json, packages/library/baseline.json (the Tier-2 allowlist and the plugin\'s named '
  'differences) and the root stylelint.config.mjs (the plugin, max-nesting-depth, the prefix closure and the three '
  'custom rules inflozo/supports-tier-2, inflozo/prefix-pairs and, since Story 7.6, inflozo/motion-gated), which the '
  'catalogue cannot index. Since Story 7.6 (FR-G4) it also holds motion: a never-ending animation outside '
  '@media (prefers-reduced-motion: no-preference) is refused by inflozo/motion-gated, the same lines gated (alone or with '
  'a width) and a finite animation are clean, and the rule is kept out of the plugin-against-the-pin diff; and a module '
  "file but core.js naming prefers-reduced-motion is refused by eslint.config.js's FR-G4 rule (a string and a template "
  "literal), if (ctx.reducedMotion) return is clean, core.js lints clean while its own text at another module's path is "
  'refused, and a disable comment silences nothing. Since Story 7.8 (DW-137, DW-139), each behind its control: '
  "inflozo/tier3-by-name (stylelint.config.mjs) refuses by name every function and at-rule prelude form or descriptor "
  "below Widely on the pin, derived from web-features — the four DW-139 witnesses, @font-face's ascent-override and "
  "@import's supports() refused, Widely look-alikes passing — and the config is diffed against the pin over css.properties, "
  "css.types, css.at-rules and css.selectors, one probe form per family, each family's unexpressible keys printed as its "
  "ceiling; every design's index.html and the compiled pilot theme's templates are held to the pin element by element "
  "and attribute by attribute (a planted popover refused, fetchpriority passing on <img> and refused on <link>); the "
  "compiled pilot theme's emitted CSS — screen.css, each template's <style>, cards.css when it ships — lints clean through "
  "the root config (@container style(--x: 1) planted in screen.css refused); and gate/quality.ts sits under AD-1's ban (a "
  "node:fs import at its path refused, the same line at gate/gscan.ts not). It stores no floor: it prints one."),
 ('tools/check-catalog.mjs', 'tool', 'The string catalog, checked by execution',
  "Story 4.9's check of FR-Q6, run last by pnpm test and therefore by CI. Controls first, each handed a broken "
  'subject and required to fail naming it: a key removed from catalog.json, a default changed in one copy only, a '
  'key moved out of order with a mark dropped and a retirement lifted, a key written twice in the bytes, an '
  "apostrophe-quoted default, an ICU plural and an ICU-escaped brace (each showing both renders or the throw), and "
  'an unlocked credit key, a supersededBy in one copy only (from either side) and a key an earlier committed catalog '
  'held. Then it holds appendix-h1 §3 and packages/library/strings/catalog.json equal in order '
  "and in both directions, the superseded-by form included (DW-148), runs catalog.ts's format rules, renders every "
  "default through intl-messageformat 5.4.3 (the version both Ghost majors bundle, refused if the installed one "
  "differs) against the shim's t(), reads every committed catalog.json from git and fails on a key gone since "
  "(DW-143) or a key whose placeholder set changed in place (Story 7.27b, appendix-h1 S3; its control a {count} that was "
  "{n} at a commit, not caught with the comparison removed), and prints the totals per namespace. Also covers packages/library/strings/catalog.json and "
  'src/catalog.ts, which the catalogue cannot index (the package BASES gap). It stores no count: it prints them.'),
 ('tools/check-library-release.mjs', 'tool', 'The library release, checked by execution',
  "Story 7.27a's check of FR-J14's machine-readable changelog, run by pnpm test after check-catalog and therefore by CI. "
  'Controls first, each handed a broken subject and required to fail naming it — and, where it says so, not to fail with '
  'the check taken out: a design edited in memory (named with its new digest), a unit added with no release and a unit '
  'gone, a committed release edited to hide a change (named with the commit that held it, also when the edit is itself '
  'committed) and a release removed, an '
  'uncovered change, a strings change covered by a catalog key entry and by nothing else, each bad shape (non-consecutive '
  'numbers, release 1 with an entry, an unknown kind, empty or multi-line prose, empty ids), the reverse (an unchanged '
  'digest re-recorded, an entry naming a unit its release did not change, a change filed as a new design), a file in no '
  'unit, and an entry naming no unit; and Story 7.27b\'s, in memory over A17 #1\'s shape: a value a release offered gone '
  'with no map, a compile target lost, a content prop retyped (each not caught by the map rules), a map with no schema '
  'migration entry (the same map named passing), and a map whose source is still offered; and Story 7.27c\'s (R-305): '
  'a release superseding the last design of a category offered on a file, named with the category, the file and the release, '
  'not caught with the supersede set taken out of the rule, and passing beside a second design. '
  'Then it runs packages/library/src/changelog.ts\'s shape and coverage rules over packages/library/CHANGELOG.json, '
  "computes every library unit's digest from the files git lists (AD-2's data plus the GSCAN pin: each design, each "
  "category's content.json, each preset, the rest of packs.json, the string catalog, the modules, the icons, the font "
  "pool and the gscan pins) and holds them equal to the fold of the releases both ways, holds every listed file to a unit "
  "or a named reason (NOT_THE_LIBRARY), holds every entry id to a unit, and holds every committed CHANGELOG.json from git "
  'to the record (a shallow clone reads what it holds and says so; the check job is full) so a committed release is never edited. '
  "Since Story 7.27b it holds FR-J14's backward-compatibility contract (src/contract.ts): each release's design.json and "
  'content.json, read at the commit that first holds that release, against the library now — targets, contexts and '
  'content props only grow, a universal narrowing only grows, and a control or value leaves only through the design\'s '
  'migrations map, held total and not live and named by a schema migration entry. Since Story 7.27c (R-305) no release '
  'may supersede the last design of a category offered on a file (each native template, the membership canvases and a '
  'Routes Manager template). --draft prints the next release\'s '
  'skeleton. Also covers packages/library/CHANGELOG.json, src/changelog.ts and src/contract.ts, which the catalogue cannot '
  'index (the package BASES gap). It stores no count: it prints them.'),
 ('tools/check-snapshots.mjs', 'tool', 'The pilot snapshots, checked by execution',
  "Story 4.10's check of NFR-6(c1), run last by pnpm test and therefore by CI. Controls first, each handed a broken "
  'subject in memory and required to fail naming it: a design with one class changed (naming the file and its first '
  'differing line), a missing snapshot, a snapshot with no design, a title binding added to A1 #1 at default.hbs '
  "(checkBindings refuses it), A24 #1 rendered at index.hbs (FR-H7's refusal naming title) and A17 #1 at post.hbs "
  "(R-7's refusal). Then, for every design directory under packages/library/designs/ at every compileTarget, it "
  'validates and assembles, runs checkBindings ([] — DW-130), renders the canvas against Orbit Weekly and the theme '
  'with content and control defaults, and holds the one theme text equal to packages/library/snapshots/{category}/{n}/ '
  "(template.hbs and partials/); renders the controls sample through both emitters at each of its targets (DW-121); "
  "and holds A17 #1's no-param post-card partial and four feed pages and A4 #13's one fixed post. --update rewrites "
  'the snapshots; CI never passes it. Also covers the designs and the snapshots, which the catalogue cannot index '
  '(the package BASES gap: a snapshot is generated output, DW-94). It stores no count: it prints them. Since Story 7.1 '
  'three rows more, each behind its control: every class a design writes is its root {category}-{n} or begins with '
  '{root}__ or {root}--; no two designs declare one data-partial name; and the five-pilot project (tools/pilot-theme.mjs, '
  'fixed words) compiles with Paper to a theme Handlebars 4.7.9 parses, with one {{{body}}}, no fingerprint, every partial '
  'referenced and the same bytes twice. Since Story 7.2, further rows each behind its control: the pilots\' package.json '
  'raises no GS010-* or GS100-* result at any level under gscan 6.4.2 at v6 (the control: posts_per_page "12" raises '
  'GS010-PJ-CONF-PPP-INT), and the builder\'s name in package.json outside its three named marks is caught (the control: '
  'the clean file passes). Since Story 7.4, rows each behind its control: the pilots\' fonts are D1\'s pool files with '
  'pool.json\'s sha256, preloaded and faced through one {{asset}} address, each family\'s licence at the root and no font '
  'host named; gscan 6.4.2 raises no GS051 (the control: the two --gh-font-* forms taken out raise it); A4 #13 alone '
  'carries the dark hook its key hashes to, and the token block its rules; and cssFailures\' four rows — the strip sound, '
  'its gap printed as a WARNING FR-G7 line that passes, AD-37, and each template\'s CSS within 50 KB gzipped with the '
  'whole screen.css reported. The determinism row compares a font\'s bytes by content. Since Story 7.6, rows each '
  'behind its control: checkGhostMarkup over the pilot theme returns nothing (the control: one copy with ghost_head '
  'above the stylesheet, post_class on <body>, A17\'s sizes removed, data-portal="share" and {{@member.email}} planted '
  'names each); post.hbs\'s sections sit inside POST_ARTICLE and no other template carries <article or post_class (the '
  'control: the article removed is named by rule 3); the pilot compile runs checkChromeText and returns (the control: '
  'A24 #1\'s title binding shipping its authored English throws V1\'s sentence); checkGhostMarkup over every design\'s '
  'rendered theme text returns nothing (the control: A17 #1\'s sizes removed); and gscan 6.4.2 at v6 raises no '
  'GS001-DEPR-* on the pilot theme (the control: {{@blog.title}} appended raises GS001-DEPR-BLOG). Since Story 7.7 every '
  'gscan row runs through runGscan (@inflozo/theme-compiler/gate, the one caller of gscan) on BOTH pinned checkers — '
  '4.49.7 at v5 and 6.4.2 at v6 — each row named per checker, at error and warning level (runGscan drops '
  'recommendations, which Ghost\'s upload answer never carries); and rows each behind its control: the pilot theme\'s '
  'gscanGate verdict is blocked on exactly GS050-CSS-KGWF and -KGWW (ref styles) and warned on exactly page_switch_unused '
  '(the control: the pilots plus tools/pilot-theme.mjs\'s SCAFFOLD give an empty, unblocked verdict), and a customer\'s '
  'words — the four brace-free error words in A4 #13\'s eyebrow and currency_symbol in every layer name — raise none of '
  'GS001-DEPR-CURR-SYM, -SITE-LANG, -LABS-MEMBERS or GS060-JS-GUA (the control: the same words written raw into post.hbs '
  'raise each). Since Story 7.8 (FR-J17), rows each behind its control: the pilot theme\'s qualityGate verdict is empty, '
  'its wall time printed (the control: an <h4> planted after A24 #1\'s <h1> in post.hbs gives exactly one heading_skip, '
  'refs[0] post.hbs); axe-core runs QUALITY_RULES\' own axe ids in jsdom over each page readPages assembles and reports '
  'nothing, refusing an installed axe-core other than AXE_CORE (the control: on the planted pages axe reports '
  'heading-order on post.hbs); and themeFailures carries AD-34\'s leaks through leftovers (the control: a planted '
  'expression token and an orphan partial are each its sentence), with leftovers clean over the pilot theme.'),
 ('tools/pilot-theme.mjs', 'tool', 'The five-pilot project, compiled',
  "Story 7.1's one builder of the project CI and the T1 recorder both compile: the site doc's A1 #1, Home's A4 #13 · "
  "A17 #1 (main feed) · A22 #1, Home's page 2's A17 #1 (pageTwo, compiled to index.hbs), post.hbs's A24 #1 and an A22 #1 "
  "with Home's content so it hoists; since Story 7.3 also a Tag page 2 at per-row two over an untouched Tag page 1 and an "
  "Author page whose one A17 #1 is hidden, and pageStacks, what each page is made of by the runtime's own synthesize and "
  "pageTwoStack. A "
  "page word goes into A4 #13's eyebrow and a layer word into every layer name; one layer name is hostile and A22 #1's "
  "text carries AD-5's shapes. Designs are read and validated from disk; the compile is compileTheme with Paper, handed "
  "a theme identity (CI's fixed one is PILOT_THEME, inflozo-pilots · 1.0.0 · Pilot sections; Story 7.2) and, since Story "
  "7.4, Paper's pairing, the font pool read from packages/library/fonts/ (poolFonts) and darkEnabled, with A4 #13's "
  "Background set to Contrast in Dark. Since Story 7.4 it also exports cssFailures, the independent oracle CI runs on the "
  "stripped stylesheet (jsdom's CSSOM and Element.matches over the compiled section roots: soundness, the gap as a "
  "warning, AD-37 and the 50 KB per-template budget; pnpm themes runs it over every design), and textFiles. Also exports "
  'themeFailures, the check both callers hold a compiled theme to: Handlebars 4.7.9 (the compiler\'s test parser) '
  'parses every template, one {{{body}}} and no other triple-stash but {{{html}}} as partials/content-cta.hbs\'s first '
  "line (Story 7.3), no fingerprint (package.json read without its three named marks — name, author and FR-J13's marker "
  "— by unmarked(), and refused when it does not parse), every partial referenced but the paywall, which Ghost's "
  "{{content}} runs; a font's bytes are skipped, never scanned as text. Since Story 7.7 it exports SCAFFOLD, §73's two "
  "labelled files (Story 7.13's cards.css with D12's two widths, Story 10.79's stand-in page.hbs reading the page "
  "switch), the one copy CI's clean-verdict control and the recorder's upload both use. Since Story 7.8 themeFailures "
  "reads AD-34's leak assertions — no consumed directive, no expression token or user-text marker, every partial "
  "referenced but the paywall — through the quality gate's leftovers, never spelled here; and it exports axeOn, axeIds "
  "and AXE_VERSION, axe-core over one page with QUALITY_RULES' own axe ids in jsdom, the one spelling check-snapshots and "
  "the recorder both run. Since Story 7.33 it exports compileProject, the one compile input the pilots and every design's "
  "synthetic theme (tools/check-library-themes.mjs) share, and its internal-reference scan is the compiler package's "
  "references.ts, anchored to comments (DW-339). Node 24."),
 ('tools/check-library-themes.mjs', 'tool', 'Compile CI — every design, compiled into a theme of its own',
  "Story 7.33's lane for NFR-6(b): pnpm themes, or pnpm themes a17 a4/13 for those categories and designs. One synthetic Ghost "
  "theme per design directory under packages/library/designs/ — its section on every file it targets, at its starting values, "
  "every content field with no start filled (an unset picture or link ships no markup, so no check would read it) — compiled "
  "through tools/pilot-theme.mjs's compileProject and judged by one function: the compile's own placed record names the section "
  "on each file; themeFailures; FR-G7's scripts; every size= an image size package.json declares; every {{#if}} and {{#unless}} "
  "on a field the context matrix resolves where it stands (Handlebars 4.7.9, partials followed in place — the one check written "
  "here); cssFailures at the start, and again over a second compile with one copy of the section per other control value; both "
  "pinned gscans with no result at either level; qualityGate at either level and axe-core over every page it reads; and the "
  "Baseline floor's markup and emitted-CSS rows. Controls first: each a broken copy of a passing theme handed to that same "
  "function, one that is not caught failing the run, and so does a check with no control. Prints one sheet, a pass or a fail "
  "beside each design under its category — what a category's owner gate reads — and appends it to GITHUB_STEP_SUMMARY; WARNING "
  "FR-G7 and WARNING NFR-2 lines (the run's heaviest main.js) never fail it. Until Story 10.79 gscan alone is handed a stand-in "
  "page-switch.hbs, counted on the sheet. Runs in .github/workflows/themes.yml — nightly, on a push to its inputs, on demand — "
  "and in ci.yml's check only when the gscan pin moves; never in pnpm check, never in deploy's needs (R-116). No Ghost host, no "
  "network. It stores no count: it prints them. Node 24."),
 ('tools/synthetic-project.mjs', 'tool', 'The synthetic project — one design on every file it targets',
  "Story 7.33's project, a file of its own since Story 7.34, so that pnpm themes (tools/check-library-themes.mjs) and pnpm fidelity "
  "(tools/fidelity/) compile the same one: the design's section on each file it targets, a feed twice, every content field with no "
  "start filled. It runs nothing on import. Node 24."),
 ('tools/fidelity/run-fidelity.sh', 'tool', 'The canvas against a real Ghost — NFR-6(c3)',
  "Story 7.34's lane, pnpm fidelity: each design uploaded to T1 as a theme, its live pages photographed and compared with the canvas "
  "drawn from T1's own content, at the render matrix's two numbers and in its image. IT WRITES TO T1 and puts its theme back: the "
  "owner's go on a computer, every night on GitHub (R-322, .github/workflows/fidelity.yml, never in deploy's needs). pnpm fidelity "
  "a17 a4/13 narrows it; --tonight is the date's designs; routes is the Routes Manager's pages; --restore puts T1's theme back "
  "after a run that died; --approve records the owner's yes to a difference (R-323). The rules are docs/render-matrix.md's."),
 ('tools/fidelity/fidelity.spec.mjs', 'tool', 'The canvas against a real Ghost, the run itself',
  "Story 7.34: one Playwright test. The control first — a change planted on a live page must fail — then a line per design under its "
  "category, each live page proved this run's by its stylesheet and its sections, T1 put back and read back whatever failed."),
 ('tools/fidelity/cases.mjs', 'tool', 'The fidelity case list, derived',
  "Story 7.34, pure: a design's pages on T1 and its cases, which designs are risky, the date's batch, and whether an approval stands."),
 ('tools/fidelity/draw.mjs', 'tool', "The fidelity lane's canvas half",
  "Story 7.34: one page as the editor's canvas draws it from T1's content, through the functions the editor's paint() calls."),
 ('tools/fidelity/t1.mjs', 'tool', "The fidelity lane's door to T1",
  "Story 7.34: the one place the lane reads or writes the test server — when a run may start, the upload and its check that nobody "
  "else is using T1, the theme and routes.yaml put back, the two probe members. Keys are read in-process and never printed."),
 ('tools/fidelity/approve.mjs', 'tool', "The owner's yes to a difference, recorded",
  "Story 7.34, R-323: pnpm fidelity --approve writes tools/fidelity/approved.json; an approval stands until the design's files change."),
 ('tools/fidelity/fidelity.test.mjs', 'tool', 'The fidelity lane, checked offline',
  "Story 7.34, part of pnpm test: the batch over any thirty nights, approvals, and every guard and way back of T1's door against a "
  "fake Ghost. No network."),
 ('tools/fidelity/playwright.config.mjs', 'tool', 'The fidelity runner configuration',
  "Story 7.34: the render matrix's two numbers, read from its own configuration; one test, one worker."),
 ('tools/theme-floor.mjs', 'tool', 'The Baseline floor over a compiled theme',
  "Story 7.33: the markup (DW-137), emitted-CSS and size-limit (DW-140) helpers, moved out of tools/check-baseline.mjs, which "
  "runs on import, so that tools/check-library-themes.mjs calls the same ones: judgeMarkup, emitted, lintSheets, measured, "
  "sizeRow. Imported, never run. Node 24."),
 ('tools/quality-gate.mjs', 'tool', 'The quality gate over any Ghost theme',
  "Story 7.8's door for FR-J17's negative control: node tools/quality-gate.mjs <theme-dir> reads any Ghost theme "
  "directory (never node_modules or .git; text where the gate reads text, bytes otherwise) and prints one JSON object — "
  "qualityGate's verdict with Paper's pack and an empty library (a theme Inflozo did not compile has none, so the required "
  "set is REQUIRED_TEMPLATES), and the theme's screen.css (assets/built/ where Ghost's themes build it, else assets/css/) "
  "through the root stylelint.config.mjs, each warning's line and rule. Exits 0 whatever the verdict says and 2 when the "
  "directory cannot be read. The T1 recorder runs it over Ghost 6.58.0's own Casper and Source (MEASUREMENTS §77). Writes "
  "nothing. Local only. Node 24."),
 ('tools/record-gscan.mjs', 'tool', 'gscan rule inventories, recorded',
  "Story 7.7's AD-23 recorder: for each Ghost major in GSCAN (@inflozo/theme-compiler/gate/gscan.ts), it writes "
  'packages/theme-compiler/fixtures/gscan/rules-<version>.json as { gscan, checkVersion, ghost, captured, command, rules }, '
  'rules being installedRules(major) — every rule in the installed checker\'s own spec for its checkVersion, with its '
  'level, fatal flag and a regex rule\'s source. Refuses when the installed checker is not the pin; a re-run with '
  'nothing changed rewrites nothing, captured included. The gate\'s test holds the installed checkers equal to these '
  'files, so a pin cannot move without its inventory re-recorded in the same commit (step 2 of the bump procedure, '
  'fixtures/gscan/README.md). Writes no count: the file is the list. Local only — no network, no Ghost. Node 24.'),
 ('tools/check-traces.mjs', 'tool', 'The deployed functions carry their files, checked after the build',
  "Story 5.24d's check of DW-269, run by CI's check job straight after pnpm build (never inside pnpm check, which runs "
  "before any build). The app reads designs, pictures and stylesheets off disk, and Vercel ships a function with only the "
  "files its build traced; outputFileTracingIncludes never applied under Turbopack, so the files arrive through "
  "lib/style-guide.ts's PACKAGES, the one finder every reader imports. It reads every tracked file under the directories "
  "the canvas reads (git ls-files: the designs, the controls and paywall fixtures, Orbit Weekly's images and vendored "
  "cards, the reference tokens, the control register, canvas-chrome.css), resolves each route's .nft.json against its "
  "own directory, and exits 1 naming the route and the files it lacks: /canvas, /pilots and both editor pages must carry "
  "the whole set (/canvas the font pool's files too, which it serves by ?font= — Story 6.2), /controls and its frame the "
  "designs and the controls fixtures, the style-guide's routes Orbit Weekly's "
  "images and vendored cards and the reference tokens. Exits 2 with no build, or when git lists no file for any one "
  "path it asks. Its control is PACKAGES resolved from import.meta.url: the build still passes and every route fails. "
  'It stores no count: it prints them.'),
 ('tools/fonts/build-pool.py', 'tool', 'The font pool, built once from Appendix D §D.c',
  ("Story 6.2's one step for the canvas's faces and the theme's (§D.b): `uv run tools/fonts/build-pool.py 2>&1 | cat`, no "
   'flags (PEP 723: fontTools and brotli, pinned). Reads §D.c\'s rows out of prd.md and, for each family, METADATA.pb, the '
   'licence and the declared TTFs from github.com/google/fonts at ONE pinned commit; refuses, naming the family and the '
   'difference with nothing written, a licence other than OFL or Apache 2.0, a face type or weight that differs from '
   '§D.c, a same-family heading the body does not cover, or a face count that is not the Files column.',
   'Pins every non-wght axis at its default and clips wght with the instancer, takes a static family\'s declared '
   'weights, subsets each face to latin and latin-ext with apps/web/app/fonts/fonts.css\'s unicode-ranges (every layout '
   'feature kept, TrueType hinting dropped), and writes woff2 with no timestamp recalculated, so a re-run is '
   'byte-identical. Writes packages/library/fonts/ — files/, licences/ and pool.json (each file\'s bytes and sha256, each '
   "face's OS/2 cap height and tnum, each family's licence and CSS fallback, the commit); tools/stress/test-vocabulary.mjs "
   'holds it to §D.c in CI. Downloads are cached per commit under ~/.cache/inflozo-fonts. STATIC_CUTS names the one '
   'family §D.c declares static that upstream ships variable only (Libre Caslon Text), on an owner\'s ruling.')),
 ('tools/matrix/run-matrix-gate.sh', 'tool', 'The render matrix gate — NFR-6(a) and NFR-5 in one run',
  ("Story 4.11's gate, modelled on supabase/tests/run-rls-gate.sh: builds tools/matrix/Dockerfile (the Playwright image "
   'pinned by tag and digest, plus Inter from apt and Gelasio from google/fonts checked by sha256sum -c, with fc-match '
   'asserted in the build) and runs the spec inside it over the mounted checkout. Exit 0 means every case matched its '
   'baseline, axe found zero WCAG 2.1 AA violations behind its positive control, and the runner matched '
   'tools/matrix/manifest.json.',
   'Refuses before running when the installed @playwright/test is not the image\'s version, --update under CI, and '
   '--host with --update; --host runs on this machine and never writes a baseline. MATRIX_DESIGNS narrows it to ids or '
   'categories. Also covers the Dockerfile, fonts.conf and manifest.json, which the catalogue cannot index, and the '
   'baselines under packages/library/baselines/ (the package BASES gap). Run nightly and per push by '
   '.github/workflows/matrix.yml, its own workflow — ci.yml\'s deploy never waits on it (R-116). The rules for a '
   're-baseline are docs/render-matrix.md.')),
 ('tools/matrix/cases.mjs', 'tool', 'The render matrix case list, derived',
  "Story 4.11: every design (the directory, through apps/web/lib/pilots.ts's own door) × the owner's reference packs (REFERENCE_PACKS, R-234 — Story 6.2) × "
  'light/dark × 1440, 834, 390, 1440 at 200% and 1440 with reduced motion × the design\'s own fixture rows — feed pages '
  'if it paginates, visitor arms if its markup gates by member, Show-to arms if its category carries Member visibility '
  '(carriesMemberVisibility, the editor\'s own rule over R-113\'s register — since Story 5.24c, DW-171), the style-guide '
  'post and page if its context '
  'is post — and one specimen per font pairing (R-233, Story 6.2), the matrix\'s own markup in Paper\'s palette with the '
  'pairing\'s faces, light, at 1440. Carries the FR-H3 pin table as comments, each pin derived. Also builds the render '
  'input, mirroring /pilots\' paint(). Pure: no browser. Stores no count.'),
 ('tools/matrix/cases.test.mjs', 'tool', 'The render matrix case list, checked by execution',
  "Story 4.11's browser-free half, run last by pnpm test: A17 #1 yields the four feed rows, A22 #1 the visitor and Show-to "
  'arms, A24 #1 the style-guide post, A1 #1 visitor arms only and A4 #13 its base row beside Show-to arms; every design has '
  'Show-to arms exactly when carriesMemberVisibility says the editor draws them (DW-171); the case total equals the product of the axes and '
  'no file under tools/matrix/ or docs/render-matrix.md writes it down; MATRIX_DESIGNS narrows by id and category; and '
  'the pack axis is REFERENCE_PACKS with each case\'s document carrying its pack\'s block and faces, a reference pack sits '
  "off Paper's step on buttons and gutters (DW-317), and there is one specimen per pairing (R-233)."),
 ('tools/matrix/matrix.spec.mjs', 'tool', 'The render matrix and its accessibility scan, per case',
  "Story 4.11's Playwright spec. First the manifest (image, Playwright, Chromium, the faces Chromium drew each token font "
  'with, the root widelyAvailableOnDate — DW-138) and every baseline held to a case. Then per case, one page load: '
  'renderCanvas into pilotsCanvasDocument()\'s #canvas as paint() does, data-mode, js-enabled on every mount, the window '
  'sized to the section, toHaveScreenshot against packages/library/baselines/{category}/{n}/, then axe-core 4.12.1 at '
  'WCAG 2.1 AA behind an alt-less <img> control that must be reported or the case aborts. Only --update inside the '
  'image writes.'),
 ('tools/perf/fps-trace.mjs', 'tool', "NFR-1's 3-second trace, run by hand",
  ("Story 5.23a (R-206, R-208): NFR-1's frame-time gate, manual on the reference computer and NEVER CI's. It builds and "
   'starts the production harness itself (INFLOZO_HARNESS=1 on `next build` and `next start`, never `next dev`), opens '
   "the editor on the harness's long Home (x-inflozo-harness-home, FR-D14's and NFR-1's 40 sections) at 1440 x 900 and, "
   'per run in a fresh context, warms it as NFR-1 defines warm — a ringed section selected, hovered so its pill mounts, '
   'its Style group open — then refuses the run unless an 80 ms busy task on a timer shows as a long task AND as dropped '
   'vsyncs (standing rule 2). The clock is 3 s at --rate x CPU throttle (default 4) for --runs (default 3): a Shuffle '
   'from the pill, two control changes, a pill-grip drag of about 20 moves and a drop, and a ⌥↓ from the Layers row; a '
   'gesture that cannot be performed fails the run. A frame is COUNTED in whole refreshes, n = max(1, round(Δ / 16.67)), '
   'so rAF jitter never fails a smooth run, and since Story 5.23b (DW-289) a run passes only on ALL THREE of NFR-1\'s bars: '
   'the p95 frame at most one refresh, at most 5% of refreshes dropped (a frame of n drops n − 1 — the bar that weighs a '
   'long stall), and no long task over 50 ms; it prints per run the gestures, vsyncs, dropped and their share, the p95 in '
   'refreshes beside its raw milliseconds, and the longest task, PASS or FAIL, and exits 0 only when every run passes. It '
   'restores apps/web/next-env.d.ts and stops its own server; never beside pnpm keyboard, since both build into '
   'apps/web/.next-harness.')),
 ('tools/keyboard/run-keyboard-gate.sh', 'tool', 'The keyboard gate — NFR-6(d), on every commit',
  ("Story 5.9's gate (R-146), modelled on tools/matrix/run-matrix-gate.sh and supabase/tests/run-rls-gate.sh: it boots "
   '`next dev` itself on a free port with INFLOZO_HARNESS=1 and no Supabase environment, waits for /app/harness/editor '
   'to answer 200, and runs the journey against it. Exit 0 means the editor answered every stop of the story\'s I/O '
   'matrix from the keyboard alone.',
   'No container, unlike the render matrix: nothing is photographed, so the browser the repository installs is the one '
   'it drives. With no Chromium it REFUSES, naming `pnpm exec playwright install chromium`, rather than failing green; '
   'CI installs it in the check job before it. It restores apps/web/next-env.d.ts on the way out, because '
   '`next dev` rewrites that tracked file. `pnpm keyboard` runs it, and CI runs it as its OWN STEP in the check job '
   'deploy needs (R-116) — deliberately NOT inside pnpm test, because vercel.json\'s buildCommand runs pnpm -w check a '
   'second time inside vercel build, in a browserless image that is not a Debian, and a gate there turns every deploy '
   'red with check green (executed: CI run 35452356017, 2026-09-19).')),
 ('tools/keyboard/journey.spec.mjs', 'tool', 'The keyboard-only journey',
  "Story 5.9: D8c's skip link first and drawn only while focused, the canvas as ONE tab stop with the embedded document "
  'out of sequential order, the eight live keys plus R-147\'s `?`, WCAG 2.1.4\'s focus condition typed into both a canvas '
  'contenteditable and a panel field, a menu owning the key while it is up, the three-rung Esc ladder, the card listing '
  'exactly the keys that work and no deferred one (R-145), the ⌥-arrow reorder of a Layers row, ⌥F10 into the mark toolbar, and the '
  'settings panel\'s reset wiring, its confirm and its Esc (DW-167). Its first test reads its own source and fails if a '
  'pointer API appears below the sentinel, which is how "no pointer events" is checked rather than remembered — with ONE '
  "stated exception since Story 5.15: R-175's PAUSED chip is drawn on a pointed section, so those stops synthesize the "
  "canvas's own pointerover in the page (never the pointer device, and reaching no task a keyboard could not); Story "
  "5.15 also walks Preview (P in, Back to editing, Esc and P out, the chrome hidden, core's js-enabled flipping, only "
  "P, Esc, 1 2 3 and ⌘S acting there) and the chip on controls fixture 1's marquee list. Story 5.20 walks the "
  "Paywall canvas: Template ▾ → Paywall, the ink bar and C3a's card, View as's three visitors, a stand-in chosen from "
  "untouched, stepped and set, and three ⌘Z back to Ghost's own box, C3b's Re-check on the members-off harness site "
  "(asked for by a request header, and refused — no database), the sample paywall once the pill is on Sample content "
  "and a placed sign-up section's line, R-192 reading along (a second header: the design choice greyed while View as, "
  "Re-check and Back to post still work), and Back to post with Home at rest. Story 5.22 walks the compact editor at "
  "720 x 900 (R-202, D8b): Tab to the ⋯ and its rows in the controls' own words, each pressing its control's handler; "
  "Remix from ⋯ with its confirm visible though the dice is collapsed; a rail item opening Controls over a canvas that "
  "does not move; L's Layers overlay handing over to Controls; the skip link landing in Controls; crossing 1280 live; a "
  "Light-only project with no dark row (a fourth header); R-192 reading along, its view rows acting; and a confirm open "
  "in a panel closing as the window crosses 1280 rather than staying modal and unseen; and R-203's Section Picker at "
  "720, one column its arrows still walk. Story 5.23a walks the keyed paint on the harness's LONG HOME (its own request header, "
  "x-inflozo-harness-home, FR-D14's and NFR-1's 40 sections), each section root tagged with an expando before a gesture: "
  "`]`, `[`, the panel's ◀ and ▶ and a thumbnail replace one root; ⌥↓ and ⌥↑ keep every root and move one, its comment with it; "
  "Space, ⌘D, Del, the Picker and their ⌘Z and ⇧⌘Z touch only their section; a control stamped in place keeps its node and "
  "is drawn fresh at the next paint, an undo back to its drawn value included; a flip and a flip back leave every root "
  "drawn fresh; then P P, whose full repaint must equal the keyed canvas node for node and keep every part's own comment; "
  "a pointed-at section (a synthesized pointerover, R-175's precedent) keeping its hover and pill through a paint that keeps "
  "it, and losing them to one that redraws it; "
  "DW-215's Remix over several sections undone by ONE ⌘Z; View as, page 2, another canvas, a subject, a source and "
  "the Paywall's own page write each redraw the whole page; and a read that LANDS does too — the linked harness site's "
  "reads answered from the bundled sample through page.route and the page's clock moved past the minute a read stays "
  "fresh, so a background revalidation lands unpainted and the next edit's paint redraws every section and shows it. "
  "Story 5.23b counts each part's renders on the same long Home — React's <Profiler> in the gate's development build writes "
  "window.__inflozoRenders by id (apps/web/lib/renders.ts), emptied before a gesture and read after its own end: a hover "
  "redraws at most the two Layers rows whose wash changed and the chrome, never the Controls panel; a selection the two "
  "rows whose selection changed, the panel and the chrome; a control change the panel in the same frame (FR-F4) and no row; "
  "⌥↓ at most the two rows that swapped; `]` the panel and at most its own row; and at 1100 a hover no rail row, a "
  "selection its two. Then R-210's guarantees, with keys synthesized in the page: a press on the settings panel still "
  "drawn for the design just replaced, in the same task as `]`, writes nothing (the second design carries the value as it "
  "was); after `]` a device key's urgent render hands the design change over FIRST, and Space on another row then loses "
  "neither edit; both doors, `]` and ⌘Z, redraw the canvas in the key's own task while the panel follows in the next "
  "(lib/renders.ts's canvasFirst); and with every server action held by a route, a section operation's rows land while "
  "the linked site's opening re-read is still held and while the looked-at record a Delete sent is still being written — "
  "the deployed walk's step 94, where a React transition had waited for them. "
  "And the chrome, a part of its own, still moves its layer when a control restamps a root in place: On scroll → Static "
  "takes the stuck header's selected box from the fixed layer to the scrolling one (the deployed walk's step 12). "
  "Story 5.24b (DW-91) opens /app/harness/error, a harness-only page that throws on purpose, and reads the app error "
  "boundary's tab title, \"Something went wrong · Inflozo\", over its heading — red with error.tsx's title line deleted. "
  "Story 5.24e walks the editor's sweep: R-213's sixth state (a 401 is Signed out, with Sign in and no Retry now; a dropped "
  "connection and a 502 stay Retrying, and since Story 7.18c a 404, 400 or 422 is R-275's seventh, Can't sync); DW-203's reader in one browser adopting and sending nothing; DW-225's reader "
  "recording nothing; DW-241's lost lock closing every menu, confirm and picker; DW-242's rAF sampler (a holder's reload "
  "never greyed, a genuine reader greyed from its first frame); DW-223's pick surviving a reload with its action held; "
  "DW-290's chrome faces prepared before any gesture; DW-229 and DW-226's PAUSED said once and chipped by width; DW-281's "
  "Layers pictures at 1440 and 1024; DW-187's ⌥↑ held in the footer band and DW-207's three Section Picker leftovers, on "
  "harness-only stand-ins (a footer, a post content layout and, since Story 7.3, a members page, x-inflozo-harness-stand-ins); DW-198's role dots in the mode "
  "on screen; DW-282's read-only rows with no duplicate key; DW-275's Paywall sheet arriving with its first paint; and "
  "DW-303's connect wizard sending its action under next dev's StrictMode (/app/harness/connect) — and extends ⌘D "
  "(DW-205: a repeated sentence is a new node), DW-182 (DW-256: the canvas pill's shadow), DW-279 (R-215: no Ghost row "
  "before the site shows one) and 5.20's Back to post. Story 7.3 adds D5f's empty template warning on Signup, through the stand-in members page: the "
  "Delete key and Layers ⋯ Delete open it on Keep it in its own words, Esc and Keep it change nothing, Delete section "
  "removes the section and says so, and Hide, undo, redo, a second section and Post's last section never ask. "
  "Stores no "
  'count: every subject is read off the page.'),
 ('tools/keyboard/floor.spec.mjs', 'tool', 'The editor\'s floor, by touch and by width',
  "Story 5.22's journeys that may tap, in the keyboard gate's own run (R-201, R-202, D4f, D8a, D8b), on Playwright's "
  'own device descriptors driven in Chromium: a phone (iPhone 13) gets D4f\'s notice and sends no request to the lock or '
  'the sync route, with a tablet sending them as the control; turning the phone keeps the notice, and one opened sideways '
  'gets it too; a large tablet sideways (1366 x 1024) is compact; at the iPad Mini and '
  'the iPad Pro 11 the compact editor passes the 44px sweep at rest, with ⋯ open, over Layers and over every section\'s '
  'Controls with every group open (switches 52 x 30 in 44px rows), and the tap that opens the overlay fires no click '
  'into it (executed without the guard, the click landed on the scrim); 1279 is compact, with D8b\'s 32px rail items, '
  'a 28px ⋯ and hover live, and 1280 is not; and at 720 '
  'D5d\'s page-2 pill never meets the viewport chip, centred or slid right of it; and the bar at every width from 720, '
  'either pointer, on Home and on the Paywall: the centred group meets neither side and no control leaves the window; '
  'and R-203\'s Section Picker, four columns at full width, two below 1280, one where two would cut a name, with no '
  'name or tier tag cut that full width shows whole. Story 5.24e adds DW-283\'s MEMBERS OFF chip, whole or absent on a '
  '600-wide tablet; DW-199\'s skeleton card measured against the real one at 1440 x 600 and 2560 x 1440, 1440 x 900 the '
  'control; DW-189\'s stand-in footer dragged by its Layers grip and its pill grip, its slot staying in the footer band; '
  'and R-217\'s Layers row pointing at its section with no pill and no scroll. Story 7.3 adds D5f\'s third gesture, the pill\'s bin over Signup\'s last section (the stand-in members page): the warning opens on Keep it in the dialog vocabulary\'s sheet, Keep it changes nothing and Delete section removes it. Stores no count.'),
 ('tools/keyboard/mode.spec.mjs', 'tool', 'Mode resolution in Chromium',
  "Story 6.5's proofs in the keyboard gate's own run, over the harness's canvas document (/app/harness/canvas): THE "
  "TRUTH TABLE — every combination of the device (prefers-color-scheme), the owner's pin (scheme-light / scheme-dark on "
  "<body>, or none) and the visitor's data-mode (light, dark, an unknown word, none) resolves as R-239 ruled under every "
  "reference pack, every per-mode property on :root equal to packTokens' map; and THE AGREEMENT SWEEP — for every design "
  'and fixture on the harness canvas, every mode-scoped control with a choice and every ordered pair of its values, the '
  "theme's way (the light value on the root, data-instance, darkOverrideCss after the token block) draws every element "
  "as the canvas's way draws the dark value, with dark from each input alone, and as the light value in light — at rest "
  'and with :hover / :focus-visible forced through CDP, no pointer. Controls (the media query, the inputs read back, '
  '--bg-page empty with the token block off, a pair that differs with the block withheld) void the run. Stores no count.'),
 ('tools/keyboard/headers.spec.mjs', 'tool', 'A1\'s headers in Chromium',
  "Story 9.1a's I/O matrix rows and its No script and Accessibility criteria that need a browser, in the keyboard gate's own "
  'run: every A1 design drawn by the canvas emitter (which agreement.test.ts holds to the theme node for node) into the '
  "canvas document, at a routed address, scripts truly off (javaScriptEnabled false, the page's own inline script the "
  "control) or the theme's own main.js built by bundle(). More at 4 with seven items and with four; an empty menu; "
  'self-signup off; no logo anywhere; Search at each value and Off; the Dark switch at 38 px, its name, aria-pressed and '
  "the drawer row in sync; R-342's head script before the body; prefers-color-scheme with scripts off; the sticky bar "
  'scrolled with scripts off and under reduced motion; the phone bar with ctaLabelShort; the skip link; every <details> '
  'from the keyboard; one header and one labelled nav, the focus ring; Search on a phone (the 44 px trigger, Bar as the drawer\'s '
  'row); and the bar holding together at 1440, 834 and 390 on the seed and the frame\'s four items — no two of logo, nav, '
  'each action and the menu button meeting, all on one row, a planted overlap and wrap its controls. Each behind its control. '
  'Stores no count.'),
 ('tools/keyboard/assets.spec.mjs', 'tool', 'The image library in Chromium',
  "Story 8.1's Review: the Assets page in the keyboard gate's own run, over /app/harness/assets with Supabase stood in for, so "
  'every push makes real images before it publishes. Every file sent is a WebP of its size, by the browser\'s own encoder and by '
  'the one Safari needs (toBlob made to answer a PNG), and the two weigh alike; a connection lost part-way leaves the page where '
  'it is, with its failed files and a Try again that may fail again; the first image keeps the keyboard\'s place; and a library '
  'that could not be read is never drawn as an empty one. What it cannot prove is run-verify-assets.mjs\'s. Stores no count.'),
 ('tools/keyboard/playwright.config.mjs', 'tool', 'The keyboard journey runner configuration',
  'Story 5.9: one worker, no retries, no touch, and a refusal to load without KEYBOARD_BASE_URL — the harness the gate '
  'boots is the only thing this journey means anything against. Since Story 5.22 it runs floor.spec.mjs beside the '
  'journey and PINS the window at 1280 x 720, because below 1280 a fine pointer gets the compact editor (R-202); since '
  'Story 6.5, mode.spec.mjs too, since Story 8.1 assets.spec.mjs, and since Story 9.1a headers.spec.mjs. Also '
  'covers tools/keyboard/test-results/, which is generated output.'),
 ('tools/matrix/playwright.config.mjs', 'tool', 'The render matrix runner configuration',
  'Story 4.11: the one place NFR-6(a)\'s numbers live — threshold 0.1, maxDiffPixelRatio 0.01, animations disabled, '
  'caret hidden — with updateSnapshots none (a missing baseline fails) and the baseline path template. Refuses to load '
  'outside the pinned image unless the gate\'s --host set MATRIX_HOST.'),
 ('tools/matrix/serve.mjs', 'tool', 'The render matrix page server',
  'Story 4.11: a node:http server over the canvas document /canvas serves and Orbit Weekly\'s pictures, so url(), '
  'srcset and the pictures\' real origin resolve as in the editor with no URL rewritten. Stdlib only.'),
 ('tools/matrix/reporter.mjs', 'tool', 'The render matrix totals',
  'Story 4.11: a Playwright reporter that prints the cases run, the designs and packs they cover and axe\'s violations, '
  'once, after every worker has finished. Stores nothing.'),
 ('tools/derive-content-lines.py', 'tool', 'Draft the Content: storage contract',
  'Drafts each category\'s Content: line — the union of every field a design can ask the user to fill in, which is the STORAGE CONTRACT: a field missing from it has nowhere to park when the user switches design, and their words are lost. Per the owner\'s 2026-08-31 ruling it lists only what a user types; Ghost\'s own read values are named in a note instead. Reads the specs\' typed field tables where they exist and their prose Content-fields blocks where they do not. Over-inclusive by design: a spare parking space costs nothing, an omission loses data. A33 is hand-ruled in the file, named rather than silently patched.'),
 ('tools/reapply-export-edits.py', 'tool', 'Re-apply the repo-side export edits',
  'Two edits live in the REPO and cannot survive a Claude Design re-export: the count-agnostic '
  'marketing copy and P0\'s per-prop mark allowlist. The 2026-08-31 pass tried to solve this by '
  'ASKING Claude Design not to undo them, and the 2026-09-01 re-export proved that impossible — '
  'the sessions behaved correctly and said so three times, but a project copy cannot preserve text '
  'it never held. So the edits are re-applied by this script after every export and gated by '
  'verify-design-pass.py: a remembered step became a runnable one. Explicit string pairs, never a '
  'regex, because a generic pattern already shipped "Every design ARE available" once; an unhandled '
  'phrasing is REPORTED and exits non-zero rather than guessed at.'),
 ('tools/verify-design-pass.py', 'tool', 'Did the design pass apply the rulings?',
  'One check per Ghost Build Room ruling, run against the design export: A23 deleted, the numbering holes at A1 #9 and A4 #15 left open, two [Free] per category, no deleted module declared, no render-time hand-off language, no computed byline counts, and so on. Written BEFORE the patched export landed and failing 17 of 18 checks against the pre-patch one, which is how it proves it has teeth. It also GATES the hand edits made to the export on 2026-08-31, which a Claude Design re-export would otherwise silently overwrite: no S or M screen prints a library total, and P0 declares the per-prop mark allowlist. Both had teeth on their first run — they found four screens the manual pass had missed. --extract dumps the per-category fields and modules, marking every spec the parser cannot read rather than reporting an empty list as success.'),
('STEP-6-PROMPT.txt', 'tool', "The current step's prompt, as plain text to paste",
  'The step-6 prompt (the story breakdown) as a plain-text file, GENERATED by tools/build-board.py from the same parse '
  'that feeds the board, so the two copies cannot drift; --check fails if either is stale. '
  'IT FOLLOWS THE CRITICAL PATH: it was STEP-5-PROMPT.txt until step 5 completed on 2026-09-03, then '
  'STEP-5B-PROMPT.txt while the owner\'s walk was the next action, and became STEP-6-PROMPT.txt on 2026-09-04 '
  'when he walked 5b and step 6 opened (R-75). Two rules ride into every story it produces: R-74, every story '
  'with a surface names its frame; R-80 as amended 2026-09-04, every story with a screen carries the '
  'owner\'s manual-test steps and he tests it on the deployed site before it is done.'),
  ('tools/view-designs.py', 'tool', 'Serve the design export to a local browser',
  'R-75\'s small utility — for SESSIONS eyeballing exported frames over HTTP (support.js loads '
  'React via fetch, which file:// blocks, so the two Index canvases\' links and the mock '
  'interactions need a server). Explicitly NOT the owner\'s deliverable: his static view of the '
  'product is step 5b\'s prototype, which must open from a double-click with no server at all.'),
 ('tools/export-roster.py', 'tool', 'The library roster, from the export',
  'Reads the design export and emits every live category and design as JSON — number, name, '
  'structural tuple, declared modules, one-line descriptor. Refuses to emit when a spec table and '
  'its drawn frame disagree about a name, so a hand-edit to one that misses the other cannot pass '
  'silently. The step-4b deletions (R-24) are applied here, once, with their reason, rather than by '
  'deleting export files. sections-inventory.md and tuple-check.py both read this.'),
 ('tools/inventory-gen.py', 'tool', 'Inventory roster generator',
  'Writes Appendix A\'s totals and the numbered roster of every category in sections-inventory.md '
  'from the export (R-16 — the drawings are the roster). It owns exactly two things per category: '
  'the count in the heading and the lines between its roster markers; the normative prose around '
  'them stays hand-authored. --check is run by doc-audit and fails on drift.'),
 ('tools/tuple-check.py', 'tool', 'FR-G5 tuple gate',
  'Verifies every live design\'s structural tuple, read from the export through '
  'tools/export-roster.py: six slots, five closed sets (the authority for the vocabulary), unique '
  'within each category, contiguous numbering. Mutation-tested — a forced collision and an '
  'out-of-vocabulary slot each turn it red. Run by doc-audit --check; category-prompts.py reads its '
  'sets, so a set change here requires a prompt regeneration.'),
 ('planning-artifacts/STORY-BOARD.html', 'live', 'Story board — the tracker for the build',
  "Ruling R-84: where the owner watches the whole build. Every epic and story, colour-coded by status "
  "and laid out as lanes that fit one screen; each phase's prompt copyable from the card; a story opens "
  "to its plain-English scope, its acceptance criteria, its commits, its questions for the owner and — "
  "when it is his to test — the manual test script with URLs, screens and dummy data; every open "
  "question across every story in one inbox. GENERATED by tools/story-board.py from epics.md (the "
  "PRD's §8 epic list until step 6 writes it), sprint-status.yaml, the spec files, git log and "
  "deferred-work.md; the phase prompts and the plain-English briefing before each are extracted from "
  "build-sequence.md step 7, never retyped. Self-contained — opens from a double-click, no server. The "
  "post-commit hook regenerates the working-tree copy after every commit; the committed copy is one "
  "commit behind by construction. Reload it whenever a session says it has saved."),
 ('tools/story-board.py', 'tool', 'Story board generator',
  'Reads epics.md, sprint-status.yaml (stdlib parse — it is one flat mapping under one key), every '
  'spec-<E>-<S>-<slug>.md, git log in the R-81 commit shape `Story E.S - Phase - …` and '
  'deferred-work.md, and emits STORY-BOARD.html. Every loader takes text, so `--demo` renders the '
  'same page from an in-memory fixture through the same parsers, and that run is its self-check — one '
  "story per derivation rule. A story's phase is the LATER of its commit trail (R-81 makes one per "
  'phase) and its tracker and spec status; Done comes only from a Done commit, `owner_test: passed`, or '
  '`owner_test: none` once a Deploy commit exists — a review\'s `done` alone reads as In review; deployed '
  'means a Deploy commit, nothing else. Matches a spec to a story on exact key segments, so 1-1 never '
  'matches 1-10. Each card shows when its story started — its first commit — and, once Done, the '
  'days:hours:minutes to its Done commit, both read from git (R-224). `--check` regenerates in memory '
  'and fails on drift; the gate runs it. It REFUSES, at exit 2, an open deferred-work entry whose owner line names '
  'no story that is not done, or whose living owners never name its DW id on their card or in their spec (Story '
  "5.24a); its self-check runs tools/hooks/commit-msg's Dev guard for real in a throwaway repository (DW-172); and "
  "its date is the page's last content change, through this gate's `dated()` (DW-132)."),
 ('docs/incident-2026-10-03-t3.md', 'record', 'Incident — T3 taken over and used in a DDoS',
  'What happened to the Ghost 5 test server on 2026-10-03, read from its own logs: a SQL injection behind the public Content '
  'key, the built-in Zapier Admin key, a crafted theme (CVE-2026-22594), a DDoS botnet. What was ruled out, what T1 showed, '
  'the seven lessons and where each one now lives. Ruling R-238.'),
 ('docs/project-context.md', 'live', 'Project context — the facts every BMAD skill loads',
  'The block bmad-build, bmad-build-auto, bmad-code-review and the planning skills load as persistent '
  'facts on every run (their customize.toml lists `file:{project-root}/**/project-context.md`; the '
  'file\'s own header names every one). '
  "Carries the owner's development-loop rulings, R-80 onward, as instructions the skills obey "
  "— commit after every "
  'phase, review on the real infrastructure, every question in plain English with options, the owner '
  'tests every screen himself, the story board is the tracker — plus where things are and the known '
  'pitfalls. Edit the block, never the skills; the numbers in it cite reconcile-designs-decisions.md.'),
 ('docs/section-authoring.md', 'live', 'Authoring a section — the registry format and the directive vocabulary',
  'FR-G3\'s "documented deliverable", settled in Story 4.1 and binding on every design E9-E11 '
  'authors. The registry entry and the statement that it is ASSEMBLED from the design '
  'directory, its design.json, its category content.json, its markup and stylesheet, with js recovered from data-module (so "registry entry" '
  'and "design.json" are different lists); the two authored files with a worked example of each, '
  'carrying R-102 as a rule of the content model, the closed control vocabulary and the content '
  'editors\' value shapes (Story 4.5); every directive with its grammar, what each '
  'emitter does with it and an example, walking PRD 7.3\'s gap table row by row including the '
  'struck row 8 and the five exit constructs; every refusal with its reason; and what a design '
  'previews against; since Story 4.7 the behaviour-module contract — declaring, a width, the union, ctx, js-enabled on the mount, the motion gate, bundle, the assets/js/ rule and the licence filter; and since Story 4.8 the browser floor a stylesheet is written against — the pin and where it lives, the three tiers and baseline.json with R-105\'s one exception, Tier 2\'s review conditions, @supports, no nesting, the three prefixes, pnpm lint, and eslint-plugin-compat\'s reach over a module. The contract '
  'itself is data in packages/library/src (AD-34), and the eight executed archetypes are its '
  'control - tools/stress/test-vocabulary.mjs.'),
 ('docs/render-matrix.md', 'live', 'The render matrix — running it, what fails, and the rebaseline rule',
  "Story 4.11's operating document for NFR-6(a) and NFR-5: the commands, what a case is and where each axis comes from, "
  'what fails (1% at 0.1, a missing or orphan baseline, any axe violation, a runner that is not the manifest\'s), the '
  'pinned image and why its fonts are a gate, what manifest.json records and that moving the browser floor fails the '
  'gate until re-run (DW-138), the cadence (nightly, on demand, per push over touched designs — never blocking the app\'s '
  'deploy, R-116), the mass-rebaseline rule and how the owner\'s sampled review is run, and the R-82 cross-check against '
  'the deployed /pilots.'),
 ('_bmad/custom/bmad-build.toml', 'tool', 'bmad-build override — binds the development-loop rulings',
  'The override BMAD merges into bmad-build at run time: states the four rules before the first plan '
  "step, requires the spec's three owner-facing sections and `owner_test: pending` for any story with a "
  'screen, adds the Real-infra verifier review layer (R-82), and ends every run by regenerating the '
  'story board, running the gate twice and committing `Story <E>.<S> - <Phase> - …` (R-81). '
  'Tracked: the committed team override, so every clone carries it.'),
 ('_bmad/custom/bmad-build-auto.toml', 'tool', 'bmad-build-auto override — the unattended loop',
  'The same rulings as the bmad-build override, for the loop that runs with no human present: the '
  "questions rule becomes HALT with status `blocked` and the question written under `## Questions for "
  "the owner` in plain English with options (R-83), never a decision taken on the owner's behalf. "
  'Same Real-infra verifier layer, same end-of-run board regeneration, gate and commit. Tracked, as above.'),
 ('_bmad/custom/bmad-code-review.toml', 'tool', 'bmad-code-review override — review on the real stack',
  'Binds a story review to the real infrastructure (R-82) through the Real-infra verifier layer, '
  'which finds the story\'s spec and executes what its `## Verification` claims with one negative '
  'control; every finding that needs the owner is written R-83-shaped; the run ends with the board, '
  'the gate twice and `Story <E>.<S> - Review - …` (R-81). Tracked, as above.'),
 ('planning-artifacts/BMAD-BEST-PRACTICES.md', 'live', 'How to get the best out of BMAD on Inflozo',
  'Read 2026-09-04 from the method\'s own documentation and its practitioners, every quotation cited to '
  'its source: the ten rules that matter for this project and where Inflozo already follows each, three '
  'practitioner lessons, and the one open question the research raises. The source of the "Before you '
  'paste it" briefings that sit above every remaining prompt in build-sequence.md and on both boards.'),
 ('planning-artifacts/epics.md', 'live', 'The epics and stories — step 6\'s output',
  'Written by step 6 (/bmad-create-epics-and-stories): every epic from the PRD\'s §8 expanded into '
  'stories with acceptance criteria. The story board reads it — its epics and stories are the cards — '
  'and the sprint tracker keys off its headings. Absent until step 6 runs; this row waits for it.'),
 ('planning-artifacts/epics-stress-test.md', 'record', 'The step-6 stress test — five findings, all closed',
  'Run 2026-09-04 on the story decomposition only, at the owner\'s instruction, after step 6 wrote epics.md. '
  'Scope is what got dropped between the PRD and the story list, not whether the requirements are right — '
  'Rounds 1-4 did that. Found that three of the four NFR-6 quality layers had no story building them while '
  'all 33 owner gates depended on them (F0), and that the canvas had no token set to render against three '
  'epics before Style Packs are authored (F2). Dated: never edit it.'),
 ('planning-artifacts/implementation-readiness.md', 'record', 'The readiness gate\'s verdict — step 6b',
  'Written by /bmad-sprint-planning\'s readiness gate (step 6b): the go/no-go on opening the first '
  'story, with the two project-specific conditions about the library running sequentially. A dated '
  'verdict, so a record. Absent until step 6b runs; this row waits for it.'),
 ('tools/doc-audit.py', 'tool', 'This gate',
  'Generates the index and checks documentation propagation. Exits non-zero on drift; a stale index is '
  'regenerated on that first failure, like its sub-tools, so the pre-commit hook\'s one retry passes. '
  "Holds `dated()`, the one rule every generated page's date follows — its last content change, never HEAD's — and "
  'regenerates every page with the date a day ahead, failing on any byte that moves (DW-132); and holds Epics 9 and '
  "10's cards to the export: each first story builds the owner's [Free] pair and no later one does (R-212), every "
  "live roster design is built by a story of its category (DW-177), every module line points at each design's own "
  "Behaviour module line (DW-164), and every title names the designs its story builds (R-225) — each check handed "
  'epics.md with one thing broken on every run, and required to fail naming it.'),
 ('design/claude-design-export/Inflozo/S11e Manage Keys Popup.dc.html', 'record', 'Manage keys — the popup frame (S11e)',
  "Claude Design's frame for Story 3.6's API keys surface, and THE FRAME THAT SURFACE IS BUILT FROM — "
  'the owner’s test finding 2 on 2026-09-10, which asked for the long single column to be redesigned '
  'as this: a 900×743 window holding the SAME content as the long screen with nothing removed, the '
  'three credential rows on the left and everything the customer reads rather than types in a context '
  'rail on the right, Test connection at the rail’s foot. It supersedes S11d’s chrome and B20’s stacked '
  'rows FOR THIS SURFACE ONLY. IT LIVES IN THE EXPORT BESIDE THE OTHER FRAMES BY THE OWNER’S RULING '
  '(Story 3.6, Question 4, option 1, 2026-09-10): one design authority, so tokens.test.ts and the export’s '
  'own checks cover it. It arrived in its own folder with a support.js byte-identical to the export’s, '
  'so only the frame moved; the rendered .png he looked at is screenshots/s11e-manage-keys-popup-owner.png. '
  'A record: dated, never edited (R-74).'),
]

# Catalogue rows for files a later step writes: not reported as gone while they do not exist yet.
PENDING = {'planning-artifacts/epics.md', 'planning-artifacts/implementation-readiness.md'}

GROUPS = [
 ('planning-artifacts/audit/', 'record', 'The whole-product audits — one dated folder per run',
  'Each `audit-<date>/` folder is one run of the whole-product audit the owner commissioned on 2026-12-09: '
  'security, whether the built features do what was promised, what other Ghost site builders offer, and what '
  'Inflozo could add. `AUDIT-FINDINGS.md` is the one file Story 16.1 reads; `PROMPT.md` is the prompt the run '
  'was given, word for word; `STATUS.md` is what a resumed run reads first; `00-inventory.md` and '
  '`competitors/` are evidence its findings cite. The lane files and the security findings in full live in '
  'each run\'s `private/` folder, which is gitignored: the repository is public, so unfixed security detail '
  'stays on the owner\'s machine until he rules otherwise (epics.md, Questions for the owner, Question 4). '
  'A record from the moment it is committed: dated, never edited. Story 16.1 re-checks every finding in its '
  'own spec and leaves these files as they are.'),
 ('planning-artifacts/research/', 'live', 'Research runs — one folder per `/bmad-deep-recon` run',
  'Where `/bmad-deep-recon` keeps each run (`research_output_path` in its customize.toml): `research.md` is '
  'the cited summary, `digests/` the claims extracted from each source, `imports/` the originals, `brief.md` a '
  'drafted prompt. Live, because the skill\'s own refresh and deepen intents update a run folder in place: '
  'Story 16.1 refreshes the competitive run the audit cites before the owner rules from it. A claim in a run '
  'carries its source and access date; none is a project decision until a ruling makes it one.'),
 ('tools/hooks/', 'tool', 'The git hooks — installed with core.hooksPath',
  'Tracked, executable, installed once per clone with `git config core.hooksPath tools/hooks`: '
  '`pre-commit` runs the documentation gate (retrying once, because its sub-tools regenerate on the '
  'first failure), stages every regenerated artefact, and BLOCKS a commit whose staged lines contain '
  'a secret from tools/probe/.env (the values of its KEY, SECRET, TOKEN, PASSWORD and DB_URL entries, '
  'compared in memory and never printed); `commit-msg` rejects a subject that starts Story, Step, '
  'Hotfix or Epic but does not fit the R-81 shape and vocabulary, and — since Story 3.4, 2026-09-09 — '
  'also rejects a "Story E.S - Test - …" subject whose spec would not read `owner_test: issues`, '
  "because that phase word is story-board.py's only signal that the owner's report actually landed, and "
  '— since Story 4.11, 2026-09-17 — a "Story E.S - Dev - …" subject while the spec still has an unticked '
  "task, counted by story-board.py's own parse_spec, because a Dev commit is read as development finished — a guard "
  "story-board.py's self-check runs for real in a throwaway repository since Story 5.24a (DW-172); "
  '`post-commit` regenerates '
  'STORY-BOARD.html in the working tree so the page the owner opens carries the commit just made. '
  'There is no bypass: --no-verify is denied in .claude/settings.json.'),
 ('_bmad/custom/', 'tool', 'BMAD configuration and skill overrides',
  "The project's BMAD configuration (config.toml) and the per-skill team overrides (`<skill>.toml`) "
  "BMAD merges at run time. The three that bind the owner's development-loop rulings are catalogued "
  'individually. A `*.user.toml` beside them is a personal copy, gitignored by BMAD convention, and '
  'never catalogued: the inventory comes from git, so an ignored file never enters it.'),
 ('ux-designs/frames.py', 'tool', 'The frame lifter — shared by both step-5 builds',
  'Pulls a region of the Claude Design export out of its `.dc.html` VERBATIM, by `data-screen-label` '
  'or by the mono caption above it, and hands it to a builder to patch. It exists because the first cut '
  'of steps 5b and 5c was authored from a TEXT EXTRACTION of the frames — a tag-stripping pass that '
  'yields every frame\'s copy and none of its composition — and the owner opened it and said it did not '
  'match the export. It did not: S1a\'s primary is ink not coral, S3a\'s cards carry real miniature '
  'renderings, S4a\'s resting sidebar is the Page panel, S4a\'s Layers is a flat list of design names. '
  'THE FRAMES ARE HTML. Read them as HTML. `patch()` raises when a target is missing, so a lifted screen '
  'cannot quietly stop matching its frame.'),
 ('ux-designs/walkthrough/', 'live', "Step 5c — the walkthrough: the product, as it will feel",
  'The owner read step 5b and asked for the other thing: a build with NO scaffolding on a product screen '
  '— no frame captions, no journey trails, no notes, no stacked state variants — that behaves rather than '
  'depicts. SECOND CUT: the first was authored from a TEXT EXTRACTION of the frames and did not match the '
  'export (the owner caught it); it now LIFTS each screen out of the .dc.html verbatim via the shared '
  '`../frames.py` and patches it with links and hooks on the elements the frame drew — `patch()` raises '
  'rather than missing silently. **Double-click `index.html`** and it opens on Sign In, exactly as a user '
  'would meet it. WHAT BEHAVES, read from the build: menus, popovers and sheets open from the control that '
  'raises them and close on Esc, their drawn Cancel or a click outside, focus trapped and returned; '
  'segmented controls, tabs and radio lists pick with the drawn selected look; the deploy wizard walks its '
  'SIX steps on the first deploy since the Appendix A export of 2026-09-04 (the safety-net offer, the backup gate with its '
  'ghost-backup shortcut, pre-flight with the drift report, the snapshot gate; Deploy only ends on its own drawn ending) and '
  'four on later ones; history pins; the dashboard sheets open; in the editor the complete switcher, the canvas markers, the skip '
  'link and the 834/720 layouts are there, P opens Preview, Esc leaves it, L hides Layers, and ] and [ step the design ring '
  'between its two drawn positions — and every key passes the WCAG 2.1.4 typing guard. WHAT IS HELD OUT is listed in '
  '`_screens.html`: detail cards with no drawn trigger, and '
  'states no frame draws. Two files are not product screens, both `_`-prefixed: '
  '`_screens.html` (the jump list and those lists) and `_selfcheck.html` (drives the hooks build-app.py '
  'attaches and prints ALL PASS). Shared with 5b, exactly: `../frames.py`, `../prototype/styles.css` (plus '
  '`_app.css` into this folder\'s `styles.css`), and FONTS and LIMITS from `../prototype/build.py` — the '
  'tokens and the lifter, NOT the page registry, which is this generator\'s own and is asserted against '
  'nothing in 5b. **NEITHER BUILD REPLACES THE OTHER:** 5b is R-75\'s gate and how you check a screen is '
  'right; 5c is walked afterwards, for feel; a change to the design belongs in both.'),
 ('ux-designs/prototype/', 'live', "Step 5b — the static prototype of Inflozo's own UI",
  "Ruling R-75's deliverable: Inflozo's interface as static HTML the owner opens with a DOUBLE-CLICK and walks "
  '— no server, no build step, relative links only. Start at `index.html`: the surface list, the four journeys '
  'and the eight flows, each as a labelled clickable trail. One page per surface EXPERIENCE.md names, filed by '
  'its stable surface name; a panel, pill, marker, popover or sheet that only exists over another surface gets '
  "a section on its host page instead, and the index lists every one. EVERY PAGE'S FIRST HTML COMMENT NAMES THE "
  'FRAME IT DERIVES FROM (R-74) and the EXPERIENCE.md section it implements, which is what makes fidelity '
  'checkable against the export. SECOND CUT: every screen is now LIFTED from the .dc.html verbatim via '
  '`../frames.py` and the annotation sits AROUND the frame, never in it; a surface with no frame says so and '
  'shows nothing, because inventing a picture there is the second interface vocabulary R-74 forbids. '
  'ITS FRAMES ARE DELIBERATELY NOT WIRED, and that was tried and reverted rather than never attempted: '
  'wiring them inserted elements into most of the lifted frames, matched controls by button text so a '
  're-export would silently drop links, and its own assertion pressured the build into a link from a page '
  'to itself just to pass. The assertion that replaced it is the one worth having — EVERY LIFTED REGION MUST BE '
  'BYTE-IDENTICAL TO THE .dc.html, which makes the claim \"this derives from S4a\" checkable by script. '
  'What `proto.js` does keep is the behaviour THE EXPORT ITSELF DECLARES (`style-hover`/`style-focus`), '
  'which 5b previously lacked entirely. Nothing is hidden by default, enforced by a second assertion, so '
  'every page reads complete with JavaScript off (R-75). The clickable build is 5c: it hides, reveals and '
  'navigates because it is the product; 5b does none of those because it is the proof. `build.py` generates the lot from one registry — so the index cannot claim a '
  'surface that does not exist, or miss one that does — and it refuses to write if any link or anchor is dead. '
  'Its HTML is DISPOSABLE BY DESIGN once the dynamic UI matches it (what outlives it: build-sequence.md '
  'step 5c). **This was R-75\'s gate, and it is met: step 6 opened 2026-09-04 when the owner walked it** '
  '— every journey and every flow on `index.html` opened end to end; his notes in `ux-designs/WALK-NOTES.md` '
  'were optional — and the date lives in `build-sequence.md` step 5b, under The walk.'),
 ('ux-designs/', 'live', 'Step 5 — the UX workspace',
  "bmad-ux's run folder: the two spines (catalogued individually above), the memlog that records "
  'every decision taken during the pass, and the working / imports directories the skill creates. '
  'Nothing here is a second answer to a question the design export already answers — no mocks and '
  'no wireframes were produced, deliberately (see EXPERIENCE.md § Finalize notes). Step 5b\'s '
  'prototype sits beside it in `prototype/` and is not that second answer either: it restates the one '
  'answer in walkable form, page by page, naming its source frame on every page.'), ('design/claude-design-export/InflozoOld/', 'retired', 'Design export — the issue before the Appendix A sessions',
  'The export as it stood BEFORE the Appendix A Claude Design sessions whose export landed on '
  '2026-09-04 (it is the 2026-09-03 issue, the one both step-5 builds were first lifted from), kept '
  'by the owner as provenance. Superseded wholesale by Inflozo/ beside it \u2014 nothing derives from '
  'this directory, and every tool points at Inflozo/ explicitly. Useful for one thing only: diffing '
  'what a pass actually changed (the D canvases and A7\u2019s corrections). Do not build from it, and do '
  'not let a tool read it; git history holds every earlier issue.'),
 ('design/claude-design-export/', 'live', 'Design library export — the library itself',
  'Claude Design\'s export, and THE STARTING MATERIAL FOR EVERY UI OR UX TASK — read the WHOLE '
  'directory, never a subset (Index.dc.html and Index - Categories.dc.html are the map — there is no '
  'CLAUDE.md inside it). Far more than the screen frames: the design '
  'system itself (Calibration Set = tokens and type scale, Editor Sidebar Kit = every control and '
  'state, R Responsive System = the archetypes), the S1-S14 app screens, M1-M9 pages, B Missing '
  'Surfaces, C Post Body, P0-0..P0-6 and P0-9 (P0-7 IS the S14 screen and P0-8 is a rules section '
  'with no frames, so the gap is deliberate), every drawn design, a per-category -0 Category Proof carrying '
  'that category\'s tokenisation proof and roster, one spec file per category, THE EXECUTABLE RENDER '
  'KITS (*-kit.js, _build/, interactions.js, support.js), the per-category session prompts and the '
  'original brief. Also THE AUTHORITY on what the library contains — every count derives from here '
  '(tools/export-roster.py), and deleted designs are recorded there with their reason rather than by '
  'deleting a file. Carries hand edits made 2026-08-31 that a re-export would overwrite; '
  'tools/verify-design-pass.py gates them.'),
 ('design/mockups/', 'record', 'Interface mockups (27)',
  'Design prompt 1\'s output: marketing pages, editor, dashboard, deploy, routes, style packs. '
  'Design artifacts are non-normative ON BEHAVIOUR — where one disagrees with the PRD, the PRD wins. That has never meant the visual language is up for grabs: the design export is the component reference, and these 27 are SUPERSEDED by it for anything visual (prompt 2 wins over prompt 1). Consult them for intent, not for components.'),
 ('prds/prd-Inflozo-2026-08-17/review-', 'record', 'PRD review passes',
  'Adversarial, consistency, buildability, Ghost-truth, WYSIWYG and theme-quality reviews across '
  'two stress rounds. Each found real defects; their fixes are in the PRD.'),
 ('.v2.3-backup/', 'retired', 'PRD snapshot v2.3', 'Frozen copy.'),
 ('.v3.0-backup/', 'retired', 'PRD snapshot v3.0', 'Frozen copy.'),
 ('.v4.0-backup/', 'retired', 'PRD snapshot v4.0', 'Frozen copy.'),
 ('spike-compiler/', 'retired', 'The original compiler spike',
  'Retired 2026-08-20 — a second copy of the pipeline missing six rounds of decisions, with both '
  'known defects still live. See its RETIRED.md. The live pipeline is tools/stress/.'),
 ('.memlog.md', 'record', 'Session memory logs', 'Per-workspace decision trail.'),
 ('fixtures-r2/', 'record', 'Round 2 fixtures', 'Checked-in gscan fixtures.'),
 ('validation-report', 'record', 'PRD validation (HTML)', 'Rendered validation reports.'),
 ('tools/probe/csp/', 'tool', 'CSP probe app', 'The minimal Next app behind the CSP measurement.'),
 ('tools/stress/theme/', 'record', 'Generated theme output', 'Build artifact, regenerated by build.js.'),
 ('tools/stress/README.md', 'live', 'Stress fixture README', 'How to run the fixture and the gate.'),
 ('spike-compiler/RETIRED.md', 'retired', 'Retirement notice',
  'Why the spike was retired rather than repaired, with the table of what it is missing.'),
]

SKIP = ('node_modules', '/.git/', 'package-lock.json', '/uploads/')


def short(path):
    """architecture/architecture-Inflozo-2026-08-19/X.md -> architecture/.../X.md"""
    p = path.replace(os.path.join('architecture', 'architecture-Inflozo-2026-08-19'), 'architecture/...')
    return p.replace(os.path.join('prds', 'prd-Inflozo-2026-08-17'), 'prds/...')


BASES = ('_bmad-output/planning-artifacts', 'tools', 'docs', '_bmad/custom')
EXT = ('.md', '.html', '.sql', '.js', '.mjs', '.cjs', '.py', '.sh', '.txt', '.toml')


def inventory():
    """Every document under BASES as git sees it: tracked files plus untracked ones git does not
    ignore. A gitignored file — a personal `*.user.toml`, the generated theme, a key file — never
    enters the catalogue or a group's count, and a new file still needs its row before it is
    committed. docs/ and _bmad/custom/ are walked because the owner's development-loop rulings are bound
    inside the BMAD skills through them. The hooks in tools/hooks/ have no extension and are kept."""
    ls = subprocess.run(['git', 'ls-files', '--cached', '--others', '--exclude-standard', '--', *BASES],
                        cwd=ROOT, capture_output=True, text=True).stdout.splitlines()
    out = set()
    for rel in ls:
        if not rel or any(s.strip('/') in rel for s in SKIP):
            continue
        if not (rel.endswith(EXT) or rel.startswith('tools/hooks/')):
            continue
        if os.path.exists(os.path.join(ROOT, rel)):        # still in the index, gone from the tree
            out.add(rel)
    return sorted(out)


def cell(blurb, escape=None):
    """A catalogue description, rendered into ONE table cell.

    DW-73, Story 3.9. A description may be a plain string — most are — or a SEQUENCE whose first
    item is a subject line and whose rest are detail lines. The long rows had grown append-only,
    one story at a time, into single literals of thousands of characters that `INDEX.md` rendered
    as one unbroken cell: correct, and unreadable, in the two highest-traffic paragraphs in the
    repository. Nothing is deleted by this; the same text is broken into lines.

    A RENDERING CHANGE AND NOT A FORMAT CHANGE. GFM table cells accept `<br>` and the **Document**
    column has always used it, so there is no new mechanism and no new parser — a row that is still
    a string renders exactly as it did. `escape` is passed for the HTML card, where each part is
    escaped and the `<br>` between them is not."""
    e = escape or (lambda x: x)
    if isinstance(blurb, str):
        return e(blurb)
    subject, *details = blurb
    return e(subject) + ''.join(f'<br>• {e(d)}' for d in details)


def describe(rel):
    """Exact entry first, then the first matching group."""
    s = short(rel)
    for path, status, title, blurb in DOCS:
        if s.endswith(path) or path.endswith(s) or s == path:
            return status, title, blurb, True
    for frag, status, title, blurb in GROUPS:
        if frag in rel or frag in s:
            return status, title, blurb, False
    return None


# ─────────────────────────────────────────────────────────────────────────────
def check():
    fails, warns = [], []
    files = inventory()

    # 1. every doc on disk is catalogued
    for rel in files:
        if describe(rel) is None:
            fails.append(f'UNCATALOGUED: {rel} — add it to DOCS or GROUPS in tools/doc-audit.py')

    # 2. every catalogued doc still exists
    for path, _s, title, _b in DOCS:
        tail = path.split('/')[-1]
        if path in PENDING:
            continue
        if not any(f.endswith(tail) for f in files):
            fails.append(f'CATALOGUED BUT GONE: {path} ("{title}") — remove its entry or restore it')

    # 3. the index is current — the whole file, not a count in it; regenerated on the first failure
    #    (the shape the 3b sub-tools use) so the pre-commit hook's one retry passes and stages it
    md_txt, html_txt, _n, _t = generate()
    if any(not os.path.exists(os.path.join(PLAN, name)) or open(os.path.join(PLAN, name), encoding='utf8').read() != txt
           for name, txt in (('INDEX.md', md_txt), ('INDEX.html', html_txt))):
        write_index(md_txt, html_txt)
        fails.append('STALE — regenerated INDEX.md and INDEX.html, run --check again')

    # 3b. generated HTML must match its sources
    import subprocess as _sp
    for tool, art, src in (('build-board.py', 'BUILD-BOARD.html', 'build-sequence.md'),
                           ('design-patch-prompts.py', 'DESIGN-PATCH-PROMPTS.html',
                            'the roster or the module registry'),
                           ('design-patch-prompts-2.py', 'DESIGN-PATCH-PROMPTS-2.html',
                            'the roster or a pass-2 work list'),
                           ('design-patch-prompts-3.py', 'DESIGN-PATCH-PROMPTS-3.html',
                            'the roster or a pass-3 work list'),
                           ('design-patch-prompts-4.py', 'DESIGN-PATCH-PROMPTS-4.html',
                            'the roster, a pass-4 work list, or the Image-focus sweep list'),
                           ('design-patch-prompts-5.py', 'DESIGN-PATCH-PROMPTS-5.html',
                            'the roster, the sweep list, or a pass-5 work list'),
                           ('appendix-a-prompts.py', 'APPENDIX-A-PROMPTS.html',
                            'EXPERIENCE.md Appendix A'),
                           ('story-board.py', 'STORY-BOARD.html',
                            'epics.md, sprint-status.yaml, the specs and git log'),
                           ('category-prompts.py', 'CATEGORY-PROMPTS.html',
                            'the prompt file or the design export')):
        r = _sp.run([sys.executable, os.path.join(ROOT, 'tools', tool), '--check'],
                    capture_output=True, text=True)
        if r.returncode != 0:
            # A tool's own self-check (story-board.py exits 2 with the failed assertion on
            # stderr) is not staleness, and "run the tool" would not fix it (review, 2026-09-05).
            # A REFUSAL is the same thing at exit 1 — category-prompts.py:552 refuses when the
            # export has files but no designs, and "run the tool" would not fix that either; and
            # a self-check whose message is empty used to print the label and nothing else
            # (review, 2026-09-06).
            # AN ASSERTION IS A SELF-CHECK however the tool exits, and keying this to the two
            # shapes story-board.py happens to use missed the one failure category-prompts.py can
            # actually produce under --check: `assert_tuple_vocab_matches_gate()` runs BEFORE the
            # REFUSING branch (which --check never reaches at all, category-prompts.py:539) and
            # raises, so the last stderr line is `AssertionError: <the drift>`, exit 1 — matching
            # none of the tests above and reported as "STALE — run python3 tools/category-prompts.py",
            # which regenerates the HTML and cannot fix a vocabulary drift. That is the same
            # misdirection this branch was written to remove, three times over (review, 2026-09-06).
            last = (r.stderr.strip().splitlines() or [''])[-1]
            own = (r.returncode == 2 or 'SELF-CHECK' in last or last.startswith('REFUSING')
                   or last.startswith('AssertionError'))
            fails.append(f'{tool}: {last or f"exited {r.returncode} with no message"}' if own else
                         f'STALE: {art} does not match {src} — run python3 tools/{tool}')

    # 3b'. DW-132's control: every generated page regenerated with the date a day ahead is byte-identical, because a
    #     page's date is its last CONTENT change. Under the old rule — HEAD's date, or today's written unconditionally —
    #     each page moved by its date alone, which is what failed CI on the first push of every day.
    # The old rule's other half: a date read from git moves with HEAD, not with a faked day, so the pass below cannot
    # see it come back. No generator reads HEAD's date again (the needle is split so this line is not one).
    # Any of git's date placeholders counts (`%cs`, `%cd`, `%ci`, `%cI`, `%as` …), not one spelling: story-board's commit
    # feed reads `%cI` inside a hash-and-subject format and is the one allowed use, named here rather than matched.
    for tool in ('doc-audit.py', 'build-board.py', 'category-prompts.py', 'story-board.py'):
        src = open(os.path.join(ROOT, 'tools', tool), encoding='utf8').read().replace('%h%x09%cI%x09%s', '')
        if re.search('--format=%' + r'[ca][sdiI]\b|' + '--date' + '=', src):     # split, so this line is not a match
            fails.append(f"DATE STAMP: tools/{tool} reads HEAD's date again — a page's date is `dated()`'s, its last "
                         f'content change, or the first push of each day fails CI (DW-132)')
    if not fails:
        ahead = (datetime.date.fromisoformat(today()) + datetime.timedelta(days=1)).isoformat()
        env = {**os.environ, 'INFLOZO_TODAY': ahead}
        for tool, art in (('build-board.py', 'BUILD-BOARD.html'), ('category-prompts.py', 'CATEGORY-PROMPTS.html'),
                          ('story-board.py', 'STORY-BOARD.html')):
            before = open(os.path.join(PLAN, art), encoding='utf8').read()
            if _sp.run([sys.executable, os.path.join(ROOT, 'tools', tool), '--check'], env=env,
                       capture_output=True, text=True).returncode != 0:
                # a failed `--check` rewrites its page — put today's back, or tomorrow's date would outlive the fix
                open(os.path.join(PLAN, art), 'w', encoding='utf8').write(before)
                fails.append(f'DATE STAMP: {art} changed when only the date moved a day ahead — a page keeps its date '
                             f'until its content changes (DW-132, tools/doc-audit.py `dated`)')
        was = os.environ.get('INFLOZO_TODAY')
        os.environ['INFLOZO_TODAY'] = ahead
        try:
            ahead_md, ahead_html, _n, _t = generate()
        finally:
            os.environ.pop('INFLOZO_TODAY') if was is None else os.environ.update(INFLOZO_TODAY=was)
        if (ahead_md, ahead_html) != (md_txt, html_txt):
            fails.append('DATE STAMP: INDEX.md or INDEX.html changed when only the date moved a day ahead (DW-132)')

    # 3c. the structural tuples must stay unique and in vocabulary (FR-G5)
    if _sp.run([sys.executable, os.path.join(ROOT, 'tools', 'tuple-check.py')],
               capture_output=True).returncode != 0:
        fails.append('TUPLE DRIFT: the merged library fails tools/tuple-check.py — '
                     'a tuple collided or left the closed vocabulary')

    # 3d. the inventory's rosters and totals must still match the export (R-16)
    r = _sp.run([sys.executable, os.path.join(ROOT, 'tools', 'inventory-gen.py'), '--check'],
                capture_output=True, text=True)
    if r.returncode != 0:
        fails.append('INVENTORY DRIFT: sections-inventory.md no longer matches the design export — '
                     + (r.stdout.strip().splitlines() or ['see tools/inventory-gen.py --check'])[-1])

    # 3f. the library epics' cards against the export (Story 5.24a — R-212, DW-177, DW-164)
    epics_md = open(os.path.join(PLAN, 'epics.md'), encoding='utf8').read()
    fails.extend(plan_failures(epics_md) + plan_controls(epics_md) + synthesis_failures() + synthesis_control())

    # 4. dangling MEASUREMENTS section references from the spine
    meas = open(os.path.join(ARCH, 'MEASUREMENTS.md'), encoding='utf8').read()
    have = set(re.findall(r'^## (\d+)\.', meas, re.M))
    spine = open(os.path.join(ARCH, 'ARCHITECTURE-SPINE.md'), encoding='utf8').read()
    for n in set(re.findall(r'MEASUREMENTS\.md.{0,6}§(\d+)', spine)):
        if n not in have:
            fails.append(f'DANGLING: the spine cites MEASUREMENTS §{n}, which does not exist')

    # 5. counts that must be derived, never restated (standing rule 3)
    live = {'ARCHITECTURE-SPINE.md': spine,
            'build-sequence.md': open(os.path.join(PLAN, 'build-sequence.md'), encoding='utf8').read(),
            'BACKUP-GATE.md': open(os.path.join(ARCH, 'BACKUP-GATE.md'), encoding='utf8').read()}
    def prose_only(t):
        # A fenced block is a historical PROMPT and a blockquote is a note ABOUT an old figure.
        # Warning on either is noise, and a gate that cries wolf gets ignored — which is the exact
        # failure this whole script exists to prevent.
        t = re.sub(r'```.*?```', '', t, flags=re.S)
        return '\n'.join(l for l in t.split('\n') if not l.lstrip().startswith('>'))

    for name, body in live.items():
        body = prose_only(body)
        for pat, why in ((r'\b3[0-9] invariants\b', 'AD count'),
                         (r'\b(2[0-9]|3[0-9]|4[0-9]) (?:verify-at-build )?items\b', 'register count'),
                         (r'\b[0-9]+ polic(?:y|ies) (?:over|across)\b', 'policy count'),
                         (r'\b[0-9]+ assertions\b', 'assertion count')):
            for m in re.findall(pat, body):
                warns.append(f'RESTATED {why} in {name}: "{m}" — derive it or say why (standing rule 3)')

    # 6. findings recorded as evidence but reaching no owning rule
    reg = open(os.path.join(ARCH, 'VERIFY-AT-BUILD.md'), encoding='utf8').read()
    schema = open(os.path.join(ARCH, 'SCHEMA.sql'), encoding='utf8').read()
    owned = spine + reg + schema
    for fid in sorted(set(re.findall(r'\b(F\d{1,2}|P\d)\b(?=[ ,)：:])', meas))):
        if not re.search(rf'\b{fid}\b', owned):
            warns.append(f'ORPHAN: finding {fid} appears in MEASUREMENTS and reaches no '
                         f'invariant, register item or schema comment')
    return fails, warns


# ─────────────────────────────────────────────────────────────────────────────
# THE PLAN AGAINST THE EXPORT (Story 5.24a). Three facts about Epics 9 and 10 that went stale when they were only
# written down: which two designs are Free (R-17 as amended: the owner's pick, not the first two), which designs a
# story builds (a retired number left four live designs in no story), and which modules they declare (the step-6
# generator cut each spec's Behaviour field into fragments). Each is now derived here from the export, and a card
# that disagrees fails the gate.
DESIGN_LINE = re.compile(r'^\*\*(?:And|Then)\*\* designs? (#\d+ .+?) (?:are|is) built', re.M)
FREE_PAIR = re.compile(r"the category's two \[Free\] designs, the owner's picks \(#(\d+) and #(\d+)\)")
MODULE_LINE = ("**And** the behaviour modules these designs declare — those each design's own **Behaviour module** line "
               "in `{spec}` names, never `core` (FR-G7(4)), with each module's edit-safe value read from `registry.json` "
               "(research §7) — are **authored beside them in this story**, never deferred to a module project, and "
               "**the story is not done while a declared module is missing its no-JS degradation statement**")


def library_runs(epics):
    """{'A1': [(story key, card)]} — each category's stories in order, under its `### A<n> · Title` heading."""
    heads = list(re.finditer(r'^#{1,4}\s.*$', epics, re.M))
    runs, cat = {}, None
    for i, m in enumerate(heads):
        c = re.match(r'^### (A\d+) · ', m.group(0))
        s = re.match(r'^#{2,4}\s*Story\s+(\d+\.\d+[a-z]?):', m.group(0))
        if c:
            cat = c.group(1)
        elif s and cat:
            runs.setdefault(cat, []).append((s.group(1), epics[m.start():heads[i + 1].start() if i + 1 < len(heads) else len(epics)]))
        else:
            cat = None
    return runs


def plan_failures(epics):
    """R-212: each category's first story builds the owner's [Free] pair, as the export's `**[Free] designs:**` line
    records it, and no later story builds either (its "all of them are Pro" line would be false). DW-177: every live
    roster design is built by a story of its category. DW-164: every library story's module line is the one sentence
    that points at each design's own Behaviour module line, never a list of modules."""
    _s = importlib.util.spec_from_file_location('inventory_gen', os.path.join(ROOT, 'tools', 'inventory-gen.py'))
    ig = importlib.util.module_from_spec(_s); _s.loader.exec_module(ig)
    lib, runs, fails = ig.library(), library_runs(epics), []
    for cat, v in lib.items():
        stories = runs.get(cat, [])
        if not stories:
            fails.append(f'PLAN: {cat} {v["title"]} has no story in epics.md')
            continue
        live = {d['n']: d['name'] for d in v['designs']}
        builds = {}
        for k, card in stories:
            m = DESIGN_LINE.search(card)
            builds[k] = {int(n): name.strip() for n, name in re.findall(r'#(\d+) ([^·]+)', m.group(1))} if m else {}
        for n, name in live.items():
            if not any(builds[k].get(n) == name for k, _ in stories):
                fails.append(f'PLAN: {cat} #{n} {name} is built by no story of its category (DW-177) — '
                             f'name it in the design line of the story that builds it')
        pair = ig.free_choice(cat, v['designs'])
        said = ' and '.join(f'#{n} {live[n]}' for n in sorted(pair))
        first, card = stories[0]
        fp = FREE_PAIR.search(card)
        if not fp or {int(fp.group(1)), int(fp.group(2))} != pair or any(builds[first].get(n) != live[n] for n in pair):
            fails.append(f"PLAN: Story {first}, {cat}'s first story, does not build the owner's [Free] pair {said} and "
                         f"name it as \"the category's two [Free] designs, the owner's picks (#a and #b)\" (R-212)")
        for k, _ in stories[1:]:
            for n in sorted(pair & set(builds[k])):
                fails.append(f"PLAN: Story {k} builds {cat}'s [Free] #{n} {live[n]}, which ships in the first story — "
                             f"its \"all of them are Pro\" line is false (R-212)")
        for k, card in stories:
            # R-225: a title names the designs its story builds — a range counts its live numbers only (a retired one
            # leaves a gap the title need not show), and a list names each one
            said = set()
            for a, b in re.findall(r'#(\d+)(?:\s*[–—-]\s*(\d+))?', card.split('\n', 1)[0].split(' — ', 1)[-1]):
                said |= set(range(int(a), int(b or a) + 1))
            if said & set(live) != set(builds[k]):
                fails.append(f"PLAN: Story {k}'s title names {cat} #{', #'.join(map(str, sorted(said & set(live))))} but "
                             f"the story builds #{', #'.join(map(str, sorted(builds[k])))} — retitle it (R-225)")
        want = MODULE_LINE.format(spec=v['spec'])
        for k, card in stories:
            # R-341: a story in a category's run that builds no design (Story 9.1c, the Ghost release watch) declares no module
            if not builds[k] and not any('the behaviour modules these designs declare' in l for l in card.split('\n')):
                continue
            if [l for l in card.split('\n') if 'the behaviour modules these designs declare' in l] != [want]:
                fails.append(f"PLAN: Story {k}'s module line is not the one sentence pointing at each design's own "
                             f"Behaviour module line in `{v['spec']}` — it lists modules, or names none (DW-164)")
    return fails


SYNTH = os.path.join(ROOT, 'packages', 'section-runtime', 'src', 'synthesize.ts')


def synthesis_failures(src=None):
    """Invariant 1 (sections-inventory.md), R-212: every row of `SYNTHESIS_DEFAULTS` names one of its category's two [Free]
    designs — the owner's picks, as the export's `**[Free] designs:**` line records them — so an untouched template
    compiles all-Free on any plan. The table's own tests derive their expectations from the table, so nothing else
    held a row to the picks (Story 5.24a's review)."""
    _s = importlib.util.spec_from_file_location('inventory_gen', os.path.join(ROOT, 'tools', 'inventory-gen.py'))
    ig = importlib.util.module_from_spec(_s); _s.loader.exec_module(ig)
    lib = ig.library()
    src = open(SYNTH, encoding='utf8').read() if src is None else src
    table = src[src.index('SYNTHESIS_DEFAULTS'):]
    table = table[:table.index('\n}\n')]
    fails = []
    for cat, n in re.findall(r"designId: '(a\d+)/(\d+)'", table):
        cat, n = cat.upper(), int(n)
        pair = ig.free_choice(cat, lib[cat]['designs']) if cat in lib else set()
        if n not in pair:
            fails.append(f'SYNTHESIS: `SYNTHESIS_DEFAULTS` names {cat} #{n}, which is not one of {cat}\'s two [Free] designs '
                         f'({" and ".join(f"#{k}" for k in sorted(pair)) or "none found"}) — an untouched template would '
                         f'compile a Pro design (Invariant 1, R-212)')
    return fails


def synthesis_control():
    """Standing rule 2: the table with one row pointed at a Pro design must be refused."""
    src = open(SYNTH, encoding='utf8').read()
    planted = src.replace("designId: 'a25/2'", "designId: 'a25/1'", 1)
    assert planted != src, 'the control could not plant its row'
    return [] if any(f.startswith('SYNTHESIS: `SYNTHESIS_DEFAULTS` names A25 #1') for f in synthesis_failures(planted)) \
        else ['SYNTHESIS CONTROL: A25 #1 planted, and not caught']


def plan_controls(epics):
    """Standing rule 2 for the checks above: each is handed epics.md with one thing broken — the first category's first
    story without its pick's words, the last design of its last story dropped, a module line listing modules, a title
    naming a design its story does not build — and must fail naming it, or the check is not one."""
    cat, stories = next(iter(library_runs(epics).items()))
    (first, card), (_, last) = stories[0], stories[-1]
    line = DESIGN_LINE.search(last).group(1)
    kept, _, dropped = line.rpartition(' · ')
    module = next((l for l in card.split('\n') if 'the behaviour modules these designs declare' in l), card)
    other = re.search(r'#\d+', line).group(0)          # a design the last story builds, which the first one does not
    cases = (
        (card, card.replace("the owner's picks (", "the owner's pick of ("),
         f"PLAN: Story {first}, {cat}'s first story, does not build the owner's [Free] pair"),
        (last, last.replace(line, kept, 1), f'PLAN: {cat} {dropped} is built by no story of its category'),
        (card, card.replace(module, '**And** the behaviour modules these designs declare — `nav-drawer` · `dismiss`'),
         f"PLAN: Story {first}'s module line is not the one sentence"),
        (card, card.replace(' — ', f' — {other} ', 1), f"PLAN: Story {first}'s title names"),
    )
    return [f'PLAN CONTROL: {cat} planted, and not caught — "{want}"' for was, broken, want in cases
            if not any(f.startswith(want) for f in plan_failures(epics.replace(was, broken, 1)))]


STAMP = '@@STAMP@@'      # where a generated page's date goes, until `dated()` decides which date that is


def today():
    """The wall-clock day. `INFLOZO_TODAY` fakes it — only DW-132's control in `check()` sets it."""
    return os.environ.get('INFLOZO_TODAY') or datetime.date.today().isoformat()


def dated(page, path):
    """DW-132 (Story 5.24a) — A GENERATED PAGE'S DATE IS ITS LAST CONTENT CHANGE. `page` carries `STAMP` once, where
    its date goes: the date already on disk is kept when nothing else would change, and today's is written only when
    the content did. The four generators stamped HEAD's date instead, and a stamp derived from the commit being made
    cannot survive it — the hook staged yesterday's pages, CI rendered today's, and the first push of every day failed
    `check` with `deploy` skipped (CI runs 34823025267 and 36341672890). This one function is the rule for all four:
    this file's INDEX pair, build-board.py, category-prompts.py and story-board.py."""
    assert page.count(STAMP) == 1, f'{path}: the page must carry {STAMP} exactly once, it carries {page.count(STAMP)}'
    head, _, tail = page.partition(STAMP)
    old = open(path, encoding='utf8').read() if os.path.exists(path) else ''
    kept = old[len(head):len(old) - len(tail)]
    same = old.startswith(head) and old.endswith(tail) and re.fullmatch(r'\d{4}-\d{2}-\d{2}', kept)
    return head + (kept if same else today()) + tail


def generate():
    files = inventory()
    rows = []
    for rel in files:
        d = describe(rel)
        if d is None:
            continue
        status, title, blurb, exact = d
        rows.append((rel, status, title, blurb, exact))
    n_exact = len([r for r in rows if r[4]])

    order = {'live': 0, 'tool': 1, 'record': 2, 'retired': 3}
    groups = {}
    for rel, status, title, blurb, exact in rows:
        if not exact:
            key = ('group', title)
            groups.setdefault(key, [status, title, blurb, []])[3].append(rel)
    singles = [r for r in rows if r[4]]

    # ── INDEX.md ───────────────────────────────────────────────────────────────
    md = [f"""---
title: Inflozo — Document Index
generated: by `tools/doc-audit.py --generate` — do not hand-edit
updated: {STAMP}
---

# Document index

**{n_exact} catalogued documents**, plus grouped sets. Generated from disk, so it cannot drift:
`tools/doc-audit.py --check` fails if a document exists without a catalogue entry, if an entry
points at a file that is gone, or if this file is out of date.

| Status | Meaning |
|---|---|
| **live** | Current and authoritative. Edit these. |
| **tool** | Runnable. Prove things rather than assert them. |
| **record** | A dated record of what was true then. **Do not edit** — editing falsifies the history the project relies on. |
| **retired** | Superseded, kept for provenance. Do not build from these. |

## Where to start

- **Understand the system** → `ARCHITECTURE-IN-PLAIN-ENGLISH.html` (no jargon), then `ARCHITECTURE-SPINE.md` (the rules).
- **Build something** → the spine, then `SCHEMA.sql`, then the PRD section for that area.
- **Check a claim about Ghost** → `verify-mechanical-ghost-claims.md`, then the research companions. They outrank the PRD body.
- **Find what was already tested** → `MEASUREMENTS.md`. Every section carries the command and its output.
- **Know what is still unverified** → `VERIFY-AT-BUILD.md`.
"""]
    for st in ('live', 'tool', 'record', 'retired'):
        items = [r for r in singles if r[1] == st]
        gs = [g for g in groups.values() if g[0] == st]
        if not items and not gs:
            continue
        md.append(f'\n## {st.title()} — {STATUS[st]}\n')
        md.append('| Document | What it is |\n|---|---|')
        for rel, _s, title, blurb, _e in sorted(items, key=lambda r: r[2]):
            md.append(f'| **[{title}]({rel})**<br>`{short(rel)}` | {cell(blurb)} |')
        for _s, title, blurb, members in sorted(gs, key=lambda g: g[1]):
            md.append(f'| **{title}** *({len(members)} files)*<br>`{short(members[0]).rsplit("/",1)[0]}/` | {cell(blurb)} |')
        md.append('')
    md_txt = '\n'.join(md)

    # ── INDEX.html ─────────────────────────────────────────────────────────────
    e = html.escape
    cards = []
    for st in ('live', 'tool', 'record', 'retired'):
        items = sorted([r for r in singles if r[1] == st], key=lambda r: r[2])
        gs = sorted([g for g in groups.values() if g[0] == st], key=lambda g: g[1])
        if not items and not gs:
            continue
        cards.append(f'<section><div class="shead"><span class="dot {st}"></span>'
                     f'<h2>{st.title()}</h2><p class="smeta">{e(STATUS[st])}</p></div><div class="grid">')
        for rel, _s, title, blurb, _x in items:
            cards.append(
                f'<a class="doc" href="{e(os.path.relpath(os.path.join(ROOT, rel), PLAN))}">'
                f'<h3>{e(title)}</h3><code>{e(short(rel))}</code><p>{cell(blurb, e)}</p></a>')
        for _s, title, blurb, members in gs:
            cards.append(f'<div class="doc grp"><h3>{e(title)} <span class="cnt">{len(members)}</span></h3>'
                         f'<code>{e(short(members[0]).rsplit("/",1)[0])}/</code><p>{cell(blurb, e)}</p></div>')
        cards.append('</div></section>')

    html_txt = f"""<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Inflozo — Document Index</title><style>
:root{{--bg:#fbfaf8;--card:#fff;--ink:#1a1a1a;--muted:#6b6b6b;--line:#e6e2dc;--accent:#1f6feb;
--live:#127a4a;--tool:#1f6feb;--record:#9a6700;--retired:#8b8b8b;--code:#f4f2ef;
--sh:0 1px 2px rgba(0,0,0,.04),0 6px 20px rgba(0,0,0,.05)}}
@media(prefers-color-scheme:dark){{:root:not([data-theme=light]){{--bg:#131316;--card:#1b1b1f;
--ink:#eceaea;--muted:#9d9a98;--line:#2e2e34;--accent:#6ea8fe;--live:#5ed6a0;--tool:#6ea8fe;
--record:#e8bd57;--retired:#7d7d85;--code:#232329;--sh:0 1px 2px rgba(0,0,0,.3),0 6px 20px rgba(0,0,0,.35)}}}}
:root[data-theme=dark]{{--bg:#131316;--card:#1b1b1f;--ink:#eceaea;--muted:#9d9a98;--line:#2e2e34;
--accent:#6ea8fe;--live:#5ed6a0;--tool:#6ea8fe;--record:#e8bd57;--retired:#7d7d85;--code:#232329}}
*{{box-sizing:border-box}}body{{margin:0;background:var(--bg);color:var(--ink);
font:16px/1.6 ui-sans-serif,system-ui,-apple-system,"Segoe UI",Inter,Roboto,sans-serif;-webkit-font-smoothing:antialiased}}
.wrap{{max-width:1120px;margin:0 auto;padding:54px 22px 110px}}
.kick{{color:var(--accent);font-weight:650;font-size:.78rem;letter-spacing:.09em;text-transform:uppercase}}
h1{{font-size:clamp(1.9rem,4vw,2.6rem);letter-spacing:-.022em;margin:.3em 0 .3em;font-weight:720}}
.lede{{color:var(--muted);font-size:1.1rem;max-width:66ch;margin:0 0 8px}}
.legend{{display:flex;flex-wrap:wrap;gap:9px;margin:26px 0 4px}}
.lg{{display:flex;align-items:center;gap:7px;background:var(--card);border:1px solid var(--line);
border-radius:999px;padding:5px 13px;font-size:.83rem;color:var(--muted)}}
.dot{{width:9px;height:9px;border-radius:50%;flex:none}}
.dot.live{{background:var(--live)}}.dot.tool{{background:var(--tool)}}
.dot.record{{background:var(--record)}}.dot.retired{{background:var(--retired)}}
.start{{background:var(--card);border:1px solid var(--line);border-radius:15px;padding:22px 26px;
box-shadow:var(--sh);margin:30px 0 8px}}
.start h2{{font-size:1.06rem;margin:0 0 .5em;font-weight:670}}
.start ul{{margin:0;padding-left:1.1em}}.start li{{margin-bottom:.42em;color:var(--muted)}}
.start b{{color:var(--ink);font-weight:640}}
section{{margin-top:46px}}
.shead{{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:16px}}
.shead h2{{font-size:1.35rem;margin:0;letter-spacing:-.014em;font-weight:690}}
.smeta{{margin:0;color:var(--muted);font-size:.9rem}}
.grid{{display:grid;grid-template-columns:repeat(auto-fill,minmax(325px,1fr));gap:14px}}
.doc{{display:block;background:var(--card);border:1px solid var(--line);border-radius:13px;
padding:17px 19px;text-decoration:none;color:inherit;box-shadow:var(--sh);
transition:transform .13s ease,border-color .13s ease}}
a.doc:hover{{transform:translateY(-2px);border-color:var(--accent)}}
.doc h3{{margin:0 0 6px;font-size:1rem;font-weight:665;letter-spacing:-.008em}}
.doc code{{display:inline-block;background:var(--code);border-radius:5px;padding:2px 7px;
font-size:.74rem;color:var(--muted);margin-bottom:9px;
font-family:ui-monospace,SFMono-Regular,Menlo,monospace;word-break:break-all}}
.doc p{{margin:0;font-size:.885rem;color:var(--muted);line-height:1.55}}
.doc.grp{{border-style:dashed}}
.cnt{{background:var(--code);color:var(--muted);border-radius:999px;padding:1px 8px;font-size:.74rem;font-weight:600}}
footer{{margin-top:56px;padding-top:22px;border-top:1px solid var(--line);color:var(--muted);font-size:.87rem}}
</style></head><body><div class="wrap">
<div class="kick">Inflozo</div><h1>Document index</h1>
<p class="lede"><strong>{n_exact} catalogued documents</strong>, plus grouped sets. Generated from
disk by <code>tools/doc-audit.py</code>, so it cannot quietly drift — the same script fails if a
document exists without an entry here.</p>
<div class="legend">
<div class="lg"><span class="dot live"></span>live — current, edit these</div>
<div class="lg"><span class="dot tool"></span>tool — runnable</div>
<div class="lg"><span class="dot record"></span>record — dated, do not edit</div>
<div class="lg"><span class="dot retired"></span>retired — kept for provenance</div>
</div>
<div class="start"><h2>Where to start</h2><ul>
<li><b>Understand the system</b> — the plain-English architecture, then the spine for the rules.</li>
<li><b>Build something</b> — the spine, then the schema, then the PRD section for that area.</li>
<li><b>Check a claim about Ghost</b> — the mechanical verification files, then the research
companions. Both outrank the PRD body.</li>
<li><b>Find what was already tested</b> — the measurements file. Every section carries the command
and its output.</li>
<li><b>Know what is still unverified</b> — the external-facts register.</li>
</ul></div>
{''.join(cards)}
<footer>Generated {STAMP} · regenerate with <code>python3 tools/doc-audit.py --generate</code> ·
verify with <code>--check</code>, which exits non-zero on drift.</footer>
</div></body></html>"""
    return (dated(md_txt, os.path.join(PLAN, 'INDEX.md')), dated(html_txt, os.path.join(PLAN, 'INDEX.html')),
            n_exact, len(files))


def write_index(md_txt, html_txt):
    open(os.path.join(PLAN, 'INDEX.md'), 'w', encoding='utf8').write(md_txt)
    open(os.path.join(PLAN, 'INDEX.html'), 'w', encoding='utf8').write(html_txt)


if __name__ == '__main__':
    mode = sys.argv[1] if len(sys.argv) > 1 else '--check'
    if mode == '--generate':
        md_txt, html_txt, n, total = generate()
        write_index(md_txt, html_txt)
        print(f'INDEX.md and INDEX.html regenerated — {n} catalogued entries over {total} files.')
        sys.exit(0)
    fails, warns = check()
    for w in warns:
        print(f'  warn  {w}')
    for f in fails:
        print(f'  FAIL  {f}')
    if fails:
        print(f'\n{len(fails)} failure(s). The index or the catalogue is out of date.')
        sys.exit(1)
    print(f'documentation gate: PASS ({len(warns)} warning(s))')
