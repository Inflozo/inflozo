# STATUS — the whole-product audit of 2026-12-09

**Run state: COMPLETE.** Every phase of `PROMPT.md` ran, the live state was removed, and the run was committed as `Step 6 - Create - the whole-product audit, Epic 16 and its starting Story 16.1`. There is nothing to resume. This file is now a record.

## Progress line

*Covered:* §2 the sitting · §3 reading · Phase A the inventory · Phase B six security lanes, the live checks, the adversarial re-check, the NFR evidence audit · Phase C ten feature lanes and the stranger's walk · Phase D the research run and two signed-in walks · Phase E `AUDIT-FINDINGS.md` · Phase F Epic 16 and Story 16.1 · §10 rulings, clean-up, gate, commit. *Left to do:* nothing in this run. One thing is left for the owner to do by hand (see "One thing this run could not do").

## Where the run started and ended

- Started 2026-12-09 23:24 IST. The upfront sitting ended about 23:35 IST with the good-night line. The run then worked unattended; its last live action (the clean-up) was started at 00:34 IST on 2026-12-10 and its results were read at 07:05 IST, after a pause of about six and a half hours in which nothing ran. The remaining steps (assembling the findings, the gate, the commit) needed nothing live.
- `HEAD` at start: `79ea68c9` (Story 8.5 - Review), which was also the READY production deployment. Every finding was made against that commit.
- Working tree at start: `STORY-BOARD.html` modified (the post-commit hook's own regeneration) and `.vscode/` untracked. No other session's edits.

## The owner's answers (word for word)

- **Q1 — the live go** (six items: three throwaway accounts made and deleted; T1 connected read-only to one and disconnected; the stranger's walk stopping before Deploy; small bounded requests that should be refused; competitor logins read-only spending nothing; read-only reads of production's settings). **His answer: "1. All six (Recommended)"** (owner, 2026-12-09). Recorded as R-339.
- **Q2 — a serious security hole found overnight.** **His answer: "2. Record + add to a story"** (owner, 2026-12-09). Recorded as R-340.
- **Q3:** none was foreseen and none was asked.
- **PixelGlass sign-in:** he tried twice in the window the run opened. Google's sign-in refused a browser a script opened; on the email route he wrote, word for word: *"Not able to sign in PixelGlass - Cloudflare captch failed."* A captcha is never bypassed, so PixelGlass was studied from public material only.

## A decision taken overnight (written into `epics.md`, Question 4, as open)

**The GitHub repository is public** (read live 2026-12-10). Pushing unfixed security detail there would publish it. **Taken for now: the security detail and the lane evidence are kept out of git**, in `private/` beside this file (gitignored by one new line in `.gitignore`). `AUDIT-FINDINGS.md` lists each security finding by id, area and severity only. It can be published later; it cannot be un-published. This is the only decision taken on the owner's behalf.

## Live state: all of it removed, each step proved

| Thing | State at the end |
|---|---|
| Throwaway accounts `umngkmr+audit-a`, `+audit-b`, `+audit-c` | **Deleted.** Production held 29 accounts before the run, 32 during it, and **29 again** at the end (counted by the same script); none of the three addresses remains; no project, site, image or profile row is left for them. |
| T1 connected to account A | **Disconnected through the app's own Disconnect** before the account was deleted; the site row read `disconnected_at` set and every stored credential gone. |
| What the audit did to T1 | **Nothing but reads.** No deploy job of the three accounts ever named a site (two export jobs, which touch no Ghost), and no deploy row existed for them. No theme was uploaded, nothing was activated, no setting was changed. |
| Storage the run created | **Drained before the accounts were deleted** (objects before rows, AD-32): four objects removed across the accounts' own folders, and every folder then listed empty. |
| Browser profiles and screenshots in `tools/probe/out/audit/` | **Still on disk** (gitignored). See below. |

## One thing this run could not do

**Delete `tools/probe/out/audit/`.** §10 asks for it. This session's own rules refuse a recursive delete, and a rule that is refused is not worked around another way. The folder is gitignored and holds: two browser profiles signed in to the owner's Ectobuilder and Fantasma accounts, two signed in as the (now deleted) throwaway accounts, the screenshots, the run's scripts and their output. **To remove it, the owner runs one command in the repository:** `rm -rf tools/probe/out/audit`. Until then, anyone with this computer could open those two competitor sessions.

## Phases

| Phase | State | Where |
|---|---|---|
| §2 The upfront sitting | done | this file |
| §3 Reading | done | `AUDIT-FINDINGS.md` front matter (commit and deployment audited) |
| §4 Phase A — the inventory | done | `00-inventory.md` |
| §5 Phase B — six security lanes | done | `private/security/S1…S6-*.md` |
| §5 The live checks | done | `private/security/live.md` |
| §5 The adversarial re-check | done | `private/security/VERIFIER.md` |
| §5 S7 `/bmad-testarch-nfr` | done (run through one subagent that followed the skill's step files) | `private/NFR-ASSESSMENT.md` |
| §6 Phase C — ten feature lanes | done | `private/features/epic-*.md` |
| §6 The stranger's walk and the CI results | done | `private/features/live-walk.md` |
| §7 Phase D — `/bmad-deep-recon`, Run mode | done: two rounds, a verification spot-check, the synthesis. Two of the skill's finishing steps were not done and are named in `AUDIT-FINDINGS.md` § 7 | `_bmad-output/planning-artifacts/research/competitive-ghost-site-builders-and-what-inflozo-cou-2026-12-09/` |
| §7 The signed-in walks | Ectobuilder and Fantasma done; PixelGlass not possible | `competitors/` |
| §8 Phase E — the findings | done | `AUDIT-FINDINGS.md`, `private/SECURITY-FINDINGS.md` |
| §9 Phase F — Epic 16 and Story 16.1 | done | `epics.md`, `sprint-status.yaml`, `prd.md` §8 |
| §10 Rulings, clean-up, gate, commit | done (R-333 to R-340) | `reconcile-designs-decisions.md` |

## Files this run wrote or changed

- Committed: this folder's public part (`PROMPT.md`, `STATUS.md`, `LANE-BRIEF.md`, `00-inventory.md`, `AUDIT-FINDINGS.md`, `competitors/`) · the research run folder · `epics.md` · `sprint-status.yaml` · `prd.md` (§8's dated note) · `reconcile-designs-decisions.md` (R-333 to R-340) · `tools/doc-audit.py` (two catalogue rows) · `tools/probe/.env.example` (the `COMPETITOR_*` names, no values) · `.gitignore` (one line) · the regenerated `INDEX.md`, `INDEX.html`, `STORY-BOARD.html`.
- On this machine only, never committed: `private/` (the security lanes, the feature lanes, the live log, the re-check, the NFR report, the security findings in full) and `tools/probe/out/audit/`.

## Refused by the permission check

- Nothing was refused in the main session's live work.
- The recursive delete above is refused by rule and was not attempted.
- One lane's read-only script was refused; the lane did not work around it and said so in its file.
- A subagent started for `/bmad-sprint-planning`'s validate view stopped on a permission prompt nobody was awake to answer. It was stopped, and the same five checks were run by script.

## Keys to rotate

None. No Inflozo, T1 or competitor credential was printed. One single-use sign-in code from the owner's Fantasma magic link appeared once in the run's output after it had been used; nothing to rotate.
