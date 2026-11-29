---
title: 'Inflozo — executed measurements and findings'
type: architecture-companion
status: final
created: '2026-08-19'
---

# Executed measurements

Everything here was run, not read. Reproduction commands are given because AD-23 requires a
recording rather than a paraphrase, and because three of these findings contradict text that
currently reads as normative.

Reference machine: Linux, 4 cores, 32 GB, Node v22.23.2, `jsdom` 30.0.1, `handlebars` 4.7.9,
`gscan` 6.4.2, PostgreSQL 17.11 (Docker `postgres:17-alpine`).

---

## 1. The spike reproduces

    cd spike-compiler && npm install jsdom handlebars gscan && node test.js

**16/16 renderer assertions pass** on this machine, unchanged. The spike is reproducible, not
merely reported.

---

## 2. Compile sizing — the 40-section stress fixture · behind AD-11

§7.1 requires duration and memory to come from a measurement against the 40-section stress
fixture, not from a platform default. This is that measurement.

**Fixture.** The stress template carries 40 sections; the other six synthesizable templates
carry their Synthesis Default stacks, modelled at five each — **70 section renders across 7
templates**, assembled into a complete theme: 173 files, `screen.css` with one flat stylesheet
per placed design, `cards.css`, `main.js`, 8 woff2 subsets, 80 hashed image renditions
(incompressible random bytes, so the zip figure is honest), `locales/en.json`, a full
`package.json` carrying `image_sizes` and the three FR-Q5 built-ins.

| Stage | Wall time |
| --- | --- |
| render + serialize (70 sections) | **770 ms** (11.0 ms/section) |
| assemble the rest of the tree | 14 ms |
| gscan 6.4.2 — **both specs** (v5 217 ms + v6 88 ms) | **305 ms** |
| FR-J17 quality gate (§11) | **700 ms** |
| zip | 222 ms |
| **total** | **~2.0 s** |

**Corrected at the reviewer gate.** The first version of this table timed **one** gscan spec while the
pipeline commits to two, and omitted the FR-J17 gate entirely — a stage the PRD makes mandatory on
every compile. Both are measured above and folded into AD-11. Both specs score **0 errors, 0
warnings** on the stress fixture.

| | |
| --- | --- |
| Peak RSS | **289 MB** |
| Theme size | 9.75 MB uncompressed · 9.66 MB zipped |
| gscan | **0 errors, 0 warnings** |

**Sizing decided from it:** `maxDuration: 300` and `memory: 2048` — both the Vercel Pro
defaults, giving ~140× duration and ~7× memory headroom. The reference machine has 4 cores
against Vercel Fluid's 1 vCPU, and the real function additionally pays Storage reads and font
subsetting, which the fixture did not; a 10× shell factor still lands two orders of magnitude
inside the ceiling. **§7.1's gscan-boundary split therefore does not trigger and is not
built** (recorded as Deferred in the spine).

**Two things kept out of the function to make that true.** Image renditions are generated in
the browser at upload (AD-12) — a `sharp` dependency would have dominated both figures. And
the 9.66 MB zip never crosses a function boundary (AD-13), because Vercel caps request *and*
response bodies at 4.5 MB.

---

## 3. Handlebars escaping · behind AD-5 · **contradicts §7.3**

§7.3 identifies a real bug in the spike's escaping rule and then states a remedy: *"The
backslash is escaped too. The emitted form is `\{{`."* The bug is real. **The remedy was
executed and does not work.**

    node -e "H=require('handlebars');for(n=0;n<5;n++)console.log(n,JSON.stringify(H.compile('\\\\'.repeat(n)+'{{t}}')({t:'LIVE'})))"

| backslashes emitted before `{{t}}` | renders |
| --- | --- |
| 0 | `LIVE` |
| 1 | `{{t}}` — inert, **and the backslash is consumed** |
| 2 | `\LIVE` |
| 3 | `\\LIVE` |
| 4 | `\\\LIVE` |

Handlebars' escape is **not composable**. Exactly one backslash escapes a mustache and it
disappears; every count ≥ 2 evaluates. There is therefore **no** emission that renders a
literal `\` followed by a literal `{{` — so a user who types `C:\{{title}}` cannot be served
correctly by any backslash rule, and a block helper typed after a backslash produces a
template that will not compile on any count.

**HTML numeric entity encoding closes it completely.** Escape `&` first, then emit `&#123;`
for every `{` and `&#125;` for every `}` the user typed. Handlebars never sees a mustache;
the browser decodes the exact characters back. Every case round-trips — `{{title}}`,
`C:\{{title}}`, `{{{title}}}`, `{{#if x}}…{{/if}}`, `{{!-- c --}}` — with zero parse failures
and no interaction with Handlebars' escaping rules at all.

Under the preamble's precedence, this is a **fact about an external platform settled by
execution**, which outranks the PRD body. It does not change any product decision: FR-J1's
guarantee is unchanged and is now actually delivered. **It is in E0(a)'s scope** — the PRD
already puts "the escaping bug already found" there; what changes is that the fix it names is
not the fix that works.

---

## 4. A mustache may not abut a closing brace · behind AD-5

    node -e "require('handlebars').precompile(':root{--a:{{@custom.x}}}')"   # Parse error

Handlebars reads `}}}` as a triple-stash close. FR-Q5 mandates an inline token block in
`default.hbs` for promoted colours, and the natural emitted form is exactly this shape — so
the theme would fail to compile, and gscan reports it as *"Templates must contain valid
Handlebars"* rather than as anything that points at the cause.

`;}`, ` }` and a newline all parse. The emitter therefore terminates every declaration, and
compile CI asserts the emitted theme contains **zero `{{{` and zero `}}}`** sequences —
Inflozo emits no triple-stash by design (AD-4), so the assertion is exact and closes the whole
class rather than this one instance.

---

## 5. `GS100`'s exact trigger · closes §7.6 item 19 · behind AD-17

Five fixture themes, each differing only in how the three FR-Q5 `config.custom` keys are
referenced, checked against **both** the v5 and v6 specs.

| Fixture | v5 | v6 |
| --- | --- | --- |
| A — none referenced | GS100 **error** | GS100 **error** |
| B — all three referenced, FR-Q5's fallback-chain form | **0 errors, 0 warnings** | **0 errors, 0 warnings** |
| C — referenced only inside `{{#if}}` guards | clean | clean |
| D — referenced only inside a partial | clean | clean |
| E — two of the three referenced | GS100 **error** | GS100 **error** |

Four facts, all previously assumed:

1. `GS100` is an **error**, not a warning, on both specs — so it blocks a deploy outright.
2. It fires when **any** declared key is unreferenced. Partial reference is not partial credit.
3. A reference **inside a `{{#if}}` guard counts** — which is what makes FR-Q5's fallback
   chains a real reference rather than a token mention.
4. A reference **from a partial counts** — the reference need not live in `default.hbs`.

**FR-Q5's always-declare-always-reference design is confirmed sufficient**, and its stated
reason — that the conditional design would have put a gscan collision inside the one setting
a user is most likely to toggle — is exactly right.

---

## 6. `GS051-CUSTOM-FONTS` — a rule the PRD never names · behind AD-18

Every fixture above, including the clean ones, carried one standing warning on **both** specs.
Read from `gscan/lib/specs/v5.js:751` and `gscan/lib/checks/051-custom-fonts-css-properties.js`:

```js
'GS051-CUSTOM-FONTS': {
    level: 'warning',
    rule: 'Missing support for custom fonts',
    regex: /^(?=[\s\S]*--gh-font-heading)(?=[\s\S]*--gh-font-body)/
}
```

The check scans every `.css` and `.hbs` file and passes if **one file** contains **both**
strings. Nothing in the PRD mentions it, and without it every theme Inflozo ships carries a
standing warning — which makes G3's "warnings surfaced, always", FR-J6's 0/0 target and every
category gate's automated sheet unmeetable at once, on every design in the library simultaneously.

Closed by AD-18. The 40-section fixture scores 0/0 with the two variables present, which is
the proof that the fix is sufficient at scale.

---

## 7. Excluding a Koenig card restores gscan's rules for it · confirms FR-Q7

Setting `card_assets: { exclude: ['callout'] }` produced **12 new warnings**, each demanding a
`.kg-callout-*` class the theme must now style. **[Corrected 2026-08-20: this section previously
said 10. Re-run under both checkers, the number is 12 on each — `GS050-CSS-KGCO`, `-KGCOE`,
`-KGCOT` and nine `-KGCOBG*` background variants. The count is quantified again per card in §13.]** FR-Q7 states this ("Excluding a card also
restores gscan's Koenig rules for it, so checking scales with what Inflozo actually wrote") —
confirmed, and now quantified. It is a build obligation on E7 and on E10's A33 category gate:
designing a card means styling **every** class gscan checks for it, or the 0/0 target breaks.

---

## 8. Schema and RLS · behind AD-6 through AD-9

    docker run -d --name pg -e POSTGRES_PASSWORD=x postgres:17-alpine
    psql -f PRELUDE.sql -f SCHEMA.sql -f RLS-TEST.sql

`SCHEMA.sql` applies clean to PostgreSQL 17.11 on the first run. The static sweep reports:

- **0** public tables with RLS disabled
- **policies across tables — re-derive from the proof; this line is deliberately not a number.**
  It once read "34 policies across 26 tables" and has gone stale twice since: **37 / 28** after Round
  2's grants, **46 / 29** after Round 4 (the parent-ownership policies, `renewal_reminders`, and the
  AD-7 tables moving to `private`). That drift is Round 1 decision 24's whole point — a count
  restated by hand in a second place goes stale the first time the schema moves. `RLS-TEST.sql`
  prints the live figure on every run; container and hosted were confirmed identical at **46 / 29**
  on 2026-08-20. *(Round 3 decision D8 flagged this line for re-derivation; Round 4 re-derived it.)*
- exactly **2** deliberate server-only tables (`site_credentials`, `billing_events`) — both
  RLS-enabled with zero policies, which is AD-7's deny mechanism. **Both moved to the `private`
  schema in Round 4 (F6), and a third joined them** (`credential_audit`), so the equivalent
  present-day check is that `public` holds exactly one deny-all table, `feature_flags`
- **0** tables carrying `user_id` without a policy that scopes on it

The behavioural pass proves isolation rather than asserting it — every line reads PASS:
cross-tenant project insert blocked, cross-tenant site update invisible, `is_admin`
self-grant blocked by the freeze trigger, `deploys` row forge blocked, vote-as-another-user
blocked, unapproved suggestion image `NULL` through the public view, the 17-setting cap held,
the 6-digit-hex colour rule held, the `credit.*` namespace lock held.

**E1's exit criterion — "RLS verified on every table the schema story creates" — now has a
runnable artifact instead of a sentence.**

---

## 9. Versions, read rather than recalled

npm registry, 2026-08-19: `next` 16.3.1 · `@supabase/supabase-js` 2.112.3 · `gscan` 6.4.2 ·
`jsdom` 30.0.1 · `handlebars` 4.7.9 · `stylelint-plugin-use-baseline` 1.4.5 ·
`browserslist-config-baseline` 0.5.0 · `eslint-plugin-compat` 7.0.2 · `size-limit` 13.0.3 ·
`web-features` 3.35.0 · `resend` 6.20.0 · `dodopayments` 2.47.0 · `zod` 4.4.3.

`TryGhost/Ghost` `ghost/core/package.json` at `main` (6.58.1-rc.0) declares **`"gscan":
"6.4.2"`** — so FR-J6's pin at 6.4.2 satisfies "at or above the newest bundled by any
supported target" as a read fact rather than a hope.

Vercel Functions limits, `vercel.com/docs/functions/limitations` (page dated 2026-07-01): Pro
duration default 300 s, maximum 800 s GA, 1800 s in beta; memory default 2 GB / 1 vCPU,
maximum 4 GB / 2 vCPU; function bundle 250 MB uncompressed; **request and response body
capped at 4.5 MB**.

Supabase Vault: `pgsodium` is pending deprecation, but Vault's interface (`vault.secrets`,
`decrypted_secrets`) is explicitly unchanged and its internals migrate off `pgsodium`.
FR-C3's posture holds. Standing watch item, not a blocker.

---

## 10. A leak this review found in its own schema, and a Postgres trap

The first draft put FR-M3's unapproved-image gate in a view and left the base table readable.
Probed on PostgreSQL 17.11, `anon` read the unapproved `image_path` straight off
`public.suggestions`, going around the view entirely. A view is not an access control when the
table underneath it is still granted.

The intuitive fix is also wrong, and silently:

    revoke select (image_path) on public.suggestions from anon;   -- NO-OP

**A column-level `REVOKE` does nothing while a table-level `GRANT` stands.** The probe still
returned `img/secret.png`. The correct form revokes the table grant and grants the allowed
column list back:

    revoke select on public.suggestions from anon, authenticated;
    grant  select (id, user_id, category, title, body, status, vote_count,
                   created_at, image_approved) on public.suggestions to anon, authenticated;

After which `select image_path from public.suggestions` as `anon` raises
`ERROR: permission denied for table suggestions`, and the `SECURITY DEFINER`
`suggestions_public` view — the only path to the column — serves it gated.

Two consequences landed in the schema. The gate is now two mechanisms, not one. And FR-M4's
moderation stopped being an RLS policy: an admin policy would have had to re-open the very
column the gate closes, and status, merge, hide and image approval are all facts the server
asserts, which AD-8 already routes through a service-role server route.

`RLS-TEST.sql` now asserts the leak is closed. Every line reads PASS.

---

## 11. The FR-J17 quality gate, measured because AD-11 had omitted it

The reconciliation review pointed out that AD-11's headroom — the number that retires §7.1's compile
split — was computed without the one compile stage the PRD makes mandatory. Measured rather than
estimated, on the same stress-fixture theme:

| | |
| --- | --- |
| `.hbs` files parsed | 79 |
| elements walked | 569 |
| links / images / headings checked | 40 / 2 / 72 |
| CSS declarations parsed | 4,610 |
| **wall time** | **697 ms** |
| peak RSS | 265 MB (inside the render stage's own 289 MB) |

The proxy runs the gate's actual shape — parse every emitted `.hbs` with the Handlebars still in it,
walk it for inline handlers, link accessible names, `alt` presence and heading order, and parse
every declaration in `screen.css` and `cards.css`. It does not run axe-core or the contrast pass,
both of which are per-render rather than per-file and are already budgeted inside the NFR-6(a)
matrix. **AD-11's conclusion survives at ~140× headroom instead of ~250×**, which is the point of
measuring rather than asserting: the number moved and the decision did not.

*(Story 7.8, 2026-10-09 — the real gate, on the same fixture: `tools/stress/build.js` now runs `qualityGate` and
`leftovers` (`@inflozo/theme-compiler/gate`, through its `compile.js` adapter) where this proxy ran, and prints the stage's
wall time. Three runs on the host (Node 24.18.1, 4 cores): **114, 115 and 119 ms** for the gate and the leak assertions
together, over the fixture's sections (the run prints their count), with 0 errors and 0 warnings once the fixture's card picture link was given a
never-empty `alt` (the gate's own first finding — `alt=""` on a picture-only link, NFR-5's case). The 697 ms above is the
proxy's — `Handlebars.precompile` plus a JSDOM walk — and stays the record of what was measured then; the real gate reads
each page once through parse5 and never parses Handlebars. On the compiled pilot theme `check-snapshots` prints the gate's
time on every run (tens of milliseconds on the host; 56 ms and 19 ms on two runs). The figure is printed by each run, never stored as a budget.)*

---

## 12. Four version rows that were recalled, not read

The version-lens reviewer checked the Stack table's own claim — *"every version above was read from
the live npm registry or the vendor's docs"* — and found four rows where that was false. Re-checked
here directly against `registry.npmjs.org`:

| Row | Stated | Actual `latest` |
| --- | --- | --- |
| TypeScript | 5.x | **7.0.2** |
| pnpm | 10.x | **11.22.0** |
| Node.js | 22 LTS | **24.x** is Vercel's default and the active LTS |
| React | "19.x, bundled with Next 16" | **19.2.8**, and a **peerDependency**, not bundled |

All four are corrected in the Stack table, and the failure is recorded rather than quietly fixed.
This is the exact failure mode the project's standing rule names — a recalled fact stated with the
confidence of a read one — reproduced inside the document that restates the rule. It is worth more
as a recorded near-miss than as a silent edit.

Two platform facts were also wrong and are load-bearing, both confirmed here against the vendor:

1. **`middleware.ts` is deprecated in Next 16**, renamed to **`proxy.ts`**, which runs on the Node.js
   runtime; `middleware.ts` survives only for Edge use cases and will be removed
   (`nextjs.org/blog/next-16`). A session-aware CSP is a Node-runtime concern, so the spine had
   committed to both the deprecated file and the wrong runtime.
2. **A Vercel environment variable cannot be changed without a redeploy** — env-var changes apply
   only to new deployments. The spine had put the passkey feature flag behind an env var *for the
   express purpose of* disabling it without a redeploy (FR-A2). Flags are now rows in
   `feature_flags`, read server-side per request.

Verified and unchanged: every other Stack row matches npm `latest`; all of AD-11 and AD-13's Vercel
limits; `browserslist-config-baseline@0.5.0` at the `2026-08-18` pin resolving to exactly Chrome/Edge
121, Firefox 122, Safari/iOS 17.2; `GS100` at `error` level inherited from `v4.js` into v5 and v6;
`GS051-CUSTOM-FONTS` exactly as quoted; Ghost `main` declaring both `gscan 6.4.2` and
`handlebars 4.7.9`, so AD-5's execution basis is Ghost's real runtime.

One further correction: **`size-limit` has no engine of its own** and measures nothing without a
preset — `@size-limit/file` is required — and its default metric is **brotli**, which is what NFR-2's
40 KB budget therefore means. *(Corrected 2026-09-28, Story 5.24a, DW-140: NFR-2 now names its metric and base —
40,960 bytes, gzip level 9 — and `tools/check-baseline.mjs` runs `size-limit` with `gzip: true`. The measurement above
stands: brotli is still the tool's default.)* And the WebAuthn surface landed in `@supabase/auth-js` **2.75.0**, not
2.105.0, so the PRD's floor is a safe over-pin rather than a capability boundary.


---

## 13. Two gscan majors, not one gscan twice · behind AD-34 · **corrects §2 and §11**

`ghost:5-alpine` → Ghost **5.130.6**, bundling gscan **4.49.7**.
`ghost:6-alpine` → Ghost **6.58.0**, bundling gscan **6.4.2**.
Image digests: `ghost@sha256:a0506f3f…48bdb5` (5-alpine), `ghost@sha256:c917e2a3…a70a3f2` (6-alpine).

    docker exec iz-ghost5 cat /var/lib/ghost/versions/*/node_modules/gscan/package.json | grep version

### 13a. The same theme, three verdicts

The theme is the probe theme (a `page.hbs` with no `@page.show_title_and_feature_image` guard, and
one `{{#get}}` using `limit="all"`), chosen because it discriminates. Verdicts as reported by the
Admin theme-upload endpoint on each real Ghost, against the local checkers:

| checker | errors | warnings |
| --- | --- | --- |
| gscan 6.4.2 at `checkVersion: 'v5'` — **what the gate used to run** | **0** | 1 |
| **real Ghost 5.130.6** (gscan 4.49.7) | **1** | 0 |
| gscan 4.49.7 at `checkVersion: 'v5'` — **what the gate runs now** | **1** | 0 |
| gscan 6.4.2 at `checkVersion: 'v6'` | 0 | 2 |
| **real Ghost 6.58.0** (gscan 6.4.2) | 0 | 2 |

The corrected pairing reproduces both real Ghosts exactly — error counts **and** rule codes
(`GS110-NO-MISSING-PAGE-BUILDER-USAGE` on 5.x; that plus `GS090-NO-LIMIT-ALL-IN-GET-HELPER` on 6.x).
The spike theme scores **0 errors / 0 warnings under both checkers**, so nothing regressed.

### 13b. Where the two v5 specs actually differ

    261 rules in gscan 4.49.7's v5 spec; 259 in gscan 6.4.2's.

| rule | 4.49.7 | 6.4.2 |
| --- | --- | --- |
| `GS110-NO-MISSING-PAGE-BUILDER-USAGE` | **error** | warning |
| `GS110-NO-UNKNOWN-PAGE-BUILDER-USAGE` | **error** | warning |
| `GS050-CSS-KGVIDTHUMB` · `-KGVIDTHUMBPL` · `-KGVIDTI` | warning | **absent** |
| `GS005-NO-INLINE-DYNAMIC-PARTIAL` | absent | error |

*Read in source 2026-10-08 (Story 7.3's review), `tools/stress/node_modules/gscan4/lib/specs/v5.js`: of the two GS110 rules, `-NO-UNKNOWN-PAGE-BUILDER-USAGE` is `fatal: true` on 4.49.7 and `-NO-MISSING-` is not — so VERIFY-AT-BUILD item 10's "reported but activated" is the MISSING case alone, and the compiler refuses any `@page` property but the switch (`checkPageData`).*

`GS100` and `GS051-CUSTOM-FONTS` exist in **both** with identical regexes; the `config.custom` cap is
**20** in both and the allowed types (`select|boolean|color|image|text`) are unchanged. **AD-17 and
AD-18 therefore survive the version split unchanged** — only the GS110 pair and the three GS050
video rules moved.

### 13c. Cost — the split does not buy a second gscan's worth of time

Five runs each on the spike theme, medians (the first call of each process is module load and is
excluded as cold):

| checker | median |
| --- | --- |
| gscan 4.49.7 (Ghost 5 verdict) | **27.9 ms** |
| gscan 6.4.2 (Ghost 6 verdict) | **29.6 ms** |
| both | **57.5 ms** |

**Scope limit, stated because it matters:** this is the two-section spike theme, **not** AD-11's
40-section stress fixture — which Round 1 established is not checked in anywhere in the repo and
which Round 1 decision 10 is still open against. §2's `217 + 88 = 305 ms` was measured on that
fixture and is **not** comparable to the numbers above. What these numbers do establish is that
running two gscan *majors* costs about the same per pass as running one twice, so the split is not a
new budget risk. **The authoritative re-measure against AD-11 waits on decision 10's rebuilt fixture.**

### 13d. A33 Koenig card treatments, quantified under both checkers

`card_assets.exclude` restores gscan's rules for each excluded card (§7). Measured on the spike theme:

| excluded | gscan 4.49.7 (Ghost 5) | gscan 6.4.2 (Ghost 6) |
| --- | --- | --- |
| none (`card_assets: true`) | 0 | 0 |
| one — `callout` | **12** | **12** |
| six — `callout, button, header, product, toggle, video` | **53** | **50** |

**A33 is six designs.** So the category's full styling obligation is **53 classes on Ghost 5 and 50
on Ghost 6**, and the **3-warning delta is exactly** `GS050-CSS-KGVIDTHUMB`, `-KGVIDTHUMBPL` and
`-KGVIDTI` — the video-thumbnail rules that exist only in 4.49.7 and that the previous gate could
never see. This lands on **E7** and **E10's A33 category gate** simultaneously: designing a Koenig
card means styling every class gscan checks for it, on **both** majors, or FR-J6's 0/0 target breaks
on Ghost 5 only — the harder failure to notice.

---

## 14. AD-11 re-measured on the rebuilt stress fixture · Round 3 · **corrects §2 and §11**

Round 1 decision 10 is closed. The fixture is checked in at `tools/stress/` and this is its
measurement. §2's numbers were taken on a fixture that was never committed and that Round 1
established was ~7.4x too light per section; these replace them.

    cd tools/stress && npm install && node build.js && node gate.js theme

**Fixture shape.** Eight annotated-HTML archetypes sized from `sections-inventory.md` — header with
a nav repeat, split hero with a stat row and a trust rail, post feed with a **nested** tag repeat,
tiers with a benefit sub-repeat, gallery, member-aware CTA band, article body with a related-posts
repeat, footer with three nav repeats. **Mean 39.1 elements and 21.0 directives per section**
against the spike's toy hero at **5 elements and 3 directives**. 70 renders over 7 templates
(`custom-stress` 40, six others 5 each), 197 files, 10.20 MB uncompressed / 10.09 MB zipped, with
80 hashed renditions and 8 woff2 subsets generated as incompressible seeded bytes.

The pipeline it runs is the one **as decided**, not the one the spike ships: AD-5 numeric entities,
AD-4's splice-after-serialization, R2-5's substitute-last-over-the-file-tree, R2-7's unforgeable
token and R1 decision 7's nested repeats.

### 14a. The budget

| stage | §2 claimed | host · node 22 · 4 cores | **node 24 · 2 GB · 1 vCPU** | node 24 · musl · 1 vCPU |
| --- | --- | --- | --- | --- |
| render + serialize (70) | 770 ms | 1046 ms | **1422 ms** | 1768 ms |
| per section | 11.0 ms | 14.9 ms | **20.3 ms** | 25.3 ms |
| assemble | 14 ms | 38 ms | **42 ms** | 78 ms |
| substitute user text | *(not measured)* | 8 ms | **16 ms** | 9 ms |
| FR-J17 quality gate | 700 ms | 984 ms | **1554 ms** | 1738 ms |
| zip | 222 ms | 240 ms | **260 ms** | 264 ms |
| gscan 4.49.7 + 6.4.2 | 305 ms | 493 ms | **641 ms** | 816 ms |
| **total** | **~2.0 s** | **~2.8 s** | **~3.9 s** | **~4.7 s** |
| peak RSS | 289 MB | 454 MB | **486 MB** | 456 MB |

**AD-11's decision survives; its headroom does not.** Against `maxDuration: 300` and
`memory: 2048` the worst measured case is **~4.7 s and 486 MB** — **~64x duration** and **~4.2x
memory**, where AD-11 states ~140x and ~7x. §7.1's gscan-boundary split still does not trigger and
is still not built. The same caveat §2 carries applies unchanged: the fixture reads no Storage bytes
and subsets no fonts, so the real function pays more than this.

*(Story 7.8, 2026-10-09: the FR-J17 row above is the PROXY's; the real gate, `qualityGate` with `leftovers`, measured
114–119 ms on the same fixture on the host — §11's dated note. The table is the record of what ran in Round 3.)*

**`substitute user text` is a stage §2 never had.** R2-5 made it one, and it is cheap only if it is
a single regex pass — the first implementation looped one replace per marker over every file and
cost **289 ms**, 36x the corrected 8 ms.

### 14b. Three defects that only appear once the decided pipeline is actually run

None of these is visible on a two-section fixture, which is why two rounds did not see them.

1. **Token resolution must run in REVERSE insertion order.** Repeats are processed deepest-first
   (R1 decision 7), so an inner repeat's tokens are inserted *before* the outer replacement that
   carries them into the string. Forward order — what `spike-compiler/compile.js` does — substitutes
   the inner tokens before they exist, and **ten `partials/*.hbs` shipped raw `\u0001N\u0002` tokens**.
2. **User-text substitution must be one regex pass, never a loop of per-marker replaces.** A loop
   re-scans its own output: a user who types the marker shape for slot 0 inside the text of slot 3
   gets that shape written into the file *after* slot 0 was processed, and it ships raw. Escaping
   cannot save this, because the marker is not made of escapable characters.
3. **The escaper must strip the marker delimiters.** R1 decision 6 calls for "a marker shape escaped
   user text can never contain" — true only if the escaper removes it. Two files shipped delimiters
   straight through until the escaper dropped C0 controls.

### 14c. The two-checker verdict, on a real fixture

    Ghost 5.x  via gscan 4.49.7 (v5)  ->  ERRORS 0  WARNINGS 0
    Ghost 6.x  via gscan 6.4.2 (v6)   ->  ERRORS 0  WARNINGS 0

§13c's scope limit is lifted: the pair costs **493–816 ms** on the 197-file theme rather than the
57.5 ms measured on the two-section spike, and the split is still not a budget risk.

**`GS050-CSS-KGWF` is an ERROR on both majors even under `card_assets: true`** — a theme that never
styles `.kg-width-wide` and `.kg-width-full` scores 1 error on 4.49.7 *and* 6.4.2. It is not in
§13d's exclusion arithmetic, because it fires without any exclusion at all. E6 and E7 both need it.

**gscan does catch an unresolvable partial reference** — `{{> "sections/index/does-not-exist"}}`
scores `GS005-TPL-ERR`, an error on both majors. It does **not** catch an orphan partial, which is
AD-34's assertion and remains so.

### 14d. AD-14 determinism across environments

The 197-file tree is **byte-identical** — `sha256 b442dfa9f6bf23af…` over `find … | sort | xargs
sha256sum` under `LC_ALL=C` — across four environments: host (node 22.23.2, ext4, 4 cores), and
containers at node 22 glibc, **node 24 glibc** and **node 24 musl/alpine**, each 2 GB / 1 vCPU on
overlayfs. Two libc implementations, two Node majors, two filesystems, two CPU allocations.

**Residual CLOSED 2026-08-20 — three physically separate machines, one digest.** The same 197-file
tree, byte-identical, built on this workstation and on **two DigitalOcean droplets in Frankfurt**
(`DO-Regular` vCPUs, kernel 6.8.0-124, Node 22.23.2, different hardware and a different datacentre
from the reference machine and from each other):

    workstation          b442dfa9f6bf23afa16d7ce5717924a7bdfa60ebd6ed95c5cf45dcb9dab79ace   197 files
    droplet 178.128…187  b442dfa9f6bf23afa16d7ce5717924a7bdfa60ebd6ed95c5cf45dcb9dab79ace   197 files
    droplet 164.92…18    b442dfa9f6bf23afa16d7ce5717924a7bdfa60ebd6ed95c5cf45dcb9dab79ace   197 files

Together with §14d's earlier four environments that is **seven** — two libc implementations, two Node
majors, three filesystems, three CPU allocations and three physical machines. **AD-14 holds.**

**What remains untested, and it is now the only thing:** a **non-x86 architecture**. All three
machines are `x86_64`. An arm64 runner would exercise the one axis nothing here touches — and since
Vercel and most CI now offer arm, it is worth folding into the NFR-6(a) container image rather than
left as a note.

### 14e. AD-5 end-to-end on a full theme

The fixture plants five hostile strings in user text, including `C:\{{@site.title}}` — the case that
defeats every backslash rule (§3). Compiled with Handlebars 4.7.9 against a context binding
`site.title` and `title`: **zero live evaluations, zero parse failures**, and the browser's own
parser decodes every one back to the exact characters the user typed. `grep` finds no live `{{title}}`,
`{{@site.title}}` or `{{#if @member}}` anywhere in the emitted tree.

---

## 15. Executed against two real Ghosts · closes eleven §7.6 items · Round 3, real infra

First runtime evidence in this project's history. Every prior Ghost claim came from source
reading, gscan specs, or containers. `research-ghost-binding-contexts.md` §1179 states the gap
plainly: *"Nothing was executed at runtime … No Ghost 5 or Ghost 6 instance was booted to
observe actual rendering."* These are those instances.

**Targets** (§4's T3 and T1), both Ghost-CLI production installs — nginx, MySQL 8.0.46, systemd,
Let's Encrypt, Ubuntu 24.04.4, Node 22.23.2, 1 GB + 2 GB swap:

| | host | ghost | gscan | nql |
| --- | --- | --- | --- | --- |
| **T3** | `ghost5.inflozo.com` | **5.130.6** | **4.49.7** | **0.12.7** (nql-lang 0.6.3) |
| **T1** | `ghost6.inflozo.com` | **6.58.0** | **6.4.2** | **0.13.4** (nql-lang 0.7.0) |

Both bundle exactly the gscan pair §13 measured, so these verdicts are comparable to Round 2's.
Fixtures are identical on both boxes: 32 posts (12+12+8), 8 featured, 8 without a feature image,
6 tags all above the 3-post floor, 3 authors at 11/11/10, 57 members.
Harness: `tools/probe/` — `provision-ghost.sh`, `seed-ghost.py`, `run-verify-13.py`, `run-verify-all.py`.

### 15a. Item 13 — the four docs-vs-code conflicts, at runtime. **Identical on both majors; the code wins every time.**

**Conflict 1 — `@even`/`@odd` parity. The docs are wrong.** This is the one that blocks E9.

    ROW|index=0|number=1|even=false|odd=true |first=true |last=false
    ROW|index=1|number=2|even=true |odd=false|first=false|last=false
    ROW|index=2|number=3|even=false|odd=true |first=false|last=false
    ROW|index=3|number=4|even=true |odd=false|first=false|last=true

Parity tracks the **1-based `@number`**, not the 0-based `@index` — so **the first item is `odd`**.
`docs.ghost.org/themes/helpers/functional/foreach` says "`@even` — true if the `@index` is even",
which would make the first item even. A library authored against the docs zebra-stripes backwards
in every alternating design, and nothing but a human eye on a real site would catch it.

**Conflict 2 — helpers in error templates are permitted.** Inside a real 404, `error-404.hbs` ran
`{{statusCode}}`, `{{message}}`, `{{meta_title}}`, `{{@site.title}}`, `{{t}}`, `{{img_url}}` and a
live `{{#get}}` that returned rows. The docs' prohibition is a robustness recommendation, not a
constraint. *(The non-404 `error.hbs` path is still unexercised — triggering a genuine 5xx on a
healthy Ghost needs a deliberately broken template. Recorded as still open rather than covered.)*

**Conflict 3 — `@config` carries more than `posts_per_page`.** `@config.image_sizes.m.width` → `800`,
traversable. `posts_per_page` echoed the theme's own `7` rather than a platform default, which is
what proves the theme's config is being read.

**Conflict 4 — nested partial directories resolve.** `{{> "deep/nested/thing"}}` rendered from
`partials/deep/nested/thing.hbs`, three levels down.

### 15b. Item 11 — the paywall override point. **CONFIRMED, and it has a condition nobody knew about.**

`partials/content-cta.hbs` **does** replace Ghost's default `gh-post-upgrade-cta` at the
`{{content}}` cutoff, on both majors. The register calls refutation here "the highest-cost in the
list after 14(a)"; it did not happen.

**But the override only takes effect if the theme also references that partial explicitly from a
template.** Reproduced 2/2 each way, on both majors:

| theme contains | CTA rendered from |
| --- | --- |
| `partials/content-cta.hbs` alone | **Ghost's core default** |
| the same partial **plus** `{{> "content-cta"}}` in a template | **the theme's partial** |

Ghost registers `partialsDir: [core helperTemplates, theme partials]` and
`templates.execute('content-cta')` reads `handlebars.partials['content-cta']`, so the theme's copy
should always win — and without an explicit reference it does not. Dropping the partial in and
expecting it to work is the natural thing a theme author does, and it silently fails.
**Library rule for E7 and A32: the compiler emits an explicit `{{> "content-cta"}}` reference
whenever it emits the partial.** Not a convention — a compile assertion.

> **Corrected 2026-10-06 — Story 7.3, read in source; its T1 run is §72.** The table above holds;
> its explanation and the library rule do not. Ghost registers the theme's `partials/` only when
> gscan's `partials` list is non-empty (`theme-engine/active.js`, 6.58.0 :47 and :75-77), and gscan
> fills that list with the partials invoked from non-partial templates
> (`checks/005-template-compile.js:120`, `checks/120-no-unknown-globals.js:122`, both gscans);
> express-hbs then reads the theme's directory after Ghost's, so the theme's copy wins
> (`lib/hbs.js:150-194`, `:328-330`). The control theme here invoked no partial at all, and the
> explicit `{{> "content-cta"}}` merely made the list non-empty. **Any partial invoked from a
> template does the same**, and in an Inflozo theme every placed section is one. The explicit
> reference is therefore **not** emitted: in a rendered position it prints the paywall a second time,
> and with `{{{html}}}` the free text too, as this probe's `post.hbs` did. The compile asserts
> instead that a theme carrying `partials/content-cta.hbs` invokes a partial from a file outside
> `partials/` (FR-I1). §72's paywall rows are the positive (a marker partial, one other partial
> invoked, no `content-cta` invocation) and its control (no partial invoked: Ghost's own
> `gh-post-upgrade-cta`).
> *(The rule above is left as written, per the standing rule that a dated finding is not rewritten
> to match a later one.)*

### 15c. Item 15 — what a theme may style inside `{{comments}}`. **Almost nothing.** Blocks E10's A28.

`{{comments}}` emits **exactly one element** and no DOM of its own:

    <script defer src="https://cdn.jsdelivr.net/ghost/comments-ui@~1.6/umd/comments-ui.min.js"
      data-ghost-comments="…" data-api="…" data-key="…" data-count="true" data-post-id="…"
      data-color-scheme="auto" data-avatar-saturation="60" data-accent-color="#FF1A75"
      data-comments-enabled="all" data-publication="Ghost6" crossorigin="anonymous"></script>

Three consequences, all binding on A28's ten designs:

1. **The thread is not server-rendered and not reachable by theme CSS.** A28 is confined to the
   chrome *around* the thread, exactly as AD-23's entry anticipated — now with evidence.
2. **It is third-party JavaScript from `cdn.jsdelivr.net`.** Any CSP a generated theme carries must
   allow that origin or the comments silently never appear, and it sits outside NFR-2's JS budget
   while still being on the page.
3. **It carries its own `data-color-scheme="auto"` and `data-accent-color` from Ghost's settings** —
   *not* from the Style Pack. So a dark-mode canvas and a live comment thread can disagree, and
   FR-D7's mode handling cannot reach it. That belongs on §1.2's carve-out list.

*(Dated note, Story 7.11, 2026-10-14 — read in source at its Create, not executed on a page.)* Consequence 3's
"FR-D7's mode handling cannot reach it" is narrower than written. Ghost's `{{comments}}` honours only a lowercase
`mode="dark"` or `"light"` and writes anything else, or nothing, as `auto` (`core/frontend/helpers/comments.js:26-29`,
both majors), and comments-ui's `auto` — 1.6.445 for Ghost 6 (`~1.6`) and 1.2.6 for Ghost 5 (`~1.2`),
`umd/comments-ui.min.js` — reads the **computed text colour of the script's own parent** and draws dark below 5:1
against white. So the thread follows the page's resolved mode at load — the owner's pin, the device, a dark band —
with no `mode=` written, which is why every theme ships `{{comments}}` bare (FR-Q5, AD-30, R-34). Two limits: it
re-reads only when that parent's `class` or `style` changes, so a mode switched mid-visit leaves it stale until reload
(DW-356, Story 10.93's), and it parses the colour as `rgb()`, so the box's parent must compute its colour as `rgb()`
(`docs/section-authoring.md`). It paints no ground of its own, and its accent is still Ghost's (R-22).

### 15d. Item 12 — API pagination. **The majors genuinely differ.**

| request | Ghost 5.130.6 | Ghost 6.58.0 |
| --- | --- | --- |
| `?limit=all` | echoes `all` | **echoes `100`** |
| `?limit=200` | echoes `200` | **echoes `100`** |

Ghost 6 caps server-side at 100 and silently rewrites the request; Ghost 5 applies no cap.
FR-H2's Count ceiling of 100 and its ban on `limit="all"` are both confirmed correct — and the
Ghost 5 half is confirmed *permissive*, so a design that over-fetches is invisible on 5.x and
capped on 6.x. The gate catches it either way: `GS090-NO-LIMIT-ALL-IN-GET-HELPER` and
`GS090-NO-LIMIT-OVER-100-IN-GET-HELPER` fired on the v6 spec and were absent from v5, independently
re-confirming VERIFY 33.

### 15e. Item 14c — the Template dropdown's label transform. **Closed.**

| filename | label Ghost derives | offered for |
| --- | --- | --- |
| `custom-member-home.hbs` | **`Member Home`** | `["page", "post"]` |
| `custom-two-word.hbs` | **`Two Word`** | `["page", "post"]` |

Strip `custom-`, split on hyphens, Title-Case each word, join with spaces. Identical on both majors.
§7.4's live filename-and-label preview can now show the true label. **Also newly recorded:** custom
templates are offered for **posts as well as pages**, which FR-I1's page-binding flow assumed was
pages only.

### 15f. Item 18 — `{{total_members}}`. **The PRD's rule is wrong below 51.**

Executed at two counts on both majors:

| members | renders |
| --- | --- |
| 45 | **`45`** — exact, no rounding, **no `+`** |
| 57 | **`50+`** |

`prd.md` says the value is "a string, always, since Ghost rounds it down and appends `+`". Read from
`core/frontend/utils/member-count.js`, the brackets are: **≤ 50 exact**; 51–100 round to 10;
101–1,000 to 50; 1,001–10,000 to 100; 10,001–100,000 to 1,000; above that `humanNumber` lowercased.
Every Inflozo user starts under 51, so **the common case is the one the PRD gets wrong** — a design
that hard-codes an "N+" shape is wrong for essentially every new site.

**And the two majors compute the total differently:**

| | Ghost 5 | Ghost 6 |
| --- | --- | --- |
| `total` | `free + paid + comped` | `free + paid + comped + **gift**` |
| at ≤ 50 | returns a raw **number** | returns a comma-formatted **string** |

A site with gift subscriptions reports a different member count on the two majors. `md5sum` of that
file differs between the boxes — checking rather than assuming "same helper, same behaviour" is what
surfaced it.

### 15g. Item 20 — the NQL build Ghost resolves. **Neither major runs what FR-I2 was proved against.**

`prd.md` records FR-I2's two normative rules as "proved against `@tryghost/nql@0.13.x`, not against
Ghost's resolved build." Resolved builds:

- **Ghost 5.130.6 → nql 0.12.7** (nql-lang 0.6.3)
- **Ghost 6.58.0 → nql 0.13.4** (nql-lang 0.7.0)

So the proof covers Ghost 6 and **never covered Ghost 5**, which NFR-7 supports publicly and T3
tests permanently. This is AD-34's pattern for the third time — the version a major *bundles*
differing from the version a claim was proved against, after gscan and `member-count.js`.

**Executed at runtime, both majors, identical results — no defect reproduced:**

    NQL|relative_date  filter="published_at:>=now-30d"                 -> 1 row
    NQL|nested_parens  filter="(tag:craft+featured:true),(tag:systems)" -> 5 rows
    NQL|inner_group    filter="tag:craft+(featured:true,featured:false)"-> 5 rows

Both relative dates and nested parentheses work on 0.12.7 and 0.13.4. FR-I2's rules hold on both —
but they now hold on *observed* grounds rather than on a version that neither major runs.

*Dated note, 2026-10-02 (Story 5.24e, read in the npm tarballs' lockfiles; the figures above are left as recorded).* The
Content API's `filter` does not reach Ghost 5's direct pin. It is parsed by the model plugin `@tryghost/bookshelf-filter`
0.5.23, which pins `@tryghost/nql` **0.12.6** (`yarn.lock:7769-7777`, `:8291-8298`); Ghost's own 0.12.7
(`package.json:110`) serves core's direct requires — the URL generator, content gating and the rest. Both resolve
**nql-lang 0.6.3** (`yarn.lock:8284`), the parser that reads a filter, so nothing above changes. Ghost 6.58.0's plugin,
`bookshelf-filter` 2.3.7, resolves the same 0.13.4 over nql-lang 0.7.0 (`pnpm-lock.yaml:6413-6417`, `:6836-6840`). §62
executed a search filter on exactly these parsers.

### 15h. Items 2, 3, 9, 21 — closed in passing

- **Item 2 · `hostSettings` is ABSENT on self-hosted**, both majors. `GET /admin/config/` returns
  `clientExtensions, database, emailAnalytics, … , version` and no `hostSettings` key at all, so
  FR-C2's probe must treat **absence** as "not Ghost(Pro)" rather than reading a flag. The
  Ghost(Pro) half stays blocked behind the Starter trial, deliberately.
- **Item 3 · the host's theme-upload ceiling is 1 GB, not 50 MB.** Ghost-CLI writes two different
  values, and the operative one is on the SSL vhost every real deploy uses:
  `ghost<N>.inflozo.com.conf → client_max_body_size 50m` but
  `ghost<N>.inflozo.com-ssl.conf → client_max_body_size 1g`. ~100× headroom over the 10.09 MB stress
  theme. This is the answer for a Ghost-CLI self-hosted box only; Ghost(Pro) will differ.
- **Item 9 · the Owner's Staff Access Token DOES lift `GET /themes/`**, both majors — and the
  integration token does not, with **different rejections per major: 501 on Ghost 5, 403 on Ghost 6.**
  AD-24's mapping table must fold both into one Inflozo code, or the same cause produces "server
  does not support this" on 5.x and "no permission" on 6.x. Confirmation is worth more than the
  register expected: FR-J10's uniqueness no longer rests on `project_site_bindings` alone, and
  FR-J13's snapshot and FR-J16's drift check both gain a working primary path.
- **Item 21 · all three announcement settings are readable** through the Admin API with the staff
  token — `announcement_content`, `announcement_visibility` (a JSON string, `"[\"visitors\"]"`),
  `announcement_background`. FR-C4's seed is executable as designed.

### 15i. Method note — creating authors without invitations

Ghost's `/users/` endpoint cannot create staff, only invite them, which needs working email. **The
Universal Import endpoint can:** `POST /db/` with a `users` payload creates staff users directly, no
invitation and no acceptance, landing as `status=locked` with the role given. Plus-addressing
(`umngkmr+priya@gmail.com`) satisfies the `users_email_unique` index from one real inbox. This
unblocks A21 and A12 #9 fixtures far earlier than assumed.

### 15j. One `error.hbs` serves every error, and gscan is not advisory at upload

**The error-template hierarchy, read from `core/frontend/services/rendering/templates.js:23-34`:**

```js
getErrorTemplateHierarchy(statusCode)  ->  ['error-' + code, 'error-' + code[0] + 'xx', 'error']
```

So `error.hbs` is Ghost's own final fallback for **every** status. A theme needs no
`error-404.hbs` and no per-status variants unless it wants them.

**Executed on both majors with a single `error.hbs` and no other error template:**

| trigger | status | `error.hbs` rendered |
| --- | --- | --- |
| missing route | **404** | yes |
| a partial missing at render time | **400** | yes |

Helpers work in both cases and on both majors — `{{statusCode}}`, `{{message}}`, `{{meta_title}}`,
`{{@site.title}}`, `{{t}}`, `{{img_url}}` and a live `{{#get}}` returning rows. This closes the half
of item 13's conflict 2 that §15a left open: the docs' "error templates shouldn't use any theme
helpers" is a recommendation on **every** error path, not only on `error-404.hbs`.

**Note the status:** a render failure surfaces as **400, not 500** — Ghost classifies it as an
`IncorrectUsageError`. `{{statusCode}}` therefore carries `400` and `{{message}}` carries the
underlying template error verbatim: `[custom-boom.hbs] The partial boom could not be found`.
**That message is shown to visitors**, so an emitted theme must never rely on a partial it does not
ship — the failure is public, not silent. AD-34's orphan-partial assertion covers the reverse case;
this is the one it does not.

**And a correction to a Round 2 reading.** §13a records that Ghost 5 "activates the theme anyway"
despite a gscan error, and that is true for `GS110`. It is **not** true in general. A theme carrying
`GS005-TPL-ERR` was **rejected at upload**, on both majors:

    HTTP 422  type=ThemeValidationError
    message : Theme "inflozo-probe-all" is not compatible or contains errors.
      error : GS005-TPL-ERR — Templates must contain valid Handlebars
              ref=custom-boom.hbs  The partial this-partial-does-not-exist could not be found

So gscan errors split into **fatal at upload** and **reported but activated**, and FR-J6 cannot
treat "Ghost accepts it anyway" as a general property. This also answers the hard half of item 10:
a theme that fails Ghost's own gscan is **not** always re-uploadable, so FR-J13's snapshot restore
must assume rejection is possible and surface the 422 detail rather than retrying blindly.

---

## 16. Real hosted Supabase · E1's exit criterion, D6's open probe, and F8 · Round 3

Project `adasbmxypwvnxznzzxwp`, PostgreSQL **17.6**, created with Supabase's **post-2026-05-30**
grant default (`authenticated` holds **no** table privileges in `public`). A second, older project
supplies the pre-cutover half. Reproduction:

    psql "$SUPABASE_DB_URL" -v ON_ERROR_STOP=1 -f SCHEMA.sql -f RLS-TEST.sql

**`PRELUDE.sql` is omitted, and that is not optional.** It is a stand-in for a bare container, and
against a real project its `create or replace function auth.uid()` would **overwrite Supabase's own
implementation with one returning `NULL`** — silently disabling every policy in the schema while the
proof still reported PASS. Read from the live project before anything was applied, the platform's
own function is:

```sql
coalesce(nullif(current_setting('request.jwt.claim.sub', true), ''),
         (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub'))::uuid
```

Its **first branch is the exact setting `RLS-TEST.sql` already sets**, so impersonation is identical
on both targets and the stub was never needed. `RLS-TEST.sql` is now **dual-target rather than
forked** — it tests `has_schema_privilege(current_user, 'auth', 'CREATE')` and installs the
stand-ins only where it owns the schema — because two copies of one proof is the divergence this
project keeps finding.

### 16a. The result

| | container (Round 2) | **hosted (this run)** |
| --- | --- | --- |
| `SCHEMA.sql` | applies clean | **applies clean, `ON_ERROR_STOP`, 0 errors** |
| tables / policies | 30 / 34 | **30 / 34** |
| assertions | 36 PASS | **38 PASS, 0 FAIL, 0 psql errors** |

**Two things confirmed live that were previously only designed.** `auth.users = 2 → entitlements = 2,
profiles = 2`: R1 decision 14's `auth_user_entitlement` trigger fires on the real platform, so
AD-28's "an entitlements row is created at signup" stops being aspirational. And the four buckets of
§12 exist with `public = false`, carrying exactly the three policies the file installs.

### 16b. D6's open probe — answered, and the finding holds

`SCHEMA.sql` §12 printed, during the hosted apply:

    WARNING:  D6 NOT APPLIED: TRUNCATE remains granted on 4 storage grants. The grantor is
              supabase_storage_admin and this role cannot revoke it.

**Hosted `postgres` cannot perform the revoke either.** D6 was written to *attempt and report* rather
than assume, which is the only reason this surfaced as a visible warning instead of a migration that
looks clean and protects nothing. The control that actually holds is the one `RLS-TEST.sql` now
asserts, independently confirmed over HTTP: **`storage` is not a PostgREST-exposed schema** —
`GET /rest/v1/buckets` with the publishable key returns **404**, which also refutes the reachability
half of Round 3's **F3** on the real platform.

### 16c. F8 — CONFIRMED. The only sanitizer in the product is advisory.

Executed with a **real end-user JWT** (publishable key + password grant), never the secret key:

| target | result |
| --- | --- |
| `assets/{own}/evil.svg` | **ACCEPTED — HTTP 200** |
| served back through a signed URL | **`<script>` present: true · `@import` present: true · byte-identical** |
| `assets/{another user}/evil.svg` | denied — *new row violates row-level security policy* |
| `suggestion-images/{own}/evil.svg` | **ACCEPTED — HTTP 200** |
| `deploy-artifacts/{own}/evil.svg` | denied — RLS, no policy |
| `site-snapshots/{own}/evil.svg` | denied — RLS, no policy |

The conventions row says "an uploaded SVG is sanitized with DOMPurify". AD-12 puts that pass **in the
browser**; AD-32 lets the browser write the bucket **directly**. A client that declines to run it
uploads raw bytes and **nothing server-side ever sees the file**. Sanitizer placement is not a
hardening detail — it is the entire property.

**The containment holds, and that bounds the severity.** Folder scoping and the no-policy deny
mechanism both work on real Supabase, so `assets/` is self-XSS on the storage origin rather than a
cross-tenant hole. **`suggestion-images/` is the exception** — FR-M3 approves those onto a public
board, so one user's unsanitized file reaches every visitor. Round 3 decision **D4** already puts
server-side re-sanitization on exactly that bucket; this is the evidence it was the right call
rather than a precaution.

**One unplanned finding, and it needs writing down before E13.** Signing a URL for
`suggestion-images` returns **HTTP 400** while `assets` signs fine: §12 gives that bucket `insert`
and `delete` policies and **no `select` policy**, so the owner can write a file and then cannot read
it back. That is consistent with the design ("write your own; nobody reads directly"), but it means
**the server route that mints the signed URL for the public board must use the service key**, and no
AD says so. E13 builds that reader over this.

---

## 17. Vercel Fluid, executed · closes R1 decision 11 · **AD-11's memory headroom is wrong**

Round 1 finding 5 — *"Vercel Fluid shares one instance across concurrent invocations; `memory: 2048`
is the INSTANCE budget"* — was **read from Vercel's docs and never executed**. R1 decision 11 said to
measure it during E0. This is that measurement, on a real Pro project (`inflozo-probe`, `iad1`).

Probe: a Node function holding a module-scope instance id, an invocation counter, a live concurrency
counter and an optional retained allocation. Two invocations reporting the same id ran in the same
instance — that is the whole experiment. Runtime **Node v24.18.1**, matching the Stack table's pin.
`AWS_LAMBDA_FUNCTION_MEMORY_SIZE` is unset, so Fluid is not classic Lambda.

### 17a. Both halves of Round 1's claim, judged separately

**Half one — "shares one instance across concurrent invocations": TRUE, but not as stated.**

| burst | distinct instances | max co-located on one |
| --- | --- | --- |
| 5 concurrent | **4** | 2 |
| 20 concurrent | **13** | 4 |
| 40 concurrent (300 MB each) | **40** | 1 |

Fluid **does** co-locate — up to **4** concurrent invocations on one instance were observed. But it
also **scales out**, and under a 40-way burst it gave every invocation its own instance. So the
pessimistic reading Round 1's wording invites — *all* concurrency landing on one instance — does not
happen. Co-location is real, bounded, and load-dependent.

**Half two — "`memory: 2048` is the INSTANCE budget": CONFIRMED, decisively.**

Sequential invocations, each allocating 250 MB and **retaining** it at module scope, all landing on
one warm instance:

    invocation #2   RSS   608 MB
    invocation #3   RSS   859 MB
    invocation #4   RSS  1109 MB
    invocation #5   RSS  1359 MB
    invocation #6   RSS  1610 MB
    invocation #7   RSS  1860 MB
    invocation #8   HTTP 500  — killed, between 1860 MB and ~2110 MB

Memory accumulates across invocations on a warm instance, is **not** reclaimed between them, and the
instance dies at the 2 GB line. The platform recovers immediately on a fresh instance (next request:
57 MB, invocation #1), so the failure is one lost request, not a lasting outage.

### 17b. What this does to AD-11 — the headroom is not what §14 says

§14 measures **486 MB peak RSS** for one compile of the 40-section stress fixture, and reads that as
**~4.2× memory headroom** against `memory: 2048`. That number silently assumes one compile per
instance. It is now measured that up to **4 concurrent invocations share one instance's 2 GB**:

    4 concurrent compiles x 486 MB  =  1,944 MB  against a 2,048 MB instance budget  =  95%

**The real headroom against concurrent deploys is roughly 4 compiles, not 4.2x of anything** — and
the fifth co-located compile is an OOM, which §17a shows arrives as an HTTP 500 on a request that
already told the user their deploy started.

This is not hypothetical for this product. Deploys are exactly the bursty path: §4's Definition of
Done runs **30 serialized starter deploys** across T1–T3, FR-J11 permits **10 deploys per hour per
site**, and a Pro user holds **25 projects**. Three or four overlapping compiles is an ordinary
Tuesday, not a stress case.

**What is NOT concluded here:** that AD-11's decision is wrong. `maxDuration: 300` is confirmed as
the real Pro default (`functionDefaultTimeout: 300`, read from the project's own resource config),
Fluid is **on by default** for new projects (`fluid: true`), and §7.1's gscan-boundary split still
buys nothing. What changes is that **memory headroom must be stated per instance under concurrency,
not per compile** — and on that basis the margin is thin enough to need a decision rather than a
footnote.

**Also worth keeping:** memory is retained between invocations on a warm instance unless the code
releases it. AD-1's ban on module-level mutable state in the core is what keeps the compile from
accumulating across invocations — a rule adopted for determinism that turns out to carry a memory
consequence nobody had connected to it.

### 17c. Method note

`peakConcurrentOnThisInstance` in the first probe was a **cumulative** counter and therefore reported
stale peaks from earlier bursts; the co-location figures above are taken from live concurrency and
from RSS, not from that counter. Recorded because the first reading of the 40-way burst looked like
4-way co-location with 300 MB allocations, and it was not.

### 17d. Does 4 GB cost more, and does it buy CPU? Measured.

**It buys no CPU.** Identical CPU-bound work, same code, same region, five runs each:

| memory | median | cores reported |
| --- | --- | --- |
| 2048 MB | **1,992 ms** | 2 |
| 4096 MB | **1,892 ms** | 2 |

~5% apart, inside run-to-run variance, and **both sizes already report 2 cores**. An earlier note in
this session claimed 4 GB brings a second vCPU and would roughly halve compile time; that is **false**
and is corrected here rather than quietly dropped. Node's JavaScript is single-threaded, so a second
core would not have halved it in any case.

**It costs more, and the amount is trivial.** Fluid bills **Active CPU at $0.128/hour — only while
code actually runs, I/O wait is free** — and **Provisioned Memory at $0.0106/GB-hour**
(`vercel.com/docs/functions/usage-and-pricing`, read 2026-08-20). With duration unchanged, only the
memory reservation doubles:

| per compile (~4 s) | 2 GB | 4 GB |
| --- | --- | --- |
| provisioned memory | $0.0000236 | $0.0000471 |
| active CPU | $0.000142 | $0.000142 |
| **total** | **$0.000166** | **$0.000189** |

**+14% of a deploy's compute — about 2 cents per thousand deploys, $2.30 per hundred thousand.**
Against Appendix F's blended **$12.61/month net per Pro customer**, a user deploying ten times a day
pays about **5.7 cents/month** in compile at 4 GB against 5.0 at 2 GB. **No Appendix F break-even
moves**, so G7's 11–15-subscriber cash break-even and the 160–180 payback are unaffected.

---

## 18. The Next 16 CSP, executed · closes R1 decision 5 · deferred through three rounds

NFR-3's per-session CSP and R1 decision 5 — *"two CSP policies: nonce-based on `app.inflozo.com`,
static on `inflozo.com`"* — were carried by Rounds 1, 2 and 3 without ever being run. Round 1
finding 6 stated the hazard: *"Next 16 CSP requires nonce + `strict-dynamic`; nonces force dynamic
rendering"*, which reads as a collision with the marketing site being SSG. This is that test: a real
Next **16.3.1** app, built locally and deployed to Vercel Pro (`iad1`).

**Item 25 confirmed from Next's own source**, not from the blog post it was originally cited to.
`next/dist/lib/constants.js` in 16.3.1 declares **both**:

    MIDDLEWARE_FILENAME = "middleware"      MIDDLEWARE_LOCATION_REGEXP = "(?:src/)?middleware"
    PROXY_FILENAME      = "proxy"           PROXY_LOCATION_REGEXP      = "(?:src/)?proxy"

### 18a. The finding that dissolves the collision

`next build` route manifest, with `proxy.ts` setting a CSP on **every** route:

    ┌ ○ /            <- marketing. STATIC, and it receives a CSP
    ├ ○ /_not-found
    ├ ƒ /editor      <- app. DYNAMIC, because it READS the nonce
    └ ○ /frame       <- STATIC
    ƒ Proxy (Middleware)

**Setting a CSP header in `proxy.ts` does not force dynamic rendering. Reading the nonce does.**
Round 1 finding 6 is correct on both clauses, but the operative distinction is between *emitting* the
header and *consuming* it in the page — and only the second costs prerendering. The marketing site
therefore keeps SSG **and** carries a CSP; it simply carries one without a nonce. R1 decision 5's
split is not a workaround for a collision, it is the shape the framework already wants.

### 18b. Two policies, one deployment — verified on Vercel

| | `/` (marketing branch) | `/editor` (app branch) |
| --- | --- | --- |
| `x-vercel-cache` | **PRERENDER** | MISS |
| `cache-control` | `public, max-age=0, must-revalidate` | `private, no-cache, no-store` |
| `script-src` | `'self'` | `'self' 'nonce-…' 'strict-dynamic'` |
| `connect-src` | *(default-src)* | `'self' https://ghost5… https://ghost6…` |
| `frame-ancestors` | `'self'` | `'self'` |

**`x-vercel-cache: PRERENDER` while serving a CSP** is the whole answer to the SSG question, on the
real platform rather than in a build manifest.

**The nonce is genuinely per-request.** Two consecutive requests to the same deployment:

    nonce="NzFmODdhMTAtNmMxZS00MjY5LTljNjktZjQyMTdlZjY5NTAx"
    nonce="YTUzZTUyM2ItNzNlZC00NGFmLTg0NTItMWJhMTk0NDg5ODlk"

and locally the nonce in the `content-security-policy` header was confirmed to **match the nonce
attribute in the delivered HTML** — the `proxy.ts` → `x-nonce` request header → `headers()` path
works end to end. A nonce that did not match would fail silently: the policy would look correct and
every inline script would be blocked.

**Host routing works from one deployment.** `Host: inflozo.com` returned `x-inflozo-policy:
marketing-static`; `Host: app.inflozo.com` returned `app-nonce`. That is §7.1's "two domains, one
deployment" exercised rather than assumed.

**`frame-ancestors 'self'`** is emitted on the iframe host page, which is what AD-21's same-origin
editing canvas needs and why NFR-3 chose it over `'none'`.

### 18c. What this does NOT prove — stated because the gap is the interesting part

The probe is a minimal app: three routes, one inline script. It establishes the **mechanism** —
two policies, one deployment, per-request nonce, SSG preserved, Node runtime. It does **not**
establish that the real editor runs under `script-src 'self'` with **no `'unsafe-eval'`**. That
claim rests on §7.1's "there is no Handlebars runtime in the browser" and on nothing in the editor
calling `new Function`, and it stays unproven until E5 has a canvas to test. The conventions row
should be read as a requirement on E5, not as a verified property.

---

## 19. Dodo, executed in test mode · closes VERIFY 6 · **FR-L2 refuted, and AD-7 has a hole**

Real Dodo test-mode account, real API, real webhooks delivered to a Vercel receiver that writes into
the **actual `billing_events` table** — deliberately, so FR-L2's schema meets genuine payloads rather
than invented ones. Base URL `https://test.dodopayments.com`.

### 19a. The event catalogue — 47, not 7

Read from the registered endpoint's own `filter_types`:

| group | n | group | n |
| --- | --- | --- | --- |
| `subscription.*` | **11** | `credit.*` | 9 |
| `dispute.*` | 7 | `payout.*` | 5 |
| `payment.*` | 4 | `entitlement_grant.*` | 4 |
| `abandoned_checkout.*` | 2 | `dunning.*` | **2** |
| `refund.*` | 2 | `license_key.*` | 1 |

**All seven events FR-L2 names exist.** The problem is the other forty.

### 19b. ⚠️ `subscription.cancelled` EXISTS. FR-L2 says it does not.

FR-L2 states, as normative text:

> *"There is **no documented `subscription.cancelled`**: cancellation is detected from
> `subscription.updated` plus a direct read of the subscription, never inferred from an event name
> that does not exist."*

Executed — a real subscription cancelled through the API, and Dodo delivered, signature-verified:

    subscription.cancelled   sig_ok=true
    subscription.updated     sig_ok=true

**This is the project's named failure mode, fifth instance:** an unverified claim about an external
platform entering as normative text, with a confident *reason* attached that stops anyone
re-examining it. FR-L2's cancellation path does an extra API read it does not need, and the sentence
asserting why must be struck rather than softened.

### 19c. Three more gaps in FR-L2's state machine

1. **`dunning.started` / `dunning.recovered` exist.** FR-L2 infers the 7-day grace and `pro_past_due`
   from `payment.failed`. Explicit dunning events are a better signal, and `dunning.recovered` maps
   directly onto the `pro_past_due → pro_active` transition currently derived by inference.
2. **Five `subscription.*` events are unhandled:** `expired`, `paused`, `unpaused`, `plan_changed`,
   `update_payment_method`. **`paused`/`unpaused` is the one that matters** — AD-28's resolver has
   `free | pro_active | pro_past_due` and **no state for a paused subscription**, so a paused customer
   resolves to whatever the last event left behind.
3. **`dispute.*` has seven events, FR-L2 uses one.** It moves `pro_active → free` on dispute opened
   and leaves restoration manual (`restored_by`, `restored_reason`). **`dispute.won` exists** and
   could drive that restoration instead of a human.

### 19d. ⚠️ AD-7's server-only tables are unreachable by the service role

The receiver's write was refused with the **secret key**:

    ERROR: permission denied for table billing_events   (42501)
    HINT:  GRANT SELECT, INSERT ON public.billing_events TO service_role;

    billing_events -> service_role:  REFERENCES, TRIGGER, TRUNCATE      <- no SELECT/INSERT

AD-7 says these tables are *"reachable **only by the service role** inside a server route."* On real
Supabase the service role **cannot reach them at all**. `SCHEMA.sql` §11a(7) grants AD-7's tables
"NOTHING", and that "nothing" landed on `service_role` as well as on `anon`/`authenticated`.
**FR-L2's webhook handler cannot store the payload it exists to store**, so the `entitlements` state
machine has no input.

Invisible until now because `PRELUDE.sql` never creates a `service_role`. Note RLS was never the
obstacle — `service_role` carries `bypassrls = true`; the missing **table grant** was. Same shape as
Round 1's "a view is not access control while the table grant stands", arriving from the other side.
Fix applied to the live project and required in `SCHEMA.sql`:
`grant select, insert on public.billing_events, public.site_credentials to service_role;`

### 19e. A webhook handler that returns 200 on a failed store loses the event forever

The receiver was written to always return 200 so Dodo would not retry indefinitely. Consequence:
when 19d's grant error hit, `payment.succeeded` and `subscription.active` were **acknowledged and
discarded**, and Dodo never redelivered them. Only the later cancellation was captured, after the
grant was fixed.

**Binding on E12:** FR-L2's handler must return a **non-2xx** when it cannot persist, so the
provider retries. Idempotency is what makes that safe, and `billing_events.dodo_event_id` is already
the unique key for it — the design was right and the handler's error path was wrong.

### 19f. Merchant-of-record tax handling, observed

A product priced **1500 USD** with a GB billing address was charged as:

    recurring_pre_tax_amount  1100 GBP        tax  220 GBP        total  1319 GBP
    settlement_amount         1319 GBP        settlement_currency GBP

Dodo converted the currency **and computed 20% UK VAT itself** — 1100 x 0.20 = 220, exactly. That is
FR-L1's "Dodo as merchant of record, taxes handled by Dodo", observed rather than assumed.
**`settlement_amount` equals `total_amount` here, so the API does not expose Dodo's own fee at the
payment level** — item 5's fee schedule is a dashboard/agreement fact, not an API one.

### 19g. No renewal-reminder event exists

Nothing among the 47 matches `remind`, `upcoming` or a pre-renewal notice; the nearest are
`subscription.renewed` (after the fact) and the two `dunning.*` events (after a failure).
**This is suggestive, not conclusive** — an email need not have a webhook. VERIFY item 6's statutory
half still needs a written answer from Dodo support, and if the answer is no, FR-P1 grows a sixth
email that E12 must build.

### 19h. The fee schedule, from one real transaction · VERIFY item 5

Owner-supplied, from the Dodo payment record for the test subscription:

    charged to the customer   £13.19
    VAT (Dodo remits)         £2.20     = exactly 20% of the £10.99 pre-tax -> UK VAT
    Dodo fee                  £1.09
    net to the merchant       £9.90

    fee as % of PRE-TAX revenue   9.92%
    fee as % of gross charged     8.26%
    merchant keeps                90.1% of pre-tax revenue

**Merchant of record confirmed by the owner**, consistent with §19f's observation that Dodo computed
and collected the VAT itself.

**What one data point cannot establish, stated because it is the load-bearing unknown.** A fee of
`rate x amount + fixed` has many solutions through a single observation — £0.20 fixed implies 8.10%,
£0.40 implies 6.28%, £0.60 implies 4.46%. **The fixed component is exactly what makes Appendix F's
60/40 yearly/monthly mix matter**, because a yearly customer pays it once and a monthly customer pays
it twelve times. It is undetermined and a second observation at the annual price would settle it.

### 19i. Appendix F recomputed — the break-even is robust to that uncertainty

Appendix F assumes Pro at **$15/mo or $150/yr**, a **60/40 yearly/monthly** mix, and a blended net of
**$12.61/mo** per Pro customer.

| fee structure | monthly net | yearly net /mo | **blended** |
| --- | --- | --- | --- |
| Appendix F's assumption | — | — | **$12.61** |
| observed 9.92% applied flat to both *(worst case)* | $13.51 | $11.26 | **$12.16** |
| 5.5% + $0.50 | $13.68 | $11.77 | **$12.53** |
| 6.3% + $0.40 | $13.65 | $11.68 | **$12.47** |
| 4.5% + $0.60 | $13.72 | $11.89 | **$12.62** |

Applying the observed rate flat to both plans is the **pessimistic** reading — it charges any fixed
component twelve times over on the annual plan — and even then the blended figure is **$12.16, only
3.6% below** Appendix F's number. Every plausible rate/fixed split lands between **$12.16 and $12.62**.

**Cash break-even moves from 11–15 Pro subscribers to ~11–16.** G7's payback range of 160–180 shifts
by well under one subscriber. **Appendix F stands, and the fee-structure ambiguity does not need
resolving before E12** — it should be settled with a second observation at the annual price when one
naturally occurs, not chased now.

**Recorded as provisional:** one transaction, GBP, credit card, UK VAT, on a USD-priced product that
Dodo currency-converted. A US or EU card, or a same-currency charge, may differ.

---

## 20. VERIFY item 4 — the Supabase passkey API. **Present, and disabled by default.**

§7.6 item 4 asks for "Supabase passkey API status and `supabase-js` ≥ 2.105.0 behaviour". Item 28
established that the WebAuthn surface landed in `@supabase/auth-js` **2.75.0**, well below the PRD's
floor, and explicitly left open "whether the Beta API is *usable*". This closes that.

**The client half is real.** `@supabase/supabase-js@2.112.3` resolves `@supabase/auth-js@2.112.3`,
whose `GoTrueClient` carries a full WebAuthn vocabulary — `webauthn`, `passkey`, `passkeys`,
`credential_options`, `credential_response`, `webauthnAbortService`, `credentialError` — and lists
`'webauthn'` alongside `'totp'` and `'phone'` as an MFA factor type.

**The server half exists and is switched off.** Against the live project, as a signed-in user:

    POST /auth/v1/factors  {"factor_type":"webauthn"}
      -> 422  mfa_webauthn_enroll_not_enabled  "MFA enroll is disabled for WebAuthn"

    POST /auth/v1/factors  {"factor_type":"totp"}          <- the control
      -> 200  factor created, QR returned

    GET /auth/v1/settings  ->  passkeys_enabled: false

The TOTP control matters: the endpoint, the session and the enrolment flow all work, so the 422 is
**WebAuthn specifically being disabled**, not a broken probe. `passkeys_enabled: false` is a
**project setting**, not a missing capability — so this is a switch, not a gap.

**Consequence, and it is the one §7.6 predicted:** FR-A2's `passkeys` feature flag stays off and
magic link remains primary, so nothing else moves. **One thing to add for E2, which the register did
not anticipate:** there are now **two** switches — Inflozo's `feature_flags.passkeys` row *and*
Supabase's project-level `passkeys_enabled`. If they disagree the user is offered a passkey flow the
platform will refuse with a 422. **E2 must read the platform setting, not only its own flag**, or the
flag's whole purpose — turning the feature off without a redeploy — is defeated from the other side.

**Still unexecuted, and honestly so:** a complete enrolment and assertion round trip needs a browser
and a real authenticator. What is established is that the API is present, the client supports it, and
it is off by default — which is what item 4 asked.

---

## 21. Round 4 — attack & performance, executed against the live estate · 2026-08-20

Real end-user JWTs (publishable key + password grant), never the secret key except where the secret
key IS the subject. Two tenants A/B. Every line is a PostgREST/Admin-API call, not reasoning.
Probes: `scratchpad/attack_supabase*.py`, `attack_board.py`, `attack_ghost_accent.py`,
`rls_perf2.sql`, `deploy_timing.py`, `visitor.py` (session scratch; verdict-only, no secrets printed).

### 21a. Public board — self-approval and forgery AT INSERT (F1, HIGH)
`authenticated` holds INSERT on **all** columns of `suggestions` (verified via
`information_schema.role_column_grants`: INSERT covers `image_approved, vote_count, status, hidden,
merged_into, …`). The RLS insert policy checks only `user_id = auth.uid()`. Executed, tenant B:

    POST /rest/v1/suggestions {image_approved:true, vote_count:99999, status:'shipped', image_path:…}
      -> HTTP 201
    (anon) GET /rest/v1/suggestions_public?id=eq.<sid>
      -> {"status":"shipped","vote_count":99999,"image_path":"suggestion-images/<B>/evil.svg"}

The FR-M3 admin approval gate, the vote count and the roadmap status are all client-set at creation.
Chains with §16c/F8 (raw `<script>` SVG lands in `suggestion-images` byte-identical, re-confirmed this
run) → an attacker's unsanitized image reaches every board visitor with no admin in the loop.

### 21b. Owner policy authorizes by the child's own user_id, never the parent (F2, HIGH, systemic)
The uniform AD-6 policy is `user_id = (select auth.uid())` with no parent-ownership check. Tenant A,
against tenant B's project id:

    POST /rest/v1/project_templates {project_id:<B's project>, user_id:<A>, template_key:'home', doc:{}}
      -> HTTP 201   (row created, attached to B's project)
    POST … {project_id:<random uuid>, …}
      -> HTTP 409 code 23503 (foreign_key_violation)

So a client can (a) attach child rows to **another tenant's project** and (b) use the FK error as a
cross-tenant existence oracle. A server route that reads a project's children by `project_id` alone
under `service_role` (bypassrls) ingests the foreign row — cross-tenant compile/theme injection.
Bounded by UUID unguessability of `project_id`.

### 21c. Whole-row INSERT grants defeat the narrowed UPDATE grants (F3, MEDIUM, systemic)
`§11` narrows UPDATE column-by-column; INSERT stays whole-row. Executed:

    POST /rest/v1/assets {bytes:9999999, stored_bytes:1, …}  -> HTTP 201  (meter understated at rest)
    PATCH /rest/v1/assets?id=eq.<id> {stored_bytes:5e8}      -> HTTP 403  (UPDATE correctly locked)

`assets.stored_bytes` (FR-K3 meter → quota evasion), `edit_locks.lock_generation` (arbitrary initial
value) and the F1 columns are all the same class. One fix — column-narrow the INSERT grants, or a
BEFORE INSERT trigger that resets server-asserted columns — closes all of them.

### 21d. edit_locks holder reseated without advancing lock_generation (F4, MEDIUM) — R3 §2.4, still open
    POST  /rest/v1/edit_locks {holder:'device-1', lock_generation:5} -> 201
    PATCH /rest/v1/edit_locks {holder:'device-2-SEIZED'}             -> 200, holder=device-2 at gen STILL 5
    PATCH /rest/v1/edit_locks {lock_generation:1}                    -> 403 (monotonic trigger HELD)
    PATCH /rest/v1/edit_locks {user_id:<B>}                          -> 403 (identity frozen HELD)

AD-15 detects takeover from the generation advancing; a reseated holder at the same generation is a
split-brain the displaced device never notices. R1 d32 deferred the protocol; it is still undecided.

### 21e. Decision B — accent_color is a CSS-injection channel (F5, MEDIUM), both Ghosts
`POST /ghost/api/admin/tags {accent_color:…}`, then read back. Ghost's validation is a loose char
filter, not a CSS validator — it rejects some payloads and passes others:

    '#ff0000; background:url(https://evil.example/track.png)'  -> 422 REJECTED (has space + //. )
    'red;}body{display:none'                                    -> 201 ACCEPTED verbatim
    '#fff" onmouseover="x'                                       -> 201 ACCEPTED verbatim
    'javascript:alert(1)'                                        -> 201 ACCEPTED verbatim
    '#fff;background:url(x)'                                     -> 201 ACCEPTED verbatim
    '#fff;width:100vw'                                           -> 201 ACCEPTED verbatim
    '#f00;/* c */color:red'                                      -> 201 ACCEPTED verbatim
    '#fff;position:fixed;inset:0;background:#000;z-index:99999'  -> 422 REJECTED

Emitted as `style="--tag-accent: {{accent_color}}"`, Ghost HTML-escapes `{{ }}` so `"`/`<` cannot
break the attribute or inject script, and inline styles cannot hold a selector — so the quote and
brace vectors are inert. What survives is **extra CSS declarations on the same tag element**
(layout/defacement/tracking). Actor E (controls the Ghost); blast radius is the customer's visitors.
Ghost's own filter is not a control Inflozo can rely on. Inflozo must strictly parse accent_color
(hex/rgb/hsl only) in ghost-shim before it reaches the custom property.

### 21f. AD-7 tables are on the PostgREST data API (F6, MEDIUM)
    (authenticated) GET /rest/v1/site_credentials -> 403 42501   (HELD)
    (authenticated) GET /rest/v1/billing_events   -> 403 42501   (HELD)
    (secret key)    GET /rest/v1/site_credentials -> 200, rows=1  <-- service_role reads it over REST,
                                                                       no server route involved

AD-7 reads "reachable only by the service role inside a server route". It is reachable by the service
role from anywhere PostgREST is exposed. A leaked secret key dumps every tenant's Vault references
over HTTP. Move `site_credentials`/`billing_events` to a schema outside `PGRST_DB_SCHEMAS`.

### 21g. RLS index coverage (P1, MEDIUM scaling) and the AD-6 wrapper (P2, HELD)
21 of 29 RLS-scoped tables have **no index whose first key is user_id** (only `assets, entitlements,
notifications, passkey_labels, profiles, projects, sites, subscriptions` do). RLS rewrites every
tenant query to `where user_id = uid`; an unfiltered list seq-scans the whole multi-tenant table.

AD-6's wrapper proven on 200k rows (50k for the target tenant), claims set, `set role authenticated`:

    with an index on user_id:  wrapped 11.8ms  |  bare 11.2ms   (both Index Only Scan)
    NO index (seq scan):       wrapped 23.4ms  |  bare 320.9ms   (14x)

Wrapped emits `Index Cond: (user_id = (InitPlan 1).col1)` — auth.uid() computed **once**. Bare inlines
the `coalesce(current_setting(...))` and, on a seq scan, re-evaluates it **per row**. The wrapper is
real insurance, but it only removes the per-row call; it does not remove the seq scan. P1 is the
missing half — index user_id on every RLS table.

### 21h. Performance held
- `screen.css` = **1.36 KB brotli** (raw 42 KB, gzip 2.2 KB) on the 70-section stress theme — far under
  NFR-2's 40 KB. Caveat: the synthetic fixture's CSS is highly repetitive and compresses unusually well.
- **Deploy half, measured**: upload **7.2 s (Ghost 5) / 7.5 s (Ghost 6)**, activate **1.6 s / 1.4 s**,
  gscan **0/0 on upload** both majors, for the 10.09 MB / 70-section theme. With R3's ~3.9 s compile
  that is ~13 s end to end — inside G1's 10 minutes with three orders of magnitude to spare.
- **Visitor page** (Ghost's own active theme): homepage ~59 KB, post ~19 KB, the `{{comments}}`
  cdn.jsdelivr.net script present on posts (§15c). Ghost's portal/search/comments scripts dominate a
  visitor's download and are outside Inflozo's theme and CSP.

### 21i. Regressions re-tested — all HELD
lock_generation monotonic (403) · edit_locks.user_id frozen (403) · assets.stored_bytes UPDATE locked
(403) · site_credentials/billing_events denied to authenticated (403) · cross-tenant project read
scoped (rows=0, Content-Range */0) · count(*) oracle scoped · suggestions_public hides another user's
unapproved image (null) · base suggestions.image_path unreadable by client (403) · A cannot edit/delete
B's suggestion (403) · F8 raw SVG still lands byte-identical, server-only buckets + folder scoping deny
· storage schema not PostgREST-exposed (404, D6 control) · gscan 0/0 on upload both majors.

### 21j. Vault — probed for the first time (5.2 item 4). HELD, and it bounds 21f.
`site_credentials.admin_key_vault_ref` is a UUID into `vault.secrets`. Probed live:

    supabase_vault 0.3.1 present.
    grants on vault.secrets / vault.decrypted_secrets: service_role only (SELECT,DELETE);
      anon/authenticated hold nothing.
    (secret key) GET /rest/v1/decrypted_secrets -> 404   (vault is NOT a PostgREST-exposed schema)
    (secret key) GET /rest/v1/secrets           -> 404

So decryption needs `service_role` **and** a path that is not the REST data API. A leaked **API
secret key** reads `site_credentials` over REST (21f) and gets the opaque `vault_ref` UUIDs, but
**cannot decrypt them** — `decrypted_secrets` is 404 over PostgREST. Actual decryption requires a
direct DB connection (server route via the pooler, or the DB password). This bounds 21f: the leak
yields references, billing PII and full `public` read, not the Ghost admin secrets themselves — real,
but not immediate site-takeover. The AD-10 decrypt chokepoint holds. Watch item: `pgsodium` is being
replaced under `supabase_vault`; re-probe on the vault major bump.

**Re-probed 2026-09-07 (Story 3.1 Dev and Review), through the transaction pooler as `postgres`,
read-only, and by the REST control again:**

    vault.create_secret: FOUR arguments, THREE defaults — (new_secret text, new_name text DEFAULT NULL,
      new_description text DEFAULT '', new_key_id uuid DEFAULT NULL) RETURNS uuid, SECURITY DEFINER,
      owner supabase_admin (supabase_vault 0.3.1). The docs' three-positional shape resolves through
      the defaults; the gate's stand-in in PRELUDE.sql models the four.
    vault.secrets: relrowsecurity f, no policies, owner supabase_admin.
      grants: postgres DELETE,SELECT,REFERENCES,TRUNCATE; service_role DELETE,SELECT; nobody else.
    roles: postgres rolbypassrls t (not superuser); supabase_auth_admin rolbypassrls f and holds no
      grant on vault.secrets — so a trigger deleting a secret on GoTrue's cascade must run as its
      owner (DW-44's `security definer`), and the gate proves that under a probe role with no vault grant.
    private.credential_audit.action is the enum (admin_write, admin_read, vault_decrypt, …);
      `outcome` is free text with no check constraint (DW-53).
    (secret key) GET /rest/v1/decrypted_secrets, /secrets, /site_credentials -> 404 PGRST205, all three;
      /rest/v1/sites -> 200 (positive control). Now a step of tools/probe/run-verify-ghost-admin.py.
    pooler TLS from the app's driver (postgres.js 3.4.9): ssl 'require' connects but does not verify
      the chain (the driver sets rejectUnauthorized false for it); ssl 'verify-full' fails
      SELF_SIGNED_CERT_IN_CHAIN — the pooler's certificate chains to Supabase's own CA (DW-50).
      pg_stat_ssl through the pooler reports the backend leg (ssl f), never the client leg.

### 21k. The compiler as an injection channel — beyond AD-5 (5.2 item 1). Three findings, executed.
Run against the real pipeline (`tools/stress/compile.js`, the decided AD-4/AD-5/R2-5 ordering).
`full()` = renderSection then the R2-5 user-text substitution pass, i.e. what actually ships.

**HELD first, because it bounds the rest.** AD-5's numeric-entity escaping and the AD-4 splice hold
against every user-text vector tried: braces, block helpers and the marker shape all ship inert, and
a user quote inside an attribute is escaped, so no attribute breakout:

    user title = 'Notes on {{@site.title}} and {{#if @member}}x{{/if}}'
      -> live mustache in output: false          (entities, as designed)
    user href  = 'https://ok.example/" onclick="alert(1)'
      -> <a href="https://ok.example/&quot; onclick=&quot;alert(1)">    (escaped, no breakout)
    plain data-bind -> <div>{{html_field}}</div>   zero `{{{`

**F7 (CONFIRMED, HIGH) — a user-supplied URL reaches `href` with no scheme validation.**

    content.link = 'javascript:alert(document.domain)'
    <a data-prop-attr="href:link">  ->  <a href="javascript:alert(document.domain)">x</a>

The Conventions row promises *"every Ghost-sourced value is scheme-validated (`http`/`https` only)
before reaching `href`, `src` or `srcset`"* — but that carve-out names **Ghost-sourced** values and
lives in `ghost-shim`. A **user-typed link** (FR-D/AD-4's `marks[].href`, and any `data-prop-attr`
image/link control) goes through `applyProps`, which HTML-escapes and never checks the scheme.
Escaping is the wrong control for a URL: `javascript:` contains no escapable character. Actor B or a
compromised design; the victim is a **visitor to the customer's deployed site** (actor D). The same
gap covers `data:` and `vbscript:`.

**F8b (CONFIRMED, HIGH, actor C) — helper arguments are unescaped string interpolation.**
`bindExpr` builds Handlebars source by template literal:
`` `{{img_url ${path} size="${arg}"}}` `` — neither `path` nor `arg` is validated. A design file
(`packages/library`, 484 of them, actor C) that writes a crafted `data-bind-attr` breaks straight out
of the mustache into raw theme text:

    data-bind-attr='src:featureImage|img_url:800"}}<script>alert(1)</script>{{"'
      ->  <img src="{{img_url featureImage size="800"}}<script>alert(1)</script>{{""}}">

That is a live `<script>` in the emitted `.hbs`, on every customer site that deploys the design.
AD-5 closes the *user-text* half of this class and nothing closes the *author* half — the same
asymmetry AD-2/D13 already noted for the marker shape, arriving through the binding vocabulary.

**F9 (CONFIRMED, MEDIUM, actor C) — a design may name any attribute, including an event handler.**

    <div data-bind-attr="onload:featureImage">  ->  <div onload="{{featureImage}}">x</div>

`applyProps`/`emitBindings` accept the attribute name verbatim. AD-34's gate asserts "no inline event
handlers" over emitted files, so the gate is the only thing standing between this and a shipped
theme — a single check, on the far side of the pipeline, with no authoring-time check in front of it
(D13's CI lint is still unbuilt). Note the DOM does refuse a quote inside an attribute *name*
(jsdom `InvalidCharacterError`), so the breakout is via the attribute-name whitelist, not via quoting.

**One mechanism closes all three**: a binding vocabulary that is parsed and validated, not
interpolated — attribute names from a fixed allowlist, helper args typed (`size` ∈ enum), and every
URL-bearing attribute scheme-checked in `ghost-shim` for **user** values as well as Ghost values.

### 21l. Actor G — cost and denial of service, computed from measured figures. Mostly HELD.
Inputs are all measured, none assumed: compile 3.9 s / 486 MB peak (§14), upload+activate 8.8 s
(§21h, this round), Fluid Active-CPU $0.128/CPU-hr and $0.0106/GB-hr at 2 cores (§17d), `memory:
4096` (AD-11 after decision A), FR-J11 = 10 deploys/hour/site, a Pro account holds 25 projects.

    one deploy               12.7 s wall  ->  $0.000427
    1 site  at 10/hr          10/hr  = $0.004/hr  = $3.07/month
    25 sites at 10/hr        250/hr  = $0.107/hr  = $76.84/month   <- a Pro account at full abuse
    steady-state concurrency  250/hr x 12.7 s = 0.88 concurrent    <- no co-location pressure

**The compute lever is not material.** A single account deploying flat-out costs the owner ~$77/month
against a $15/month subscription — unpleasant, bounded, and visible in NFR-9's spend alarms long
before it matters. FR-J11 is adequate as a compute control and no per-account concurrency limit is
needed: at 4 GB, eight 486 MB compiles fit an instance and the worst case reaches 0.88 concurrent.

**The storage meter is the real lever, and it is F3's consequence.** FR-K3 meters
`assets.stored_bytes`, which §21c shows the client sets **at INSERT**. The meter can be written as
1 byte per asset while the object bytes land in Storage for real, so the Free 100 MB / Pro 5 GB caps
bound nothing — the true limit is Supabase's own storage bill. Closing F3 closes this too; it is one
finding with two consequences, not two findings.

### 21m. AD-10 / P8 — the write allowlist is code discipline, not a credential boundary (F10). Executed.
P8 permits Inflozo **four** Admin writes: theme upload, theme activate, `routes.yaml` upload, and the
consented announcement-bar clear. That allowlist lives in `apps/web/server/ghost-admin/*`. The
question actor F asks is different: what does the **stored credential** permit if that code is
bypassed — by a server-side bug, an SSRF into the proxy, or a Vault compromise? Executed against both
live Ghosts with the Admin API key Inflozo stores:

    ghost5 (5.130.6)                       ghost6 (6.58.0)
      GET /admin/members/   200, incl. email   200, incl. email     <- subscriber PII
      GET /admin/users/     200                200                  <- staff accounts
      GET /admin/settings/  200 (99 rows)      200 (117 rows)       <- whole site config
      POST /admin/posts/    201 CREATED        201 CREATED          <- arbitrary content write
      GET /admin/themes/    501                403                  (§15h, integration tokens: HELD)

So one Ghost Admin key is **full site control**: read every subscriber's email address, read staff,
and publish content on the customer's site. The four-item allowlist is a good invariant and it holds
*inside Inflozo's own code path*, but it bounds nothing about the credential. Nothing in the spine
states this: AD-10 reads as though the allowlist were the boundary, and the blast radius of the thing
`site_credentials` protects has never been written down. (The Staff Access Token's 400s are its
different auth scheme in this probe, not a narrower scope — §15h already established it is *wider*,
lifting `GET /themes/`.)

**Consequence for the spine:** AD-10 should say plainly that the credential is all-or-nothing, that
Ghost offers no scoped-integration mechanism to reduce it, and that the compensating controls are
therefore the decrypt chokepoint (§21j, holds), key rotation (`admin_key_rotated_at` exists as a
column and no policy uses it), and logging on the proxy (does not exist). This is the single largest
item behind "would you put other people's website credentials behind this?"

### 21n. ⚠️ The RLS harness is advisory, not a gate (F0). Executed — and this is the meta-finding.
`RLS-TEST.sql` is E1's exit criterion and, under AD-26, the gate every future migration relies on.
Its header says *"expect every line to read PASS"*. Counted in the file as shipped:

    raise exception  : 2      (lines 443, 454 — the two storage.buckets checks only)
    raise notice 'FAIL: 36

`\set ON_ERROR_STOP on` aborts on a SQL **ERROR**. A `raise notice` is severity NOTICE, and the
structural sentinels (§262–326) are plain `select … as finding` statements that return rows without
raising. Executed, the exact shapes the file uses:

    $ psql "$DB" -v ON_ERROR_STOP=1 -f fail-shape.sql   # a FAIL notice + a sentinel finding row
    exit code: 0

**So 36 of 38 assertions cannot fail the run.** Any CI keyed on the exit code is green while the
output prints `FAIL:`. This is the finding that explains the others: §21a/b/c/d all describe holes in
a schema whose proof has reported PASS for three rounds. It also means the *regression* half of this
round's mandate — "every closed finding is a regression test now" — is not mechanically true. Two
lines of change per assertion (`notice` → `exception`, and wrapping each sentinel in a `do` block
that raises) converts the whole file from a report into a gate.

### 21o. ⚠️ §19d fixed the instance, not the class — 12 more AD-8 tables are unreachable by the server (F11, CRITICAL for E7/E12)
Round 3's §19d found `billing_events` and `site_credentials` held `REFERENCES, TRIGGER, TRUNCATE` and
no SELECT/INSERT for `service_role`, and granted those two. **Every other AD-8 table still has the
identical signature.** Read from the live project:

    billing_events              INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE   <- fixed in R3
    site_credentials            INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE   <- fixed in R3
    deploys                     REFERENCES,TRIGGER,TRUNCATE
    deploy_jobs                 REFERENCES,TRIGGER,TRUNCATE
    entitlements                REFERENCES,TRIGGER,TRUNCATE
    subscriptions               REFERENCES,TRIGGER,TRUNCATE
    exports                     REFERENCES,TRIGGER,TRUNCATE
    project_site_bindings       REFERENCES,TRIGGER,TRUNCATE
    deployed_template_names     REFERENCES,TRIGGER,TRUNCATE
    asset_usages                REFERENCES,TRIGGER,TRUNCATE
    checkout_consents           REFERENCES,TRIGGER,TRUNCATE
    notifications               REFERENCES,TRIGGER,TRUNCATE
    template_binding_checklist  REFERENCES,TRIGGER,TRUNCATE
    profiles                    REFERENCES,TRIGGER,TRUNCATE

AD-8 says these tables *"are written by server routes under the service role"*. None of them can be.
The first deploy, the first entitlement write, the first notification and FR-I6's checklist all fail
with `42501` the moment E7/E12 run — the same failure §19d hit, in twelve more places. This is a
build-stopper, not a security hole, and it is the exact pattern the round was warned about: a fix
applied where it was found and not propagated to its siblings. **The durable form is a
`RLS-TEST.sql` assertion that every AD-8 table holds SELECT+INSERT for `service_role`**, not thirteen
more grant lines.

### 21p. AD-9 is 3/4 implemented — `custom_settings` has no freeze trigger (F12, HIGH)
AD-9 names four frozen columns and devotes a sentence to why `frozen_at` must be frozen alongside
`key` ("freezing only `key` left a two-statement bypass: null the stamp, then rename"). The trigger
was never created. Triggers actually present:

    profiles                 profiles_privilege_frozen          <- present
    deployed_template_names  deployed_template_names_frozen     <- present
    projects                 projects_revision_monotonic, projects_slug_frozen  <- present
    custom_settings          custom_settings_cap                <- the CAP only; NO freeze guard

Executed as the table owner (AD-31 requires these to hold against the service role too):

    update custom_settings set key='renamed_key' where …   -> OPEN: renamed despite frozen_at set
    update custom_settings set frozen_at = null where …    -> OPEN: the two-statement bypass, by name
    update profiles set is_admin=true where …              -> HELD (42501)   <- the control

The column-level GRANT still stops a *client*, so this is not remotely exploitable today. What it
breaks is FR-Q2's guarantee against a **server bug**: a renamed `custom_settings.key` erases the site
owner's stored `@custom` value on their live Ghost, silently and unrecoverably.

### 21q. Four more verified structural gaps
**F13 (HIGH) — nothing creates a `profiles` row.** §11b provisions `entitlements` from an
`auth.users` trigger; there is no equivalent for `profiles`, and `auth_user_entitlement` is the only
non-internal trigger on `auth.users`. Live counts after this round's signups:

    auth.users = 6    entitlements = 6    profiles = 2

Four users have no profile. `is_admin`, `autosave_enabled` and `free_editable_project_id` read NULL
for them — and AD-15 makes `autosave_enabled` load-bearing for data loss. §16a read "profiles = 2" as
confirming the design; those two rows were seeded by `RLS-TEST.sql`, not by signup.

**F14 (MEDIUM) — `site_snapshots` is fully client-writable.** `authenticated` holds
`SELECT, INSERT, UPDATE, DELETE` (it sits in §10a's owner list and §11a(1)'s full-CRUD list), while
AD-32 makes the `site-snapshots` *bucket* server-only with no policy at all, because "a snapshot a
client could write defeats FR-J13 entirely". The bucket is governed and the table that points into it
is not, so a client can forge or delete the pointer to its own pre-Inflozo theme backup.

**F15 (MEDIUM) — the board's UPDATE path has the same hole as its INSERT path.** `authenticated`
holds whole-row UPDATE on `suggestions` (`image_approved, status, vote_count, hidden, merged_into…`),
and `suggestions_author_update` permits it while `status = 'open'`. So §21a's self-approval works by
UPDATE as well as by INSERT — one fix must cover both verbs.

**F16 (LOW) — `sync_vote_count` fires on `INSERT DELETE` only.** A client that UPDATEs its own
`suggestion_votes.suggestion_id` from S1 to S2 desyncs the denormalized `vote_count` on both rows;
the public board reads that column.

### 21r. Pass 4 — red team and pre-mortem. The finding about the findings.
Both methods converge on the same structural verdict, and it is not any single hole.

**Red team's chain, built only from executed findings:** sign up → post to the public board with
`image_approved: true` (§21a, HTTP 201, no admin) → the image is a raw SVG because the only sanitizer
is client-side and was skipped (§16c) → it renders to every board visitor including the founder, on
`app.inflozo.com` → same origin, so the session token is readable, with the `javascript:` href gap
(§21k) as a second route through the editor iframe → the founder is `is_admin`.
**Blue's rebuttal is fair** — the last step needs a script-execution sink the editor does not yet
have, and `script-src 'self'` is specified. **Red's counter stands**: §18c states plainly that the
canvas half of that CSP is a *requirement on E5, not a measured property*. The control that stops the
chain is the one control never tested.

**Pre-mortem, 2028, 500 customers.** The headline is not stolen cards or defaced sites — it is
*"site builder leaked 40,000 newsletter subscriber emails"*, and it is news because the victims never
heard of Inflozo. 500 customers × ~80 subscribers sit behind one all-or-nothing Ghost Admin key
(§21m). Time exploitable: **since the schema was written, ~26 months.** Time to detection: until a
customer asked why their subscribers were getting spam — there is no audit log on the Admin proxy, no
log on Vault decryption, no alert on anomalous `site_credentials` reads. **Detection was external.**

**Which of the 62 decisions enabled it: none.** Every one was individually sound. R1 d13 correctly
narrowed UPDATE and nobody asked about INSERT. §19d correctly granted two tables and nobody asked
about the other twelve. AD-6 correctly gave every policy one shape, and that shape authorizes the
child rather than the parent. **The failure mode is fifteen good decisions each closing the instance
in front of it, in a project whose own stated rule is to prefer the mechanism that closes the class.**
The round-4 prompt named that pattern and counted five prior occurrences; this round found six more.

**Prevention, ranked by what would actually have changed the outcome:**
1. **A harness that fails** (§21n). Two of the six structural findings would have surfaced in Round 1.
2. **An audit log on the credential paths.** Would not have prevented the breach; would have cut 26
   months of dwell to days. **Only logging detects — everything else on this list only prevents.**
3. **A written blast-radius statement in AD-10**, so the consent screen can tell the truth (§21m).
4. **AD-36** — a named invariant for untrusted-value-into-interpreting-sink, so the next instance is
   recognised as a member of a class rather than found by a fourth stress test.
5. **Class-closing assertions rather than fixes** — every finding becomes an assertion over *all*
   tables, never a grant line for one.

The pre-mortem's question for the owner: *what would have to be true to find this in month 2 rather
than month 26?* Exactly one item on that list answers it. The architecture has 35 invariants and not
one of them is about knowing that something happened.

---

## 22. Round 4 decisions APPLIED, and proved · 2026-08-20

The owner took 14 of 17 recommendations and deviated on three (F16 → remove-and-re-add, S1 → test
first, H2 → re-measure on real designs), plus two directions: **F4's takeover is allowed with a
"you were taken over and lost these changes" message to the displaced device**, and **S2's story
must also design a per-account budget**. Everything below is executed, not asserted.

### 22a. Two breaks found while applying, both pre-existing
**`SCHEMA.sql` had not applied to a bare container since Round 3.** §19d's fix added
`grant ... to service_role` and `PRELUDE.sql` never created that role:

    psql:/s.sql:858: ERROR:  role "service_role" does not exist

The hosted path kept working because Supabase provides the role, so the break was invisible to the
run everyone was doing. `PRELUDE.sql` now creates it `bypassrls`, matching the platform — which is
also what makes the new AD-7/AD-8 service-role assertions mean the same thing on both targets.

**`PRELUDE.sql` did not model `storage.buckets`' real default.** Round 3 §16b established that the
platform ships it **RLS on, zero policies**; the stand-in shipped it with RLS off, so RLS-TEST's
`storage.buckets` assertion — one of only two that could ever abort — failed on **every** container
run. Fixed in the stand-in rather than weakened in the test.

### 22b. F0 — the harness is a gate now, and that is proved by mutation
36 `raise notice 'FAIL` → `raise exception`; the structural sentinels, which returned findings as
**rows**, are wrapped in blocks that raise. Then every fix was reverted one at a time against a
freshly built database, and the gate had to catch it:

    revert F1  (grant update (image_approved))         -> exit 3   FAIL (F3): suggestions.image_approved
    revert F2  (drop the parent-ownership policy)      -> exit 3   FAIL (F2): project_templates
    revert F3  (grant insert (stored_bytes) on assets) -> exit 3   FAIL (F3): assets.stored_bytes
    revert F11 (revoke insert on deploys)              -> exit 3   FAIL (F11): deploys
    revert F12 (drop custom_settings_key_frozen)       -> exit 3   FAIL: missing guard trigger(s)
    revert F13 (drop auth_user_profile)                -> exit 3   FAIL: missing guard trigger(s)
    revert F4  (drop edit_locks_takeover_advances)     -> exit 3   FAIL: missing guard trigger(s)
    revert P1  (drop deploys_user_id_idx)              -> exit 3   FAIL (P1): deploys
    revert F16 (grant update on suggestion_votes)      -> exit 3   FAIL (F16): a vote was moved
    unmutated control                                  -> exit 0

**9 of 9 caught.** Clean run on a brand-new container: **67 assertions, 0 failures, exit 0**, 45
policies over 28 tables — up from 38 assertions that could not fail.

### 22c. Writing the assertions found four more instances of the same class
This is the argument for class assertions over per-table fixes, and it happened while the work ran.
The F3 catalogue check went red on its first execution against tables nobody had flagged:

    FAIL (F3): sites.deploy_rate_limit_exempt (INSERT), sites.capability (INSERT),
               projects.revision (INSERT), custom_settings.frozen_at (INSERT)

§11 had revoked UPDATE on all three and named the writable columns, and §11a granted **whole-row
INSERT** beside it — so everything §11 forbade was available one verb over. Round 4's attack pass
found this class on `suggestions`, `assets` and `edit_locks`; the assertion found the other four for
free. INSERT is now column-narrowed on all seven.

Two further self-corrections worth recording, because both were the gate working on its author:
`role_table_grants` lists **table-level grants only**, so the first reachability assertion called
`suggestions` unreachable the moment F1 moved it to column-level grants — fixed by using
`has_any_column_privilege`. And building `'public.'||tablename` inside a qual let the planner
evaluate the privilege test **before** the schema filter, failing on `public.pg_statistic`; passing
the OID removes the possibility.

### 22d. AD-36 implemented and proved — `tools/stress/test-ad36.js`, 10 checks
All four vectors are inert and every legitimate case still works:

    ok  javascript: in a user link is neutralised
    ok  data:, vbscript:, case, control-char and whitespace evasions all neutralised
    ok  ordinary and relative links are untouched
    ok  a crafted helper argument is refused at compile time
    ok  quote-in-arg, brace-in-path and unknown-helper are all refused
    ok  the legitimate binding vocabulary is unchanged
    ok  event handlers, style and formaction are not bindable
    ok  legitimate attribute bindings still emit
    ok  AD-5 still holds — user braces ship as entities, never as a mustache
    ok  AD-4 still holds — a quote in a user value cannot break the attribute

**The first draft of the path grammar was wrong and the fixture caught it**: it refused
`@site.logo`, because it had been written against dotted identifiers rather than against
Handlebars' actual vocabulary. A grammar that rejects the language it parses is a broken parser, not
a strict one — the "legitimate case still works" half of each check is what caught it, and that is
why it is part of the invariant rather than a courtesy.

### 22e. The hardened compiler still ships
Nothing regressed on the real pipeline or the real Ghosts:

    70 sections over 7 templates, 197 files, 10.20 MB   (render 983 ms, gate 900 ms, total 2.16 s)
    gscan 4.49.7 (v5): 0 errors 0 warnings  ·  gscan 6.4.2 (v6): 0 errors 0 warnings
    AD-14 determinism: two builds byte-identical (aede7be372ed0950)
    live upload+activate: ghost5 5.95 s + 1.53 s · ghost6 5.60 s + 2.40 s, 0/0 on upload both

### 22f. What was applied, by decision
| | Decision | Mechanism | Proof |
|---|---|---|---|
| F0 | make the harness fail | 36 notices → exceptions; sentinels raise | 9/9 mutation test |
| F11 | fix twelve + assert the class | `service_role` CRUD loop + catalogue assertion | revert `deploys` → caught |
| F1 | lock create **and** edit; sanitize on approval | column-narrowed INSERT+UPDATE on `suggestions` | 3 behavioural regressions |
| F10 | write the radius down, log every use | AD-10 rewritten; `private.credential_audit` | table + deny assertion |
| AD36 | one rule, one shared check | `AD-36` + `compile.js` + `test-ad36.js` | 10 checks |
| F2 | parent-ownership on the shared rule | `owns_project()` + restrictive policy loop | cross-tenant insert now 42501 |
| F13 | signup provisions the profile | `provision_profile()` + trigger | 6 users → 6 profiles |
| F3 | lock create like edit, everywhere | INSERT narrowed on 7 tables | catalogue assertion, both verbs |
| F6 | move off the data API | `private` schema | assertion: not in `public` |
| F12 | add the missing guard | `guard_custom_setting_freeze()` | rename + null both 42501 |
| F4 | decide the protocol *(owner: allow, then notify)* | `guard_lock_takeover()` | reseat blocked, real takeover works |
| F14 | backup record read-only | `site_snapshots` → AD-8 select-only | grant assertion |
| P1 | index now, assert for new tables | 19 indexes + catalogue assertion | revert one → caught |
| F16 | remove-and-re-add *(owner deviation)* | UPDATE grant removed | move now 42501 |
| S1 | test with a staff login first *(deferred)* | register item 34 | — |
| S2 | note on the story + per-account budget *(owner)* | register item 35 | — |
| H2 | re-measure on real designs *(deferred)* | register item 36 | — |

---

## 23. Round 4 follow-through · 2026-08-20

### 23a. E0(a) closed — the canvas emitter exists and the two renderers are proven to agree
§7.3 rests the product on canvas and shipped theme agreeing **by construction**, justified by "the
same code ran". The rebuilt pipeline had only the theme emitter, so that was a promise nothing could
falsify. `renderCanvas` now shares `applyProps`, `safeUrl`, `bindExpr`'s grammar and
`assertBindableAttr` with the theme path — **the `users` parameter is the only difference between
them** (a `UserText` on the theme, `null` on the canvas).

`tools/stress/test-renderer-agreement.js` — 8 checks, comparing the two **node by node**:

    ok  a static section agrees exactly
    ok  AD-3 control attributes survive identically on both emitters
    ok  a Ghost-bound repeat agrees, structure for structure
    ok  no directive attribute survives on either emitter
    ok  the two intended differences are present: foreach-vs-rows, mustache-vs-value
    ok  AD-4/AD-5 — the canvas decodes and the theme ships inert, from one serializer
    ok  AD-36 — the URL scheme check runs on both emitters, not just the theme
    ok  FR-H8 — an empty media binding hides the element on both, by each emitter's own mechanism

The comparison is over **structure** — tag tree, classes, attribute names — because those three are
what a design's stylesheet selects on, and it is deliberately blind to the two things that must
differ. Those two are asserted **positively** as well, so nobody "fixes" them into agreement.

**The test caught a flaw in itself first, and it is worth recording.** The theme legitimately emits
`src="{{img_url feature_image size="800"}}"` — valid Handlebars that gscan passes 0/0, but **not**
valid HTML, so a raw parse read the inner `size="800"` as a stray attribute and reported a
disagreement that did not exist. Inline mustaches are collapsed before the structural compare.

Both defects `build-sequence.md` names are now fixed in the live pipeline: the FR-H8 guard (§22, and
it was silent content loss) and the date helper, which **now honours its format argument** — written
from UTC getters, since AD-1 bans `Intl` and `toLocale*` for reading the machine rather than the
argument. `spike-compiler/` is **retired**, not repaired (`RETIRED.md`): it is a second copy of the
pipeline missing six rounds of decisions, it does not run, and its one unique asset was `renderCanvas`.

### 23b. Supabase now blocks DELETE on storage tables — and not TRUNCATE
Found by the reset script failing:

    ERROR: 42501: Direct deletion from storage tables is not allowed. Use the Storage API instead.
    CONTEXT: PL/pgSQL function storage.protect_delete()

Two new triggers, `protect_buckets_delete` and `protect_objects_delete`, refuse a direct SQL DELETE
**even to `postgres`**. That is the platform enforcing AD-32's own rule — a row delete orphans the
bytes — and it is welcome. Re-tested what it does *not* cover:

    trigger coverage:  protect_buckets_delete  DELETE
                       protect_objects_delete  DELETE          <- DELETE only
    grants still held: anon TRUNCATE, authenticated TRUNCATE   <- unchanged
    as authenticated:  truncate storage.objects   -> SUCCEEDED

**So the platform now guards the recoverable verb and leaves the destructive one open.** D6 is
unchanged: the control that holds is that `storage` is not PostgREST-exposed, which `RLS-TEST.sql`
asserts. Second time this item has moved under us — re-check after any storage-api upgrade.

### 23c. FR-P1's sixth email, decided and built into the schema
Owner decision: send our own renewal reminder at **30 days (annual) / 7 days (monthly)**, and leave
Dodo's ~2-day reminder **on** — they fire at different moments, so they complement rather than
duplicate. `public.renewal_reminders` carries the send record and **its primary key
`(user_id, period_end)` is the never-send-twice rule**, expressed as a database fact rather than as
something the cron must remember. Keyed on the renewal being announced rather than the send time, so
a renewal date that moves earns a fresh reminder. AD-33's closed cron set gains its **seventh**, with
E12 as its owner, and the schema still applies clean: **67 assertions, 0 failures, exit 0**.

**The consequence of owning it is stated in the AD rather than discovered later:** a silent failure
of that job now means nobody is warned at all, so it belongs on the NFR-9 alerting path.

> **Amended 2026-09-04 — ruling R-89, the monthly leg is withdrawn.** Asked at step 6 whether the
> reminder should cover monthly subscriptions as well as annual, the owner ruled **"Only annually"**.
> The **30-day annual** reminder above stands unchanged; the **7-day monthly** one is not built.
> The reason is FR-P2: twelve reminders a year to a monthly subscriber is a nudge campaign whatever
> it is called, and the statutory basis — California's ARL, the EU/UK rules — attaches to the annual
> term, not to a monthly card charge people already expect. **Nothing else in §23c moves:**
> `renewal_reminders`, its `(user_id, period_end)` primary key, AD-33's seventh cron and its E12
> ownership are all unchanged, and the decision to leave Dodo's ~2-day reminder on is unchanged too.
> *(The line above is left as written, per the standing rule that a dated decision is not rewritten
> to match a later one.)*

### 23d. The harness is now pure SQL, and runs on three targets
`RLS-TEST.sql` opened with `\set ON_ERROR_STOP on` and `\pset pager off`. Those are **psql client
directives, not SQL** — the Supabase dashboard SQL editor sends raw SQL to the server, which
rejected the very first line:

    ERROR: 42601: syntax error at or near "\"
    LINE 26: \set ON_ERROR_STOP on

`SCHEMA.sql` and `PRELUDE.sql` were already clean, which is why the schema applied and only the
proof failed. Removed; `ON_ERROR_STOP` belongs on the psql **command line** (`-v ON_ERROR_STOP=1`),
where it serves the two psql targets, and the editor needs no equivalent — it runs the script as one
transaction and an exception aborts it outright. Same contract, different mechanism.

**The file is also self-cleaning now**, because the fix exposed a second problem. Several assertions
are stateful — the FR-Q2 cap inserts 17 settings, the theme-name test claims a binding, the takeover
test advances a generation — so a second run died on a duplicate key, which **reads as "the schema is
broken" when it means "the fixture is still here"**. The editor makes an accidental re-run one click
away. The file now deletes its own four fixture users first, cascading everything they own.

Verified on a clean container:

    psql -f, ON_ERROR_STOP on the command line   exit 0   67 PASS   0 FAIL
    whole file as ONE query string (editor)      exit 0   67 PASS   0 FAIL
    the same, run three times in a row           exit 0   67 PASS   0 FAIL   0 ERROR

And it still bites, in editor mode, with no `ON_ERROR_STOP` anywhere:

    drop trigger auth_user_profile      -> exit 1  ERROR: FAIL: missing guard trigger(s)
    grant update (image_approved) …     -> exit 1  ERROR: FAIL (F3): suggestions.image_approved (UPDATE)

---

## 24. Propagation audit, and the reliability gap · 2026-08-20

### 24a. Every Round 4 finding cross-referenced against the docs. Three gaps found.
Checked mechanically rather than from memory — standing rule 2 ("propagate, never localise") is the
rule this project has broken most often, and an audit done by recollection is how it stays broken.
Each of the 20 finding ids was searched across the spine, the schema and the register.

**17 of 20 had propagated. Three had not, and one of them mattered:**

- **F0 was an orphan in the spine.** The finding — the harness could not fail — lived in
  `MEASUREMENTS.md` and in `RLS-TEST.sql`'s own header, and **nowhere in the architecture**. AD-26 is
  the invariant that owns `supabase/tests/rls.sql`; it required every migration to ship a row there
  and said **nothing about that file having to raise**. So the single most expensive defect this
  project has found was recorded as evidence and not as a rule, and the real repo's harness would
  have been rebuilt with no instruction to make it a gate. **AD-26 now carries it**, with the three
  consequences that bind every future migration: `raise exception` not `raise notice`, catalogue
  queries wrapped in a raising block, and the harness **mutation-tested** rather than trusted.
- **§23a — the renderer-agreement proof was not referenced from AD-1**, whose "the same code ran is
  the proof" sentence is exactly the claim it makes runnable. Added.
- **§23b — the new storage DELETE guard was not in AD-32.** Added, including the part that matters:
  it does **not** cover TRUNCATE.

**Also corrected while auditing**: §8's policy count, which Round 3's decision D8 had already flagged
for re-derivation, still carried a stale figure inside its own correction. It is now not a number at
all — the proof prints the live one, and container and hosted agree at **46 / 29**. Register item 37
is marked **superseded** by 37b rather than left reading OPEN.

### 24b. AD-11's cold-start row — Round 4 asked for it and never filled it
The round-4 prompt's performance table listed *"Cold starts — Fluid instance boot on a real deploy:
how long before the first byte on a cold path?"* and the round did not measure it. Closed now,
against the live probe deployment:

    request 1, after hours idle   1325 ms
    requests 2-7, warm             657 · 598 · 604 · 576 · 632 · 403 ms   (median 601 ms)
    cold-start penalty             ~724 ms

The warm figure is dominated by network RTT to `iad1` from this machine, not by the function. **The
penalty is ~0.7 s and it is immaterial to every budget the product states** — against AD-11's 300 s
compile ceiling it is noise, and against G1's ten minutes it is invisible. Where it is worth
remembering is perceived responsiveness on a user's *first* action after idle, which is a UX note for
E5 rather than a budget concern.

### 24c. ⚠️ The reliability leg is the weak one, and NFR-4 names a gate nobody has run
Security and performance have both been executed hard. **Reliability has not been tested at all.**

NFR-4 reads: *"Supabase Postgres point-in-time recovery (PITR) enabled for user work-product, **with
a restore drill exercised before launch**."* Searched across every measurement file: **zero mentions
of a restore drill, and zero evidence any restore has ever been attempted.** The probe project shows
`wal_level=logical` and `archive_mode=on`, so the machinery is there, but PITR itself is a Supabase
**paid add-on** and whether it is enabled — and at what retention — has never been checked. Appendix F
already carries a `[NOTE FOR PM]` to confirm the retention window matches NFR-4 before launch; that
note and this gate are the same item, and neither has been actioned.

**Three reliability facts that follow from AD-29 and have no evidence behind them:**

1. **No restore has ever been performed.** A backup that has not been restored from is a hypothesis,
   and this project's own standing rule 1 is about exactly that class of belief.
2. **Storage has no PITR at all** — AD-29 states this plainly — and `site-snapshots` holds the one
   artifact that *cannot* be regenerated: a customer's pre-Inflozo theme. There is currently **no
   backup story for it whatsoever**, only a lifecycle rule that deletes it.
3. **No failure path has been executed.** AD-20's partial-success state, AD-24's error envelope and
   §19e's webhook contract all describe what happens when something breaks; not one of them has been
   run against a real failure — a Ghost that 500s mid-upload, a dropped connection, an unreachable
   Supabase.

---

## 25. The reliability round · 2026-08-20 · **NFR-4's restore drill, run for the first time**

Security and performance had both been executed hard. Reliability had never been tested at all.
Three parts: the restore drill NFR-4 names as a launch gate, the storage-backup question AD-29
leaves open, and a set of deliberate failures against a real Ghost.

### 25a. ⚠️ R1 — the obvious backup is silently incomplete, and it looks fine
The first drill ever run found a defect on the first attempt.

    pg_dump --schema=public --schema=private   ->  22.9 s, 131 KB, 32 tables with data
    pg_restore into a virgin target            ->   0.7 s

It **looks** like a complete success: 29 public tables, 3 private tables, every row present —
`profiles` 4, `custom_settings` 17, `sites` 2. Then:

    foreign keys in the live project : 56
    foreign keys after restore       : 43        <-- 13 missing

**All 13 reference `auth.users`.** They failed with *"insert or update violates foreign key
constraint"* because the users are in the `auth` schema, which was not in the dump — so the restored
database contains every project, design and setting **belonging to users who do not exist**. Every
row orphaned, no error at the end of the restore loud enough to notice, and a `pg_restore` exit that
reads as success.

**The fix, verified:** include `--schema=auth`. Our role *can* read it (`postgres`, non-superuser,
`has_table_privilege(auth.users) = true`, 23 auth tables dumped). With it:

    pg_dump --schema=public --schema=private --schema=auth  ->  26.2 s, 218 KB
    pg_restore into a virgin target                          ->   1.1 s, 1 cosmetic error
    foreign keys restored : 56 of 56
    auth.users restored   : 4      profiles: 4      orphaned rows: 0

### 25b. R2 — `--no-privileges` throws away the security model
The conventional cross-account restore flags are `--no-owner --no-privileges`. The second one is
wrong for this schema, and the harness caught it immediately:

    harness against the restored copy  ->  ERROR: permission denied for table sites

`SCHEMA.sql` §11a exists because **this schema grants IN and names every privilege** (R2-1). A dump
that strips privileges restores the tables, the rows and the RLS policies, and drops **every grant** —
so `authenticated` holds nothing and the application is dead. It **fails closed rather than open**,
which is the safe direction and worth stating, but a restore that needs the grants re-applied by hand
is not a restore. Dump with `--no-owner` **only**.

### 25c. R3 — a restore target needs the platform roles created first
Restoring *with* privileges produced **31 `ERROR: role … does not exist`**. Grants naming
`anon`, `authenticated`, `service_role`, `supabase_auth_admin` and others cannot apply to a target
that has never heard of them. Benign, and it means the runbook has an order: **create the roles,
then restore.** `PRELUDE.sql` already does this for the container; the runbook must do it for any
other target.

### 25d. The restore runbook, as proved
    1. create roles: anon, authenticated, service_role, supabase_auth_admin
    2. pg_dump  --schema=public --schema=private --schema=auth --no-owner --format=custom
    3. pg_restore --no-owner            (NOT --no-privileges)
    4. re-create the storage buckets and their policies — storage is NOT in the dump
    5. run RLS-TEST.sql against the restored copy. It is the acceptance test for the restore.

**Step 5 is the point of the whole exercise.** The harness is what turned "the restore succeeded"
into "the restore is missing 13 foreign keys and every grant", and no reading of a `pg_restore` exit
code would have.

**Timings at this scale are meaningless and are recorded so they are not mistaken for a measurement**:
41 rows, dump 26 s (dominated by connection latency, not data), restore 1 s. **This is a
correctness drill, not a capacity one** — re-run it against a realistic volume before launch.

### 25e. What is still NOT tested, stated plainly
**Supabase's own PITR restore has not been exercised and cannot be from here.** `wal_level=logical`,
`archive_mode=on` and `archive_command=/usr/bin/admin-mgr wal-push` — so the physical WAL archiving
machinery *is* running on this project. But triggering a point-in-time restore is a dashboard action
gated on the paid add-on, and no management token exists in the probe environment. **NFR-4's gate is
therefore half-closed:** the logical backup/restore path is now proved end to end; the platform PITR
path is proved to be *running* and never proved to *restore*. That half stays an owner action, and
Appendix F's `[NOTE FOR PM]` about the retention window is the same item.

### 25f. Deliberate failures against a real Ghost — four clean, one not
Every one of these was described by an AD and none had ever been run. Ghost 6.58.0.

| what was done | result | verdict |
|---|---|---|
| upload a corrupt zip | `422 ValidationError` — *"Failed to read zip file"* | clean, typed, site untouched |
| upload a valid zip that is not a theme | `422 ThemeValidationError` | clean, typed, site untouched |
| activate a theme that does not exist | `422 ValidationError` — *"cannot be activated because it was not found"* | clean, typed, site untouched |
| upload a theme with a fatal gscan error (unclosed `{{#foreach}}`) | `422 ThemeValidationError`, **upload refused outright** | confirms §15j — `GS005-TPL-ERR` is fatal at upload |
| **upload the same theme name twice, concurrently** | **`500 InternalServerError` — `EEXIST: file already exists, mkdir '/var/…'`** | **⚠️ see below** |

**⚠️ Ghost has no lock on theme upload, and the failure is a raw 500 with a filesystem path in it.**
Two concurrent uploads of the same theme name: one returned 200, the other returned a **500** whose
message leaks a server directory. Two consequences, and the first is a confirmation rather than a
finding:

1. **AD-19 is load-bearing, and this is what it prevents.** The per-site advisory lock over
   upload-and-activate exists exactly so two deploys cannot interleave a globally stateful operation.
   Until now that was reasoning; this is the failure it stops, executed. FR-J11's rate limit would
   *not* have prevented it — a limit is not a mutex, which is the sentence AD-19 already carries.
2. **AD-24's gscan mapping must handle a raw Ghost 500, and must not pass it through.** The
   verbatim-passthrough fallback is wrong here: the message contains the server's directory layout,
   and "an unexpected error occurred" tells the user nothing actionable. This is a second signature
   for the same treatment §7.6's malformed-`visibility` cascade already gets.

**Nothing broke the site.** After all five failures, both Ghosts served their homepage (HTTP 200,
~59 KB) and their Content API. **No failure left a partially-applied theme**, which is FR-J11's
promise and had never been checked.

---

## 26. FR-J7 rollback retention, built · 2026-08-21

Owner decision: **at most 10 stored versions per project on Pro and 3 on Free, pinned included in
that count**, stated in the UI rather than implied. A version may be **pinned** to survive pruning.

### 26a. The N−1 cap could not live in the database, and the split follows AD-9's shape
The owner's rule is "at most N−1 pinned", so a customer who pins every slot is never left unable to
deploy. **N is plan-dependent**, and AD-28 makes `resolveEntitlement` the *only* thing that decides
plan state — a trigger reading `entitlements` to find the limit would be a second decider, which is
the exact divergence AD-28 exists to prevent.

So the rule splits the way AD-9 already splits its own ("the trigger is the floor under the UI, not a
substitute for it"):

| where | what it enforces | why there |
|---|---|---|
| server route | the plan-specific cap, **N−1** | it is the only place allowed to ask what plan someone is on |
| `guard_pin_leaves_a_slot()` | **at least one version stays unpinned** | plan-independent, so it can live in the database and hold against the service role too (AD-31) |

The floor is the same rule stated without reference to a plan: a project whose every version is
pinned has nowhere to put its next build, and the only ways out are refusing the deploy or silently
unpinning something the customer explicitly asked to keep. Refusing the *pin* is the least bad of
the three, and it is the one the customer can act on.

`deploys.pinned` is **not granted to the client** — `deploys` is select-only under AD-8, so a pin is
set by a server route like every other server-asserted fact.

### 26b. Verified on a clean container
    harness: exit 0, 70 assertions, 0 failures     (was 67 before this change)

    PASS (FR-J7): a version can be pinned while an unpinned slot remains
    PASS (FR-J7): the last unpinned version cannot be pinned (42501)
    PASS (FR-J7): unpinning is always allowed

The third matters as much as the second: **unpinning is unconditional**, or a customer could pin
their way into a state they cannot get out of.

### 26c. Mutation-tested, per AD-26
    drop trigger deploys_pin_leaves_a_slot        -> exit 3  FAIL: missing guard trigger(s)
    grant update (pinned) … to authenticated      -> exit 3  FAIL (F3): deploys.pinned (UPDATE)
    control (unmutated)                           -> exit 0

Both new guards are caught by an assertion written over a **catalogue** rather than over a name —
`pinned` was added to the server-asserted column list and the trigger to the required-guard list, so
neither needed a bespoke check. That is AD-26's "prefer an assertion over a catalogue" paying off on
the first change made after it was written down.

*(Story 7.22, 2026-11-25 — a dated note; the record above is unchanged.)* **The floor is retired and the
reading is settled.** `guard_pin_leaves_a_slot()` and its trigger are dropped by
`20261125120000_pin_version.sql` (pushed first, R-99): it refused pinning a project's ONLY version,
which N−1 allows, and it counted failed and pruned rows as unpinned, so it mostly never fired. FR-J7's
"enforced in the database" and AD-28's "the plan in the server" are both met by
**`pin_version(p_deploy, p_user, p_cap)`**: the route reads N through `plan.ts` and hands it in; the
function takes a per-project advisory lock, counts the project's pinned stored versions and answers
`pinned`, `cap` (at N−1, nothing changed) or `gone`, its update re-checking the pointer so a pin
meeting a prune is kept or gone. The RLS gate's FR-J7 block now holds the lone version pinning (the
floor's false refusal as the control), `cap`, `gone`, unpin, 42501 for `authenticated`, and — since
7.22's Review — that the body takes the project's lock before it counts (deleting the lock turns it
red). Two concurrent pins of the last slot were executed ONCE, with two sessions on a PostgreSQL 17
container at 7.22's Schema (one `pinned`, one `cap`; without the lock, both pinned) — the spec's
Verification is that record; the one-session gate cannot race. 26d's
three items are built by the same story: the History drawer prints both plans' limits, lists stored
versions only, and the prune skips pinned rows with N from `plan.ts`.

### 26d. Still owed to this decision, and it is not a database concern
- **The UI must state the limit** — a history list that silently drops its oldest entry reads as
  complete when it is not (E7/E13).
- **The history must never show a version it cannot restore.** A dead Restore button is worse than a
  short list.
- **The pruning job skips pinned rows** and applies 10/3 through `resolveEntitlement` (E7, AD-33's
  artifact-retention cron).

---

## 27. Second propagation audit · 2026-08-21 · **the class assertions were not class assertions**

The first audit (§24a) asked "does each finding reach an owning document". This one looked in
different directions — restated counts, dangling references, and whether the *assertions themselves*
had kept pace with the schema. The third direction found the real defect.

### 27a. ⚠️ Two "class" assertions had hardcoded their own member lists, and both had already drifted
`RLS-TEST.sql`'s F11 check is the assertion written in Round 4 specifically because §19d had fixed an
instance and left twelve siblings. **It hardcoded its own list of tables** — and by the time this
audit ran, two tables had joined the class it guards and neither was being checked:

    in the AD-8 class (SCHEMA §10b) : … renewal_reminders  site_snapshots
    actually asserted by F11        : … (neither)

`site_snapshots` joined in Round 4 (F14); `renewal_reminders` was added a day later. **A class
assertion that names its members is an instance assertion wearing a class costume** — the exact
defect it exists to catch, occurring inside the assertion itself. The same audit found the function
check had the same shape and had already lost `guard_pin_leaves_a_slot()`.

**Both now derive from the catalogue**, and the derivations are self-evidently true rather than
lists to maintain:

- **F11:** *if the client can read a table but cannot insert into it, the server must be able to
  insert — or no row can ever come into existence.*
- **5d:** *every function in `public` that returns `trigger` must not be executable by a client.*

Proved against a table that **does not exist in the schema at all** — a brand-new AD-8-shaped table
created on the fly was caught immediately, which is the only real test of a derived assertion:

    revoke insert on renewal_reminders from service_role  -> CAUGHT
    revoke insert on site_snapshots    from service_role  -> CAUGHT
    a brand-new client-readable table nobody declared     -> CAUGHT

### 27b. ⚠️ And the function check was testing a proxy, not the property — a hole that pre-dates Round 4
Mutation-testing the de-hardcoded version exposed something worse than drift. The check asked
`proacl is null` — *"has this function never been granted or revoked?"* — as a stand-in for *"can a
client execute it?"*. **Those are not the same question.** An explicit `grant execute … to public`
sets a non-null ACL, so the function becomes world-executable **and the assertion goes quiet**:

    grant execute on function guard_pin_leaves_a_slot() to public   -> MISSED by the old form

This is not a Round 4 regression; the `proacl is null` form dates from R1 d16/R2-11 and has been
green over this hole ever since. It now asks the real question — `has_function_privilege` for `anon`
and `authenticated`, which between them cover a null ACL, an explicit grant to PUBLIC, and a direct
grant to either role. Re-tested:

    grant execute … to public          -> CAUGHT
    grant execute … to authenticated   -> CAUGHT

**The general lesson, and it is worth more than the two fixes:** an assertion that tests a *proxy*
for the property it cares about inherits every gap between the two. Test the property.

### 27c. Restated counts, again
Standing rule 3 says counts are derived, not restated, and three **live** documents still stated one:
the spine's frontmatter ("§7.6's 21 items"), and `build-sequence.md` twice ("37 items"). All three
now describe the register as *the* count rather than quoting a number. The round records
(`STRESS-TEST-R2/R3/R4`, the decision files) also carry old figures and were **left alone
deliberately** — they are dated records of what was true then, and editing them would falsify the
history the project relies on.

Also found: **step 1's prompt was not marked historical** the way step 2's was, and it instructs
against "21 verify-at-build items". Marked.

### 27d. Clean
Dangling file references: none — the ten unresolved names are library files not yet authored, the
future repo's own harness, or files belonging to Supabase and Ghost. Dangling `§` references: none.
Final state: **schema applies clean, 70 assertions, 0 failures.**

### 27e. Completeness pass — the audits' own findings, propagated in full
Both audits' *fixes* were applied when they were found. This pass asked the harder question: were
they propagated **everywhere they belong**, including documents neither audit had opened. Three gaps.

**The second audit's most valuable lesson had no owning rule.** AD-26 carried "prefer an assertion
over a catalogue to an assertion over a name" — written 2026-08-20 and **violated the same day** —
but nothing recorded *why* it had failed, and nothing at all recorded the sharper finding: that an
assertion testing a **proxy** for the property it cares about inherits every gap between the two. The
`proacl is null` form had been green over its hole through **all four rounds**. AD-26 now carries
both as numbered invariants, with the evidence that the softer version of the rule did not hold.

**The plain-English document was materially out of date**, and it is the one a human actually reads.
Written before the backup decision, it still told the reader the storage question was "the open
question, deliberately still open", listed file backups as an open decision, and described uploaded
images as possibly the customer's only copy — which the compile-pipeline finding had since disproved
(a deployed image ships **inside** the theme package, so it also exists on the customer's own Ghost).
All three corrected, plus its check count (67 → 70) and a new row for rollback retention.

**A live count was still restated in three places** (§27c) after standing rule 3 had been cited
against exactly that. Now derived.

**Nothing else moved:** schema applies clean, **70 assertions / 0 failures**, compiler 13 + 8. Every
finding from both audits now resolves to an owning invariant — verified mechanically rather than by
recollection, which is the only reason the first two passes found anything.

---

## 28. Register item 34 / Round 4's S1 — closed by execution · 2026-08-21 · **HELD**

S1 was Round 4's only SUSPECTED security finding: the theme's `<style>` block emits
`--accent: {{@custom.accent_colour}}` and an unquoted `url({{@custom.dark_logo}})`, and unlike an
inline `style` attribute that context **can carry selectors** — so if Ghost accepted loose values in
a custom setting the payload class would be strictly larger than the tag-`accent_color` finding.
The owner chose "test it properly with a staff login, then decide". Done.

**Three probe defects, each of which produced a convincing false result.** Recording all three,
because every one of them looked like an answer:

1. **Round 4 used an integration token.** Ghost refuses those for settings writes — and the *control*
   write of a valid `#1f6feb` was refused **identically**, which is exactly why it was marked
   SUSPECTED rather than held. Correct call at the time.
2. **This round's first attempt passed the staff token raw.** A Staff Access Token is `id:secret` and
   must be minted into a JWT the same way an Admin API key is. Raw → `400 Invalid token`.
3. **Theme settings are not on `/settings/`.** Writes there return **`200` and silently do nothing** —
   every value read back as `None`, *including the control*. They live on
   `/ghost/api/admin/custom_theme_settings/`, whose payload is the whole settings array.

Executed on the right endpoint with a real staff session, against the stress theme's own
`config.custom`, on Ghost 6.58.0:

    #ff0000                                        -> 200, stored          <- control passes
    '#fff; } body{display:none} .x{color:#fff'     -> 422 Validation error
    '#fff;background:url(https://evil.example/…)'  -> 422 Validation error
    'notacolour'                                   -> 422 Validation error

**Ghost validates `color`-typed custom settings strictly. S1 is refuted and the `<style>` block holds.**

**What it does not change.** A tag's `accent_color` is a *different field on a different endpoint*
and is still loose — `red;}body{display:none}`, `#fff;background:url(x)` and `#fff;width:100vw` were
all accepted verbatim on both majors (§21e). AD-36(4) stands: `ghost-shim` parses every bound colour,
and it must, because the value that *is* loose reaches an inline `style` on the customer's live site.
This closes a suspected **escalation**, not the rule.

**The lesson worth keeping, and it is the third time this session:** *a result whose control did not
pass is not a result.* All three defects above were caught by the control failing alongside the
payloads — a 403 for everything, a 400 for everything, a silent null for everything. Without a
control in every probe, each would have been recorded as "Ghost rejects it — held", and the last one
would have been a **false negative on a real security question**.

---

## 29. Ghost Build Room (step 4b) — four claims settled by execution · 2026-08-27

Four probe families from `reconcile-designs.md` §(a) were settled inside the step-4b session rather
than deferred to a spike, because the owner's rulings depended on them. Hosts: **T1**
`ghost6.inflozo.com` (6.58.0) and **T3** `ghost5.inflozo.com` (5.130.6), credentials
`tools/probe/.env`. Rulings and propagation targets: `prds/prd-Inflozo-2026-08-17/reconcile-designs-decisions.md`.

### 29a. Probe family 2 — the members signup endpoint is JSON-only and token-gated. **Refuted the no-JS claim.**

The owner's hypothesis, from `docs.ghost.org/themes/members`, was that a `data-members-form` submits
natively and CSS renders the result — the docs describe `loading` / `success` / `error` classes on the
`<form>` and never mention JavaScript. Tested rather than argued.

    # A  native-form shape, no token
    curl -X POST "$H/members/api/send-magic-link/" \
      -H 'Content-Type: application/x-www-form-urlencoded' \
      --data 'email=probe-a@inflozo.test&emailType=subscribe&honeypot='
    # B  JSON, no token          C  GET /members/api/integrity-token/
    # D  JSON + token            E  urlencoded + token        F  -L, print url_effective

| Sent | Ghost 6.58.0 | Ghost 5.130.6 |
| --- | --- | --- |
| A · form-encoded, no token | `400 BadRequestError` | `400` **"Email is required."** |
| B · JSON, no token | `400 BadRequestError` | `500 EmailError` — *accepted*, SMTP absent |
| C · `GET …/integrity-token/` | `200` + token | `200` + token |
| D · JSON **with** token | `500 EmailError` — *accepted* | `500 EmailError` — *accepted* |
| E · form-encoded **with** token | `400 BadRequestError` | `400` **"Email is required."** |
| F · follow redirects, native shape | no redirect, ends on the API URL | no redirect, ends on the API URL |

**Three independent findings, each fatal alone.**

1. **The endpoint never parses `application/x-www-form-urlencoded`.** Row E proves it with a *valid*
   token, and Ghost 5 says so in words — the body was dropped, so `email` was missing. A native
   `<form>` cannot send JSON. Its own submit can therefore never reach this endpoint on either major.
2. **Ghost 6 additionally requires an `integrityToken`** fetched from a separate GET (B fails, D
   succeeds). A plain form cannot make a request before submitting itself.
3. **There is no redirect back** (row F). Even were a submit accepted, the browser leaves the page and
   renders raw JSON — no page survives for CSS to style.

**Where the documented classes actually come from.** `portal.min.js`
(`cdn.jsdelivr.net/ghost/portal@~2.69`, injected by `{{ghost_head}}`):

    Array.prototype.forEach.call(document.querySelectorAll(`form[data-members-form]`),
      function(t){ let n=t.querySelector(`[data-members-error]`); … t.addEventListener(`submit`,r) })
    … t.classList.remove(`loading`) … t.classList.add(`error`)

Portal attaches the submit listener and applies the classes itself. **The owner's reading of the CSS
mechanism was correct; JavaScript is what puts the class there.** Every designed sent/error state
survives — only the "works without JavaScript" promise was false.

**Recorded as a documentation defect:** `docs.ghost.org/themes/members` states none of this. The
question must not be reopened from that page alone.

### 29b. Probe family 31 — Portal's share page exists on 6.x only, and is unthemeable. **D15 held.**

`portal@~2.69` carries a real page in `getPageFromLinkPath`:

    else if (e === `share`) return { page: `share` }

Destinations present: X, Facebook, LinkedIn, Threads, Bluesky — fixed order, **no Mastodon**.
`portal@~2.51` (served to Ghost 5.130.6) has **no `share` branch**, so `data-portal="share"` falls
through to `{page:'default'}` and a Share button opens the **sign-in** modal on every Ghost 5 site.
Portal renders in a shadow-DOM iframe; theme CSS reaches nothing inside it.

**Consequence:** D15's own site-wide ordered share list stands unchanged — it works on both majors,
carries Mastodon, and can be themed.

*Dated note, 2026-10-16 (Story 7.15's Dev; the facts above are left as recorded).* **"D15 held" is reversed by ruling
R-244** (`reconcile-designs-decisions.md`, Story 7.15's Question 1, option 3): sharing is Ghost's own share panel, and
FR-Q10's Copy link and Email are its fallback where the site's Ghost has none. The facts stand and their consequence
changed. Three readings sharpen them, read in source at Story 7.15's Create and re-read at its Dev from the npm tarballs:
**Portal 2.51.5 opens its *default* page** for `data-portal="share"` and `#/portal/share` — sign-in, sign-up or the account page, by the
visitor's state (`src/App.js:915`, `:927-931`) — and **a bare `#/share` does nothing there**, because its link handling
matches `#/portal` paths only (`:507`, `:1021`); **Ghost 6.58.0's own themes write `href="#/share"`** (Casper's
`post.hbs:60`, Source's `post.hbs:44`); and **Ghost 6.58.0 loads Portal only while members, donations or
recommendations are on** (`core/frontend/helpers/ghost_head.js:121-125`), so on a Ghost 6 site with all three off the
trigger opens nothing. None of this was executed on T1; recording it is Story 10.82's (`VERIFY-AT-BUILD.md` item 62).

### 29c. Ghost's native search — the sealed frame and the index's real field set

Executed while ruling out a vendored search engine (decision R-24).

    curl -sL "https://cdn.jsdelivr.net/ghost/sodo-search@~1.8/umd/sodo-search.min.js"
    curl -G "$H/ghost/api/content/search-index/posts/" --data-urlencode "key=$CONTENT_KEY"

- **It renders inside an iframe.** `this.node.contentDocument.documentElement` / `.head` / `.body`,
  with its own injected `<style>` and stylesheet URL. Theme CSS reaches nothing inside; only Ghost's
  `brandColor` crosses the boundary.
- **Triggers:** any element carrying `[data-ghost-search]` (`getCustomTriggerButtons()`), a
  `#/search` or `#/search/` fragment (`handleSearchUrl()`), and ⌘K (`addKeyboardShortcuts()`).
- **The live posts index returns exactly** `id, slug, title, excerpt, url, updated_at, visibility`
  — **no post body**. Separate `search-index/tags/` and `search-index/authors/` endpoints, `200` on
  both majors.

**Therefore full-content search does not exist natively, and no Inflozo-drawn results surface can be
styled.** Every A23 design that draws results has nothing to draw.

### 29d. Probe family 1 (order half) — `filter="id:[…]"` discards the requested order

Four known posts requested in deliberately reversed order, both majors, no `order=`:

    requested            D, C, B, A
    Ghost 6.58 returned  A, B, C, D
    Ghost 5.130 returned A, B, C, D          # = published_at desc

**Hand-picked order is not achievable with one get.** It costs **one `{{#get}}` per picked item**, and
`appendix-b1 §5` documents a per-template abort threshold that A1-7 already approaches (up to seven
gets on one page). **Still to measure:** that threshold — it fixes the hand-pick cap (R-20).

### 29e. Recorded because it bounds everything above

Both `sodo-search` and `portal` are loaded from jsDelivr at a **floating minor range** (`@~1.8`,
`@~2.69`), so their internals can change without a Ghost upgrade on the customer's site. **No Inflozo
theme may depend on their markup, class names or internal behaviour** — only on the documented
attribute surface (`data-ghost-search`, `data-portal`, `data-members-*`).

---

## 30. VERIFY item 47 — the `{{#get}}` abort threshold, measured · 2026-08-27 · **it is not per template**

Run before the inventory merge, as ruling R-20 and §E-1 of `reconcile-designs-decisions.md` require.
It was the only number those rulings left open. `tools/probe/run-verify-47.py`, against **T1**
(`ghost6.inflozo.com`, 6.58.0) and **T3** (`ghost5.inflozo.com`, 5.130.6).

    python3 tools/probe/run-verify-47.py              # N distinct single-id gets
    python3 tools/probe/run-verify-47.py --identical  # the same id, N times

**Method.** One probe theme, five templates, each carrying a different number of single-id
`{{#get "posts" filter="id:…" limit="1"}}` blocks — exactly the shape hand-picked order costs after
§29d. Each route rendered three times; the table reports best-of-three, how many gets actually
resolved, whether `data-aborted-get-helper` appeared and whether `X-Ghost-Degraded-Render` was set.
The probe uploads its theme, restores the previously active one and deletes itself.

### 30a. No abort, at any count either major reaches

| gets on one template | T1 6.58.0 best | T3 5.130.6 best | resolved | `data-aborted-get-helper` | `X-Ghost-Degraded-Render` |
|---|---|---|---|---|---|
| 1 | 0.650 s | 0.666 s | 1 / 1 | none | unset |
| 8 | 0.770 s | 0.709 s | 8 / 8 | none | unset |
| 16 | 0.855 s | 0.775 s | 16 / 16 | none | unset |
| 24 | 0.923 s | 0.881 s | 24 / 24 | none | unset |
| 33 | 0.967 s | 0.912 s | 33 / 33 | none | unset |

A first pass ran the same ladder to **36 · 48 · 72 · 100 · 150** gets on one template. **Every get
resolved on both majors, with no abort marker and no degraded-render header** — 150 gets rendered in
1.855 s (T1) and 1.563 s (T3). The table above is the re-run with **all ids distinct**, because
Ghost 6 dedups identical queries (§30c) and the high ladder cycled a 33-post fixture.

**Marginal cost of one hand-picked item: ≈ 10 ms on Ghost 6, ≈ 8 ms on Ghost 5** — 32 further gets
cost 0.317 s and 0.246 s respectively.

### 30b. What actually aborts is one slow get, at 5000 ms, on both majors

`optimization.getHelper.timeout.threshold` in `core/shared/config/defaults.json` is **5000**
(`level: error`) at **v5.130.6 and v6.58.0 alike**, with a separate `notify.threshold` of 200 ms that
only logs a warning. `core/frontend/helpers/get.js` races **each invocation** against that timer:

    // get.js — one race per {{#get}} call, not one per template
    const timeout = new Promise((resolve) => { … `{{#get}} took longer than ${threshold}ms and was aborted` … }, threshold);
    response = await Promise.race([apiResponse, timeout]);

    // and, on abort:
    return new SafeString(`<span data-aborted-get-helper>Could not load content</span>` + rendered);

**There is no cumulative per-template budget.** Twelve fast gets are twelve independent 5-second
races, not one shared one. `appendix-b1 §5` and §29d both said "a per-template abort threshold";
that reading is corrected in place by this section.

### 30c. Ghost 6 dedups identical `{{#get}}` queries within one render; Ghost 5 does not

`get.js` on 6.58.0 carries `generateCacheKey(resource, apiOptions)` and a per-request
`options.data._queryCache` Map that stores the in-flight promise, so two identical gets on one page
cost one API call. **v5.130.6 has no such code.** Measured, same id repeated N times:

| gets | T1 6.58.0 identical / distinct | T3 5.130.6 identical / distinct |
|---|---|---|
| 24 | 0.859 s / 0.923 s | 0.864 s / 0.881 s |
| 33 | 0.881 s / 0.967 s | 1.002 s / 0.912 s |

The difference is inside run-to-run noise at this size — **the query is cheap enough that the cache
does not dominate.** It is recorded because hand-picking never sends duplicate ids, so the cache is
not available to it on either major, and because it is a real 5→6 behaviour difference.

### 30d. Consequence for R-20

The hand-pick cap **is not a platform limit**. Ghost imposes none in the range any section would
use. R-20's "about twelve per section" therefore **stands at twelve as ruled**, on a latency budget
rather than an abort threshold — item 47 anticipated only the downward correction ("if the threshold
is low, the cap drops"), and the threshold is not low. Twelve picks cost ≈ 0.12 s of extra server
render on an idle Ghost. **Raising it above twelve would be a new owner decision, not a consequence
of this measurement**, and is flagged as such rather than taken here.

---

## 31. E-2, E-3 and E-4 — the three probes `reconcile-designs-decisions.md` §E left open · 2026-08-31

Run before step 5, on the owner's instruction. All three are closed here. **Two of the three refuted
the premise of the ruling that asked for them**, which is now the fourth and fifth time that has
happened in this project and the reason standing rule 1 exists.

### 31a. `feature_image_caption` — E-2. The field is a SafeString; **R-10 #7 is withdrawn**

    python3 tools/probe/run-verify-e2.py

**The ask.** R-10 #7 said A24 and A26 need "a second triple-stash carve-out" to AD-5(2), and marked
itself not applicable until this ran. AD-5(2) exists because a triple stash is an XSS surface, so the
carve-out is only justified if the double stash actually escapes.

**Method.** Two posts per host — a SUBJECT whose `feature_image_caption` carries mixed markup
(`<a href>`, `<em>`, `<strong>`, `<b>`, `<script>`, an entity) and a CONTROL carrying plain text with
no markup at all — then one theme printing **both** stashes around each, rendered live, plus gscan
4.49.7 and 6.4.2 over that theme through `tools/stress/gate.js`.

**Two controls, both passed** (standing rule 2). *Render control:* on the plain-text CONTROL post the
two stashes rendered identically on both majors — so any difference on the SUBJECT is Ghost's, not the
probe's markup. *gscan control:* the same theme was scanned with the triple stash and again with it
removed, and produced an **identical rule set** — so "gscan does not object" is a measurement and not
an absence of signal.

| Question | T1 · Ghost 6.58.0 | T3 · Ghost 5.130.6 |
|---|---|---|
| Stored shape (Admin API and Content API) | **HTML, verbatim** — including `<script>alert(1)</script>` | **HTML, verbatim** — including `<script>alert(1)</script>` |
| `{{feature_image_caption}}` vs `{{{…}}}` | **identical** | **identical** |
| gscan on a theme carrying the triple stash | indifferent — same rules with and without | indifferent — same rules with and without |

**Finding 1 — the double stash does not escape this field, so the carve-out is unnecessary.**
Ghost hands `feature_image_caption` to Handlebars already marked safe; `{{ }}` and `{{{ }}}` produce
byte-identical output on both majors. **R-10 #7 is WITHDRAWN, not applied** — AD-5(2) does not move,
and A24/A26 render captions with the ordinary double stash. Using `{{{ }}}` here would add an XSS
surface and buy nothing.

**Finding 2 — Ghost 6 sanitises this field at render and Ghost 5 does not.** Same stored bytes, same
template, different output:

| Sent | Stored (both) | T1 renders | T3 renders |
|---|---|---|---|
| `<a href="…">A Person</a>` | verbatim | **kept** | kept |
| `<em>em</em>` | verbatim | **stripped to `em`** | kept |
| `<strong>strong</strong>` | verbatim | **stripped to `strong`** | kept |
| `<b>b</b>` | verbatim | **kept** | kept |
| `<script>alert(1)</script>` | verbatim | **removed entirely** | **emitted into the page** |

Two consequences, and neither is a theme's to fix. **(a)** A caption designed with italics gets them on
Ghost 5 and loses them on Ghost 6 — a cross-major rendering difference A24 and A26 must state rather
than discover. **(b)** On Ghost 5 the field is an **unescapable script vector**: it stores a `<script>`
verbatim, emits it into the page, and the theme cannot escape it because the double stash does not
escape either. The author is trusted staff, so this is self-inflicted rather than visitor-supplied —
but *"a theme can make this safe"* is false and is now written down. Register item **53**.

### 31b. `cacheMembersContent` — E-3. Read in source on both majors; **it gives R-28 its mechanism**

Read rather than toggled: the flag is absent from `defaults.json` and from both hosts'
`config.production.json`, so it is **experimental and off by default**, and reading the branch it
controls answers the question without changing a live server's configuration.

    ssh root@ghost6.inflozo.com  # /var/www/ghost6/versions/6.58.0/core/…
    ssh root@ghost5.inflozo.com  # /var/www/ghost5/versions/5.130.6/core/…

`core/frontend/web/middleware/frontend-caching.js`, **identical on 6.58.0 and 5.130.6**:

```js
// CASE: Never cache if the request is made by a member and the site is not configured to cache members content
if (res.isPrivateBlog || (req.member && !shouldCacheMembersContent)) {
    return shared.middleware.cacheControl('private')(req, res, next);
}
// CASE: Cache member's content if this feature is enabled
if (req.member && shouldCacheMembersContent) {
    const memberTier = calculateMemberTier(req.member, freeTier);
    if (!memberTier) {            // more than one active subscription -> not cached
        return shared.middleware.cacheControl('private')(req, res, next);
    }
    res.set({'X-Member-Cache-Tier': memberTier.id});
    return shared.middleware.cacheControl('public', {maxAge: config.get('caching:frontend:maxAge')})(req, res, next);
}
```

**Finding.** With the flag **off** — the default, and the state of both probe hosts — a member's page is
`Cache-Control: private` and nothing is shared. With it **on**, a member's rendered page is cached
**`public`, keyed only by tier**. So **any `@member` value that is not tier-derived — `@member.email`,
`@member.name`, `@member.uuid` — server-rendered into a page would be cached publicly and served to
every other member on that tier.** A theme cannot detect the flag and cannot opt out of it.

This is **not** confirmatory as §E assumed. It is the mechanism behind **AD-38 / R-28** — "member PII is
never server-rendered" — which until now was a prudent rule with no stated failure mode. It now has
one, on both majors. Register item **54**.

### 31c. `<details name>` at the FR-G8 pin — E-4. **Newly, not Widely: the Tier-2 entry is required**

Read from `web-features` **3.36.0**, the dataset FR-G8 computes its floor from (§6 of
`research-section-js-libraries.md`).

| | |
|---|---|
| Feature | `details-name` — *Mutually exclusive `<details>` elements* |
| Baseline status | **`low`** (Newly available) |
| `baseline_low_date` | **2024-09-03** |
| Becomes Baseline **Widely** | **2027-03-03** (low + 30 months) |
| FR-G8's pin | `widelyAvailableOnDate: 2026-08-18` |
| Verdict at the pin | **NEWLY — so the Tier-2 allowlist entry is REQUIRED**, and R-15's wording stands |

**And D19's "acceptable degradation" now has a measured floor.** `details-name` support begins at
Chrome/Edge 120, **Firefox 130**, Safari/iOS 17.2. FR-G8's pinned floor is Chrome/Edge 121,
**Firefox 122**, Safari/iOS 17.2 — so the browsers that fall short are **Firefox 122–129 only**;
every other browser inside the floor supports it. D19 said an older browser may show more than one
panel open and nothing is built for it. That is now a named eight-version window rather than an
open-ended risk. Register item **55**.

**This entry expires when the pin moves.** `details-name` reaches Widely on 2027-03-03, and a
`widelyAvailableOnDate` at or beyond that date makes the Tier-2 entry unnecessary — recompute rather
than assume (`prd.md` §7.6 verify item 17).

---

## 32. `{{comment_count}}` substitutes nothing — R-10 #8 is right, and `appendix-h1`'s reason was wrong · 2026-08-31

    python3 tools/probe/run-verify-comment-count.py

**Why this ran.** R-10 #8 said *"strike `%` from `comments.count_*`"*. `appendix-h1` §3.9 said the
opposite **and gave a reason**: *"`comments.count_one` / `count_many` use `%` rather than `{count}`
because Ghost's `{{plural}}` / `{{comment_count}}` helpers substitute `%` themselves."* One of the two
had to be wrong, and the claim under R-10 #8 belongs to probe family 30, which had never been run.
Applying either on argument would have been the failure standing rule 1 exists to prevent.

**The first run's control FAILED, and that was the finding.** It asked "does exactly one of `%` and
`{count}` get substituted?" Neither does. `{{comment_count}}` performs **no server-side substitution at
all** — it emits a `<script>` carrying `data-ghost-comment-count-*` attributes and **no text and no
number**. Both placeholders reach the attribute verbatim. The probe refused to report a result, which
is the control working exactly as intended.

**Server side, both majors** (`<div>` markers stripped for width):

| Template | Emitted |
|---|---|
| `{{comment_count}}` | `<script data-ghost-comment-count="<id>" …-singular="comment" …-plural="comments" …-tag="span" …-autowrap="true">` |
| `{{comment_count singular="% comment" …}}` | same, with `…-singular="% comment"` — **verbatim** |
| `{{comment_count singular="{count} comment" …}}` | same, with `…-singular="{count} comment"` — **verbatim** |

**Client side.** `core/frontend/public/comment-counts.min.js`, and its source
`core/frontend/src/comment-counts/comment-counts.js` — **identical on 6.58.0 and 5.130.6**:

```js
let text = e.dataset.ghostCommentCountEmpty;
if (count === 1) { text = e.dataset.ghostCommentCountSingular
                        ? `${count} ${e.dataset.ghostCommentCountSingular}` : count; }
if (count  >  1) { text = e.dataset.ghostCommentCountPlural
                        ? `${count} ${e.dataset.ghostCommentCountPlural}`   : count; }
```

**It replaces nothing. It PREPENDS the count and a space.** The script then creates an element of
`…-tag` (default `span`), sets its `textContent`, inserts it after itself and removes itself.

**Three findings.**

1. **`%` is a visible defect, so R-10 #8 is CONFIRMED** — but not for the reason it gave. A value of
   `"% comment"` renders **`1 % comment`** on the page. The correct catalog value is the **bare noun**:
   `comments.count_one` = `comment`, `comments.count_many` = `comments`. No placeholder, no number.
2. **`appendix-h1` §3.9's stated reason is FALSE for `{{comment_count}}`** and is corrected there.
   **Scope note:** `{{plural}}` is a *different helper* and was **not** tested here — it may well
   substitute `%`. The appendix's sentence bundled the two; only the `{{comment_count}}` half is
   disproved, and the correction says so rather than tarring both.
3. **With JavaScript off there is no count and no word — there is nothing.** The `<script>` renders
   invisibly and no element is ever inserted. Not "0 comments", not an empty string in a styled box:
   the element does not exist. Every A28 design's no-JS line must say that, and any design that reads
   the count aloud needs its `aria-label` fallback on the surrounding element rather than on the count
   (R-10 #8's other two clauses, both confirmed). `{{comments}}` itself does render server-side —
   544 characters on both hosts — so the widget and its count degrade differently.

**Control:** the bare `{{comment_count}}` call emits its own default singular/plural attributes, distinct
from the hash-param cases — proving the attributes reflect the arguments rather than being fixed, which
is what makes "passed through verbatim" a measurement. Passed on both hosts. Register item **56**.

---

## 33. Ghost Admin's backup paths DO differ between the majors — register 41 · 2026-08-31

`BACKUP-GATE.md` hard-codes an Admin menu path per backup option, read from Ghost's documentation on
2026-08-21. Register item 41 suspected at least one is wrong for one major. **It is worse than one
path: on Ghost 6 the whole branch the paths name does not exist.**

Read from the built admin bundle on each server — `core/built/admin/assets` — not from documentation.

| | T3 · Ghost 5.130.6 | T1 · Ghost 6.58.0 |
|---|---|---|
| `Advanced` label present | **yes** | **no** |
| `Labs` label present | **yes** | **no route** — `labs` survives only as a settings *key*, a JSON blob read by feature flags |
| `Import/Export` label present | **yes** | **no** |
| `Export` label present | **yes** | replaced — see below |
| Settings routes | Advanced → Labs, Import/Export | **`settings/migration`**, and there is **no `settings/advanced` and no `settings/labs`** |

Ghost 6's full settings route list, read from the bundle: `about · access · analytics · api · design ·
emails · integrations · memberemails · members · **migration** · newsletters · recommendations ·
routes · staff · stripe · stripe-connect · theme · verifications`.

**And the export UI is behind a feature flag on Ghost 6.** The bundle carries a lab flag
`selfServeArchives`, described in its own text as *"Replaces the individual export buttons with a
single **Export data** flow for downloading a full site archive"* — so on Ghost 6 what a customer sees
depends on a flag Inflozo does not control and cannot read from a theme.

**Verdict.** `BACKUP-GATE.md`'s paths are **correct for Ghost 5 and wrong for Ghost 6**, and the fix is
not to write a second hard-coded path: the Ghost 6 surface is itself flag-dependent, so any path we
bake in is wrong for some customers on the day we ship it. The gate **links to Ghost's own help for
the connected site's major** and describes what the customer is looking for rather than the clicks to
reach it.

**Scope of this evidence, stated so it is not over-read.** This is the built admin **bundle** — the
routes and labels the app ships. It is not a click-through of a live admin, so the exact Ghost 6 label
chain a customer sees is **not** established here; what is established is that the Ghost 5 chain does
not exist on Ghost 6. Capturing the real Ghost 6 wording is E15's job against a live admin.
Register item **41**.

---

## 34. Supabase Storage has NO recovery of its own — register 38's precondition · 2026-08-31

The owner ruled on 2026-08-31 to keep a second copy of the two unrecoverable buckets. The ruling
named two things to verify before the mechanism is built. Both are read here, from Supabase's own
pages rather than from memory.

**(i) Does Supabase Storage already offer versioning, soft delete or a retention window?**
Read at `supabase.com/docs/guides/storage`: **no.** The page documents multi-protocol access, CDN
delivery, image transformation and access control, and **says nothing about versioning, soft delete,
retention or recovery of a deleted object.** There is no built-in undo to lean on, so the second copy
is **necessary, not merely prudent** — the option the ruling offered as "rely on what Supabase
already gives us" does not exist.

**(ii) Current pricing, because "single-digit dollars" was an estimate carried from Round 4.**
Read at `supabase.com/pricing`, Pro plan: **100 GB storage included, then $0.0213 per GB per month**;
egress **250 GB included, then $0.03 per GB**.

**What that makes the second copy cost.** It is a duplicate of two buckets, so its price is the
duplicated bytes at $0.0213/GB/month **once the 100 GB included allowance is used** — and the copy is
written once per object and read only in a recovery, so it adds storage but essentially no egress.
Below the allowance it is **free**; at, say, 50 GB of duplicated artifacts beyond it, **about $1.07 a
month**. The Round 4 estimate was the right order of magnitude and is now a read figure rather than a
recollection.

**This expires.** Both are facts about an external platform on a date, and Supabase changes both its
feature set and its prices. **Re-read before E1 builds the mechanism** — if versioning has shipped by
then it may replace the copy entirely. Register item **38**.

---

## 35. A33's unverified card selectors — eight confirmed, one refuted, two findings nobody asked for · 2026-09-03

    python3 tools/probe/run-verify-a33-cards.py

**The ask.** A33 ships a stylesheet and nothing else: its whole job is selecting Ghost's own card
markup inside a post body, where we own the stylesheet and nothing else. Six of its selectors were
marked `unverified`, two of them absent from Ghost's published class list. **A wrong selector styles
nothing and does it silently** — no build fails, no test goes red, the card renders unstyled on a
customer's site.

**Method, and why it is a source read.** Ghost renders Koenig cards from `@tryghost/kg-default-nodes`
— one renderer per card type, class names as literals. Reading the renderer is more direct than
constructing twenty cards through the Admin API, and it covers cards a fixture cannot exercise: the
email card never renders on the web at all, so no post could have shown its class.

**The control caught a real error on the first run.** Four classes Ghost documents —
`kg-image-card`, `kg-bookmark-card`, `kg-gallery-card`, `kg-toggle-card` — must come back or the
extractor is reading the wrong thing. On the first run **Ghost 5 returned zero card types**: the
probe had assumed Ghost 6's path (`build/cjs/nodes`) and Ghost 5 uses `lib/nodes`. It refused to
report the unknowns. The path is now found rather than assumed.

### 35a. Eight of nine assumptions hold, on both majors

| Card | A33 assumed | T1 6.58.0 | T3 5.130.6 |
|---|---|---|---|
| call-to-action | `kg-cta-card` ⚑ *was unverified* | **confirmed** | **confirmed** |
| callout | `kg-callout-card` | confirmed | confirmed |
| product | `kg-product-card` ⚑ *inners unverified* | **confirmed**, and the inners are `kg-product-title`, `kg-product-image`, `kg-product-description-wrapper`, `kg-product-button-wrapper` | confirmed |
| header | `kg-header-card` ⚑ *Ghost 6 shape unverified* | **confirmed**, and the shape is now known — see §35c | confirmed |
| image · bookmark · gallery · toggle | *(the control)* | confirmed | confirmed |

*(Dated note, Story 7.13's Dev, 2026-10-15 — read in source at its Create, kg-default-nodes 2.0.1 and 2.2.0; the table
above is left as recorded.)* The product row's inners — `kg-product-title`, `kg-product-image`,
`kg-product-description-wrapper`, `kg-product-button-wrapper` — are the **email** template's (`emailCardTemplate` in
`product-renderer`). On the web the product card's inner classes are `kg-product-card-*` (`-container`, `-image`,
`-title`, `-rating`, `-description`, `-button`), as research §1.2's row has them, so a selector written to the email
names matches nothing on a post page. §35d's product row is the same email set.

### 35b. One assumption is WRONG, and the fix is deletion rather than correction

**`kg-email-card` does not exist on the web, and never did.** The email card's renderer:

```js
if (!html || options.target !== 'email') {
    return renderEmptyContainer(document);
}
```

On any web render the target is not `email`, so the card returns an **empty container** — no class,
no element to style. **A33's `.kg-email-card` rule matches nothing, ever.** The spec was right that
the card "never renders on the web" and wrong to carry a selector for it anyway. **Remove the
selector rather than correcting it**; there is nothing to correct it to.

### 35c. Ghost 6's header card, now that it is readable

`kg-header-card` plus `kg-v2` and, per configuration: `kg-header-card-content`,
`kg-header-card-heading`, `kg-header-card-subheading`, `kg-header-card-subheading-wrapper`,
`kg-header-card-text`, `kg-header-card-image`, `kg-header-button-wrapper`, `kg-style-accent`,
`kg-style-image`, `kg-layout-split`, `kg-size-large`, `kg-swapped`, `kg-align-center`,
`kg-content-wide`.

*(Dated note, Story 7.13's Dev, 2026-10-15 — read in source at its Create; the list above is left as recorded.)* The
list mixes three templates' classes. On the web Ghost 6's header is v2: `kg-header-card kg-v2` plus its layout classes
(`kg-width-*`, `kg-layout-split`, `kg-swapped`, `kg-content-wide`, `kg-style-accent`) and its content classes.
`kg-header-card-subheading-wrapper` and `kg-header-button-wrapper` are v2's **email** template's, and `kg-size-large`
and `kg-style-image` are header **v1**'s (`kg-size-*`, `kg-style-*`), which renders legacy content only.

### 35d. TWO FINDINGS NOBODY ASKED FOR, and the second is the one that matters

**(1) `kg-nft-card` is still in both builds.** A33 draws twenty cards and this is a twenty-first.
Whether to style it or to state that it is deliberately unstyled is a decision, not a fix.

**(2) Ghost 5 ships TWO renderers, and six card types emit DIFFERENT classes depending on which.**
5.130.6 carries both `kg-default-nodes` (Lexical) and `kg-default-cards` (mobiledoc), because a
Ghost 5 site can hold posts written before Lexical. Where they differ:

| Card | Lexical only | Mobiledoc only |
|---|---|---|
| **header** | the entire `kg-header-card-*` set above, `kg-v2`, `kg-style-*`, `kg-layout-split` | — |
| **file** | — | `kg-file-card-medium`, `kg-file-card-small` |
| **product** | `kg-product-title`, `kg-product-image`, `kg-product-description-wrapper`, `kg-product-button-wrapper` | — |
| **video** | `kg-thumbnail`, `kg-custom-thumbnail`, `kg-width-wide`, `kg-width-full` | — |
| **embed** | `kg-twitter-card`, `kg-twitter-link` | — |

**So an older Ghost 5 post renders cards A33's selectors will not match** — most severely the header
card, which in mobiledoc carries almost none of the structure the treatments style. This was on
nobody's list and no spec mentions it. It needs a ruling: style both shapes, or state that Inflozo's
card treatments apply to Lexical posts only and say so where a customer can see it. Register item
**57**.

*(Dated note, Story 7.13's Dev, 2026-10-15 — read in source at its Create; the table above is left as recorded.)* The
video row's `kg-thumbnail` and `kg-custom-thumbnail` are not classes: the renderer writes them as the attributes
`data-kg-thumbnail` and `data-kg-custom-thumbnail` on the card's `figure`, so no class selector reaches them. The
product row is the email template's set (§35a's dated note), and the header row's "set above" mixes v1's and the email
template's classes into v2's (§35c's).

---

## 36. Ghost has no focal point, so Image focus is ours to resolve · 2026-09-03

Checked during the pass-five stress test, because every Image-focus prompt asserts *"Ghost never sees
this — it is a hint the compiler resolves"* and that is a claim about an external platform. R-51 gives
the control a second axis; if Ghost had a focal-point parameter, the control would be a **binding**
rather than a hint and would belong in a different half of the architecture entirely.

Read from Ghost's own `img_url` helper on T1 (6.58.0):

| | |
|---|---|
| Parameters `img_url` accepts | `absolute` · `format` · `size` — **and nothing else** |
| Focal point / gravity / crop | **absent** — no such option exists anywhere in the helper or the image-size utilities |

**So the claim holds.** A focus value never reaches Ghost: Inflozo resolves the crop at compile and
emits the result, which is why Image focus is a **control** and not a data binding, and why it can
carry a horizontal axis at all without Ghost having to support one.

**This expires with the helper.** If Ghost ever adds a focal-point parameter, the right design would
change — the crop could be deferred to Ghost's own image service rather than baked at compile.
Re-read at any Ghost major. Register item **58**.

## 37. Admin API keys do not expire — what Ghost returns for a regenerated key · 2026-09-03

Executed during the step-5b/5c review pass (F-062), because two lifted frames, the voice canon and
the PRD's own error-copy example all rested on "Ghost said no — your Admin key expired", a cause no
one had seen Ghost produce. Read-only, `GET` only, integration key and staff token from
`tools/probe/.env`; the JWT is minted exactly as FR-C2 mints it.

    cd <scratchpad>/ravi && python3 probe-ro.py      # GET only; nothing written

Control first — the real integration key on both servers:

    T3 Ghost 5 https://ghost5.inflozo.com   config/ (integration) 200 version= 5.130.6
    T1 Ghost 6 https://ghost6.inflozo.com   config/ (integration) 200 version= 6.58.0

Then a correctly formed JWT whose `kid` is a key id Ghost has never issued (the shape of a key that
was regenerated or whose integration was deleted), a JWT signed with the wrong secret, and a
tampered signature — identical on both majors:

    bogus key id ->  401 Unknown Admin API Key | UnauthorizedError
    wrong secret ->  401 Invalid token: invalid signature
    tampered jwt ->  401 Invalid token: invalid signature

Read in source (Ghost 6.54.1, local checkout): `core/server/services/auth/api-key/admin.js:15,129` —
`unknownAdminApiKey: 'Unknown Admin API Key'`, `code: 'UNKNOWN_ADMIN_API_KEY'`, thrown when
`models.ApiKey.findOne({id: apiKeyId})` finds nothing; `core/server/data/schema/schema.js:387`
`api_keys` — `id, type, secret, …` and **no expiry column**. Read at docs.ghost.org/admin-api:
"You can regenerate the Admin API key any time"; the only thing with an expiry is the JWT Inflozo
mints ("Max 5 minutes after 'now'").

**So "your Admin key expired" is a failure that does not exist.** The real causes are: the key was
regenerated or the integration deleted in Ghost Admin (401 `Unknown Admin API Key`), **or the key was
issued by a DIFFERENT Ghost install (the same 401 `Unknown Admin API Key`)**, or Inflozo mis-signed
the JWT (401 `Invalid token`, a bug of ours, never the user's). Propagated: `prd.md`
Appendix H's example, `EXPERIENCE.md`'s voice table, prompt A7 item 11 (S8d′ and S11a), AD-24's
mapping owes one row per code.

**The third cause, added 2026-09-09 and executed on both majors.** It follows from the source read
above and was assumed away for a whole story before anyone ran it. `models.ApiKey.findOne({id:
apiKeyId})` looks the key up by id in `api_keys`, and that table has **no domain, url, site or install
column** — Ghost's own `url` is a config-file value, not a database one. So "does this key belong to
this install" is decided entirely by *which database the request reaches*, and a key from another
install is indistinguishable from a key that was never issued. Both are `Unknown Admin API Key`.

    # T1 = ghost6.inflozo.com (6.58.0), T3 = ghost5.inflozo.com (5.130.6)
    GHOST6_ADMIN_API_KEY -> T1 GET /ghost/api/admin/config/    200        <- the control
    GHOST5_ADMIN_API_KEY -> T1 GET /ghost/api/admin/config/    401 UNKNOWN_ADMIN_API_KEY
    GHOST6_ADMIN_API_KEY -> T3 GET /ghost/api/admin/config/    401 UNKNOWN_ADMIN_API_KEY

**The consequence, and it is a product rule** (owner's ruling **R-100**, 2026-09-09, at Story 3.6's
review): **no surface may claim to have recognised another site's key.** Story 3.6's Manage keys
originally promised the sentence "These keys belong to a different Ghost site" for that case; there is
no answer from Ghost that earns it. The key is refused and nothing is written — by this 401 — and the
sentence shown is this code's own. `GET /admin/site/` is kept for the question it *can* answer: what
public address this Ghost reports now, versus the one recorded at connect, which is a domain move.

⛔ **Unobserved, and it would break the first paragraph rather than this one:** two Ghost installs
sharing one database (a staging instance restored from a production dump) would accept each other's
keys at `config/` outright, because the lookup would find the row. That is a real configuration and
no probe here has produced it; FR-C6 already records the neighbouring fact that one address can serve
a different install after a cutover, which is why a snapshot is never adopted on URL match alone.

Two things recorded in passing from the same run, both majors:

    settings/routes/yaml/ (integration) 200 ok      <- readable with the Admin API key alone
    settings/routes/yaml/ (staff)       200 ok
    themes/ (integration) 501 (Ghost 5) / 403 (Ghost 6)   <- unchanged from §15h
    themes/ (staff)       200, themes listed

The first is why `BACKUP-GATE.md` records that `routes.yaml` *could* be offered as a download on the
no-token path; the ruling of 2026-09-03 (F-077) ties both downloads to the staff token and the
loosening is left to the owner. *(The owner took it on 2026-10-26, **R-282**: `routes.yaml` is offered on every connected
site.)*

## 38. What connect can read with no key, and what a browser can read with the Content key · 2026-09-08

Story 3.2's wizard rests on three claims about the two live Ghosts that nothing above had executed. Run
from this machine at Create, keys read from `tools/probe/.env` by name (`GHOST6_URL`, `GHOST5_URL`,
`GHOST6_CONTENT_API_KEY`, `GHOST5_CONTENT_API_KEY`); `curl` with a 15 s ceiling.

**(a) `GET /admin/site/` answers with NO credential at all, on both majors** — which is why FR-C2 forbids it
as a validator and why 3.2 reads it only *after* `config/` has passed:

    ghost6 (6.58.0)  GET /ghost/api/admin/site/   200  title "Ghost6"  url "https://ghost6.inflozo.com/"
                     version "6.58"  accent_color "#FF1A75"  logo null  icon null  description null
    ghost5 (5.130.6) GET /ghost/api/admin/site/   200  title "Ghost5"  url "https://ghost5.inflozo.com/"
                     version "5.130"  description "Thoughts, stories and ideas."

`version` here is TWO parts; `GET /admin/config/` (3.1's harness, `config-no-version`) answers the full
`6.58.0` / `5.130.6`, and that is what `sites.ghost_version` stores. The public `url` carries a trailing slash.

**(b) The Content API is readable from a browser origin, and the preflight allows `Accept-Version`:**

    GET /ghost/api/content/settings/?key=<content key>   Origin: https://app.inflozo.com   Accept-Version: v5.0
      ghost6 -> 200, access-control-allow-origin: *, vary: Accept-Version, Accept-Encoding
      ghost5 -> 200, access-control-allow-origin: *   (settings incl. title, url, accent_color, codeinjection_*)
    OPTIONS (same URL)  Origin + Access-Control-Request-Method: GET + Access-Control-Request-Headers: accept-version
      both  -> 204, access-control-allow-origin: *, access-control-allow-headers: accept-version, max-age 86400
    GET with a 25-hex key Ghost never issued
      both  -> 401  UnauthorizedError | "Unknown Content API Key"

So a browser-side `settings` read with `Accept-Version: v5.0` works against both majors, and a wrong key is
a 401 with that message. The app's CSP is the only thing that could block it (`csp.ts`, 3.2 widens
`connect-src` to `https:` — the origin being checked at connect is never a stored one).

**(c) Plain `http://` to the admin API is refused, not redirected, on both:**

    GET http://ghost6.inflozo.com/ghost/api/admin/config/   -> 403 Forbidden, no Location
    GET http://ghost5.inflozo.com/ghost/api/admin/config/   -> 403 Forbidden, no Location

An `http://` site address therefore fails at validation with Ghost's own 403 (the chokepoint's `ghost_refused`
family), which is why 3.2 warns the moment the field says `http://` rather than after Connect.

**(c) corrected, 2026-09-08 (Story 3.2's code review, the Real-infra verifier): the 403 above was measured with
NO credential, and that is not the request the wizard makes.** Re-executed with the request shape `fetchWithKey`
sends — the JWT minted from the real Admin key, `redirect` not followed (`urllib` with the redirect handler
disabled, cross-checked with `curl` without `-L`), keys `GHOST6_ADMIN_API_KEY` / `GHOST5_ADMIN_API_KEY` by name:

    GET http://ghost6.inflozo.com/ghost/api/admin/config/   Authorization: Ghost <jwt>   -> 301  Location: https://ghost6.inflozo.com/ghost/api/admin/config/
    GET http://ghost5.inflozo.com/ghost/api/admin/config/   Authorization: Ghost <jwt>   -> 301  Location: https://ghost5.inflozo.com/ghost/api/admin/config/
      body "Moved Permanently. Redirecting to https://…" — Express's redirect, issued by Ghost once the key authenticates
    the same with no header                                                              -> 403  (the shape (c) had measured)
    the same with `Authorization: Ghost garbage`                                         -> 400
    the same with a well-formed JWT whose kid Ghost never issued                         -> 401  Unknown Admin API Key
    a client that FOLLOWED the 301 read HTTP 200 with the full config body — a probe that forgets
      `redirect: manual` would "prove" plain http works

So the answer is decided by authentication, and a plain-http address with a valid key is a REDIRECT, which the
chokepoint answers as `ghost_redirected` ("Your site sent us somewhere else. Connect with the address your site
actually uses.") and never follows (`redirect: 'manual'`, 3.1's review) — the audit row carries `status: 301`.
No row is written either way; the warning under the field still comes first. 3.2's harness step `http-connect`
executes this shape through the deployed wizard.

**Not executed, and cannot be:** a Ghost 4.x — no server exists (T1 is 6, T3 is 5). The "please update
Ghost" refusal is proved on the version rule alone (`lib/connect-rule.ts`) with `4.48.0` injected.

## 39. What the integration key reads from `GET /admin/settings/`, and what it may not write · 2026-09-08

Story 3.3's four connect-time probes read two Admin endpoints. §15h item 21 had measured the three
announcement keys with a **Staff Access Token** — a credential Inflozo does not hold until Epic 7 —
so "the integration key can read them too" was a hypothesis, not a fact. Executed on both live test
servers with the keys named by variable, no value printed: **T1** `ghost6.inflozo.com` 6.58.0
(`GHOST6_ADMIN_API_KEY`) and **T3** `ghost5.inflozo.com` 5.130.6 (`GHOST5_ADMIN_API_KEY`).

    GET /ghost/api/admin/config/    Authorization: Ghost <jwt>  Accept-Version: v6.0  -> 200
    GET /ghost/api/admin/settings/  Authorization: Ghost <jwt>  Accept-Version: v6.0  -> 200
      (and the same two on T3 with v5.0 -> 200, 200)

**(a) `hostSettings` is absent on both majors, re-confirmed.** `config.config` answers, on T1,
`clientExtensions, database, emailAnalytics, enableDeveloperExperiments, environment,
exploreTestimonialsUrl, klipy, labs, mail, mailgunIsConfigured, security, signupForm, stripeDirect,
useGravatar, version` — and on T3 the same list with `tenor` for `klipy` and no `klipy`. **Neither
carries `hostSettings`**, which is what §15h item 2 found and what makes both sites self-hosted and
unlimited: `capability` `full`, `capability_source` `probe`. A real Ghost(Pro) payload remains
**⛔ unobserved** until the §4 T4 Starter trial.

**(b) `settings/` answers `{ meta, settings: [{ key, value }, …] }` — a flat array, not an object.**
T1 returns 117 rows and T3 99; the first row of each is `{"key": "title", "value": "Ghost6"}` /
`"Ghost5"`. `apps/web/lib/probe-rule.ts`'s `settingsOf` flattens it once.

**(c) All six keys the probes read are in the INTEGRATION key's payload, on both majors.** Values as
found on 2026-09-08:

    portal_button            false                                          (a real JSON boolean, both)
    codeinjection_head       ""                                             (both)
    codeinjection_foot       ""                                             (both, before this session)
    announcement_content     "<p>Fixture announcement — seeded for VERIFY 21.</p>"  (both)
    announcement_background  "accent"                                       (both)
    announcement_visibility  "[\"visitors\"]"                               (both — a JSON STRING)

So `portal_button` is readable on both and the Portal question is unreachable here — `portal_button_source`
is `probe`, and the `default`/question branch is a unit contract and a seeded harness step. And
`announcement_visibility` is confirmed to be a **JSON string** through the integration key, exactly
as §15h item 21 saw it through the staff token; Story 3.4's seed decides its shape, so 3.3 stores it
verbatim.

**(d) The integration key may NOT write settings — 403 on Ghost 6, 501 on Ghost 5.** The same major
split as `GET /admin/themes/` (AD-24). This is why Story 3.3's harness step `injection-live` signs
its one sanctioned write with the harness's own staff token:

    PUT /ghost/api/admin/settings/  {"settings":[{"key":"codeinjection_foot","value":"<!-- x -->"}]}
      with GHOST6_ADMIN_API_KEY  -> 403  {"type":"NoPermissionError","message":"API tokens do not have permission to access this endpoint"}
      with GHOST5_ADMIN_API_KEY  -> 501  {"type":"NotImplementedError","message":"The server does not support the functionality required to fulfill the request."}
      with GHOST6_STAFF_ACCESS_TOKEN / GHOST5_STAFF_ACCESS_TOKEN  -> 200, and the value is then
        readable through the INTEGRATION key on the same server

The product's own allowlist is untouched by this: `permitted()` denies every non-GET Inflozo could
make, and the write is the harness's alone (the owner's ruling, 2026-09-08, Story 3.3 Question 1).

**(e) Ghost normalises an empty code-injection box to `null` and will not answer `""` again.** Found
`""` on both servers, wrote `<!-- inflozo probe -->`, wrote `""` back — and both then read `null`;
writing `null` explicitly also reads `null`. So a restore is byte-identical in **content** (the box
is empty, as it was found) but not in Ghost's JSON representation of empty, and the harness's
`same_box` asserts on the content for that reason. The product cannot tell the two apart either:
`injectionFlag` treats `""`, `null` and an absent key as the same "no code injection".

## 40. The seven brand keys in `GET /admin/settings/`, key by key, on both majors · 2026-09-08

Story 3.4 adds a **fifth reader** to the payload §39 measured — `brandOf` — and FR-C4's whole
screen is built from what it returns, so the container of each key had to be executed rather than
assumed (standing rule 1). `announcement_visibility` had already turned out to be a JSON *string*
(§39c), which made `navigation` a real question and not a pedantic one. Executed with the
**integration** key alone, no Staff Access Token, keys named by variable and no value printed:
**T1** `ghost6.inflozo.com` 6.58.0 (`GHOST6_ADMIN_API_KEY`) and **T3** `ghost5.inflozo.com` 5.130.6
(`GHOST5_ADMIN_API_KEY`).

    GET /ghost/api/admin/settings/  Authorization: Ghost <jwt>  Accept-Version: v6.0 / v5.0  -> 200, 200
      (the same 117 rows on T1 and 99 on T3 as §39b; every key below is PRESENT in both)

    key            T1 (6.58.0)                                          T3 (5.130.6)                    type
    accent_color   "#FF1A75"                                            "#FF1A75"                       string
    logo           ""                                                   ""                              string (EMPTY)
    icon           ""                                                   ""                              string (EMPTY)
    cover_image    "https://static.ghost.org/v5.0.0/images/publication-cover.jpg"   (identical)         string
    navigation     "[{\"label\":\"Home\",\"url\":\"/\"},{\"label\":\"About\",\"url\":\"/about/\"}]"     string (JSON)
    title          "Ghost6"                                             "Ghost5"                        string
    description    null                                                 "Thoughts, stories and ideas."  null / string

**(a) `navigation` is a JSON STRING on both majors, never an array.** The same container
`announcement_visibility` uses, and the answer the spec asked Dev to find. `navOf` parses the
string; it also admits an already-parsed array, because absorbing one major changing its mind is
cheaper here than discovering it on a customer's screen — but the LIVE branch on both test servers
is the string. `secondary_navigation` is present in the same shape (`"[{\"label\":\"Sign
up\",\"url\":\"#/portal/\"}]"`) and is **not read**: FR-C4's menu is the primary one.

**(b) `logo` and `icon` are EMPTY STRINGS at rest, not null and not absent.** So "" has to mean *no
logo* — an `<img src="">` re-requests the page — which is why `brandOf` refuses the empty string
before it ever asks whether the value is a URL. `cover_image` carries Ghost's own default cover on
both servers, an absolute `https:` URL.

**(c) `description` is `null` on T1 and a string on T3**, from the same key on the same endpoint. An
absent description is a real answer, so it is stored as null rather than as `""`.

**(d) Every one of the seven is readable with the integration key**, so FR-C4's brand rides the read
Story 3.3 already makes: no second Admin call, no allowlist item, and connect, **Re-check plan** and
Story 3.7's cron stay the same function.

**(e) What this does NOT say.** These are the values the two test servers happened to hold on
2026-09-08, not a claim about what Ghost guarantees. `accent_color` was a 6-digit hex on both, and
`brandOf` admits `#rgb` as well because Ghost's own field accepts it — that shorter form is
**unobserved** here. The three-digit branch is a unit contract in `apps/web/probe-rule.test.ts`.

---

## 41. The Template Context Matrix, recorded on both majors and read in Ghost's source · 2026-09-14

Story 4.6 made appendix B.1 data — `packages/library/contexts/matrix.json` — and FR-H7's refusals
depend on every row of it, while §0 of that appendix says nothing downstream catches an error in it.
So each row was executed rather than transcribed (standing rule 1). **T1** `ghost6.inflozo.com`
6.58.0 and **T3** `ghost5.inflozo.com` 5.130.6, staff token and Content API key named by variable only:

    python3 tools/probe/record-contexts.py
      probe theme generated from matrix.json -> gscan 4.49.7 ERRORS 0 · gscan 6.4.2 ERRORS 0
        (the theme carries {{#if f includeZero=true}} on every number; both majors took it at upload)
      per server: upload + activate · GET / · /page/2/ · two posts · a page · a tag archive
        · an author archive with no profile_image · a missing path (404) · restore the previous
        theme in a finally and re-read it -> 'casper' active again on both
      the whole Content API row behind every frame that printed an id, one tier, one newsletter
      public.js · default-settings.json · update-{global,local}-template-options.js through
        cdn.jsdelivr.net/npm/ghost@<v>/ at the floor, both servers' versions, every gate and the
        published release before each (url + sha256 in fixtures/ghost-source.json)
    -> packages/library/contexts/fixtures/ghost5.json · ghost6.json · ghost-source.json

The controls, which void the run if they fail and did not: a root `{{title}}` prints **empty** on
`index.hbs`, `post.hbs` and `page.hbs`, while `{{#post}}{{title}}{{/post}}` beside it prints the title;
on a page `{{#post}}` and `{{#page}}` print the same title; a misspelt field prints empty in every scope.
`packages/library/src/contexts.test.ts` asserts all of it per commit, offline.

**(a) The wrapper rule holds on both majors** (appendix §3a, §8's "also unverified" line) — the
single most expensive mistake available is real, and the matrix encodes it.

**(b) `meta_title` and `meta_description` are not a post's, tag's or author's fields in a theme.**
Inside every resource block `{{meta_title}}` printed the PAGE's meta — `Ghost6` on `/`, `Ghost6 (Page 2)`
on page 2, `Ghost5 (Page 1)` on a tag archive — while `{{#if meta_title}}` read the null field and said
0. A guard and its value would disagree, so neither is bindable; both left the matrix.

**(c) `page` is not a field inside the post block.** `{{page}}` printed empty on a page, on both.

**(d) `reading_time` is a helper over a number.** Every post on both servers carries an API
`reading_time` of **0**; `{{reading_time}}` printed `1 min read`, `{{#if reading_time}}` said 0 and
`{{#if reading_time includeZero=true}}` said 1 — the executed reason for the number guard. On the
paid post that heads `/`, the helper printed **nothing** while the guard said 1, because it counts the
body the visitor may not read.

**(e) The `@site` gates, read in source.** The site's social keys are absent from `public.js` and
`default-settings.json` at 6.35.0 and present at **6.36.0** (so the appendix was right, and the
export's "the site's accounts arrived in 6.38.0" is the `{{#social_accounts}}` helper's release).
Corrections: `@site.admin_url` arrives at **6.22.1**, not 6.23.0; and keys the appendix
called "not gated" are absent at the 5.0.0 floor — `comments_enabled`/`comments_access` 5.3.0,
`portal_signup_terms_html`/`portal_signup_checkbox_required` 5.42.0, `recommendations_enabled` 5.61.0,
`allow_self_signup` 5.62.0, `donations_enabled` 5.120.2. Each gate was found by bisecting the npm
releases, then the recorder read the gate and the release before it.

**(f) What this does NOT say.** Author social handles and images, a tag's description, accent
colour and image, a post's custom excerpt, a tier's description, benefits and welcome page and a
newsletter's description are empty on both seeded servers, so no render proves them; each is named
`unverified` in the matrix with that reason, rather than passed. `errorDetails` needs a theme
validation error and `private.hbs` needs private mode — neither was executed. Every version below the
two servers was read in source only, and only for `@site`: a resource field's version (P0·2 dates the
author social handles to 5.118.0) is not recorded.

*Later (2026-10-01, §59):* the empty fields above were seeded on both servers on the owner's ruling and now print in the
recording, as do a post's custom excerpt and the private page; a resource field's version is read in Ghost's releases
(the author social handles arrived in 5.117.0, not 5.118.0). Only `errorDetails` stays `unverified`.

---

## 42. `core` at the Baseline pin, and `core` in real Chromium on both majors · 2026-09-14

Story 4.7 wrote FR-G7(4)'s runtime, `packages/library/modules/core.js`, and every platform feature it
reaches was read against the dataset FR-G8's floor is computed from before it was used (standing rule 1).

**(a) The web-features facts.** Read from `web-features` **3.35.0**, the version research §A3 pins —
`https://cdn.jsdelivr.net/npm/web-features@3.35.0/data.json`, sha256
`266c466f6e3b3f4736e07662631e1eba668ca0ee3dcb86af1987c75cbfadebf0` — each against the pin
`widelyAvailableOnDate: 2026-08-18`:

| What `core` uses | Feature / compat key | Baseline | Widely on |
|---|---|---|---|
| `AbortController` | `aborting` / `api.AbortController` | high | 2021-09-25 |
| a listener's `signal` option | `events` / `api.EventTarget.addEventListener.options_parameter.options_signal_parameter` | high | 2024-03-20 |
| `MediaQueryList`'s `change` event | `matchmedia` / `api.MediaQueryList.change_event` | high | 2023-03-16 |
| `IntersectionObserver` | `intersection-observer` | high | 2021-09-25 |
| media-query range syntax, `(width < 768px)` | `media-query-range-syntax` | high | 2025-09-27 |
| `setTimeout`, for reporting a module's error asynchronously | `settimeout` | high | 2018-01-29 |
| ~~`AbortSignal.any()`~~ | `abortsignal-any` / `api.AbortSignal.any_static` | **low** (Newly, 2024-03-19) | — |

Every row `core` uses is Widely before the pin. **`AbortSignal.any()` is Newly, so Tier 3, and is never
used**: each mount has its own `AbortController`, and `stop()` aborts `core`'s own listeners through a
second one.

**(b) `core` in real Chromium, on T1 and T3.** `python3 tools/probe/run-verify-core.py` — keys read by
variable name only:

    probe theme: main.js = bundle(['probe', 'probe-motion', 'probe-throws'], core.js + probe files, probe rows)
      control: checkThemeJs REFUSES it ("names probe, probe-motion, probe-throws, with no source")
        and passes bundle([]) over packages/library/modules/
      gscan 4.49.7 ERRORS 0 WARNINGS 0 · gscan 6.4.2 ERRORS 0 WARNINGS 0
    per server: upload + activate · wait for this run's nonce on / · Chromium 1228 (Playwright 1.61.1)
      · restore the previous theme in a finally and re-read it -> 'casper' active again on both
    -> Ghost 5.130.6: 22 of 22 rows hold · Ghost 6.58.0: 22 of 22 rows hold

The rows, each identical on both majors: with JavaScript on at 1024 px the plain and animating mounts ran
once, `js-enabled` sat on those two elements and never on `<html>` or `<body>`, `ctx.t` printed
"Loading 12 more", `ctx.observe` fired, and **one** `IntersectionObserver` served both; the `:768` mount did
not run, ran at 600 px under a second observer for its own `rootMargin`, and at 1024 px again aborted and
lost its class while the plain mount was untouched; the throwing mount ran and was unmarked, and **its
error was the only page error**. Under reduced motion the animating mount waited, mounted when the
preference cleared and aborted when it returned. **With JavaScript off — the control for all of it — no
element carried `js-enabled`, no module ran, and all four declarations stood.** The same rows run in jsdom
per commit (`packages/library/modules/core.test.mjs`), where each was also mutated and seen to fail.

**(c) What this does NOT say.** Editing suppression and `stop()` are not reachable from a theme's
`main.js` (the canvas calls `core` with `{ editing: true }`), so they are proven in jsdom only until Story
5.15's canvas exists. No feature module exists yet, so no module's own no-JS or edit-safe value was seen
behaving — that confirmation moved to each module's first category story (VERIFY-AT-BUILD 50).

## 43. The Baseline floor's three tools, executed at the pin · 2026-09-14

Story 4.8 wired FR-G8's enforcement. Planning executed every tool in a scratch install first and found that none
of them enforces the policy as written; the Dev run re-executed each fact in the workspace, at the pinned
versions, on Node 24.18.1 and pnpm 11.22.0 (standing rule 1). Pins, all older than pnpm 11's one-day release-age
gate by the npm registry's `time` field: `stylelint` 17.15.0 (2026-09-04) · `stylelint-plugin-use-baseline` 1.4.6
(2026-08-22) · `browserslist-config-baseline` 0.5.0 (2025-08-04) · `eslint-plugin-compat` 7.0.2 (2026-04-29) ·
`web-features` 3.35.0 (2026-08-17) · `size-limit` and `@size-limit/file` 13.0.3 (2026-07-30). The lockfile resolves
`baseline-browser-mapping` to **2.11.20** (planning ran 2.11.23) and `browserslist` to 4.28.9. `web-features`'
`data.json` is sha256 `266c466f6e3b3f4736e07662631e1eba668ca0ee3dcb86af1987c75cbfadebf0`, the file §42 read.

**(a) The pin is read from the working directory.** `browserslist-config-baseline` calls
`readConfig(process.cwd(), "browserslist-config-baseline")`. With the root `package.json` pin and the library's
`"browserslist": ["extends browserslist-config-baseline"]`, browserslist for `packages/library/modules/core.js`
from the repo root gives Chrome/Edge 121, Firefox 122, Safari and iOS 17.2 (with `mobileToDesktop`, Chrome and
Firefox for Android 121 and 122). **From `/tmp`, the same file resolves to Firefox 123 and Safari 17.4**, and so does
the repo root with the pin removed. `baseline-browser-mapping` 2.11.20 and 2.11.23 both give the 2026-08-18 floor.
Research §A3's method over `web-features` 3.35.0 **and 3.38.0** gives the same seven versions.
`browserslist.loadConfig` finds no config at the root or in `apps/web`.

**(b) The pin reaches `eslint-plugin-compat`, which sees bare globals only.** Linted as
`packages/library/modules/probe.js` from the root:

    new ImageCapture()        compat/compat: ImageCapture is not supported in Safari 17.2, iOS Safari 17.2
    requestIdleCallback(f)    compat/compat: requestIdleCallback is not supported in Safari 17.2, iOS Safari 17.2
    window.ImageCapture       compat/compat: ImageCapture is not supported in Safari 17.2, iOS Safari 17.2
    win.ImageCapture · new win.ImageCapture() · Object.groupBy · Promise.withResolvers() · AbortSignal.any([])
    · el.checkVisibility()    (no compat/compat message)

From `/tmp` (no pin reached) `new ImageCapture()` draws only `no-undef` — the control: Safari 17.4 has it.

**(c) The stylelint plugin is not the pin.** Every identifier-shaped `css.properties.<prop>[.<value>]` compat key
of `web-features` 3.35.0 (2,356 rows) as a one-declaration rule, Widely meaning `baseline_low_date` + 30 months on
or before 2026-08-18, through the plugin alone at `available: "widely"`:

    plugin 1.4.5 · wider 37: mask-mode, mask-mode: alpha, mask-mode: luminance, mask-mode: match-source (+33 cursor values)
                 · narrower 10: offset-path: ray, offset-path: url, offset-position, offset-position: auto|bottom|center|left|normal|right|top
    plugin 1.4.6 · wider 37: the same 4 mask-mode rows (+33 cursor values) · narrower 0

`web-features` 3.38.0 has 2,368 such rows, and 1.4.6 passes 12 more it does not know (`flex-wrap: balance`,
`frame-sizing` and five values, `link-parameters` and `none`, `window-drag` and two values) — so bumping the dataset
is a floor decision the check makes visible, which is why `web-features` stays at 3.35.0. The plugin also passes
`@supports (animation-timeline: view()) { … }` and sees neither nesting nor vendor prefixes (planning, confirmed by
the check's rows below).

**(d) Tier 2, recomputed.** From 3.35.0, `baseline_low_date` + 30 months: backdrop-filter 2027-03-16 ·
text-wrap-balance 2026-11-13 · scrollbar-width 2027-06-11 · scrollbar-color 2028-06-12 · starting-style 2027-02-06 ·
details-name 2027-03-03 · fetch-priority 2027-04-29, all after the pin. **`masks` is high, low 2023-12-07, Widely
2026-06-07 — before the pin, so `mask-image` is Tier 1.** **`text-wrap-pretty` is `baseline: false`** in 3.35.0 and
3.38.0 (Chrome 117, Safari 26, no Firefox) — R-105 keeps it by name.

**(e) `size-limit`.** Run from the repo root, where it finds `@size-limit/file` in `devDependencies`:
`size-limit --json --limit "1 B" packages/library/modules/core.js` exits 1 and prints
`{"passed": false, "size": 2250, "sizeLimit": 1}` — brotli, its default. `bundle([], { core })` measures 2,308 B.

**(f) The check.** `node tools/check-baseline.mjs`, run by `pnpm test`:

    controls: ImageCapture refused at Safari 17.2 · a second notBaseline refused naming R-105 · an altered date refused
      naming both dates · size-limit at 1 B passed: false · the plugin against the pin, through stylelint.config.mjs:
      2356 rows: 0 wider, 0 narrower (refused by name: mask-mode; admitted: cursor values)
    the floor: chrome 121 · chrome_android 121 · edge 121 · firefox 122 · firefox_android 122 · safari 17.2 · safari_ios 17.2
    Tier 2: seven dates as (d); text-wrap-pretty: not Baseline on the pin, kept by R-105
    stylesheets: Tier 1, Tier 2, @supports (A3-16) and the three prefixes pass; 19 refusal rows each refused by the
      rule the story's matrix names; 3 sheets linted clean, 17 of Ghost's ignored
    size: main.js (core) is 2308 B brotli
    check-baseline: PASS

Each subject was then broken in place and restored, and each run exited 1 naming it: **the root pin removed** — the
ImageCapture control fails ("the pin did not reach eslint-plugin-compat") and the floor row prints browserslist's
unpinned Firefox 123 / Safari 17.4; **text-wrap-balance's `widely` set to 2026-11-14** — "baseline.json says widely
2026-11-14, web-features 3.35.0 says 2026-11-13"; **`mask-mode` removed from `plugin.refused`** — "wider than the pin:
css.properties.mask-mode, …alpha, …luminance, …match-source", and the `mask-mode: alpha` row; **`notBaseline` added
to backdrop-filter** — "carries notBaseline, and R-105 keeps text-wrap-pretty alone".

**(g) What this does NOT say.** No tool reads HTML, so `details-name` and `fetch-priority` are checked for their
dates only (DW-137, Story 7.8). At-rules, selectors, functions and units are not diffed against the pin. Tier 2's
conditions — no layout, contrast or interaction, a scrim behind `backdrop-filter` — are review rules no linter sees.

**(h) The review's executions (2026-09-14).** Five review layers, the real-infrastructure one re-running (b), (f) and
the Dev push's CI and Vercel evidence with a negative control each. Executed and settled: `settings.lintAllEsApis: true`
on `eslint-plugin-compat` changes nothing over the modules (`Object.groupBy`, `Promise.withResolvers` still pass);
`font-family: 'Inter', -apple-system, sans-serif` passes the prefix closure, and must — it is the export's stack, in
every frame — so it is now a legal row; an upper-case `display: -WEBKIT-BOX` is refused by the value list already.
Executed and NOT settled, now DW-139: through the real config, `@container style(--x: 1) { … }`,
`.a { color: if(style(--x: 1): red; else: blue); }`, `sibling-index()` and `random()` all pass — the plugin knows an
at-rule by its name only, and (c)'s diff covers `css.properties`; `web-features` 3.35.0 also carries `css.at-rules`,
`css.selectors` and `css.types` rows, none diffed. The review added three controls to the check (an entry whose `css`
names something other than its feature; `text-wrap-pretty` gaining a low date; `@supports (text-wrap: nowrap)` and
`(text-wrap: balance2)` refused), two preconditions (a pin that is not `YYYY-MM-DD`; a `BROWSERSLIST` or
`BROWSERSLIST_CONFIG` variable, which overrides every config file) and one guard in `eslint.config.js` — ESLint started
anywhere but the repo root throws, because the pin is read from the working directory (from `/tmp`: "eslint must run
from the repo root", exit 2). After the patches `pnpm check` is green and the check prints the same floor.

## 44. `{{t}}` over a locale file, recorded on both majors, and the catalog under Ghost's own formatter · 2026-09-14

Story 4.9 turned FR-Q6's catalog into code. Its whole contract rests on one premise — Ghost resolves a dotted key
from `locales/en.json` — which planning read in both releases' npm tarballs (`ghost@5.130.6`, `ghost@6.58.0`) and ran
under the libraries they pin, and which the Dev run then **recorded** on T3 (5.130.6, `ghost5.inflozo.com`) and T1
(6.58.0, `ghost6.inflozo.com`) before any code was written against it (AD-23). Command:
`python3 tools/probe/record-shim.py`; fixtures `packages/ghost-shim/fixtures/ghost{5,6}/index.json` and `post.json`,
group `TR` and the `verbatim` blocks; asserted per commit by `packages/ghost-shim/src/contract.test.ts`.

**(a) What Ghost does, read in source.** Identical in shape on both majors:

| Fact | 5.130.6 | 6.58.0 |
|---|---|---|
| A theme's i18n is fulltext mode; it reads `locales/<site locale>.json` and falls back to `en.json` only when that whole file is missing | `ThemeI18n.js:13-15,34-36`; `I18n.js:106-128` | `theme-i18n.js:13-15,34-36`; `i18n.js:99-121` |
| A dotted key is looked up as ONE key | `I18n.js:143-150`, `jp.stringify(['$', key])` | `i18n.js:139-142`, `get(strings, [key])` |
| A missing key, or an empty value, prints the key | `I18n.js:146,150` (`\|\| fallback`) | `i18n.js:132,142` |
| `new MessageFormat` sits outside the try; a format error renders "An error occurred" | `I18n.js:219-234` | `i18n.js:208-223,269-271` |
| Bundled `intl-messageformat` | 5.4.3 | 5.4.3 |
| `{{plural}}` replaces the FIRST `%` and returns an unescaped `SafeString` | `helpers/plural.js:30-36` | identical file |
| i18next is used only behind `themeTranslation`, a private labs flag | — | `helpers/t.js:33-55`; `shared/labs.js:42-51` |

**(b) What Ghost printed.** The probe theme shipped `locales/en.json` with a plain key, a flat dotted key, a
**nested** `probe` object, and the probe strings below; the site locale is `en` on both boxes. Every row is
character-identical on the two majors:

    TR|plain_control         {{t "Plain key"}}                                          Plain value, read from locales/en.json   ← the control
    TR|dotted_hit            {{t "probe.dotted_hit"}}                                   Dotted key, looked up as one key
    TR|nested_miss           {{t "probe.nested_miss"}}   (only probe: { nested_miss })  probe.nested_miss
    TR|missing_key           {{t "probe.no_such_key"}}                                  probe.no_such_key
    TR|params_path           {{t "probe.page_of" page=pagination.page pages=pagination.pages}}   Page 1 of 3
    TR|param_undefined       … pages=no_such_field                                      Page 1 of          (a hole)
    TR|param_omitted         {{t "probe.page_of" page=pagination.page}}                 An error occurred
    TR|minutes_reading_time  {{t "probe.reading_time" minutes=reading_time}}  (post)    0 min read   — the FIELD, API value 0; {{reading_time}} prints "1 min read"
    TR|date_param            {{t "probe.updated_on" date=(date updated_at format="D MMM YYYY")}}   Updated 20 Aug 2026
    verbatim t-escape-text   {{t "probe.escape"}}                                       Tom &amp; &lt;b&gt;Jerry&lt;/b&gt; &quot;said&quot; it&#x27;s
    verbatim t-escape-attr   <i title="{{t "probe.escape"}}">                           the same escape, inside the attribute
    verbatim t-param-html    {{t "probe.by" author="<b>A&B</b>"}}                       By &lt;b&gt;A&amp;B&lt;/b&gt;
    verbatim t-plural        {{plural pagination.total … plural=(t "probe.posts_many")}}   33 posts <i>many</i>   — markup survives

The recorder refuses to write a `TR` row unless `TR|plain_control` printed the file's value, and it restores the
previous theme (`casper` on both), reads it back as active, then deletes the probe theme and reads the theme list
back without it. `contract.test.ts` feeds `t()` the recorded locale file and asserts every row the shim renders; the
omitted param and `{{plural}}` are asserted as facts only Ghost produces.

**(c) Executed under the libraries, not on a site.** In the workspace, `intl-messageformat` 5.4.3 (root devDependency,
exact) with Node 24.18.1: `It's` and `'quoted'` survive; `It''s` renders `It's`; `{count, plural, one {#} other {#}}`
formats when `count` is given; `'{'`, `{` and `{a b}` throw; an omitted variable throws ("was not provided"); a number
prints as `String(n)`; `% post` is literal. `@formatjs/icu-messageformat-parser` **3.5.18** (the spine's "current",
installed in a scratch directory) **parses `'{'` as a literal `{`** and `It''s` as `It's`, and throws on `{` and
`{a b}` — so a validator built on it accepts an override 5.4.3 throws on (DW-142).

**(d) The check, first run.** `node tools/check-catalog.mjs`: every control failed naming its subject (a removed key,
a one-copy default, an order/mark/retirement change, a duplicate in the bytes, `It''s here` — "Ghost renders "It's
here" and the shim renders "It''s here"", a plural and `'{'` — each the throw, an unlocked credit key); then §3 and
`catalog.json` agreed in order and both directions, the format rules held, and every default rendered identically
under 5.4.3 and the shim's `t()`. It printed 151 keys in 14 namespaces, 42 js, 3 locked, 1 canvas, 11 retired — the
figures appendix-h1 §4 used to carry, which it no longer does. By hand in the working tree, then restored: deleting
`pagination.older` from `catalog.json` failed "in appendix-h1… and missing from catalog.json"; `nav.more` → `More…`
in the appendix only failed "the English default differs", naming both files.

**(e) The gscan harness.** `tools/stress/build.js` now writes `locales/en.json` from the catalog, every key but the
canvas one, and the archetypes carry `{{t}}` for every literal: `node gate.js theme` → gscan 4.49.7 and 6.4.2 both
**0 errors, 0 warnings**.

**(f) What this does NOT say.** No locale file was emitted by a compiler and no override was validated: `locales/`
emission, V3, V7, V9 and V10 are Epic 7's (Stories 7.5, 7.6, 7.12). The site locale was `en` on both boxes, so the
file-level fallback of (a) row 1 is read in source, not recorded — and it contradicts FR-Q6's sentence that Ghost
"falls back to `en` for any key the active locale does not resolve": the fallback is to the **file**, only when
`<locale>.json` is absent, never per key (VERIFY-AT-BUILD row 32, Story 7.12). The "whole-page 500" for a
constructor throw is read in source, not observed; §15j saw a 400 for a template error at upload.

## 45. The pilots' Ghost rows, recorded on both majors, and the snapshot check's first run · 2026-09-15

Story 4.10 authors the five pilot sections (PRD §8, R-108) and renders `data-members` and `data-if` / `data-else` on
both emitters. Planning read the facts in both releases' npm tarballs (`ghost@5.130.6`, `ghost@6.58.0`) and in Portal
(`@tryghost/portal` 2.51.5 and 2.69.339, the `~2.51` / `~2.69` pins in `core/shared/config/defaults.json`), and executed
a no-param partial under Handlebars 4.7.9; the Dev run then **recorded** the rows it could on T3 (5.130.6,
`ghost5.inflozo.com`) and T1 (6.58.0, `ghost6.inflozo.com`) before any runtime code was written against them (AD-23).
Command: `python3 tools/probe/record-shim.py`; fixtures `packages/ghost-shim/fixtures/ghost{5,6}/index.json` and
`index-page-2.json`, group `PILOT`, with the new partial `tools/probe/theme-shim/partials/probe-card.hbs`
(`{{title}}@first={{@first}};`); asserted per commit by `packages/ghost-shim/src/contract.test.ts`.

**(a) What Ghost printed.** Both majors, signed out, the probe theme active (previous theme `casper` restored and read
back as active; the probe theme deleted and read back as gone, on both):

    PILOT|partial_noparam  {{#foreach posts limit="2"}}{{> "probe-card"}}{{/foreach}}   page 1: PROBE Gated Post@first=true;On typography and restraint@first=false;
                                                                                          page 2: Ten years of one layout@first=true;The paragraph is the unit@first=false;
    PILOT|nav_items        {{#foreach @site.navigation}}{{label}}={{url}};{{/foreach}}  6: Essay=/;Notes=/;Inflozo=/;   5: Ghost 5 Home=/;Ghost 5 About=/;
    PILOT|if_member_paid   {{#if @member.paid}}PAID{{else}}NOT_PAID{{/if}}              NOT_PAID
    PILOT|if_logo          {{#if @site.logo}}LOGO{{else}}NO_LOGO{{/if}}                 NO_LOGO   (neither box has a logo; SITE|logo is empty)
    PILOT|if_self_signup   {{#if @site.allow_self_signup}}ASK{{/if}}                    ASK       (MEMBER|allow_self_signup is true)
    PILOT|get_latest       {{#get "posts" limit="1" order="published_at desc"}}…{{/get}} PROBE Gated Post — the feed's first card

**(b) The finding the recording made.** A no-param partial inside `{{#foreach}}` renders against the ROW, `@first`
included, as `foreach.js:88-91` reads — the case A17 #1 is in the set for holds. But **`{{url}}` inside
`{{#foreach @site.navigation}}` is not the item's field: it printed `/` for every item on both majors**, while the same
loop's `{{this.url}}` (group `raw-nav-items`) printed `/essay/`, `/notes/` and `https://inflozo.com`. The bare name is
Ghost's `url` helper, which recognises a navigation item only when it carries `slug` and `current` — which only
`{{navigation}}`'s own partial adds — and otherwise prints the site root. Story 4.6's context recording had carried
the same `/` since 2026-09-14 and read it as proof of the field. `matrix.json` now types `navigation.url` as `helper`
with that note, so `bindable` refuses it, and A1 #1 links its nav through `data-helper="navigation"` (Ghost's own
`<ul class="nav">`, recorded since Story 4.3). The signed-in member arms stay cited, not recorded: creating a member is
outside the recorder's writes (spec Ask First), and `update-local-template-options.js:25-37` (5) / `:27-39` (6) is the
source for `@member` and `@member.paid`.

**(c) Read, not recorded.** `allow_self_signup` is `members_signup_access === 'all'` and members are enabled when it is
not `'none'` (`SettingsHelpers.js:22-32` on 5, `settings-helpers.js:22-32` on 6), so self-signup implies members.
Portal submits `input[data-members-email]`'s value and writes `data-members-error` (both Portal builds'
`umd/portal.min.js`; Ghost 5's own signup card, `signup-renderer.js:19-31`). `{{#match a ">" b}}` compares numbers and
`{{page_url n}}` takes a page number (`match.js`, `page_url.js:11-16`), which is what R-109 declined to build on.

**(d) The snapshot check, first run.** `node tools/check-snapshots.mjs` (Node 24.18.1): its six controls each failed on
the subject handed to it — one class changed in a pilot (naming `template.hbs` and the first differing line), a
missing snapshot, a snapshot with no design, a `title` binding added to A1 #1 at `default.hbs`, A24 #1 at `index.hbs`
(FR-H7, naming `title`) and A17 #1 at `post.hbs` (R-7). Then every design validated, returned `[]` from
`checkBindings` at each of its targets, rendered on both emitters, and produced one theme text across its targets;
`--update` wrote the snapshots and the next run passed. The check prints its totals and stores none.

**(e) What this does NOT say.** No theme was compiled or deployed (Epic 7, the joint gate Story 7.35), no pixel was
compared (Story 4.11), and no signed-in member was rendered by Ghost. Nor was the other arm of two rows: neither box
has a logo and both allow self-signup, so `{{#if @site.logo}}`'s LOGO arm and `{{#if @site.allow_self_signup}}`'s
empty arm were never printed by Ghost — the contract test derives their expectation from the box's own site row and
cannot tell. A snapshot is the runtime's text with
content and controls at their defaults — not a compiled `partials/sections/…` file.

## 46. Member-state preview — the member object, `{{#has}}`, the announcement audience and `gift`, read in source on both majors · 2026-09-21

Story 5.14 builds FR-D16's View as. Its planning read four facts in both releases' npm tarballs, and the Dev run read
them again with the commands below (2026-09-21) — read-in-source under standing rule 1, not recorded on T1 or T3: no
member was created on either box (outside every recorder's writes, as §45(e) says of the signed-in arms), and until Story
5.18 the canvas previews the bundled publication rather than a connected site. Command, into a scratch directory:

    curl -sSL https://registry.npmjs.org/ghost/-/ghost-5.130.6.tgz | tar -xz -C 5
    curl -sSL https://registry.npmjs.org/ghost/-/ghost-6.58.0.tgz | tar -xz -C 6

**(a) The member object — `core/frontend/services/theme-engine/middleware/update-local-template-options.js`**, lines
`:25-38` on 5.130.6 and `:27-40` on 6.58.0. The block is **character-identical**; `diff` of the two files differs only in
the `url-utils` import, 6's `admin_url` and 6's `getHelperDeduplication` query cache:

```js
const member = req.member ? {
    uuid: req.member.uuid,
    email: req.member.email,
    name: req.member.name,
    firstname: req.member.name && req.member.name.split(' ')[0],
    avatar_image: req.member.avatar_image,
    subscriptions: req.member.subscriptions && req.member.subscriptions.map((sub) => { … }),
    paid: req.member.status !== 'free',
    status: req.member.status
} : null;
```

**Finding.** Exactly R-4's eight fields, and `null` when no member is signed in. `paid` is `status !== 'free'`, so every
status but `free` is a paying member to a theme — which is why View as offers three visitors and no fourth: `comped`
previews as Paid, and so does (d)'s `gift`. The line range R-4 and Story 5.14's spec cite, `:27-40`, is 6.58.0's; on
5.130.6 the same block is `:25-38`.

**(b) `{{#has any="@member"}}` — `core/frontend/helpers/has.js:128`**, identical on both majors:

```js
const data = _.pick(options.data, ['site', 'config', 'labs']);
```

and `evaluateList` (`:109-119`) looks an `@`-path up in that `data` alone (`_.has(data, prop.replace(/@/, ''))`). **Finding.**
`@member` is never in it, so `{{#has any="@member"}}` is false for every visitor on both majors and can never test for a
signed-in one — FR-D16's rule, now with its line. Neither emitter writes a `{{#has` (`core.ts:480` and `:1492` say so),
and the only one in the repository is a recording row of the probe theme (`tools/probe/theme-shim/index.hbs:63`).

**(c) The announcement bar's audience** — 5.130.6 `core/server/services/announcement-bar-service/AnnouncementBarSettings.js`
and 6.58.0 `…/announcement-bar-settings.js`, `:35-41`, identical but for the `require` path of the values file:

```js
if (visibilities.includes(AnnouncementVisibilityValues.VISITORS) && !member) {
    announcement = announcementContent;
} else if (visibilities.includes(AnnouncementVisibilityValues.FREE_MEMBERS) && (member?.status === 'free')) {
    announcement = announcementContent;
} else if (visibilities.includes(AnnouncementVisibilityValues.PAID_MEMBERS) && (member && member.status !== 'free')) {
    announcement = announcementContent;
}
```

**Finding.** `paid_members` means any status but `free`, so a comped (and on 6 a gift) member sees a paid-members bar —
the same line as (a). Story 5.21's strip follows View as with exactly these three audiences.

**(d) `gift`, a status no Inflozo document named** — `core/server/data/schema/schema.js`, `members.status`:
`isIn: [['free', 'paid', 'comped']]` on 5.130.6 (`:449`) and `isIn: [['free', 'paid', 'comped', 'gift']]` on 6.58.0
(`:440`); and 6.58.0's `core/server/services/members/members-api/services/member-bread-service.js:135`,
`if (member.status === 'comped' || member.status === 'gift') {`, which builds a gift member a non-Stripe subscription
named "Gift subscription". **Finding.** Ghost 6 has a fourth member status. Through (a) it is `paid: true`, so it previews
as Paid like `comped`; FR-D16 and Appendix B now say so.

**(e) What this does NOT say.** Nothing here was rendered by Ghost: no signed-in member exists on either probe box, so
every member arm is read, not recorded. `checkPostAccess` (`members/content-gating.js`), which decides what a visitor
may READ, was not read — it is Story 5.20's, with the gated-body indicator and DW-128. And no emitter changed: the canvas
previews the tier through Story 4.10's `data-members`, whose truth table is `agreement.test.ts`'s and whose theme arms
are `tools/check-snapshots.mjs`'s, both untouched by Story 5.14.

## 47. `core` run from the editor's realm against the canvas window raises no CSP violation — recorded on production · 2026-09-22

Story 5.15 makes the editor run `core` itself, from its own bundle, against the canvas iframe's window (`apps/web/lib/
behaviours.ts`, DW-136). The canvas document carries no script and no nonce, and both documents carry the app's nonce
policy with no `'unsafe-eval'` (§ the CSP row). "Code in the editor's realm acting on the canvas window compiles nothing
in the canvas, so its policy has nothing to refuse" was reasoned at Create and executed here, under standing rule 1, by
`tools/probe/run-verify-editor.cjs` steps 5 and 91 against `https://app.inflozo.com`.

**Runs.** Dev (2026-09-22) at `1e147c74`, deployment `dpl_HyjusRNeW4sCdTqdzjtn61v1z1JR`; Review (2026-09-22) at
`61290c1b`, deployment `dpl_HrwUpJ5JN6yNBC2aeVyJSvrN6reM`, both READY and both the checkout's HEAD. Each run: 0 FAIL,
535 PASS, first attempt. The command, keys by name: `SUPABASE_URL SUPABASE_SECRET_KEY VERCEL_TOKEN VERCEL_TEAM_ID
VERCEL_PROJECT node tools/probe/run-verify-editor.cjs`, Node 24.18.1.

**(a) Violations.** Step 5's scripted session listens for `securitypolicyviolation` in BOTH documents across the whole
walk, and since Story 5.15 that session includes `core` running from the editor while designing and in Preview — in by
the pill and by `P`, out by Back to editing, `Esc` and `P`, at Desktop and at Mobile, with a link, a submit and typing
in Preview. Recorded: **zero events in either document** (`[]`), both runs.

**(b) The mounts, read back.** Step 91 reads `js-enabled` on every `[data-module]` in the canvas: while designing
`{ bar: false, form: false, mounts: 2, enabled: 0 }` (Rail's `nav-drawer` and the Inline Row's `member-form`, both held
still at rest); in Preview `{ bar: true, form: true, mounts: 2, enabled: 2 }`; back to editing `enabled: 0` again. So
`core` really ran in the canvas document from the editor's side, and the editing rule really held.

**(c) The controls (standing rule 2).** `new Function('')` throws `EvalError` in each document from a script carrying
its own nonce; **`eval('1')` called from the editor on the canvas `contentWindow` throws `EvalError` under the canvas's
policy** (the new control: had the parent realm been able to compile in the child, (a)'s zero would mean nothing); and
the recorder saw one refusal from each document (`/projects/<id>` and `/canvas`, directive `script-src`), so its zero is
a result. Step 8's axe scan of Preview: zero violations, behind its planted `image-alt` control.

**What this does NOT say.** No behaviour module exists yet, so what ran was `core` and its no-op stand-ins
(`behaviours.ts`, FR-G7(2)); the first real module file is measured by its own category story. The PAUSED chip was not
drawn on production — the shipped library has no held-still part that moves by itself (R-175) — and its look is the
keyboard journey's, in CI, on controls fixture 1. T1 and T3 were not touched at Review: `core.js` is byte-identical to
the Dev commit's, whose `run-verify-core.py` run (22 of 22 rows on both majors) stands.

## 48. Page 2 — which template Ghost renders at `/page/N/`, the page's address, its pager and its 404, read in source on both majors; and `template_key_shape` widened on production · 2026-09-22

Story 5.16 makes page 2 of a paginated canvas visible and designable (FR-D21, R-176 to R-180). Its Create run read
these facts in both releases' npm tarballs, and the Dev run read them again with the commands below (2026-09-22) —
read-in-source under standing rule 1; the recorded rows cited are Story 4.10's, captured on T1 and T3 on 2026-09-14
(`packages/library/contexts/fixtures/ghost{5,6}.json`, `tools/probe/record-contexts.py`). Command, into a scratch
directory:

    curl -sSL https://registry.npmjs.org/ghost/-/ghost-5.130.6.tgz | tar -xz -C 5
    curl -sSL https://registry.npmjs.org/ghost/-/ghost-6.58.0.tgz | tar -xz -C 6

**(a) Which template renders `/page/2/` — `core/frontend/services/rendering/templates.js:67`**, identical on both
majors:

```js
if (routerOptions.frontPageTemplate && (requestOptions.path === '/' || requestOptions.path === '/' && requestOptions.page === 1)) {
    templateList.unshift(routerOptions.frontPageTemplate);
}
```

with `frontPageTemplate: 'home'` set by the collection router (5.130.6 `routing/CollectionRouter.js:107`, 6.58.0
`routing/collection-router.js:117`). **Finding.** `home` is put first only when the path is exactly `/`, so `/page/2/`
renders `index.hbs`: Home's page 2 is `index.hbs`, and the canvas renders it there. Recorded, both majors: `/` →
`home.hbs` and `/page/2/` → `index.hbs` (`ghost5.json`, `ghost6.json`, the `template` of each page row).

**(b) An archive keeps ONE file on every page, and page 2 on is `paged`.** `getEntriesTemplateHierarchy` (`:48-72`)
builds `tag-{slug} → tag → index` (and the author's) whatever the page number, so there is no second archive file to
design; `core/frontend/services/rendering/context.js` pushes `paged` when `pageParam > 1` (5.130.6 `:35-36`, 6.58.0
`:32-33`). **Finding.** An archive's page-2 design has to live inside that one file, behind `{{#is "paged"}}` — which is
why Tag and Author store their page 2 under keys of their own (`tag-paged`, `author-paged`, R-178) and Story 7.3
compiles the branch.

**(c) `nav-current` is an exact match — `core/frontend/helpers/tpl/navigation.hbs:3`** is
`<li class="{{link_class for=(url) class=(concat "nav-" slug)}}">`, and `core/frontend/services/theme-engine/handlebars/
utils.js` — `diff` of the two majors' files prints nothing — decides the class: `_urlMatch` (`:21-30`) strips a leading
and a trailing slash from both and compares them for equality; `buildLinkClasses` pushes `nav-current` on that match
(`:61`) and otherwise `nav-current-parent` when `_urlParentMatch` (`:33-50`) finds the item's path a prefix of the
location's (`:63`). **Finding.** On `/page/2/` the `/` item compares `''` with `page/2` and gets `nav-{slug}` alone — no
`nav-current` and no `-parent` (its one part, `''`, is not `page`); on an archive's page 2 that archive's own item gets
`nav-current-parent`, which `ghost-shim`'s `navigationItems` does not draw (a DW). Recorded on T3: `/` draws
`nav-ghost-5-home nav-current`, and `/page/2/`, both posts, the page, `/tag/archive/`, `/author/priya-raman/` and the 404
draw `nav-ghost-5-home` ALONE (`ghost5.json`; T1's menu carries no `/` item). So the canvas is right to mark Home on
Home's page 1 only — and wrong while Post, Page and 404 are still handed `/` (a DW; the archives are fixed by this story).

**(d) The pager's links — `core/frontend/helpers/page_url.js:16`** calls `getPaginatedUrl(page, options.data.root)`,
`core/frontend/meta/paginated-url.js:4-36`, identical on both majors: the base is whatever precedes `/page/N/`
(`baseUrlPattern = new RegExp('(.+)?(/page/\\d+/)')`, `:15`) or the URL itself on page 1, and `prev` on page 2 is `/`
joined to that base. **Finding.** On `/tag/news/page/2/` the Newer link is `/tag/news/` and the Older link
`/tag/news/page/3/`; an archive's pager is based on the archive, never on `/` — the other half of DW-218, fixed by
`templateContext`'s `paginationBase` (`orbit-weekly.test.ts` holds it to the shim's `pageUrl`).

**(e) Past the last page is a 404 — `core/frontend/services/routing/controllers/channel.js:56`** and `collection.js:56`,
identical on both majors: `if (pathOptions.page > result.meta.pagination.pages) { return next(new errors.NotFoundError(…)) }`.
**Finding.** Where a list fits on one page Ghost serves no page 2, so the editor offers none (R-176); on the bundled
publication that is every writer's archive and every tag but two (`orbit-weekly.test.ts` derives which).

**(f) What no canvas reads.** `core/frontend/helpers/body_class.js` adds `home-template` only in the `home` context
(`:21-22`, whose pattern is `^\/$`, `context.js` 5.130.6 `:20`, 6.58.0 `:17`) and `paged` from page 2 on (`:44-45`);
`core/frontend/meta/title.js:22-23` adds ` (Page N)`. No section design reads either, so the canvas renders none.

**(g) The Schema phase, on production** (`SUPABASE_DB_POOLER_URL`, PostgreSQL 17.6, 2026-09-22 — R-99, pushed alone as
`c8eff23d`). `pg_constraint` before: both `template_key_shape` checks list `site · home · index · post · page · tag ·
author · error · private` plus the `custom:` pattern. In a transaction that was ROLLED BACK, on the same database:

```
before the apply           index INSERTS on both tables · tag-paged and author-paged REFUSED 23514 (template_key_shape)
applied, one transaction   both constraints read back listing tag-paged and author-paged, convalidated true
after the apply            index, tag-paged and author-paged INSERT on both tables
                           home-paged and tag-page still REFUSED 23514 — the control
rows left behind           0 on project_templates, 0 on project_template_prefs
```

`bash supabase/tests/run-rls-gate.sh` exits 0 with the migration and `SCHEMA.sql` agreeing, its Story 5.16 block
green; with the migration withheld (a scratch copy of `supabase/`, `INFLOZO_ARCH_DIR` at the prior `SCHEMA.sql`) it
aborts at that block with `23514`, exit 3.

**What this does NOT say.** Nothing above was rendered by Ghost for this story: the recorded rows are Story 4.10's.
Review's read-only `GET /page/2/` on T1 and T3 — no key, nothing written — was the one execution this section still
owed, and it landed at Review:

**(h) Executed at Review (2026-09-22), read-only public `GET`, no key, on both test servers.**
- **T3 `ghost5.inflozo.com` (5.130.6).** `/` → 200 with `<li class="nav-ghost-5-home nav-current">` for the `/` item —
  the control: on page 1 the home item DOES carry `nav-current`. `/page/2/` → 200 with `<li class="nav-ghost-5-home">`
  for the same item — **no `nav-current`**, (c) as read. Its pager: `<link rel="prev" href="https://ghost5.inflozo.com/">`
  and `<a class="newer-posts" href="/">` — `pagination.prev` is `/`, (d) as read; on `/`, `rel="next"` and
  `older-posts` point at `/page/2/`. `/page/999/` → **404**, (e) as read.
- **T1 `ghost6.inflozo.com` (6.58.0).** `/` → 200, `/page/2/` → 200 with `rel="prev"` → `https://ghost6.inflozo.com/`
  and `newer-posts` → `/`; `/page/999/` → **404**. **T1's navigation holds no `/` item** (its items are the site's own
  five pages), so the `nav-current` claim is testable on T3 alone — which is why the spec words it "where the site's
  menu holds `/`".
- **Two things to know before grepping either page for a class.** Ghost writes the item's class from its LABEL, slugged
  — `nav-ghost-5-home`, never a literal `nav-home` — so "the item gets only its own class" means that slug class; and
  on T3's `/` the Portal item (`href="#/portal/"`) also carries `nav-current`, because a fragment link matches the page
  it is on. Neither is this story's, and neither moves (c): the `/` item alone is what the shim's `nav-current` is
  about.

## 49. `{page_number}` — the page-1 guard executed on both majors, and why the emitted constant spells `pagination` and not `@root` · 2026-09-23

**Command.** `python3 tools/probe/record-page-number.py` — one theme upload per server (a second only where the first is refused or never served) and two activations, the previous theme restored in a `finally` and re-read to prove it; no content, no setting and no key written.

**Why.** Story 5.16a emits ONE constant Handlebars expression into user text (AD-5's first deliberate exception), guarded so page 1 prints nothing (R-186). The guard — `#if` on `pagination.prev` — was read in Ghost's source on both majors (bookshelf-pagination assigns only `next` on page 1, so `prev` is literally `null` there) and controlled locally under express-hbs 2.5.0. Standing rule 1 says that is a hypothesis until it is executed against a real Ghost. This is that execution, and every marker is in `default.hbs` — the layout, where a site-wide section compiles (R-180) and the hardest place for `pagination` to reach.

### (a) gscan refuses `@root` as an ERROR on both majors — so the emitted constant cannot spell it

- with the `@root` markers: Ghost 5.x via gscan 4.49.7 — GS120-NO-UNKNOWN-GLOBALS / 1 warnings · Ghost 6.x via gscan 6.4.2 — GS120-NO-UNKNOWN-GLOBALS / 1 warnings
- with them removed: Ghost 5.x via gscan 4.49.7 — 0 errors / 1 warnings · Ghost 6.x via gscan 6.4.2 — 0 errors / 1 warnings

`GS120-NO-UNKNOWN-GLOBALS` is the one error code the gate reports — `gate.js` counts by rule, so "ERRORS 1" is one rule refusing, not one path; the recorded message is *"`{{@root.pagination.page}}` is not a known global"*, and the probe theme carries four `@root` paths, each of which the rule's source refuses (review, 2026-09-23: "fires four times" was inferred from the source, not counted in the output). Read in gscan's own source at both bundled versions — `lib/ast-linter/rules/internal/scope.js:5-13`, byte-identical in gscan 4.49.7 (Ghost 5) and 6.4.2 (Ghost 6) — the allow-list is `@site`, `@member`, `@setting`, `@config`, `@labs`, `@custom`, `@page` and `{{#foreach}}`'s own data variables, and `isOnAllowlist` tests `parts[0]` alone, so no `@root.…` path can pass. `lint-no-unknown-globals.js` checks a block helper's PARAMS, so `{{#if @root.pagination.prev}}` is refused as well as the value.

**And the refusal is gscan's alone — Ghost itself served the `@root` theme on both boxes**, as the verdict lines below record, so the expression is CORRECT at runtime and unshippable by the product's own standard: `tools/stress/gate.js` must report 0 errors on both majors for every theme we emit (AD-34), and a Ghost admin marks a theme carrying a fatal gscan error invalid. **Finding: the emitted constant is `{{#if pagination.prev}}{{pagination.page}}{{/if}}`** — the same guard, one qualifier shorter, and the only spelling that is both correct in `default.hbs` and gscan-clean. The spec's Design Note preferred `@root` for a reason (d) measures and prices at zero.

### (b) T3 `ghost5.inflozo.com` (5.130.6)

**Ghost's own verdict on the upload.** `root` theme → upload HTTP 200, activated and SERVED

| Address | HTTP | `{{pagination.page}}` | `{{pagination.prev}}` | **plain guard** | `{{@root.…page}}` | `{{@root.…prev}}` | **@root guard** | in-loop `{{title}}` | in-loop `{{pagination.page}}` | in-loop `{{@root.…page}}` |
|---|---|---|---|---|---|---|---|---|---|---|
| `/` — list page 1 | 200 | `1` | *(empty)* | *(empty)* | `1` | *(empty)* | *(empty)* | `PROBE Gated Post` | *(empty)* | `1` |
| `/page/2/` — list page 2 | 200 | `2` | `1` | `2` | `2` | `1` | `2` | `Ten years of one layout` | *(empty)* | `2` |
| `/page/3/` — list page 3 | 200 | `3` | `2` | `3` | `3` | `2` | `3` | `On dependable dullness` | *(empty)* | `3` |
| `/a-brief-history-of-the-sidebar/` — a post | 200 | *(empty)* | *(empty)* | *(empty)* | *(empty)* | *(empty)* | *(empty)* | — | — | — |
| `/member-home-preview/` — a public page | 200 | *(empty)* | *(empty)* | *(empty)* | *(empty)* | *(empty)* | *(empty)* | — | — | — |
| `/inflozo-probe-no-such-page/` — the 404 | 404 | *(empty)* | *(empty)* | *(empty)* | *(empty)* | *(empty)* | *(empty)* | — | — | — |

### (c) T1 `ghost6.inflozo.com` (6.58.0)

**Ghost's own verdict on the upload.** `root` theme → upload HTTP 200, activated and SERVED

| Address | HTTP | `{{pagination.page}}` | `{{pagination.prev}}` | **plain guard** | `{{@root.…page}}` | `{{@root.…prev}}` | **@root guard** | in-loop `{{title}}` | in-loop `{{pagination.page}}` | in-loop `{{@root.…page}}` |
|---|---|---|---|---|---|---|---|---|---|---|
| `/` — list page 1 | 200 | `1` | *(empty)* | *(empty)* | `1` | *(empty)* | *(empty)* | `PROBE Gated Post` | *(empty)* | `1` |
| `/page/2/` — list page 2 | 200 | `2` | `1` | `2` | `2` | `1` | `2` | `Ten years of one layout` | *(empty)* | `2` |
| `/page/3/` — list page 3 | 200 | `3` | `2` | `3` | `3` | `2` | `3` | `On dependable dullness` | *(empty)* | `3` |
| `/a-brief-history-of-the-sidebar/` — a post | 200 | *(empty)* | *(empty)* | *(empty)* | *(empty)* | *(empty)* | *(empty)* | — | — | — |
| `/member-home-preview/` — a public page | 200 | *(empty)* | *(empty)* | *(empty)* | *(empty)* | *(empty)* | *(empty)* | — | — | — |
| `/inflozo-probe-no-such-page/` — the 404 | 404 | *(empty)* | *(empty)* | *(empty)* | *(empty)* | *(empty)* | *(empty)* | — | — | — |

### (d) What it means

- **R-186 holds.** The guard prints nothing at `/`, the page's own number from `/page/2/` on, and nothing on a post, a standalone page and the 404 — identically on both majors.
- **R-183 comes free.** Ghost leaves `pagination` off post, page and the 404 entirely, and Handlebars renders a missing path as the empty string rather than throwing (it compiles with `{preventIndent: true}` alone — no `strict`, no `assumeObjects`).
- **`{{pagination.page}}` resolves in `default.hbs`.** express-hbs renders the page template and then the layout with the SAME locals object, so the layout sees the response root.
- **The one place the two spellings differ is inside `{{#foreach}}`**, and the table measures it: the in-loop `{{title}}` control prints, so the block ran, and `{{pagination.page}}` is empty inside it while `{{@root.pagination.page}}` is not. That is Handlebars, not Ghost — a path lookup does not walk out to the parent context. **It costs nothing today: no design in the library puts a `data-prop` inside a `data-repeat`** (the authored-array props a design does repeat are expanded by `expandItems` on BOTH emitters, never as `{{#foreach}}`), so the emitted constant never lands inside one. `docs/section-authoring.md` says so where an author would need to know it.

**What this does NOT say.** Nothing here was rendered through Inflozo's own emitter: the markers are the raw expressions, written by hand into a probe theme. That the emitter produces exactly this string, once per occurrence and with every other character of user text escaped, is `agreement.test.ts`'s and `ad36.test.ts`'s, per commit.

## 50. `edit_locks` — the compare-and-swap, the take-over guard and Realtime broadcast, executed on the real Supabase project · 2026-09-23

`python3 tools/probe/record-edit-lock.py`. Story 5.17. The first execution of FR-D18's protocol and of `addendum.md:45`'s transport claim — MEASUREMENTS.md carried no occurrence of "realtime" or "broadcast" before this. One throwaway account and two projects of its own, created and deleted in a `finally`; two real GoTrue sessions of that one account, because the lock is one person's devices negotiating with each other. Every write below went through the `authenticated` role under RLS and the column grants — never the service key.

### (a) The protocol, step by step

| Step | Verdict | What the real project answered |
|---|---|---|
| `filtered-update/hit` | **PASS** | HTTP 200, 1 row(s) returned |
| `filtered-update/miss` | **PASS** | HTTP 200, 0 row(s) returned, unsynced_edits still 7 |
| `cas-race/control` | **PASS** | uncontended CAS 1 -> 2: HTTP 200, 1 row(s) |
| `cas-race/one-wins` | **PASS** | both fired at 2 -> 3: session 0 HTTP 200 1 row(s) in 362 ms · session 1 HTTP 200 0 row(s) in 836 ms · the row now holds racer-0 at generation 3 |
| `takeover-guard/refused` | **PASS** | HTTP 403, SQLSTATE 42501; the holder is still racer-0 at generation 3 |
| `takeover-guard/control` | **PASS** | the same holder change at generation 3 -> 4: HTTP 200, 1 row(s) |
| `insert-grant/named-refused` | **PASS** | INSERT naming lock_generation: HTTP 403, SQLSTATE 42501 |
| `insert-grant/defaults-to-1` | **PASS** | plain INSERT: HTTP 201, lock_generation 1 |
| `insert-grant/second-is-23505` | **PASS** | a second INSERT for the same project: HTTP 409, SQLSTATE 23505 |
| `realtime/public` | RECORD | subscribed, received in 23 ms, payload intact, and a message on another project's channel did NOT arrive |
| `realtime/private` | RECORD | subscribed=False received=None isolated=None — CHANNEL_ERROR: Unauthorized: You do not have permissions to read from this Channel topic: lock:23d50c0d-4b64-42ab-aaab-50905922f863 |

### (b) What it means

- **The CAS is expressible through PostgREST, so FR-D18 needs no migration and Story 5.17 has no Schema phase.** `PATCH /edit_locks?project_id=eq.<id>&lock_generation=eq.<N>` with `Prefer: return=representation` returns the row it changed and an EMPTY ARRAY — HTTP 200, not an error — when the filter misses. The empty array is the whole protocol: it is how a session learns it was beaten without a second round trip.
- **Two sessions racing the same CAS produce exactly one winner.** Postgres re-evaluates the `WHERE` after the row lock is released under READ COMMITTED, so the loser's filter no longer matches and it changes nothing. No advisory lock, no `security definer` function and no serializable retry is needed.
- **`guard_lock_takeover` is live and answers `42501`** to a holder change at an unchanged generation, which PostgREST surfaces as HTTP 403 with the SQLSTATE in the body. The displaced device's detection signal therefore cannot be routed around by a client.
- **`lock_generation` is genuinely outside the INSERT grant**: an INSERT that names it is refused, a plain INSERT defaults it to 1, and a second INSERT for the same project is `23505` — the matrix's fall-through to the CAS path, executed.

### (c) Realtime broadcast

- **A public channel `lock:<project id>` WORKS.** Subscribed, the message arrived in **23 ms** with its payload intact, and a message sent on ANOTHER project's channel did not arrive — the isolation control, without which "it was received" proves only that something arrived.
- **A private channel is REFUSED.** subscribed: `False` — `CHANNEL_ERROR: Unauthorized: You do not have permissions to read from this Channel topic: lock:23d50c0d-4b64-42ab-aaab-50905922f863`.

**No publication and no Postgres Changes are involved.** Broadcast is ephemeral pub/sub over the Realtime socket; nothing is read from WAL, so nothing here would have needed a migration on the publication. **A PRIVATE channel is a different matter**: Realtime authorises it against `realtime.messages`, this project has no policy there, and adding one is a migration — which is the Ask First the spec names. A PUBLIC channel needs no policy and carries the opposite cost: the topic is `lock:<project id>`, so anyone holding the publishable key and a project id could join it and watch the nudges go by.

### (d) What this does NOT say — and it decides the story

Every call above was made by a **Node script holding a user access token**. The app has no such thing in the browser: `apps/web/lib/supabase/server.ts` is "THE ONLY PLACE A SUPABASE CLIENT IS MADE", there is no `NEXT_PUBLIC_*` key, and `lib/supabase/cookies.ts` sets the session cookie `httpOnly: true` precisely because "this app has none, so the cookie is closed to script". So the **browser cannot open a Realtime socket and cannot PATCH PostgREST directly** without a browser-side client, a public key and a script-readable session — none of which exists, and each of which is an architectural change the owner has not been asked for.

The CAS is unaffected: it runs from a **route handler under the user's own session** (`projects/[id]/sync/route.ts`'s shape), which is the same `authenticated` role, the same RLS and the same grants this section executed. Realtime's middle transport layer is the part that has nowhere to live, and it is put to the owner rather than invented.

## 51. The Content API from a browser — CORS, `formats=mobiledoc` as "no body", and Ghost's brute limiter, executed read-only on both majors · 2026-09-24

`env $(grep -E '^GHOST[56]_(URL|CONTENT_API_KEY)=' tools/probe/.env | xargs) python3 tools/probe/record-content-api.py`. Story 5.18. Every request carried `Origin: https://app.inflozo.com` and `Accept-Version: v5.0` — the two headers the editor's reads carry — and nothing was written to either server. The facts were read in Ghost's source on both majors at the spec's Create; this is their execution (standing rule 1).

### (a) Step by step

| Server | Step | Verdict | What Ghost answered |
|---|---|---|---|
| T3 ghost5 | `control` | **PASS** | `settings/` with the real key: HTTP 200 |
| T3 ghost5 | `cors/posts` | **PASS** | 200 → `access-control-allow-origin: *` · a key Ghost never issued → HTTP 401 UnauthorizedError · "Unknown Content API Key", `access-control-allow-origin: *` |
| T3 ghost5 | `cors/pages` | **PASS** | 200 → `access-control-allow-origin: *` · a key Ghost never issued → HTTP 401 UnauthorizedError · "Unknown Content API Key", `access-control-allow-origin: *` |
| T3 ghost5 | `cors/tags` | **PASS** | 200 → `access-control-allow-origin: *` · a key Ghost never issued → HTTP 401 UnauthorizedError · "Unknown Content API Key", `access-control-allow-origin: *` |
| T3 ghost5 | `cors/authors` | **PASS** | 200 → `access-control-allow-origin: *` · a key Ghost never issued → HTTP 401 UnauthorizedError · "Unknown Content API Key", `access-control-allow-origin: *` |
| T3 ghost5 | `cors/settings` | **PASS** | 200 → `access-control-allow-origin: *` · a key Ghost never issued → HTTP 401 UnauthorizedError · "Unknown Content API Key", `access-control-allow-origin: *` |
| T3 ghost5 | `cors/preflight` | **PASS** | OPTIONS → HTTP 204, `access-control-allow-origin: *`, `access-control-allow-headers: accept-version`, `access-control-max-age: 86400` |
| T3 ghost5 | `cache-control` | RECORD | `Cache-Control: public, max-age=0` on `settings/` |
| T3 ghost5 | `no-body/posts` | **PASS** | 33 posts: the plain read carries `html` on every row (True) · with `formats=mobiledoc` none carries html, plaintext, lexical, mobiledoc (True) · `reading_time` and `excerpt` present on every row (True) and identical to the plain read's (True) · **99,402 bytes against 110,057** · keys: access, authors, canonical_url, codeinjection_foot, codeinjection_head, comment_id, comments, created_at, custom_excerpt, custom_template, email_subject, excerpt, feature_image, feature_image_alt, feature_image_caption, featured, frontmatter, id, meta_description, meta_title, og_description, og_image, og_title, primary_author, primary_tag, published_at, reading_time, slug, tags, title, twitter_description, twitter_image, twitter_title, updated_at, url, uuid, visibility |
| T3 ghost5 | `no-body/by-slug` | **PASS** | `filter=slug:'<slug>'` (quoted, the editor's shape) → HTTP 200, 1 row, no body, `reading_time` 0 as the plain read's |
| T3 ghost5 | `by-slug/gone-is-a-browse` | **PASS** | a slug no post holds → HTTP 200, 0 rows — a browse, never a 404 (which Ghost would count against the network) |
| T3 ghost5 | `no-body/pages` | **PASS** | 2 pages: the plain read carries `html` on every row (True) · with `formats=mobiledoc` none carries html, plaintext, lexical, mobiledoc (True) · `reading_time` and `excerpt` present on every row (True) and identical to the plain read's (True) · **1,973 bytes against 2,072** · keys: access, canonical_url, codeinjection_foot, codeinjection_head, comment_id, comments, created_at, custom_excerpt, custom_template, excerpt, feature_image, feature_image_alt, feature_image_caption, featured, frontmatter, id, meta_description, meta_title, og_description, og_image, og_title, published_at, reading_time, show_title_and_feature_image, slug, title, twitter_description, twitter_image, twitter_title, updated_at, url, uuid, visibility |
| T3 ghost5 | `fields-drops-reading-time` | **PASS** | `fields=id,slug,title,reading_time` → HTTP 200, `reading_time` on 0 of 5 rows |
| T3 ghost5 | `past-last/tags` | **PASS** | `filter=tags:'<slug>'` on a tag of 5 posts: page 1 total 5 (the control) · page 2 → HTTP 200, 0 rows, `meta.pagination.pages` 1 |
| T3 ghost5 | `past-last/authors` | **PASS** | `filter=authors:'<slug>'` on a author of 10 posts: page 1 total 10 (the control) · page 2 → HTTP 200, 0 rows, `meta.pagination.pages` 1 |
| T3 ghost5 | `count-order/tags` | **PASS** | `include=count.posts&order=count.posts desc` → HTTP 200, counts [9, 8, 7, 6, 5, 5] |
| T3 ghost5 | `count-order/authors` | **PASS** | `include=count.posts&order=count.posts desc` → HTTP 200, counts [12, 11, 10] |
| T3 ghost5 | `ids-order` | RECORD | `filter=id:[c,b,a]` → 3 rows, in the REQUESTED order: False; in the newest-first order: True |
| T3 ghost5 | `settings` | RECORD | 50 keys: accent_color, allow_self_signup, codeinjection_foot, codeinjection_head, comments_enabled, cover_image, default_email_address, description, donations_enabled, editor_default_email_recipients, facebook, firstpromoter_account, icon, labs, lang, locale, logo, members_enabled, members_invite_only, members_signup_access, members_support_address, meta_description, meta_title, navigation, og_description, og_image, og_title, outbound_link_tagging, paid_members_enabled, portal_button, portal_button_icon, portal_button_signup_text, portal_button_style, portal_default_plan, portal_name, portal_plans, portal_signup_checkbox_required, portal_signup_terms_html, recommendations_enabled, secondary_navigation, site_uuid, support_email_address, timezone, title, twitter, twitter_description, twitter_image, twitter_title, url, version · `codeinjection_head` present: True, `codeinjection_foot` present: True · `timezone`: `Etc/UTC` · `title`: "Ghost5" · navigation urls: ['relative'] (2 items) |
| T1 ghost6 | `control` | **PASS** | `settings/` with the real key: HTTP 200 |
| T1 ghost6 | `cors/posts` | **PASS** | 200 → `access-control-allow-origin: *` · a key Ghost never issued → HTTP 401 UnauthorizedError · "Unknown Content API Key", `access-control-allow-origin: *` |
| T1 ghost6 | `cors/pages` | **PASS** | 200 → `access-control-allow-origin: *` · a key Ghost never issued → HTTP 401 UnauthorizedError · "Unknown Content API Key", `access-control-allow-origin: *` |
| T1 ghost6 | `cors/tags` | **PASS** | 200 → `access-control-allow-origin: *` · a key Ghost never issued → HTTP 401 UnauthorizedError · "Unknown Content API Key", `access-control-allow-origin: *` |
| T1 ghost6 | `cors/authors` | **PASS** | 200 → `access-control-allow-origin: *` · a key Ghost never issued → HTTP 401 UnauthorizedError · "Unknown Content API Key", `access-control-allow-origin: *` |
| T1 ghost6 | `cors/settings` | **PASS** | 200 → `access-control-allow-origin: *` · a key Ghost never issued → HTTP 401 UnauthorizedError · "Unknown Content API Key", `access-control-allow-origin: *` |
| T1 ghost6 | `cors/preflight` | **PASS** | OPTIONS → HTTP 204, `access-control-allow-origin: *`, `access-control-allow-headers: accept-version`, `access-control-max-age: 86400` |
| T1 ghost6 | `cache-control` | RECORD | `Cache-Control: public, max-age=0` on `settings/` |
| T1 ghost6 | `no-body/posts` | **PASS** | 33 posts: the plain read carries `html` on every row (True) · with `formats=mobiledoc` none carries html, plaintext, lexical, mobiledoc (True) · `reading_time` and `excerpt` present on every row (True) and identical to the plain read's (True) · **99,954 bytes against 110,609** · keys: access, authors, canonical_url, codeinjection_foot, codeinjection_head, comment_id, comments, created_at, custom_excerpt, custom_template, email_subject, excerpt, feature_image, feature_image_alt, feature_image_caption, featured, frontmatter, id, meta_description, meta_title, og_description, og_image, og_title, primary_author, primary_tag, published_at, reading_time, slug, tags, title, twitter_description, twitter_image, twitter_title, updated_at, url, uuid, visibility |
| T1 ghost6 | `no-body/by-slug` | **PASS** | `filter=slug:'<slug>'` (quoted, the editor's shape) → HTTP 200, 1 row, no body, `reading_time` 0 as the plain read's |
| T1 ghost6 | `by-slug/gone-is-a-browse` | **PASS** | a slug no post holds → HTTP 200, 0 rows — a browse, never a 404 (which Ghost would count against the network) |
| T1 ghost6 | `no-body/pages` | **PASS** | 2 pages: the plain read carries `html` on every row (True) · with `formats=mobiledoc` none carries html, plaintext, lexical, mobiledoc (True) · `reading_time` and `excerpt` present on every row (True) and identical to the plain read's (True) · **1,973 bytes against 2,072** · keys: access, canonical_url, codeinjection_foot, codeinjection_head, comment_id, comments, created_at, custom_excerpt, custom_template, excerpt, feature_image, feature_image_alt, feature_image_caption, featured, frontmatter, id, meta_description, meta_title, og_description, og_image, og_title, published_at, reading_time, show_title_and_feature_image, slug, title, twitter_description, twitter_image, twitter_title, updated_at, url, uuid, visibility |
| T1 ghost6 | `fields-drops-reading-time` | **PASS** | `fields=id,slug,title,reading_time` → HTTP 200, `reading_time` on 0 of 5 rows |
| T1 ghost6 | `past-last/tags` | **PASS** | `filter=tags:'<slug>'` on a tag of 5 posts: page 1 total 5 (the control) · page 2 → HTTP 200, 0 rows, `meta.pagination.pages` 1 |
| T1 ghost6 | `past-last/authors` | **PASS** | `filter=authors:'<slug>'` on a author of 10 posts: page 1 total 10 (the control) · page 2 → HTTP 200, 0 rows, `meta.pagination.pages` 1 |
| T1 ghost6 | `count-order/tags` | **PASS** | `include=count.posts&order=count.posts desc` → HTTP 200, counts [9, 8, 7, 6, 5, 5] |
| T1 ghost6 | `count-order/authors` | **PASS** | `include=count.posts&order=count.posts desc` → HTTP 200, counts [12, 11, 10] |
| T1 ghost6 | `ids-order` | RECORD | `filter=id:[c,b,a]` → 3 rows, in the REQUESTED order: False; in the newest-first order: True |
| T1 ghost6 | `settings` | RECORD | 62 keys: accent_color, allow_self_signup, bluesky, codeinjection_foot, codeinjection_head, comments_enabled, cover_image, default_email_address, description, donations_enabled, editor_default_email_recipients, facebook, firstpromoter_account, icon, instagram, labs, lang, linkedin, locale, logo, mastodon, members_enabled, members_invite_only, members_signup_access, members_support_address, meta_description, meta_title, navigation, og_description, og_image, og_title, outbound_link_tagging, paid_members_enabled, portal_button, portal_button_icon, portal_button_signup_text, portal_button_style, portal_default_plan, portal_name, portal_plans, portal_signup_checkbox_required, portal_signup_terms_html, recommendations_enabled, secondary_navigation, site_uuid, support_email_address, threads, tiktok, timezone, title, transistor_portal_button_text, transistor_portal_description, transistor_portal_enabled, transistor_portal_heading, transistor_portal_url_template, twitter, twitter_description, twitter_image, twitter_title, url, version, youtube · `codeinjection_head` present: True, `codeinjection_foot` present: True · `timezone`: `Etc/UTC` · `title`: "Ghost6" · navigation urls: ['absolute', 'relative'] (3 items) |
| T1 ghost6 | `limiter/control` | **PASS** | a read with the real key first: HTTP 200 — the count starts from zero |
| T1 ghost6 | `limiter/failures` | **PASS** | 100 reads with a key Ghost never issued: HTTP 401 × 100 |
| T1 ghost6 | `limiter/the-real-key` | **PASS** | then ONE read with the real key → HTTP 429 TooManyRequestsError · "Too many attempts." at 12:49:40 UTC — the limiter runs BEFORE authentication, so a good key is refused with the rest |
| T1 ghost6 | `limiter/cors-on-429` | RECORD | the 429 carries `access-control-allow-origin: *` — so a browser CAN read its status, and the editor can name it |

### (b) What it means

- **The browser may read every Content API route the editor uses, and a refusal too.** `access-control-allow-origin: *` is on the 200 and on the 401 of `posts/` `pages/` `tags/` `authors/` `settings/`, and the preflight allows `accept-version` — so a wrong key reaches the editor as a readable 401, not as "not answering".
- **There is no HTTP caching to lean on**: the 60 s cache is the editor's own.
- **`formats=mobiledoc` is "no body" on both majors** — no `html`, `plaintext`, `lexical` or `mobiledoc`, while `reading_time` and `excerpt` are still computed on the server and identical to a plain read's. `fields=` is not the alternative: it loses `reading_time`, which a17/1 and a24/1 print.
- **A post and a page carry `codeinjection_head` and `codeinjection_foot` of their OWN** (the keys column of `no-body/*` above), beside the site's on `/settings/` — so the editor's whitelist, not the request, is what keeps both out of every row it caches.
- **A missing subject is a browse that answers `200 []`**, and past an archive's last page is `200 []` too — so nothing the editor asks for is ever a 404, which Ghost would count against the customer's network.
- **Ghost limits FAILED requests per network, not keys**, and checks before it authenticates: after the run of failures above, the real key was refused as well. FR-H4's *"because Ghost rate-limits Content API keys"* is corrected to that sentence wherever it is stated.

**T1's Content API refused this machine's network from 12:49 UTC** — every key, the site's own search included. How long is Ghost's config, read in source on both majors and NOT measured by this run: `spam.content_api_key` holds a network for `minWait` 3,600,000 ms within a `lifetime` of 3,600 s (`core/shared/config/defaults.json`). That is the cost the editor's failure policy exists to never impose on a customer: a refusal is never retried, three failures stop reading, and every session has a ceiling.

**What this does NOT say.** Nothing here ran through a Ghost(Pro) edge (DW-249): whether an edge's own 429 carries `access-control-allow-origin`, the edge's limits, and whether the `*.ghost.io` admin origin serves the Content API with these headers are the Ghost(Pro) trial's, on VERIFY-AT-BUILD's checklist.

## 52. How long Ghost's Content API limiter holds a network — timed on T1 after a real 429 · 2026-09-24

`env $(grep -E '^GHOST6_(URL|CONTENT_API_KEY)=' tools/probe/.env | xargs) python3 -` over a loop of a few lines: one `GET settings/` on T1 with the **real** key every 300 s, carrying `Accept-Version: v5.0` and `Origin: https://app.inflozo.com`, printing the UTC time and the status, and stopping at the first 200. Story 5.18. §51 left the length of the hold to Ghost's config; this times it. The hold was earned by `tools/probe/run-verify-live-content.cjs`'s last step (`MAJORS=6`, at `ee146bbf`) — a real-key read first as its control (200), then 100 reads with a key Ghost never issued (401 × 100), then the editor's one read (429) — at **14:22:54 UTC**.

| UTC | T1 `settings/` with the real key |
|---|---|
| 14:23:10 · 14:28:11 · 14:33:12 · 14:38:12 · 14:43:13 · 14:48:14 · 14:53:14 · 14:58:15 · 15:03:16 · 15:08:16 · 15:13:17 · 15:18:17 | 429 every time |
| 15:23:18 | **200** |

**What it means.**

- **The hold is an hour, measured**: still refused 55 min 23 s after the 429, answered 60 min 24 s after it. That is Ghost's own config, read in both majors' npm tarballs (6.58.0 and 5.130.6, `core/shared/config/defaults.json`): `spam.content_api_key` = `minWait` 3,600,000 · `maxWait` 86,400,000 · `lifetime` 3,600 · `freeRetries` 99 — `maxWait` is on both majors too, which §51 did not print. The limiter is `express-brute` 1.0.1 (the `dependencies` of both `ghost` packages) over its `MemoryStore` (`spam-prevention.js`'s `contentApiKey`), whose first held delay is `minWait` (`index.js:17-23`) and whose entry is deleted `lifetime` seconds after its last write (`lib/MemoryStore.js`) — both an hour after the 100th failure, which is what the table shows. FR-H4's *"for at least an hour"* holds.
- **The probe did not lengthen what it measured**: a held request is answered by the fail callback without writing the store (`index.js:126-146`), and the first answered request resets the count.
- The store is in memory, so a restart of that Ghost ends a hold early; nothing here depended on one.

## 53. A secondary feed's `{{#get}}` — `include`, shadowing, the three Source filters, hand-picked order and `pagination` inside a get, executed on both majors; and gscan refusing `author:` · 2026-09-25

**Command.** `python3 tools/probe/record-shim.py` (its docstring is its help — any flag uploads), run twice on 2026-09-25: the `FEED` group of `tools/probe/theme-shim/index.hbs`, each row under the full native feed of the same Home page, recorded into `packages/ghost-shim/fixtures/ghost{5,6}/index.json` (`values.FEED`) and asserted per commit by `packages/ghost-shim/src/contract.test.ts`. One probe-theme upload and activation per server per run, `casper` restored and the probe theme deleted each time; the second run added `by_authors`. The picks are the site's own three newest public posts, taken in the order 2nd · 3rd · 1st so that no date order can pass for the picked one (`feed_picks(g)`, substituted into `__FEED_IDS__` / `__FEED_PICKS__` at zip time).

**Why.** Story 5.19 renders a SECONDARY feed — every feed on a paginated page but its main feed — as the same markup inside `{{#get "posts"}}`. That rests on facts about Ghost's `get` helper that were read in source and had never been executed (standing rule 1): that a get shadows the page's own `posts`, which of a post's relations it carries, what `pagination` means inside it, and that the fold's three filters answer on both majors.

| Row (under Home's native feed) | T3 `ghost5.inflozo.com` 5.130.6 | T1 `ghost6.inflozo.com` 6.58.0 |
|---|---|---|
| `native` — `posts.length` · `pagination.page/pages` · `next` | `12\|1/3\|2` | `12\|1/3\|2` |
| `get_plain` — `limit="3"`, no `include`: `title\|primary_tag.name\|primary_author.name` | `PROBEs Gated Post\|\|;On typography and restraint\|\|;The cost of clever\|\|;` | `PROBE Gated Post\|\|;On typography and restraint\|\|;The cost of clever\|\|;` |
| `get_include` — the same with `include="tags,authors"` | `PROBEs Gated Post\|\|Umang;On typography and restraint\|Craft\|Tom Whitlock;The cost of clever\|Systems\|Umang;` | `PROBE Gated Post\|\|Umang;On typography and restraint\|Craft\|Tom Whitlock;The cost of clever\|Systems\|Umang;` |
| `shadow_zero` — a get matching nothing: `{{#if posts}}FULL{{else}}EMPTY{{/if}}`, the get's own `{{else}}` printing `GET_ELSE` | `EMPTY` | `EMPTY` |
| `shadow_rows` — `tag:'craft'`, `limit="2"`, the same test | `FULL:2` | `FULL:2` |
| `by_tag` — `filter="tag:'craft'"`, oldest first, `limit="3"` | `the-weight-of-a-headline, notes-on-naming-things, systems-that-outlive-teams` | the same |
| `by_author` — `filter="author:'priya-raman'"`, the same | `everything-is-a-list, on-dependable-dullness, the-last-mile-of-design` | the same |
| `by_authors` — `filter="authors:'priya-raman'"`, the same | `everything-is-a-list, on-dependable-dullness, the-last-mile-of-design` | the same |
| `featured` — `filter="featured:true"`, the same | `notes-on-naming-things, systems-that-outlive-teams, what-survives-a-migration` | the same |
| `picks_single` — three single-id gets in the picked order (published 08-11 · 08-10 · 08-12) | `the-cost-of-clever, a-quiet-week-in-the-archive, on-typography-and-restraint` | the same |
| `picks_existence` — the same three inside `{{#get "posts" filter="id:[…]" limit="1"}}{{#if posts}}` | the same three, in the same order | the same |
| `picks_none` — the existence get over an id no post has | `EMPTY` | `EMPTY` |
| `pagination_in_get` — inside `tag:'craft'` `limit="2"`: `page/pages\|next\|{{page_url pagination.next}}` | `1/5\|2\|/page/2/` | `1/5\|2\|/page/2/` |

The trailing commas and semicolons are the rows' own separators; the two majors differ only in the newest post's title, which is the site's own content (T3 carries a probe post titled `PROBEs Gated Post`).

**What it means.**

- **A get shadows `posts`, and runs its block at zero.** Over a full native feed, `{{#if posts}}` inside a get matching nothing is false, and the get's own `{{else}}` did not run — the block ran with an empty list. So the secondary feed's premise holds on both majors, and the `{{#if posts}}` around the section is what makes zero render NOTHING, heading and container together (FR-H4): the get alone would print the section's frame around no posts.
- **Without `include`, a get carries no tags and no writers** — `primary_tag` and `primary_author` are empty on both majors, as the Content API serializer's `defaultRelations` (Admin API only) predicted. With `include="tags,authors"` both print. **Fixed as the spec's Ask First directs: every posts query is emitted with `include="tags,authors"`** (`packages/ghost-shim/src/index.ts`, `POSTS_INCLUDE`), which moved exactly one line of the snapshots — Latest Post's `{{#get}}` (`packages/library/snapshots/a4/13/template.hbs`), whose card prints `primary_tag.name` and printed nothing on a live site until now, while the canvas printed the tag.
- **The three Source filters answer, identically on both majors.** `tag:'…'` and `authors:'…'` expand to `tags.slug` and `authors.slug`; the singular `author:'…'` answers the same posts at render.
- **Hand-picked order is the order of the single-id gets**, and survives inside the existence get; an existence get over ids that match nothing renders nothing — a hand-picked section whose every pick has gone vanishes.
- **Inside a get, `pagination` is the QUERY's** (9 Craft posts at 2 a page is `1/5`), and `{{page_url pagination.next}}` is `/page/2/` — the ROUTE's page 2, Home's. A pager inside a secondary feed would link to a wrong page, not a missing one, so both emitters leave a secondary feed's pager out.

**And gscan refuses the singular writer filter — the one change this record forced on the fold.** Executed with `tools/stress/gate.js` over the stress theme's five secondary feeds, and over a control copy differing only in that one filter:

```
authors:'priya-raman' (as built)          author:'priya-raman' (the control copy)
Ghost 5.x via gscan 4.49.7 (v5) -> 0 / 0   Ghost 5.x via gscan 4.49.7 (v5) -> ERRORS 1  ERROR GS001-DEPR-AUTH-FILT
Ghost 6.x via gscan 6.4.2  (v6) -> 0 / 0   Ghost 6.x via gscan 6.4.2  (v6) -> ERRORS 1  ERROR GS001-DEPR-AUTH-FILT
```

The rule is `level: 'error'`, `fatal: false`, at `lib/specs/v5.js:527` in both bundled gscans — the `v5` spec 4.49.7 checks Ghost 5 with, and the one 6.4.2's `v6` spec extends (`v6.js:3`, `previousSpec = require('./v5')`): *"`filter="author:[...]"` should be replaced with `filter="authors:[...]"`"*. Not fatal, which is why Ghost itself uploaded and served the probe theme carrying `by_author` on both boxes — but every theme Inflozo emits must scan at 0 errors on both majors (AD-34), so **the fold writes `authors:'…'`** (`packages/section-runtime/src/controls.ts`, `withData`), where the spec's text said `author:'…'`. The two answer the same three posts on both majors (the table), so nothing a customer sees changes.

**What this does NOT say.** The markers are raw expressions written by hand into a probe theme, not the emitter's output. That the emitter produces them — the whole section inside the get and `{{#if posts}}`, the existence get around the picks, the pager left out on both emitters, a crafted Source value inert — is `agreement.test.ts`'s and `ad36.test.ts`'s, per commit, and gscan's verdict on the emitted secondary feeds is `tools/stress`'s.

## 54. The paywall — what Ghost sends a visitor who may not read a paid post, its own box and stylesheet, `{{reading_time}}` on a withheld body, `/tiers/` and a hidden tier, and Subscription access "Nobody" — recorded on both majors · 2026-09-26

**Command.** `python3 tools/probe/record-shim.py` (its docstring is its help — any flag uploads), run twice on 2026-09-26: the `MEMBERS` group of `tools/probe/theme-shim/index.hbs` (under Home) and the probe template `tools/probe/theme-shim/custom-inflozo-members.hbs` (inside `{{#post}}`, printing the post's `visibility`, `access`, the bare `{{reading_time}}`, the field inside `{{t}}`, the five `@site` member flags, `@site.signup_url` and `@labs.members`, and `{{content}}` verbatim). Per server, TWO Paid-members-only posts are created with the staff token and deleted in a `finally`, each read back gone: a LONG one — twelve paragraphs with Ghost's `paywall` card (the author's Public preview marker, `<!--members-only-->`) after the third — and a SHORT one — one sentence, no card. Every page is fetched signed out. Then, on T3 only, Subscription access is set to **Nobody** with the staff token (`PUT settings/` `members_signup_access: none`), the long post is re-rendered, and `all` is put back in a `finally` and READ BACK — the run's own restore check passed. Recorded into `packages/ghost-shim/fixtures/ghost{5,6}/members-long.json` and `members-short.json`, `ghost5/members-long-nobody.json`, and `values.MEMBERS` of `index.json` on both; every row below is asserted per commit by the seven `MEMBERS ·` tests of `packages/ghost-shim/src/contract.test.ts`. The Content API `tiers/` and `settings/` reads and the Admin `settings/` read (integration key) ride the same run, keys by name only; the Admin read keeps the five member keys and NO Stripe key (the recorder never copies one, and a test asserts none is in the fixture).

**Why.** Story 5.20 draws a paywall canvas, warns on a members-off site, and changes what `{{reading_time}}` prints — every one of them resting on Ghost facts read in source at the spec's Create (its Code Map) and never executed (standing rule 1): what `forPost` sends a visitor without access, Ghost's own `content-cta` box and `tpl/styles.js`, the reading-time helper's `if (!post.html && !post.reading_time)`, what `/tiers/` answers, and what "Nobody" changes.

| Row (signed out) | T3 `ghost5.inflozo.com` 5.130.6 | T1 `ghost6.inflozo.com` 6.58.0 |
|---|---|---|
| long post — `visibility` · `access` | `paid` · `false` | `paid` · `false` |
| long post — what was sent | the html BEFORE the marker, exactly: 2022 of the author's 8110 characters | the same |
| long post — `{{reading_time}}` · the field in `{{t}}` · the stored `reading_time` | `6 min read` · `6 min read` · 6 | the same |
| short post (no marker) — what was sent | `''` — no body, no preview | the same |
| short post — `{{reading_time}}` · the field · the stored value | `''` · `0 min read` · 0 | the same |
| `{{content}}` after the preview — Ghost's own box | `<aside class="gh-post-upgrade-cta">`, `background-color` the site's accent `#0da51e`, **This post is for paying subscribers only** · Subscribe now (`data-portal="signup"`) · Already have an account? Sign in (`data-portal="signin"`) | the same markup and words; accent `#3832e5`; the `<h2>`'s indent 16 spaces where 5 has 12 (6 writes it through `{{t}}`) |
| `<style id="gh-members-styles">` in `{{ghost_head}}` | 1257 characters, byte-equal to `tpl/styles.js` | the same bytes |
| Portal's script · Stripe's script in `{{ghost_head}}` | present · present | present · present |
| Content API `tiers/` (`include=monthly_price,yearly_price,benefits`) | three: Free (`free`, `public`) · Ghost5 (`paid`, `public`, USD 500 / 5000) · **Ghost5 Pro (`paid`, visibility `none`, USD 1500 / 15000, 7 trial days)** | the same three, named Ghost6 and Ghost6 Pro |
| `tiers/?filter=type:paid+visibility:public` | one: Ghost5 | one: Ghost6 |
| `{{#get "tiers"}}`: `tiers.length` · `{{#foreach}}` plain · `{{#foreach … visibility="all"}}` · with FR-H6's filter | `3` · Free, Ghost5 · all three · Ghost5 | `3` · Free, Ghost6 · all three · Ghost6 |
| no tier carries benefits | — | — |
| Content API `settings/` member keys | `members_enabled` true · `members_invite_only` false · `members_signup_access` `all` · `allow_self_signup` true · `paid_members_enabled` true · `portal_plans` `[free, monthly, yearly]` | the same |
| Admin `settings/` (integration key) member keys | the same five: the stored `members_signup_access` and the four calculated flags | the same |

**Subscription access "Nobody", T3 only** (the long post, signed out, the same page as the control above):

| Row | before (the control) | with Nobody |
|---|---|---|
| `access` · what was sent · the box | `false` · the preview · Ghost's own box | `false` · the SAME preview · the SAME box, byte for byte |
| `@site.members_enabled` · `allow_self_signup` · `paid_members_enabled` · `@labs.members` | true · true · true · true | false · false · false · false |
| `@site.signup_url` | `#/portal` | `https://feedly.com/i/subscription/feed/https%3A%2F%2Fghost5.inflozo.com%2Frss%2F` |
| Portal's script · the CTA stylesheet · Stripe's script | present · present · present | **present** · **present** · gone |
| Admin `settings/` | `members_signup_access` `all`, the flags true | `none`, the three calculated flags false |

**What it means.**

- **Ghost withholds exactly as read in source, on both majors.** A visitor without access is sent the html before the author's marker, or nothing at all where there is no marker — and the reading time stays the WHOLE post's, computed before gating. `{{reading_time}}` prints nothing only where no body was sent AND the stored time is 0; the field inside `{{t}}` prints `0 min read` there. **DW-128's "Ghost prints no reading time for a body it withholds" holds at 0 only**, which is what `readingTime` now does (`packages/ghost-shim/src/index.ts`) and what the bare path hands it (`core.ts`).
- **Ghost's own box is one markup on both majors**, differing in one line's whitespace, and its stylesheet is `tpl/styles.js` byte for byte — which is what `contentCta` and `CTA_STYLES` are, held equal per commit. The accent is the site's, which the canvas passes through the colour parser (NFR-3).
- **Ghost does NOT hide a hidden tier.** `/tiers/` answers it on both majors; `{{#foreach}}` drops it by default and `visibility="all"` brings it back; `type:paid+visibility:public` answers the public paid tier alone. FR-H6's filter is therefore load-bearing — every `tiers` query must carry it (`tiers-unfiltered`) — and §7.6 item 14(b) is settled by execution.
- **"Nobody" unlocks nothing (R-198's premise, confirmed):** the members-only post still stops at the cut and Ghost's box still renders, while every member flag goes false and `signup_url` becomes the RSS feed.
- **But Ghost did NOT stop loading Portal**, and the ruled sentence said it would. `{{ghost_head}}` drops Portal and the CTA stylesheet only where members, donations AND recommendations are all off (`ghost_head.js:53`, 5.130.6), and on a site with Stripe connected donations stay on by default (`SettingsHelpers.js:173-175`, `areDonationsEnabled` = Stripe connected ∧ `enableTipsAndDonations`, which `core/shared/config/defaults.json:204` sets true; the Content API reported `donations_enabled` true on both boxes) — so on T3 Portal loaded, and its sign-up screen then answers **"Memberships unavailable, contact the owner for access."** (read in source: `@tryghost/portal` 2.51.5, `SignupPage.js:714-716`, `isSignupAllowed` false and `isSigninAllowed` false). Either way nobody can sign up there — the ruling's substance — so C3b's sentence keeps that and drops the clause the recording moved: *"…so your posts for members still stop at the cut, but nobody can sign up there."* (`apps/web/lib/paywall.ts`; the spec's Spec Change Log, `EXPERIENCE.md:354` and `epics.md`'s 5.20 criteria carry the correction).
- **The record's source is sound:** Admin `settings/` carries the stored access and Ghost's own calculated flags on both majors with the integration key, so `site_settings.members` is copied from two named keys — `members_signup_access` and `paid_members_enabled` — and never filtered from a payload that also carries every Stripe setting.

**What this does NOT say.** The markers are raw expressions written by hand into a probe theme, not the emitter's output; the canvas's agreement with them is `contract.test.ts`'s (the box, the stylesheet, `readingTime`) and the section runtime's (`agreement.test.ts`, `ad36.test.ts`) per commit. Portal's "Memberships unavailable" was READ in Portal's source at the version T3 pins, not clicked in a browser on T3. Nothing here records a free member's or a paid member's page (the Content API has no member session); `postAccess` is `checkPostAccess` read in source for those, and its truth table is `access.test.ts`.

## 55. Ghost's two surfaces on a page — the announcement bar `{{ghost_head}}` prepends and Portal's floating button — recorded anonymously on both majors at the editor's three devices · 2026-09-26

**Command.** `env $(grep -E '^(GHOST5_URL|GHOST5_STAFF_ACCESS_TOKEN|GHOST6_URL|GHOST6_STAFF_ACCESS_TOKEN)=' tools/probe/.env | xargs) node tools/probe/record-ghost-surfaces.cjs` (its header is its help — it reads no flag, so `--help` runs it), run on 2026-09-26: once per major, then once more over both with three more fields recorded (the body's full child list, the page's body font and Portal's icon markup). Each server's home page is opened ANONYMOUSLY in `@playwright/test`'s chromium, a fresh context per page, at 1440 × 900, 834 × 1112 and 390 × 844 — R-137's three devices. It refuses to start unless the bar is `run-verify-all.py` item 21's fixture (words, shown to logged-out visitors), which both servers carried. It writes three Ghost settings with the STAFF token and puts every one back in a `finally`, READ BACK: `portal_button` on for the Portal recordings, `portal_button_style` through Ghost's three values, and `announcement_visibility` `[]` for the "cleared" load. Both servers read back as found on every run — `portal_button` false, `portal_button_style` `icon-and-text`, `announcement_visibility` `["visitors"]`. Recorded into `packages/ghost-shim/fixtures/ghost{5,6}/surfaces.json`, which `apps/web/ghost-surfaces.test.ts` holds the canvas's shims to per commit (`record-shim.py`'s index generator imports only its own recordings, so this file never joins `RECORDINGS`).

**Why.** Story 5.21 draws Ghost's announcement bar and Portal's floating button on the editor's canvas, where Ghost puts them, to Ghost's own look (FR-H5; the export draws neither, R-74). Every rule and number the two shims use was read in Ghost's source at the spec's Create — `ghost_head.js`'s `isFilled`, `@tryghost/announcement-bar` 1.1.556's mount and stylesheet, Portal 2.51.5 / 2.69.339's `trigger-button` — and is a hypothesis until a real page shows it (standing rule 1). It also answers `reconcile-designs.md` NE-A2-7 (a record), which asked for exactly this probe at step 4a and never ran, and VERIFY-AT-BUILD item 21's second half.

**The bar, as the fixture stands** (`<p>Fixture announcement — seeded for VERIFY 21.</p>`, background `accent`, audience `["visitors"]`):

| Row (signed out) | T3 `ghost5.inflozo.com` 5.130 | T1 `ghost6.inflozo.com` 6.58 |
|---|---|---|
| `#announcement-bar-root`'s place | the body's FIRST child (index 0 of 8) at all three devices | the body's FIRST child (index 0 of 6) at all three devices |
| the bar's height — 1440 · 834 · 390 | **48 · 48 · 70** (the words wrap at 390) | the same |
| the bar's box | full width, `z-index: 90`, `position: relative`, `display: flex`, centred, padding `12px 48px`, `min-height: 48px`, 15px / 23px, weight 400 | the same |
| its colours | `rgb(13, 165, 30)` — the site's accent `#0da51e` — and white words | `rgb(56, 50, 229)` — `#3832e5` — and white words |
| its font | the page body's (Casper's system stack): the bar sets none | the same |
| the close button | `button[aria-label="close"]`, 32 × 32, 8px from the right, vertically centred; its svg 10 × 10 | the same |
| the stylesheet | ONE global `<style>` appended to `<head>` at run time, 1123 characters, ending `/*$vite$:1*/` — no shadow root, no iframe | the same bytes |
| `--ghost-accent-color` on `:root` | `#0da51e` (`{{ghost_head}}`'s own `<style>`) | `#3832e5` |
| the script | `<script defer src="https://cdn.jsdelivr.net/ghost/announcement-bar@~1.1/umd/announcement-bar.min.js" data-announcement-bar="{site}/" data-api-url="{site}/members/api/announcement/" crossorigin="anonymous">` | the same, T1's addresses |
| a Portal trigger with `portal_button` off (the control) | none, at any device | none |

**Portal's button, switched on** (`portal_button_signup_text` "Subscribe", `portal_button_icon` null; box in page pixels at 1440 × 900, and 834 × 1112 in brackets):

| `portal_button_style` | T3 and T1 alike |
|---|---|
| `icon-and-text` | the trigger iframe 186 × 98 (the wrapper measured 184.42, + 2); the button at x 1271 (665), y 812 (1024), **139.42 × 60**; the person icon 26px; the label " Subscribe " — 16px / 16px line, weight 400, white, Portal's system stack, box 85.42 × 32 |
| `icon-only` | the iframe **105** × 98; the button a 60 × 60 circle at x 1352 (746), y 812 (1024); the person icon 34px; no label |
| `text-only` | the iframe 160 × 98; the button 113.42 × 60 at x 1297 (691); no icon; the label as above |
| at 390, every style | **no trigger at all** — Portal's root present, its iframe never drawn |

Every load: the iframe's inline style is `z-index: 3999998; position: fixed; bottom: 0px; right: 0px; width: …; max-width: 500px; height: 98px; animation: …; transition: opacity 0.3s; overflow: hidden;`; the button is `border-radius: 999px`, the site's accent, `box-shadow: rgba(0, 0, 0, 0.24) 0px 8px 16px -2px`, padding `0 12px 0 16px` with a label and `0` without; the wrapper's padding is `10px 28px 0 17px`. The frame's own stylesheet is `:root { --brandcolor: {accent} }` + Portal's global, trigger and avatar rules — 7503 characters on T3 (Portal 2.51.5) and 7495 on T1 (2.69.339), whose trigger rules differ by two blank lines and nothing else.

**`#ghost-portal-root`'s place is NOT the body's last child**: T3 index 5 of 7–8, T1 index 3 of 5–6 — Portal appends its root at run time, and `#sodo-search-root` (search) and, on some loads, an iframe are appended after it.

**The bar cleared** — `announcement_visibility` `[]`, the words kept, as Ghost Admin's Announcement modal clears it: **no announcement script in `{{ghost_head}}` and no bar root**, on both majors (`isFilled` = words AND a non-empty audience).

**What it means.**

- **Every Ask First finding of Story 5.21 held, on both majors:** Ghost's bar is the body's first child; a one-line bar at 1440 is 48px tall; Portal draws no button below 640px (and does at 834); and with the audience emptied the script is not even injected. So the canvas's strip is the body's first child, before `#canvas`, pushing the design down by the bar's height, and "cleared" is Ghost's own rule (`announcementFor`).
- **The bar's stylesheet is one global sheet, byte-identical on both majors**, carrying no font — the bar inherits the page's body font — which is why the canvas appends it to `<head>` once and stands the strip's root in for the theme's body font (`var(--font-body)`) and `:root`'s `--ghost-accent-color` (never on `:root` itself, so the design renders exactly as before). `ANNOUNCEMENT_CSS` and the close icon are held equal to the recording per commit.
- **Portal's button is 98px tall at `bottom: 0; right: 0`**, 105px wide without a label and its measured width + 2 with one — which is the canvas shim's frame (`buttonMarkup`, shrink-to-fit + 2px). Its trigger rules and its person icon at both sizes are held equal to the recording per commit, modulo whitespace for the rules. Measured on the keyboard harness at 1440 the shim's button sits 0.42px left of Portal's recorded box (Portal rounds the measured width before the + 2).
- **"The text emptied" reaches Ghost as an empty string** (read in source, not clicked): Ghost Admin's Announcement field is Koenig's single-paragraph HTML field (`singleParagraph` on by default, `html-field` in the 6.58.0 admin bundle), whose `HtmlOutputPlugin` saves `''` whenever the editor holds no text — `documentElement.textContent ? html : ''`, identical in the shipped `koenig-lexical` of 6.58.0 and 5.130.6. So an emptied bar fails `isFilled` and Ghost injects nothing, which is the canvas's "content without words draws no strip"; and Admin never writes two paragraphs, so the shim's one known ceiling (two stored paragraphs read with a space between them) needs a write through the API to reach.
- **The anchors the canvas marks for NFR-6(c3)** are Ghost's own live roots, `#announcement-bar-root` and `#ghost-portal-root` — the shim roots carry those ids AND `data-ghost-surface`, and on the live site both FLOAT relative to whatever a theme renders (VERIFY-AT-BUILD item 51), so no theme may depend on their markup.

**What this does NOT say.** Nothing here records a signed-in member's page: Portal's member look — a 60px label-less circle with a 4px `rgba(255,255,255,.15)` halo and the person icon at 34px — is read in Portal's source (2.69.339 `trigger-button.jsx` :54-60, :188; 2.51.5 the same), and the bar's audience per member status is §46(c), read in source. A chosen icon (`icon-1`…`icon-5`, or an uploaded image) was not recorded — the snapshot does not store it, and the canvas draws the default person icon (DW-278). *(2026-10-02: Story 5.24e stores and draws the chosen icon, and the five presets are recorded on both majors — §67; an uploaded image is still read in source only.)* Ghost's own default `portal_button` of `"false"` is read in `default-settings.json` on both majors, not observed on a fresh site (both test servers have it off). The recording is Casper's page; another theme's CSS meets the bar and not Portal's iframe.

## 56. R-223's session guard on production — a ticket whose sign-in has ended is refused at `/rest/v1`, the 401 as it arrives through Supabase's gateway, and what it costs · 2026-09-29

**Why.** DW-40: after Sign out everywhere, GoTrue refused the old access token at once (`403 session_not_found` at `/auth/v1/user`), but PostgREST checked only the JWT's signature and `exp`, so the same token read and wrote at `/rest/v1` for the rest of `jwt_exp` (3,600 s) — executed at Story 2.4 and re-executed on every run of `run-verify-sign-out-everywhere.py`. The owner ruled that the database refuse it itself (R-223). Story 5.24b's Create chose PostgREST's pre-request function from PostgREST 14.5's source and ran it locally against Supabase's own `postgres:17.6.1.140` and `postgrest:v14.5` images (the spec's § Executed at Create); this section is the same guard on production. Every key below reached its command through the environment only, by name: `SUPABASE_URL`, `SUPABASE_SECRET_KEY`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_DB_POOLER_URL`, `SUPABASE_ACCESS_TOKEN`.

**(a) Before — the control.** `python3 tools/probe/run-verify-sign-out-everywhere.py` with `rest-refused` already an assertion: after Sign out everywhere, A1's and A2's former tokens answered `GET /rest/v1/profiles` **200** and a no-op `PATCH` of their own `profiles` row **204**, and the row's `updated_at` moved — the step **FAILED**, as it had to. The catalogue, read through the pooler: `authenticator`'s `setconfig` held `session_preload_libraries=supautils, safeupdate`, `statement_timeout=8s` and `lock_timeout=8s` and no `pgrst.db_pre_request`; `public.session_guard` did not exist; `authenticated` held a column INSERT on `sites` (DW-293).

**(b) The apply.** `supabase/migrations/20260929120000_session_guard.sql`, applied on 2026-09-29 **by the owner through Supabase's SQL editor** (Story 5.24b's Question 2, option 2) after this machine's permission check refused the pooler apply. Read back through `SUPABASE_DB_POOLER_URL`: `authenticator`'s `setconfig` gained `pgrst.db_pre_request=public.session_guard` and kept its three other settings; `session_guard` is `prosecdef`, `proconfig` `search_path=""`, owned by `postgres` (BYPASSRLS, not a superuser), ACL `{postgres=X, anon=X, authenticated=X, service_role=X}`, and its `prosrc` is byte-identical to the migration's body (604 characters); `authenticated` holds no INSERT on `sites` at the table or any column.

**(c) After — one throwaway account, two sign-ins made by `generate_link` + `verifyOtp`, the second ended with `signOut({ scope: 'local' })`, the account deleted afterwards (13 accounts before and after):**

| Request | Live sign-in | Ended sign-in |
|---|---|---|
| `GET /rest/v1/profiles?user_id=eq.<own>` | **200**, the account's own row | **401** |
| `HEAD` the same | — | **401** |
| `PATCH` the own row, `autosave_enabled` to its value | **204** | **401** |
| `POST /rest/v1/rpc/sync_project_doc` (a `security definer` RPC) | — | **401** |
| `POST /rest/v1/rpc/session_guard` | **204**, nothing done | — |
| `POST /rest/v1/sites` with its own `user_id` (DW-293) | **403 `42501`**, no row | — |

The 401 **as it arrives through Supabase's gateway**, unaltered: body `{"code":"session_not_found","details":null,"hint":null,"message":"Session from session_id claim in JWT does not exist"}`, header `WWW-Authenticate: Bearer error="invalid_token"`. The secret key reads the same row (**200**); the publishable key alone (`anon`) reads `suggestions_public` (**200**). The app itself: a session held the way the app holds one (`@supabase/ssr`'s cookies, written by `verifyOtp` through `setAll`) opens `https://app.inflozo.com/` — **200**, listing the account's project.

The harness after the apply: `rest-refused` **PASSES** — A1's token read its own row just before the press (200), A2's live token, the secret key and anon read after `control-local` (200 each), and after the press A1's and A2's former tokens each answered **401 `session_not_found`** on the read and on the write, with `WWW-Authenticate` naming `invalid_token`, and `profiles.updated_at` unchanged. Every other step passed. **The first three runs after the apply did not reach it:** each stopped on Playwright's 60 s page-load timeout at a different navigation of A1's page — the re-sign-in link, the first `/account`, the `/account` after re-signing in — while the production deployment of `4e3fc60d` (this story's Blocked push) went live at 06:53:20 IST. None was a refusal: every page that answered rendered. A fresh sign-in in a separate browser loaded `/auth/confirm`, `/account` and `/account` in 2.1, 0.8 and 0.7 s; the signed-in pages answered in 0.46–1.0 s without a browser; and the next two runs — one with request logging patched into a copy, one unpatched — passed every step. The guard cannot hold a page for a minute: it is below, and `authenticator` stops any statement at 8 s.

**(d) What it costs.** Thirty sequential lock check-ins (`askLock`'s `beat`) and thirty saves (`editor.tsx`'s flush body to `/projects/<id>/sync`) on a throwaway account seeded by `tools/probe/seed-editor-project.mjs`, timed from the development machine to `app.inflozo.com`, two runs each side:

| | Before the guard | After the guard |
|---|---|---|
| Lock check-in, median | 442.1 · 422.6 ms | 414.9 · 411.9 ms |
| Lock check-in, p95 | 568.7 · 595.1 ms | 584.0 · 733.0 ms |
| Save, median | 568.5 · 467.0 ms | 526.2 · 535.5 ms |
| Save, p95 | 661.3 · 573.7 ms | 566.1 · 575.7 ms |

The medians after sit inside the medians before; the difference between runs is the network. `pg_stat_statements` on production: `select "public"."session_guard"()` — **mean 0.283 ms** over 518 calls (max 7.544 ms) and **0.268 ms** over 72 (max 3.277 ms), the two entries `pg_stat_statements` keeps for it — against the lock beat's 3.836 ms and the save RPC's 4.743 ms (cumulative means since 2026-09-04). One index lookup per request, as the Create planned.

**(e) What it does not cover, and where it could quietly stop.** Storage and Realtime are not PostgREST: this app reaches Storage only through the service role and has no Realtime (R-191). And the wiring is a ROLE setting, not an object in any schema: the RLS gate's schema diff cannot see it, no schema dump carries it (`RESTORE-RUNBOOK.md` step 3b re-wires it), and a platform reset of `authenticator`'s settings would reopen DW-40 **silently**. `VERIFY-AT-BUILD.md` item 63 *(59 until Story 7.16a's Dev, 2026-10-17 — DW-361)* holds that; `rest-refused` re-executes it on production on every run, and `RLS-TEST.sql` asserts it from `pg_db_role_setting` in the container.

## 57. The app's line to the key store verified against Supabase's own root — the pinned CA connects, anything else is refused · 2026-09-29

**Why.** DW-50: `server/ghost-admin/db.ts` opened its one direct Postgres connection — the only path that can decrypt a Ghost key — with `ssl: 'require'`, and postgres.js 3.4.9 sets `rejectUnauthorized: false` for that (`src/connection.js:283-284`), so the line was encrypted and the far end was never checked. Story 5.24b pins the certificate the owner downloaded from the dashboard's database settings (`supabase/prod-ca-2021.crt`) and turns verification on. Every connection below was made from the app's own driver with `SUPABASE_DB_POOLER_URL` reaching the command through the environment only, by name, and ran `select 1` and nothing else.

**(a) The chain the pooler presents** (`openssl s_client -starttls postgres` against `aws-0-eu-central-1.pooler.supabase.com:6543`, host only, no credential): leaf `*.pooler.supabase.com`, to **2030-03-11** ← `Supabase Intermediate 2021 CA`, to 2033-10-21 ← `Supabase Root 2021 CA`, self-signed, `CA:TRUE`, **2021-04-28 to 2031-04-26**, SHA-256 `80:70:25:AD:…:72:E6:CA:FA`. The root is not in Node's bundle, which is why `'verify-full'` failed at Story 3.1 (§21j).

**(b) Executed at the story's Create**, a scratch script with the app's driver: the pinned root with `rejectUnauthorized: true` **connected**; a self-made CA was **refused `SELF_SIGNED_CERT_IN_CHAIN`**; Node's own bundle was **refused `SELF_SIGNED_CERT_IN_CHAIN`**; the pinned root with a wrong `servername` was **refused `ERR_TLS_CERT_ALTNAME_INVALID`** — so the chain AND the host name are checked (postgres.js hands `tls.connect` the host as `servername`, `src/connection.js:274-278`).

**(c) Executed at Dev**, the PEM read OUT OF `db.ts` rather than out of the file, which is what the deployed function holds:

| `ssl` | Result |
|---|---|
| `{ ca: SUPABASE_ROOT_CA, rejectUnauthorized: true }` — the code as shipped | **connected**, `select 1` → 1 |
| `{ ca: tls.rootCertificates[0], rejectUnauthorized: true }` — a real root, the wrong one | **refused, `SELF_SIGNED_CERT_IN_CHAIN`** |
| `'require'` — the code before this story | connected: it verifies nothing, which is the finding |

`run-verify-ghost-admin.py --check` re-executes the first two rows on every run. The deployed half — the function on Vercel decrypting through the pinned line — is **Test connection** on a connected site, run at Review and in the owner's manual test.

**(d) Where it could stop.** The pin is the root, not the leaf, so Supabase re-issuing the pooler's leaf under the same intermediate changes nothing. A new ROOT — before the pinned one expires on 2031-04-26, or at it — makes every decryption fail loudly as `credential_store_unavailable`, never trust silently. `VERIFY-AT-BUILD.md` item 64 *(60 until Story 7.16a's Dev, 2026-10-17 — DW-361)* carries the date.

## 58. Ghost Admin's own labels for the two paths Manage keys names — read in the admin bundles of 5.130.6 and 6.58.0 · 2026-09-29

**Why.** DW-86: Manage keys tells the customer where in Ghost Admin to find a Staff Access Token (`KEYS.staff.ask`) and where to regenerate keys (`KEYS.rollHint`), and both sentences had been written from memory of Ghost's screens. Read in Ghost's own admin source — the release tarballs `ghost-5.130.6.tgz` and `ghost-6.58.0.tgz` from the npm registry, read-only, `package/core/built/admin/assets/` (the method of memory `ghost-source-from-npm-tarball`) — which counts as read in source under standing rule 1.

| Label | 5.130.6 | 6.58.0 |
|---|---|---|
| the avatar menu's **Your profile** | `ghost-060c0f303364be7ed22510336af44764.js` | `index-BOJzlYiz.js` |
| the profile's **Staff access token** | `admin-x-settings/modals-B5dtfzsB.mjs` | `user-detail-modal-595z1N5r.js` |
| Settings → Advanced → **Integrations**, its tabs **Built-in** and **Custom** | `admin-x-settings/index-BVxh86CD.mjs` | `settings-KSWWQanQ.js` |
| the tab it OPENS on | `useState("built-in")` | `useState(\`built-in\`)` |
| the custom integration's **Regenerate** (Admin and Content keys) | `admin-x-settings/modals-B5dtfzsB.mjs` | `custom-integration-modal-CrGOI8IB.js`, `api-keys-Df6uv1dT.js` |

**What it settles.** `KEYS.staff.ask` — "Ghost Admin → your avatar → Your profile → Staff Access Token." — is right on both majors as written. `KEYS.rollHint` was not: both majors open the Integrations screen on **Built-in**, and a customer's own "Inflozo" integration is under **Custom**, a click the frames' sentence (`S11 Sites.dc.html` S11d `:232`, and S11e) never says. The hint is now "To roll keys: Ghost Admin → Settings → Integrations → Custom → Inflozo → Regenerate. Old keys stop working the moment you regenerate." — recorded as the third departure beside `KEYS` (R-74; the export is not edited), and `connect-rule.test.ts` pins both sentences.

## 59. Story 5.24c — a field's first Ghost release, bisected in npm's releases; the test sites seeded and recorded, private mode included; the matrix's Show-to frames swapped · 2026-10-01

**Why.** DW-127's version half: the matrix gated `@site` keys by release and no resource field, so P0·2's dating of the
author social handles (5.118.0) was never checked, and a design's `ghostCompat.minVersion` (DW-168) could not be held to
a resource field it reads. Read in Ghost's own source — the release tarballs `ghost-5.0.0.tgz`, `ghost-5.130.6.tgz` and
`ghost-6.58.0.tgz` from the npm registry, and every published 5.x release through jsDelivr's npm mirror for the bisection
(the method of memory `ghost-source-from-npm-tarball`); read-only, so read in source under standing rule 1.

**The diff, 5.0.0 → 5.130.6** (`core/server/data/schema/schema.js`, the columns of each table a Content API resource reads):

| Table | Added since 5.0.0 | In the matrix? |
|---|---|---|
| `posts` | `lexical`, `show_title_and_feature_image` | neither is a post-scope field (`@page.show_title_and_feature_image` is its own row) |
| `tags` | — | — |
| `users` | `threads`, `bluesky`, `mastodon`, `tiktok`, `youtube`, `instagram`, `linkedin`, and eight `*_notification` flags | the seven handles are author fields; the flags never reach the Content API (`clean.js`'s `author` deletes them) |
| `products` (tiers) | `currency`, `monthly_price`, `yearly_price`, `trial_days` | the first three already printed at 5.0.0, through the serializer's price relation (`api/canary/utils/serializers/output/tiers.js`, `serializeTier`); `trial_days` did not |
| `newsletters` | eighteen design columns | none is a newsletter field |

Every computed post field the matrix carries (`access`, `reading_time`, `excerpt`, `url`) is in 5.0.0's canary serializers.

**Bisected** over npm's published 5.x releases (the first release carrying the name; jsDelivr, one file per probe):

| Field | Absent at | Present at | Where |
|---|---|---|---|
| `author.threads` · `bluesky` · `mastodon` · `tiktok` · `youtube` · `instagram` · `linkedin` | 5.116.2 | **5.117.0** | the `users` columns (`schema.js`); `clean.js`'s `author` passes them through unfiltered at 5.117.0 |
| `tier.trial_days` | 5.7.1 | **5.8.0** | `api/endpoints/utils/serializers/output/tiers.js:74`, `serialized.trial_days = json.trial_days` |

Both are now `since` in `packages/library/contexts/matrix.json`, and `contexts.ts` gates a scope field by its `since` as it
gates a universal key — refused by `bindable` and left out by `offerBindings` below it (`contexts.test.ts`, DW-127). P0·2's
5.118.0 for the handles was one release late.

**Found beside it, and gated on the owner's ruling (Story 5.24c's Question 4, option 1, 2026-10-01).** Every bare helper the
matrix offered ungated at the 5.0.0 floor and that Ghost added inside 5.x — bisected the same way over
`core/frontend/helpers/{name}.js`, the first release shipping the file (re-checked on 2026-10-01 for `total_members`,
`total_paid_members`, `content_api_key`, `content_api_url` and `comments` at both releases of each pair, and `navigation`,
`post_class`, `content` present at 5.0.0):

| Helper | Absent at | Present at |
|---|---|---|
| `comments` (a field of the post scope) | 5.2.4 | 5.3.0 |
| `total_members`, `total_paid_members` | 5.3.1 | 5.4.0 |
| `content_api_key` | 5.95.0 | 5.96.0 |
| `content_api_url` | 5.97.3 | 5.98.0 |

No pilot reads any of the five (the designs use `data-helper="content"` and `"navigation"`, both at 5.0.0). Each now carries
its release as `since` in `packages/library/contexts/matrix.json`; `contexts.ts`' bare-helper path gates it exactly as a field
(`contexts.test.ts`, "Question 4" — red before the gate: `total_members` claimed at 5.3.1 was not refused).

**The test sites — Question 1's list, written on 2026-10-01 (the owner's Questions 1 and 5, option 1).** Every call below
went through the recorders' own client (`record-shim.py`'s `Ghost`) with the staff token, named by variable only
(`GHOST6_STAFF_ACCESS_TOKEN`, `GHOST5_STAFF_ACCESS_TOKEN`), from the main session after the owner's go-ahead (Question 5);
the first attempt, from a subagent, had been refused by the session's permission classifier and wrote nothing.

*Before.* Re-read with GETs only: both servers unchanged from the Create inventory (2026-09-29) — `casper` active,
`is_private` false and no password; T1 carries `inflozo-probe-13`, `-all`, `-contexts`, `-root` (and `racer`, `source`);
T3 the same four, `inflozo-probe-plain` and `theme` (package `inflozo-stress`); the tag `archive`, the author `umang` (T3:
a profile picture only), the tier `default-product` and the newsletter `default-newsletter` with the approved fields
empty; 33 published posts, 11 with an excerpt; no `inflozo-defaults-*` post or tag. The write script refused to write
unless every one of those held.

*Items 1–5, verbatim* (the leftover themes deleted without touching the active one; the images are `seed-ghost.py:74-75` —
its third, `:76`, now answers 404, so it was not used):

    GHOST6 DELETE /ghost/api/admin/themes/inflozo-probe-13/  -> 204
    GHOST6 DELETE /ghost/api/admin/themes/inflozo-probe-all/  -> 204
    GHOST6 DELETE /ghost/api/admin/themes/inflozo-probe-contexts/  -> 204
    GHOST6 DELETE /ghost/api/admin/themes/inflozo-probe-root/  -> 204
    GHOST6 PUT /ghost/api/admin/tags/6a86b61f3b29cb6183c011ae/ {"tags": [{"description": "Every past issue, newest first.", "feature_image": "https://static.ghost.org/v5.0.0/images/publication-cover.jpg", "accent_color": "#D96C3F"}]}  -> 200
    GHOST6 PUT /ghost/api/admin/users/6a86b33f3b29cb6183c00e4a/ {"users": [{"website": "https://inflozo.com", "location": "Remote", "cover_image": "https://static.ghost.org/v5.0.0/images/publication-cover.jpg", "facebook": "inflozo", "twitter": "@inflozo", "threads": "@inflozo", "bluesky": "inflozo.bsky.social", "mastodon": "@inflozo@mastodon.social", "tiktok": "@inflozo", "youtube": "@inflozo", "instagram": "inflozo", "linkedin": "inflozo", "profile_image": "https://static.ghost.org/v4.0.0/images/feature-image.jpg"}]}  -> 200
    GHOST6 PUT /ghost/api/admin/tiers/6a86b3413b29cb6183c00e59/ {"tiers": [{"description": "Every issue in full, and the whole archive.", "benefits": ["Every issue in full", "The whole archive", "Members-only notes"], "welcome_page_url": "/welcome/"}]}  -> 200
    GHOST6 PUT /ghost/api/admin/newsletters/6a86b3413b29cb6183c00e5a/ {"newsletters": [{"description": "A weekly letter from the editors."}]}  -> 200
    GHOST5 DELETE /ghost/api/admin/themes/inflozo-probe-13/  -> 204
    GHOST5 DELETE /ghost/api/admin/themes/inflozo-probe-all/  -> 204
    GHOST5 DELETE /ghost/api/admin/themes/inflozo-probe-contexts/  -> 204
    GHOST5 DELETE /ghost/api/admin/themes/inflozo-probe-root/  -> 204
    GHOST5 DELETE /ghost/api/admin/themes/inflozo-probe-plain/  -> 204
    GHOST5 DELETE /ghost/api/admin/themes/theme/  -> 204
    GHOST5 PUT /ghost/api/admin/tags/6a86b5fe6444934864da32a2/ {"tags": [{"description": "Every past issue, newest first.", "feature_image": "https://static.ghost.org/v5.0.0/images/publication-cover.jpg", "accent_color": "#D96C3F"}]}  -> 200
    GHOST5 PUT /ghost/api/admin/users/1/ {"users": [{"website": "https://inflozo.com", "location": "Remote", "cover_image": "https://static.ghost.org/v5.0.0/images/publication-cover.jpg", "facebook": "inflozo", "twitter": "@inflozo", "threads": "@inflozo", "bluesky": "inflozo.bsky.social", "mastodon": "@inflozo@mastodon.social", "tiktok": "@inflozo", "youtube": "@inflozo", "instagram": "inflozo", "linkedin": "inflozo"}]}  -> 200
    GHOST5 PUT /ghost/api/admin/tiers/6a86a9b96444934864da2f9b/ {"tiers": [{"description": "Every issue in full, and the whole archive.", "benefits": ["Every issue in full", "The whole archive", "Members-only notes"], "welcome_page_url": "/welcome/"}]}  -> 200
    GHOST5 PUT /ghost/api/admin/newsletters/6a86a9b96444934864da2f9c/ {"newsletters": [{"description": "A weekly letter from the editors."}]}  -> 200

Read back: T1 `casper` (active), `racer`, `source`; T3 `casper` (active), `source`; every field as written; T3's own
profile picture untouched.

*Item 6 — `python3 tools/probe/record-cards.py`, both majors* (DW-103). Per server, as the recorder's code writes it: the
two tags POSTed on this first run (`inflozo-defaults-b`, then `inflozo-defaults-a`), the two posts POSTed published
(`inflozo-defaults-1` at `2001-01-01T00:00:00.000Z`, `inflozo-defaults-2` at `2001-01-02T00:00:00.000Z`, each tagged one of
them) beside the three fixture documents, `outbound_link_tagging` switched off; in the `finally`, all five documents PUT back
to draft and `outbound_link_tagging` restored to `true`. The Content API, read inside the run with `filter=id:[…]` and no
order or limit: posts `inflozo-defaults-2`, `inflozo-defaults-1`; tags "Inflozo defaults A", "Inflozo defaults B"; limit 15 —
Ghost's default order, against both creation and slug order. Exit 0; `capture.json` changed in `content_api_defaults` and
its date only, `variations.html` in its generated date line only.

*Item 7 — `python3 tools/probe/record-contexts.py`, both majors* (DW-127, DW-99). The first run **voided on T3 at the
private-mode read-back**: `is_private` was back to `false`, the probe theme deleted and `casper` active, but the
`password` setting read back `null` where it had been `''`. Ghost stores every empty string written to a nullable column as
null — `setEmptyValuesToNull`, `core/server/models/base/plugins/data-manipulation.js:15-19`, 5.130.6 and 6.58.0 — so a
never-set password cannot be written back as `''`, and both read as no password (`settingsCache.get('password')` is falsy
either way). The recorder now reads `''` as `None` (`settings_of`, citing this), and the second run passed on both: per
server one theme upload, two activations and its DELETE (read back), then LAST `is_private` `true` with a throwaway
password (never printed or recorded) for under a minute while `/private/` and a wrong password's POST were fetched — both
HTTP 200, the error "Incorrect password." on 5 and "Incorrect access code." on 6 — then both settings PUT back and read
back: `is_private` `false`, the password empty. T1 was written only by the second run.

*After.* No `inflozo-probe-*` theme on either server; `is_private` `false`, password empty, `outbound_link_tagging` `true`;
the recorder's two posts drafts and its two tags invisible to the Content API (0 rows each); 33 published posts on each,
as before.

*Found, not written.* Three changes on T3 dated 2026-09-25 that no part of this story made reached the recording: the
post `probe-gated-post` retitled "PROBEs Gated Post" with an Unsplash feature image, "Reading the margins" given an
uploaded feature image in place of the dead `static.ghost.org` one, and `@site.portal_button_icon` now `icon-5`. And a
bare navigation `url` is now recorded as Ghost's helper (raw), as the matrix has typed it since Story 4.10.

*The recordings, read.* The seeded fields, a post's `custom_excerpt` and the private page print on both majors, and so do
`total_paid_members` (`0`) and `content_api_url` (the site's `/ghost/api/content/`); `contexts.test.ts`'s reverse rule named
every `unverified` row both now prove, and each lost its reason. `errorDetails`' rows stay `unverified`, cited in source.

**The matrix's Show-to frames (Question 2, option 1).** `MATRIX_DESIGNS="a1/1 a4/13" bash tools/matrix/run-matrix-gate.sh
--update` in the pinned image: `git status` showed exactly thirty `packages/library/baselines/a1/1/*-show-to-*.png` deleted
and the same thirty names added under `a4/13/` — every one a blank frame 240px tall at its viewport's width, byte-identical to a22/1's — and nothing
modified. Before the swap the full gate failed on exactly those (the thirty a1/1 orphans and the thirty missing a4/13 cases),
and no other case.

## 60. Which schemas PostgREST exposes, read over the wire on production — `private`, `storage` and `vault` refused 406 PGRST106; and what §16b, §23b and DW-294 claimed · 2026-10-01

**Why.** DW-294: `RLS-TEST.sql`'s exposure block read `current_setting('pgrst.db_schemas', true)`, which is unset both
in the gate's container and on production — hosted Supabase keeps PostgREST's exposed schemas outside the database, and
`pg_db_role_setting` carries no `pgrst.db_schemas` for `authenticator` (Story 5.24b's Create) — so it printed "PASS:
storage is not PostgREST-exposed (db_schemas = unset locally)" having checked nothing. Story 5.24d reads them where they
live. Every key reached its command by name only: `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_ACCESS_TOKEN`.

**(a) Over the wire.** `python3 tools/probe/run-verify-ghost-admin.py --check`'s new `schemas-off-rest` step:
`GET /rest/v1/inflozo_no_such_table?limit=0` with the publishable key and one `Accept-Profile` each.

| `Accept-Profile` | HTTP | `code` |
|---|---|---|
| `private` | **406** | `PGRST106` |
| `storage` | **406** | `PGRST106` |
| `vault` | **406** | `PGRST106` |
| `public` | 404 | `PGRST205` |
| `graphql_public` | 404 | `PGRST205` |

The 406's hint, verbatim: "Only the following schemas are exposed: public, graphql_public". PostgREST refuses an
unexposed profile before it looks for any table, so the table need not exist and no row is read either way; the two
exposed schemas answer `PGRST205` (no such table in their schema cache) — the control. The line as printed:

    PASS  schemas-off-rest: GET /rest/v1/inflozo_no_such_table with SUPABASE_PUBLISHABLE_KEY, Accept-Profile -> private 406 PGRST106, storage 406 PGRST106, vault 406 PGRST106, public 404 PGRST205, graphql_public 404 PGRST205 (406 PGRST106 wanted for private, storage, vault; not 406 for public, graphql_public); PostgREST's hint: Only the following schemas are exposed: public, graphql_public

**Its control, planted and reverted:** `graphql_public` added to the must-be-unexposed list → `FAIL schemas-off-rest: …
WRONG: graphql_public`, `RESULT: FAILED`, exit 1.

**(b) The setting itself,** read-only through the Management API: `GET
https://api.supabase.com/v1/projects/<ref>/postgrest` with `SUPABASE_ACCESS_TOKEN` → **200**, `db_schema`
`"public,graphql_public"` — the same list as the hint. That answer also carries `jwt_secret`, so a probe that reads it
prints the one field it needs and nothing else.

**(c) The database gate, which cannot see it.** The block in `RLS-TEST.sql` keeps its two FAIL branches for a
database-level `pgrst.db_schemas` and, when there is none, prints `NOT ASSERTED HERE: … schemas-off-rest step reads them
over the wire` — `bash supabase/tests/run-rls-gate.sh`, exit 0. Its branches, executed in the gate's container with a
session-level setting planted before the block: `public, graphql_public, storage` → `FAIL: storage is an exposed
PostgREST schema`, psql exit 3; `public, graphql_public` → `PASS: neither private nor storage is in the database-level
pgrst.db_schemas`; reverted.

**(d) What this corrects — the earlier sections are left as written.** §16b's "`storage` is not a PostgREST-exposed
schema — `GET /rest/v1/buckets` with the publishable key returns 404" sent no `Accept-Profile`, so it asked `public` for a
table named `buckets`, and a 404 is what `public` answers whether `storage` is exposed or not: it said nothing about
`storage`. `vault-off-rest` (§21j) has the same shape — its three 404s prove the Vault views and `site_credentials` are not
in `public`, not that `vault` or `private` is unexposed — so DW-294's "`private` is still covered over the wire" was not
so either. §16b's and §23b's "which `RLS-TEST.sql` asserts" held only for a database-level setting, which neither target
has. From this section on, the reading is `schemas-off-rest`, on every `--check`.

## 61. Ghost's actions log records an edit made in Ghost Admin and never a staff-token write — read in source on both majors and on both logs; the hand changes on T3 named · 2026-10-01

**Why.** DW-299: three changes on T3 that no probe made reached Story 5.24c's recording (§59, *Found, not written*), and
nothing said whose they were. Read-only, through `record-shim.py`'s client with `GHOST5_STAFF_ACCESS_TOKEN` and
`GHOST6_STAFF_ACCESS_TOKEN` by name — GETs only; Ghost's source from jsDelivr's npm mirror, read-only (the method of memory
`ghost-source-from-npm-tarball`), so read in source under standing rule 1.

**(a) The two logs.** `GET /ghost/api/admin/actions/?include=actor&filter=created_at:>='2026-09-01 00:00:00'` (the route
is `core/server/web/api/endpoints/admin/routes.js:331`, 5.130.6): T3 29 rows, T1 12, every one `actor_type` `user`, the
owner. T3's on 2026-09-25 and -26:

| UTC | Event | What |
|---|---|---|
| 2026-09-25 04:48:01, 04:49:04 | edited post | "PROBEs Gated Post" (`probe-gated-post`) |
| 2026-09-25 04:48:05, 04:48:33 | edited user | Umang — his own profile |
| 2026-09-25 04:50:57 | edited post | "Reading the margins" |
| 2026-09-26 12:25:08 – 12:26:30 | edited setting, three times | `members_signup_access` |
| 2026-09-26 16:34:42 – 16:35:09 | edited setting | `announcement_background`, `announcement_content`, `announcement_visibility` (twice) |
| 2026-09-26 16:35:18, 16:35:33 | edited setting | `portal_button`, `portal_button_style` |
| 2026-09-26 16:35:44, 16:35:54 | edited setting | `portal_button_icon` (twice) |

What those settings read now (`GET settings/`), against 5.130.6's `default-settings.json`: `members_signup_access` `all`,
`portal_button` `false` and `portal_button_style` `icon-and-text` — Ghost's defaults; the three `announcement_*` — the
values `seed-ghost.py` seeds; and **`portal_button_icon` `icon-5`**, default none — the one his edits left changed. §59
dated it 2026-09-25; the log says 2026-09-26, 16:35 UTC. The recording also gained his T3 profile picture
(`content/images/2026/09/luca-bravo-O453M2Liufs-unsplash.jpg`, `null` in Story 4.6's `ghost5.json`): no probe writes
`profile_image` (`tools/probe/` only reads it), §59's 2026-10-01 PUT of `users/1` left it out, and the two rows above are
the only user edits T3 logged between the two recordings. T1's 12 rows: his own profile and an integration with its two
keys (2026-09-08); the accent colour, both navigations and the integration's name (2026-09-09); and `active_theme` set four
times, in two pairs about 20 s apart (2026-09-14).

**(b) The staff-token writes are absent — the control.** §59 records, verbatim with their 200s and 204s, the staff-token
writes made to both servers on 2026-10-01 — on T3 six theme DELETEs and PUTs of a tag, `users/1`, a tier and a newsletter,
then both recorders' tags, posts, settings and theme activations. Not one is in either log, whose last rows are
2026-09-26 16:35:54 (T3) and 2026-09-14 11:25:29 (T1); T3's `users/1` reads `updated_at` 2026-10-01T09:56:53Z — that PUT —
while its last logged user edit is 2026-09-25 04:48:33. No probe signs into Ghost Admin as a user (no session sign-in in
`tools/`, no Ghost password in `tools/probe/.env`), so a `user` row is a person in a browser.

**(c) Why, in source.**

| Step | 5.130.6 | 6.58.0 |
|---|---|---|
| a staff token is an `api_keys` row with a `user_id` and no `integration_id`; its request carries both `req.api_key` and `req.user` | `api/endpoints/users.js:36` (`ApiKey.add({user_id, type: 'admin'})`); `schema.js:411-412`; `services/auth/api-key/admin.js:82-83,187-190` | `schema.js:404-405`; `admin.js:82-83,187` |
| the API framework sets `context.integration = {id: api_key.integration_id}` whenever a key is present — `{id: null}` for a staff token | `@tryghost/api-framework` 1.0.2 `lib/http.js:29-36` | 3.3.5 `lib/http.js:34-35` |
| `getActor` returns the integration whenever `context.integration` is truthy — here `{id: null, type: 'integration'}` | `models/base/plugins/user-type.js:13-19` | `:13-16` |
| `actions.actor_id` is NOT NULL, and the insert's failure is caught and only logged — the write succeeds, its row is dropped | `schema.js:822`; `models/base/plugins/actions.js:26-37,124` | `schema.js:921`; `actions.js:34,124` |

**What it settles.** A row in either log is a person's edit in Ghost Admin; nothing in `tools/` writes one. A custom
integration's key WOULD be logged — its `integration_id` is set, so the actor has an id — and none is in either log. The
three changes DW-299 names, and the profile picture, are the owner's and are kept; `RESET-PROTOCOL.md` § Ghost says so.

## 62. The NQL term grammar — a title search Ghost cannot fail to parse, read and executed on the pinned nql-lang and mongo-knex, then read-only on both majors · 2026-10-02

**Why.** DW-248 (Story 5.24e): on a site with more posts than the editor's list holds, typing must search Ghost itself.
Ghost counts every Content API answer of 400 or more against the customer's network (§51), so the filter the editor
sends must be one Ghost cannot fail to parse. Read in the npm tarballs of `ghost` 5.130.6 and 6.58.0 and of the packages
their filter path resolves — nql-lang 0.6.3 and mongo-knex 0.9.1 for Ghost 5 (§15g's dated note), nql-lang 0.7.0 and
mongo-knex 0.11.2 for Ghost 6 — then executed: both parsers and both LIKE builders on those exact packages, and the
editor's own request on T1 and T3, read-only. Keys by name only: `GHOST5_URL`, `GHOST6_URL` and the Content keys stored
for them.

**(a) The source.**
- The posts input serializer wraps a filter as `(<filter>)+type:post` (`input/posts.js:134` on 5, `:130` on 6).
- nql-lang's STRING token is `['](\\['"]|[^'"])+?[']` (`src/nql.l:33`, identical in 0.6.3 and 0.7.0): any character but
  a quote, or a backslash and a quote. `~ STRING` strips the outer quotes, turns `\'` and `\"` back into the quote
  (`lib/scope.js:42-45`) and builds a case-insensitive RegExp with every metacharacter escaped (`stringToRegExp`).
- mongo-knex compiles that to `lower(title) LIKE ? ESCAPE '*'`, the value bound, with `*`, `%` and `_` escaped
  (`processRegExp`; 0.9.1 `:46` and `:481`, 0.11.2 `:142` and `:826`).
- Ghost 5's `setDefaultOrder` (`input/posts.js:94-102`) passes a filter sent WITHOUT an `order` to `slugFilterOrder`,
  which matches `/slug:\s?\[(.*)\]/` anywhere in the text — a quoted term included — and writes the slugs unescaped into
  `CASE WHEN … = '<slug>'` (`slug-filter-order.js:9`), then `orderRaw` (`crud.js:103-104`). Ghost 6 binds them (`:88-98`,
  `crud.js:138-143`). An explicit `order` skips both.

**(b) Executed on the pinned packages.** Each term escaped as `searchRead` (`apps/web/lib/live-content.ts`) escapes it,
wrapped as the serializer wraps it, and fed to both parsers and both LIKE builders.

| Terms | nql-lang 0.6.3 · 0.7.0 | mongo-knex 0.9.1 · 0.11.2 |
|---|---|---|
| 27 terms: plain words, `it's`, `say "hi"`, `a\b`, a trailing `\`, `\'`, `\"`, `x' OR 1=1 --`, `slug:[a,b]`, `') + slug:[x]`, `50% off`, `snake_case`, `star*`, `(parens)`, `[brackets]`, `a+b,c`, `~tilde`, `.*+?{}\|`, `café ☕ 中文`, `''`, `""`, `\\`, a tab, 100 × `x` | every one parsed to `{$and: [{title: {$regex: /…/i}}, {type: 'post'}]}`, its RegExp matching the term | `%` + the lowercased term, `*` `%` `_` escaped, + `%`, on both |
| `^caret`, `dollar$` | parsed | 0.11.2 as above; **0.9.1 reads the escaped anchor as an anchor**: `caret%` and `%dollar` — a narrower match on Ghost 5, never an error |
| **Controls:** `it's` and `say "hi"` unescaped, and the empty term | **`Query Error: unrecognized text`** on both — the 400 a real Ghost answers | — |

**(c) Executed on both majors.** `searchRead` and the editor's own address builder made each request, sent with
`Accept-Version: v5.0` and `Origin: https://app.inflozo.com`.

| Server | Request | Answer |
|---|---|---|
| T3 ghost5 | the control: the newest post's longest title word, upper-cased — `title:~'PROBES'`, `limit=15`, `order=published_at desc` | HTTP 200, 1 row, that post |
| T3 ghost5 | `title:~'it\'s \"x\" \ slug:[a,b] 50%_*'` | HTTP 200, 0 rows |
| T1 ghost6 | the control, `title:~'PROBE'` | HTTP 200, 1 row, that post |
| T1 ghost6 | the same escaped term | HTTP 200, 0 rows |

**What it settles.** Escaping `'` and `"` is the whole grammar: nothing else ends the string, so every term of 1–100
characters parses, and `SEARCH_TERM`'s floor of 2 never sends the empty one. `order` is always sent, so no term's
`slug:[…]` reaches Ghost 5's raw SQL. On Ghost 5 a term starting `^` or ending `$` matches as a prefix or a suffix (a
mongo-knex 0.9.1 quirk). **What it does NOT say:** nothing ran through a Ghost(Pro) edge (DW-249).

## 63. What Ghost's slugify really writes — unidecode's UTF-8 class read over UTF-16, and an import's slug, read in source and executed on both pins · 2026-10-02

**Why.** DW-258 (Story 5.24e): Story 5.18's `slugShaped` (lowercase letters of any script, single hyphens) and 5.19's
`GHOST_SLUG_RE` (`^[a-z0-9_-]+$`, "ASCII only via unidecode") disagreed, and neither was executed. Ghost's source came
from the npm tarballs (`ghost-5.130.6`, `ghost-6.58.0`, and each dependency at the version its lockfile resolves),
read-only, then executed locally on those exact packages. Nothing was written to any Ghost site.

**(a) The chain.** A tag's slug: `models/tag.js:125-131` (6.58.0; `:119-125` on 5.130.6) → `generateSlug`
(`models/base/plugins/generate-slug.js:73`) → `@tryghost/security` `string.safe` → `@tryghost/string` `slugify` →
`unidecode`. 6.58.0: security 1.0.6 → string 0.2.21 → unidecode 0.1.8 (pnpm-lock; Ghost's direct string 0.3.5 →
unidecode 1.1.0 is not on this path). 5.130.6: security 1.0.1 → string 0.2.15 → unidecode 0.1.8 (yarn.lock; the direct
0.2.17 is not on the path). `lib/slugify.js` is identical in 0.2.15, 0.2.17, 0.2.21 and 0.3.5, and `utf8_rx` is identical
in unidecode 0.1.8 and 1.1.0. The old comment cited the direct pins, 0.3.5 and 0.2.17.

**(b) The bug.** `utf8_rx = /(?![\x00-\x7F]|[\xC0-\xDF][\x80-\xBF]|[\xE0-\xEF][\x80-\xBF]{2}|[\xF0-\xF7][\x80-\xBF]{3})./g`
was written for UTF-8 bytes; JavaScript hands it UTF-16 code units. A U+00C0–U+00DF character before one in
U+0080–U+00BF (U+00E0–U+00EF before two, U+00F0–U+00F7 before three) is read as a valid multibyte sequence and left
alone; slugify then lowercases it. U+0080–U+009F and U+00AD are stripped first (`strip-invisible-chars`) and `£` is
replaced, so the protecting followers are U+00A0–U+00BF less those. Executed on both pins: `« Café »` with ASCII spaces
→ `cafe`; with no-break spaces → `café`; `É»` → `é`; `÷»»»` → `÷`.

**(c) Every character.** Every BMP code unit, alone, before 1–3 characters in U+00A0–U+00BF and after `x`, with and
without `importing` (1,777,672 calls per pin), plus 600,000 random strings over ASCII, Latin-1 and other scripts. Every
output matches `^[a-z0-9_×ß-þ-]*$`. The characters outside `[a-z0-9_-]` that survive are exactly × (U+00D7) and
U+00DF–U+00FE, 33 of them, the same on both pins. Nothing past Latin-1 survives (`中文` → `zhong-wen`, `ā` → `a`, astral
characters vanish).

**(d) Imports.** `string.safe(s, {importing: true})` sets `requiredChangesOnly`, which skips collapsing `--` and
stripping edge hyphens. `generateSlug` passes `importing` for a post's or page's slug (`models/post.js:868` on 6.58.0,
`:828` on 5.130.6), never for a tag (`tag.js` above; one added through a post, `post.js:627`, passes
`skipDuplicateChecks` only) or a user (`user.js:261-268`). Executed: `a--b`, `-lead` and `trail-` survive an import, and
become `a-b`, `lead` and `trail` otherwise. 191 characters is Ghost's own ceiling (`generate-slug.js:75`); an import is
not cut to 185.

**(e) Downstream.** nql-lang 0.6.3 and 0.7.0 parse `tag:'café'`, `tag:café`, `tag:'a--b'`, `tag:'-lead'` and
`authors:'þ×÷'` (executed). Before `validate.ts`'s filter class admitted ×ß–þ, the fold's `tag:'café'` threw
`bad-get-filter` at emission (the stress build exited 1); with HEAD's slug grammar the fold ignored `café`. After: the
stress theme (a scratch copy, the `tag` Source's slug `craft` → `café`) emitted `{{#get "posts" filter="tag:'café'" …}}`,
and gscan 4.49.7 (v5) and 6.4.2 (v6) gave 0 errors, 0 warnings. Control: `author:'café'` in the same get gives
GS001-DEPR-AUTH-FILT, 1 error on each. T1 and T3, read-only Content API GETs: `tags/?filter=slug:'café'` and
`posts/?filter=tag:'café'` return 200 with no rows on both; the control `slug:'craft'` returns 200 with one row.

**Result.** One grammar: `GHOST_SLUG_RE = /^[a-z0-9_×ß-þ-]+$/`, and `slugShaped` is at most 191 characters matching it.

## 64. `include=tiers` — the reads View as re-checks per visitor, and what a tier carries, read in source and executed read-only on both majors · 2026-10-02

**Why.** DW-270 (Story 5.24e): a `tiers` post's access turns on its `tiers` (`postAccess`; Ghost's own `!post.tiers`
blocks), and the editor's reads asked for none, so the paid View as visitor read a `tiers` post as locked.

**(a) The source.**
- `tiers` is an allowed include on Content API posts and pages (`posts-public.js:9` on 5, `:11` on 6;
  `pages-public.js:6` and `:8`).
- Ghost's own frontend reads its entry and its lists with `include: 'authors,tags,tiers'` (`entry-lookup.js:41` and
  `:42`, `fetch-data.js:20` and `:13`).
- The relation selects the tier's whole row, `products.*` (`models/post.js:140`, `:147`).
- The mapper (`mappers/posts.js:58-78` on 5, `:76-96` on 6) sets `tiers` by visibility: `public` and `members` carry
  every tier, `paid` the paid tiers, `tiers` its own filtered to the paid (`:68-70` and `:86-88`). A read without the
  include carries no `tiers` key at all.

**(b) Executed.** Home's feed, read exactly as the editor now reads it: `feedRead(null, 1, 12)` —
`include=tags,authors,tiers&limit=12&page=1&formats=mobiledoc`.

| Server | Answer |
|---|---|
| T3 ghost5 | HTTP 200, 12 rows: 11 `public` rows, each carrying the free and paid tiers; 1 `paid` row, carrying the paid tiers only |
| T1 ghost6 | the same |

A tier as Ghost sends it, on both: `active, created_at, currency, description, id, monthly_price, monthly_price_id, name,
slug, trial_days, type, updated_at, visibility, welcome_page_url, yearly_price, yearly_price_id`. After `pick`'s
`TIER_FIELDS`: `active, currency, description, id, monthly_price, name, slug, trial_days, type, visibility,
yearly_price`. `benefits` is not on this relation.

**What it settles.** The include is accepted on both majors, so the paid visitor's access on a `tiers` post is Ghost's own
answer. `{{#get}}` rows are re-read for no visitor, so `INCLUDE.posts` and the theme's `POSTS_INCLUDE` stay
`tags,authors` and no shim fixture is re-recorded. **What it does NOT say:** neither test site holds a `visibility:
tiers` post (read 2026-10-02); its paid tiers rest on the mapper read in source, and the live walk simulates one by
`page.route`.

**(c) Pages too** (Story 5.24e's Dev audit, 2026-10-02 — the subject read sends the include on pages as well, and (b)
executed posts only). Read-only Content API GETs, `limit=3`, each with the include and without it as the control:

| Server | `pages/?include=tags,authors,tiers` | `pages/?include=tags,authors` | `posts/` with the include · without |
|---|---|---|---|
| T3 ghost5 | HTTP 200, 2 rows, `tiers` on every row (Free, Ghost5, Ghost5 Pro) | HTTP 200, 2 rows, no `tiers` key | 200, 3 rows, `tiers` on every row · 200, no `tiers` |
| T1 ghost6 | HTTP 200, 2 rows, `tiers` on every row (Free, Ghost6, Ghost6 Pro) | HTTP 200, 2 rows, no `tiers` key | the same |

So a Page subject's read with `tiers` is never a 4xx on either major: the include is accepted on pages, and the key
appears only when asked for.

## 65. The edit lock's `leave` — a going tab backdates its own beat, executed against the schema under RLS and walked on the build before it and on a local build of it · 2026-10-02

**Why.** DW-240 and DW-244 (Story 5.24e): `pagehide` cannot tell a reload from a close, and its `release` DELETEd the row,
so a reload's gap let another session acquire, a late release could delete the reloaded tab's own row (the review's
deployed walk at `8ac31e6d`), and the tab-close flush could land after another session had taken the lock (423). A
going tab now sends `leave`: `heartbeat_at` set to `now − STALE_MS + LEAVE_GRACE_MS` (`apps/web/lib/lock.ts`, 10 s),
filtered on the project, the session and the `heartbeat_at` this tab last heard — no column, so no migration (R-99).
Since the audit the route also writes nothing when the stamp would move the beat FORWARD (`leaveBacks`: a leave can never
revive a stale row), it answers 400 to a beat not shaped as a timestamptz (`leaveBeat`, where Postgres's own refusal was a
502), and a tab whose id is not kept in `sessionStorage` sends `release`, its reload getting a new id.

**(a) Executed against the schema.** `postgres:17-alpine`, the prelude, every file in `supabase/migrations/` and the RLS
gate's own fixture (`supabase/tests/rls.sql`), then a scratch block as the OWNER — `set role authenticated`, the owner's
`request.jwt.claim.sub` — on the fixture's lock row (holder and generation as the gate left them):

    NOTICE:  HEAD: a late release (DELETE on the session) changed 1 row(s)
    NOTICE:  PASS: a late leave carrying the old beat changed 0 rows
    NOTICE:  PASS: a timely leave changed 1 row: the beat is 00:00:50 old, the holder and generation 9 unchanged

The control is the first line: the reloaded page's beat (`heartbeat_at` moved on) landed, and the DELETE the release
used, filtered on the session alone, still took the row (rolled back in a subtransaction). The `leave` carrying the old
beat matches nothing; one carrying the beat now held backdates it into the grace and leaves `holder_session_id` and
`lock_generation` alone, so `guard_lock_takeover` and the monotonic guard never fire. `heartbeat_at` is in
`authenticated`'s UPDATE grant (`complete_schema.sql:1255`) under the owner's policy.

**(b) The walk, both ways.** `tools/probe/run-verify-lock.cjs`'s new last stops, each reading who holds from the row
first. Against `app.inflozo.com` while it served `3c88798f` (LOCAL RUNs, the build before this story):

| Stop | Its control | At `3c88798f` |
|---|---|---|
| DW-240 (a) — the holder reloads; its reloaded page's first lock call is held while the other session, told by the lock's own `released` signal, reads the lock | held, the going page's leave LANDED first (the row gone, or the holder's and aged into the grace — asserted since the audit, no longer only printed), and the other session's acquire answered | **the other session holds the lock** — the release had freed it — in every run that reached it |
| DW-240 (b) — the going page's leave (or release) held until the reloaded page has beaten, then sent | held, the beat seen, the late call answered 200 | **the row is gone** — the late release deleted the reloaded page's own row |
| DW-244 — one edit owed on this device; its flush held; the going page's own `pagehide` leave (or release) held, then sent and its answer awaited; the tab gone at once; only then the other session's read, then the flush | held; the call answered 200; the row read as LEFT — gone, or the going tab's and aged into the grace — before the read, else "control not met" and no pass | **the flush answered 423** — HEAD's release (200) had deleted the row, and the other session's read took the lock |
| R-214 — the edit owed on this device alone; Sign out pressed in a second tab of the same browser | on disk, listed, not in the cloud | **the copy survives the sign-out and the edit is unsent** |

DW-244's first version could not go red at HEAD — its leave was not ordered before the other session's read, so HEAD's
release had not landed inside it and the flush answered 200 — which is why the stop now sends the held leave itself and
reads the row as left first. The audit's run at `3c88798f` (5 FAIL, 81 PASS): the four rows above red as the table says,
DW-244's control met (`"leaves":["release"],"leaveAnswer":200,"leftRow":null`, the flush sent 873 ms after the read), and
one row of Story 5.17's — B's unanswered sentence read "Asking…" — in that run alone; it passed in the runs before it and
on the local build.

The same walk against a local `next start` of this tree on the same Supabase (`APP_ORIGIN=http://127.0.0.1:3000`): every
stop green, and every other row with them — on the audit's run 0 FAIL, 86 PASS, DW-244's leave having aged the row to
52 070 ms before the read, the flush — sent 984 ms after the read — answering 200, and the other session taking the lock
at the grace's edge. Two things the runs found and the code now carries:

- **A reload's first beat goes before this device's journal is read**, so with `leave` it wrote 0 over the row's count
  for up to a heartbeat (the walk's two reload rows failed on the first local build). A beat now carries no count until
  the journal is read, and a beat with none leaves the stored count standing (`countPatch`, `lib/lock.ts`).
- **A request an unloading document sends is not one Playwright's route reliably meets** — a pagehide leave was held in
  some runs and missed in another, and a navigation's flush was missed in two — so the walk dispatches `pagehide` and
  the hide in the live page, the editor's own listeners sending the same requests, and leaves straight after the page's
  own beat has answered: a beat in flight as a tab goes moves the row past the beat its leave carries, and that close
  then goes stale as a crashed tab's does (~60 s), a ceiling named beside `leaving` in `editor.tsx`. The owner kept it
  for now (R-228, 2026-10-02); the per-page id that removes it, a migration, is DW-307, Story 7.18c.

Two rows that predate the story were stale since Story 5.22 and are re-read: the first-frame sampler counts a sample of
the server's skeleton as not yet drawn (the shell mounts in the browser alone), and the hand-over row accepts a row
already taken by the other session's own poll.

*(Dated note, Story 7.18c, 2026-10-20: R-228's ceiling above is CLOSED by the page id (DW-307). `edit_locks` gained
`page_id` and `page_left` (`20261021120000_edit_lock_page.sql`); the leave now filters on its own page, unleft, and keeps
this section's forward-move guard inside the statement (`heartbeat_at > leaveStamp(now)`), and a beat is refused by a row
its own page has left — so a close with its beat in flight frees the lock in either order of landing. The heard-beat
filter, its shape check and its forward-move function are gone from `lib/lock.ts` and the route. The orderings are §87.
"Story 7.18" above was corrected to 7.18c, the story R-259 split it into.)*

## 66. §60's reading, wired into CI's `rls` job — the two values read from Vercel's production env by name · 2026-10-02

**Why.** DW-302 (Story 5.24e): §60's reading ran only inside `run-verify-ghost-admin.py --check`, which no gate runs, so a
change to the exposed schemas in Supabase's dashboard would not have stopped the next publish. The assertion moved
unchanged into `tools/probe/check-schemas-off-rest.py` (stdlib), which CI's `rls` job runs after `run-rls-gate.sh` on
every push. `deploy` still needs `[check, rls]` (R-116), so a red reading publishes nothing, and `--check`'s
`schemas-off-rest` calls the same `check()`. Values reached each command by name only: `SUPABASE_URL`,
`SUPABASE_PUBLISHABLE_KEY`, `VERCEL_TOKEN`, `VERCEL_TEAM_ID`, `VERCEL_PROJECT`.

**(a) Where CI gets the two values.** GitHub holds only Vercel's secrets, and none was added. Read-only:
`GET /v10/projects/{p}/env?teamId={t}&target=production` lists both as `encrypted`, target `production`;
`GET /v1/projects/{p}/env/{id}?teamId={t}` answers each with `decrypted: true` and a value equal to `tools/probe/.env`'s
(compared in memory, printed as a boolean). The list is the CLI's own `getEnvRecords` (vercel@62.1.0,
`dist/chunks/chunk-4NICAS7W.js`, read in source); the by-id GET is in no part of that CLI's dist — it is Vercel's REST
read of one variable, which corrects the Create's "the CLI's own pair". `vercel pull`'s `/v3/env/pull/…`
(`pullEnvRecords`) returns every value, `SUPABASE_SECRET_KEY` included, which is why the check does not use it.

**(b) The readings.** From the environment and from Vercel, each exit 0, one line, no value:

    PASS  schemas-off-rest: GET /rest/v1/inflozo_no_such_table with SUPABASE_PUBLISHABLE_KEY, Accept-Profile -> private 406 PGRST106, storage 406 PGRST106, vault 406 PGRST106, public 404 PGRST205, graphql_public 404 PGRST205 (406 PGRST106 wanted for private, storage, vault; 404 PGRST205 for public, graphql_public); PostgREST's hint: Only the following schemas are exposed: public, graphql_public; SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY read from the environment, by name

— and the same line ending `read from Vercel's production env, by name`, with the project's name and with its `prj_` id.
`run-verify-ghost-admin.py --check` printed the same reading and passed every step. The RLS gate's notice now names the
script: `NOT ASSERTED HERE: no database-level pgrst.db_schemas, so this block cannot see which schemas PostgREST exposes
-- tools/probe/check-schemas-off-rest.py reads them over the wire, run by CI's rls job after this gate`.

**(c) The controls**, each planted in memory against the real `main()`, each `FAIL` and exit 1: `graphql_public` added to
the schemas that must be refused (`WRONG: graphql_public`); `public` alone expected as exposed (`WRONG: the hint names
[('public', 'graphql_public')], not exactly public`); a project id Vercel does not hold (`COULD NOT ASK: Vercel's env
list answered 404. Nothing was judged, so it fails closed`). Since the audit they are also the script's own stdlib
`--self-check`, which the root `pnpm test` runs beside the recorders' self-checks: `check()` over canned answers — the
pass shape, each planted list, no answer, a 401, a 500, another status, a verdict with no code — each verdict as wanted
(`SELF-CHECK PASS  check-schemas-off-rest: 8 canned answers`). With (d)'s new guard planted off it FAILed: `a 401, the
key refused: wanted COULD NOT ASK, got WRONG`.

**(d) It fails closed.** No answer, a non-JSON answer and a missing name each print `COULD NOT ASK` and exit 1 — and,
since the audit, so does any Supabase answer that is not one of PostgREST's two verdicts, a 404 or a 406 carrying its
`code`: a 401, a 5xx, any other status, or a verdict with no code. Nothing such an answer says is about the schemas, so
it is never judged; before, a JSON 401 or 5xx printed `WRONG:` as though PostgREST had exposed one. The live reading
above is unchanged by it: every answer was a verdict, and the line still reads `PASS`.
**What it does NOT say:** CI's own run — its `rls` log on the push carries the line, read at Review.

## 67. Portal's five icons on the floating button — recorded on both majors, each site put back and read back · 2026-10-02

**Command.** §55's, run once on 2026-10-02 in the main session on the owner's go ("Yes, write to the test sites for
5.24e"): `env $(grep -E '^(GHOST5_URL|GHOST5_STAFF_ACCESS_TOKEN|GHOST6_URL|GHOST6_STAFF_ACCESS_TOKEN)=' tools/probe/.env | xargs) node tools/probe/record-ghost-surfaces.cjs`.
Besides §55's writes it now sets `portal_button_icon` to null (Ghost's person) for the three style recordings, then steps
it through Portal's five presets (`PORTAL_ICONS`, read from `apps/web/lib/probe-rule.ts`) at `icon-and-text`, loading the
home page anonymously at 1440 × 900 for each. The icon is put back in a PUT of its own after the rest, so the button is
off again before it, and everything is read back. Both servers read back as found: T3 `portal_button` false,
`portal_button_style` `icon-and-text`, `announcement_visibility` `["visitors"]`, `portal_button_icon` `icon-5`; T1 the
same with `portal_button_icon` null. Every §55 Ask First finding held again on both majors, and so did the new one.

**Why.** DW-278 (Story 5.24e): the canvas drew Ghost's person on the floating button whichever icon the site chose. The
presets' markup was read in Portal's source (2.69.339 `trigger-button.jsx` :104-143 and its `button-icon-{1..5}.svg`
modules; 2.51.5 the same), which is a hypothesis until a page shows it (standing rule 1), and `apps/web/tokens.test.ts`
lets Ghost's surfaces write only a colour Ghost itself put on a recorded page.

| `portal_button_icon` | T3 `ghost5.inflozo.com` 5.130 | T1 `ghost6.inflozo.com` 6.58 |
|---|---|---|
| `icon-1` … `icon-5` | each an inline `<svg>` drawn **24 × 24** at x 33, y 28 inside the trigger frame, inline style `width: 24px; height: 24px; color: rgb(255, 255, 255);` | the same, and each preset's markup byte-identical to T3's |
| the colours in the markup | white throughout; `icon-2` spells it `#FFF`, the other four `#fff` | the same |

**What it means.** Each preset is drawn as Portal draws it: `apps/web/lib/ghost-surfaces.ts`'s `buttonMarkup` writes the
recorded SVG for a preset, and `apps/web/ghost-surfaces.test.ts` holds all five, per commit, byte for byte to this
recording on both majors (a recording without `portal.icons` FAILS, naming this command). `icon-2`'s `#FFF` is now a
colour Ghost put on a recorded page, so `tokens.test.ts` admits it.

**What this does NOT say.** An uploaded icon (any other `portal_button_icon`, drawn as an `<img>` 26 × 26 with an empty
`alt`) is read in Portal's source only: no image was uploaded to either site. The icons were recorded beside a label
(`icon-and-text`) at 1440 only; a member's look is still §55's, read in source.

## 68. R-173's link rule in a real theme — the reference token block on a probe theme, both majors, a post's body included (R-229) · 2026-10-03

**Command.** `python3 tools/probe/record-token-links.py` — one theme upload per server and two activations, the previous theme restored and the probe theme deleted in a `finally`, both read back; record-cards.py's own draft article read as each line below says; no other content, no setting and no key written.

**Why.** R-173 (Story 5.14) gives every plain link — an `<a>` with no class — the pack's `--link-color` and `--link-decoration` through the token block at zero specificity, and keeps a coloured ground's own words with a forced underline (Story 5.24c); R-229 (owner, 2026-10-03, Story 6.1's Question 1) ruled that the rule reaches a post's body too. Until now all of it ran on the canvas alone. This is the first theme that ships the token block: `packages/section-runtime/reference-tokens.css`, byte-for-byte what `referenceTokensCss()` emits, inline in `default.hbs`. Gate: Ghost 5.x via gscan 4.49.7 — 0 errors / 0 warnings · Ghost 6.x via gscan 6.4.2 — 0 errors / 0 warnings.

**The controls, each of which voids the run:** the page read was this run's probe theme (its nonce); `--link-color` resolved on `:root` to the reference value in each mode; the classed link kept its own `rgb(10, 11, 12)`; with the token `<style>` disabled the plain link's colour changed, and came back when it was enabled again; the post's body held a plain link outside every card. Every one held.

### (a) T3 `ghost5.inflozo.com` (5.130.6) — the post read through Ghost's draft preview, `/p/{uuid}/`

| Link | Mode | `color` | `text-decoration-line` | `text-decoration-color` | |
|---|---|---|---|---|---|
| plain, page ground | light | `rgb(35, 32, 25)` | `underline` | `rgb(217, 108, 63)` | as expected |
| plain, contrast ground | light | `rgb(251, 249, 245)` | `underline` | `rgb(217, 108, 63)` | as expected |
| plain, the post's body (R-229) | light | `rgb(35, 32, 25)` | `underline` | `rgb(217, 108, 63)` | as expected |
| classed, contrast ground (control) | light | `rgb(10, 11, 12)` | `none` | `rgb(10, 11, 12)` | control |
| *token block disabled* | light | `rgb(0, 0, 238)` | | | the control: the plain link's colour moved |
| plain, page ground | dark | `rgb(224, 128, 90)` | `underline` | `rgb(224, 128, 90)` | as expected |
| plain, contrast ground | dark | `rgb(23, 21, 17)` | `underline` | `rgb(172, 81, 43)` | as expected |
| plain, the post's body (R-229) | dark | `rgb(224, 128, 90)` | `underline` | `rgb(224, 128, 90)` | as expected |
| classed, contrast ground (control) | dark | `rgb(10, 11, 12)` | `none` | `rgb(10, 11, 12)` | control |
| *token block disabled* | dark | `rgb(0, 0, 238)` | | | the control: the plain link's colour moved |

### (b) T1 `ghost6.inflozo.com` (6.58.0) — the post read through Ghost's draft preview, `/p/{uuid}/`

| Link | Mode | `color` | `text-decoration-line` | `text-decoration-color` | |
|---|---|---|---|---|---|
| plain, page ground | light | `rgb(35, 32, 25)` | `underline` | `rgb(217, 108, 63)` | as expected |
| plain, contrast ground | light | `rgb(251, 249, 245)` | `underline` | `rgb(217, 108, 63)` | as expected |
| plain, the post's body (R-229) | light | `rgb(35, 32, 25)` | `underline` | `rgb(217, 108, 63)` | as expected |
| classed, contrast ground (control) | light | `rgb(10, 11, 12)` | `none` | `rgb(10, 11, 12)` | control |
| *token block disabled* | light | `rgb(0, 0, 238)` | | | the control: the plain link's colour moved |
| plain, page ground | dark | `rgb(224, 128, 90)` | `underline` | `rgb(224, 128, 90)` | as expected |
| plain, contrast ground | dark | `rgb(23, 21, 17)` | `underline` | `rgb(172, 81, 43)` | as expected |
| plain, the post's body (R-229) | dark | `rgb(224, 128, 90)` | `underline` | `rgb(224, 128, 90)` | as expected |
| classed, contrast ground (control) | dark | `rgb(10, 11, 12)` | `none` | `rgb(10, 11, 12)` | control |
| *token block disabled* | dark | `rgb(0, 0, 238)` | | | the control: the plain link's colour moved |

### What it means

- **R-173 holds in a real theme on both majors.** A plain link on the page ground reads the reference set's link colour and decoration in light (R-112: ink words, accent underline) and in dark (the accent's words), and on a contrast ground keeps the ground's words, underlined in `--accent-on-contrast` — the values `tokens.ts` computes, read back from Chromium.
- **R-229 holds.** The plain link Ghost's own renderer prints in a post's body (`{{content}}`, class-less on both majors) takes the same look, because the rule is document-wide; a classed link keeps its own.
- **What this does NOT say.** Nothing here was compiled by Inflozo's emitter — the theme is a probe carrying the token block verbatim, as Epic 7 will. The owner pin (`scheme-*`) is Story 6.5's, and its on-Ghost proof is Story 7.35's.

## 69. FR-E4's three mode inputs, one at a time, and a section's dark override — the token block and `darkOverrideCss` on a probe theme, T1 · 2026-10-05

**Command.** `python3 tools/probe/record-mode-resolution.py` — one theme upload and two activations, the previous theme restored and the probe theme deleted in a `finally`, both read back; record-cards.py's own draft article read as the line below says; no other content, no setting and no key written. T1 only (R-238).

**Why.** Story 6.5 decides light or dark from one declared list of conditions, `MODE_SELECTORS` (R-239: the owner's pin, the `scheme-light` / `scheme-dark` body class; on Auto the visitor's `data-mode`; then the device), and carries a section's dark override to a visitor as its root properties written into the token block (`darkOverrideCss`, DW-195). The keyboard gate proves both on the canvas document; this is the pin composed with `{{body_class}}` on a real Ghost, and each input alone — §68 switched dark on two ways at once (DW-318). The theme carries `reference-tokens.css` byte-for-byte, then `darkOverrideCss` for A22 #1 (Background Base in light, Contrast in dark, hook `7c473f96`), with `<body class="{{body_class}}{{#is "post"}} scheme-dark{{/is}}{{#is "author"}} scheme-light{{/is}}">`, so `/` is Auto, the post is pinned Dark and an author page pinned Light. Gate: Ghost 5.x via gscan 4.49.7 — 0 errors / 0 warnings · Ghost 6.x via gscan 6.4.2 — 0 errors / 0 warnings.

**The controls, each of which voids the run:** every page read was this run's probe theme (its nonce); its body carried exactly the pin its page should; the media query reported the emulated scheme; with the token `<style>` disabled `--bg-page` read empty; the classed link kept its own `rgb(10, 11, 12)`; and with the overrides `<style>` disabled the section drew Base's ground in every mode. Every one held.

### (a) T1 `ghost6.inflozo.com` (6.58.0) — the post read through Ghost's draft preview, `/p/{uuid}/`; the author page `/author/priya-raman/`

| Page | Device | Visitor (`data-mode`) | Resolves to | Per-mode `:root` | Plain links | Section A22 #1 | Overrides off |
|---|---|---|---|---|---|---|---|
| `/` (Auto) | light | none | **light** | as ruled | as ruled | `rgb(251, 249, 245)` — as ruled | `rgb(251, 249, 245)` (Base) |
| `/` (Auto) | light | light | **light** | as ruled | as ruled | `rgb(251, 249, 245)` — as ruled | `rgb(251, 249, 245)` (Base) |
| `/` (Auto) | light | dark | **dark** | as ruled | as ruled | `rgb(242, 237, 228)` — as ruled | `rgb(23, 21, 17)` (Base) |
| `/` (Auto) | dark | none | **dark** | as ruled | as ruled | `rgb(242, 237, 228)` — as ruled | `rgb(23, 21, 17)` (Base) |
| `/` (Auto) | dark | light | **light** | as ruled | as ruled | `rgb(251, 249, 245)` — as ruled | `rgb(251, 249, 245)` (Base) |
| `/` (Auto) | dark | dark | **dark** | as ruled | as ruled | `rgb(242, 237, 228)` — as ruled | `rgb(23, 21, 17)` (Base) |
| the post (pinned Dark) | light | none | **dark** | as ruled | as ruled | `rgb(242, 237, 228)` — as ruled | `rgb(23, 21, 17)` (Base) |
| the post (pinned Dark) | light | light | **dark** | as ruled | as ruled | `rgb(242, 237, 228)` — as ruled | `rgb(23, 21, 17)` (Base) |
| the post (pinned Dark) | light | dark | **dark** | as ruled | as ruled | `rgb(242, 237, 228)` — as ruled | `rgb(23, 21, 17)` (Base) |
| the post (pinned Dark) | dark | none | **dark** | as ruled | as ruled | `rgb(242, 237, 228)` — as ruled | `rgb(23, 21, 17)` (Base) |
| the post (pinned Dark) | dark | light | **dark** | as ruled | as ruled | `rgb(242, 237, 228)` — as ruled | `rgb(23, 21, 17)` (Base) |
| the post (pinned Dark) | dark | dark | **dark** | as ruled | as ruled | `rgb(242, 237, 228)` — as ruled | `rgb(23, 21, 17)` (Base) |
| `/author/priya-raman/` (pinned Light) | light | none | **light** | as ruled | as ruled | `rgb(251, 249, 245)` — as ruled | `rgb(251, 249, 245)` (Base) |
| `/author/priya-raman/` (pinned Light) | light | light | **light** | as ruled | as ruled | `rgb(251, 249, 245)` — as ruled | `rgb(251, 249, 245)` (Base) |
| `/author/priya-raman/` (pinned Light) | light | dark | **light** | as ruled | as ruled | `rgb(251, 249, 245)` — as ruled | `rgb(251, 249, 245)` (Base) |
| `/author/priya-raman/` (pinned Light) | dark | none | **light** | as ruled | as ruled | `rgb(251, 249, 245)` — as ruled | `rgb(251, 249, 245)` (Base) |
| `/author/priya-raman/` (pinned Light) | dark | light | **light** | as ruled | as ruled | `rgb(251, 249, 245)` — as ruled | `rgb(251, 249, 245)` (Base) |
| `/author/priya-raman/` (pinned Light) | dark | dark | **light** | as ruled | as ruled | `rgb(251, 249, 245)` — as ruled | `rgb(251, 249, 245)` (Base) |

### What it means

- **The pin composes with `{{body_class}}` on a real Ghost, and wins as R-239 ruled.** A server-rendered `scheme-dark` on the post and `scheme-light` on the author page resolve the whole palette to their mode whatever the device and whatever `data-mode` says; on `/` (Auto, no class) the visitor's `data-mode` wins over the device, and with neither the device decides. Each input was read alone (DW-318).
- **A section's dark override reaches a visitor.** A22 #1, Base in light, draws Contrast in dark from each input alone, and Base in light; with the per-instance rules disabled it draws Base in every mode — so `darkOverrideCss` is what moves it (DW-195).
- **What this does NOT say.** Nothing here was compiled by Inflozo's emitter — the theme is a probe carrying the token block and one section's rules verbatim, as Epic 7 will (Story 7.4); the pin is written by a probe `{{#is}}`, not by `@custom.color_scheme` (Story 7.11), and the compiled theme's confirmation is Story 7.35's. Ghost 5's half is DW-326's, at Story 15.7 (R-238: T3 retired).

## 70. Theme assembly — the five pilots compiled by `compileTheme` to the formatting contract, rendered by Ghost, T1 · 2026-10-06

**Command.** `python3 tools/probe/record-theme-assembly.py` — one theme upload and two activations, the previous theme restored and the probe theme deleted in a `finally` that encloses the upload (DW-332), both read back; no content, no setting and no key written. T1 only (R-238).

**Why.** Story 7.1's compiler writes each section to a partial named by its layer, a boundary comment before each invocation, `default.hbs` around the one `{{{body}}}` and `screen.css` opening with the token block, all formatted over the DOM to a contract that claims it never changes what renders. `check-snapshots` holds the tree in CI; this is a real Ghost rendering it. Gate, with the scaffold (`package.json`, 7.2; `cards.css`, 7.13 and 7.4; `page.hbs`, 7.3, for GS110): Ghost 5.x via gscan 4.49.7 — 0 errors / 0 warnings · Ghost 6.x via gscan 6.4.2 — 0 errors / 0 warnings.

**The tree uploaded** (14 files): `default.hbs`, `home.hbs`, `index.hbs`, `post.hbs`, `assets/css/screen.css` and 6 partials — `partials/post-card.hbs`, `partials/sections/default/header-layera6277447e3c26854.hbs`, `partials/sections/home/latest-post-layera6277447e3c26854.hbs`, `partials/sections/post/post-header-layera6277447e3c26854.hbs`, `partials/sections/shared/newsletter-p-idleakleakpsitetitle-layera6277447e3c26854.hbs`, `partials/sections/shared/post-grid-layera6277447e3c26854.hbs` — compiled; then the scaffold, `package.json`, `assets/css/cards.css` and `page.hbs`.

**The controls, each of which voids the run:** the layer word is in the uploaded templates and the hostile layer name in the uploaded `home.hbs`, so their absence from the pages is the comments' doing; every page read was this run's theme (`/` by its page word, the others by the same `screen.css` asset hash). Every one held.

### (a) T1 `ghost6.inflozo.com` (6.58.0), locale `en`

| Page | Row | Held |
|---|---|---|
| `/` | the page word where Home draws A4 #13 | yes |
| `/` | every placed section's root class, once each, in doc order | yes |
| `/` | no `{{` in the HTML | yes |
| `/` | no `}}` in the HTML | yes |
| `/` | no `{{!--` in the HTML | yes |
| `/` | no C0 character in the HTML | yes |
| `/` | no layer word in the HTML | yes |
| `/` | A22 #1's hostile text as its literal characters | yes |
| `/` | A22 #1's hostile text as its literal characters | yes |
| `/` | A22 #1's hostile text as its literal characters | yes |
| `/` | `<html lang>` is the site's locale | yes |
| `/` | CONTROL — this run's theme (screen.css asset hash) | yes |
| `/page/2/` | every placed section's root class, once each, in doc order | yes |
| `/page/2/` | no `{{` in the HTML | yes |
| `/page/2/` | no `}}` in the HTML | yes |
| `/page/2/` | no `{{!--` in the HTML | yes |
| `/page/2/` | no C0 character in the HTML | yes |
| `/page/2/` | no layer word in the HTML | yes |
| `/page/2/` | `<html lang>` is the site's locale | yes |
| `/page/2/` | CONTROL — this run's theme (screen.css asset hash) | yes |
| `/probe-gated-post/` | every placed section's root class, once each, in doc order | yes |
| `/probe-gated-post/` | no `{{` in the HTML | yes |
| `/probe-gated-post/` | no `}}` in the HTML | yes |
| `/probe-gated-post/` | no `{{!--` in the HTML | yes |
| `/probe-gated-post/` | no C0 character in the HTML | yes |
| `/probe-gated-post/` | no layer word in the HTML | yes |
| `/probe-gated-post/` | A22 #1's hostile text as its literal characters | yes |
| `/probe-gated-post/` | A22 #1's hostile text as its literal characters | yes |
| `/probe-gated-post/` | A22 #1's hostile text as its literal characters | yes |
| `/probe-gated-post/` | `<html lang>` is the site's locale | yes |
| `/probe-gated-post/` | CONTROL — this run's theme (screen.css asset hash) | yes |

### What it means

- **Ghost renders what the compiler emits.** The formatted templates, the per-layer section partials, the hoisted shared partial and the parameterless `post-card` partial all resolve on both pages of the feed and on a post; each placed section draws its root once, in doc order.
- **The boundary comments ship to no visitor**, a hostile layer name included: its braces were dropped at compile, so it stayed one Handlebars comment, and the layer word is on no page.
- **User text ships inert.** A22 #1's AD-5 shapes reached the page as their literal characters, and the HTML carries no `{{` or `}}`.
- **What this does NOT say.** The scaffold is the later stories' (7.2, 7.13, 7.4, 7.3), and nothing here deployed through Inflozo's own path (Story 7.18). Ghost 5's half is DW-326's, at Story 15.7 (R-238: T3 retired).

## 71. Theme assembly and `package.json` — the five pilots compiled by `compileTheme`, its own `package.json` included, rendered by Ghost, T1 · 2026-10-06

**Command.** `python3 tools/probe/record-theme-assembly.py` — one theme upload and two activations, the previous theme restored and the probe theme deleted in a `finally` that encloses the upload (DW-332), both read back, and the one `w750` rendition Ghost saves the first time it is asked; no content, no setting and no key written — the one write beside the theme is a picture. The picture is `/content/images/2026/10/inflozo-probe-rendition.png`, uploaded by this run because T1 hosts no picture of its own (its posts carry Ghost's sample pictures from static.ghost.org; owner, 2026-10-06, Story 7.2's Question 4) — it stays, as Ghost's API deletes no picture. T1 only (R-238). §70 is Story 7.1's record of the same run before `package.json` was compiled; this re-runs its rows beside Story 7.2's.

**Why.** Story 7.1's compiler writes each section to a partial named by its layer, a boundary comment before each invocation, `default.hbs` around the one `{{{body}}}` and `screen.css` opening with the token block, all formatted over the DOM to a contract that claims it never changes what renders; Story 7.2's writes `package.json` — Casper's keys, `posts_per_page`, the `image_sizes` map, `card_assets` and FR-J13's marker `"inflozo": true`. `check-snapshots` holds the tree in CI; this is a real Ghost reading it. Gate, with the scaffold (`cards.css`, 7.13 and 7.4; `page.hbs`, 7.3, for GS110): Ghost 5.x via gscan 4.49.7 — 0 errors / 0 warnings · Ghost 6.x via gscan 6.4.2 — 0 errors / 0 warnings.

**The tree uploaded** (14 files): `default.hbs`, `home.hbs`, `index.hbs`, `post.hbs`, `assets/css/screen.css`, `package.json` and 6 partials — `partials/post-card.hbs`, `partials/sections/default/header-layer8a909302190ade24.hbs`, `partials/sections/home/latest-post-layer8a909302190ade24.hbs`, `partials/sections/post/post-header-layer8a909302190ade24.hbs`, `partials/sections/shared/newsletter-p-idleakleakpsitetitle-layer8a909302190ade24.hbs`, `partials/sections/shared/post-grid-layer8a909302190ade24.hbs` — compiled; then the scaffold, `assets/css/cards.css` and `page.hbs`. `package.json` was handed `inflozo-probe-theme-assembly` · `1.0.0` · "The five pilots, compiled" and `posts_per_page` 12 (T1 publishes 33 posts).

**The controls, each of which voids the run:** the layer word is in the uploaded templates and the hostile layer name in the uploaded `home.hbs`, so their absence from the pages is the comments' doing; every page read was this run's theme (`/` by its page word, the others by the same `screen.css` asset hash); under the site's own theme (`casper`), its `package` carries no marker and no 750 width, and `w750` was redirected to the original; after activation, `w751` was redirected to the original. Every one held.

### (a) T1 `ghost6.inflozo.com` (6.58.0), locale `en`

| Page | Row | Held |
|---|---|---|
| `theme casper` | CONTROL — the site theme's package carries no marker — `keys ['name', 'description', 'demo', 'version', 'engines', '` | yes |
| `theme casper` | CONTROL — the site theme declares no 750 width — `widths [30, 100, 300, 600, 1000, 2000]` | yes |
| `/content/images/size/w750/2026/10/inflozo-probe-rendition.png` | CONTROL — under the site theme, w750 is redirected to the original — `HTTP 200 at /content/images/2026/10/inflozo-probe-rendition.` | yes |
| `/` | CONTROL — under the site theme, ghost_head links cards.min.css — `card_assets True, ?v=Jw0334E-A8vpuWdm` | yes |
| `/` | the page word (in A4 #13's eyebrow on Home) is on the page — `Page8a909302190ade24` | yes |
| `/` | every placed section's root class, once each, in doc order — `['a1-1', 'a4-13', 'a17-1', 'a22-1'] (expected ['a1-1', 'a4-1` | yes |
| `/` | no `{{` in the HTML — `absent` | yes |
| `/` | no `}}` in the HTML — `absent` | yes |
| `/` | no `{{!--` in the HTML — `absent` | yes |
| `/` | no C0 character in the HTML — `absent` | yes |
| `/` | no layer word in the HTML — `absent` | yes |
| `/` | A22 #1's hostile text as its literal characters — `Write {{title}} or {{#if @member}}yes{{/if}} here` | yes |
| `/` | A22 #1's hostile text as its literal characters — `A path C:\{{x}}, a "quote", an 'apostrophe' and <b>angle bra` | yes |
| `/` | A22 #1's hostile text as its literal characters — `Close it: }} and }}} and {{{ and {{!-- too` | yes |
| `/` | `<html lang>` is the site's locale — `'en' (site 'en')` | yes |
| `/` | CONTROL — this run's theme (screen.css asset hash) — `HyBunOE2AzBSMRSn` | yes |
| `/page/2/` | every placed section's root class, once each, in doc order — `['a1-1', 'a17-1'] (expected ['a1-1', 'a17-1'])` | yes |
| `/page/2/` | no `{{` in the HTML — `absent` | yes |
| `/page/2/` | no `}}` in the HTML — `absent` | yes |
| `/page/2/` | no `{{!--` in the HTML — `absent` | yes |
| `/page/2/` | no C0 character in the HTML — `absent` | yes |
| `/page/2/` | no layer word in the HTML — `absent` | yes |
| `/page/2/` | `<html lang>` is the site's locale — `'en' (site 'en')` | yes |
| `/page/2/` | CONTROL — this run's theme (screen.css asset hash) — `HyBunOE2AzBSMRSn` | yes |
| `/probe-gated-post/` | every placed section's root class, once each, in doc order — `['a1-1', 'a24-1', 'a22-1'] (expected ['a1-1', 'a24-1', 'a22-` | yes |
| `/probe-gated-post/` | no `{{` in the HTML — `absent` | yes |
| `/probe-gated-post/` | no `}}` in the HTML — `absent` | yes |
| `/probe-gated-post/` | no `{{!--` in the HTML — `absent` | yes |
| `/probe-gated-post/` | no C0 character in the HTML — `absent` | yes |
| `/probe-gated-post/` | no layer word in the HTML — `absent` | yes |
| `/probe-gated-post/` | A22 #1's hostile text as its literal characters — `Write {{title}} or {{#if @member}}yes{{/if}} here` | yes |
| `/probe-gated-post/` | A22 #1's hostile text as its literal characters — `A path C:\{{x}}, a "quote", an 'apostrophe' and <b>angle bra` | yes |
| `/probe-gated-post/` | A22 #1's hostile text as its literal characters — `Close it: }} and }}} and {{{ and {{!-- too` | yes |
| `/probe-gated-post/` | `<html lang>` is the site's locale — `'en' (site 'en')` | yes |
| `/probe-gated-post/` | CONTROL — this run's theme (screen.css asset hash) — `HyBunOE2AzBSMRSn` | yes |
| `theme inflozo-probe-theme-assembly` | GET themes/ returns the compiled package.json, marker included — `inflozo=True, keys ['name', 'description', 'version', 'engin` | yes |
| `/` | Home lists exactly posts_per_page A17 #1 cells — `12 cells (posts_per_page 12)` | yes |
| `/page/3/` | the last page answers 200 (33 posts over 12) — `HTTP 200` | yes |
| `/page/4/` | the page past the last answers 404 — `HTTP 404` | yes |
| `/content/images/size/w750/2026/10/inflozo-probe-rendition.png` | w750, a width only this theme declares, is served at its path — `HTTP 200 at /content/images/size/w750/2026/10/inflozo-probe-` | yes |
| `/content/images/size/w751/2026/10/inflozo-probe-rendition.png` | CONTROL — w751, a width no theme declares, is redirected to the original — `HTTP 200 at /content/images/2026/10/inflozo-probe-rendition.` | yes |
| `/` | cards.min.css's hash equals the site theme's: every card, as Ghost's own default gives it — `Jw0334E-A8vpuWdm (site theme Jw0334E-A8vpuWdm)` | yes |

### What it means

- **Ghost renders what the compiler emits.** The formatted templates, the per-layer section partials, the hoisted shared partial and the parameterless `post-card` partial all resolve on both pages of the feed and on a post; each placed section draws its root once, in doc order.
- **The boundary comments ship to no visitor**, a hostile layer name included: its braces were dropped at compile, so it stayed one Handlebars comment, and the layer word is on no page.
- **User text ships inert.** A22 #1's AD-5 shapes reached the page as their literal characters, and the HTML carries no `{{` or `}}`.
- **Ghost reads the compiled `package.json`.** `GET themes/` returns it whole, marker included, so Story 7.20a reads the marker with no download; `posts_per_page` sizes Home and the last page; a width only its `image_sizes` declares is served as a rendition; and its `cards.min.css` hash equals the site theme's, whose `card_assets` is `true`: `card_assets: true` gives every card, as Ghost's own default does.
- **What this does NOT say.** The scaffold is the later stories' (7.13, 7.4, 7.3), and nothing here deployed through Inflozo's own path (Story 7.18). Ghost 5's half — and Ghost 5's reading of an empty `card_assets` exclude list as no card — is DW-326's, at Story 15.7 (R-238: T3 retired).

## 72. Synthesis Defaults and the emptying rules — the pilots compiled with every standard template, and the paywall mechanism, rendered by Ghost, T1 · 2026-10-06

**Command.** `python3 tools/probe/record-theme-assembly.py` — three theme uploads (the compiled pilots, then two hand-written paywall probes), each activated, the previous theme restored and the probe theme deleted in a `finally` that encloses the upload (DW-332), both read back; the one `w750` rendition Ghost saves the first time it is asked; no content, no setting and no key written. The picture is `/content/images/2026/10/inflozo-probe-rendition.png`. T1 only (R-238); the Ghost 5 half is DW-326's, at Story 15.7. §70 and §71 are Stories 7.1's and 7.2's records of the same run; this re-runs their rows beside Story 7.3's.

**Why.** Story 7.3's compiler resolves every standard template through `designate`, `synthesize` and `pageTwoStack`, writes an archive's designed page 2 inside `{{#is "paged"}}`, wraps `{{{body}}}` in `<main id="site-main">`, puts FR-H2's `noindex` guard in `default.hbs`'s head, and leaves out an untouched `error.hbs` the library cannot fill (Question 1, ruled option 1). It writes a designed paywall as `partials/content-cta.hbs` with no explicit `{{> "content-cta"}}`, on the strength of a source reading that corrects §15b. `check-snapshots` holds the tree in CI; this is a real Ghost reading it. Gate, with the scaffold (`cards.css`, 7.13 and 7.4; the stand-in `page.hbs`, Story 10.79's, for GS110): Ghost 5.x via gscan 4.49.7 — 0 errors / 0 warnings · Ghost 6.x via gscan 6.4.2 — 0 errors / 0 warnings.

**The tree uploaded** (17 files): `author.hbs`, `default.hbs`, `home.hbs`, `index.hbs`, `post.hbs`, `tag.hbs`, `assets/css/screen.css`, `package.json` and 7 partials — `partials/post-card.hbs`, `partials/sections/default/header-layer61f1db3085071292.hbs`, `partials/sections/home/latest-post-layer61f1db3085071292.hbs`, `partials/sections/post/post-header-layer61f1db3085071292.hbs`, `partials/sections/shared/newsletter-p-idleakleakpsitetitle-layer61f1db3085071292.hbs`, `partials/sections/shared/post-grid-layer61f1db3085071292.hbs`, `partials/sections/tag/post-grid-layer61f1db3085071292.hbs` — compiled; then the scaffold, `assets/css/cards.css` and `page.hbs`. `package.json` was handed `inflozo-probe-theme-assembly` · `1.0.0` · "The five pilots, compiled" and `posts_per_page` 8 (T1 publishes 33 posts; the tag `craft` 9 and the author `umang` 12, each the busiest of its kind).

**The controls, each of which voids the run:** the layer word is in the uploaded templates and the hostile layer name in the uploaded `home.hbs`, so their absence from the pages is the comments' doing; the `noindex` meta is in the uploaded `default.hbs` and no `error.hbs` was uploaded; every page read was this run's theme (`/` by its page word, the others by the same `screen.css` asset hash); every page 2 read answered 200; under the site's own theme (`casper`), its `package` carries no marker and no 750 width, and `w750` was redirected to the original; after activation, `w751` was redirected to the original. For the paywall: the Content API says the post is not public, each read carried its own theme's marker, and the control theme rendered Ghost's own call to action. Every one held.

### (a) The compiled pilots — T1 `ghost6.inflozo.com` (6.58.0), locale `en`

| Page | Row | Held |
|---|---|---|
| `theme casper` | CONTROL — the site theme's package carries no marker — `keys ['name', 'description', 'demo', 'version', 'engines', '` | yes |
| `theme casper` | CONTROL — the site theme declares no 750 width — `widths [30, 100, 300, 600, 1000, 2000]` | yes |
| `/content/images/size/w750/2026/10/inflozo-probe-rendition.png` | CONTROL — under the site theme, w750 is redirected to the original — `HTTP 200 at /content/images/2026/10/inflozo-probe-rendition.` | yes |
| `/` | CONTROL — under the site theme, ghost_head links cards.min.css — `card_assets True, ?v=Jw0334E-A8vpuWdm` | yes |
| `/` | the page word (in A4 #13's eyebrow on Home) is on the page — `Page61f1db3085071292` | yes |
| `/` | every placed section's root class, once each, in doc order — `['a1-1', 'a4-13', 'a17-1', 'a22-1'] (expected ['a1-1', 'a4-1` | yes |
| `/` | no `{{` in the HTML — `absent` | yes |
| `/` | no `}}` in the HTML — `absent` | yes |
| `/` | no `{{!--` in the HTML — `absent` | yes |
| `/` | no C0 character in the HTML — `absent` | yes |
| `/` | no layer word in the HTML — `absent` | yes |
| `/` | A22 #1's hostile text as its literal characters — `Write {{title}} or {{#if @member}}yes{{/if}} here` | yes |
| `/` | A22 #1's hostile text as its literal characters — `A path C:\{{x}}, a "quote", an 'apostrophe' and <b>angle bra` | yes |
| `/` | A22 #1's hostile text as its literal characters — `Close it: }} and }}} and {{{ and {{!-- too` | yes |
| `/` | `<html lang>` is the site's locale — `'en' (site 'en')` | yes |
| `/` | CONTROL — this run's theme (screen.css asset hash) — `HyBunOE2AzBSMRSn` | yes |
| `/page/2/` | every placed section's root class, once each, in doc order — `['a1-1', 'a17-1'] (expected ['a1-1', 'a17-1'])` | yes |
| `/page/2/` | no `{{` in the HTML — `absent` | yes |
| `/page/2/` | no `}}` in the HTML — `absent` | yes |
| `/page/2/` | no `{{!--` in the HTML — `absent` | yes |
| `/page/2/` | no C0 character in the HTML — `absent` | yes |
| `/page/2/` | no layer word in the HTML — `absent` | yes |
| `/page/2/` | `<html lang>` is the site's locale — `'en' (site 'en')` | yes |
| `/page/2/` | CONTROL — this run's theme (screen.css asset hash) — `HyBunOE2AzBSMRSn` | yes |
| `/probe-gated-post/` | every placed section's root class, once each, in doc order — `['a1-1', 'a24-1', 'a22-1'] (expected ['a1-1', 'a24-1', 'a22-` | yes |
| `/probe-gated-post/` | no `{{` in the HTML — `absent` | yes |
| `/probe-gated-post/` | no `}}` in the HTML — `absent` | yes |
| `/probe-gated-post/` | no `{{!--` in the HTML — `absent` | yes |
| `/probe-gated-post/` | no C0 character in the HTML — `absent` | yes |
| `/probe-gated-post/` | no layer word in the HTML — `absent` | yes |
| `/probe-gated-post/` | A22 #1's hostile text as its literal characters — `Write {{title}} or {{#if @member}}yes{{/if}} here` | yes |
| `/probe-gated-post/` | A22 #1's hostile text as its literal characters — `A path C:\{{x}}, a "quote", an 'apostrophe' and <b>angle bra` | yes |
| `/probe-gated-post/` | A22 #1's hostile text as its literal characters — `Close it: }} and }}} and {{{ and {{!-- too` | yes |
| `/probe-gated-post/` | `<html lang>` is the site's locale — `'en' (site 'en')` | yes |
| `/probe-gated-post/` | CONTROL — this run's theme (screen.css asset hash) — `HyBunOE2AzBSMRSn` | yes |
| `/tag/craft/` | every placed section's root class, once each, in doc order — `['a1-1', 'a17-1'] (expected ['a1-1', 'a17-1'])` | yes |
| `/tag/craft/` | no `{{` in the HTML — `absent` | yes |
| `/tag/craft/` | no `}}` in the HTML — `absent` | yes |
| `/tag/craft/` | no `{{!--` in the HTML — `absent` | yes |
| `/tag/craft/` | no C0 character in the HTML — `absent` | yes |
| `/tag/craft/` | no layer word in the HTML — `absent` | yes |
| `/tag/craft/` | `<html lang>` is the site's locale — `'en' (site 'en')` | yes |
| `/tag/craft/` | CONTROL — this run's theme (screen.css asset hash) — `HyBunOE2AzBSMRSn` | yes |
| `/tag/craft/page/2/` | every placed section's root class, once each, in doc order — `['a1-1', 'a17-1'] (expected ['a1-1', 'a17-1'])` | yes |
| `/tag/craft/page/2/` | no `{{` in the HTML — `absent` | yes |
| `/tag/craft/page/2/` | no `}}` in the HTML — `absent` | yes |
| `/tag/craft/page/2/` | no `{{!--` in the HTML — `absent` | yes |
| `/tag/craft/page/2/` | no C0 character in the HTML — `absent` | yes |
| `/tag/craft/page/2/` | no layer word in the HTML — `absent` | yes |
| `/tag/craft/page/2/` | `<html lang>` is the site's locale — `'en' (site 'en')` | yes |
| `/tag/craft/page/2/` | CONTROL — this run's theme (screen.css asset hash) — `HyBunOE2AzBSMRSn` | yes |
| `/author/umang/` | every placed section's root class, once each, in doc order — `['a1-1'] (expected ['a1-1'])` | yes |
| `/author/umang/` | no `{{` in the HTML — `absent` | yes |
| `/author/umang/` | no `}}` in the HTML — `absent` | yes |
| `/author/umang/` | no `{{!--` in the HTML — `absent` | yes |
| `/author/umang/` | no C0 character in the HTML — `absent` | yes |
| `/author/umang/` | no layer word in the HTML — `absent` | yes |
| `/author/umang/` | `<html lang>` is the site's locale — `'en' (site 'en')` | yes |
| `/author/umang/` | CONTROL — this run's theme (screen.css asset hash) — `HyBunOE2AzBSMRSn` | yes |
| `/author/umang/page/2/` | every placed section's root class, once each, in doc order — `['a1-1'] (expected ['a1-1'])` | yes |
| `/author/umang/page/2/` | no `{{` in the HTML — `absent` | yes |
| `/author/umang/page/2/` | no `}}` in the HTML — `absent` | yes |
| `/author/umang/page/2/` | no `{{!--` in the HTML — `absent` | yes |
| `/author/umang/page/2/` | no C0 character in the HTML — `absent` | yes |
| `/author/umang/page/2/` | no layer word in the HTML — `absent` | yes |
| `/author/umang/page/2/` | `<html lang>` is the site's locale — `'en' (site 'en')` | yes |
| `/author/umang/page/2/` | CONTROL — this run's theme (screen.css asset hash) — `HyBunOE2AzBSMRSn` | yes |
| `theme inflozo-probe-theme-assembly` | GET themes/ returns the compiled package.json, marker included — `inflozo=True, keys ['name', 'description', 'version', 'engin` | yes |
| `/` | Home lists exactly posts_per_page A17 #1 cells — `8 cells (posts_per_page 8)` | yes |
| `/page/5/` | the last page answers 200 (33 posts over 8) — `HTTP 200` | yes |
| `/page/6/` | the page past the last answers 404 — `HTTP 404` | yes |
| `/content/images/size/w750/2026/10/inflozo-probe-rendition.png` | w750, a width only this theme declares, is served at its path — `HTTP 200 at /content/images/size/w750/2026/10/inflozo-probe-` | yes |
| `/content/images/size/w751/2026/10/inflozo-probe-rendition.png` | CONTROL — w751, a width no theme declares, is redirected to the original — `HTTP 200 at /content/images/2026/10/inflozo-probe-rendition.` | yes |
| `/` | cards.min.css's hash equals the site theme's: every card, as Ghost's own default gives it — `Jw0334E-A8vpuWdm (site theme Jw0334E-A8vpuWdm)` | yes |
| `/tag/craft/page/2/ /author/umang/page/2/` | CONTROL — every page 2 read answers 200 — `HTTP 200, 200` | yes |
| `/tag/craft/` | the tag's page 1, untouched, draws its Synthesis Default's A17 #1 at per-row three — `data-per-row='three'` | yes |
| `/tag/craft/page/2/` | the tag's page 2, designed, draws its own A17 #1 at per-row two — the {{#is "paged"}} split — `data-per-row='two'` | yes |
| `/author/umang/page/2/` | the author's page 2 (no visible feed) carries the noindex meta inside <head> — `present` | yes |
| `/author/umang/` | the author's page 1 carries no noindex meta — `absent` | yes |
| `/tag/craft/page/2/` | the tag's page 2 (a visible feed) carries no noindex meta — `absent` | yes |
| `/author/umang/page/2/` | Ghost's own canonical is the page's own URL, once — so the theme writes none — `['https://ghost6.inflozo.com/author/umang/page/2/']` | yes |
| `/61f1db3085071292-missing/` | a missing page answers 404 with Ghost's own error page and none of this theme's screen.css (no error.hbs) — `HTTP 404, error-content in it, screen.css absent` | yes |
| `/` | exactly one <main id="site-main">, the page's section roots inside it and the header's outside — `before ['a1-1'], inside ['a4-13', 'a17-1', 'a22-1'] (expecte` | yes |
| `/page/2/` | exactly one <main id="site-main">, the page's section roots inside it and the header's outside — `before ['a1-1'], inside ['a17-1'] (expected ['a1-1'], ['a17-` | yes |
| `/probe-gated-post/` | exactly one <main id="site-main">, the page's section roots inside it and the header's outside — `before ['a1-1'], inside ['a24-1', 'a22-1'] (expected ['a1-1'` | yes |
| `/tag/craft/` | exactly one <main id="site-main">, the page's section roots inside it and the header's outside — `before ['a1-1'], inside ['a17-1'] (expected ['a1-1'], ['a17-` | yes |
| `/tag/craft/page/2/` | exactly one <main id="site-main">, the page's section roots inside it and the header's outside — `before ['a1-1'], inside ['a17-1'] (expected ['a1-1'], ['a17-` | yes |
| `/author/umang/` | exactly one <main id="site-main">, the page's section roots inside it and the header's outside — `before ['a1-1'], inside [] (expected ['a1-1'], [])` | yes |
| `/author/umang/page/2/` | exactly one <main id="site-main">, the page's section roots inside it and the header's outside — `before ['a1-1'], inside [] (expected ['a1-1'], [])` | yes |

### (b) The paywall mechanism — two hand-written probe themes, signed out

Both carry `partials/content-cta.hbs` with this run's marker and invoke `content-cta` nowhere. `inflozo-probe-paywall` invokes one other partial from `default.hbs`; `inflozo-probe-paywall-control` is the same theme with that line removed.

| Page | Row | Held |
|---|---|---|
| `/probe-gated-post/` | CONTROL — the Content API says the post is not public — `visibility 'paid'` | yes |
| `/probe-gated-post/ (inflozo-probe-paywall)` | CONTROL — the read is this theme's, signed out — `HTTP 200` | yes |
| `/probe-gated-post/ (inflozo-probe-paywall)` | one other partial invoked from default.hbs, no content-cta invocation: the theme's content-cta.hbs renders, Ghost's own does not — `marker rendered, gh-post-upgrade-cta absent` | yes |
| `/probe-gated-post/ (inflozo-probe-paywall-control)` | CONTROL — the read is this theme's, signed out — `HTTP 200` | yes |
| `/probe-gated-post/ (inflozo-probe-paywall-control)` | CONTROL — no partial invoked anywhere: Ghost's own gh-post-upgrade-cta renders, the theme's does not — `gh-post-upgrade-cta rendered, marker absent` | yes |

### What it means

- **Every standard template ships.** An untouched Tag page compiled from its Synthesis Default and rendered its feed; a designed Tag page 2 rendered its own design inside `{{#is "paged"}}` while page 1 kept the default; an Author page whose one feed is hidden rendered its layout alone.
- **FR-H2's guard is Ghost's to read.** The author's page 2 carried `noindex` in its `<head>` and its page 1 did not; the tag's page 2, which has a feed, carried none. Ghost's own canonical on that page 2 is the page's own URL, so a theme canonical "to page 1" would have been a second, contradicting one.
- **`<main id="site-main">` wraps the page alone**, once on every page, with the header outside it — Story 9.1's skip link lands there.
- **A missing `error.hbs` is Ghost's own error page**, served with a 404 and none of the theme's styles (Question 1, until Epic 10 brings an error design).
- **The paywall partial wins whenever a template invokes any partial**, with no explicit `{{> "content-cta"}}`; with no partial invoked, Ghost's own call to action shows. §15b's library rule is corrected (its dated note).
- **Stories 7.1's and 7.2's rows still hold** on the larger tree: user text inert, comments shipped to no visitor, `package.json` read whole, and its `cards.min.css` hash equals the site theme's, whose `card_assets` is `true`.
- **What this does NOT say.** The scaffold is the later stories' (7.13, 7.4, 10.79), nothing here deployed through Inflozo's own path (Story 7.18), no paywall was compiled (no paywall design exists until Story 10.107), and Ghost 5's half is DW-326's, at Story 15.7 (R-238: T3 retired). Two shapes the compiler writes were not rendered here (Story 7.3's review, 2026-10-08): the compiled `page.hbs` (the stand-in was uploaded; Story 10.79's run renders the compiler's own), and the guard's comma list — the pilots guard `author` alone, so `{{#is "index, tag, author"}}` and the `index` and `tag` contexts rest on `helpers/is.js` (split on `,`, OR) read in source, not on a page read.

## 73. Assets, fonts, per-design CSS and the dead-code strip — the pilots compiled with Paper's fonts, their licences, AD-18's variables and a section's dark hook, beside every standard template and the paywall mechanism, rendered by Ghost, T1 · 2026-10-08

**Command.** `python3 tools/probe/record-theme-assembly.py` — three theme uploads (the compiled pilots, then two hand-written paywall probes), each activated, the previous theme restored and the probe theme deleted in a `finally` that encloses the upload (DW-332), both read back; the one `w750` rendition Ghost saves the first time it is asked; no content, no setting and no key written. The picture is `/content/images/2026/10/inflozo-probe-rendition.png`. T1 only (R-238); the Ghost 5 half is DW-326's, at Story 15.7. §70, §71 and §72 are Stories 7.1's, 7.2's and 7.3's records; this re-runs their rows beside Story 7.4's.

**Why.** Story 7.3's compiler resolves every standard template through `designate`, `synthesize` and `pageTwoStack`, writes an archive's designed page 2 inside `{{#is "paged"}}`, wraps `{{{body}}}` in `<main id="site-main">`, puts FR-H2's `noindex` guard in `default.hbs`'s head, and leaves out an untouched `error.hbs` the library cannot fill (Question 1, ruled option 1). It writes a designed paywall as `partials/content-cta.hbs` with no explicit `{{> "content-cta"}}`, on the strength of a source reading that corrects §15b. Story 7.4's ships the pairing's pool woff2 files in `assets/fonts/`, preloads the two roman faces and writes their `@font-face` rules in `default.hbs`'s head through one `{{asset}}` address each, puts each family's licence at the root, and writes `screen.css` as the token block — AD-18's two `--gh-font-*` variables, then A4 #13's dark override on its hook — the canvas's base, and each design's sheet stripped to what its placed roots reach. `check-snapshots` holds the tree in CI; this is a real Ghost reading it. Gate, with the scaffold (`cards.css`, Story 7.13's two widths alone — AD-18's lines left it, so `screen.css` answers GS051; the stand-in `page.hbs`, Story 10.79's, for GS110): Ghost 5.x via gscan 4.49.7 — 0 errors / 0 warnings · Ghost 6.x via gscan 6.4.2 — 0 errors / 0 warnings.

**The tree uploaded** (25 files): `author.hbs`, `default.hbs`, `home.hbs`, `index.hbs`, `post.hbs`, `tag.hbs`, `assets/css/screen.css`, `package.json`, 6 font files — `assets/fonts/fraunces-roman-latin-ext.woff2`, `assets/fonts/fraunces-roman-latin.woff2`, `assets/fonts/inter-italic-latin-ext.woff2`, `assets/fonts/inter-italic-latin.woff2`, `assets/fonts/inter-roman-latin-ext.woff2`, `assets/fonts/inter-roman-latin.woff2` — the licences `LICENSE-fraunces.txt`, `LICENSE-inter.txt`, and 7 partials — `partials/post-card.hbs`, `partials/sections/default/header-layer14653c62b7c9a02b.hbs`, `partials/sections/home/latest-post-layer14653c62b7c9a02b.hbs`, `partials/sections/post/post-header-layer14653c62b7c9a02b.hbs`, `partials/sections/shared/newsletter-p-idleakleakpsitetitle-layer14653c62b7c9a02b.hbs`, `partials/sections/shared/post-grid-layer14653c62b7c9a02b.hbs`, `partials/sections/tag/post-grid-layer14653c62b7c9a02b.hbs` — compiled; then the scaffold, `assets/css/cards.css` and `page.hbs`. `package.json` was handed `inflozo-probe-theme-assembly` · `1.0.0` · "The five pilots, compiled" and `posts_per_page` 8 (T1 publishes 33 posts; the tag `craft` 9 and the author `umang` 12, each the busiest of its kind).

**The controls, each of which voids the run:** the layer word is in the uploaded templates and the hostile layer name in the uploaded `home.hbs`, so their absence from the pages is the comments' doing; the `noindex` meta is in the uploaded `default.hbs` and no `error.hbs` was uploaded; every page read was this run's theme (`/` by its page word, the others by the same `screen.css` asset hash); every page 2 read answered 200; under the site's own theme (`casper`), its `package` carries no marker and no 750 width, and `w750` was redirected to the original; after activation, `w751` was redirected to the original; a font and a licence the theme does not carry answered 404, so each 200 read was the file's own; and A17 #1's root carried no hook, so A4 #13's is the override's doing. For the paywall: the Content API says the post is not public, each read carried its own theme's marker, and the control theme rendered Ghost's own call to action. Every one held.

### (a) The compiled pilots — T1 `ghost6.inflozo.com` (6.58.0), locale `en`

| Page | Row | Held |
|---|---|---|
| `theme casper` | CONTROL — the site theme's package carries no marker — `keys ['name', 'description', 'demo', 'version', 'engines', '` | yes |
| `theme casper` | CONTROL — the site theme declares no 750 width — `widths [30, 100, 300, 600, 1000, 2000]` | yes |
| `/content/images/size/w750/2026/10/inflozo-probe-rendition.png` | CONTROL — under the site theme, w750 is redirected to the original — `HTTP 200 at /content/images/2026/10/inflozo-probe-rendition.` | yes |
| `/` | CONTROL — under the site theme, ghost_head links cards.min.css — `card_assets True, ?v=Jw0334E-A8vpuWdm` | yes |
| `/` | the page word (in A4 #13's eyebrow on Home) is on the page — `Page14653c62b7c9a02b` | yes |
| `/` | every placed section's root class, once each, in doc order — `['a1-1', 'a4-13', 'a17-1', 'a22-1'] (expected ['a1-1', 'a4-1` | yes |
| `/` | no `{{` in the HTML — `absent` | yes |
| `/` | no `}}` in the HTML — `absent` | yes |
| `/` | no `{{!--` in the HTML — `absent` | yes |
| `/` | no C0 character in the HTML — `absent` | yes |
| `/` | no layer word in the HTML — `absent` | yes |
| `/` | A22 #1's hostile text as its literal characters — `Write {{title}} or {{#if @member}}yes{{/if}} here` | yes |
| `/` | A22 #1's hostile text as its literal characters — `A path C:\{{x}}, a "quote", an 'apostrophe' and <b>angle bra` | yes |
| `/` | A22 #1's hostile text as its literal characters — `Close it: }} and }}} and {{{ and {{!-- too` | yes |
| `/` | `<html lang>` is the site's locale — `'en' (site 'en')` | yes |
| `/` | CONTROL — this run's theme (screen.css asset hash) — `HDV87ruwCtfavr-G` | yes |
| `/page/2/` | every placed section's root class, once each, in doc order — `['a1-1', 'a17-1'] (expected ['a1-1', 'a17-1'])` | yes |
| `/page/2/` | no `{{` in the HTML — `absent` | yes |
| `/page/2/` | no `}}` in the HTML — `absent` | yes |
| `/page/2/` | no `{{!--` in the HTML — `absent` | yes |
| `/page/2/` | no C0 character in the HTML — `absent` | yes |
| `/page/2/` | no layer word in the HTML — `absent` | yes |
| `/page/2/` | `<html lang>` is the site's locale — `'en' (site 'en')` | yes |
| `/page/2/` | CONTROL — this run's theme (screen.css asset hash) — `HDV87ruwCtfavr-G` | yes |
| `/probe-gated-post/` | every placed section's root class, once each, in doc order — `['a1-1', 'a24-1', 'a22-1'] (expected ['a1-1', 'a24-1', 'a22-` | yes |
| `/probe-gated-post/` | no `{{` in the HTML — `absent` | yes |
| `/probe-gated-post/` | no `}}` in the HTML — `absent` | yes |
| `/probe-gated-post/` | no `{{!--` in the HTML — `absent` | yes |
| `/probe-gated-post/` | no C0 character in the HTML — `absent` | yes |
| `/probe-gated-post/` | no layer word in the HTML — `absent` | yes |
| `/probe-gated-post/` | A22 #1's hostile text as its literal characters — `Write {{title}} or {{#if @member}}yes{{/if}} here` | yes |
| `/probe-gated-post/` | A22 #1's hostile text as its literal characters — `A path C:\{{x}}, a "quote", an 'apostrophe' and <b>angle bra` | yes |
| `/probe-gated-post/` | A22 #1's hostile text as its literal characters — `Close it: }} and }}} and {{{ and {{!-- too` | yes |
| `/probe-gated-post/` | `<html lang>` is the site's locale — `'en' (site 'en')` | yes |
| `/probe-gated-post/` | CONTROL — this run's theme (screen.css asset hash) — `HDV87ruwCtfavr-G` | yes |
| `/tag/craft/` | every placed section's root class, once each, in doc order — `['a1-1', 'a17-1'] (expected ['a1-1', 'a17-1'])` | yes |
| `/tag/craft/` | no `{{` in the HTML — `absent` | yes |
| `/tag/craft/` | no `}}` in the HTML — `absent` | yes |
| `/tag/craft/` | no `{{!--` in the HTML — `absent` | yes |
| `/tag/craft/` | no C0 character in the HTML — `absent` | yes |
| `/tag/craft/` | no layer word in the HTML — `absent` | yes |
| `/tag/craft/` | `<html lang>` is the site's locale — `'en' (site 'en')` | yes |
| `/tag/craft/` | CONTROL — this run's theme (screen.css asset hash) — `HDV87ruwCtfavr-G` | yes |
| `/tag/craft/page/2/` | every placed section's root class, once each, in doc order — `['a1-1', 'a17-1'] (expected ['a1-1', 'a17-1'])` | yes |
| `/tag/craft/page/2/` | no `{{` in the HTML — `absent` | yes |
| `/tag/craft/page/2/` | no `}}` in the HTML — `absent` | yes |
| `/tag/craft/page/2/` | no `{{!--` in the HTML — `absent` | yes |
| `/tag/craft/page/2/` | no C0 character in the HTML — `absent` | yes |
| `/tag/craft/page/2/` | no layer word in the HTML — `absent` | yes |
| `/tag/craft/page/2/` | `<html lang>` is the site's locale — `'en' (site 'en')` | yes |
| `/tag/craft/page/2/` | CONTROL — this run's theme (screen.css asset hash) — `HDV87ruwCtfavr-G` | yes |
| `/author/umang/` | every placed section's root class, once each, in doc order — `['a1-1'] (expected ['a1-1'])` | yes |
| `/author/umang/` | no `{{` in the HTML — `absent` | yes |
| `/author/umang/` | no `}}` in the HTML — `absent` | yes |
| `/author/umang/` | no `{{!--` in the HTML — `absent` | yes |
| `/author/umang/` | no C0 character in the HTML — `absent` | yes |
| `/author/umang/` | no layer word in the HTML — `absent` | yes |
| `/author/umang/` | `<html lang>` is the site's locale — `'en' (site 'en')` | yes |
| `/author/umang/` | CONTROL — this run's theme (screen.css asset hash) — `HDV87ruwCtfavr-G` | yes |
| `/author/umang/page/2/` | every placed section's root class, once each, in doc order — `['a1-1'] (expected ['a1-1'])` | yes |
| `/author/umang/page/2/` | no `{{` in the HTML — `absent` | yes |
| `/author/umang/page/2/` | no `}}` in the HTML — `absent` | yes |
| `/author/umang/page/2/` | no `{{!--` in the HTML — `absent` | yes |
| `/author/umang/page/2/` | no C0 character in the HTML — `absent` | yes |
| `/author/umang/page/2/` | no layer word in the HTML — `absent` | yes |
| `/author/umang/page/2/` | `<html lang>` is the site's locale — `'en' (site 'en')` | yes |
| `/author/umang/page/2/` | CONTROL — this run's theme (screen.css asset hash) — `HDV87ruwCtfavr-G` | yes |
| `theme inflozo-probe-theme-assembly` | GET themes/ returns the compiled package.json, marker included — `inflozo=True, keys ['name', 'description', 'version', 'engin` | yes |
| `/` | Home lists exactly posts_per_page A17 #1 cells — `8 cells (posts_per_page 8)` | yes |
| `/page/5/` | the last page answers 200 (33 posts over 8) — `HTTP 200` | yes |
| `/page/6/` | the page past the last answers 404 — `HTTP 404` | yes |
| `/content/images/size/w750/2026/10/inflozo-probe-rendition.png` | w750, a width only this theme declares, is served at its path — `HTTP 200 at /content/images/size/w750/2026/10/inflozo-probe-` | yes |
| `/content/images/size/w751/2026/10/inflozo-probe-rendition.png` | CONTROL — w751, a width no theme declares, is redirected to the original — `HTTP 200 at /content/images/2026/10/inflozo-probe-rendition.` | yes |
| `/` | cards.min.css's hash equals the site theme's: every card, as Ghost's own default gives it — `Jw0334E-A8vpuWdm (site theme Jw0334E-A8vpuWdm)` | yes |
| `/tag/craft/page/2/ /author/umang/page/2/` | CONTROL — every page 2 read answers 200 — `HTTP 200, 200` | yes |
| `/tag/craft/` | the tag's page 1, untouched, draws its Synthesis Default's A17 #1 at per-row three — `data-per-row='three'` | yes |
| `/tag/craft/page/2/` | the tag's page 2, designed, draws its own A17 #1 at per-row two — the {{#is "paged"}} split — `data-per-row='two'` | yes |
| `/author/umang/page/2/` | the author's page 2 (no visible feed) carries the noindex meta inside <head> — `present` | yes |
| `/author/umang/` | the author's page 1 carries no noindex meta — `absent` | yes |
| `/tag/craft/page/2/` | the tag's page 2 (a visible feed) carries no noindex meta — `absent` | yes |
| `/author/umang/page/2/` | Ghost's own canonical is the page's own URL, once — so the theme writes none — `['https://ghost6.inflozo.com/author/umang/page/2/']` | yes |
| `/14653c62b7c9a02b-missing/` | a missing page answers 404 with Ghost's own error page and none of this theme's screen.css (no error.hbs) — `HTTP 404, error-content in it, screen.css absent` | yes |
| `/` | exactly one <main id="site-main">, the page's section roots inside it and the header's outside — `before ['a1-1'], inside ['a4-13', 'a17-1', 'a22-1'] (expecte` | yes |
| `/page/2/` | exactly one <main id="site-main">, the page's section roots inside it and the header's outside — `before ['a1-1'], inside ['a17-1'] (expected ['a1-1'], ['a17-` | yes |
| `/probe-gated-post/` | exactly one <main id="site-main">, the page's section roots inside it and the header's outside — `before ['a1-1'], inside ['a24-1', 'a22-1'] (expected ['a1-1'` | yes |
| `/tag/craft/` | exactly one <main id="site-main">, the page's section roots inside it and the header's outside — `before ['a1-1'], inside ['a17-1'] (expected ['a1-1'], ['a17-` | yes |
| `/tag/craft/page/2/` | exactly one <main id="site-main">, the page's section roots inside it and the header's outside — `before ['a1-1'], inside ['a17-1'] (expected ['a1-1'], ['a17-` | yes |
| `/author/umang/` | exactly one <main id="site-main">, the page's section roots inside it and the header's outside — `before ['a1-1'], inside [] (expected ['a1-1'], [])` | yes |
| `/author/umang/page/2/` | exactly one <main id="site-main">, the page's section roots inside it and the header's outside — `before ['a1-1'], inside [] (expected ['a1-1'], [])` | yes |
| `/` | <head> carries the compiled preloads, each as="font" type="font/woff2" crossorigin, each href verbatim the src of one @font-face rule in the page's own <style> — `2 preload(s), 6 src(s): fraunces-roman-latin.woff2, inter-ro` | yes |
| `/` | every font file the theme ships is a face the page names — `6 faced, 6 shipped` | yes |
| `/assets/fonts/14653c62b7c9a02b.woff2` | CONTROL — a font the theme does not carry answers 404 — `HTTP 404` | yes |
| `/LICENSE-14653c62b7c9a02b.txt` | CONTROL — a licence the theme does not carry answers 404 — `HTTP 404` | yes |
| `/assets/fonts/fraunces-roman-latin.woff2` | a font address answers 200 as font/woff2 with pool.json's sha256 — `HTTP 200, font/woff2, sha256 equal` | yes |
| `/assets/fonts/fraunces-roman-latin-ext.woff2` | a font address answers 200 as font/woff2 with pool.json's sha256 — `HTTP 200, font/woff2, sha256 equal` | yes |
| `/assets/fonts/inter-roman-latin.woff2` | a font address answers 200 as font/woff2 with pool.json's sha256 — `HTTP 200, font/woff2, sha256 equal` | yes |
| `/assets/fonts/inter-roman-latin-ext.woff2` | a font address answers 200 as font/woff2 with pool.json's sha256 — `HTTP 200, font/woff2, sha256 equal` | yes |
| `/assets/fonts/inter-italic-latin.woff2` | a font address answers 200 as font/woff2 with pool.json's sha256 — `HTTP 200, font/woff2, sha256 equal` | yes |
| `/assets/fonts/inter-italic-latin-ext.woff2` | a font address answers 200 as font/woff2 with pool.json's sha256 — `HTTP 200, font/woff2, sha256 equal` | yes |
| `/LICENSE-fraunces.txt` | the family's licence, as compiled — `HTTP 200, 4390 bytes` | yes |
| `/LICENSE-inter.txt` | the family's licence, as compiled — `HTTP 200, 4376 bytes` | yes |
| `/assets/css/screen.css` | the served screen.css equals the compiled one, byte for byte — `HTTP 200, 29239 bytes` | yes |
| `/assets/css/screen.css` | it carries both var(--gh-font-…) forms, the base rule and the hook's rules — `dc5d8b50` | yes |
| `/` | A4 #13's root carries the hook computed here, hookOf(sectionKey('home', …)) — `<section class="a4-13" data-card-side="right" data-show-tag=` | yes |
| `/` | CONTROL — A17 #1's root carries no hook — `<section class="a17-1" data-per-row="three" data-ratio="land` | yes |

### (b) The paywall mechanism — two hand-written probe themes, signed out

Both carry `partials/content-cta.hbs` with this run's marker and invoke `content-cta` nowhere. `inflozo-probe-paywall` invokes one other partial from `default.hbs`; `inflozo-probe-paywall-control` is the same theme with that line removed.

| Page | Row | Held |
|---|---|---|
| `/probe-gated-post/` | CONTROL — the Content API says the post is not public — `visibility 'paid'` | yes |
| `/probe-gated-post/ (inflozo-probe-paywall)` | CONTROL — the read is this theme's, signed out — `HTTP 200` | yes |
| `/probe-gated-post/ (inflozo-probe-paywall)` | one other partial invoked from default.hbs, no content-cta invocation: the theme's content-cta.hbs renders, Ghost's own does not — `marker rendered, gh-post-upgrade-cta absent` | yes |
| `/probe-gated-post/ (inflozo-probe-paywall-control)` | CONTROL — the read is this theme's, signed out — `HTTP 200` | yes |
| `/probe-gated-post/ (inflozo-probe-paywall-control)` | CONTROL — no partial invoked anywhere: Ghost's own gh-post-upgrade-cta renders, the theme's does not — `gh-post-upgrade-cta rendered, marker absent` | yes |

### What it means

- **The theme carries its own fonts, and Ghost serves them as built.** Each font address in the page's own `<style>` answered `font/woff2` with the bytes `pool.json` records, and each preload `href` was, verbatim, one face's `src` — one `{{asset}}` address, so the preload is the fetch. No visitor's browser asks a font host.
- **The licences travel with the fonts**, served at the root as compiled.
- **`screen.css` is served as compiled**, byte for byte: AD-18's two Ghost font variables (so a font picked in Ghost Admin wins, and GS051 is answered with no scaffold), the canvas's base, and A4 #13's dark rules on the hook its root carries — the key the editor hashes for Home's page 1.
- **Every standard template ships.** An untouched Tag page compiled from its Synthesis Default and rendered its feed; a designed Tag page 2 rendered its own design inside `{{#is "paged"}}` while page 1 kept the default; an Author page whose one feed is hidden rendered its layout alone.
- **FR-H2's guard is Ghost's to read.** The author's page 2 carried `noindex` in its `<head>` and its page 1 did not; the tag's page 2, which has a feed, carried none. Ghost's own canonical on that page 2 is the page's own URL, so a theme canonical "to page 1" would have been a second, contradicting one.
- **`<main id="site-main">` wraps the page alone**, once on every page, with the header outside it — Story 9.1's skip link lands there.
- **A missing `error.hbs` is Ghost's own error page**, served with a 404 and none of the theme's styles (Question 1, until Epic 10 brings an error design).
- **The paywall partial wins whenever a template invokes any partial**, with no explicit `{{> "content-cta"}}`; with no partial invoked, Ghost's own call to action shows. §15b's library rule is corrected (its dated note).
- **Stories 7.1's and 7.2's rows still hold** on the larger tree: user text inert, comments shipped to no visitor, `package.json` read whole, and its `cards.min.css` hash equals the site theme's, whose `card_assets` is `true`.
- **What this does NOT say.** The scaffold is the later stories' (7.13, 10.79), nothing here deployed through Inflozo's own path (Story 7.18), no paywall was compiled (no paywall design exists until Story 10.107), and Ghost 5's half is DW-326's, at Story 15.7 (R-238: T3 retired). Two shapes the compiler writes were not rendered here (Story 7.3's review, 2026-10-08): the compiled `page.hbs` (the stand-in was uploaded; Story 10.79's run renders the compiler's own), and the guard's comma list — the pilots guard `author` alone, so `{{#is "index, tag, author"}}` and the `index` and `tag` contexts rest on `helpers/is.js` (split on `,`, OR) read in source, not on a page read. Story 7.4's dark rule was read as served, never drawn: which mode a visitor sees is the token block's, held in Chromium by the keyboard gate (`mode.spec.mjs`), and the strip's soundness is CI's (`cssFailures`), not a page read.

## 74. JS bundling — the pilots compiled with `main.js` behind its `defer` tag and `README.md`, beside Paper's fonts, their licences, a section's dark hook, every standard template and the paywall mechanism, rendered by Ghost, T1 · 2026-10-08

**Command.** `python3 tools/probe/record-theme-assembly.py` — three theme uploads (the compiled pilots, then two hand-written paywall probes), each activated, the previous theme restored and the probe theme deleted in a `finally` that encloses the upload (DW-332), both read back; the one `w750` rendition Ghost saves the first time it is asked; no content, no setting and no key written. The picture is `/content/images/2026/10/inflozo-probe-rendition.png`. T1 only (R-238); the Ghost 5 half is DW-326's, at Story 15.7. §70, §71, §72 and §73 are Stories 7.1's, 7.2's, 7.3's and 7.4's records; this re-runs their rows beside Story 7.5's.

**Why.** Story 7.3's compiler resolves every standard template through `designate`, `synthesize` and `pageTwoStack`, writes an archive's designed page 2 inside `{{#is "paged"}}`, wraps `{{{body}}}` in `<main id="site-main">`, puts FR-H2's `noindex` guard in `default.hbs`'s head, and leaves out an untouched `error.hbs` the library cannot fill (Question 1, ruled option 1). It writes a designed paywall as `partials/content-cta.hbs` with no explicit `{{> "content-cta"}}`, on the strength of a source reading that corrects §15b. Story 7.4's ships the pairing's pool woff2 files in `assets/fonts/`, preloads the two roman faces and writes their `@font-face` rules in `default.hbs`'s head through one `{{asset}}` address each, puts each family's licence at the root, and writes `screen.css` as the token block — AD-18's two `--gh-font-*` variables, then A4 #13's dark override on its hook — the canvas's base, and each design's sheet stripped to what its placed roots reach. Story 7.5's writes `assets/js/main.js` — `core` and each declared module with a file, `core` alone on the pilots, whose `nav-drawer` and `member-form` have no file yet and ship at rest — behind one `defer` tag in `default.hbs`'s head after the stylesheet, and `README.md`'s Scripts section. `check-snapshots` holds the tree in CI; this is a real Ghost reading it. Gate **[Corrected 2026-10-09, Story 7.7, read in source: this said gscan does not read a theme's JavaScript. It does — `read-theme.js` reads every `.hbs`, `.css`, `.js` and `package.json` in both pinned versions (4.49.7 :91, 6.4.2 :94), and `GS060-JS-GUA` matches in a `.js` file — so `main.js` was among what this gate checked, and the 0/0 below covers it.]**, with the scaffold (`cards.css`, Story 7.13's two widths alone — AD-18's lines left it, so `screen.css` answers GS051; the stand-in `page.hbs`, Story 10.79's, for GS110): Ghost 5.x via gscan 4.49.7 — 0 errors / 0 warnings · Ghost 6.x via gscan 6.4.2 — 0 errors / 0 warnings.

**The tree uploaded** (27 files): `author.hbs`, `default.hbs`, `home.hbs`, `index.hbs`, `post.hbs`, `tag.hbs`, `assets/css/screen.css`, `assets/js/main.js`, `README.md`, `package.json`, 6 font files — `assets/fonts/fraunces-roman-latin-ext.woff2`, `assets/fonts/fraunces-roman-latin.woff2`, `assets/fonts/inter-italic-latin-ext.woff2`, `assets/fonts/inter-italic-latin.woff2`, `assets/fonts/inter-roman-latin-ext.woff2`, `assets/fonts/inter-roman-latin.woff2` — the licences `LICENSE-fraunces.txt`, `LICENSE-inter.txt`, and 7 partials — `partials/post-card.hbs`, `partials/sections/default/header-layer62032ac5d4b92dfa.hbs`, `partials/sections/home/latest-post-layer62032ac5d4b92dfa.hbs`, `partials/sections/post/post-header-layer62032ac5d4b92dfa.hbs`, `partials/sections/shared/newsletter-p-idleakleakpsitetitle-layer62032ac5d4b92dfa.hbs`, `partials/sections/shared/post-grid-layer62032ac5d4b92dfa.hbs`, `partials/sections/tag/post-grid-layer62032ac5d4b92dfa.hbs` — compiled; then the scaffold, `assets/css/cards.css` and `page.hbs`. `package.json` was handed `inflozo-probe-theme-assembly` · `1.0.0` · "The five pilots, compiled" and `posts_per_page` 8 (T1 publishes 33 posts; the tag `craft` 9 and the author `umang` 12, each the busiest of its kind).

**The controls, each of which voids the run:** the layer word is in the uploaded templates and the hostile layer name in the uploaded `home.hbs`, so their absence from the pages is the comments' doing; the `noindex` meta is in the uploaded `default.hbs` and no `error.hbs` was uploaded; every page read was this run's theme (`/` by its page word, the others by the same `screen.css` asset hash); every page 2 read answered 200; under the site's own theme (`casper`), its `package` carries no marker and no 750 width, and `w750` was redirected to the original; after activation, `w751` was redirected to the original; a font and a licence the theme does not carry answered 404, so each 200 read was the file's own; A17 #1's root carried no hook, so A4 #13's is the override's doing; `main.js` and its tag were in the uploaded tree, and a script the theme does not carry answered 404, so the 200 read at the tag's address was `main.js`'s own. For the paywall: the Content API says the post is not public, each read carried its own theme's marker, and the control theme rendered Ghost's own call to action. Every one held.

### (a) The compiled pilots — T1 `ghost6.inflozo.com` (6.58.0), locale `en`

| Page | Row | Held |
|---|---|---|
| `theme casper` | CONTROL — the site theme's package carries no marker — `keys ['name', 'description', 'demo', 'version', 'engines', '` | yes |
| `theme casper` | CONTROL — the site theme declares no 750 width — `widths [30, 100, 300, 600, 1000, 2000]` | yes |
| `/content/images/size/w750/2026/10/inflozo-probe-rendition.png` | CONTROL — under the site theme, w750 is redirected to the original — `HTTP 200 at /content/images/2026/10/inflozo-probe-rendition.` | yes |
| `/` | CONTROL — under the site theme, ghost_head links cards.min.css — `card_assets True, ?v=Jw0334E-A8vpuWdm` | yes |
| `/` | the page word (in A4 #13's eyebrow on Home) is on the page — `Page62032ac5d4b92dfa` | yes |
| `/` | every placed section's root class, once each, in doc order — `['a1-1', 'a4-13', 'a17-1', 'a22-1'] (expected ['a1-1', 'a4-1` | yes |
| `/` | no `{{` in the HTML — `absent` | yes |
| `/` | no `}}` in the HTML — `absent` | yes |
| `/` | no `{{!--` in the HTML — `absent` | yes |
| `/` | no C0 character in the HTML — `absent` | yes |
| `/` | no layer word in the HTML — `absent` | yes |
| `/` | A22 #1's hostile text as its literal characters — `Write {{title}} or {{#if @member}}yes{{/if}} here` | yes |
| `/` | A22 #1's hostile text as its literal characters — `A path C:\{{x}}, a "quote", an 'apostrophe' and <b>angle bra` | yes |
| `/` | A22 #1's hostile text as its literal characters — `Close it: }} and }}} and {{{ and {{!-- too` | yes |
| `/` | `<html lang>` is the site's locale — `'en' (site 'en')` | yes |
| `/` | CONTROL — this run's theme (screen.css asset hash) — `HDV87ruwCtfavr-G` | yes |
| `/page/2/` | every placed section's root class, once each, in doc order — `['a1-1', 'a17-1'] (expected ['a1-1', 'a17-1'])` | yes |
| `/page/2/` | no `{{` in the HTML — `absent` | yes |
| `/page/2/` | no `}}` in the HTML — `absent` | yes |
| `/page/2/` | no `{{!--` in the HTML — `absent` | yes |
| `/page/2/` | no C0 character in the HTML — `absent` | yes |
| `/page/2/` | no layer word in the HTML — `absent` | yes |
| `/page/2/` | `<html lang>` is the site's locale — `'en' (site 'en')` | yes |
| `/page/2/` | CONTROL — this run's theme (screen.css asset hash) — `HDV87ruwCtfavr-G` | yes |
| `/probe-gated-post/` | every placed section's root class, once each, in doc order — `['a1-1', 'a24-1', 'a22-1'] (expected ['a1-1', 'a24-1', 'a22-` | yes |
| `/probe-gated-post/` | no `{{` in the HTML — `absent` | yes |
| `/probe-gated-post/` | no `}}` in the HTML — `absent` | yes |
| `/probe-gated-post/` | no `{{!--` in the HTML — `absent` | yes |
| `/probe-gated-post/` | no C0 character in the HTML — `absent` | yes |
| `/probe-gated-post/` | no layer word in the HTML — `absent` | yes |
| `/probe-gated-post/` | A22 #1's hostile text as its literal characters — `Write {{title}} or {{#if @member}}yes{{/if}} here` | yes |
| `/probe-gated-post/` | A22 #1's hostile text as its literal characters — `A path C:\{{x}}, a "quote", an 'apostrophe' and <b>angle bra` | yes |
| `/probe-gated-post/` | A22 #1's hostile text as its literal characters — `Close it: }} and }}} and {{{ and {{!-- too` | yes |
| `/probe-gated-post/` | `<html lang>` is the site's locale — `'en' (site 'en')` | yes |
| `/probe-gated-post/` | CONTROL — this run's theme (screen.css asset hash) — `HDV87ruwCtfavr-G` | yes |
| `/tag/craft/` | every placed section's root class, once each, in doc order — `['a1-1', 'a17-1'] (expected ['a1-1', 'a17-1'])` | yes |
| `/tag/craft/` | no `{{` in the HTML — `absent` | yes |
| `/tag/craft/` | no `}}` in the HTML — `absent` | yes |
| `/tag/craft/` | no `{{!--` in the HTML — `absent` | yes |
| `/tag/craft/` | no C0 character in the HTML — `absent` | yes |
| `/tag/craft/` | no layer word in the HTML — `absent` | yes |
| `/tag/craft/` | `<html lang>` is the site's locale — `'en' (site 'en')` | yes |
| `/tag/craft/` | CONTROL — this run's theme (screen.css asset hash) — `HDV87ruwCtfavr-G` | yes |
| `/tag/craft/page/2/` | every placed section's root class, once each, in doc order — `['a1-1', 'a17-1'] (expected ['a1-1', 'a17-1'])` | yes |
| `/tag/craft/page/2/` | no `{{` in the HTML — `absent` | yes |
| `/tag/craft/page/2/` | no `}}` in the HTML — `absent` | yes |
| `/tag/craft/page/2/` | no `{{!--` in the HTML — `absent` | yes |
| `/tag/craft/page/2/` | no C0 character in the HTML — `absent` | yes |
| `/tag/craft/page/2/` | no layer word in the HTML — `absent` | yes |
| `/tag/craft/page/2/` | `<html lang>` is the site's locale — `'en' (site 'en')` | yes |
| `/tag/craft/page/2/` | CONTROL — this run's theme (screen.css asset hash) — `HDV87ruwCtfavr-G` | yes |
| `/author/umang/` | every placed section's root class, once each, in doc order — `['a1-1'] (expected ['a1-1'])` | yes |
| `/author/umang/` | no `{{` in the HTML — `absent` | yes |
| `/author/umang/` | no `}}` in the HTML — `absent` | yes |
| `/author/umang/` | no `{{!--` in the HTML — `absent` | yes |
| `/author/umang/` | no C0 character in the HTML — `absent` | yes |
| `/author/umang/` | no layer word in the HTML — `absent` | yes |
| `/author/umang/` | `<html lang>` is the site's locale — `'en' (site 'en')` | yes |
| `/author/umang/` | CONTROL — this run's theme (screen.css asset hash) — `HDV87ruwCtfavr-G` | yes |
| `/author/umang/page/2/` | every placed section's root class, once each, in doc order — `['a1-1'] (expected ['a1-1'])` | yes |
| `/author/umang/page/2/` | no `{{` in the HTML — `absent` | yes |
| `/author/umang/page/2/` | no `}}` in the HTML — `absent` | yes |
| `/author/umang/page/2/` | no `{{!--` in the HTML — `absent` | yes |
| `/author/umang/page/2/` | no C0 character in the HTML — `absent` | yes |
| `/author/umang/page/2/` | no layer word in the HTML — `absent` | yes |
| `/author/umang/page/2/` | `<html lang>` is the site's locale — `'en' (site 'en')` | yes |
| `/author/umang/page/2/` | CONTROL — this run's theme (screen.css asset hash) — `HDV87ruwCtfavr-G` | yes |
| `theme inflozo-probe-theme-assembly` | GET themes/ returns the compiled package.json, marker included — `inflozo=True, keys ['name', 'description', 'version', 'engin` | yes |
| `/` | Home lists exactly posts_per_page A17 #1 cells — `8 cells (posts_per_page 8)` | yes |
| `/page/5/` | the last page answers 200 (33 posts over 8) — `HTTP 200` | yes |
| `/page/6/` | the page past the last answers 404 — `HTTP 404` | yes |
| `/content/images/size/w750/2026/10/inflozo-probe-rendition.png` | w750, a width only this theme declares, is served at its path — `HTTP 200 at /content/images/size/w750/2026/10/inflozo-probe-` | yes |
| `/content/images/size/w751/2026/10/inflozo-probe-rendition.png` | CONTROL — w751, a width no theme declares, is redirected to the original — `HTTP 200 at /content/images/2026/10/inflozo-probe-rendition.` | yes |
| `/` | cards.min.css's hash equals the site theme's: every card, as Ghost's own default gives it — `Jw0334E-A8vpuWdm (site theme Jw0334E-A8vpuWdm)` | yes |
| `/tag/craft/page/2/ /author/umang/page/2/` | CONTROL — every page 2 read answers 200 — `HTTP 200, 200` | yes |
| `/tag/craft/` | the tag's page 1, untouched, draws its Synthesis Default's A17 #1 at per-row three — `data-per-row='three'` | yes |
| `/tag/craft/page/2/` | the tag's page 2, designed, draws its own A17 #1 at per-row two — the {{#is "paged"}} split — `data-per-row='two'` | yes |
| `/author/umang/page/2/` | the author's page 2 (no visible feed) carries the noindex meta inside <head> — `present` | yes |
| `/author/umang/` | the author's page 1 carries no noindex meta — `absent` | yes |
| `/tag/craft/page/2/` | the tag's page 2 (a visible feed) carries no noindex meta — `absent` | yes |
| `/author/umang/page/2/` | Ghost's own canonical is the page's own URL, once — so the theme writes none — `['https://ghost6.inflozo.com/author/umang/page/2/']` | yes |
| `/62032ac5d4b92dfa-missing/` | a missing page answers 404 with Ghost's own error page and none of this theme's screen.css (no error.hbs) — `HTTP 404, error-content in it, screen.css absent` | yes |
| `/` | exactly one <main id="site-main">, the page's section roots inside it and the header's outside — `before ['a1-1'], inside ['a4-13', 'a17-1', 'a22-1'] (expecte` | yes |
| `/page/2/` | exactly one <main id="site-main">, the page's section roots inside it and the header's outside — `before ['a1-1'], inside ['a17-1'] (expected ['a1-1'], ['a17-` | yes |
| `/probe-gated-post/` | exactly one <main id="site-main">, the page's section roots inside it and the header's outside — `before ['a1-1'], inside ['a24-1', 'a22-1'] (expected ['a1-1'` | yes |
| `/tag/craft/` | exactly one <main id="site-main">, the page's section roots inside it and the header's outside — `before ['a1-1'], inside ['a17-1'] (expected ['a1-1'], ['a17-` | yes |
| `/tag/craft/page/2/` | exactly one <main id="site-main">, the page's section roots inside it and the header's outside — `before ['a1-1'], inside ['a17-1'] (expected ['a1-1'], ['a17-` | yes |
| `/author/umang/` | exactly one <main id="site-main">, the page's section roots inside it and the header's outside — `before ['a1-1'], inside [] (expected ['a1-1'], [])` | yes |
| `/author/umang/page/2/` | exactly one <main id="site-main">, the page's section roots inside it and the header's outside — `before ['a1-1'], inside [] (expected ['a1-1'], [])` | yes |
| `/` | <head> carries the compiled preloads, each as="font" type="font/woff2" crossorigin, each href verbatim the src of one @font-face rule in the page's own <style> — `2 preload(s), 6 src(s): fraunces-roman-latin.woff2, inter-ro` | yes |
| `/` | every font file the theme ships is a face the page names — `6 faced, 6 shipped` | yes |
| `/assets/fonts/62032ac5d4b92dfa.woff2` | CONTROL — a font the theme does not carry answers 404 — `HTTP 404` | yes |
| `/LICENSE-62032ac5d4b92dfa.txt` | CONTROL — a licence the theme does not carry answers 404 — `HTTP 404` | yes |
| `/assets/fonts/fraunces-roman-latin.woff2` | a font address answers 200 as font/woff2 with pool.json's sha256 — `HTTP 200, font/woff2, sha256 equal` | yes |
| `/assets/fonts/fraunces-roman-latin-ext.woff2` | a font address answers 200 as font/woff2 with pool.json's sha256 — `HTTP 200, font/woff2, sha256 equal` | yes |
| `/assets/fonts/inter-roman-latin.woff2` | a font address answers 200 as font/woff2 with pool.json's sha256 — `HTTP 200, font/woff2, sha256 equal` | yes |
| `/assets/fonts/inter-roman-latin-ext.woff2` | a font address answers 200 as font/woff2 with pool.json's sha256 — `HTTP 200, font/woff2, sha256 equal` | yes |
| `/assets/fonts/inter-italic-latin.woff2` | a font address answers 200 as font/woff2 with pool.json's sha256 — `HTTP 200, font/woff2, sha256 equal` | yes |
| `/assets/fonts/inter-italic-latin-ext.woff2` | a font address answers 200 as font/woff2 with pool.json's sha256 — `HTTP 200, font/woff2, sha256 equal` | yes |
| `/LICENSE-fraunces.txt` | the family's licence, as compiled — `HTTP 200, 4390 bytes` | yes |
| `/LICENSE-inter.txt` | the family's licence, as compiled — `HTTP 200, 4376 bytes` | yes |
| `/assets/css/screen.css` | the served screen.css equals the compiled one, byte for byte — `HTTP 200, 29239 bytes` | yes |
| `/assets/css/screen.css` | it carries both var(--gh-font-…) forms, the base rule and the hook's rules — `dc5d8b50` | yes |
| `/` | A4 #13's root carries the hook computed here, hookOf(sectionKey('home', …)) — `<section class="a4-13" data-card-side="right" data-show-tag=` | yes |
| `/` | CONTROL — A17 #1's root carries no hook — `<section class="a17-1" data-per-row="three" data-ratio="land` | yes |
| `/` | <head> carries the theme's script tag once, as Ghost renders MAIN_JS_TAG: <script defer src="/assets/js/main.js?v=…"></script> — `1 found ['/assets/js/main.js?v=tfdVV6-o_MAJ2f5L']` | yes |
| `/assets/js/main.js` | main.js answers 200 with a JavaScript content type (as served) — `HTTP 200, 'application/javascript; charset=UTF-8'` | yes |
| `/assets/js/main.js` | its body is the compiled main.js, byte for byte — `7302 bytes served, 7302 compiled` | yes |
| `/assets/js/62032ac5d4b92dfa.js` | CONTROL — a script the theme does not carry answers 404 — `HTTP 404` | yes |

### (b) The paywall mechanism — two hand-written probe themes, signed out

Both carry `partials/content-cta.hbs` with this run's marker and invoke `content-cta` nowhere. `inflozo-probe-paywall` invokes one other partial from `default.hbs`; `inflozo-probe-paywall-control` is the same theme with that line removed.

| Page | Row | Held |
|---|---|---|
| `/probe-gated-post/` | CONTROL — the Content API says the post is not public — `visibility 'paid'` | yes |
| `/probe-gated-post/ (inflozo-probe-paywall)` | CONTROL — the read is this theme's, signed out — `HTTP 200` | yes |
| `/probe-gated-post/ (inflozo-probe-paywall)` | one other partial invoked from default.hbs, no content-cta invocation: the theme's content-cta.hbs renders, Ghost's own does not — `marker rendered, gh-post-upgrade-cta absent` | yes |
| `/probe-gated-post/ (inflozo-probe-paywall-control)` | CONTROL — the read is this theme's, signed out — `HTTP 200` | yes |
| `/probe-gated-post/ (inflozo-probe-paywall-control)` | CONTROL — no partial invoked anywhere: Ghost's own gh-post-upgrade-cta renders, the theme's does not — `gh-post-upgrade-cta rendered, marker absent` | yes |

### What it means

- **The theme's script reaches the page as built.** `/`'s head carried `main.js`'s tag once, `defer`, in the form `{{asset}}` resolves to, and its address answered with a JavaScript type and the compiled bytes — so `core` loads on every page without holding it up.
- **The theme carries its own fonts, and Ghost serves them as built.** Each font address in the page's own `<style>` answered `font/woff2` with the bytes `pool.json` records, and each preload `href` was, verbatim, one face's `src` — one `{{asset}}` address, so the preload is the fetch. No visitor's browser asks a font host.
- **The licences travel with the fonts**, served at the root as compiled.
- **`screen.css` is served as compiled**, byte for byte: AD-18's two Ghost font variables (so a font picked in Ghost Admin wins, and GS051 is answered with no scaffold), the canvas's base, and A4 #13's dark rules on the hook its root carries — the key the editor hashes for Home's page 1.
- **Every standard template ships.** An untouched Tag page compiled from its Synthesis Default and rendered its feed; a designed Tag page 2 rendered its own design inside `{{#is "paged"}}` while page 1 kept the default; an Author page whose one feed is hidden rendered its layout alone.
- **FR-H2's guard is Ghost's to read.** The author's page 2 carried `noindex` in its `<head>` and its page 1 did not; the tag's page 2, which has a feed, carried none. Ghost's own canonical on that page 2 is the page's own URL, so a theme canonical "to page 1" would have been a second, contradicting one.
- **`<main id="site-main">` wraps the page alone**, once on every page, with the header outside it — Story 9.1's skip link lands there.
- **A missing `error.hbs` is Ghost's own error page**, served with a 404 and none of the theme's styles (Question 1, until Epic 10 brings an error design).
- **The paywall partial wins whenever a template invokes any partial**, with no explicit `{{> "content-cta"}}`; with no partial invoked, Ghost's own call to action shows. §15b's library rule is corrected (its dated note).
- **Stories 7.1's and 7.2's rows still hold** on the larger tree: user text inert, comments shipped to no visitor, `package.json` read whole, and its `cards.min.css` hash equals the site theme's, whose `card_assets` is `true`.
- **What this does NOT say.** The scaffold is the later stories' (7.13, 10.79), nothing here deployed through Inflozo's own path (Story 7.18), no paywall was compiled (no paywall design exists until Story 10.107), and Ghost 5's half is DW-326's, at Story 15.7 (R-238: T3 retired). No `cards.js` was uploaded: the pilots design no card, so a real Ghost first serves it with Story 7.13's first designed card; that excluding a card drops Ghost's own script is read in source (Story 7.5's Facts 1), not on a page. What `main.js` does in a browser is `core.test.mjs`'s and §42's, not a page read here. Two shapes the compiler writes were not rendered here (Story 7.3's review, 2026-10-08): the compiled `page.hbs` (the stand-in was uploaded; Story 10.79's run renders the compiler's own), and the guard's comma list — the pilots guard `author` alone, so `{{#is "index, tag, author"}}` and the `index` and `tag` contexts rest on `helpers/is.js` (split on `,`, OR) read in source, not on a page read. Story 7.4's dark rule was read as served, never drawn: which mode a visitor sees is the token block's, held in Chromium by the keyboard gate (`mode.spec.mjs`), and the strip's soundness is CI's (`cssFailures`), not a page read.

## 75. Ghost-correct markup — the pilots compiled with Ghost's article around each post's sections and WebP `srcset`s, beside `main.js`, Paper's fonts, their licences, a section's dark hook, every standard template and the paywall mechanism, rendered by Ghost, T1 · 2026-10-08

**Command.** `python3 tools/probe/record-theme-assembly.py` — three theme uploads (the compiled pilots, then two hand-written paywall probes), each activated, the previous theme restored and the probe theme deleted in a `finally` that encloses the upload (DW-332), both read back; the one `w750` rendition and the one `w750` WebP rendition Ghost saves the first time it is asked for each; no content, no setting and no key written. The picture is `/content/images/2026/10/inflozo-probe-rendition.png`. T1 only (R-238); the Ghost 5 half is DW-326's, at Story 15.7. §70 to §74 are Stories 7.1's to 7.5's records; this re-runs their rows beside Story 7.6's.

**Why.** Story 7.3's compiler resolves every standard template through `designate`, `synthesize` and `pageTwoStack`, writes an archive's designed page 2 inside `{{#is "paged"}}`, wraps `{{{body}}}` in `<main id="site-main">`, puts FR-H2's `noindex` guard in `default.hbs`'s head, and leaves out an untouched `error.hbs` the library cannot fill (Question 1, ruled option 1). It writes a designed paywall as `partials/content-cta.hbs` with no explicit `{{> "content-cta"}}`, on the strength of a source reading that corrects §15b. Story 7.4's ships the pairing's pool woff2 files in `assets/fonts/`, preloads the two roman faces and writes their `@font-face` rules in `default.hbs`'s head through one `{{asset}}` address each, puts each family's licence at the root, and writes `screen.css` as the token block — AD-18's two `--gh-font-*` variables, then A4 #13's dark override on its hook — the canvas's base, and each design's sheet stripped to what its placed roots reach. Story 7.5's writes `assets/js/main.js` — `core` and each declared module with a file, `core` alone on the pilots, whose `nav-drawer` and `member-form` have no file yet and ship at rest — behind one `defer` tag in `default.hbs`'s head after the stylesheet, and `README.md`'s Scripts section. Story 7.6's wraps the sections of every template whose matrix row opens `{{#post}}` in `POST_ARTICLE` — `<article class="{{post_class}}{{#unless access}} post-access-{{visibility}}{{/unless}}">` — asks Ghost for WebP in every `srcset` candidate (`format="webp"`), and ships no `locales/` (Story 7.12's), so Ghost prints each `{{t}}` key. `check-snapshots` holds the tree in CI; this is a real Ghost reading it. Gate **[Corrected 2026-10-09, Story 7.7, read in source: this said gscan does not read a theme's JavaScript. It does — `read-theme.js` reads every `.hbs`, `.css`, `.js` and `package.json` in both pinned versions (4.49.7 :91, 6.4.2 :94), and `GS060-JS-GUA` matches in a `.js` file — so `main.js` was among what this gate checked, and the 0/0 below covers it.]**, with the scaffold (`cards.css`, Story 7.13's two widths alone — AD-18's lines left it, so `screen.css` answers GS051; the stand-in `page.hbs`, Story 10.79's, for GS110): Ghost 5.x via gscan 4.49.7 — 0 errors / 0 warnings · Ghost 6.x via gscan 6.4.2 — 0 errors / 0 warnings.

**The tree uploaded** (27 files): `author.hbs`, `default.hbs`, `home.hbs`, `index.hbs`, `post.hbs`, `tag.hbs`, `assets/css/screen.css`, `assets/js/main.js`, `README.md`, `package.json`, 6 font files — `assets/fonts/fraunces-roman-latin-ext.woff2`, `assets/fonts/fraunces-roman-latin.woff2`, `assets/fonts/inter-italic-latin-ext.woff2`, `assets/fonts/inter-italic-latin.woff2`, `assets/fonts/inter-roman-latin-ext.woff2`, `assets/fonts/inter-roman-latin.woff2` — the licences `LICENSE-fraunces.txt`, `LICENSE-inter.txt`, and 7 partials — `partials/post-card.hbs`, `partials/sections/default/header-layere30fcb6d4e091899.hbs`, `partials/sections/home/latest-post-layere30fcb6d4e091899.hbs`, `partials/sections/post/post-header-layere30fcb6d4e091899.hbs`, `partials/sections/shared/newsletter-p-idleakleakpsitetitle-layere30fcb6d4e091899.hbs`, `partials/sections/shared/post-grid-layere30fcb6d4e091899.hbs`, `partials/sections/tag/post-grid-layere30fcb6d4e091899.hbs` — compiled; then the scaffold, `assets/css/cards.css` and `page.hbs`. `package.json` was handed `inflozo-probe-theme-assembly` · `1.0.0` · "The five pilots, compiled" and `posts_per_page` 8 (T1 publishes 33 posts; the tag `craft` 9 and the author `umang` 12, each the busiest of its kind).

**The controls, each of which voids the run:** the layer word is in the uploaded templates and the hostile layer name in the uploaded `home.hbs`, so their absence from the pages is the comments' doing; the `noindex` meta is in the uploaded `default.hbs` and no `error.hbs` was uploaded; every page read was this run's theme (`/` by its page word, the others by the same `screen.css` asset hash); every page 2 read answered 200; under the site's own theme (`casper`), its `package` carries no marker and no 750 width, and `w750` was redirected to the original; after activation, `w751` was redirected to the original; a font and a licence the theme does not carry answered 404, so each 200 read was the file's own; A17 #1's root carried no hook, so A4 #13's is the override's doing; `main.js` and its tag were in the uploaded tree, and a script the theme does not carry answered 404, so the 200 read at the tag's address was `main.js`'s own; the uploaded `post.hbs` carried the article and every uploaded `srcset` candidate asked for WebP, no uploaded file wrote a generator meta or named `portal.min.js`, and no `locales/` was uploaded; the Content API said the gated post is not public and the other post is; `/` carried at least one `data-portal`; and `size/w751/format/webp/` was redirected to the original. For the paywall: the Content API says the post is not public, each read carried its own theme's marker, and the control theme rendered Ghost's own call to action. Every one held.

### (a) The compiled pilots — T1 `ghost6.inflozo.com` (6.58.0), locale `en`

| Page | Row | Held |
|---|---|---|
| `theme casper` | CONTROL — the site theme's package carries no marker — `keys ['name', 'description', 'demo', 'version', 'engines', '` | yes |
| `theme casper` | CONTROL — the site theme declares no 750 width — `widths [30, 100, 300, 600, 1000, 2000]` | yes |
| `/content/images/size/w750/2026/10/inflozo-probe-rendition.png` | CONTROL — under the site theme, w750 is redirected to the original — `HTTP 200 at /content/images/2026/10/inflozo-probe-rendition.` | yes |
| `/` | CONTROL — under the site theme, ghost_head links cards.min.css — `card_assets True, ?v=Jw0334E-A8vpuWdm` | yes |
| `/` | the page word (in A4 #13's eyebrow on Home) is on the page — `Pagee30fcb6d4e091899` | yes |
| `/` | every placed section's root class, once each, in doc order — `['a1-1', 'a4-13', 'a17-1', 'a22-1'] (expected ['a1-1', 'a4-1` | yes |
| `/` | no `{{` in the HTML — `absent` | yes |
| `/` | no `}}` in the HTML — `absent` | yes |
| `/` | no `{{!--` in the HTML — `absent` | yes |
| `/` | no C0 character in the HTML — `absent` | yes |
| `/` | no layer word in the HTML — `absent` | yes |
| `/` | A22 #1's hostile text as its literal characters — `Write {{title}} or {{#if @member}}yes{{/if}} here` | yes |
| `/` | A22 #1's hostile text as its literal characters — `A path C:\{{x}}, a "quote", an 'apostrophe' and <b>angle bra` | yes |
| `/` | A22 #1's hostile text as its literal characters — `Close it: }} and }}} and {{{ and {{!-- too` | yes |
| `/` | `<html lang>` is the site's locale — `'en' (site 'en')` | yes |
| `/` | CONTROL — this run's theme (screen.css asset hash) — `HDV87ruwCtfavr-G` | yes |
| `/page/2/` | every placed section's root class, once each, in doc order — `['a1-1', 'a17-1'] (expected ['a1-1', 'a17-1'])` | yes |
| `/page/2/` | no `{{` in the HTML — `absent` | yes |
| `/page/2/` | no `}}` in the HTML — `absent` | yes |
| `/page/2/` | no `{{!--` in the HTML — `absent` | yes |
| `/page/2/` | no C0 character in the HTML — `absent` | yes |
| `/page/2/` | no layer word in the HTML — `absent` | yes |
| `/page/2/` | `<html lang>` is the site's locale — `'en' (site 'en')` | yes |
| `/page/2/` | CONTROL — this run's theme (screen.css asset hash) — `HDV87ruwCtfavr-G` | yes |
| `/probe-gated-post/` | every placed section's root class, once each, in doc order — `['a1-1', 'a24-1', 'a22-1'] (expected ['a1-1', 'a24-1', 'a22-` | yes |
| `/probe-gated-post/` | no `{{` in the HTML — `absent` | yes |
| `/probe-gated-post/` | no `}}` in the HTML — `absent` | yes |
| `/probe-gated-post/` | no `{{!--` in the HTML — `absent` | yes |
| `/probe-gated-post/` | no C0 character in the HTML — `absent` | yes |
| `/probe-gated-post/` | no layer word in the HTML — `absent` | yes |
| `/probe-gated-post/` | A22 #1's hostile text as its literal characters — `Write {{title}} or {{#if @member}}yes{{/if}} here` | yes |
| `/probe-gated-post/` | A22 #1's hostile text as its literal characters — `A path C:\{{x}}, a "quote", an 'apostrophe' and <b>angle bra` | yes |
| `/probe-gated-post/` | A22 #1's hostile text as its literal characters — `Close it: }} and }}} and {{{ and {{!-- too` | yes |
| `/probe-gated-post/` | `<html lang>` is the site's locale — `'en' (site 'en')` | yes |
| `/probe-gated-post/` | CONTROL — this run's theme (screen.css asset hash) — `HDV87ruwCtfavr-G` | yes |
| `/on-typography-and-restraint/` | every placed section's root class, once each, in doc order — `['a1-1', 'a24-1', 'a22-1'] (expected ['a1-1', 'a24-1', 'a22-` | yes |
| `/on-typography-and-restraint/` | no `{{` in the HTML — `absent` | yes |
| `/on-typography-and-restraint/` | no `}}` in the HTML — `absent` | yes |
| `/on-typography-and-restraint/` | no `{{!--` in the HTML — `absent` | yes |
| `/on-typography-and-restraint/` | no C0 character in the HTML — `absent` | yes |
| `/on-typography-and-restraint/` | no layer word in the HTML — `absent` | yes |
| `/on-typography-and-restraint/` | `<html lang>` is the site's locale — `'en' (site 'en')` | yes |
| `/on-typography-and-restraint/` | CONTROL — this run's theme (screen.css asset hash) — `HDV87ruwCtfavr-G` | yes |
| `/tag/craft/` | every placed section's root class, once each, in doc order — `['a1-1', 'a17-1'] (expected ['a1-1', 'a17-1'])` | yes |
| `/tag/craft/` | no `{{` in the HTML — `absent` | yes |
| `/tag/craft/` | no `}}` in the HTML — `absent` | yes |
| `/tag/craft/` | no `{{!--` in the HTML — `absent` | yes |
| `/tag/craft/` | no C0 character in the HTML — `absent` | yes |
| `/tag/craft/` | no layer word in the HTML — `absent` | yes |
| `/tag/craft/` | `<html lang>` is the site's locale — `'en' (site 'en')` | yes |
| `/tag/craft/` | CONTROL — this run's theme (screen.css asset hash) — `HDV87ruwCtfavr-G` | yes |
| `/tag/craft/page/2/` | every placed section's root class, once each, in doc order — `['a1-1', 'a17-1'] (expected ['a1-1', 'a17-1'])` | yes |
| `/tag/craft/page/2/` | no `{{` in the HTML — `absent` | yes |
| `/tag/craft/page/2/` | no `}}` in the HTML — `absent` | yes |
| `/tag/craft/page/2/` | no `{{!--` in the HTML — `absent` | yes |
| `/tag/craft/page/2/` | no C0 character in the HTML — `absent` | yes |
| `/tag/craft/page/2/` | no layer word in the HTML — `absent` | yes |
| `/tag/craft/page/2/` | `<html lang>` is the site's locale — `'en' (site 'en')` | yes |
| `/tag/craft/page/2/` | CONTROL — this run's theme (screen.css asset hash) — `HDV87ruwCtfavr-G` | yes |
| `/author/umang/` | every placed section's root class, once each, in doc order — `['a1-1'] (expected ['a1-1'])` | yes |
| `/author/umang/` | no `{{` in the HTML — `absent` | yes |
| `/author/umang/` | no `}}` in the HTML — `absent` | yes |
| `/author/umang/` | no `{{!--` in the HTML — `absent` | yes |
| `/author/umang/` | no C0 character in the HTML — `absent` | yes |
| `/author/umang/` | no layer word in the HTML — `absent` | yes |
| `/author/umang/` | `<html lang>` is the site's locale — `'en' (site 'en')` | yes |
| `/author/umang/` | CONTROL — this run's theme (screen.css asset hash) — `HDV87ruwCtfavr-G` | yes |
| `/author/umang/page/2/` | every placed section's root class, once each, in doc order — `['a1-1'] (expected ['a1-1'])` | yes |
| `/author/umang/page/2/` | no `{{` in the HTML — `absent` | yes |
| `/author/umang/page/2/` | no `}}` in the HTML — `absent` | yes |
| `/author/umang/page/2/` | no `{{!--` in the HTML — `absent` | yes |
| `/author/umang/page/2/` | no C0 character in the HTML — `absent` | yes |
| `/author/umang/page/2/` | no layer word in the HTML — `absent` | yes |
| `/author/umang/page/2/` | `<html lang>` is the site's locale — `'en' (site 'en')` | yes |
| `/author/umang/page/2/` | CONTROL — this run's theme (screen.css asset hash) — `HDV87ruwCtfavr-G` | yes |
| `theme inflozo-probe-theme-assembly` | GET themes/ returns the compiled package.json, marker included — `inflozo=True, keys ['name', 'description', 'version', 'engin` | yes |
| `/` | Home lists exactly posts_per_page A17 #1 cells — `8 cells (posts_per_page 8)` | yes |
| `/page/5/` | the last page answers 200 (33 posts over 8) — `HTTP 200` | yes |
| `/page/6/` | the page past the last answers 404 — `HTTP 404` | yes |
| `/content/images/size/w750/2026/10/inflozo-probe-rendition.png` | w750, a width only this theme declares, is served at its path — `HTTP 200 at /content/images/size/w750/2026/10/inflozo-probe-` | yes |
| `/content/images/size/w751/2026/10/inflozo-probe-rendition.png` | CONTROL — w751, a width no theme declares, is redirected to the original — `HTTP 200 at /content/images/2026/10/inflozo-probe-rendition.` | yes |
| `/` | cards.min.css's hash equals the site theme's: every card, as Ghost's own default gives it — `Jw0334E-A8vpuWdm (site theme Jw0334E-A8vpuWdm)` | yes |
| `/tag/craft/page/2/ /author/umang/page/2/` | CONTROL — every page 2 read answers 200 — `HTTP 200, 200` | yes |
| `/tag/craft/` | the tag's page 1, untouched, draws its Synthesis Default's A17 #1 at per-row three — `data-per-row='three'` | yes |
| `/tag/craft/page/2/` | the tag's page 2, designed, draws its own A17 #1 at per-row two — the {{#is "paged"}} split — `data-per-row='two'` | yes |
| `/author/umang/page/2/` | the author's page 2 (no visible feed) carries the noindex meta inside <head> — `present` | yes |
| `/author/umang/` | the author's page 1 carries no noindex meta — `absent` | yes |
| `/tag/craft/page/2/` | the tag's page 2 (a visible feed) carries no noindex meta — `absent` | yes |
| `/author/umang/page/2/` | Ghost's own canonical is the page's own URL, once — so the theme writes none — `['https://ghost6.inflozo.com/author/umang/page/2/']` | yes |
| `/e30fcb6d4e091899-missing/` | a missing page answers 404 with Ghost's own error page and none of this theme's screen.css (no error.hbs) — `HTTP 404, error-content in it, screen.css absent` | yes |
| `/` | exactly one <main id="site-main">, the page's section roots inside it and the header's outside — `before ['a1-1'], inside ['a4-13', 'a17-1', 'a22-1'] (expecte` | yes |
| `/page/2/` | exactly one <main id="site-main">, the page's section roots inside it and the header's outside — `before ['a1-1'], inside ['a17-1'] (expected ['a1-1'], ['a17-` | yes |
| `/probe-gated-post/` | exactly one <main id="site-main">, the page's section roots inside it and the header's outside — `before ['a1-1'], inside ['a24-1', 'a22-1'] (expected ['a1-1'` | yes |
| `/on-typography-and-restraint/` | exactly one <main id="site-main">, the page's section roots inside it and the header's outside — `before ['a1-1'], inside ['a24-1', 'a22-1'] (expected ['a1-1'` | yes |
| `/tag/craft/` | exactly one <main id="site-main">, the page's section roots inside it and the header's outside — `before ['a1-1'], inside ['a17-1'] (expected ['a1-1'], ['a17-` | yes |
| `/tag/craft/page/2/` | exactly one <main id="site-main">, the page's section roots inside it and the header's outside — `before ['a1-1'], inside ['a17-1'] (expected ['a1-1'], ['a17-` | yes |
| `/author/umang/` | exactly one <main id="site-main">, the page's section roots inside it and the header's outside — `before ['a1-1'], inside [] (expected ['a1-1'], [])` | yes |
| `/author/umang/page/2/` | exactly one <main id="site-main">, the page's section roots inside it and the header's outside — `before ['a1-1'], inside [] (expected ['a1-1'], [])` | yes |
| `/` | <head> carries the compiled preloads, each as="font" type="font/woff2" crossorigin, each href verbatim the src of one @font-face rule in the page's own <style> — `2 preload(s), 6 src(s): fraunces-roman-latin.woff2, inter-ro` | yes |
| `/` | every font file the theme ships is a face the page names — `6 faced, 6 shipped` | yes |
| `/assets/fonts/e30fcb6d4e091899.woff2` | CONTROL — a font the theme does not carry answers 404 — `HTTP 404` | yes |
| `/LICENSE-e30fcb6d4e091899.txt` | CONTROL — a licence the theme does not carry answers 404 — `HTTP 404` | yes |
| `/assets/fonts/fraunces-roman-latin.woff2` | a font address answers 200 as font/woff2 with pool.json's sha256 — `HTTP 200, font/woff2, sha256 equal` | yes |
| `/assets/fonts/fraunces-roman-latin-ext.woff2` | a font address answers 200 as font/woff2 with pool.json's sha256 — `HTTP 200, font/woff2, sha256 equal` | yes |
| `/assets/fonts/inter-roman-latin.woff2` | a font address answers 200 as font/woff2 with pool.json's sha256 — `HTTP 200, font/woff2, sha256 equal` | yes |
| `/assets/fonts/inter-roman-latin-ext.woff2` | a font address answers 200 as font/woff2 with pool.json's sha256 — `HTTP 200, font/woff2, sha256 equal` | yes |
| `/assets/fonts/inter-italic-latin.woff2` | a font address answers 200 as font/woff2 with pool.json's sha256 — `HTTP 200, font/woff2, sha256 equal` | yes |
| `/assets/fonts/inter-italic-latin-ext.woff2` | a font address answers 200 as font/woff2 with pool.json's sha256 — `HTTP 200, font/woff2, sha256 equal` | yes |
| `/LICENSE-fraunces.txt` | the family's licence, as compiled — `HTTP 200, 4390 bytes` | yes |
| `/LICENSE-inter.txt` | the family's licence, as compiled — `HTTP 200, 4376 bytes` | yes |
| `/assets/css/screen.css` | the served screen.css equals the compiled one, byte for byte — `HTTP 200, 29239 bytes` | yes |
| `/assets/css/screen.css` | it carries both var(--gh-font-…) forms, the base rule and the hook's rules — `dc5d8b50` | yes |
| `/` | A4 #13's root carries the hook computed here, hookOf(sectionKey('home', …)) — `<section class="a4-13" data-card-side="right" data-show-tag=` | yes |
| `/` | CONTROL — A17 #1's root carries no hook — `<section class="a17-1" data-per-row="three" data-ratio="land` | yes |
| `/` | <head> carries the theme's script tag once, as Ghost renders MAIN_JS_TAG: <script defer src="/assets/js/main.js?v=…"></script> — `1 found ['/assets/js/main.js?v=y0yorz4xLOlBeS6Z']` | yes |
| `/assets/js/main.js` | main.js answers 200 with a JavaScript content type (as served) — `HTTP 200, 'application/javascript; charset=UTF-8'` | yes |
| `/assets/js/main.js` | its body is the compiled main.js, byte for byte — `7309 bytes served, 7309 compiled` | yes |
| `/assets/js/e30fcb6d4e091899.js` | CONTROL — a script the theme does not carry answers 404 — `HTTP 404` | yes |
| `every 200 page` | each page read carries the tag once in its head — core loads on every page — `/: 1, /page/2/: 1, /probe-gated-post/: 1, /on-typography-and` | yes |
| `/probe-gated-post/` | CONTROL — the Content API says the gated post is not public — `visibility 'paid'` | yes |
| `/on-typography-and-restraint/` | CONTROL — the Content API says the newest public post is public — `visibility 'public'` | yes |
| `/probe-gated-post/` | exactly one <article>, its class Ghost's post_class computed from the Content API's record, the page's section roots inside it and the header's outside — `class 'post no-image post-access-paid' (expected 'post no-im` | yes |
| `/on-typography-and-restraint/` | exactly one <article>, its class Ghost's post_class computed from the Content API's record, the page's section roots inside it and the header's outside — `class 'post tag-craft tag-field-notes featured' (expected 'p` | yes |
| `/` | <body>'s class carries Ghost's template class (home-template) and never the bare class post — `home-template` | yes |
| `/page/2/` | <body>'s class carries Ghost's template class (paged) and never the bare class post — `paged` | yes |
| `/probe-gated-post/` | <body>'s class carries Ghost's template class (post-template) and never the bare class post — `post-template` | yes |
| `/on-typography-and-restraint/` | <body>'s class carries Ghost's template class (post-template) and never the bare class post — `post-template tag-craft tag-field-notes` | yes |
| `/tag/craft/` | <body>'s class carries Ghost's template class (tag-template tag-craft) and never the bare class post — `tag-template tag-craft` | yes |
| `/tag/craft/page/2/` | <body>'s class carries Ghost's template class (tag-template tag-craft paged) and never the bare class post — `tag-template tag-craft paged` | yes |
| `/author/umang/` | <body>'s class carries Ghost's template class (author-template author-umang) and never the bare class post — `author-template author-umang` | yes |
| `/author/umang/page/2/` | <body>'s class carries Ghost's template class (author-template author-umang paged) and never the bare class post — `author-template author-umang paged` | yes |
| `/` | <head> carries Ghost's generator meta once and Portal's portal.min.js script once — {{ghost_head}}'s — `generator 1, portal.min.js 1` | yes |
| `/page/2/` | <head> carries Ghost's generator meta once and Portal's portal.min.js script once — {{ghost_head}}'s — `generator 1, portal.min.js 1` | yes |
| `/probe-gated-post/` | <head> carries Ghost's generator meta once and Portal's portal.min.js script once — {{ghost_head}}'s — `generator 1, portal.min.js 1` | yes |
| `/on-typography-and-restraint/` | <head> carries Ghost's generator meta once and Portal's portal.min.js script once — {{ghost_head}}'s — `generator 1, portal.min.js 1` | yes |
| `/tag/craft/` | <head> carries Ghost's generator meta once and Portal's portal.min.js script once — {{ghost_head}}'s — `generator 1, portal.min.js 1` | yes |
| `/tag/craft/page/2/` | <head> carries Ghost's generator meta once and Portal's portal.min.js script once — {{ghost_head}}'s — `generator 1, portal.min.js 1` | yes |
| `/author/umang/` | <head> carries Ghost's generator meta once and Portal's portal.min.js script once — {{ghost_head}}'s — `generator 1, portal.min.js 1` | yes |
| `/author/umang/page/2/` | <head> carries Ghost's generator meta once and Portal's portal.min.js script once — {{ghost_head}}'s — `generator 1, portal.min.js 1` | yes |
| `/` | CONTROL — / carries at least one data-portal, so the Portal row reads something — `3 found` | yes |
| `/` | every data-portal on / names a page both majors' Portal opens (PORTAL_PAGE) — `3: signin, signup` | yes |
| `/content/images/size/w750/format/webp/2026/10/inflozo-probe-rendition.png` | the WebP rendition every srcset candidate asks for answers 200 as image/webp at its own path — `HTTP 200 at /content/images/size/w750/format/webp/2026/10/in` | yes |
| `/content/images/size/w751/format/webp/2026/10/inflozo-probe-rendition.png` | CONTROL — size/w751/format/webp/, a width no theme declares, is redirected to the original — `HTTP 200 at /content/images/2026/10/inflozo-probe-rendition.` | yes |
| `/` | A1 #1's More label prints nav.more — Ghost's answer for a key no shipped locale file holds (Story 7.12 ships en.json) — `'nav.more'` | yes |

### (b) The paywall mechanism — two hand-written probe themes, signed out

Both carry `partials/content-cta.hbs` with this run's marker and invoke `content-cta` nowhere. `inflozo-probe-paywall` invokes one other partial from `default.hbs`; `inflozo-probe-paywall-control` is the same theme with that line removed.

| Page | Row | Held |
|---|---|---|
| `/probe-gated-post/` | CONTROL — the Content API says the post is not public — `visibility 'paid'` | yes |
| `/probe-gated-post/ (inflozo-probe-paywall)` | CONTROL — the read is this theme's, signed out — `HTTP 200` | yes |
| `/probe-gated-post/ (inflozo-probe-paywall)` | one other partial invoked from default.hbs, no content-cta invocation: the theme's content-cta.hbs renders, Ghost's own does not — `marker rendered, gh-post-upgrade-cta absent` | yes |
| `/probe-gated-post/ (inflozo-probe-paywall-control)` | CONTROL — the read is this theme's, signed out — `HTTP 200` | yes |
| `/probe-gated-post/ (inflozo-probe-paywall-control)` | CONTROL — no partial invoked anywhere: Ghost's own gh-post-upgrade-cta renders, the theme's does not — `gh-post-upgrade-cta rendered, marker absent` | yes |

### What it means

- **Each post's page sits in Ghost's article.** The gated post, signed out, and the newest public post (`/on-typography-and-restraint/`) each carried one `<article>` around the page's sections, with the header outside, and its class was Ghost's `post_class` exactly as computed from the Content API's record — ending ` post-access-…` on the gated post (`post no-image post-access-paid`) and with nothing after it on the public one. So a site owner's own CSS can style a members-only, featured or tagged post. Nothing in Ghost styles these classes itself.
- **Ghost's helpers sit where Ghost expects them.** Every page's `<body>` carried Ghost's template class and never the bare `post`, and every `<head>` carried Ghost's generator meta and Portal's script once each — `{{ghost_head}}`'s, since the theme writes neither.
- **Every `data-portal` on `/` opens a real Portal page** (3 read, each matching `PORTAL_PAGE`).
- **Pictures are offered as WebP.** The rendition every `srcset` candidate asks for was served at its own path as `image/webp`, while a width no theme declares was redirected to the original; `src` keeps the picture's own format.
- **Labels go through `{{t}}`, and the language file is still to come.** A1 #1's More label printed `nav.more`, Ghost's answer for a key no shipped locale file holds; Story 7.12 ships `en.json` and its run turns it to "More". No visitor sees this: nothing deploys before Story 7.18.
- **The theme's script reaches the page as built.** `/`'s head carried `main.js`'s tag once, `defer`, in the form `{{asset}}` resolves to, and its address answered with a JavaScript type and the compiled bytes — so `core` loads on every page without holding it up.
- **The theme carries its own fonts, and Ghost serves them as built.** Each font address in the page's own `<style>` answered `font/woff2` with the bytes `pool.json` records, and each preload `href` was, verbatim, one face's `src` — one `{{asset}}` address, so the preload is the fetch. No visitor's browser asks a font host.
- **The licences travel with the fonts**, served at the root as compiled.
- **`screen.css` is served as compiled**, byte for byte: AD-18's two Ghost font variables (so a font picked in Ghost Admin wins, and GS051 is answered with no scaffold), the canvas's base, and A4 #13's dark rules on the hook its root carries — the key the editor hashes for Home's page 1.
- **Every standard template ships.** An untouched Tag page compiled from its Synthesis Default and rendered its feed; a designed Tag page 2 rendered its own design inside `{{#is "paged"}}` while page 1 kept the default; an Author page whose one feed is hidden rendered its layout alone.
- **FR-H2's guard is Ghost's to read.** The author's page 2 carried `noindex` in its `<head>` and its page 1 did not; the tag's page 2, which has a feed, carried none. Ghost's own canonical on that page 2 is the page's own URL, so a theme canonical "to page 1" would have been a second, contradicting one.
- **`<main id="site-main">` wraps the page alone**, once on every page, with the header outside it — Story 9.1's skip link lands there.
- **A missing `error.hbs` is Ghost's own error page**, served with a 404 and none of the theme's styles (Question 1, until Epic 10 brings an error design).
- **The paywall partial wins whenever a template invokes any partial**, with no explicit `{{> "content-cta"}}`; with no partial invoked, Ghost's own call to action shows. §15b's library rule is corrected (its dated note).
- **Stories 7.1's and 7.2's rows still hold** on the larger tree: user text inert, comments shipped to no visitor, `package.json` read whole, and its `cards.min.css` hash equals the site theme's, whose `card_assets` is `true`.
- **What this does NOT say.** The scaffold is the later stories' (7.13, 10.79), nothing here deployed through Inflozo's own path (Story 7.18), no paywall was compiled (no paywall design exists until Story 10.107), and Ghost 5's half is DW-326's, at Story 15.7 (R-238: T3 retired). No `cards.js` was uploaded: the pilots design no card, so a real Ghost first serves it with Story 7.13's first designed card; that excluding a card drops Ghost's own script is read in source (Story 7.5's Facts 1), not on a page. What `main.js` does in a browser is `core.test.mjs`'s and §42's, not a page read here. Ghost's post labels sit on each post's own page only, never on a card in a list (Story 7.6's Question 1, ruled option 1), so no list was read for them; gscan's deprecation rules are the local gate's, not a page read. Two shapes the compiler writes were not rendered here (Story 7.3's review, 2026-10-08): the compiled `page.hbs` (the stand-in was uploaded; Story 10.79's run renders the compiler's own), and the guard's comma list — the pilots guard `author` alone, so `{{#is "index, tag, author"}}` and the `index` and `tag` contexts rest on `helpers/is.js` (split on `,`, OR) read in source, not on a page read. Story 7.4's dark rule was read as served, never drawn: which mode a visitor sees is the token block's, held in Chromium by the keyboard gate (`mode.spec.mjs`), and the strip's soundness is CI's (`cssFailures`), not a page read.

## 76. The gscan gate — a customer's words inert to gscan on a real page, and Ghost 6's own checker answering three probe uploads as the gate says, beside the pilots compiled with Ghost's article, WebP `srcset`s, `main.js`, Paper's fonts, their licences, a section's dark hook, every standard template and the paywall mechanism, rendered by Ghost, T1 · 2026-10-09

**Command.** `python3 tools/probe/record-theme-assembly.py` — three theme uploads (the compiled pilots, then two hand-written paywall probes), each activated, the previous theme restored and the probe theme deleted in a `finally` that encloses the upload (DW-332), both read back; Story 7.7's three probe uploads (the compiled pilots unscaffolded, a fatal probe, a cascade probe), none activated, each deleted in a `finally` that encloses its upload and the active theme read back after each; the one `w750` rendition and the one `w750` WebP rendition Ghost saves the first time it is asked for each; no content, no setting and no key written. The picture is `/content/images/2026/10/inflozo-probe-rendition.png`. T1 only (R-238); the Ghost 5 half is DW-326's, at Story 15.7. §70 to §75 are Stories 7.1's to 7.6's records; this re-runs their rows beside Story 7.7's.

**Why.** Story 7.3's compiler resolves every standard template through `designate`, `synthesize` and `pageTwoStack`, writes an archive's designed page 2 inside `{{#is "paged"}}`, wraps `{{{body}}}` in `<main id="site-main">`, puts FR-H2's `noindex` guard in `default.hbs`'s head, and leaves out an untouched `error.hbs` the library cannot fill (Question 1, ruled option 1). It writes a designed paywall as `partials/content-cta.hbs` with no explicit `{{> "content-cta"}}`, on the strength of a source reading that corrects §15b. Story 7.4's ships the pairing's pool woff2 files in `assets/fonts/`, preloads the two roman faces and writes their `@font-face` rules in `default.hbs`'s head through one `{{asset}}` address each, puts each family's licence at the root, and writes `screen.css` as the token block — AD-18's two `--gh-font-*` variables, then A4 #13's dark override on its hook — the canvas's base, and each design's sheet stripped to what its placed roots reach. Story 7.5's writes `assets/js/main.js` — `core` and each declared module with a file, `core` alone on the pilots, whose `nav-drawer` and `member-form` have no file yet and ship at rest — behind one `defer` tag in `default.hbs`'s head after the stylesheet, and `README.md`'s Scripts section. Story 7.6's wraps the sections of every template whose matrix row opens `{{#post}}` in `POST_ARTICLE` — `<article class="{{post_class}}{{#unless access}} post-access-{{visibility}}{{/unless}}">` — asks Ghost for WebP in every `srcset` candidate (`format="webp"`), and ships no `locales/` (Story 7.12's), so Ghost prints each `{{t}}` key. Story 7.7's gate, `gscanGate` (`@inflozo/theme-compiler/gate`), runs each Ghost major's own pinned gscan over a compiled theme and maps it through one table (AD-24); the runtime's escaper and the boundary comment write gscan's brace-free trigger words inert (AD-36), so the page word carried the four error words after its nonce and the layer word `currency_symbol`. `check-snapshots` holds the tree in CI; this is a real Ghost reading it. Gate — the product's own, `gscanGate` (gscan reads `.js` too, so `main.js` is checked; §74 and §75 said otherwise, and carry a dated correction), with the scaffold (`cards.css`, Story 7.13's two widths alone — AD-18's lines left it, so `screen.css` answers GS051; the stand-in `page.hbs`, Story 10.79's, for GS110): Ghost 5 via gscan 4.49.7 at `v5` — 0 errors / 0 warnings · Ghost 6 via gscan 6.4.2 at `v6` — 0 errors / 0 warnings.

**The tree uploaded** (27 files): `author.hbs`, `default.hbs`, `home.hbs`, `index.hbs`, `post.hbs`, `tag.hbs`, `assets/css/screen.css`, `assets/js/main.js`, `README.md`, `package.json`, 6 font files — `assets/fonts/fraunces-roman-latin-ext.woff2`, `assets/fonts/fraunces-roman-latin.woff2`, `assets/fonts/inter-italic-latin-ext.woff2`, `assets/fonts/inter-italic-latin.woff2`, `assets/fonts/inter-roman-latin-ext.woff2`, `assets/fonts/inter-roman-latin.woff2` — the licences `LICENSE-fraunces.txt`, `LICENSE-inter.txt`, and 7 partials — `partials/post-card.hbs`, `partials/sections/default/header-layer677ca3f1598bda65-currency-symbol.hbs`, `partials/sections/home/latest-post-layer677ca3f1598bda65-currency-symbol.hbs`, `partials/sections/post/post-header-layer677ca3f1598bda65-currency-symbol.hbs`, `partials/sections/shared/newsletter-p-idleakleakpsitetitle-layer677ca3f1598bda65-curr.hbs`, `partials/sections/shared/post-grid-layer677ca3f1598bda65-currency-symbol.hbs`, `partials/sections/tag/post-grid-layer677ca3f1598bda65-currency-symbol.hbs` — compiled; then the scaffold, `assets/css/cards.css` and `page.hbs`. `package.json` was handed `inflozo-probe-theme-assembly` · `1.0.0` · "The five pilots, compiled" and `posts_per_page` 8 (T1 publishes 33 posts; the tag `craft` 9 and the author `umang` 12, each the busiest of its kind).

**The controls, each of which voids the run:** the layer word is in the uploaded templates and the hostile layer name in the uploaded `home.hbs`, so their absence from the pages is the comments' doing; the `noindex` meta is in the uploaded `default.hbs` and no `error.hbs` was uploaded; every page read was this run's theme (`/` by its page word, the others by the same `screen.css` asset hash); every page 2 read answered 200; under the site's own theme (`casper`), its `package` carries no marker and no 750 width, and `w750` was redirected to the original; after activation, `w751` was redirected to the original; a font and a licence the theme does not carry answered 404, so each 200 read was the file's own; A17 #1's root carried no hook, so A4 #13's is the override's doing; `main.js` and its tag were in the uploaded tree, and a script the theme does not carry answered 404, so the 200 read at the tag's address was `main.js`'s own; the uploaded `post.hbs` carried the article and every uploaded `srcset` candidate asked for WebP, no uploaded file wrote a generator meta or named `portal.min.js`, and no `locales/` was uploaded; the Content API said the gated post is not public and the other post is; `/` carried at least one `data-portal`; and `size/w751/format/webp/` was redirected to the original. For the paywall: the Content API says the post is not public, each read carried its own theme's marker, and the control theme rendered Ghost's own call to action. Story 7.7's: the uploaded templates carried each typed word's inert form and none raw, and the local gate gave the scaffolded tree an empty verdict on both checkers; for the three probes, the active theme read back after each was the site's own, the gate's raw report carried what each probe plants (the two `GS050`s, `GS005-TPL-ERR` fatal, `GS010-PJ-PARSE` with the cascade), and the active theme's custom settings read the same before and after the cascade probe. Every one held.

### (a) The compiled pilots — T1 `ghost6.inflozo.com` (6.58.0), locale `en`

| Page | Row | Held |
|---|---|---|
| `theme casper` | CONTROL — the site theme's package carries no marker — `keys ['name', 'description', 'demo', 'version', 'engines', '` | yes |
| `theme casper` | CONTROL — the site theme declares no 750 width — `widths [30, 100, 300, 600, 1000, 2000]` | yes |
| `/content/images/size/w750/2026/10/inflozo-probe-rendition.png` | CONTROL — under the site theme, w750 is redirected to the original — `HTTP 200 at /content/images/2026/10/inflozo-probe-rendition.` | yes |
| `/` | CONTROL — under the site theme, ghost_head links cards.min.css — `card_assets True, ?v=Jw0334E-A8vpuWdm` | yes |
| `/` | the page word (in A4 #13's eyebrow on Home) is on the page — `Page677ca3f1598bda65` | yes |
| `/` | every placed section's root class, once each, in doc order — `['a1-1', 'a4-13', 'a17-1', 'a22-1'] (expected ['a1-1', 'a4-1` | yes |
| `/` | no `{{` in the HTML — `absent` | yes |
| `/` | no `}}` in the HTML — `absent` | yes |
| `/` | no `{{!--` in the HTML — `absent` | yes |
| `/` | no C0 character in the HTML — `absent` | yes |
| `/` | no layer word in the HTML — `absent` | yes |
| `/` | A22 #1's hostile text as its literal characters — `Write {{title}} or {{#if @member}}yes{{/if}} here` | yes |
| `/` | A22 #1's hostile text as its literal characters — `A path C:\{{x}}, a "quote", an 'apostrophe' and <b>angle bra` | yes |
| `/` | A22 #1's hostile text as its literal characters — `Close it: }} and }}} and {{{ and {{!-- too` | yes |
| `/` | `<html lang>` is the site's locale — `'en' (site 'en')` | yes |
| `/` | CONTROL — this run's theme (screen.css asset hash) — `HDV87ruwCtfavr-G` | yes |
| `/page/2/` | every placed section's root class, once each, in doc order — `['a1-1', 'a17-1'] (expected ['a1-1', 'a17-1'])` | yes |
| `/page/2/` | no `{{` in the HTML — `absent` | yes |
| `/page/2/` | no `}}` in the HTML — `absent` | yes |
| `/page/2/` | no `{{!--` in the HTML — `absent` | yes |
| `/page/2/` | no C0 character in the HTML — `absent` | yes |
| `/page/2/` | no layer word in the HTML — `absent` | yes |
| `/page/2/` | `<html lang>` is the site's locale — `'en' (site 'en')` | yes |
| `/page/2/` | CONTROL — this run's theme (screen.css asset hash) — `HDV87ruwCtfavr-G` | yes |
| `/probe-gated-post/` | every placed section's root class, once each, in doc order — `['a1-1', 'a24-1', 'a22-1'] (expected ['a1-1', 'a24-1', 'a22-` | yes |
| `/probe-gated-post/` | no `{{` in the HTML — `absent` | yes |
| `/probe-gated-post/` | no `}}` in the HTML — `absent` | yes |
| `/probe-gated-post/` | no `{{!--` in the HTML — `absent` | yes |
| `/probe-gated-post/` | no C0 character in the HTML — `absent` | yes |
| `/probe-gated-post/` | no layer word in the HTML — `absent` | yes |
| `/probe-gated-post/` | A22 #1's hostile text as its literal characters — `Write {{title}} or {{#if @member}}yes{{/if}} here` | yes |
| `/probe-gated-post/` | A22 #1's hostile text as its literal characters — `A path C:\{{x}}, a "quote", an 'apostrophe' and <b>angle bra` | yes |
| `/probe-gated-post/` | A22 #1's hostile text as its literal characters — `Close it: }} and }}} and {{{ and {{!-- too` | yes |
| `/probe-gated-post/` | `<html lang>` is the site's locale — `'en' (site 'en')` | yes |
| `/probe-gated-post/` | CONTROL — this run's theme (screen.css asset hash) — `HDV87ruwCtfavr-G` | yes |
| `/on-typography-and-restraint/` | every placed section's root class, once each, in doc order — `['a1-1', 'a24-1', 'a22-1'] (expected ['a1-1', 'a24-1', 'a22-` | yes |
| `/on-typography-and-restraint/` | no `{{` in the HTML — `absent` | yes |
| `/on-typography-and-restraint/` | no `}}` in the HTML — `absent` | yes |
| `/on-typography-and-restraint/` | no `{{!--` in the HTML — `absent` | yes |
| `/on-typography-and-restraint/` | no C0 character in the HTML — `absent` | yes |
| `/on-typography-and-restraint/` | no layer word in the HTML — `absent` | yes |
| `/on-typography-and-restraint/` | `<html lang>` is the site's locale — `'en' (site 'en')` | yes |
| `/on-typography-and-restraint/` | CONTROL — this run's theme (screen.css asset hash) — `HDV87ruwCtfavr-G` | yes |
| `/tag/craft/` | every placed section's root class, once each, in doc order — `['a1-1', 'a17-1'] (expected ['a1-1', 'a17-1'])` | yes |
| `/tag/craft/` | no `{{` in the HTML — `absent` | yes |
| `/tag/craft/` | no `}}` in the HTML — `absent` | yes |
| `/tag/craft/` | no `{{!--` in the HTML — `absent` | yes |
| `/tag/craft/` | no C0 character in the HTML — `absent` | yes |
| `/tag/craft/` | no layer word in the HTML — `absent` | yes |
| `/tag/craft/` | `<html lang>` is the site's locale — `'en' (site 'en')` | yes |
| `/tag/craft/` | CONTROL — this run's theme (screen.css asset hash) — `HDV87ruwCtfavr-G` | yes |
| `/tag/craft/page/2/` | every placed section's root class, once each, in doc order — `['a1-1', 'a17-1'] (expected ['a1-1', 'a17-1'])` | yes |
| `/tag/craft/page/2/` | no `{{` in the HTML — `absent` | yes |
| `/tag/craft/page/2/` | no `}}` in the HTML — `absent` | yes |
| `/tag/craft/page/2/` | no `{{!--` in the HTML — `absent` | yes |
| `/tag/craft/page/2/` | no C0 character in the HTML — `absent` | yes |
| `/tag/craft/page/2/` | no layer word in the HTML — `absent` | yes |
| `/tag/craft/page/2/` | `<html lang>` is the site's locale — `'en' (site 'en')` | yes |
| `/tag/craft/page/2/` | CONTROL — this run's theme (screen.css asset hash) — `HDV87ruwCtfavr-G` | yes |
| `/author/umang/` | every placed section's root class, once each, in doc order — `['a1-1'] (expected ['a1-1'])` | yes |
| `/author/umang/` | no `{{` in the HTML — `absent` | yes |
| `/author/umang/` | no `}}` in the HTML — `absent` | yes |
| `/author/umang/` | no `{{!--` in the HTML — `absent` | yes |
| `/author/umang/` | no C0 character in the HTML — `absent` | yes |
| `/author/umang/` | no layer word in the HTML — `absent` | yes |
| `/author/umang/` | `<html lang>` is the site's locale — `'en' (site 'en')` | yes |
| `/author/umang/` | CONTROL — this run's theme (screen.css asset hash) — `HDV87ruwCtfavr-G` | yes |
| `/author/umang/page/2/` | every placed section's root class, once each, in doc order — `['a1-1'] (expected ['a1-1'])` | yes |
| `/author/umang/page/2/` | no `{{` in the HTML — `absent` | yes |
| `/author/umang/page/2/` | no `}}` in the HTML — `absent` | yes |
| `/author/umang/page/2/` | no `{{!--` in the HTML — `absent` | yes |
| `/author/umang/page/2/` | no C0 character in the HTML — `absent` | yes |
| `/author/umang/page/2/` | no layer word in the HTML — `absent` | yes |
| `/author/umang/page/2/` | `<html lang>` is the site's locale — `'en' (site 'en')` | yes |
| `/author/umang/page/2/` | CONTROL — this run's theme (screen.css asset hash) — `HDV87ruwCtfavr-G` | yes |
| `theme inflozo-probe-theme-assembly` | GET themes/ returns the compiled package.json, marker included — `inflozo=True, keys ['name', 'description', 'version', 'engin` | yes |
| `/` | Home lists exactly posts_per_page A17 #1 cells — `8 cells (posts_per_page 8)` | yes |
| `/page/5/` | the last page answers 200 (33 posts over 8) — `HTTP 200` | yes |
| `/page/6/` | the page past the last answers 404 — `HTTP 404` | yes |
| `/content/images/size/w750/2026/10/inflozo-probe-rendition.png` | w750, a width only this theme declares, is served at its path — `HTTP 200 at /content/images/size/w750/2026/10/inflozo-probe-` | yes |
| `/content/images/size/w751/2026/10/inflozo-probe-rendition.png` | CONTROL — w751, a width no theme declares, is redirected to the original — `HTTP 200 at /content/images/2026/10/inflozo-probe-rendition.` | yes |
| `/` | cards.min.css's hash equals the site theme's: every card, as Ghost's own default gives it — `Jw0334E-A8vpuWdm (site theme Jw0334E-A8vpuWdm)` | yes |
| `/tag/craft/page/2/ /author/umang/page/2/` | CONTROL — every page 2 read answers 200 — `HTTP 200, 200` | yes |
| `/tag/craft/` | the tag's page 1, untouched, draws its Synthesis Default's A17 #1 at per-row three — `data-per-row='three'` | yes |
| `/tag/craft/page/2/` | the tag's page 2, designed, draws its own A17 #1 at per-row two — the {{#is "paged"}} split — `data-per-row='two'` | yes |
| `/author/umang/page/2/` | the author's page 2 (no visible feed) carries the noindex meta inside <head> — `present` | yes |
| `/author/umang/` | the author's page 1 carries no noindex meta — `absent` | yes |
| `/tag/craft/page/2/` | the tag's page 2 (a visible feed) carries no noindex meta — `absent` | yes |
| `/author/umang/page/2/` | Ghost's own canonical is the page's own URL, once — so the theme writes none — `['https://ghost6.inflozo.com/author/umang/page/2/']` | yes |
| `/677ca3f1598bda65-missing/` | a missing page answers 404 with Ghost's own error page and none of this theme's screen.css (no error.hbs) — `HTTP 404, error-content in it, screen.css absent` | yes |
| `/` | exactly one <main id="site-main">, the page's section roots inside it and the header's outside — `before ['a1-1'], inside ['a4-13', 'a17-1', 'a22-1'] (expecte` | yes |
| `/page/2/` | exactly one <main id="site-main">, the page's section roots inside it and the header's outside — `before ['a1-1'], inside ['a17-1'] (expected ['a1-1'], ['a17-` | yes |
| `/probe-gated-post/` | exactly one <main id="site-main">, the page's section roots inside it and the header's outside — `before ['a1-1'], inside ['a24-1', 'a22-1'] (expected ['a1-1'` | yes |
| `/on-typography-and-restraint/` | exactly one <main id="site-main">, the page's section roots inside it and the header's outside — `before ['a1-1'], inside ['a24-1', 'a22-1'] (expected ['a1-1'` | yes |
| `/tag/craft/` | exactly one <main id="site-main">, the page's section roots inside it and the header's outside — `before ['a1-1'], inside ['a17-1'] (expected ['a1-1'], ['a17-` | yes |
| `/tag/craft/page/2/` | exactly one <main id="site-main">, the page's section roots inside it and the header's outside — `before ['a1-1'], inside ['a17-1'] (expected ['a1-1'], ['a17-` | yes |
| `/author/umang/` | exactly one <main id="site-main">, the page's section roots inside it and the header's outside — `before ['a1-1'], inside [] (expected ['a1-1'], [])` | yes |
| `/author/umang/page/2/` | exactly one <main id="site-main">, the page's section roots inside it and the header's outside — `before ['a1-1'], inside [] (expected ['a1-1'], [])` | yes |
| `/` | <head> carries the compiled preloads, each as="font" type="font/woff2" crossorigin, each href verbatim the src of one @font-face rule in the page's own <style> — `2 preload(s), 6 src(s): fraunces-roman-latin.woff2, inter-ro` | yes |
| `/` | every font file the theme ships is a face the page names — `6 faced, 6 shipped` | yes |
| `/assets/fonts/677ca3f1598bda65.woff2` | CONTROL — a font the theme does not carry answers 404 — `HTTP 404` | yes |
| `/LICENSE-677ca3f1598bda65.txt` | CONTROL — a licence the theme does not carry answers 404 — `HTTP 404` | yes |
| `/assets/fonts/fraunces-roman-latin.woff2` | a font address answers 200 as font/woff2 with pool.json's sha256 — `HTTP 200, font/woff2, sha256 equal` | yes |
| `/assets/fonts/fraunces-roman-latin-ext.woff2` | a font address answers 200 as font/woff2 with pool.json's sha256 — `HTTP 200, font/woff2, sha256 equal` | yes |
| `/assets/fonts/inter-roman-latin.woff2` | a font address answers 200 as font/woff2 with pool.json's sha256 — `HTTP 200, font/woff2, sha256 equal` | yes |
| `/assets/fonts/inter-roman-latin-ext.woff2` | a font address answers 200 as font/woff2 with pool.json's sha256 — `HTTP 200, font/woff2, sha256 equal` | yes |
| `/assets/fonts/inter-italic-latin.woff2` | a font address answers 200 as font/woff2 with pool.json's sha256 — `HTTP 200, font/woff2, sha256 equal` | yes |
| `/assets/fonts/inter-italic-latin-ext.woff2` | a font address answers 200 as font/woff2 with pool.json's sha256 — `HTTP 200, font/woff2, sha256 equal` | yes |
| `/LICENSE-fraunces.txt` | the family's licence, as compiled — `HTTP 200, 4390 bytes` | yes |
| `/LICENSE-inter.txt` | the family's licence, as compiled — `HTTP 200, 4376 bytes` | yes |
| `/assets/css/screen.css` | the served screen.css equals the compiled one, byte for byte — `HTTP 200, 29239 bytes` | yes |
| `/assets/css/screen.css` | it carries both var(--gh-font-…) forms, the base rule and the hook's rules — `dc5d8b50` | yes |
| `/` | A4 #13's root carries the hook computed here, hookOf(sectionKey('home', …)) — `<section class="a4-13" data-card-side="right" data-show-tag=` | yes |
| `/` | CONTROL — A17 #1's root carries no hook — `<section class="a17-1" data-per-row="three" data-ratio="land` | yes |
| `/` | <head> carries the theme's script tag once, as Ghost renders MAIN_JS_TAG: <script defer src="/assets/js/main.js?v=…"></script> — `1 found ['/assets/js/main.js?v=y0yorz4xLOlBeS6Z']` | yes |
| `/assets/js/main.js` | main.js answers 200 with a JavaScript content type (as served) — `HTTP 200, 'application/javascript; charset=UTF-8'` | yes |
| `/assets/js/main.js` | its body is the compiled main.js, byte for byte — `7309 bytes served, 7309 compiled` | yes |
| `/assets/js/677ca3f1598bda65.js` | CONTROL — a script the theme does not carry answers 404 — `HTTP 404` | yes |
| `every 200 page` | each page read carries the tag once in its head — core loads on every page — `/: 1, /page/2/: 1, /probe-gated-post/: 1, /on-typography-and` | yes |
| `/probe-gated-post/` | CONTROL — the Content API says the gated post is not public — `visibility 'paid'` | yes |
| `/on-typography-and-restraint/` | CONTROL — the Content API says the newest public post is public — `visibility 'public'` | yes |
| `/probe-gated-post/` | exactly one <article>, its class Ghost's post_class computed from the Content API's record, the page's section roots inside it and the header's outside — `class 'post no-image post-access-paid' (expected 'post no-im` | yes |
| `/on-typography-and-restraint/` | exactly one <article>, its class Ghost's post_class computed from the Content API's record, the page's section roots inside it and the header's outside — `class 'post tag-craft tag-field-notes featured' (expected 'p` | yes |
| `/` | <body>'s class carries Ghost's template class (home-template) and never the bare class post — `home-template` | yes |
| `/page/2/` | <body>'s class carries Ghost's template class (paged) and never the bare class post — `paged` | yes |
| `/probe-gated-post/` | <body>'s class carries Ghost's template class (post-template) and never the bare class post — `post-template` | yes |
| `/on-typography-and-restraint/` | <body>'s class carries Ghost's template class (post-template) and never the bare class post — `post-template tag-craft tag-field-notes` | yes |
| `/tag/craft/` | <body>'s class carries Ghost's template class (tag-template tag-craft) and never the bare class post — `tag-template tag-craft` | yes |
| `/tag/craft/page/2/` | <body>'s class carries Ghost's template class (tag-template tag-craft paged) and never the bare class post — `tag-template tag-craft paged` | yes |
| `/author/umang/` | <body>'s class carries Ghost's template class (author-template author-umang) and never the bare class post — `author-template author-umang` | yes |
| `/author/umang/page/2/` | <body>'s class carries Ghost's template class (author-template author-umang paged) and never the bare class post — `author-template author-umang paged` | yes |
| `/` | <head> carries Ghost's generator meta once and Portal's portal.min.js script once — {{ghost_head}}'s — `generator 1, portal.min.js 1` | yes |
| `/page/2/` | <head> carries Ghost's generator meta once and Portal's portal.min.js script once — {{ghost_head}}'s — `generator 1, portal.min.js 1` | yes |
| `/probe-gated-post/` | <head> carries Ghost's generator meta once and Portal's portal.min.js script once — {{ghost_head}}'s — `generator 1, portal.min.js 1` | yes |
| `/on-typography-and-restraint/` | <head> carries Ghost's generator meta once and Portal's portal.min.js script once — {{ghost_head}}'s — `generator 1, portal.min.js 1` | yes |
| `/tag/craft/` | <head> carries Ghost's generator meta once and Portal's portal.min.js script once — {{ghost_head}}'s — `generator 1, portal.min.js 1` | yes |
| `/tag/craft/page/2/` | <head> carries Ghost's generator meta once and Portal's portal.min.js script once — {{ghost_head}}'s — `generator 1, portal.min.js 1` | yes |
| `/author/umang/` | <head> carries Ghost's generator meta once and Portal's portal.min.js script once — {{ghost_head}}'s — `generator 1, portal.min.js 1` | yes |
| `/author/umang/page/2/` | <head> carries Ghost's generator meta once and Portal's portal.min.js script once — {{ghost_head}}'s — `generator 1, portal.min.js 1` | yes |
| `/` | CONTROL — / carries at least one data-portal, so the Portal row reads something — `3 found` | yes |
| `/` | every data-portal on / names a page both majors' Portal opens (PORTAL_PAGE) — `3: signin, signup` | yes |
| `/content/images/size/w750/format/webp/2026/10/inflozo-probe-rendition.png` | the WebP rendition every srcset candidate asks for answers 200 as image/webp at its own path — `HTTP 200 at /content/images/size/w750/format/webp/2026/10/in` | yes |
| `/content/images/size/w751/format/webp/2026/10/inflozo-probe-rendition.png` | CONTROL — size/w751/format/webp/, a width no theme declares, is redirected to the original — `HTTP 200 at /content/images/2026/10/inflozo-probe-rendition.` | yes |
| `/` | A1 #1's More label prints nav.more — Ghost's answer for a key no shipped locale file holds (Story 7.12 ships en.json) — `'nav.more'` | yes |
| `/` | A4 #13's eyebrow reads exactly the typed words — gscan's four brace-free error words among them, written inert — `'Page677ca3f1598bda65 currency_symbol @site.lang @labs.membe` | yes |

### (b) The paywall mechanism — two hand-written probe themes, signed out

Both carry `partials/content-cta.hbs` with this run's marker and invoke `content-cta` nowhere. `inflozo-probe-paywall` invokes one other partial from `default.hbs`; `inflozo-probe-paywall-control` is the same theme with that line removed.

| Page | Row | Held |
|---|---|---|
| `/probe-gated-post/` | CONTROL — the Content API says the post is not public — `visibility 'paid'` | yes |
| `/probe-gated-post/ (inflozo-probe-paywall)` | CONTROL — the read is this theme's, signed out — `HTTP 200` | yes |
| `/probe-gated-post/ (inflozo-probe-paywall)` | one other partial invoked from default.hbs, no content-cta invocation: the theme's content-cta.hbs renders, Ghost's own does not — `marker rendered, gh-post-upgrade-cta absent` | yes |
| `/probe-gated-post/ (inflozo-probe-paywall-control)` | CONTROL — the read is this theme's, signed out — `HTTP 200` | yes |
| `/probe-gated-post/ (inflozo-probe-paywall-control)` | CONTROL — no partial invoked anywhere: Ghost's own gh-post-upgrade-cta renders, the theme's does not — `gh-post-upgrade-cta rendered, marker absent` | yes |

### (c) Ghost 6's own checker against the gate — three probe uploads, none activated

`inflozo-probe-gate-pilot` is the compiled pilot theme with no scaffold; `inflozo-probe-gate-fatal` adds `custom-probe-fatal.hbs` invoking `{{> "no-such-partial"}}`; `inflozo-probe-gate-cascade` adds `config.custom.probe_setting`, a two-option select whose `visibility` is `"true"`, read once in `default.hbs`. Each row compares T1's answer with `runGscan(files, 6)` and `gscanGate` on the same files. The Ghost 5 half is DW-326's; gscan 4.49.7 judged the same trees locally: `inflozo-probe-gate-pilot` blocked — theme_check_rule GS050-CSS-KGWF, theme_check_rule GS050-CSS-KGWW, page_switch_unused GS110-NO-MISSING-PAGE-BUILDER-USAGE; `inflozo-probe-gate-fatal` blocked — theme_check_rule GS005-TPL-ERR, theme_check_rule GS050-CSS-KGWF, theme_check_rule GS050-CSS-KGWW, page_switch_unused GS110-NO-MISSING-PAGE-BUILDER-USAGE; `inflozo-probe-gate-cascade` blocked — package_check_failed GS010-PJ-PARSE, theme_check_rule GS050-CSS-KGWF, theme_check_rule GS050-CSS-KGWW, page_switch_unused GS110-NO-MISSING-PAGE-BUILDER-USAGE.

| Page | Row | Held |
|---|---|---|
| `inflozo-probe-gate-pilot` | CONTROL — the active theme read back after the probe is the site's own: no probe was activated — `'casper' (before 'casper')` | yes |
| `inflozo-probe-gate-pilot` | T1 answers 200 and installs it: no result is fatal — `HTTP 200, 'inflozo-probe-gate-pilot'` | yes |
| `inflozo-probe-gate-pilot` | the errors on its theme record carry the same codes and fatal flags as runGscan(files, 6)'s — `T1 [('GS050-CSS-KGWF', False), ('GS050-CSS-KGWW', False)] · ` | yes |
| `inflozo-probe-gate-pilot` | its warnings: Ghost empties them in production (validate.js), so [] is that premise; any it returns match the gate's — `T1 [] · gate [('GS110-NO-MISSING-PAGE-BUILDER-USAGE', False)` | yes |
| `inflozo-probe-gate-pilot` | CONTROL — the gate's raw errors carry the two GS050 widths, so the comparison reads something — `[('GS050-CSS-KGWF', False), ('GS050-CSS-KGWW', False)]` | yes |
| `inflozo-probe-gate-fatal` | CONTROL — the active theme read back after the probe is the site's own: no probe was activated — `'casper' (before 'casper')` | yes |
| `inflozo-probe-gate-fatal` | CONTROL — the gate's raw errors carry GS005-TPL-ERR, fatal — `[('GS005-TPL-ERR', True), ('GS050-CSS-KGWF', False), ('GS050` | yes |
| `inflozo-probe-gate-fatal` | T1 answers 422 ThemeValidationError: a fatal result refuses the theme — `HTTP 422, 'ThemeValidationError'` | yes |
| `inflozo-probe-gate-fatal` | its errorDetails.errors carry the gate's codes and fatal flags — GS005-TPL-ERR fatal, with the two GS050s — `T1 [('GS005-TPL-ERR', True), ('GS050-CSS-KGWF', False), ('GS` | yes |
| `inflozo-probe-gate-fatal` | gscanGate's verdict is blocked — `['theme_check_rule GS005-TPL-ERR', 'theme_check_rule GS050-C` | yes |
| `inflozo-probe-gate-fatal` | GET themes/ lists no such theme after the 422 — `3 theme(s) listed` | yes |
| `inflozo-probe-gate-cascade` | CONTROL — the active theme read back after the probe is the site's own: no probe was activated — `'casper' (before 'casper')` | yes |
| `inflozo-probe-gate-cascade` | T1 answers 200 and installs it: no result is fatal — `HTTP 200, 'inflozo-probe-gate-cascade'` | yes |
| `inflozo-probe-gate-cascade` | the errors on its theme record carry the same codes and fatal flags as runGscan(files, 6)'s — `T1 [('GS010-PJ-AUT-EM-REQ', False), ('GS010-PJ-AUT-EM-VAL', ` | yes |
| `inflozo-probe-gate-cascade` | its warnings: Ghost empties them in production (validate.js), so [] is that premise; any it returns match the gate's — `T1 [] · gate [('GS010-PJ-CUST-THEME-SETTINGS-DESCRIPTION-LEN` | yes |
| `inflozo-probe-gate-cascade` | CONTROL — the gate's raw report carries GS010-PJ-PARSE and the cascade — `['GS010-PJ-AUT-EM-REQ', 'GS010-PJ-AUT-EM-VAL', 'GS010-PJ-CUS` | yes |
| `inflozo-probe-gate-cascade` | gscanGate returns one package_check_failed naming probe_setting, and no GS010-PJ-* finding — `Ghost's theme check can't read when theme setting “probe_set` | yes |
| `inflozo-probe-gate-cascade` | CONTROL — the active theme's custom settings read the same before and after — `10 setting(s)` | yes |

### What it means

- **A customer's words never trip Ghost's checker, and visitors read them as typed.** The four words gscan counts as errors with no brace at all were typed into A4 #13's eyebrow and `currency_symbol` into every layer name; the templates carried each with one character as its HTML code, the gate found nothing on either checker, and `/` read the eyebrow back exactly as typed.
- **Ghost 6's own checker answers as the gate says.** On the same files, the errors on T1's theme record — or, for the fatal probe, in its 422 `ThemeValidationError` — carried the codes and `fatal` flags `runGscan` gave; a fatal result refused the theme and left nothing installed, while non-fatal errors installed it. T1 returned no warnings, as Ghost empties them in production, so the page switch the gate warns on is never Ghost's to show. The cascade probe reported every `package.json` rule broken on T1, and the gate said it as one sentence naming `probe_setting`.
- **Each post's page sits in Ghost's article.** The gated post, signed out, and the newest public post (`/on-typography-and-restraint/`) each carried one `<article>` around the page's sections, with the header outside, and its class was Ghost's `post_class` exactly as computed from the Content API's record — ending ` post-access-…` on the gated post (`post no-image post-access-paid`) and with nothing after it on the public one. So a site owner's own CSS can style a members-only, featured or tagged post. Nothing in Ghost styles these classes itself.
- **Ghost's helpers sit where Ghost expects them.** Every page's `<body>` carried Ghost's template class and never the bare `post`, and every `<head>` carried Ghost's generator meta and Portal's script once each — `{{ghost_head}}`'s, since the theme writes neither.
- **Every `data-portal` on `/` opens a real Portal page** (3 read, each matching `PORTAL_PAGE`).
- **Pictures are offered as WebP.** The rendition every `srcset` candidate asks for was served at its own path as `image/webp`, while a width no theme declares was redirected to the original; `src` keeps the picture's own format.
- **Labels go through `{{t}}`, and the language file is still to come.** A1 #1's More label printed `nav.more`, Ghost's answer for a key no shipped locale file holds; Story 7.12 ships `en.json` and its run turns it to "More". No visitor sees this: nothing deploys before Story 7.18.
- **The theme's script reaches the page as built.** `/`'s head carried `main.js`'s tag once, `defer`, in the form `{{asset}}` resolves to, and its address answered with a JavaScript type and the compiled bytes — so `core` loads on every page without holding it up.
- **The theme carries its own fonts, and Ghost serves them as built.** Each font address in the page's own `<style>` answered `font/woff2` with the bytes `pool.json` records, and each preload `href` was, verbatim, one face's `src` — one `{{asset}}` address, so the preload is the fetch. No visitor's browser asks a font host.
- **The licences travel with the fonts**, served at the root as compiled.
- **`screen.css` is served as compiled**, byte for byte: AD-18's two Ghost font variables (so a font picked in Ghost Admin wins, and GS051 is answered with no scaffold), the canvas's base, and A4 #13's dark rules on the hook its root carries — the key the editor hashes for Home's page 1.
- **Every standard template ships.** An untouched Tag page compiled from its Synthesis Default and rendered its feed; a designed Tag page 2 rendered its own design inside `{{#is "paged"}}` while page 1 kept the default; an Author page whose one feed is hidden rendered its layout alone.
- **FR-H2's guard is Ghost's to read.** The author's page 2 carried `noindex` in its `<head>` and its page 1 did not; the tag's page 2, which has a feed, carried none. Ghost's own canonical on that page 2 is the page's own URL, so a theme canonical "to page 1" would have been a second, contradicting one.
- **`<main id="site-main">` wraps the page alone**, once on every page, with the header outside it — Story 9.1's skip link lands there.
- **A missing `error.hbs` is Ghost's own error page**, served with a 404 and none of the theme's styles (Question 1, until Epic 10 brings an error design).
- **The paywall partial wins whenever a template invokes any partial**, with no explicit `{{> "content-cta"}}`; with no partial invoked, Ghost's own call to action shows. §15b's library rule is corrected (its dated note).
- **Stories 7.1's and 7.2's rows still hold** on the larger tree: user text inert, comments shipped to no visitor, `package.json` read whole, and its `cards.min.css` hash equals the site theme's, whose `card_assets` is `true`.
- **What this does NOT say.** The scaffold is the later stories' (7.13, 10.79), nothing here deployed through Inflozo's own path (Story 7.18), no paywall was compiled (no paywall design exists until Story 10.107), and Ghost 5's half is DW-326's, at Story 15.7 (R-238: T3 retired). No `cards.js` was uploaded: the pilots design no card, so a real Ghost first serves it with Story 7.13's first designed card; that excluding a card drops Ghost's own script is read in source (Story 7.5's Facts 1), not on a page. What `main.js` does in a browser is `core.test.mjs`'s and §42's, not a page read here. Ghost's post labels sit on each post's own page only, never on a card in a list (Story 7.6's Question 1, ruled option 1), so no list was read for them; gscan's deprecation rules are the local gate's, not a page read. Two shapes the compiler writes were not rendered here (Story 7.3's review, 2026-10-08): the compiled `page.hbs` (the stand-in was uploaded; Story 10.79's run renders the compiler's own), and the guard's comma list — the pilots guard `author` alone, so `{{#is "index, tag, author"}}` and the `index` and `tag` contexts rest on `helpers/is.js` (split on `,`, OR) read in source, not on a page read. Story 7.4's dark rule was read as served, never drawn: which mode a visitor sees is the token block's, held in Chromium by the keyboard gate (`mode.spec.mjs`), and the strip's soundness is CI's (`cssFailures`), not a page read.

## 77. The emitted-theme quality gate — axe-core on Ghost's own pages agreeing with `qualityGate`, a planted probe named by both, and Ghost's Casper and Source as its negative control, beside the gscan gate, a customer's words inert to gscan and the pilots compiled with Ghost's article, WebP `srcset`s, `main.js`, Paper's fonts, their licences, a section's dark hook, every standard template and the paywall mechanism, rendered by Ghost, T1 · 2026-10-09

**Command.** `python3 tools/probe/record-theme-assembly.py` — three theme uploads (the compiled pilots, then two hand-written paywall probes), each activated, the previous theme restored and the probe theme deleted in a `finally` that encloses the upload (DW-332), both read back; Story 7.8's quality probe (the pilots plus a planted heading skip and a nameless link), activated, then restored and deleted the same way; Story 7.7's three probe uploads (the compiled pilots unscaffolded, a fatal probe, a cascade probe), none activated, each deleted in a `finally` that encloses its upload and the active theme read back after each; the one `w750` rendition and the one `w750` WebP rendition Ghost saves the first time it is asked for each; no content, no setting and no key written. The picture is `/content/images/2026/10/inflozo-probe-rendition.png`. T1 only (R-238); the Ghost 5 half is DW-326's, at Story 15.7. §70 to §76 are Stories 7.1's to 7.7's records; this re-runs their rows beside Story 7.8's. Ghost 6.58.0's npm tarball (`https://registry.npmjs.org/ghost/-/ghost-6.58.0.tgz`) is read, never installed, for Casper and Source.

**Why.** Story 7.3's compiler resolves every standard template through `designate`, `synthesize` and `pageTwoStack`, writes an archive's designed page 2 inside `{{#is "paged"}}`, wraps `{{{body}}}` in `<main id="site-main">`, puts FR-H2's `noindex` guard in `default.hbs`'s head, and leaves out an untouched `error.hbs` the library cannot fill (Question 1, ruled option 1). It writes a designed paywall as `partials/content-cta.hbs` with no explicit `{{> "content-cta"}}`, on the strength of a source reading that corrects §15b. Story 7.4's ships the pairing's pool woff2 files in `assets/fonts/`, preloads the two roman faces and writes their `@font-face` rules in `default.hbs`'s head through one `{{asset}}` address each, puts each family's licence at the root, and writes `screen.css` as the token block — AD-18's two `--gh-font-*` variables, then A4 #13's dark override on its hook — the canvas's base, and each design's sheet stripped to what its placed roots reach. Story 7.5's writes `assets/js/main.js` — `core` and each declared module with a file, `core` alone on the pilots, whose `nav-drawer` and `member-form` have no file yet and ship at rest — behind one `defer` tag in `default.hbs`'s head after the stylesheet, and `README.md`'s Scripts section. Story 7.6's wraps the sections of every template whose matrix row opens `{{#post}}` in `POST_ARTICLE` — `<article class="{{post_class}}{{#unless access}} post-access-{{visibility}}{{/unless}}">` — asks Ghost for WebP in every `srcset` candidate (`format="webp"`), and ships no `locales/` (Story 7.12's), so Ghost prints each `{{t}}` key. Story 7.7's gate, `gscanGate` (`@inflozo/theme-compiler/gate`), runs each Ghost major's own pinned gscan over a compiled theme and maps it through one table (AD-24); the runtime's escaper and the boundary comment write gscan's brace-free trigger words inert (AD-36), so the page word carried the four error words after its nonce and the layer word `currency_symbol`. `check-snapshots` holds the tree in CI; this is a real Ghost reading it. Gate — the product's own, `gscanGate` (gscan reads `.js` too, so `main.js` is checked; §74 and §75 said otherwise, and carry a dated correction), with the scaffold (`cards.css`, Story 7.13's two widths alone — AD-18's lines left it, so `screen.css` answers GS051; the stand-in `page.hbs`, Story 10.79's, for GS110): Ghost 5 via gscan 4.49.7 at `v5` — 0 errors / 0 warnings · Ghost 6 via gscan 6.4.2 at `v6` — 0 errors / 0 warnings.

**The tree uploaded** (27 files): `author.hbs`, `default.hbs`, `home.hbs`, `index.hbs`, `post.hbs`, `tag.hbs`, `assets/css/screen.css`, `assets/js/main.js`, `README.md`, `package.json`, 6 font files — `assets/fonts/fraunces-roman-latin-ext.woff2`, `assets/fonts/fraunces-roman-latin.woff2`, `assets/fonts/inter-italic-latin-ext.woff2`, `assets/fonts/inter-italic-latin.woff2`, `assets/fonts/inter-roman-latin-ext.woff2`, `assets/fonts/inter-roman-latin.woff2` — the licences `LICENSE-fraunces.txt`, `LICENSE-inter.txt`, and 7 partials — `partials/post-card.hbs`, `partials/sections/default/header-layerfbb5308d5603335c-currency-symbol.hbs`, `partials/sections/home/latest-post-layerfbb5308d5603335c-currency-symbol.hbs`, `partials/sections/post/post-header-layerfbb5308d5603335c-currency-symbol.hbs`, `partials/sections/shared/newsletter-p-idleakleakpsitetitle-layerfbb5308d5603335c-curr.hbs`, `partials/sections/shared/post-grid-layerfbb5308d5603335c-currency-symbol.hbs`, `partials/sections/tag/post-grid-layerfbb5308d5603335c-currency-symbol.hbs` — compiled; then the scaffold, `assets/css/cards.css` and `page.hbs`. `package.json` was handed `inflozo-probe-theme-assembly` · `1.0.0` · "The five pilots, compiled" and `posts_per_page` 8 (T1 publishes 33 posts; the tag `craft` 9 and the author `umang` 12, each the busiest of its kind).

**The controls, each of which voids the run:** the layer word is in the uploaded templates and the hostile layer name in the uploaded `home.hbs`, so their absence from the pages is the comments' doing; the `noindex` meta is in the uploaded `default.hbs` and no `error.hbs` was uploaded; every page read was this run's theme (`/` by its page word, the others by the same `screen.css` asset hash); every page 2 read answered 200; under the site's own theme (`casper`), its `package` carries no marker and no 750 width, and `w750` was redirected to the original; after activation, `w751` was redirected to the original; a font and a licence the theme does not carry answered 404, so each 200 read was the file's own; A17 #1's root carried no hook, so A4 #13's is the override's doing; `main.js` and its tag were in the uploaded tree, and a script the theme does not carry answered 404, so the 200 read at the tag's address was `main.js`'s own; the uploaded `post.hbs` carried the article and every uploaded `srcset` candidate asked for WebP, no uploaded file wrote a generator meta or named `portal.min.js`, and no `locales/` was uploaded; the Content API said the gated post is not public and the other post is; `/` carried at least one `data-portal`; and `size/w751/format/webp/` was redirected to the original. For the paywall: the Content API says the post is not public, each read carried its own theme's marker, and the control theme rendered Ghost's own call to action. Story 7.7's: the uploaded templates carried each typed word's inert form and none raw, and the local gate gave the scaffolded tree an empty verdict on both checkers; for the three probes, the active theme read back after each was the site's own, the gate's raw report carried what each probe plants (the two `GS050`s, `GS005-TPL-ERR` fatal, `GS010-PJ-PARSE` with the cascade), and the active theme's custom settings read the same before and after the cascade probe. Every one held.

### (a) The compiled pilots — T1 `ghost6.inflozo.com` (6.58.0), locale `en`

| Page | Row | Held |
|---|---|---|
| `theme casper` | CONTROL — the site theme's package carries no marker — `keys ['name', 'description', 'demo', 'version', 'engines', '` | yes |
| `theme casper` | CONTROL — the site theme declares no 750 width — `widths [30, 100, 300, 600, 1000, 2000]` | yes |
| `/content/images/size/w750/2026/10/inflozo-probe-rendition.png` | CONTROL — under the site theme, w750 is redirected to the original — `HTTP 200 at /content/images/2026/10/inflozo-probe-rendition.` | yes |
| `/` | CONTROL — under the site theme, ghost_head links cards.min.css — `card_assets True, ?v=Jw0334E-A8vpuWdm` | yes |
| `/` | the page word (in A4 #13's eyebrow on Home) is on the page — `Pagefbb5308d5603335c` | yes |
| `/` | every placed section's root class, once each, in doc order — `['a1-1', 'a4-13', 'a17-1', 'a22-1'] (expected ['a1-1', 'a4-1` | yes |
| `/` | no `{{` in the HTML — `absent` | yes |
| `/` | no `}}` in the HTML — `absent` | yes |
| `/` | no `{{!--` in the HTML — `absent` | yes |
| `/` | no C0 character in the HTML — `absent` | yes |
| `/` | no layer word in the HTML — `absent` | yes |
| `/` | A22 #1's hostile text as its literal characters — `Write {{title}} or {{#if @member}}yes{{/if}} here` | yes |
| `/` | A22 #1's hostile text as its literal characters — `A path C:\{{x}}, a "quote", an 'apostrophe' and <b>angle bra` | yes |
| `/` | A22 #1's hostile text as its literal characters — `Close it: }} and }}} and {{{ and {{!-- too` | yes |
| `/` | `<html lang>` is the site's locale — `'en' (site 'en')` | yes |
| `/` | CONTROL — this run's theme (screen.css asset hash) — `HDV87ruwCtfavr-G` | yes |
| `/page/2/` | every placed section's root class, once each, in doc order — `['a1-1', 'a17-1'] (expected ['a1-1', 'a17-1'])` | yes |
| `/page/2/` | no `{{` in the HTML — `absent` | yes |
| `/page/2/` | no `}}` in the HTML — `absent` | yes |
| `/page/2/` | no `{{!--` in the HTML — `absent` | yes |
| `/page/2/` | no C0 character in the HTML — `absent` | yes |
| `/page/2/` | no layer word in the HTML — `absent` | yes |
| `/page/2/` | `<html lang>` is the site's locale — `'en' (site 'en')` | yes |
| `/page/2/` | CONTROL — this run's theme (screen.css asset hash) — `HDV87ruwCtfavr-G` | yes |
| `/probe-gated-post/` | every placed section's root class, once each, in doc order — `['a1-1', 'a24-1', 'a22-1'] (expected ['a1-1', 'a24-1', 'a22-` | yes |
| `/probe-gated-post/` | no `{{` in the HTML — `absent` | yes |
| `/probe-gated-post/` | no `}}` in the HTML — `absent` | yes |
| `/probe-gated-post/` | no `{{!--` in the HTML — `absent` | yes |
| `/probe-gated-post/` | no C0 character in the HTML — `absent` | yes |
| `/probe-gated-post/` | no layer word in the HTML — `absent` | yes |
| `/probe-gated-post/` | A22 #1's hostile text as its literal characters — `Write {{title}} or {{#if @member}}yes{{/if}} here` | yes |
| `/probe-gated-post/` | A22 #1's hostile text as its literal characters — `A path C:\{{x}}, a "quote", an 'apostrophe' and <b>angle bra` | yes |
| `/probe-gated-post/` | A22 #1's hostile text as its literal characters — `Close it: }} and }}} and {{{ and {{!-- too` | yes |
| `/probe-gated-post/` | `<html lang>` is the site's locale — `'en' (site 'en')` | yes |
| `/probe-gated-post/` | CONTROL — this run's theme (screen.css asset hash) — `HDV87ruwCtfavr-G` | yes |
| `/on-typography-and-restraint/` | every placed section's root class, once each, in doc order — `['a1-1', 'a24-1', 'a22-1'] (expected ['a1-1', 'a24-1', 'a22-` | yes |
| `/on-typography-and-restraint/` | no `{{` in the HTML — `absent` | yes |
| `/on-typography-and-restraint/` | no `}}` in the HTML — `absent` | yes |
| `/on-typography-and-restraint/` | no `{{!--` in the HTML — `absent` | yes |
| `/on-typography-and-restraint/` | no C0 character in the HTML — `absent` | yes |
| `/on-typography-and-restraint/` | no layer word in the HTML — `absent` | yes |
| `/on-typography-and-restraint/` | `<html lang>` is the site's locale — `'en' (site 'en')` | yes |
| `/on-typography-and-restraint/` | CONTROL — this run's theme (screen.css asset hash) — `HDV87ruwCtfavr-G` | yes |
| `/tag/craft/` | every placed section's root class, once each, in doc order — `['a1-1', 'a17-1'] (expected ['a1-1', 'a17-1'])` | yes |
| `/tag/craft/` | no `{{` in the HTML — `absent` | yes |
| `/tag/craft/` | no `}}` in the HTML — `absent` | yes |
| `/tag/craft/` | no `{{!--` in the HTML — `absent` | yes |
| `/tag/craft/` | no C0 character in the HTML — `absent` | yes |
| `/tag/craft/` | no layer word in the HTML — `absent` | yes |
| `/tag/craft/` | `<html lang>` is the site's locale — `'en' (site 'en')` | yes |
| `/tag/craft/` | CONTROL — this run's theme (screen.css asset hash) — `HDV87ruwCtfavr-G` | yes |
| `/tag/craft/page/2/` | every placed section's root class, once each, in doc order — `['a1-1', 'a17-1'] (expected ['a1-1', 'a17-1'])` | yes |
| `/tag/craft/page/2/` | no `{{` in the HTML — `absent` | yes |
| `/tag/craft/page/2/` | no `}}` in the HTML — `absent` | yes |
| `/tag/craft/page/2/` | no `{{!--` in the HTML — `absent` | yes |
| `/tag/craft/page/2/` | no C0 character in the HTML — `absent` | yes |
| `/tag/craft/page/2/` | no layer word in the HTML — `absent` | yes |
| `/tag/craft/page/2/` | `<html lang>` is the site's locale — `'en' (site 'en')` | yes |
| `/tag/craft/page/2/` | CONTROL — this run's theme (screen.css asset hash) — `HDV87ruwCtfavr-G` | yes |
| `/author/umang/` | every placed section's root class, once each, in doc order — `['a1-1'] (expected ['a1-1'])` | yes |
| `/author/umang/` | no `{{` in the HTML — `absent` | yes |
| `/author/umang/` | no `}}` in the HTML — `absent` | yes |
| `/author/umang/` | no `{{!--` in the HTML — `absent` | yes |
| `/author/umang/` | no C0 character in the HTML — `absent` | yes |
| `/author/umang/` | no layer word in the HTML — `absent` | yes |
| `/author/umang/` | `<html lang>` is the site's locale — `'en' (site 'en')` | yes |
| `/author/umang/` | CONTROL — this run's theme (screen.css asset hash) — `HDV87ruwCtfavr-G` | yes |
| `/author/umang/page/2/` | every placed section's root class, once each, in doc order — `['a1-1'] (expected ['a1-1'])` | yes |
| `/author/umang/page/2/` | no `{{` in the HTML — `absent` | yes |
| `/author/umang/page/2/` | no `}}` in the HTML — `absent` | yes |
| `/author/umang/page/2/` | no `{{!--` in the HTML — `absent` | yes |
| `/author/umang/page/2/` | no C0 character in the HTML — `absent` | yes |
| `/author/umang/page/2/` | no layer word in the HTML — `absent` | yes |
| `/author/umang/page/2/` | `<html lang>` is the site's locale — `'en' (site 'en')` | yes |
| `/author/umang/page/2/` | CONTROL — this run's theme (screen.css asset hash) — `HDV87ruwCtfavr-G` | yes |
| `theme inflozo-probe-theme-assembly` | GET themes/ returns the compiled package.json, marker included — `inflozo=True, keys ['name', 'description', 'version', 'engin` | yes |
| `/` | Home lists exactly posts_per_page A17 #1 cells — `8 cells (posts_per_page 8)` | yes |
| `/page/5/` | the last page answers 200 (33 posts over 8) — `HTTP 200` | yes |
| `/page/6/` | the page past the last answers 404 — `HTTP 404` | yes |
| `/content/images/size/w750/2026/10/inflozo-probe-rendition.png` | w750, a width only this theme declares, is served at its path — `HTTP 200 at /content/images/size/w750/2026/10/inflozo-probe-` | yes |
| `/content/images/size/w751/2026/10/inflozo-probe-rendition.png` | CONTROL — w751, a width no theme declares, is redirected to the original — `HTTP 200 at /content/images/2026/10/inflozo-probe-rendition.` | yes |
| `/` | cards.min.css's hash equals the site theme's: every card, as Ghost's own default gives it — `Jw0334E-A8vpuWdm (site theme Jw0334E-A8vpuWdm)` | yes |
| `/tag/craft/page/2/ /author/umang/page/2/` | CONTROL — every page 2 read answers 200 — `HTTP 200, 200` | yes |
| `/tag/craft/` | the tag's page 1, untouched, draws its Synthesis Default's A17 #1 at per-row three — `data-per-row='three'` | yes |
| `/tag/craft/page/2/` | the tag's page 2, designed, draws its own A17 #1 at per-row two — the {{#is "paged"}} split — `data-per-row='two'` | yes |
| `/author/umang/page/2/` | the author's page 2 (no visible feed) carries the noindex meta inside <head> — `present` | yes |
| `/author/umang/` | the author's page 1 carries no noindex meta — `absent` | yes |
| `/tag/craft/page/2/` | the tag's page 2 (a visible feed) carries no noindex meta — `absent` | yes |
| `/author/umang/page/2/` | Ghost's own canonical is the page's own URL, once — so the theme writes none — `['https://ghost6.inflozo.com/author/umang/page/2/']` | yes |
| `/fbb5308d5603335c-missing/` | a missing page answers 404 with Ghost's own error page and none of this theme's screen.css (no error.hbs) — `HTTP 404, error-content in it, screen.css absent` | yes |
| `/` | exactly one <main id="site-main">, the page's section roots inside it and the header's outside — `before ['a1-1'], inside ['a4-13', 'a17-1', 'a22-1'] (expecte` | yes |
| `/page/2/` | exactly one <main id="site-main">, the page's section roots inside it and the header's outside — `before ['a1-1'], inside ['a17-1'] (expected ['a1-1'], ['a17-` | yes |
| `/probe-gated-post/` | exactly one <main id="site-main">, the page's section roots inside it and the header's outside — `before ['a1-1'], inside ['a24-1', 'a22-1'] (expected ['a1-1'` | yes |
| `/on-typography-and-restraint/` | exactly one <main id="site-main">, the page's section roots inside it and the header's outside — `before ['a1-1'], inside ['a24-1', 'a22-1'] (expected ['a1-1'` | yes |
| `/tag/craft/` | exactly one <main id="site-main">, the page's section roots inside it and the header's outside — `before ['a1-1'], inside ['a17-1'] (expected ['a1-1'], ['a17-` | yes |
| `/tag/craft/page/2/` | exactly one <main id="site-main">, the page's section roots inside it and the header's outside — `before ['a1-1'], inside ['a17-1'] (expected ['a1-1'], ['a17-` | yes |
| `/author/umang/` | exactly one <main id="site-main">, the page's section roots inside it and the header's outside — `before ['a1-1'], inside [] (expected ['a1-1'], [])` | yes |
| `/author/umang/page/2/` | exactly one <main id="site-main">, the page's section roots inside it and the header's outside — `before ['a1-1'], inside [] (expected ['a1-1'], [])` | yes |
| `/` | <head> carries the compiled preloads, each as="font" type="font/woff2" crossorigin, each href verbatim the src of one @font-face rule in the page's own <style> — `2 preload(s), 6 src(s): fraunces-roman-latin.woff2, inter-ro` | yes |
| `/` | every font file the theme ships is a face the page names — `6 faced, 6 shipped` | yes |
| `/assets/fonts/fbb5308d5603335c.woff2` | CONTROL — a font the theme does not carry answers 404 — `HTTP 404` | yes |
| `/LICENSE-fbb5308d5603335c.txt` | CONTROL — a licence the theme does not carry answers 404 — `HTTP 404` | yes |
| `/assets/fonts/fraunces-roman-latin.woff2` | a font address answers 200 as font/woff2 with pool.json's sha256 — `HTTP 200, font/woff2, sha256 equal` | yes |
| `/assets/fonts/fraunces-roman-latin-ext.woff2` | a font address answers 200 as font/woff2 with pool.json's sha256 — `HTTP 200, font/woff2, sha256 equal` | yes |
| `/assets/fonts/inter-roman-latin.woff2` | a font address answers 200 as font/woff2 with pool.json's sha256 — `HTTP 200, font/woff2, sha256 equal` | yes |
| `/assets/fonts/inter-roman-latin-ext.woff2` | a font address answers 200 as font/woff2 with pool.json's sha256 — `HTTP 200, font/woff2, sha256 equal` | yes |
| `/assets/fonts/inter-italic-latin.woff2` | a font address answers 200 as font/woff2 with pool.json's sha256 — `HTTP 200, font/woff2, sha256 equal` | yes |
| `/assets/fonts/inter-italic-latin-ext.woff2` | a font address answers 200 as font/woff2 with pool.json's sha256 — `HTTP 200, font/woff2, sha256 equal` | yes |
| `/LICENSE-fraunces.txt` | the family's licence, as compiled — `HTTP 200, 4390 bytes` | yes |
| `/LICENSE-inter.txt` | the family's licence, as compiled — `HTTP 200, 4376 bytes` | yes |
| `/assets/css/screen.css` | the served screen.css equals the compiled one, byte for byte — `HTTP 200, 29239 bytes` | yes |
| `/assets/css/screen.css` | it carries both var(--gh-font-…) forms, the base rule and the hook's rules — `dc5d8b50` | yes |
| `/` | A4 #13's root carries the hook computed here, hookOf(sectionKey('home', …)) — `<section class="a4-13" data-card-side="right" data-show-tag=` | yes |
| `/` | CONTROL — A17 #1's root carries no hook — `<section class="a17-1" data-per-row="three" data-ratio="land` | yes |
| `/` | <head> carries the theme's script tag once, as Ghost renders MAIN_JS_TAG: <script defer src="/assets/js/main.js?v=…"></script> — `1 found ['/assets/js/main.js?v=y0yorz4xLOlBeS6Z']` | yes |
| `/assets/js/main.js` | main.js answers 200 with a JavaScript content type (as served) — `HTTP 200, 'application/javascript; charset=UTF-8'` | yes |
| `/assets/js/main.js` | its body is the compiled main.js, byte for byte — `7309 bytes served, 7309 compiled` | yes |
| `/assets/js/fbb5308d5603335c.js` | CONTROL — a script the theme does not carry answers 404 — `HTTP 404` | yes |
| `every 200 page` | each page read carries the tag once in its head — core loads on every page — `/: 1, /page/2/: 1, /probe-gated-post/: 1, /on-typography-and` | yes |
| `/probe-gated-post/` | CONTROL — the Content API says the gated post is not public — `visibility 'paid'` | yes |
| `/on-typography-and-restraint/` | CONTROL — the Content API says the newest public post is public — `visibility 'public'` | yes |
| `/probe-gated-post/` | exactly one <article>, its class Ghost's post_class computed from the Content API's record, the page's section roots inside it and the header's outside — `class 'post no-image post-access-paid' (expected 'post no-im` | yes |
| `/on-typography-and-restraint/` | exactly one <article>, its class Ghost's post_class computed from the Content API's record, the page's section roots inside it and the header's outside — `class 'post tag-craft tag-field-notes featured' (expected 'p` | yes |
| `/` | <body>'s class carries Ghost's template class (home-template) and never the bare class post — `home-template` | yes |
| `/page/2/` | <body>'s class carries Ghost's template class (paged) and never the bare class post — `paged` | yes |
| `/probe-gated-post/` | <body>'s class carries Ghost's template class (post-template) and never the bare class post — `post-template` | yes |
| `/on-typography-and-restraint/` | <body>'s class carries Ghost's template class (post-template) and never the bare class post — `post-template tag-craft tag-field-notes` | yes |
| `/tag/craft/` | <body>'s class carries Ghost's template class (tag-template tag-craft) and never the bare class post — `tag-template tag-craft` | yes |
| `/tag/craft/page/2/` | <body>'s class carries Ghost's template class (tag-template tag-craft paged) and never the bare class post — `tag-template tag-craft paged` | yes |
| `/author/umang/` | <body>'s class carries Ghost's template class (author-template author-umang) and never the bare class post — `author-template author-umang` | yes |
| `/author/umang/page/2/` | <body>'s class carries Ghost's template class (author-template author-umang paged) and never the bare class post — `author-template author-umang paged` | yes |
| `/` | <head> carries Ghost's generator meta once and Portal's portal.min.js script once — {{ghost_head}}'s — `generator 1, portal.min.js 1` | yes |
| `/page/2/` | <head> carries Ghost's generator meta once and Portal's portal.min.js script once — {{ghost_head}}'s — `generator 1, portal.min.js 1` | yes |
| `/probe-gated-post/` | <head> carries Ghost's generator meta once and Portal's portal.min.js script once — {{ghost_head}}'s — `generator 1, portal.min.js 1` | yes |
| `/on-typography-and-restraint/` | <head> carries Ghost's generator meta once and Portal's portal.min.js script once — {{ghost_head}}'s — `generator 1, portal.min.js 1` | yes |
| `/tag/craft/` | <head> carries Ghost's generator meta once and Portal's portal.min.js script once — {{ghost_head}}'s — `generator 1, portal.min.js 1` | yes |
| `/tag/craft/page/2/` | <head> carries Ghost's generator meta once and Portal's portal.min.js script once — {{ghost_head}}'s — `generator 1, portal.min.js 1` | yes |
| `/author/umang/` | <head> carries Ghost's generator meta once and Portal's portal.min.js script once — {{ghost_head}}'s — `generator 1, portal.min.js 1` | yes |
| `/author/umang/page/2/` | <head> carries Ghost's generator meta once and Portal's portal.min.js script once — {{ghost_head}}'s — `generator 1, portal.min.js 1` | yes |
| `/` | CONTROL — / carries at least one data-portal, so the Portal row reads something — `3 found` | yes |
| `/` | every data-portal on / names a page both majors' Portal opens (PORTAL_PAGE) — `3: signin, signup` | yes |
| `/content/images/size/w750/format/webp/2026/10/inflozo-probe-rendition.png` | the WebP rendition every srcset candidate asks for answers 200 as image/webp at its own path — `HTTP 200 at /content/images/size/w750/format/webp/2026/10/in` | yes |
| `/content/images/size/w751/format/webp/2026/10/inflozo-probe-rendition.png` | CONTROL — size/w751/format/webp/, a width no theme declares, is redirected to the original — `HTTP 200 at /content/images/2026/10/inflozo-probe-rendition.` | yes |
| `/` | A1 #1's More label prints nav.more — Ghost's answer for a key no shipped locale file holds (Story 7.12 ships en.json) — `'nav.more'` | yes |
| `/` | A4 #13's eyebrow reads exactly the typed words — gscan's four brace-free error words among them, written inert — `'Pagefbb5308d5603335c currency_symbol @site.lang @labs.membe` | yes |

### (b) The paywall mechanism — two hand-written probe themes, signed out

Both carry `partials/content-cta.hbs` with this run's marker and invoke `content-cta` nowhere. `inflozo-probe-paywall` invokes one other partial from `default.hbs`; `inflozo-probe-paywall-control` is the same theme with that line removed.

| Page | Row | Held |
|---|---|---|
| `/probe-gated-post/` | CONTROL — the Content API says the post is not public — `visibility 'paid'` | yes |
| `/probe-gated-post/ (inflozo-probe-paywall)` | CONTROL — the read is this theme's, signed out — `HTTP 200` | yes |
| `/probe-gated-post/ (inflozo-probe-paywall)` | one other partial invoked from default.hbs, no content-cta invocation: the theme's content-cta.hbs renders, Ghost's own does not — `marker rendered, gh-post-upgrade-cta absent` | yes |
| `/probe-gated-post/ (inflozo-probe-paywall-control)` | CONTROL — the read is this theme's, signed out — `HTTP 200` | yes |
| `/probe-gated-post/ (inflozo-probe-paywall-control)` | CONTROL — no partial invoked anywhere: Ghost's own gh-post-upgrade-cta renders, the theme's does not — `gh-post-upgrade-cta rendered, marker absent` | yes |

### (c) Ghost 6's own checker against the gate — three probe uploads, none activated

`inflozo-probe-gate-pilot` is the compiled pilot theme with no scaffold; `inflozo-probe-gate-fatal` adds `custom-probe-fatal.hbs` invoking `{{> "no-such-partial"}}`; `inflozo-probe-gate-cascade` adds `config.custom.probe_setting`, a two-option select whose `visibility` is `"true"`, read once in `default.hbs`. Each row compares T1's answer with `runGscan(files, 6)` and `gscanGate` on the same files. The Ghost 5 half is DW-326's; gscan 4.49.7 judged the same trees locally: `inflozo-probe-gate-pilot` blocked — theme_check_rule GS050-CSS-KGWF, theme_check_rule GS050-CSS-KGWW, page_switch_unused GS110-NO-MISSING-PAGE-BUILDER-USAGE; `inflozo-probe-gate-fatal` blocked — theme_check_rule GS005-TPL-ERR, theme_check_rule GS050-CSS-KGWF, theme_check_rule GS050-CSS-KGWW, page_switch_unused GS110-NO-MISSING-PAGE-BUILDER-USAGE; `inflozo-probe-gate-cascade` blocked — package_check_failed GS010-PJ-PARSE, theme_check_rule GS050-CSS-KGWF, theme_check_rule GS050-CSS-KGWW, page_switch_unused GS110-NO-MISSING-PAGE-BUILDER-USAGE.

| Page | Row | Held |
|---|---|---|
| `inflozo-probe-gate-pilot` | CONTROL — the active theme read back after the probe is the site's own: no probe was activated — `'casper' (before 'casper')` | yes |
| `inflozo-probe-gate-pilot` | T1 answers 200 and installs it: no result is fatal — `HTTP 200, 'inflozo-probe-gate-pilot'` | yes |
| `inflozo-probe-gate-pilot` | the errors on its theme record carry the same codes and fatal flags as runGscan(files, 6)'s — `T1 [('GS050-CSS-KGWF', False), ('GS050-CSS-KGWW', False)] · ` | yes |
| `inflozo-probe-gate-pilot` | its warnings: Ghost empties them in production (validate.js), so [] is that premise; any it returns match the gate's — `T1 [] · gate [('GS110-NO-MISSING-PAGE-BUILDER-USAGE', False)` | yes |
| `inflozo-probe-gate-pilot` | CONTROL — the gate's raw errors carry the two GS050 widths, so the comparison reads something — `[('GS050-CSS-KGWF', False), ('GS050-CSS-KGWW', False)]` | yes |
| `inflozo-probe-gate-fatal` | CONTROL — the active theme read back after the probe is the site's own: no probe was activated — `'casper' (before 'casper')` | yes |
| `inflozo-probe-gate-fatal` | CONTROL — the gate's raw errors carry GS005-TPL-ERR, fatal — `[('GS005-TPL-ERR', True), ('GS050-CSS-KGWF', False), ('GS050` | yes |
| `inflozo-probe-gate-fatal` | T1 answers 422 ThemeValidationError: a fatal result refuses the theme — `HTTP 422, 'ThemeValidationError'` | yes |
| `inflozo-probe-gate-fatal` | its errorDetails.errors carry the gate's codes and fatal flags — GS005-TPL-ERR fatal, with the two GS050s — `T1 [('GS005-TPL-ERR', True), ('GS050-CSS-KGWF', False), ('GS` | yes |
| `inflozo-probe-gate-fatal` | gscanGate's verdict is blocked — `['theme_check_rule GS005-TPL-ERR', 'theme_check_rule GS050-C` | yes |
| `inflozo-probe-gate-fatal` | GET themes/ lists no such theme after the 422 — `3 theme(s) listed` | yes |
| `inflozo-probe-gate-cascade` | CONTROL — the active theme read back after the probe is the site's own: no probe was activated — `'casper' (before 'casper')` | yes |
| `inflozo-probe-gate-cascade` | T1 answers 200 and installs it: no result is fatal — `HTTP 200, 'inflozo-probe-gate-cascade'` | yes |
| `inflozo-probe-gate-cascade` | the errors on its theme record carry the same codes and fatal flags as runGscan(files, 6)'s — `T1 [('GS010-PJ-AUT-EM-REQ', False), ('GS010-PJ-AUT-EM-VAL', ` | yes |
| `inflozo-probe-gate-cascade` | its warnings: Ghost empties them in production (validate.js), so [] is that premise; any it returns match the gate's — `T1 [] · gate [('GS010-PJ-CUST-THEME-SETTINGS-DESCRIPTION-LEN` | yes |
| `inflozo-probe-gate-cascade` | CONTROL — the gate's raw report carries GS010-PJ-PARSE and the cascade — `['GS010-PJ-AUT-EM-REQ', 'GS010-PJ-AUT-EM-VAL', 'GS010-PJ-CUS` | yes |
| `inflozo-probe-gate-cascade` | gscanGate returns one package_check_failed naming probe_setting, and no GS010-PJ-* finding — `Ghost's theme check can't read when theme setting “probe_set` | yes |
| `inflozo-probe-gate-cascade` | CONTROL — the active theme's custom settings read the same before and after — `10 setting(s)` | yes |

### (d) The quality gate against Ghost's own pages — the pilots as T1 renders them

axe-core, the version `QUALITY_RULES` follows, runs `QUALITY_RULES`' own axe ids in jsdom over `/`, `/page/2/`, a post, the busiest tag and the busiest author, as Ghost served them under the compiled theme; each page's heading levels are compared with `readPages`' alternatives for its template, consecutive repeats collapsed (a repeat's body, which the gate reads once, renders once per post).

| Page | Row | Held |
|---|---|---|
| `local` | CONTROL — the gate gave the uploaded tree an empty verdict before anything uploaded — `no finding` | yes |
| `local` | CONTROL — axe-core 4.12.1 runs QUALITY_RULES' own axe ids — `nested-interactive, html-has-lang, meta-viewport, image-alt,` | yes |
| `/` | axe-core reports no violation of QUALITY_RULES' axe ids on Ghost's rendered page (home.hbs), as the gate's empty verdict says — `none` | yes |
| `/` | its heading levels are one of the gate's alternatives for home.hbs (consecutive repeats collapsed) — `h1 h2 h3 h2 · gate ['h1 h2 h3 h2']` | yes |
| `/page/2/` | axe-core reports no violation of QUALITY_RULES' axe ids on Ghost's rendered page (index.hbs), as the gate's empty verdict says — `none` | yes |
| `/page/2/` | its heading levels are one of the gate's alternatives for index.hbs (consecutive repeats collapsed) — `h2 h3 · gate ['h2 h3']` | yes |
| `/probe-gated-post/` | axe-core reports no violation of QUALITY_RULES' axe ids on Ghost's rendered page (post.hbs), as the gate's empty verdict says — `none` | yes |
| `/probe-gated-post/` | its heading levels are one of the gate's alternatives for post.hbs (consecutive repeats collapsed) — `h1 h2 · gate ['h1 h2']` | yes |
| `/tag/craft/` | axe-core reports no violation of QUALITY_RULES' axe ids on Ghost's rendered page (tag.hbs), as the gate's empty verdict says — `none` | yes |
| `/tag/craft/` | its heading levels are one of the gate's alternatives for tag.hbs (consecutive repeats collapsed) — `h2 h3 · gate ['h2 h3']` | yes |
| `/author/umang/` | axe-core reports no violation of QUALITY_RULES' axe ids on Ghost's rendered page (author.hbs), as the gate's empty verdict says — `none` | yes |
| `/author/umang/` | its heading levels are one of the gate's alternatives for author.hbs (consecutive repeats collapsed) — `none · gate ['']` | yes |

### (e) The probe — `inflozo-probe-quality`: the pilots, plus an `<h4>` and an `<a href="#"></a>` after A24 #1's `<h1>` in `post.hbs`

| Page | Row | Held |
|---|---|---|
| `local` | the gate reports exactly heading_skip and name_missing for post.hbs on the probe tree — `warning heading_skip post.hbs,post.hbs; warning name_missing` | yes |
| `inflozo-probe-quality` | CONTROL — the active theme read back after the probe is the site's own — `'casper' (before 'casper')` | yes |
| `/probe-gated-post/` | CONTROL — the read is the probe's own: its planted heading carries this run's nonce — `HTTP 200` | yes |
| `/probe-gated-post/` | axe-core reports exactly heading-order and link-name on Ghost's rendered probe post — `heading-order, link-name` | yes |

### (f) The negative control — Ghost 6.58.0's own Casper and Source, through `tools/quality-gate.mjs`

Paper's pack and an empty library (a theme Inflozo did not compile has none, so the required set is `REQUIRED_TEMPLATES`). Every finding is shown at its line in the theme's own source. Their stylesheets, through the root `stylelint.config.mjs` (FR-G8's floor), warned: casper 5.12.1 (`assets/built/screen.css`) `inflozo/motion-gated` ×2, `inflozo/prefix-pairs` ×1, `max-nesting-depth` ×1, `plugin/use-baseline` ×6, `property-disallowed-list` ×25, `selector-pseudo-element-disallowed-list` ×8; source 1.7.1 (`assets/built/screen.css`) `inflozo/motion-gated` ×2, `inflozo/prefix-pairs` ×2, `plugin/use-baseline` ×1, `property-disallowed-list` ×19, `selector-pseudo-element-disallowed-list` ×5 — recorded, never gated: Ghost's themes are not held to Inflozo's floor.

| Page | Row | Held |
|---|---|---|
| `casper 5.12.1` | CONTROL — gscan 6.4.2 at v6, its own Ghost's checker, passes it 0/0 — `0/0` | yes |
| `casper 5.12.1` | it fails at least one rule of the quality gate — `6 finding(s)` | yes |
| `casper 5.12.1` | error build_leftover (build-leftover) is real: its line in the theme's own source — `partials/icons/loader.hbs:1: <svg version="1.1" id="loader-1` | yes |
| `casper 5.12.1` | error build_leftover (build-leftover) is real: its line in the theme's own source — `partials/icons/rss.hbs:1: <svg xmlns="http://www.w3.org/2000` | yes |
| `casper 5.12.1` | error language_missing (html-has-lang) is real: its line in the theme's own source — `error.hbs:16: <html>` | yes |
| `casper 5.12.1` | warning heading_skip (heading-order) is real: its line in the theme's own source — `error.hbs:54: <h3>{{t "Theme errors"}}</h3>` | yes |
| `casper 5.12.1` | warning heading_skip (heading-order) is real: its line in the theme's own source — `post.hbs:50: <h4 class="author-name">{{authors}}</h4>` | yes |
| `casper 5.12.1` | warning name_missing (link-name) is real: its line in the theme's own source — `author.hbs:54: <a class="author-profile-social-link" href="{` | yes |
| `source 1.7.1` | CONTROL — gscan 6.4.2 at v6, its own Ghost's checker, passes it 0/0 — `0/0` | yes |
| `source 1.7.1` | it fails at least one rule of the quality gate — `8 finding(s)` | yes |
| `source 1.7.1` | error build_leftover (build-leftover) is real: its line in the theme's own source — `partials/icons/checkmark.hbs:1: <svg class="checkmark" xmlns` | yes |
| `source 1.7.1` | error build_leftover (build-leftover) is real: its line in the theme's own source — `partials/icons/fire.hbs:1: <svg width="16" height="17" viewB` | yes |
| `source 1.7.1` | error build_leftover (build-leftover) is real: its line in the theme's own source — `partials/icons/rss.hbs:1: <svg xmlns="http://www.w3.org/2000` | yes |
| `source 1.7.1` | error markup_invalid (duplicate-id) is real: its line in the theme's own source — `partials/icons/lock.hbs:1: <svg xmlns="http://www.w3.org/200` | yes |
| `source 1.7.1` | error markup_invalid (one-main) is real: its line in the theme's own source — `partials/components/post-list.hbs:18: <main class="gh-main">` | yes |
| `source 1.7.1` | warning heading_skip (heading-order) is real: its line in the theme's own source — `post.hbs:35: <h4 class="gh-article-author-name">{{authors}}<` | yes |
| `source 1.7.1` | warning name_missing (link-name) is real: its line in the theme's own source — `author.hbs:23: <a class="gh-author-social-link" href="{{soci` | yes |
| `source 1.7.1` | warning name_missing (link-name) is real: its line in the theme's own source — `post.hbs:30: <a href="{{url}}">{{> "icons/avatar"}}</a>` | yes |

### What it means

- **The quality gate reads a theme as Ghost renders it.** On the five pages read, axe-core found nothing the gate's empty verdict did not already say, and every page's heading levels were one of the gate's alternatives for its template. With a heading skip and a nameless link planted, axe-core on Ghost's own page and the gate on the files named exactly those two.
- **Ghost's own themes pass gscan and fail this gate.** Casper and Source score 0/0 on their own Ghost's checker, and each fails at least one quality rule — every finding shown at its line in their source. That is the gap FR-J17 exists for: gscan certifies a Ghost theme, not a good one.
- **A customer's words never trip Ghost's checker, and visitors read them as typed.** The four words gscan counts as errors with no brace at all were typed into A4 #13's eyebrow and `currency_symbol` into every layer name; the templates carried each with one character as its HTML code, the gate found nothing on either checker, and `/` read the eyebrow back exactly as typed.
- **Ghost 6's own checker answers as the gate says.** On the same files, the errors on T1's theme record — or, for the fatal probe, in its 422 `ThemeValidationError` — carried the codes and `fatal` flags `runGscan` gave; a fatal result refused the theme and left nothing installed, while non-fatal errors installed it. T1 returned no warnings, as Ghost empties them in production, so the page switch the gate warns on is never Ghost's to show. The cascade probe reported every `package.json` rule broken on T1, and the gate said it as one sentence naming `probe_setting`.
- **Each post's page sits in Ghost's article.** The gated post, signed out, and the newest public post (`/on-typography-and-restraint/`) each carried one `<article>` around the page's sections, with the header outside, and its class was Ghost's `post_class` exactly as computed from the Content API's record — ending ` post-access-…` on the gated post (`post no-image post-access-paid`) and with nothing after it on the public one. So a site owner's own CSS can style a members-only, featured or tagged post. Nothing in Ghost styles these classes itself.
- **Ghost's helpers sit where Ghost expects them.** Every page's `<body>` carried Ghost's template class and never the bare `post`, and every `<head>` carried Ghost's generator meta and Portal's script once each — `{{ghost_head}}`'s, since the theme writes neither.
- **Every `data-portal` on `/` opens a real Portal page** (3 read, each matching `PORTAL_PAGE`).
- **Pictures are offered as WebP.** The rendition every `srcset` candidate asks for was served at its own path as `image/webp`, while a width no theme declares was redirected to the original; `src` keeps the picture's own format.
- **Labels go through `{{t}}`, and the language file is still to come.** A1 #1's More label printed `nav.more`, Ghost's answer for a key no shipped locale file holds; Story 7.12 ships `en.json` and its run turns it to "More". No visitor sees this: nothing deploys before Story 7.18.
- **The theme's script reaches the page as built.** `/`'s head carried `main.js`'s tag once, `defer`, in the form `{{asset}}` resolves to, and its address answered with a JavaScript type and the compiled bytes — so `core` loads on every page without holding it up.
- **The theme carries its own fonts, and Ghost serves them as built.** Each font address in the page's own `<style>` answered `font/woff2` with the bytes `pool.json` records, and each preload `href` was, verbatim, one face's `src` — one `{{asset}}` address, so the preload is the fetch. No visitor's browser asks a font host.
- **The licences travel with the fonts**, served at the root as compiled.
- **`screen.css` is served as compiled**, byte for byte: AD-18's two Ghost font variables (so a font picked in Ghost Admin wins, and GS051 is answered with no scaffold), the canvas's base, and A4 #13's dark rules on the hook its root carries — the key the editor hashes for Home's page 1.
- **Every standard template ships.** An untouched Tag page compiled from its Synthesis Default and rendered its feed; a designed Tag page 2 rendered its own design inside `{{#is "paged"}}` while page 1 kept the default; an Author page whose one feed is hidden rendered its layout alone.
- **FR-H2's guard is Ghost's to read.** The author's page 2 carried `noindex` in its `<head>` and its page 1 did not; the tag's page 2, which has a feed, carried none. Ghost's own canonical on that page 2 is the page's own URL, so a theme canonical "to page 1" would have been a second, contradicting one.
- **`<main id="site-main">` wraps the page alone**, once on every page, with the header outside it — Story 9.1's skip link lands there.
- **A missing `error.hbs` is Ghost's own error page**, served with a 404 and none of the theme's styles (Question 1, until Epic 10 brings an error design).
- **The paywall partial wins whenever a template invokes any partial**, with no explicit `{{> "content-cta"}}`; with no partial invoked, Ghost's own call to action shows. §15b's library rule is corrected (its dated note).
- **Stories 7.1's and 7.2's rows still hold** on the larger tree: user text inert, comments shipped to no visitor, `package.json` read whole, and its `cards.min.css` hash equals the site theme's, whose `card_assets` is `true`.
- **What this does NOT say.** The scaffold is the later stories' (7.13, 10.79), nothing here deployed through Inflozo's own path (Story 7.18), no paywall was compiled (no paywall design exists until Story 10.107), and Ghost 5's half is DW-326's, at Story 15.7 (R-238: T3 retired). No `cards.js` was uploaded: the pilots design no card, so a real Ghost first serves it with Story 7.13's first designed card; that excluding a card drops Ghost's own script is read in source (Story 7.5's Facts 1), not on a page. What `main.js` does in a browser is `core.test.mjs`'s and §42's, not a page read here. Ghost's post labels sit on each post's own page only, never on a card in a list (Story 7.6's Question 1, ruled option 1), so no list was read for them; gscan's deprecation rules are the local gate's, not a page read. Two shapes the compiler writes were not rendered here (Story 7.3's review, 2026-10-08): the compiled `page.hbs` (the stand-in was uploaded; Story 10.79's run renders the compiler's own), and the guard's comma list — the pilots guard `author` alone, so `{{#is "index, tag, author"}}` and the `index` and `tag` contexts rest on `helpers/is.js` (split on `,`, OR) read in source, not on a page read. Story 7.4's dark rule was read as served, never drawn: which mode a visitor sees is the token block's, held in Chromium by the keyboard gate (`mode.spec.mjs`), and the strip's soundness is CI's (`cssFailures`), not a page read.

## 78. Promoted settings in Ghost's own Design panel — every kind at the canvas's start, a change per kind reaching the page, a hidden setting drawing its start, Ghost keeping a value across a new start and forgetting a dropped key — beside the emitted-theme quality gate: axe-core on Ghost's own pages agreeing with `qualityGate`, a planted probe named by both, and Ghost's Casper and Source as its negative control, beside the gscan gate, a customer's words inert to gscan and the pilots compiled with Ghost's article, WebP `srcset`s, `main.js`, Paper's fonts, their licences, a section's dark hook, every standard template and the paywall mechanism, rendered by Ghost, T1 · 2026-10-10

**Command.** `python3 tools/probe/record-theme-assembly.py` — three theme uploads (the compiled pilots, then two hand-written paywall probes), each activated, the previous theme restored and the probe theme deleted in a `finally` that encloses the upload (DW-332), both read back; Story 7.8's quality probe (the pilots plus a planted heading skip and a nameless link), activated, then restored and deleted the same way; Story 7.7's three probe uploads (the compiled pilots unscaffolded, a fatal probe, a cascade probe), none activated, each deleted in a `finally` that encloses its upload and the active theme read back after each; Story 7.10's probe theme (`inflozo-probe-custom-settings`), uploaded and activated for each tree it deploys — the bare theme, `start`, `restarted`, `without_sub`, `start` again and the bare theme to clear it — its own `custom_theme_settings` written through Ghost's API and cleared by activating it with nothing declared, then restored and deleted the same way; the one `w750` rendition and the one `w750` WebP rendition Ghost saves the first time it is asked for each; no content, no site setting and no key written. The picture is `/content/images/2026/10/inflozo-probe-rendition.png`. T1 only (R-238); the Ghost 5 half is DW-326's, at Story 15.7. §70 to §77 are Stories 7.1's to 7.8's records; this re-runs their rows beside Story 7.10's. Ghost 6.58.0's npm tarball (`https://registry.npmjs.org/ghost/-/ghost-6.58.0.tgz`) is read, never installed, for Casper and Source.

**Why.** Story 7.3's compiler resolves every standard template through `designate`, `synthesize` and `pageTwoStack`, writes an archive's designed page 2 inside `{{#is "paged"}}`, wraps `{{{body}}}` in `<main id="site-main">`, puts FR-H2's `noindex` guard in `default.hbs`'s head, and leaves out an untouched `error.hbs` the library cannot fill (Question 1, ruled option 1). It writes a designed paywall as `partials/content-cta.hbs` with no explicit `{{> "content-cta"}}`, on the strength of a source reading that corrects §15b. Story 7.4's ships the pairing's pool woff2 files in `assets/fonts/`, preloads the two roman faces and writes their `@font-face` rules in `default.hbs`'s head through one `{{asset}}` address each, puts each family's licence at the root, and writes `screen.css` as the token block — AD-18's two `--gh-font-*` variables, then A4 #13's dark override on its hook — the canvas's base, and each design's sheet stripped to what its placed roots reach. Story 7.5's writes `assets/js/main.js` — `core` and each declared module with a file, `core` alone on the pilots, whose `nav-drawer` and `member-form` have no file yet and ship at rest — behind one `defer` tag in `default.hbs`'s head after the stylesheet, and `README.md`'s Scripts section. Story 7.6's wraps the sections of every template whose matrix row opens `{{#post}}` in `POST_ARTICLE` — `<article class="{{post_class}}{{#unless access}} post-access-{{visibility}}{{/unless}}">` — asks Ghost for WebP in every `srcset` candidate (`format="webp"`), and ships no `locales/` (Story 7.12's), so Ghost prints each `{{t}}` key. Story 7.7's gate, `gscanGate` (`@inflozo/theme-compiler/gate`), runs each Ghost major's own pinned gscan over a compiled theme and maps it through one table (AD-24); the runtime's escaper and the boundary comment write gscan's brace-free trigger words inert (AD-36), so the page word carried the four error words after its nonce and the layer word `currency_symbol`. `check-snapshots` holds the tree in CI; this is a real Ghost reading it. Gate — the product's own, `gscanGate` (gscan reads `.js` too, so `main.js` is checked; §74 and §75 said otherwise, and carry a dated correction), with the scaffold (`cards.css`, Story 7.13's two widths alone — AD-18's lines left it, so `screen.css` answers GS051; the stand-in `page.hbs`, Story 10.79's, for GS110): Ghost 5 via gscan 4.49.7 at `v5` — 0 errors / 0 warnings · Ghost 6 via gscan 6.4.2 at `v6` — 0 errors / 0 warnings.

**The tree uploaded** (27 files): `author.hbs`, `default.hbs`, `home.hbs`, `index.hbs`, `post.hbs`, `tag.hbs`, `assets/css/screen.css`, `assets/js/main.js`, `README.md`, `package.json`, 6 font files — `assets/fonts/fraunces-roman-latin-ext.woff2`, `assets/fonts/fraunces-roman-latin.woff2`, `assets/fonts/inter-italic-latin-ext.woff2`, `assets/fonts/inter-italic-latin.woff2`, `assets/fonts/inter-roman-latin-ext.woff2`, `assets/fonts/inter-roman-latin.woff2` — the licences `LICENSE-fraunces.txt`, `LICENSE-inter.txt`, and 7 partials — `partials/post-card.hbs`, `partials/sections/default/header-layere6fb0c78b9271665-currency-symbol.hbs`, `partials/sections/home/latest-post-layere6fb0c78b9271665-currency-symbol.hbs`, `partials/sections/post/post-header-layere6fb0c78b9271665-currency-symbol.hbs`, `partials/sections/shared/newsletter-p-idleakleakpsitetitle-layere6fb0c78b9271665-curr.hbs`, `partials/sections/shared/post-grid-layere6fb0c78b9271665-currency-symbol.hbs`, `partials/sections/tag/post-grid-layere6fb0c78b9271665-currency-symbol.hbs` — compiled; then the scaffold, `assets/css/cards.css` and `page.hbs`. `package.json` was handed `inflozo-probe-theme-assembly` · `1.0.0` · "The five pilots, compiled" and `posts_per_page` 8 (T1 publishes 33 posts; the tag `craft` 9 and the author `umang` 12, each the busiest of its kind).

**The controls, each of which voids the run:** the layer word is in the uploaded templates and the hostile layer name in the uploaded `home.hbs`, so their absence from the pages is the comments' doing; the `noindex` meta is in the uploaded `default.hbs` and no `error.hbs` was uploaded; every page read was this run's theme (`/` by its page word, the others by the same `screen.css` asset hash); every page 2 read answered 200; under the site's own theme (`casper`), its `package` carries no marker and no 750 width, and `w750` was redirected to the original; after activation, `w751` was redirected to the original; a font and a licence the theme does not carry answered 404, so each 200 read was the file's own; A17 #1's root carried no hook, so A4 #13's is the override's doing; `main.js` and its tag were in the uploaded tree, and a script the theme does not carry answered 404, so the 200 read at the tag's address was `main.js`'s own; the uploaded `post.hbs` carried the article and every uploaded `srcset` candidate asked for WebP, no uploaded file wrote a generator meta or named `portal.min.js`, and no `locales/` was uploaded; the Content API said the gated post is not public and the other post is; `/` carried at least one `data-portal`; and `size/w751/format/webp/` was redirected to the original. For the paywall: the Content API says the post is not public, each read carried its own theme's marker, and the control theme rendered Ghost's own call to action. Story 7.7's: the uploaded templates carried each typed word's inert form and none raw, and the local gate gave the scaffolded tree an empty verdict on both checkers; for the three probes, the active theme read back after each was the site's own, the gate's raw report carried what each probe plants (the two `GS050`s, `GS005-TPL-ERR` fatal, `GS010-PJ-PARSE` with the cascade), and the active theme's custom settings read the same before and after the cascade probe. Every one held.

### (a) The compiled pilots — T1 `ghost6.inflozo.com` (6.58.0), locale `en`

| Page | Row | Held |
|---|---|---|
| `theme casper` | CONTROL — the site theme's package carries no marker — `keys ['name', 'description', 'demo', 'version', 'engines', '` | yes |
| `theme casper` | CONTROL — the site theme declares no 750 width — `widths [30, 100, 300, 600, 1000, 2000]` | yes |
| `/content/images/size/w750/2026/10/inflozo-probe-rendition.png` | CONTROL — under the site theme, w750 is redirected to the original — `HTTP 200 at /content/images/2026/10/inflozo-probe-rendition.` | yes |
| `/` | CONTROL — under the site theme, ghost_head links cards.min.css — `card_assets True, ?v=Jw0334E-A8vpuWdm` | yes |
| `/` | the page word (in A4 #13's eyebrow on Home) is on the page — `Pagee6fb0c78b9271665` | yes |
| `/` | every placed section's root class, once each, in doc order — `['a1-1', 'a4-13', 'a17-1', 'a22-1'] (expected ['a1-1', 'a4-1` | yes |
| `/` | no `{{` in the HTML — `absent` | yes |
| `/` | no `}}` in the HTML — `absent` | yes |
| `/` | no `{{!--` in the HTML — `absent` | yes |
| `/` | no C0 character in the HTML — `absent` | yes |
| `/` | no layer word in the HTML — `absent` | yes |
| `/` | A22 #1's hostile text as its literal characters — `Write {{title}} or {{#if @member}}yes{{/if}} here` | yes |
| `/` | A22 #1's hostile text as its literal characters — `A path C:\{{x}}, a "quote", an 'apostrophe' and <b>angle bra` | yes |
| `/` | A22 #1's hostile text as its literal characters — `Close it: }} and }}} and {{{ and {{!-- too` | yes |
| `/` | `<html lang>` is the site's locale — `'en' (site 'en')` | yes |
| `/` | CONTROL — this run's theme (screen.css asset hash) — `HDV87ruwCtfavr-G` | yes |
| `/page/2/` | every placed section's root class, once each, in doc order — `['a1-1', 'a17-1'] (expected ['a1-1', 'a17-1'])` | yes |
| `/page/2/` | no `{{` in the HTML — `absent` | yes |
| `/page/2/` | no `}}` in the HTML — `absent` | yes |
| `/page/2/` | no `{{!--` in the HTML — `absent` | yes |
| `/page/2/` | no C0 character in the HTML — `absent` | yes |
| `/page/2/` | no layer word in the HTML — `absent` | yes |
| `/page/2/` | `<html lang>` is the site's locale — `'en' (site 'en')` | yes |
| `/page/2/` | CONTROL — this run's theme (screen.css asset hash) — `HDV87ruwCtfavr-G` | yes |
| `/probe-gated-post/` | every placed section's root class, once each, in doc order — `['a1-1', 'a24-1', 'a22-1'] (expected ['a1-1', 'a24-1', 'a22-` | yes |
| `/probe-gated-post/` | no `{{` in the HTML — `absent` | yes |
| `/probe-gated-post/` | no `}}` in the HTML — `absent` | yes |
| `/probe-gated-post/` | no `{{!--` in the HTML — `absent` | yes |
| `/probe-gated-post/` | no C0 character in the HTML — `absent` | yes |
| `/probe-gated-post/` | no layer word in the HTML — `absent` | yes |
| `/probe-gated-post/` | A22 #1's hostile text as its literal characters — `Write {{title}} or {{#if @member}}yes{{/if}} here` | yes |
| `/probe-gated-post/` | A22 #1's hostile text as its literal characters — `A path C:\{{x}}, a "quote", an 'apostrophe' and <b>angle bra` | yes |
| `/probe-gated-post/` | A22 #1's hostile text as its literal characters — `Close it: }} and }}} and {{{ and {{!-- too` | yes |
| `/probe-gated-post/` | `<html lang>` is the site's locale — `'en' (site 'en')` | yes |
| `/probe-gated-post/` | CONTROL — this run's theme (screen.css asset hash) — `HDV87ruwCtfavr-G` | yes |
| `/on-typography-and-restraint/` | every placed section's root class, once each, in doc order — `['a1-1', 'a24-1', 'a22-1'] (expected ['a1-1', 'a24-1', 'a22-` | yes |
| `/on-typography-and-restraint/` | no `{{` in the HTML — `absent` | yes |
| `/on-typography-and-restraint/` | no `}}` in the HTML — `absent` | yes |
| `/on-typography-and-restraint/` | no `{{!--` in the HTML — `absent` | yes |
| `/on-typography-and-restraint/` | no C0 character in the HTML — `absent` | yes |
| `/on-typography-and-restraint/` | no layer word in the HTML — `absent` | yes |
| `/on-typography-and-restraint/` | `<html lang>` is the site's locale — `'en' (site 'en')` | yes |
| `/on-typography-and-restraint/` | CONTROL — this run's theme (screen.css asset hash) — `HDV87ruwCtfavr-G` | yes |
| `/tag/craft/` | every placed section's root class, once each, in doc order — `['a1-1', 'a17-1'] (expected ['a1-1', 'a17-1'])` | yes |
| `/tag/craft/` | no `{{` in the HTML — `absent` | yes |
| `/tag/craft/` | no `}}` in the HTML — `absent` | yes |
| `/tag/craft/` | no `{{!--` in the HTML — `absent` | yes |
| `/tag/craft/` | no C0 character in the HTML — `absent` | yes |
| `/tag/craft/` | no layer word in the HTML — `absent` | yes |
| `/tag/craft/` | `<html lang>` is the site's locale — `'en' (site 'en')` | yes |
| `/tag/craft/` | CONTROL — this run's theme (screen.css asset hash) — `HDV87ruwCtfavr-G` | yes |
| `/tag/craft/page/2/` | every placed section's root class, once each, in doc order — `['a1-1', 'a17-1'] (expected ['a1-1', 'a17-1'])` | yes |
| `/tag/craft/page/2/` | no `{{` in the HTML — `absent` | yes |
| `/tag/craft/page/2/` | no `}}` in the HTML — `absent` | yes |
| `/tag/craft/page/2/` | no `{{!--` in the HTML — `absent` | yes |
| `/tag/craft/page/2/` | no C0 character in the HTML — `absent` | yes |
| `/tag/craft/page/2/` | no layer word in the HTML — `absent` | yes |
| `/tag/craft/page/2/` | `<html lang>` is the site's locale — `'en' (site 'en')` | yes |
| `/tag/craft/page/2/` | CONTROL — this run's theme (screen.css asset hash) — `HDV87ruwCtfavr-G` | yes |
| `/author/umang/` | every placed section's root class, once each, in doc order — `['a1-1'] (expected ['a1-1'])` | yes |
| `/author/umang/` | no `{{` in the HTML — `absent` | yes |
| `/author/umang/` | no `}}` in the HTML — `absent` | yes |
| `/author/umang/` | no `{{!--` in the HTML — `absent` | yes |
| `/author/umang/` | no C0 character in the HTML — `absent` | yes |
| `/author/umang/` | no layer word in the HTML — `absent` | yes |
| `/author/umang/` | `<html lang>` is the site's locale — `'en' (site 'en')` | yes |
| `/author/umang/` | CONTROL — this run's theme (screen.css asset hash) — `HDV87ruwCtfavr-G` | yes |
| `/author/umang/page/2/` | every placed section's root class, once each, in doc order — `['a1-1'] (expected ['a1-1'])` | yes |
| `/author/umang/page/2/` | no `{{` in the HTML — `absent` | yes |
| `/author/umang/page/2/` | no `}}` in the HTML — `absent` | yes |
| `/author/umang/page/2/` | no `{{!--` in the HTML — `absent` | yes |
| `/author/umang/page/2/` | no C0 character in the HTML — `absent` | yes |
| `/author/umang/page/2/` | no layer word in the HTML — `absent` | yes |
| `/author/umang/page/2/` | `<html lang>` is the site's locale — `'en' (site 'en')` | yes |
| `/author/umang/page/2/` | CONTROL — this run's theme (screen.css asset hash) — `HDV87ruwCtfavr-G` | yes |
| `theme inflozo-probe-theme-assembly` | GET themes/ returns the compiled package.json, marker included — `inflozo=True, keys ['name', 'description', 'version', 'engin` | yes |
| `/` | Home lists exactly posts_per_page A17 #1 cells — `8 cells (posts_per_page 8)` | yes |
| `/page/5/` | the last page answers 200 (33 posts over 8) — `HTTP 200` | yes |
| `/page/6/` | the page past the last answers 404 — `HTTP 404` | yes |
| `/content/images/size/w750/2026/10/inflozo-probe-rendition.png` | w750, a width only this theme declares, is served at its path — `HTTP 200 at /content/images/size/w750/2026/10/inflozo-probe-` | yes |
| `/content/images/size/w751/2026/10/inflozo-probe-rendition.png` | CONTROL — w751, a width no theme declares, is redirected to the original — `HTTP 200 at /content/images/2026/10/inflozo-probe-rendition.` | yes |
| `/` | cards.min.css's hash equals the site theme's: every card, as Ghost's own default gives it — `Jw0334E-A8vpuWdm (site theme Jw0334E-A8vpuWdm)` | yes |
| `/tag/craft/page/2/ /author/umang/page/2/` | CONTROL — every page 2 read answers 200 — `HTTP 200, 200` | yes |
| `/tag/craft/` | the tag's page 1, untouched, draws its Synthesis Default's A17 #1 at per-row three — `data-per-row='three'` | yes |
| `/tag/craft/page/2/` | the tag's page 2, designed, draws its own A17 #1 at per-row two — the {{#is "paged"}} split — `data-per-row='two'` | yes |
| `/author/umang/page/2/` | the author's page 2 (no visible feed) carries the noindex meta inside <head> — `present` | yes |
| `/author/umang/` | the author's page 1 carries no noindex meta — `absent` | yes |
| `/tag/craft/page/2/` | the tag's page 2 (a visible feed) carries no noindex meta — `absent` | yes |
| `/author/umang/page/2/` | Ghost's own canonical is the page's own URL, once — so the theme writes none — `['https://ghost6.inflozo.com/author/umang/page/2/']` | yes |
| `/e6fb0c78b9271665-missing/` | a missing page answers 404 with Ghost's own error page and none of this theme's screen.css (no error.hbs) — `HTTP 404, error-content in it, screen.css absent` | yes |
| `/` | exactly one <main id="site-main">, the page's section roots inside it and the header's outside — `before ['a1-1'], inside ['a4-13', 'a17-1', 'a22-1'] (expecte` | yes |
| `/page/2/` | exactly one <main id="site-main">, the page's section roots inside it and the header's outside — `before ['a1-1'], inside ['a17-1'] (expected ['a1-1'], ['a17-` | yes |
| `/probe-gated-post/` | exactly one <main id="site-main">, the page's section roots inside it and the header's outside — `before ['a1-1'], inside ['a24-1', 'a22-1'] (expected ['a1-1'` | yes |
| `/on-typography-and-restraint/` | exactly one <main id="site-main">, the page's section roots inside it and the header's outside — `before ['a1-1'], inside ['a24-1', 'a22-1'] (expected ['a1-1'` | yes |
| `/tag/craft/` | exactly one <main id="site-main">, the page's section roots inside it and the header's outside — `before ['a1-1'], inside ['a17-1'] (expected ['a1-1'], ['a17-` | yes |
| `/tag/craft/page/2/` | exactly one <main id="site-main">, the page's section roots inside it and the header's outside — `before ['a1-1'], inside ['a17-1'] (expected ['a1-1'], ['a17-` | yes |
| `/author/umang/` | exactly one <main id="site-main">, the page's section roots inside it and the header's outside — `before ['a1-1'], inside [] (expected ['a1-1'], [])` | yes |
| `/author/umang/page/2/` | exactly one <main id="site-main">, the page's section roots inside it and the header's outside — `before ['a1-1'], inside [] (expected ['a1-1'], [])` | yes |
| `/` | <head> carries the compiled preloads, each as="font" type="font/woff2" crossorigin, each href verbatim the src of one @font-face rule in the page's own <style> — `2 preload(s), 6 src(s): fraunces-roman-latin.woff2, inter-ro` | yes |
| `/` | every font file the theme ships is a face the page names — `6 faced, 6 shipped` | yes |
| `/assets/fonts/e6fb0c78b9271665.woff2` | CONTROL — a font the theme does not carry answers 404 — `HTTP 404` | yes |
| `/LICENSE-e6fb0c78b9271665.txt` | CONTROL — a licence the theme does not carry answers 404 — `HTTP 404` | yes |
| `/assets/fonts/fraunces-roman-latin.woff2` | a font address answers 200 as font/woff2 with pool.json's sha256 — `HTTP 200, font/woff2, sha256 equal` | yes |
| `/assets/fonts/fraunces-roman-latin-ext.woff2` | a font address answers 200 as font/woff2 with pool.json's sha256 — `HTTP 200, font/woff2, sha256 equal` | yes |
| `/assets/fonts/inter-roman-latin.woff2` | a font address answers 200 as font/woff2 with pool.json's sha256 — `HTTP 200, font/woff2, sha256 equal` | yes |
| `/assets/fonts/inter-roman-latin-ext.woff2` | a font address answers 200 as font/woff2 with pool.json's sha256 — `HTTP 200, font/woff2, sha256 equal` | yes |
| `/assets/fonts/inter-italic-latin.woff2` | a font address answers 200 as font/woff2 with pool.json's sha256 — `HTTP 200, font/woff2, sha256 equal` | yes |
| `/assets/fonts/inter-italic-latin-ext.woff2` | a font address answers 200 as font/woff2 with pool.json's sha256 — `HTTP 200, font/woff2, sha256 equal` | yes |
| `/LICENSE-fraunces.txt` | the family's licence, as compiled — `HTTP 200, 4390 bytes` | yes |
| `/LICENSE-inter.txt` | the family's licence, as compiled — `HTTP 200, 4376 bytes` | yes |
| `/assets/css/screen.css` | the served screen.css equals the compiled one, byte for byte — `HTTP 200, 29239 bytes` | yes |
| `/assets/css/screen.css` | it carries both var(--gh-font-…) forms, the base rule and the hook's rules — `dc5d8b50` | yes |
| `/` | A4 #13's root carries the hook computed here, hookOf(sectionKey('home', …)) — `<section class="a4-13" data-card-side="right" data-show-tag=` | yes |
| `/` | CONTROL — A17 #1's root carries no hook — `<section class="a17-1" data-per-row="three" data-ratio="land` | yes |
| `/` | <head> carries the theme's script tag once, as Ghost renders MAIN_JS_TAG: <script defer src="/assets/js/main.js?v=…"></script> — `1 found ['/assets/js/main.js?v=y0yorz4xLOlBeS6Z']` | yes |
| `/assets/js/main.js` | main.js answers 200 with a JavaScript content type (as served) — `HTTP 200, 'application/javascript; charset=UTF-8'` | yes |
| `/assets/js/main.js` | its body is the compiled main.js, byte for byte — `7309 bytes served, 7309 compiled` | yes |
| `/assets/js/e6fb0c78b9271665.js` | CONTROL — a script the theme does not carry answers 404 — `HTTP 404` | yes |
| `every 200 page` | each page read carries the tag once in its head — core loads on every page — `/: 1, /page/2/: 1, /probe-gated-post/: 1, /on-typography-and` | yes |
| `/probe-gated-post/` | CONTROL — the Content API says the gated post is not public — `visibility 'paid'` | yes |
| `/on-typography-and-restraint/` | CONTROL — the Content API says the newest public post is public — `visibility 'public'` | yes |
| `/probe-gated-post/` | exactly one <article>, its class Ghost's post_class computed from the Content API's record, the page's section roots inside it and the header's outside — `class 'post no-image post-access-paid' (expected 'post no-im` | yes |
| `/on-typography-and-restraint/` | exactly one <article>, its class Ghost's post_class computed from the Content API's record, the page's section roots inside it and the header's outside — `class 'post tag-craft tag-field-notes featured' (expected 'p` | yes |
| `/` | <body>'s class carries Ghost's template class (home-template) and never the bare class post — `home-template` | yes |
| `/page/2/` | <body>'s class carries Ghost's template class (paged) and never the bare class post — `paged` | yes |
| `/probe-gated-post/` | <body>'s class carries Ghost's template class (post-template) and never the bare class post — `post-template` | yes |
| `/on-typography-and-restraint/` | <body>'s class carries Ghost's template class (post-template) and never the bare class post — `post-template tag-craft tag-field-notes` | yes |
| `/tag/craft/` | <body>'s class carries Ghost's template class (tag-template tag-craft) and never the bare class post — `tag-template tag-craft` | yes |
| `/tag/craft/page/2/` | <body>'s class carries Ghost's template class (tag-template tag-craft paged) and never the bare class post — `tag-template tag-craft paged` | yes |
| `/author/umang/` | <body>'s class carries Ghost's template class (author-template author-umang) and never the bare class post — `author-template author-umang` | yes |
| `/author/umang/page/2/` | <body>'s class carries Ghost's template class (author-template author-umang paged) and never the bare class post — `author-template author-umang paged` | yes |
| `/` | <head> carries Ghost's generator meta once and Portal's portal.min.js script once — {{ghost_head}}'s — `generator 1, portal.min.js 1` | yes |
| `/page/2/` | <head> carries Ghost's generator meta once and Portal's portal.min.js script once — {{ghost_head}}'s — `generator 1, portal.min.js 1` | yes |
| `/probe-gated-post/` | <head> carries Ghost's generator meta once and Portal's portal.min.js script once — {{ghost_head}}'s — `generator 1, portal.min.js 1` | yes |
| `/on-typography-and-restraint/` | <head> carries Ghost's generator meta once and Portal's portal.min.js script once — {{ghost_head}}'s — `generator 1, portal.min.js 1` | yes |
| `/tag/craft/` | <head> carries Ghost's generator meta once and Portal's portal.min.js script once — {{ghost_head}}'s — `generator 1, portal.min.js 1` | yes |
| `/tag/craft/page/2/` | <head> carries Ghost's generator meta once and Portal's portal.min.js script once — {{ghost_head}}'s — `generator 1, portal.min.js 1` | yes |
| `/author/umang/` | <head> carries Ghost's generator meta once and Portal's portal.min.js script once — {{ghost_head}}'s — `generator 1, portal.min.js 1` | yes |
| `/author/umang/page/2/` | <head> carries Ghost's generator meta once and Portal's portal.min.js script once — {{ghost_head}}'s — `generator 1, portal.min.js 1` | yes |
| `/` | CONTROL — / carries at least one data-portal, so the Portal row reads something — `3 found` | yes |
| `/` | every data-portal on / names a page both majors' Portal opens (PORTAL_PAGE) — `3: signin, signup` | yes |
| `/content/images/size/w750/format/webp/2026/10/inflozo-probe-rendition.png` | the WebP rendition every srcset candidate asks for answers 200 as image/webp at its own path — `HTTP 200 at /content/images/size/w750/format/webp/2026/10/in` | yes |
| `/content/images/size/w751/format/webp/2026/10/inflozo-probe-rendition.png` | CONTROL — size/w751/format/webp/, a width no theme declares, is redirected to the original — `HTTP 200 at /content/images/2026/10/inflozo-probe-rendition.` | yes |
| `/` | A1 #1's More label prints nav.more — Ghost's answer for a key no shipped locale file holds (Story 7.12 ships en.json) — `'nav.more'` | yes |
| `/` | A4 #13's eyebrow reads exactly the typed words — gscan's four brace-free error words among them, written inert — `'Pagee6fb0c78b9271665 currency_symbol @site.lang @labs.membe` | yes |

### (b) The paywall mechanism — two hand-written probe themes, signed out

Both carry `partials/content-cta.hbs` with this run's marker and invoke `content-cta` nowhere. `inflozo-probe-paywall` invokes one other partial from `default.hbs`; `inflozo-probe-paywall-control` is the same theme with that line removed.

| Page | Row | Held |
|---|---|---|
| `/probe-gated-post/` | CONTROL — the Content API says the post is not public — `visibility 'paid'` | yes |
| `/probe-gated-post/ (inflozo-probe-paywall)` | CONTROL — the read is this theme's, signed out — `HTTP 200` | yes |
| `/probe-gated-post/ (inflozo-probe-paywall)` | one other partial invoked from default.hbs, no content-cta invocation: the theme's content-cta.hbs renders, Ghost's own does not — `marker rendered, gh-post-upgrade-cta absent` | yes |
| `/probe-gated-post/ (inflozo-probe-paywall-control)` | CONTROL — the read is this theme's, signed out — `HTTP 200` | yes |
| `/probe-gated-post/ (inflozo-probe-paywall-control)` | CONTROL — no partial invoked anywhere: Ghost's own gh-post-upgrade-cta renders, the theme's does not — `gh-post-upgrade-cta rendered, marker absent` | yes |

### (c) Ghost 6's own checker against the gate — three probe uploads, none activated

`inflozo-probe-gate-pilot` is the compiled pilot theme with no scaffold; `inflozo-probe-gate-fatal` adds `custom-probe-fatal.hbs` invoking `{{> "no-such-partial"}}`; `inflozo-probe-gate-cascade` adds `config.custom.probe_setting`, a two-option select whose `visibility` is `"true"`, read once in `default.hbs`. Each row compares T1's answer with `runGscan(files, 6)` and `gscanGate` on the same files. The Ghost 5 half is DW-326's; gscan 4.49.7 judged the same trees locally: `inflozo-probe-gate-pilot` blocked — theme_check_rule GS050-CSS-KGWF, theme_check_rule GS050-CSS-KGWW, page_switch_unused GS110-NO-MISSING-PAGE-BUILDER-USAGE; `inflozo-probe-gate-fatal` blocked — theme_check_rule GS005-TPL-ERR, theme_check_rule GS050-CSS-KGWF, theme_check_rule GS050-CSS-KGWW, page_switch_unused GS110-NO-MISSING-PAGE-BUILDER-USAGE; `inflozo-probe-gate-cascade` blocked — package_check_failed GS010-PJ-PARSE, theme_check_rule GS050-CSS-KGWF, theme_check_rule GS050-CSS-KGWW, page_switch_unused GS110-NO-MISSING-PAGE-BUILDER-USAGE.

| Page | Row | Held |
|---|---|---|
| `inflozo-probe-gate-pilot` | CONTROL — the active theme read back after the probe is the site's own: no probe was activated — `'casper' (before 'casper')` | yes |
| `inflozo-probe-gate-pilot` | T1 answers 200 and installs it: no result is fatal — `HTTP 200, 'inflozo-probe-gate-pilot'` | yes |
| `inflozo-probe-gate-pilot` | the errors on its theme record carry the same codes and fatal flags as runGscan(files, 6)'s — `T1 [('GS050-CSS-KGWF', False), ('GS050-CSS-KGWW', False)] · ` | yes |
| `inflozo-probe-gate-pilot` | its warnings: Ghost empties them in production (validate.js), so [] is that premise; any it returns match the gate's — `T1 [] · gate [('GS110-NO-MISSING-PAGE-BUILDER-USAGE', False)` | yes |
| `inflozo-probe-gate-pilot` | CONTROL — the gate's raw errors carry the two GS050 widths, so the comparison reads something — `[('GS050-CSS-KGWF', False), ('GS050-CSS-KGWW', False)]` | yes |
| `inflozo-probe-gate-fatal` | CONTROL — the active theme read back after the probe is the site's own: no probe was activated — `'casper' (before 'casper')` | yes |
| `inflozo-probe-gate-fatal` | CONTROL — the gate's raw errors carry GS005-TPL-ERR, fatal — `[('GS005-TPL-ERR', True), ('GS050-CSS-KGWF', False), ('GS050` | yes |
| `inflozo-probe-gate-fatal` | T1 answers 422 ThemeValidationError: a fatal result refuses the theme — `HTTP 422, 'ThemeValidationError'` | yes |
| `inflozo-probe-gate-fatal` | its errorDetails.errors carry the gate's codes and fatal flags — GS005-TPL-ERR fatal, with the two GS050s — `T1 [('GS005-TPL-ERR', True), ('GS050-CSS-KGWF', False), ('GS` | yes |
| `inflozo-probe-gate-fatal` | gscanGate's verdict is blocked — `['theme_check_rule GS005-TPL-ERR', 'theme_check_rule GS050-C` | yes |
| `inflozo-probe-gate-fatal` | GET themes/ lists no such theme after the 422 — `3 theme(s) listed` | yes |
| `inflozo-probe-gate-cascade` | CONTROL — the active theme read back after the probe is the site's own: no probe was activated — `'casper' (before 'casper')` | yes |
| `inflozo-probe-gate-cascade` | T1 answers 200 and installs it: no result is fatal — `HTTP 200, 'inflozo-probe-gate-cascade'` | yes |
| `inflozo-probe-gate-cascade` | the errors on its theme record carry the same codes and fatal flags as runGscan(files, 6)'s — `T1 [('GS010-PJ-AUT-EM-REQ', False), ('GS010-PJ-AUT-EM-VAL', ` | yes |
| `inflozo-probe-gate-cascade` | its warnings: Ghost empties them in production (validate.js), so [] is that premise; any it returns match the gate's — `T1 [] · gate [('GS010-PJ-CUST-THEME-SETTINGS-DESCRIPTION-LEN` | yes |
| `inflozo-probe-gate-cascade` | CONTROL — the gate's raw report carries GS010-PJ-PARSE and the cascade — `['GS010-PJ-AUT-EM-REQ', 'GS010-PJ-AUT-EM-VAL', 'GS010-PJ-CUS` | yes |
| `inflozo-probe-gate-cascade` | gscanGate returns one package_check_failed naming probe_setting, and no GS010-PJ-* finding — `Ghost's theme check can't read when theme setting “probe_set` | yes |
| `inflozo-probe-gate-cascade` | CONTROL — the active theme's custom settings read the same before and after — `10 setting(s)` | yes |

### (d) The quality gate against Ghost's own pages — the pilots as T1 renders them

axe-core, the version `QUALITY_RULES` follows, runs `QUALITY_RULES`' own axe ids in jsdom over `/`, `/page/2/`, a post, the busiest tag and the busiest author, as Ghost served them under the compiled theme; each page's heading levels are compared with `readPages`' alternatives for its template, consecutive repeats collapsed (a repeat's body, which the gate reads once, renders once per post).

| Page | Row | Held |
|---|---|---|
| `local` | CONTROL — the gate gave the uploaded tree an empty verdict before anything uploaded — `no finding` | yes |
| `local` | CONTROL — axe-core 4.12.1 runs QUALITY_RULES' own axe ids — `nested-interactive, html-has-lang, meta-viewport, image-alt,` | yes |
| `/` | axe-core reports no violation of QUALITY_RULES' axe ids on Ghost's rendered page (home.hbs), as the gate's empty verdict says — `none` | yes |
| `/` | its heading levels are one of the gate's alternatives for home.hbs (consecutive repeats collapsed) — `h1 h2 h3 h2 · gate ['h1 h2 h3 h2']` | yes |
| `/page/2/` | axe-core reports no violation of QUALITY_RULES' axe ids on Ghost's rendered page (index.hbs), as the gate's empty verdict says — `none` | yes |
| `/page/2/` | its heading levels are one of the gate's alternatives for index.hbs (consecutive repeats collapsed) — `h2 h3 · gate ['h2 h3']` | yes |
| `/probe-gated-post/` | axe-core reports no violation of QUALITY_RULES' axe ids on Ghost's rendered page (post.hbs), as the gate's empty verdict says — `none` | yes |
| `/probe-gated-post/` | its heading levels are one of the gate's alternatives for post.hbs (consecutive repeats collapsed) — `h1 h2 · gate ['h1 h2']` | yes |
| `/tag/craft/` | axe-core reports no violation of QUALITY_RULES' axe ids on Ghost's rendered page (tag.hbs), as the gate's empty verdict says — `none` | yes |
| `/tag/craft/` | its heading levels are one of the gate's alternatives for tag.hbs (consecutive repeats collapsed) — `h2 h3 · gate ['h2 h3']` | yes |
| `/author/umang/` | axe-core reports no violation of QUALITY_RULES' axe ids on Ghost's rendered page (author.hbs), as the gate's empty verdict says — `none` | yes |
| `/author/umang/` | its heading levels are one of the gate's alternatives for author.hbs (consecutive repeats collapsed) — `none · gate ['']` | yes |

### (e) The probe — `inflozo-probe-quality`: the pilots, plus an `<h4>` and an `<a href="#"></a>` after A24 #1's `<h1>` in `post.hbs`

| Page | Row | Held |
|---|---|---|
| `local` | the gate reports exactly heading_skip and name_missing for post.hbs on the probe tree — `warning heading_skip post.hbs,post.hbs; warning name_missing` | yes |
| `inflozo-probe-quality` | CONTROL — the active theme read back after the probe is the site's own — `'casper' (before 'casper')` | yes |
| `/probe-gated-post/` | CONTROL — the read is the probe's own: its planted heading carries this run's nonce — `HTTP 200` | yes |
| `/probe-gated-post/` | axe-core reports exactly heading-order and link-name on Ghost's rendered probe post — `heading-order, link-name` | yes |

### (f) The negative control — Ghost 6.58.0's own Casper and Source, through `tools/quality-gate.mjs`

Paper's pack and an empty library (a theme Inflozo did not compile has none, so the required set is `REQUIRED_TEMPLATES`). Every finding is shown at its line in the theme's own source. Their stylesheets, through the root `stylelint.config.mjs` (FR-G8's floor), warned: casper 5.12.1 (`assets/built/screen.css`) `inflozo/motion-gated` ×2, `inflozo/prefix-pairs` ×1, `max-nesting-depth` ×1, `plugin/use-baseline` ×6, `property-disallowed-list` ×25, `selector-pseudo-element-disallowed-list` ×8; source 1.7.1 (`assets/built/screen.css`) `inflozo/motion-gated` ×2, `inflozo/prefix-pairs` ×2, `plugin/use-baseline` ×1, `property-disallowed-list` ×19, `selector-pseudo-element-disallowed-list` ×5 — recorded, never gated: Ghost's themes are not held to Inflozo's floor.

| Page | Row | Held |
|---|---|---|
| `casper 5.12.1` | CONTROL — gscan 6.4.2 at v6, its own Ghost's checker, passes it 0/0 — `0/0` | yes |
| `casper 5.12.1` | it fails at least one rule of the quality gate — `6 finding(s)` | yes |
| `casper 5.12.1` | error build_leftover (build-leftover) is real: its line in the theme's own source — `partials/icons/loader.hbs: no template invokes it (25 templa` | yes |
| `casper 5.12.1` | error build_leftover (build-leftover) is real: its line in the theme's own source — `partials/icons/rss.hbs: no template invokes it (25 templates` | yes |
| `casper 5.12.1` | error language_missing (html-has-lang) is real: its line in the theme's own source — `error.hbs:16: <html>` | yes |
| `casper 5.12.1` | warning heading_skip (heading-order) is real: its line in the theme's own source — `error.hbs:54: <h3>{{t "Theme errors"}}</h3>` | yes |
| `casper 5.12.1` | warning heading_skip (heading-order) is real: its line in the theme's own source — `post.hbs:50: <h4 class="author-name">{{authors}}</h4>` | yes |
| `casper 5.12.1` | warning name_missing (link-name) is real: its line in the theme's own source — `author.hbs:54: <a class="author-profile-social-link" href="{` | yes |
| `source 1.7.1` | CONTROL — gscan 6.4.2 at v6, its own Ghost's checker, passes it 0/0 — `0/0` | yes |
| `source 1.7.1` | it fails at least one rule of the quality gate — `8 finding(s)` | yes |
| `source 1.7.1` | error build_leftover (build-leftover) is real: its line in the theme's own source — `partials/icons/checkmark.hbs: no template invokes it (42 tem` | yes |
| `source 1.7.1` | error build_leftover (build-leftover) is real: its line in the theme's own source — `partials/icons/fire.hbs: no template invokes it (42 template` | yes |
| `source 1.7.1` | error build_leftover (build-leftover) is real: its line in the theme's own source — `partials/icons/rss.hbs: no template invokes it (42 templates` | yes |
| `source 1.7.1` | error markup_invalid (duplicate-id) is real: its line in the theme's own source — `partials/icons/lock.hbs:1: <svg xmlns="http://www.w3.org/200` | yes |
| `source 1.7.1` | error markup_invalid (one-main) is real: its line in the theme's own source — `partials/components/post-list.hbs:18: <main class="gh-main">` | yes |
| `source 1.7.1` | warning heading_skip (heading-order) is real: its line in the theme's own source — `post.hbs:35: <h4 class="gh-article-author-name">{{authors}}<` | yes |
| `source 1.7.1` | warning name_missing (link-name) is real: its line in the theme's own source — `author.hbs:23: <a class="gh-author-social-link" href="{{soci` | yes |
| `source 1.7.1` | warning name_missing (link-name) is real: its line in the theme's own source — `post.hbs:30: <a href="{{url}}">{{> "icons/avatar"}}</a>` | yes |

### (g) Promoted settings — `inflozo-probe-custom-settings`: the pilots with A4 #13's switch and choice, its Sub, A17 #1's Title, the accent and the controls fixture's picture promoted (Story 7.10)

Four trees compiled under one name, each gated 0/0 on both pinned gscans before anything uploaded: `start` (each setting at the start the canvas holds), `restarted` (A4 #13's Headline size moved to Display on the canvas), `without_sub` (Sub no longer promoted) and `bare` (nothing promoted), deployed in that story's order; each change made through `PUT /ghost/api/admin/custom_theme_settings/`, with the accent `#1A2B3C` and the picture `/content/images/2026/10/inflozo-probe-rendition.png`. The run began and ended by activating `bare`, so the probe's stored settings were cleared before the theme was deleted (Ghost deletes a theme's files, never its settings).

| Page | Row | Held |
|---|---|---|
| `custom_theme_settings` | CONTROL — the probe theme declaring nothing lists no setting, so every value read below is this run's — `none listed` | yes |
| `/` | CONTROL — / serves this run's promoted theme — `page word found` | yes |
| `custom_theme_settings` | `show_the_button` listed at its start — `type 'boolean', value True, start True` | yes |
| `custom_theme_settings` | `headline_size` listed at its start — `type 'select', value 'Large', start 'Large'` | yes |
| `custom_theme_settings` | `sub` listed at its start — `type 'text', value 'Orbit Weekly is a letter about the small` | yes |
| `custom_theme_settings` | `title` listed at its start — `type 'text', value 'Everything Orbit Weekly published this s` | yes |
| `custom_theme_settings` | `accent_colour` listed at its start — `type 'color', value '#D96C3F', start '#D96C3F'` | yes |
| `custom_theme_settings` | `picture` listed at its start — `type 'image', value None, start None` | yes |
| `/` | the switch and the choice draw their start — `<section class="a4-13" data-card-side="right" data-sho` | yes |
| `/` | CONTROL — the secondary action, which follows the promoted primary (its disabledBy), is on while the primary is — `<section class="a4-13" data-card-side="right" data-sho` | yes |
| `/` | the promoted rich text prints its start, its words alone — `Orbit Weekly is a letter about the small web — the sites peo` | yes |
| `/` | the promoted title prints its start — `Everything Orbit Weekly published this spring` | yes |
| `/` | `--setting-accent` is the pack's light accent — `#D96C3F` | yes |
| `/` | a picture setting unset, on a section with no picture of its own: the element is left out — `no <img class="cx__picture">` | yes |
| `/` | Headline size set to Medium in Ghost: the root reads medium — `<section class="a4-13" data-card-side="right" data-sho` | yes |
| `/` | Sub changed in Ghost: the page prints Ghost's words — `Sub e6fb0c78b9271665` | yes |
| `/` | Title changed in Ghost: the page prints Ghost's words — `Title e6fb0c78b9271665` | yes |
| `/` | the accent changed in Ghost: `--setting-accent` carries it — `#1A2B3C` | yes |
| `/` | a picture chosen in Ghost: the section shows it — `<img class="cx__picture" alt="Cargo cranes over a harbour at` | yes |
| `/` | the button off hides Headline size in Ghost: its reader draws the start — `<section class="a4-13" data-card-side="right" data-sho` | yes |
| `/` | the primary off in Ghost: the secondary action follows it off, so it never stands alone (a4/13's disabledBy) — `<section class="a4-13" data-card-side="right" data-sho` | yes |
| `custom_theme_settings` | CONTROL — Ghost still stores Medium, so the start above is the hidden setting's — `Medium` | yes |
| `/` | Sub emptied in Ghost: the line is left out — `absent` | yes |
| `custom_theme_settings` | Sub emptied in Ghost is held empty — `''` | yes |
| `custom_theme_settings` | a redeploy whose canvas starts at Display keeps the stored Medium — `default 'Display', value 'Medium'` | yes |
| `custom_theme_settings` | and every other value Ghost holds stays — the emptied Sub still empty, never its start again — `accent '#1A2B3C', sub None, unchanged ['accent_colour', 'hea` | yes |
| `custom_theme_settings` | a deploy without Sub: Ghost no longer lists it — `['accent_colour', 'headline_size', 'picture', 'show_the_butt` | yes |
| `custom_theme_settings` | promoted again and deployed: Sub returns at its start, not the value set before — `Orbit Weekly is a letter about the small web — the sites peo` | yes |

### What it means

- **A promoted setting reaches Ghost's own Design panel and the page reads it.** Every key Inflozo declared was listed at the start the canvas holds; a switch, a choice, two texts, the accent and a picture each changed in Ghost and the page followed; a choice its condition hides drew its start while Ghost still stored the other value; and a text emptied in Ghost left the page. A redeploy with a new start kept every stored value, and a deploy that left a key out made Ghost forget it — promoted again, it came back at its start (Questions 1 and 2, as ruled).
- **The quality gate reads a theme as Ghost renders it.** On the five pages read, axe-core found nothing the gate's empty verdict did not already say, and every page's heading levels were one of the gate's alternatives for its template. With a heading skip and a nameless link planted, axe-core on Ghost's own page and the gate on the files named exactly those two.
- **Ghost's own themes pass gscan and fail this gate.** Casper and Source score 0/0 on their own Ghost's checker, and each fails at least one quality rule — every finding shown at its line in their source. That is the gap FR-J17 exists for: gscan certifies a Ghost theme, not a good one.
- **A customer's words never trip Ghost's checker, and visitors read them as typed.** The four words gscan counts as errors with no brace at all were typed into A4 #13's eyebrow and `currency_symbol` into every layer name; the templates carried each with one character as its HTML code, the gate found nothing on either checker, and `/` read the eyebrow back exactly as typed.
- **Ghost 6's own checker answers as the gate says.** On the same files, the errors on T1's theme record — or, for the fatal probe, in its 422 `ThemeValidationError` — carried the codes and `fatal` flags `runGscan` gave; a fatal result refused the theme and left nothing installed, while non-fatal errors installed it. T1 returned no warnings, as Ghost empties them in production, so the page switch the gate warns on is never Ghost's to show. The cascade probe reported every `package.json` rule broken on T1, and the gate said it as one sentence naming `probe_setting`.
- **Each post's page sits in Ghost's article.** The gated post, signed out, and the newest public post (`/on-typography-and-restraint/`) each carried one `<article>` around the page's sections, with the header outside, and its class was Ghost's `post_class` exactly as computed from the Content API's record — ending ` post-access-…` on the gated post (`post no-image post-access-paid`) and with nothing after it on the public one. So a site owner's own CSS can style a members-only, featured or tagged post. Nothing in Ghost styles these classes itself.
- **Ghost's helpers sit where Ghost expects them.** Every page's `<body>` carried Ghost's template class and never the bare `post`, and every `<head>` carried Ghost's generator meta and Portal's script once each — `{{ghost_head}}`'s, since the theme writes neither.
- **Every `data-portal` on `/` opens a real Portal page** (3 read, each matching `PORTAL_PAGE`).
- **Pictures are offered as WebP.** The rendition every `srcset` candidate asks for was served at its own path as `image/webp`, while a width no theme declares was redirected to the original; `src` keeps the picture's own format.
- **Labels go through `{{t}}`, and the language file is still to come.** A1 #1's More label printed `nav.more`, Ghost's answer for a key no shipped locale file holds; Story 7.12 ships `en.json` and its run turns it to "More". No visitor sees this: nothing deploys before Story 7.18.
- **The theme's script reaches the page as built.** `/`'s head carried `main.js`'s tag once, `defer`, in the form `{{asset}}` resolves to, and its address answered with a JavaScript type and the compiled bytes — so `core` loads on every page without holding it up.
- **The theme carries its own fonts, and Ghost serves them as built.** Each font address in the page's own `<style>` answered `font/woff2` with the bytes `pool.json` records, and each preload `href` was, verbatim, one face's `src` — one `{{asset}}` address, so the preload is the fetch. No visitor's browser asks a font host.
- **The licences travel with the fonts**, served at the root as compiled.
- **`screen.css` is served as compiled**, byte for byte: AD-18's two Ghost font variables (so a font picked in Ghost Admin wins, and GS051 is answered with no scaffold), the canvas's base, and A4 #13's dark rules on the hook its root carries — the key the editor hashes for Home's page 1.
- **Every standard template ships.** An untouched Tag page compiled from its Synthesis Default and rendered its feed; a designed Tag page 2 rendered its own design inside `{{#is "paged"}}` while page 1 kept the default; an Author page whose one feed is hidden rendered its layout alone.
- **FR-H2's guard is Ghost's to read.** The author's page 2 carried `noindex` in its `<head>` and its page 1 did not; the tag's page 2, which has a feed, carried none. Ghost's own canonical on that page 2 is the page's own URL, so a theme canonical "to page 1" would have been a second, contradicting one.
- **`<main id="site-main">` wraps the page alone**, once on every page, with the header outside it — Story 9.1's skip link lands there.
- **A missing `error.hbs` is Ghost's own error page**, served with a 404 and none of the theme's styles (Question 1, until Epic 10 brings an error design).
- **The paywall partial wins whenever a template invokes any partial**, with no explicit `{{> "content-cta"}}`; with no partial invoked, Ghost's own call to action shows. §15b's library rule is corrected (its dated note).
- **Stories 7.1's and 7.2's rows still hold** on the larger tree: user text inert, comments shipped to no visitor, `package.json` read whole, and its `cards.min.css` hash equals the site theme's, whose `card_assets` is `true`.
- **What this does NOT say.** The scaffold is the later stories' (7.13, 10.79), nothing here deployed through Inflozo's own path (Story 7.18), no paywall was compiled (no paywall design exists until Story 10.107), and Ghost 5's half is DW-326's, at Story 15.7 (R-238: T3 retired). No `cards.js` was uploaded: the pilots design no card, so a real Ghost first serves it with Story 7.13's first designed card; that excluding a card drops Ghost's own script is read in source (Story 7.5's Facts 1), not on a page. What `main.js` does in a browser is `core.test.mjs`'s and §42's, not a page read here. Ghost's post labels sit on each post's own page only, never on a card in a list (Story 7.6's Question 1, ruled option 1), so no list was read for them; gscan's deprecation rules are the local gate's, not a page read. Two shapes the compiler writes were not rendered here (Story 7.3's review, 2026-10-08): the compiled `page.hbs` (the stand-in was uploaded; Story 10.79's run renders the compiler's own), and the guard's comma list — the pilots guard `author` alone, so `{{#is "index, tag, author"}}` and the `index` and `tag` contexts rest on `helpers/is.js` (split on `,`, OR) read in source, not on a page read. Story 7.4's dark rule was read as served, never drawn: which mode a visitor sees is the token block's, held in Chromium by the keyboard gate (`mode.spec.mjs`), and the strip's soundness is CI's (`cssFailures`), not a page read.

## 79. The three dark built-ins in Ghost's own Design panel — a Light only site starting pinned Light, Color scheme, the Dark accent color and the Dark logo each changed in Ghost and drawn on the next load, and Ghost keeping each stored value across a Light + Dark redeploy — beside promoted settings: every kind at the canvas's start, a change per kind reaching the page, a hidden setting drawing its start, Ghost keeping a value across a new start and forgetting a dropped key — beside the emitted-theme quality gate: axe-core on Ghost's own pages agreeing with `qualityGate`, a planted probe named by both, and Ghost's Casper and Source as its negative control, beside the gscan gate, a customer's words inert to gscan and the pilots compiled with Ghost's article, WebP `srcset`s, `main.js`, Paper's fonts, their licences, a section's dark hook, every standard template and the paywall mechanism, rendered by Ghost, T1 · 2026-10-14

**Command.** `python3 tools/probe/record-theme-assembly.py` — three theme uploads (the compiled pilots, then two hand-written paywall probes), each activated, the previous theme restored and the probe theme deleted in a `finally` that encloses the upload (DW-332), both read back; Story 7.8's quality probe (the pilots plus a planted heading skip and a nameless link), activated, then restored and deleted the same way; Story 7.7's three probe uploads (the compiled pilots unscaffolded, a fatal probe, a cascade probe), none activated, each deleted in a `finally` that encloses its upload and the active theme read back after each; Story 7.10's probe theme (`inflozo-probe-custom-settings`), uploaded and activated for each tree it deploys — the bare theme, `start`, `restarted`, `without_sub`, `start` again and the bare theme to clear it — its own `custom_theme_settings` written through Ghost's API and cleared by activating it with nothing declared, then restored and deleted the same way; Story 7.11's probe theme (`inflozo-probe-dark-built-ins`), uploaded and activated Light only and then Light + Dark, its three built-ins written through Ghost's API and put back to their starts before it was deleted, and the site's logo set to the run's picture for the Dark logo rows, then restored and read back; the one `w750` rendition and the one `w750` WebP rendition Ghost saves the first time it is asked for each; no content, no other site setting and no key written. The picture is `/content/images/2026/10/inflozo-probe-rendition.png`. T1 only (R-238); the Ghost 5 half is DW-326's, at Story 15.7. §70 to §78 are Stories 7.1's to 7.10's records; this re-runs their rows beside Story 7.11's. Ghost 6.58.0's npm tarball (`https://registry.npmjs.org/ghost/-/ghost-6.58.0.tgz`) is read, never installed, for Casper and Source.

**Why.** Story 7.3's compiler resolves every standard template through `designate`, `synthesize` and `pageTwoStack`, writes an archive's designed page 2 inside `{{#is "paged"}}`, wraps `{{{body}}}` in `<main id="site-main">`, puts FR-H2's `noindex` guard in `default.hbs`'s head, and leaves out an untouched `error.hbs` the library cannot fill (Question 1, ruled option 1). It writes a designed paywall as `partials/content-cta.hbs` with no explicit `{{> "content-cta"}}`, on the strength of a source reading that corrects §15b. Story 7.4's ships the pairing's pool woff2 files in `assets/fonts/`, preloads the two roman faces and writes their `@font-face` rules in `default.hbs`'s head through one `{{asset}}` address each, puts each family's licence at the root, and writes `screen.css` as the token block — AD-18's two `--gh-font-*` variables, then A4 #13's dark override on its hook — the canvas's base, and each design's sheet stripped to what its placed roots reach. Story 7.5's writes `assets/js/main.js` — `core` and each declared module with a file, `core` alone on the pilots, whose `nav-drawer` and `member-form` have no file yet and ship at rest — behind one `defer` tag in `default.hbs`'s head after the stylesheet, and `README.md`'s Scripts section. Story 7.6's wraps the sections of every template whose matrix row opens `{{#post}}` in `POST_ARTICLE` — `<article class="{{post_class}}{{#unless access}} post-access-{{visibility}}{{/unless}}">` — asks Ghost for WebP in every `srcset` candidate (`format="webp"`), and ships no `locales/` (Story 7.12's), so Ghost prints each `{{t}}` key. Story 7.7's gate, `gscanGate` (`@inflozo/theme-compiler/gate`), runs each Ghost major's own pinned gscan over a compiled theme and maps it through one table (AD-24); the runtime's escaper and the boundary comment write gscan's brace-free trigger words inert (AD-36), so the page word carried the four error words after its nonce and the layer word `currency_symbol`. `check-snapshots` holds the tree in CI; this is a real Ghost reading it. Gate — the product's own, `gscanGate` (gscan reads `.js` too, so `main.js` is checked; §74 and §75 said otherwise, and carry a dated correction), with the scaffold (`cards.css`, Story 7.13's two widths alone — AD-18's lines left it, so `screen.css` answers GS051; the stand-in `page.hbs`, Story 10.79's, for GS110): Ghost 5 via gscan 4.49.7 at `v5` — 0 errors / 0 warnings · Ghost 6 via gscan 6.4.2 at `v6` — 0 errors / 0 warnings.

**The tree uploaded** (27 files): `author.hbs`, `default.hbs`, `home.hbs`, `index.hbs`, `post.hbs`, `tag.hbs`, `assets/css/screen.css`, `assets/js/main.js`, `README.md`, `package.json`, 6 font files — `assets/fonts/fraunces-roman-latin-ext.woff2`, `assets/fonts/fraunces-roman-latin.woff2`, `assets/fonts/inter-italic-latin-ext.woff2`, `assets/fonts/inter-italic-latin.woff2`, `assets/fonts/inter-roman-latin-ext.woff2`, `assets/fonts/inter-roman-latin.woff2` — the licences `LICENSE-fraunces.txt`, `LICENSE-inter.txt`, and 7 partials — `partials/post-card.hbs`, `partials/sections/default/header-layer172baeb29785aa13-currency-symbol.hbs`, `partials/sections/home/latest-post-layer172baeb29785aa13-currency-symbol.hbs`, `partials/sections/post/post-header-layer172baeb29785aa13-currency-symbol.hbs`, `partials/sections/shared/newsletter-p-idleakleakpsitetitle-layer172baeb29785aa13-curr.hbs`, `partials/sections/shared/post-grid-layer172baeb29785aa13-currency-symbol.hbs`, `partials/sections/tag/post-grid-layer172baeb29785aa13-currency-symbol.hbs` — compiled; then the scaffold, `assets/css/cards.css` and `page.hbs`. `package.json` was handed `inflozo-probe-theme-assembly` · `1.0.0` · "The five pilots, compiled" and `posts_per_page` 8 (T1 publishes 33 posts; the tag `craft` 9 and the author `umang` 12, each the busiest of its kind).

**The controls, each of which voids the run:** the layer word is in the uploaded templates and the hostile layer name in the uploaded `home.hbs`, so their absence from the pages is the comments' doing; the `noindex` meta is in the uploaded `default.hbs` and no `error.hbs` was uploaded; every page read was this run's theme (`/` by its page word, the others by the same `screen.css` asset hash); every page 2 read answered 200; under the site's own theme (`casper`), its `package` carries no marker and no 750 width, and `w750` was redirected to the original; after activation, `w751` was redirected to the original; a font and a licence the theme does not carry answered 404, so each 200 read was the file's own; A17 #1's root carried no hook, so A4 #13's is the override's doing; `main.js` and its tag were in the uploaded tree, and a script the theme does not carry answered 404, so the 200 read at the tag's address was `main.js`'s own; the uploaded `post.hbs` carried the article and every uploaded `srcset` candidate asked for WebP, no uploaded file wrote a generator meta or named `portal.min.js`, and no `locales/` was uploaded; the Content API said the gated post is not public and the other post is; `/` carried at least one `data-portal`; and `size/w751/format/webp/` was redirected to the original. For the paywall: the Content API says the post is not public, each read carried its own theme's marker, and the control theme rendered Ghost's own call to action. Story 7.7's: the uploaded templates carried each typed word's inert form and none raw, and the local gate gave the scaffolded tree an empty verdict on both checkers; for the three probes, the active theme read back after each was the site's own, the gate's raw report carried what each probe plants (the two `GS050`s, `GS005-TPL-ERR` fatal, `GS010-PJ-PARSE` with the cascade), and the active theme's custom settings read the same before and after the cascade probe. Every one held.

### (a) The compiled pilots — T1 `ghost6.inflozo.com` (6.58.0), locale `en`

| Page | Row | Held |
|---|---|---|
| `theme casper` | CONTROL — the site theme's package carries no marker — `keys ['name', 'description', 'demo', 'version', 'engines', '` | yes |
| `theme casper` | CONTROL — the site theme declares no 750 width — `widths [30, 100, 300, 600, 1000, 2000]` | yes |
| `/content/images/size/w750/2026/10/inflozo-probe-rendition.png` | CONTROL — under the site theme, w750 is redirected to the original — `HTTP 200 at /content/images/2026/10/inflozo-probe-rendition.` | yes |
| `/` | CONTROL — under the site theme, ghost_head links cards.min.css — `card_assets True, ?v=Jw0334E-A8vpuWdm` | yes |
| `/` | the page word (in A4 #13's eyebrow on Home) is on the page — `Page172baeb29785aa13` | yes |
| `/` | every placed section's root class, once each, in doc order — `['a1-1', 'a4-13', 'a17-1', 'a22-1'] (expected ['a1-1', 'a4-1` | yes |
| `/` | no `{{` in the HTML — `absent` | yes |
| `/` | no `}}` in the HTML — `absent` | yes |
| `/` | no `{{!--` in the HTML — `absent` | yes |
| `/` | no C0 character in the HTML — `absent` | yes |
| `/` | no layer word in the HTML — `absent` | yes |
| `/` | A22 #1's hostile text as its literal characters — `Write {{title}} or {{#if @member}}yes{{/if}} here` | yes |
| `/` | A22 #1's hostile text as its literal characters — `A path C:\{{x}}, a "quote", an 'apostrophe' and <b>angle bra` | yes |
| `/` | A22 #1's hostile text as its literal characters — `Close it: }} and }}} and {{{ and {{!-- too` | yes |
| `/` | `<html lang>` is the site's locale — `'en' (site 'en')` | yes |
| `/` | CONTROL — this run's theme (screen.css asset hash) — `vT6cbidmLYWUG17S` | yes |
| `/page/2/` | every placed section's root class, once each, in doc order — `['a1-1', 'a17-1'] (expected ['a1-1', 'a17-1'])` | yes |
| `/page/2/` | no `{{` in the HTML — `absent` | yes |
| `/page/2/` | no `}}` in the HTML — `absent` | yes |
| `/page/2/` | no `{{!--` in the HTML — `absent` | yes |
| `/page/2/` | no C0 character in the HTML — `absent` | yes |
| `/page/2/` | no layer word in the HTML — `absent` | yes |
| `/page/2/` | `<html lang>` is the site's locale — `'en' (site 'en')` | yes |
| `/page/2/` | CONTROL — this run's theme (screen.css asset hash) — `vT6cbidmLYWUG17S` | yes |
| `/probe-gated-post/` | every placed section's root class, once each, in doc order — `['a1-1', 'a24-1', 'a22-1'] (expected ['a1-1', 'a24-1', 'a22-` | yes |
| `/probe-gated-post/` | no `{{` in the HTML — `absent` | yes |
| `/probe-gated-post/` | no `}}` in the HTML — `absent` | yes |
| `/probe-gated-post/` | no `{{!--` in the HTML — `absent` | yes |
| `/probe-gated-post/` | no C0 character in the HTML — `absent` | yes |
| `/probe-gated-post/` | no layer word in the HTML — `absent` | yes |
| `/probe-gated-post/` | A22 #1's hostile text as its literal characters — `Write {{title}} or {{#if @member}}yes{{/if}} here` | yes |
| `/probe-gated-post/` | A22 #1's hostile text as its literal characters — `A path C:\{{x}}, a "quote", an 'apostrophe' and <b>angle bra` | yes |
| `/probe-gated-post/` | A22 #1's hostile text as its literal characters — `Close it: }} and }}} and {{{ and {{!-- too` | yes |
| `/probe-gated-post/` | `<html lang>` is the site's locale — `'en' (site 'en')` | yes |
| `/probe-gated-post/` | CONTROL — this run's theme (screen.css asset hash) — `vT6cbidmLYWUG17S` | yes |
| `/on-typography-and-restraint/` | every placed section's root class, once each, in doc order — `['a1-1', 'a24-1', 'a22-1'] (expected ['a1-1', 'a24-1', 'a22-` | yes |
| `/on-typography-and-restraint/` | no `{{` in the HTML — `absent` | yes |
| `/on-typography-and-restraint/` | no `}}` in the HTML — `absent` | yes |
| `/on-typography-and-restraint/` | no `{{!--` in the HTML — `absent` | yes |
| `/on-typography-and-restraint/` | no C0 character in the HTML — `absent` | yes |
| `/on-typography-and-restraint/` | no layer word in the HTML — `absent` | yes |
| `/on-typography-and-restraint/` | `<html lang>` is the site's locale — `'en' (site 'en')` | yes |
| `/on-typography-and-restraint/` | CONTROL — this run's theme (screen.css asset hash) — `vT6cbidmLYWUG17S` | yes |
| `/tag/craft/` | every placed section's root class, once each, in doc order — `['a1-1', 'a17-1'] (expected ['a1-1', 'a17-1'])` | yes |
| `/tag/craft/` | no `{{` in the HTML — `absent` | yes |
| `/tag/craft/` | no `}}` in the HTML — `absent` | yes |
| `/tag/craft/` | no `{{!--` in the HTML — `absent` | yes |
| `/tag/craft/` | no C0 character in the HTML — `absent` | yes |
| `/tag/craft/` | no layer word in the HTML — `absent` | yes |
| `/tag/craft/` | `<html lang>` is the site's locale — `'en' (site 'en')` | yes |
| `/tag/craft/` | CONTROL — this run's theme (screen.css asset hash) — `vT6cbidmLYWUG17S` | yes |
| `/tag/craft/page/2/` | every placed section's root class, once each, in doc order — `['a1-1', 'a17-1'] (expected ['a1-1', 'a17-1'])` | yes |
| `/tag/craft/page/2/` | no `{{` in the HTML — `absent` | yes |
| `/tag/craft/page/2/` | no `}}` in the HTML — `absent` | yes |
| `/tag/craft/page/2/` | no `{{!--` in the HTML — `absent` | yes |
| `/tag/craft/page/2/` | no C0 character in the HTML — `absent` | yes |
| `/tag/craft/page/2/` | no layer word in the HTML — `absent` | yes |
| `/tag/craft/page/2/` | `<html lang>` is the site's locale — `'en' (site 'en')` | yes |
| `/tag/craft/page/2/` | CONTROL — this run's theme (screen.css asset hash) — `vT6cbidmLYWUG17S` | yes |
| `/author/umang/` | every placed section's root class, once each, in doc order — `['a1-1'] (expected ['a1-1'])` | yes |
| `/author/umang/` | no `{{` in the HTML — `absent` | yes |
| `/author/umang/` | no `}}` in the HTML — `absent` | yes |
| `/author/umang/` | no `{{!--` in the HTML — `absent` | yes |
| `/author/umang/` | no C0 character in the HTML — `absent` | yes |
| `/author/umang/` | no layer word in the HTML — `absent` | yes |
| `/author/umang/` | `<html lang>` is the site's locale — `'en' (site 'en')` | yes |
| `/author/umang/` | CONTROL — this run's theme (screen.css asset hash) — `vT6cbidmLYWUG17S` | yes |
| `/author/umang/page/2/` | every placed section's root class, once each, in doc order — `['a1-1'] (expected ['a1-1'])` | yes |
| `/author/umang/page/2/` | no `{{` in the HTML — `absent` | yes |
| `/author/umang/page/2/` | no `}}` in the HTML — `absent` | yes |
| `/author/umang/page/2/` | no `{{!--` in the HTML — `absent` | yes |
| `/author/umang/page/2/` | no C0 character in the HTML — `absent` | yes |
| `/author/umang/page/2/` | no layer word in the HTML — `absent` | yes |
| `/author/umang/page/2/` | `<html lang>` is the site's locale — `'en' (site 'en')` | yes |
| `/author/umang/page/2/` | CONTROL — this run's theme (screen.css asset hash) — `vT6cbidmLYWUG17S` | yes |
| `theme inflozo-probe-theme-assembly` | GET themes/ returns the compiled package.json, marker included — `inflozo=True, keys ['name', 'description', 'version', 'engin` | yes |
| `/` | Home lists exactly posts_per_page A17 #1 cells — `8 cells (posts_per_page 8)` | yes |
| `/page/5/` | the last page answers 200 (33 posts over 8) — `HTTP 200` | yes |
| `/page/6/` | the page past the last answers 404 — `HTTP 404` | yes |
| `/content/images/size/w750/2026/10/inflozo-probe-rendition.png` | w750, a width only this theme declares, is served at its path — `HTTP 200 at /content/images/size/w750/2026/10/inflozo-probe-` | yes |
| `/content/images/size/w751/2026/10/inflozo-probe-rendition.png` | CONTROL — w751, a width no theme declares, is redirected to the original — `HTTP 200 at /content/images/2026/10/inflozo-probe-rendition.` | yes |
| `/` | cards.min.css's hash equals the site theme's: every card, as Ghost's own default gives it — `Jw0334E-A8vpuWdm (site theme Jw0334E-A8vpuWdm)` | yes |
| `/tag/craft/page/2/ /author/umang/page/2/` | CONTROL — every page 2 read answers 200 — `HTTP 200, 200` | yes |
| `/tag/craft/` | the tag's page 1, untouched, draws its Synthesis Default's A17 #1 at per-row three — `data-per-row='three'` | yes |
| `/tag/craft/page/2/` | the tag's page 2, designed, draws its own A17 #1 at per-row two — the {{#is "paged"}} split — `data-per-row='two'` | yes |
| `/author/umang/page/2/` | the author's page 2 (no visible feed) carries the noindex meta inside <head> — `present` | yes |
| `/author/umang/` | the author's page 1 carries no noindex meta — `absent` | yes |
| `/tag/craft/page/2/` | the tag's page 2 (a visible feed) carries no noindex meta — `absent` | yes |
| `/author/umang/page/2/` | Ghost's own canonical is the page's own URL, once — so the theme writes none — `['https://ghost6.inflozo.com/author/umang/page/2/']` | yes |
| `/172baeb29785aa13-missing/` | a missing page answers 404 with Ghost's own error page and none of this theme's screen.css (no error.hbs) — `HTTP 404, error-content in it, screen.css absent` | yes |
| `/` | exactly one <main id="site-main">, the page's section roots inside it and the header's outside — `before ['a1-1'], inside ['a4-13', 'a17-1', 'a22-1'] (expecte` | yes |
| `/page/2/` | exactly one <main id="site-main">, the page's section roots inside it and the header's outside — `before ['a1-1'], inside ['a17-1'] (expected ['a1-1'], ['a17-` | yes |
| `/probe-gated-post/` | exactly one <main id="site-main">, the page's section roots inside it and the header's outside — `before ['a1-1'], inside ['a24-1', 'a22-1'] (expected ['a1-1'` | yes |
| `/on-typography-and-restraint/` | exactly one <main id="site-main">, the page's section roots inside it and the header's outside — `before ['a1-1'], inside ['a24-1', 'a22-1'] (expected ['a1-1'` | yes |
| `/tag/craft/` | exactly one <main id="site-main">, the page's section roots inside it and the header's outside — `before ['a1-1'], inside ['a17-1'] (expected ['a1-1'], ['a17-` | yes |
| `/tag/craft/page/2/` | exactly one <main id="site-main">, the page's section roots inside it and the header's outside — `before ['a1-1'], inside ['a17-1'] (expected ['a1-1'], ['a17-` | yes |
| `/author/umang/` | exactly one <main id="site-main">, the page's section roots inside it and the header's outside — `before ['a1-1'], inside [] (expected ['a1-1'], [])` | yes |
| `/author/umang/page/2/` | exactly one <main id="site-main">, the page's section roots inside it and the header's outside — `before ['a1-1'], inside [] (expected ['a1-1'], [])` | yes |
| `/` | <head> carries the compiled preloads, each as="font" type="font/woff2" crossorigin, each href verbatim the src of one @font-face rule in the page's own <style> — `2 preload(s), 6 src(s): fraunces-roman-latin.woff2, inter-ro` | yes |
| `/` | every font file the theme ships is a face the page names — `6 faced, 6 shipped` | yes |
| `/assets/fonts/172baeb29785aa13.woff2` | CONTROL — a font the theme does not carry answers 404 — `HTTP 404` | yes |
| `/LICENSE-172baeb29785aa13.txt` | CONTROL — a licence the theme does not carry answers 404 — `HTTP 404` | yes |
| `/assets/fonts/fraunces-roman-latin.woff2` | a font address answers 200 as font/woff2 with pool.json's sha256 — `HTTP 200, font/woff2, sha256 equal` | yes |
| `/assets/fonts/fraunces-roman-latin-ext.woff2` | a font address answers 200 as font/woff2 with pool.json's sha256 — `HTTP 200, font/woff2, sha256 equal` | yes |
| `/assets/fonts/inter-roman-latin.woff2` | a font address answers 200 as font/woff2 with pool.json's sha256 — `HTTP 200, font/woff2, sha256 equal` | yes |
| `/assets/fonts/inter-roman-latin-ext.woff2` | a font address answers 200 as font/woff2 with pool.json's sha256 — `HTTP 200, font/woff2, sha256 equal` | yes |
| `/assets/fonts/inter-italic-latin.woff2` | a font address answers 200 as font/woff2 with pool.json's sha256 — `HTTP 200, font/woff2, sha256 equal` | yes |
| `/assets/fonts/inter-italic-latin-ext.woff2` | a font address answers 200 as font/woff2 with pool.json's sha256 — `HTTP 200, font/woff2, sha256 equal` | yes |
| `/LICENSE-fraunces.txt` | the family's licence, as compiled — `HTTP 200, 4390 bytes` | yes |
| `/LICENSE-inter.txt` | the family's licence, as compiled — `HTTP 200, 4376 bytes` | yes |
| `/assets/css/screen.css` | the served screen.css equals the compiled one, byte for byte — `HTTP 200, 29687 bytes` | yes |
| `/assets/css/screen.css` | it carries both var(--gh-font-…) forms, the base rule and the hook's rules — `dc5d8b50` | yes |
| `/` | A4 #13's root carries the hook computed here, hookOf(sectionKey('home', …)) — `<section class="a4-13" data-card-side="right" data-show-tag=` | yes |
| `/` | CONTROL — A17 #1's root carries no hook — `<section class="a17-1" data-per-row="three" data-ratio="land` | yes |
| `/` | <head> carries the theme's script tag once, as Ghost renders MAIN_JS_TAG: <script defer src="/assets/js/main.js?v=…"></script> — `1 found ['/assets/js/main.js?v=y0yorz4xLOlBeS6Z']` | yes |
| `/assets/js/main.js` | main.js answers 200 with a JavaScript content type (as served) — `HTTP 200, 'application/javascript; charset=UTF-8'` | yes |
| `/assets/js/main.js` | its body is the compiled main.js, byte for byte — `7309 bytes served, 7309 compiled` | yes |
| `/assets/js/172baeb29785aa13.js` | CONTROL — a script the theme does not carry answers 404 — `HTTP 404` | yes |
| `every 200 page` | each page read carries the tag once in its head — core loads on every page — `/: 1, /page/2/: 1, /probe-gated-post/: 1, /on-typography-and` | yes |
| `/probe-gated-post/` | CONTROL — the Content API says the gated post is not public — `visibility 'paid'` | yes |
| `/on-typography-and-restraint/` | CONTROL — the Content API says the newest public post is public — `visibility 'public'` | yes |
| `/probe-gated-post/` | exactly one <article>, its class Ghost's post_class computed from the Content API's record, the page's section roots inside it and the header's outside — `class 'post no-image post-access-paid' (expected 'post no-im` | yes |
| `/on-typography-and-restraint/` | exactly one <article>, its class Ghost's post_class computed from the Content API's record, the page's section roots inside it and the header's outside — `class 'post tag-craft tag-field-notes featured' (expected 'p` | yes |
| `/` | <body>'s class carries Ghost's template class (home-template) and never the bare class post — `home-template` | yes |
| `/page/2/` | <body>'s class carries Ghost's template class (paged) and never the bare class post — `paged` | yes |
| `/probe-gated-post/` | <body>'s class carries Ghost's template class (post-template) and never the bare class post — `post-template` | yes |
| `/on-typography-and-restraint/` | <body>'s class carries Ghost's template class (post-template) and never the bare class post — `post-template tag-craft tag-field-notes` | yes |
| `/tag/craft/` | <body>'s class carries Ghost's template class (tag-template tag-craft) and never the bare class post — `tag-template tag-craft` | yes |
| `/tag/craft/page/2/` | <body>'s class carries Ghost's template class (tag-template tag-craft paged) and never the bare class post — `tag-template tag-craft paged` | yes |
| `/author/umang/` | <body>'s class carries Ghost's template class (author-template author-umang) and never the bare class post — `author-template author-umang` | yes |
| `/author/umang/page/2/` | <body>'s class carries Ghost's template class (author-template author-umang paged) and never the bare class post — `author-template author-umang paged` | yes |
| `/` | <head> carries Ghost's generator meta once and Portal's portal.min.js script once — {{ghost_head}}'s — `generator 1, portal.min.js 1` | yes |
| `/page/2/` | <head> carries Ghost's generator meta once and Portal's portal.min.js script once — {{ghost_head}}'s — `generator 1, portal.min.js 1` | yes |
| `/probe-gated-post/` | <head> carries Ghost's generator meta once and Portal's portal.min.js script once — {{ghost_head}}'s — `generator 1, portal.min.js 1` | yes |
| `/on-typography-and-restraint/` | <head> carries Ghost's generator meta once and Portal's portal.min.js script once — {{ghost_head}}'s — `generator 1, portal.min.js 1` | yes |
| `/tag/craft/` | <head> carries Ghost's generator meta once and Portal's portal.min.js script once — {{ghost_head}}'s — `generator 1, portal.min.js 1` | yes |
| `/tag/craft/page/2/` | <head> carries Ghost's generator meta once and Portal's portal.min.js script once — {{ghost_head}}'s — `generator 1, portal.min.js 1` | yes |
| `/author/umang/` | <head> carries Ghost's generator meta once and Portal's portal.min.js script once — {{ghost_head}}'s — `generator 1, portal.min.js 1` | yes |
| `/author/umang/page/2/` | <head> carries Ghost's generator meta once and Portal's portal.min.js script once — {{ghost_head}}'s — `generator 1, portal.min.js 1` | yes |
| `/` | CONTROL — / carries at least one data-portal, so the Portal row reads something — `3 found` | yes |
| `/` | every data-portal on / names a page both majors' Portal opens (PORTAL_PAGE) — `3: signin, signup` | yes |
| `/content/images/size/w750/format/webp/2026/10/inflozo-probe-rendition.png` | the WebP rendition every srcset candidate asks for answers 200 as image/webp at its own path — `HTTP 200 at /content/images/size/w750/format/webp/2026/10/in` | yes |
| `/content/images/size/w751/format/webp/2026/10/inflozo-probe-rendition.png` | CONTROL — size/w751/format/webp/, a width no theme declares, is redirected to the original — `HTTP 200 at /content/images/2026/10/inflozo-probe-rendition.` | yes |
| `/` | A1 #1's More label prints nav.more — Ghost's answer for a key no shipped locale file holds (Story 7.12 ships en.json) — `'nav.more'` | yes |
| `/` | A4 #13's eyebrow reads exactly the typed words — gscan's four brace-free error words among them, written inert — `'Page172baeb29785aa13 currency_symbol @site.lang @labs.membe` | yes |

### (b) The paywall mechanism — two hand-written probe themes, signed out

Both carry `partials/content-cta.hbs` with this run's marker and invoke `content-cta` nowhere. `inflozo-probe-paywall` invokes one other partial from `default.hbs`; `inflozo-probe-paywall-control` is the same theme with that line removed.

| Page | Row | Held |
|---|---|---|
| `/probe-gated-post/` | CONTROL — the Content API says the post is not public — `visibility 'paid'` | yes |
| `/probe-gated-post/ (inflozo-probe-paywall)` | CONTROL — the read is this theme's, signed out — `HTTP 200` | yes |
| `/probe-gated-post/ (inflozo-probe-paywall)` | one other partial invoked from default.hbs, no content-cta invocation: the theme's content-cta.hbs renders, Ghost's own does not — `marker rendered, gh-post-upgrade-cta absent` | yes |
| `/probe-gated-post/ (inflozo-probe-paywall-control)` | CONTROL — the read is this theme's, signed out — `HTTP 200` | yes |
| `/probe-gated-post/ (inflozo-probe-paywall-control)` | CONTROL — no partial invoked anywhere: Ghost's own gh-post-upgrade-cta renders, the theme's does not — `gh-post-upgrade-cta rendered, marker absent` | yes |

### (c) Ghost 6's own checker against the gate — three probe uploads, none activated

`inflozo-probe-gate-pilot` is the compiled pilot theme with no scaffold; `inflozo-probe-gate-fatal` adds `custom-probe-fatal.hbs` invoking `{{> "no-such-partial"}}`; `inflozo-probe-gate-cascade` adds `config.custom.probe_setting`, a two-option select whose `visibility` is `"true"`, read once in `default.hbs`. Each row compares T1's answer with `runGscan(files, 6)` and `gscanGate` on the same files. The Ghost 5 half is DW-326's; gscan 4.49.7 judged the same trees locally: `inflozo-probe-gate-pilot` blocked — theme_check_rule GS050-CSS-KGWF, theme_check_rule GS050-CSS-KGWW, page_switch_unused GS110-NO-MISSING-PAGE-BUILDER-USAGE; `inflozo-probe-gate-fatal` blocked — theme_check_rule GS005-TPL-ERR, theme_check_rule GS050-CSS-KGWF, theme_check_rule GS050-CSS-KGWW, page_switch_unused GS110-NO-MISSING-PAGE-BUILDER-USAGE; `inflozo-probe-gate-cascade` blocked — package_check_failed GS010-PJ-PARSE, theme_check_rule GS050-CSS-KGWF, theme_check_rule GS050-CSS-KGWW, page_switch_unused GS110-NO-MISSING-PAGE-BUILDER-USAGE.

| Page | Row | Held |
|---|---|---|
| `inflozo-probe-gate-pilot` | CONTROL — the active theme read back after the probe is the site's own: no probe was activated — `'casper' (before 'casper')` | yes |
| `inflozo-probe-gate-pilot` | T1 answers 200 and installs it: no result is fatal — `HTTP 200, 'inflozo-probe-gate-pilot'` | yes |
| `inflozo-probe-gate-pilot` | the errors on its theme record carry the same codes and fatal flags as runGscan(files, 6)'s — `T1 [('GS050-CSS-KGWF', False), ('GS050-CSS-KGWW', False)] · ` | yes |
| `inflozo-probe-gate-pilot` | its warnings: Ghost empties them in production (validate.js), so [] is that premise; any it returns match the gate's — `T1 [] · gate [('GS110-NO-MISSING-PAGE-BUILDER-USAGE', False)` | yes |
| `inflozo-probe-gate-pilot` | CONTROL — the gate's raw errors carry the two GS050 widths, so the comparison reads something — `[('GS050-CSS-KGWF', False), ('GS050-CSS-KGWW', False)]` | yes |
| `inflozo-probe-gate-fatal` | CONTROL — the active theme read back after the probe is the site's own: no probe was activated — `'casper' (before 'casper')` | yes |
| `inflozo-probe-gate-fatal` | CONTROL — the gate's raw errors carry GS005-TPL-ERR, fatal — `[('GS005-TPL-ERR', True), ('GS050-CSS-KGWF', False), ('GS050` | yes |
| `inflozo-probe-gate-fatal` | T1 answers 422 ThemeValidationError: a fatal result refuses the theme — `HTTP 422, 'ThemeValidationError'` | yes |
| `inflozo-probe-gate-fatal` | its errorDetails.errors carry the gate's codes and fatal flags — GS005-TPL-ERR fatal, with the two GS050s — `T1 [('GS005-TPL-ERR', True), ('GS050-CSS-KGWF', False), ('GS` | yes |
| `inflozo-probe-gate-fatal` | gscanGate's verdict is blocked — `['theme_check_rule GS005-TPL-ERR', 'theme_check_rule GS050-C` | yes |
| `inflozo-probe-gate-fatal` | GET themes/ lists no such theme after the 422 — `3 theme(s) listed` | yes |
| `inflozo-probe-gate-cascade` | CONTROL — the active theme read back after the probe is the site's own: no probe was activated — `'casper' (before 'casper')` | yes |
| `inflozo-probe-gate-cascade` | T1 answers 200 and installs it: no result is fatal — `HTTP 200, 'inflozo-probe-gate-cascade'` | yes |
| `inflozo-probe-gate-cascade` | the errors on its theme record carry the same codes and fatal flags as runGscan(files, 6)'s — `T1 [('GS010-PJ-AUT-EM-REQ', False), ('GS010-PJ-AUT-EM-VAL', ` | yes |
| `inflozo-probe-gate-cascade` | its warnings: Ghost empties them in production (validate.js), so [] is that premise; any it returns match the gate's — `T1 [] · gate [('GS010-PJ-CUST-THEME-SETTINGS-DESCRIPTION-LEN` | yes |
| `inflozo-probe-gate-cascade` | CONTROL — the gate's raw report carries GS010-PJ-PARSE and the cascade — `['GS010-PJ-AUT-EM-REQ', 'GS010-PJ-AUT-EM-VAL', 'GS010-PJ-CUS` | yes |
| `inflozo-probe-gate-cascade` | gscanGate returns one package_check_failed naming probe_setting, and no GS010-PJ-* finding — `Ghost's theme check can't read when theme setting “probe_set` | yes |
| `inflozo-probe-gate-cascade` | CONTROL — the active theme's custom settings read the same before and after — `10 setting(s)` | yes |

### (d) The quality gate against Ghost's own pages — the pilots as T1 renders them

axe-core, the version `QUALITY_RULES` follows, runs `QUALITY_RULES`' own axe ids in jsdom over `/`, `/page/2/`, a post, the busiest tag and the busiest author, as Ghost served them under the compiled theme; each page's heading levels are compared with `readPages`' alternatives for its template, consecutive repeats collapsed (a repeat's body, which the gate reads once, renders once per post).

| Page | Row | Held |
|---|---|---|
| `local` | CONTROL — the gate gave the uploaded tree an empty verdict before anything uploaded — `no finding` | yes |
| `local` | CONTROL — axe-core 4.12.1 runs QUALITY_RULES' own axe ids — `nested-interactive, html-has-lang, meta-viewport, image-alt,` | yes |
| `/` | axe-core reports no violation of QUALITY_RULES' axe ids on Ghost's rendered page (home.hbs), as the gate's empty verdict says — `none` | yes |
| `/` | its heading levels are one of the gate's alternatives for home.hbs (consecutive repeats collapsed) — `h1 h2 h3 h2 · gate ['h1 h2 h3 h2']` | yes |
| `/page/2/` | axe-core reports no violation of QUALITY_RULES' axe ids on Ghost's rendered page (index.hbs), as the gate's empty verdict says — `none` | yes |
| `/page/2/` | its heading levels are one of the gate's alternatives for index.hbs (consecutive repeats collapsed) — `h2 h3 · gate ['h2 h3']` | yes |
| `/probe-gated-post/` | axe-core reports no violation of QUALITY_RULES' axe ids on Ghost's rendered page (post.hbs), as the gate's empty verdict says — `none` | yes |
| `/probe-gated-post/` | its heading levels are one of the gate's alternatives for post.hbs (consecutive repeats collapsed) — `h1 h2 · gate ['h1 h2']` | yes |
| `/tag/craft/` | axe-core reports no violation of QUALITY_RULES' axe ids on Ghost's rendered page (tag.hbs), as the gate's empty verdict says — `none` | yes |
| `/tag/craft/` | its heading levels are one of the gate's alternatives for tag.hbs (consecutive repeats collapsed) — `h2 h3 · gate ['h2 h3']` | yes |
| `/author/umang/` | axe-core reports no violation of QUALITY_RULES' axe ids on Ghost's rendered page (author.hbs), as the gate's empty verdict says — `none` | yes |
| `/author/umang/` | its heading levels are one of the gate's alternatives for author.hbs (consecutive repeats collapsed) — `none · gate ['']` | yes |

### (e) The probe — `inflozo-probe-quality`: the pilots, plus an `<h4>` and an `<a href="#"></a>` after A24 #1's `<h1>` in `post.hbs`

| Page | Row | Held |
|---|---|---|
| `local` | the gate reports exactly heading_skip and name_missing for post.hbs on the probe tree — `warning heading_skip post.hbs,post.hbs; warning name_missing` | yes |
| `inflozo-probe-quality` | CONTROL — the active theme read back after the probe is the site's own — `'casper' (before 'casper')` | yes |
| `/probe-gated-post/` | CONTROL — the read is the probe's own: its planted heading carries this run's nonce — `HTTP 200` | yes |
| `/probe-gated-post/` | axe-core reports exactly heading-order and link-name on Ghost's rendered probe post — `heading-order, link-name` | yes |

### (f) The negative control — Ghost 6.58.0's own Casper and Source, through `tools/quality-gate.mjs`

Paper's pack and an empty library (a theme Inflozo did not compile has none, so the required set is `REQUIRED_TEMPLATES`). Every finding is shown at its line in the theme's own source. Their stylesheets, through the root `stylelint.config.mjs` (FR-G8's floor), warned: casper 5.12.1 (`assets/built/screen.css`) `inflozo/motion-gated` ×2, `inflozo/prefix-pairs` ×1, `max-nesting-depth` ×1, `plugin/use-baseline` ×6, `property-disallowed-list` ×25, `selector-pseudo-element-disallowed-list` ×8; source 1.7.1 (`assets/built/screen.css`) `inflozo/motion-gated` ×2, `inflozo/prefix-pairs` ×2, `plugin/use-baseline` ×1, `property-disallowed-list` ×19, `selector-pseudo-element-disallowed-list` ×5 — recorded, never gated: Ghost's themes are not held to Inflozo's floor.

| Page | Row | Held |
|---|---|---|
| `casper 5.12.1` | CONTROL — gscan 6.4.2 at v6, its own Ghost's checker, passes it 0/0 — `0/0` | yes |
| `casper 5.12.1` | it fails at least one rule of the quality gate — `6 finding(s)` | yes |
| `casper 5.12.1` | error build_leftover (build-leftover) is real: its line in the theme's own source — `partials/icons/loader.hbs: no template invokes it (25 templa` | yes |
| `casper 5.12.1` | error build_leftover (build-leftover) is real: its line in the theme's own source — `partials/icons/rss.hbs: no template invokes it (25 templates` | yes |
| `casper 5.12.1` | error language_missing (html-has-lang) is real: its line in the theme's own source — `error.hbs:16: <html>` | yes |
| `casper 5.12.1` | warning heading_skip (heading-order) is real: its line in the theme's own source — `error.hbs:54: <h3>{{t "Theme errors"}}</h3>` | yes |
| `casper 5.12.1` | warning heading_skip (heading-order) is real: its line in the theme's own source — `post.hbs:50: <h4 class="author-name">{{authors}}</h4>` | yes |
| `casper 5.12.1` | warning name_missing (link-name) is real: its line in the theme's own source — `author.hbs:54: <a class="author-profile-social-link" href="{` | yes |
| `source 1.7.1` | CONTROL — gscan 6.4.2 at v6, its own Ghost's checker, passes it 0/0 — `0/0` | yes |
| `source 1.7.1` | it fails at least one rule of the quality gate — `8 finding(s)` | yes |
| `source 1.7.1` | error build_leftover (build-leftover) is real: its line in the theme's own source — `partials/icons/checkmark.hbs: no template invokes it (42 tem` | yes |
| `source 1.7.1` | error build_leftover (build-leftover) is real: its line in the theme's own source — `partials/icons/fire.hbs: no template invokes it (42 template` | yes |
| `source 1.7.1` | error build_leftover (build-leftover) is real: its line in the theme's own source — `partials/icons/rss.hbs: no template invokes it (42 templates` | yes |
| `source 1.7.1` | error markup_invalid (duplicate-id) is real: its line in the theme's own source — `partials/icons/lock.hbs:1: <svg xmlns="http://www.w3.org/200` | yes |
| `source 1.7.1` | error markup_invalid (one-main) is real: its line in the theme's own source — `partials/components/post-list.hbs:18: <main class="gh-main">` | yes |
| `source 1.7.1` | warning heading_skip (heading-order) is real: its line in the theme's own source — `post.hbs:35: <h4 class="gh-article-author-name">{{authors}}<` | yes |
| `source 1.7.1` | warning name_missing (link-name) is real: its line in the theme's own source — `author.hbs:23: <a class="gh-author-social-link" href="{{soci` | yes |
| `source 1.7.1` | warning name_missing (link-name) is real: its line in the theme's own source — `post.hbs:30: <a href="{{url}}">{{> "icons/avatar"}}</a>` | yes |

### (g) Promoted settings — `inflozo-probe-custom-settings`: the pilots with A4 #13's switch and choice, its Sub, A17 #1's Title, the accent and the controls fixture's picture promoted (Story 7.10)

Four trees compiled under one name, each gated 0/0 on both pinned gscans before anything uploaded: `start` (each setting at the start the canvas holds), `restarted` (A4 #13's Headline size moved to Display on the canvas), `without_sub` (Sub no longer promoted) and `bare` (nothing promoted), deployed in that story's order; each change made through `PUT /ghost/api/admin/custom_theme_settings/`, with the accent `#1A2B3C` and the picture `/content/images/2026/10/inflozo-probe-rendition.png`. The run began and ended by activating `bare`, so the probe's stored user settings were cleared before the theme was deleted (Ghost deletes a theme's files, never its settings); since Story 7.11 every tree also declares the three dark built-ins, which `bare` declares too, so they were put back to their starts instead.

| Page | Row | Held |
|---|---|---|
| `custom_theme_settings` | CONTROL — the probe theme declaring no user setting lists only the three dark built-ins, at their starts, so every value read below is this run's — `{'color_scheme': 'Auto', 'dark_accent_color': '#E0805A', 'da` | yes |
| `/` | CONTROL — / serves this run's promoted theme — `page word found` | yes |
| `custom_theme_settings` | `show_the_button` listed at its start — `type 'boolean', value True, start True` | yes |
| `custom_theme_settings` | `headline_size` listed at its start — `type 'select', value 'Large', start 'Large'` | yes |
| `custom_theme_settings` | `sub` listed at its start — `type 'text', value 'Orbit Weekly is a letter about the small` | yes |
| `custom_theme_settings` | `title` listed at its start — `type 'text', value 'Everything Orbit Weekly published this s` | yes |
| `custom_theme_settings` | `accent_colour` listed at its start — `type 'color', value '#D96C3F', start '#D96C3F'` | yes |
| `custom_theme_settings` | `picture` listed at its start — `type 'image', value None, start None` | yes |
| `custom_theme_settings` | `color_scheme` listed at its start — `type 'select', value 'Auto', start 'Auto'` | yes |
| `custom_theme_settings` | `dark_accent_color` listed at its start — `type 'color', value '#E0805A', start '#E0805A'` | yes |
| `custom_theme_settings` | `dark_logo` listed at its start — `type 'image', value None, start None` | yes |
| `/` | the switch and the choice draw their start — `data-primary-action="on" data-headline-size="large"` | yes |
| `/` | CONTROL — the secondary action, which follows the promoted primary (its disabledBy), is on while the primary is — `data-primary-action="on" data-secondary-action="on"` | yes |
| `/` | the promoted rich text prints its start, its words alone — `Orbit Weekly is a letter about the small web — the sites peo` | yes |
| `/` | the promoted title prints its start — `Everything Orbit Weekly published this spring` | yes |
| `/` | `--setting-accent` is the pack's light accent — `#D96C3F` | yes |
| `/` | a picture setting unset, on a section with no picture of its own: the element is left out — `no <img class="cx__picture">` | yes |
| `/` | Headline size set to Medium in Ghost: the root reads medium — `data-headline-size="medium"` | yes |
| `/` | Sub changed in Ghost: the page prints Ghost's words — `Sub 172baeb29785aa13` | yes |
| `/` | Title changed in Ghost: the page prints Ghost's words — `Title 172baeb29785aa13` | yes |
| `/` | the accent changed in Ghost: `--setting-accent` carries it — `#1A2B3C` | yes |
| `/` | a picture chosen in Ghost: the section shows it — `<img class="cx__picture" alt="Cargo cranes over a harbour at` | yes |
| `/` | the button off hides Headline size in Ghost: its reader draws the start — `data-primary-action="off" data-headline-size="large"` | yes |
| `/` | the primary off in Ghost: the secondary action follows it off, so it never stands alone (a4/13's disabledBy) — `data-primary-action="off" data-secondary-action="off"` | yes |
| `custom_theme_settings` | CONTROL — Ghost still stores Medium, so the start above is the hidden setting's — `Medium` | yes |
| `/` | Sub emptied in Ghost: the line is left out — `absent` | yes |
| `custom_theme_settings` | Sub emptied in Ghost is held empty — `''` | yes |
| `custom_theme_settings` | a redeploy whose canvas starts at Display keeps the stored Medium — `default 'Display', value 'Medium'` | yes |
| `custom_theme_settings` | and every other value Ghost holds stays — the emptied Sub still empty, never its start again — `accent '#1A2B3C', sub None, unchanged ['accent_colour', 'col` | yes |
| `custom_theme_settings` | a deploy without Sub: Ghost no longer lists it — `['accent_colour', 'color_scheme', 'dark_accent_color', 'dark` | yes |
| `custom_theme_settings` | promoted again and deployed: Sub returns at its start, not the value set before — `Orbit Weekly is a letter about the small web — the sites peo` | yes |

### (h) The three dark built-ins — `inflozo-probe-dark-built-ins`: the pilots with no user setting, compiled Light only and then Light + Dark (Story 7.11)

Two trees, each gated 0/0 on both pinned gscans with an empty quality verdict before anything uploaded, their `default.hbs` byte-identical (no special case): Color scheme starts on Light and on Auto. Each change was made through `PUT /ghost/api/admin/custom_theme_settings/` — Auto, Dark, the Dark accent color `#3366FF`, the Dark logo `https://static.ghost.org/v5.0.0/images/publication-cover.jpg` and Light — with the site's logo set to `https://ghost6.inflozo.com/content/images/2026/10/inflozo-probe-rendition.png` for the run through `PUT /ghost/api/admin/settings/` and restored after. Chromium (the repository's Playwright) read `/` as a visitor's browser does on a light and a dark device.

| Page | Row | Held |
|---|---|---|
| `custom_theme_settings` | CONTROL — the probe lists exactly the three built-ins — `['color_scheme', 'dark_accent_color', 'dark_logo']` | yes |
| `custom_theme_settings` | `color_scheme` listed at its Light only start — `type 'select', value 'Light', default 'Light'` | yes |
| `custom_theme_settings` | `dark_accent_color` listed at its Light only start — `type 'color', value '#E0805A', default '#E0805A'` | yes |
| `custom_theme_settings` | `dark_logo` listed at its Light only start — `type 'image', value None, default None` | yes |
| `/` | CONTROL — / serves this run's theme — `page word found` | yes |
| `/` | a Light only site starts pinned Light: <body> carries scheme-light — `['scheme-light']` | yes |
| `/` | Color scheme set to Auto in Ghost: no scheme class — `none` | yes |
| `/` | Color scheme set to Dark in Ghost: <body> carries scheme-dark — `['scheme-dark']` | yes |
| `/ (light device)` | CONTROL — Chromium reads this run's theme — `HTTP 200` | yes |
| `/ (light device)` | CONTROL — the media query reports the emulated device — `False` | yes |
| `/ (light device)` | CONTROL — with the stylesheets off `--accent` reads empty, so the values below are the theme's — `''` | yes |
| `/ (light device)` | pinned Dark: the page resolves dark on either device — the dark ground and the dark accent Ghost seeded — `pins ['scheme-dark'], --bg-page #171511, --accent #E0805A` | yes |
| `/ (dark device)` | CONTROL — Chromium reads this run's theme — `HTTP 200` | yes |
| `/ (dark device)` | CONTROL — the media query reports the emulated device — `True` | yes |
| `/ (dark device)` | CONTROL — with the stylesheets off `--accent` reads empty, so the values below are the theme's — `''` | yes |
| `/ (dark device)` | pinned Dark: the page resolves dark on either device — the dark ground and the dark accent Ghost seeded — `pins ['scheme-dark'], --bg-page #171511, --accent #E0805A` | yes |
| `/` | Dark accent color set in Ghost: the head's settings <style> carries it — `present` | yes |
| `/ (light device)` | pinned Dark: `--accent` is the colour set in Ghost — `#3366FF` | yes |
| `/` | Dark logo set, the site has no logo: no picture carries the stamp and the header draws its wordmark — `dark logo in the head, stamp none, wordmark drawn` | yes |
| `/` | the site has a logo: the header's logo picture carries the stamp — `stamped` | yes |
| `/` | Dark logo set in Ghost: the head's settings <style> carries it as a url() — `present` | yes |
| `/ (light device)` | pinned Dark: the logo picture draws the Dark logo, its own `src` still Ghost's logo — `content url("https://static.ghost.org/v5.0.0/images/publicat` | yes |
| `/ (light device)` | pinned Light: the logo picture draws Ghost's logo — `content` is `normal` — `pins ['scheme-light'], content normal, src https://ghost6.in` | yes |
| `/ (dark device)` | pinned Light: the logo picture draws Ghost's logo — `content` is `normal` — `pins ['scheme-light'], content normal, src https://ghost6.in` | yes |
| `custom_theme_settings` | a Light + Dark deploy (start Auto) keeps the stored Light — `default 'Auto', value 'Light'` | yes |
| `custom_theme_settings` | and keeps the Dark accent color and the Dark logo set in Ghost — `'#3366FF', 'https://static.ghost.org/v5.0.0/images/publicati` | yes |
| `/` | so the redeployed site is still pinned Light — `['scheme-light']` | yes |
| `settings` | CONTROL — the site's logo read back as it was before the run (no logo read as none in either spelling) — `None (before '')` | yes |

*(Story 7.11's Review, 2026-10-14 — how to read the start rows.)* The run puts the three built-ins to their starts before
it lists them, because Ghost keeps a deleted theme's stored values under its name; so each row's **value** reads back that
put, its **default** is Ghost's own reading of the start the theme declared, and "a Light only site starts pinned Light"
means the page with Color scheme at its Light only start. Ghost seeding a NEW key from its default is §78's row (Medium
kept under a new start of Display). The recorder's wording says so from its next run, which also asserts the put-back as a
CONTROL, refuses to start while the site's logo is still the probe's picture, and puts nothing back unless the probe is
the active theme.

### What it means

- **Every theme carries the three dark built-ins, and each works the moment it is changed in Ghost.** A Light only site started pinned Light; Color scheme set to Auto wrote no class and set to Dark pinned the page dark on a light device and a dark one alike; the Dark accent color reached the head and `--accent` in dark; and the Dark logo replaced Ghost's logo in dark while the picture drew Ghost's own in light — each on the next load, with no redeploy. Deployed again as Light + Dark, the site kept every value Ghost stored, so it stayed pinned Light (Question 2, which Story 7.18's Pre-flight says).
- **A promoted setting reaches Ghost's own Design panel and the page reads it.** Every key Inflozo declared was listed at the start the canvas holds; a switch, a choice, two texts, the accent and a picture each changed in Ghost and the page followed; a choice its condition hides drew its start while Ghost still stored the other value; and a text emptied in Ghost left the page. A redeploy with a new start kept every stored value, and a deploy that left a key out made Ghost forget it — promoted again, it came back at its start (Questions 1 and 2, as ruled).
- **The quality gate reads a theme as Ghost renders it.** On the five pages read, axe-core found nothing the gate's empty verdict did not already say, and every page's heading levels were one of the gate's alternatives for its template. With a heading skip and a nameless link planted, axe-core on Ghost's own page and the gate on the files named exactly those two.
- **Ghost's own themes pass gscan and fail this gate.** Casper and Source score 0/0 on their own Ghost's checker, and each fails at least one quality rule — every finding shown at its line in their source. That is the gap FR-J17 exists for: gscan certifies a Ghost theme, not a good one.
- **A customer's words never trip Ghost's checker, and visitors read them as typed.** The four words gscan counts as errors with no brace at all were typed into A4 #13's eyebrow and `currency_symbol` into every layer name; the templates carried each with one character as its HTML code, the gate found nothing on either checker, and `/` read the eyebrow back exactly as typed.
- **Ghost 6's own checker answers as the gate says.** On the same files, the errors on T1's theme record — or, for the fatal probe, in its 422 `ThemeValidationError` — carried the codes and `fatal` flags `runGscan` gave; a fatal result refused the theme and left nothing installed, while non-fatal errors installed it. T1 returned no warnings, as Ghost empties them in production, so the page switch the gate warns on is never Ghost's to show. The cascade probe reported every `package.json` rule broken on T1, and the gate said it as one sentence naming `probe_setting`.
- **Each post's page sits in Ghost's article.** The gated post, signed out, and the newest public post (`/on-typography-and-restraint/`) each carried one `<article>` around the page's sections, with the header outside, and its class was Ghost's `post_class` exactly as computed from the Content API's record — ending ` post-access-…` on the gated post (`post no-image post-access-paid`) and with nothing after it on the public one. So a site owner's own CSS can style a members-only, featured or tagged post. Nothing in Ghost styles these classes itself.
- **Ghost's helpers sit where Ghost expects them.** Every page's `<body>` carried Ghost's template class and never the bare `post`, and every `<head>` carried Ghost's generator meta and Portal's script once each — `{{ghost_head}}`'s, since the theme writes neither.
- **Every `data-portal` on `/` opens a real Portal page** (3 read, each matching `PORTAL_PAGE`).
- **Pictures are offered as WebP.** The rendition every `srcset` candidate asks for was served at its own path as `image/webp`, while a width no theme declares was redirected to the original; `src` keeps the picture's own format.
- **Labels go through `{{t}}`, and the language file is still to come.** A1 #1's More label printed `nav.more`, Ghost's answer for a key no shipped locale file holds; Story 7.12 ships `en.json` and its run turns it to "More". No visitor sees this: nothing deploys before Story 7.18.
- **The theme's script reaches the page as built.** `/`'s head carried `main.js`'s tag once, `defer`, in the form `{{asset}}` resolves to, and its address answered with a JavaScript type and the compiled bytes — so `core` loads on every page without holding it up.
- **The theme carries its own fonts, and Ghost serves them as built.** Each font address in the page's own `<style>` answered `font/woff2` with the bytes `pool.json` records, and each preload `href` was, verbatim, one face's `src` — one `{{asset}}` address, so the preload is the fetch. No visitor's browser asks a font host.
- **The licences travel with the fonts**, served at the root as compiled.
- **`screen.css` is served as compiled**, byte for byte: AD-18's two Ghost font variables (so a font picked in Ghost Admin wins, and GS051 is answered with no scaffold), the canvas's base, and A4 #13's dark rules on the hook its root carries — the key the editor hashes for Home's page 1.
- **Every standard template ships.** An untouched Tag page compiled from its Synthesis Default and rendered its feed; a designed Tag page 2 rendered its own design inside `{{#is "paged"}}` while page 1 kept the default; an Author page whose one feed is hidden rendered its layout alone.
- **FR-H2's guard is Ghost's to read.** The author's page 2 carried `noindex` in its `<head>` and its page 1 did not; the tag's page 2, which has a feed, carried none. Ghost's own canonical on that page 2 is the page's own URL, so a theme canonical "to page 1" would have been a second, contradicting one.
- **`<main id="site-main">` wraps the page alone**, once on every page, with the header outside it — Story 9.1's skip link lands there.
- **A missing `error.hbs` is Ghost's own error page**, served with a 404 and none of the theme's styles (Question 1, until Epic 10 brings an error design).
- **The paywall partial wins whenever a template invokes any partial**, with no explicit `{{> "content-cta"}}`; with no partial invoked, Ghost's own call to action shows. §15b's library rule is corrected (its dated note).
- **Stories 7.1's and 7.2's rows still hold** on the larger tree: user text inert, comments shipped to no visitor, `package.json` read whole, and its `cards.min.css` hash equals the site theme's, whose `card_assets` is `true`.
- **What this does NOT say.** The scaffold is the later stories' (7.13, 10.79), nothing here deployed through Inflozo's own path (Story 7.18), no paywall was compiled (no paywall design exists until Story 10.107), and Ghost 5's half is DW-326's, at Story 15.7 (R-238: T3 retired). No `cards.js` was uploaded: the pilots design no card, so a real Ghost first serves it with Story 7.13's first designed card; that excluding a card drops Ghost's own script is read in source (Story 7.5's Facts 1), not on a page. What `main.js` does in a browser is `core.test.mjs`'s and §42's, not a page read here. Ghost's post labels sit on each post's own page only, never on a card in a list (Story 7.6's Question 1, ruled option 1), so no list was read for them; gscan's deprecation rules are the local gate's, not a page read. Two shapes the compiler writes were not rendered here (Story 7.3's review, 2026-10-08): the compiled `page.hbs` (the stand-in was uploaded; Story 10.79's run renders the compiler's own), and the guard's comma list — the pilots guard `author` alone, so `{{#is "index, tag, author"}}` and the `index` and `tag` contexts rest on `helpers/is.js` (split on `,`, OR) read in source, not on a page read. Story 7.4's dark rule was read as served, never drawn: which mode a visitor sees is the token block's, held in Chromium by the keyboard gate (`mode.spec.mjs`), and the strip's soundness is CI's (`cssFailures`), not a page read.

## 80. The locale files under Ghost's own Publication Language — `en.json` on every theme and the language's file beside it, read exactly by name with `en.json` the fallback, and a label 5.4.3 cannot parse erroring every page that shows it and no other — beside the three dark built-ins in Ghost's own Design panel — a Light only site starting pinned Light, Color scheme, the Dark accent color and the Dark logo each changed in Ghost and drawn on the next load, and Ghost keeping each stored value across a Light + Dark redeploy — beside promoted settings: every kind at the canvas's start, a change per kind reaching the page, a hidden setting drawing its start, Ghost keeping a value across a new start and forgetting a dropped key — beside the emitted-theme quality gate: axe-core on Ghost's own pages agreeing with `qualityGate`, a planted probe named by both, and Ghost's Casper and Source as its negative control, beside the gscan gate, a customer's words inert to gscan and the pilots compiled with Ghost's article, WebP `srcset`s, `main.js`, Paper's fonts, their licences, a section's dark hook, every standard template and the paywall mechanism, rendered by Ghost, T1 · 2026-10-15

**Command.** `python3 tools/probe/record-theme-assembly.py` — three theme uploads (the compiled pilots, then two hand-written paywall probes), each activated, the previous theme restored and the probe theme deleted in a `finally` that encloses the upload (DW-332), both read back; Story 7.8's quality probe (the pilots plus a planted heading skip and a nameless link), activated, then restored and deleted the same way; Story 7.7's three probe uploads (the compiled pilots unscaffolded, a fatal probe, a cascade probe), none activated, each deleted in a `finally` that encloses its upload and the active theme read back after each; Story 7.10's probe theme (`inflozo-probe-custom-settings`), uploaded and activated for each tree it deploys — the bare theme, `start`, `restarted`, `without_sub`, `start` again and the bare theme to clear it — its own `custom_theme_settings` written through Ghost's API and cleared by activating it with nothing declared, then restored and deleted the same way; Story 7.11's probe theme (`inflozo-probe-dark-built-ins`), uploaded and activated Light only and then Light + Dark, its three built-ins written through Ghost's API and put back to their starts before it was deleted, and the site's logo set to the run's picture for the Dark logo rows, then restored and read back; Story 7.12's probe theme (`inflozo-probe-locales`), uploaded and activated four times (the German pilots, `valid`, `broken_default`, `broken_post`) with the site's Publication Language set to `de`, `fr` and `de` through `PUT /ghost/api/admin/settings/`, then the locale put back and read back and the theme restored and deleted the same way; the one `w750` rendition and the one `w750` WebP rendition Ghost saves the first time it is asked for each; no content, no other site setting and no key written. The picture is `/content/images/2026/10/inflozo-probe-rendition.png`. T1 only (R-238); the Ghost 5 half is DW-326's, at Story 15.7. §70 to §79 are Stories 7.1's to 7.11's records; this re-runs their rows beside Story 7.12's. Ghost 6.58.0's npm tarball (`https://registry.npmjs.org/ghost/-/ghost-6.58.0.tgz`) is read, never installed, for Casper and Source.

**Why.** Story 7.3's compiler resolves every standard template through `designate`, `synthesize` and `pageTwoStack`, writes an archive's designed page 2 inside `{{#is "paged"}}`, wraps `{{{body}}}` in `<main id="site-main">`, puts FR-H2's `noindex` guard in `default.hbs`'s head, and leaves out an untouched `error.hbs` the library cannot fill (Question 1, ruled option 1). It writes a designed paywall as `partials/content-cta.hbs` with no explicit `{{> "content-cta"}}`, on the strength of a source reading that corrects §15b. Story 7.4's ships the pairing's pool woff2 files in `assets/fonts/`, preloads the two roman faces and writes their `@font-face` rules in `default.hbs`'s head through one `{{asset}}` address each, puts each family's licence at the root, and writes `screen.css` as the token block — AD-18's two `--gh-font-*` variables, then A4 #13's dark override on its hook — the canvas's base, and each design's sheet stripped to what its placed roots reach. Story 7.5's writes `assets/js/main.js` — `core` and each declared module with a file, `core` alone on the pilots, whose `nav-drawer` and `member-form` have no file yet and ship at rest — behind one `defer` tag in `default.hbs`'s head after the stylesheet, and `README.md`'s Scripts section. Story 7.6's wraps the sections of every template whose matrix row opens `{{#post}}` in `POST_ARTICLE` — `<article class="{{post_class}}{{#unless access}} post-access-{{visibility}}{{/unless}}">` — and asks Ghost for WebP in every `srcset` candidate (`format="webp"`); since Story 7.12 every theme ships `locales/en.json`, so a `{{t}}` label prints its English where §75 printed its key. Story 7.7's gate, `gscanGate` (`@inflozo/theme-compiler/gate`), runs each Ghost major's own pinned gscan over a compiled theme and maps it through one table (AD-24); the runtime's escaper and the boundary comment write gscan's brace-free trigger words inert (AD-36), so the page word carried the four error words after its nonce and the layer word `currency_symbol`. `check-snapshots` holds the tree in CI; this is a real Ghost reading it. Gate — the product's own, `gscanGate` (gscan reads `.js` too, so `main.js` is checked; §74 and §75 said otherwise, and carry a dated correction), with the scaffold (`cards.css`, Story 7.13's two widths alone — AD-18's lines left it, so `screen.css` answers GS051; the stand-in `page.hbs`, Story 10.79's, for GS110): Ghost 5 via gscan 4.49.7 at `v5` — 0 errors / 0 warnings · Ghost 6 via gscan 6.4.2 at `v6` — 0 errors / 0 warnings.

**The tree uploaded** (28 files): `author.hbs`, `default.hbs`, `home.hbs`, `index.hbs`, `post.hbs`, `tag.hbs`, `assets/css/screen.css`, `assets/js/main.js`, `README.md`, `package.json`, 6 font files — `assets/fonts/fraunces-roman-latin-ext.woff2`, `assets/fonts/fraunces-roman-latin.woff2`, `assets/fonts/inter-italic-latin-ext.woff2`, `assets/fonts/inter-italic-latin.woff2`, `assets/fonts/inter-roman-latin-ext.woff2`, `assets/fonts/inter-roman-latin.woff2` — the licences `LICENSE-fraunces.txt`, `LICENSE-inter.txt`, and 7 partials — `partials/post-card.hbs`, `partials/sections/default/header-layerae389d6f105c3316-currency-symbol.hbs`, `partials/sections/home/latest-post-layerae389d6f105c3316-currency-symbol.hbs`, `partials/sections/post/post-header-layerae389d6f105c3316-currency-symbol.hbs`, `partials/sections/shared/newsletter-p-idleakleakpsitetitle-layerae389d6f105c3316-curr.hbs`, `partials/sections/shared/post-grid-layerae389d6f105c3316-currency-symbol.hbs`, `partials/sections/tag/post-grid-layerae389d6f105c3316-currency-symbol.hbs` — compiled; then the scaffold, `assets/css/cards.css` and `page.hbs`. `package.json` was handed `inflozo-probe-theme-assembly` · `1.0.0` · "The five pilots, compiled" and `posts_per_page` 8 (T1 publishes 33 posts; the tag `craft` 9 and the author `umang` 12, each the busiest of its kind).

**The controls, each of which voids the run:** the layer word is in the uploaded templates and the hostile layer name in the uploaded `home.hbs`, so their absence from the pages is the comments' doing; the `noindex` meta is in the uploaded `default.hbs` and no `error.hbs` was uploaded; every page read was this run's theme (`/` by its page word, the others by the same `screen.css` asset hash); every page 2 read answered 200; under the site's own theme (`casper`), its `package` carries no marker and no 750 width, and `w750` was redirected to the original; after activation, `w751` was redirected to the original; a font and a licence the theme does not carry answered 404, so each 200 read was the file's own; A17 #1's root carried no hook, so A4 #13's is the override's doing; `main.js` and its tag were in the uploaded tree, and a script the theme does not carry answered 404, so the 200 read at the tag's address was `main.js`'s own; the uploaded `post.hbs` carried the article and every uploaded `srcset` candidate asked for WebP, no uploaded file wrote a generator meta or named `portal.min.js`, and `locales/en.json` and no other locale file was uploaded; the Content API said the gated post is not public and the other post is; `/` carried at least one `data-portal`; and `size/w751/format/webp/` was redirected to the original. For the paywall: the Content API says the post is not public, each read carried its own theme's marker, and the control theme rendered Ghost's own call to action. Story 7.7's: the uploaded templates carried each typed word's inert form and none raw, and the local gate gave the scaffolded tree an empty verdict on both checkers; for the three probes, the active theme read back after each was the site's own, the gate's raw report carried what each probe plants (the two `GS050`s, `GS005-TPL-ERR` fatal, `GS010-PJ-PARSE` with the cascade), and the active theme's custom settings read the same before and after the cascade probe. Every one held.

### (a) The compiled pilots — T1 `ghost6.inflozo.com` (6.58.0), locale `en`

| Page | Row | Held |
|---|---|---|
| `theme casper` | CONTROL — the site theme's package carries no marker — `keys ['name', 'description', 'demo', 'version', 'engines', '` | yes |
| `theme casper` | CONTROL — the site theme declares no 750 width — `widths [30, 100, 300, 600, 1000, 2000]` | yes |
| `/content/images/size/w750/2026/10/inflozo-probe-rendition.png` | CONTROL — under the site theme, w750 is redirected to the original — `HTTP 200 at /content/images/2026/10/inflozo-probe-rendition.` | yes |
| `/` | CONTROL — under the site theme, ghost_head links cards.min.css — `card_assets True, ?v=Jw0334E-A8vpuWdm` | yes |
| `/` | the page word (in A4 #13's eyebrow on Home) is on the page — `Pageae389d6f105c3316` | yes |
| `/` | every placed section's root class, once each, in doc order — `['a1-1', 'a4-13', 'a17-1', 'a22-1'] (expected ['a1-1', 'a4-1` | yes |
| `/` | no `{{` in the HTML — `absent` | yes |
| `/` | no `}}` in the HTML — `absent` | yes |
| `/` | no `{{!--` in the HTML — `absent` | yes |
| `/` | no C0 character in the HTML — `absent` | yes |
| `/` | no layer word in the HTML — `absent` | yes |
| `/` | A22 #1's hostile text as its literal characters — `Write {{title}} or {{#if @member}}yes{{/if}} here` | yes |
| `/` | A22 #1's hostile text as its literal characters — `A path C:\{{x}}, a "quote", an 'apostrophe' and <b>angle bra` | yes |
| `/` | A22 #1's hostile text as its literal characters — `Close it: }} and }}} and {{{ and {{!-- too` | yes |
| `/` | `<html lang>` is the site's locale — `'en' (site 'en')` | yes |
| `/` | CONTROL — this run's theme (screen.css asset hash) — `vT6cbidmLYWUG17S` | yes |
| `/page/2/` | every placed section's root class, once each, in doc order — `['a1-1', 'a17-1'] (expected ['a1-1', 'a17-1'])` | yes |
| `/page/2/` | no `{{` in the HTML — `absent` | yes |
| `/page/2/` | no `}}` in the HTML — `absent` | yes |
| `/page/2/` | no `{{!--` in the HTML — `absent` | yes |
| `/page/2/` | no C0 character in the HTML — `absent` | yes |
| `/page/2/` | no layer word in the HTML — `absent` | yes |
| `/page/2/` | `<html lang>` is the site's locale — `'en' (site 'en')` | yes |
| `/page/2/` | CONTROL — this run's theme (screen.css asset hash) — `vT6cbidmLYWUG17S` | yes |
| `/probe-gated-post/` | every placed section's root class, once each, in doc order — `['a1-1', 'a24-1', 'a22-1'] (expected ['a1-1', 'a24-1', 'a22-` | yes |
| `/probe-gated-post/` | no `{{` in the HTML — `absent` | yes |
| `/probe-gated-post/` | no `}}` in the HTML — `absent` | yes |
| `/probe-gated-post/` | no `{{!--` in the HTML — `absent` | yes |
| `/probe-gated-post/` | no C0 character in the HTML — `absent` | yes |
| `/probe-gated-post/` | no layer word in the HTML — `absent` | yes |
| `/probe-gated-post/` | A22 #1's hostile text as its literal characters — `Write {{title}} or {{#if @member}}yes{{/if}} here` | yes |
| `/probe-gated-post/` | A22 #1's hostile text as its literal characters — `A path C:\{{x}}, a "quote", an 'apostrophe' and <b>angle bra` | yes |
| `/probe-gated-post/` | A22 #1's hostile text as its literal characters — `Close it: }} and }}} and {{{ and {{!-- too` | yes |
| `/probe-gated-post/` | `<html lang>` is the site's locale — `'en' (site 'en')` | yes |
| `/probe-gated-post/` | CONTROL — this run's theme (screen.css asset hash) — `vT6cbidmLYWUG17S` | yes |
| `/on-typography-and-restraint/` | every placed section's root class, once each, in doc order — `['a1-1', 'a24-1', 'a22-1'] (expected ['a1-1', 'a24-1', 'a22-` | yes |
| `/on-typography-and-restraint/` | no `{{` in the HTML — `absent` | yes |
| `/on-typography-and-restraint/` | no `}}` in the HTML — `absent` | yes |
| `/on-typography-and-restraint/` | no `{{!--` in the HTML — `absent` | yes |
| `/on-typography-and-restraint/` | no C0 character in the HTML — `absent` | yes |
| `/on-typography-and-restraint/` | no layer word in the HTML — `absent` | yes |
| `/on-typography-and-restraint/` | `<html lang>` is the site's locale — `'en' (site 'en')` | yes |
| `/on-typography-and-restraint/` | CONTROL — this run's theme (screen.css asset hash) — `vT6cbidmLYWUG17S` | yes |
| `/tag/craft/` | every placed section's root class, once each, in doc order — `['a1-1', 'a17-1'] (expected ['a1-1', 'a17-1'])` | yes |
| `/tag/craft/` | no `{{` in the HTML — `absent` | yes |
| `/tag/craft/` | no `}}` in the HTML — `absent` | yes |
| `/tag/craft/` | no `{{!--` in the HTML — `absent` | yes |
| `/tag/craft/` | no C0 character in the HTML — `absent` | yes |
| `/tag/craft/` | no layer word in the HTML — `absent` | yes |
| `/tag/craft/` | `<html lang>` is the site's locale — `'en' (site 'en')` | yes |
| `/tag/craft/` | CONTROL — this run's theme (screen.css asset hash) — `vT6cbidmLYWUG17S` | yes |
| `/tag/craft/page/2/` | every placed section's root class, once each, in doc order — `['a1-1', 'a17-1'] (expected ['a1-1', 'a17-1'])` | yes |
| `/tag/craft/page/2/` | no `{{` in the HTML — `absent` | yes |
| `/tag/craft/page/2/` | no `}}` in the HTML — `absent` | yes |
| `/tag/craft/page/2/` | no `{{!--` in the HTML — `absent` | yes |
| `/tag/craft/page/2/` | no C0 character in the HTML — `absent` | yes |
| `/tag/craft/page/2/` | no layer word in the HTML — `absent` | yes |
| `/tag/craft/page/2/` | `<html lang>` is the site's locale — `'en' (site 'en')` | yes |
| `/tag/craft/page/2/` | CONTROL — this run's theme (screen.css asset hash) — `vT6cbidmLYWUG17S` | yes |
| `/author/umang/` | every placed section's root class, once each, in doc order — `['a1-1'] (expected ['a1-1'])` | yes |
| `/author/umang/` | no `{{` in the HTML — `absent` | yes |
| `/author/umang/` | no `}}` in the HTML — `absent` | yes |
| `/author/umang/` | no `{{!--` in the HTML — `absent` | yes |
| `/author/umang/` | no C0 character in the HTML — `absent` | yes |
| `/author/umang/` | no layer word in the HTML — `absent` | yes |
| `/author/umang/` | `<html lang>` is the site's locale — `'en' (site 'en')` | yes |
| `/author/umang/` | CONTROL — this run's theme (screen.css asset hash) — `vT6cbidmLYWUG17S` | yes |
| `/author/umang/page/2/` | every placed section's root class, once each, in doc order — `['a1-1'] (expected ['a1-1'])` | yes |
| `/author/umang/page/2/` | no `{{` in the HTML — `absent` | yes |
| `/author/umang/page/2/` | no `}}` in the HTML — `absent` | yes |
| `/author/umang/page/2/` | no `{{!--` in the HTML — `absent` | yes |
| `/author/umang/page/2/` | no C0 character in the HTML — `absent` | yes |
| `/author/umang/page/2/` | no layer word in the HTML — `absent` | yes |
| `/author/umang/page/2/` | `<html lang>` is the site's locale — `'en' (site 'en')` | yes |
| `/author/umang/page/2/` | CONTROL — this run's theme (screen.css asset hash) — `vT6cbidmLYWUG17S` | yes |
| `theme inflozo-probe-theme-assembly` | GET themes/ returns the compiled package.json, marker included — `inflozo=True, keys ['name', 'description', 'version', 'engin` | yes |
| `/` | Home lists exactly posts_per_page A17 #1 cells — `8 cells (posts_per_page 8)` | yes |
| `/page/5/` | the last page answers 200 (33 posts over 8) — `HTTP 200` | yes |
| `/page/6/` | the page past the last answers 404 — `HTTP 404` | yes |
| `/content/images/size/w750/2026/10/inflozo-probe-rendition.png` | w750, a width only this theme declares, is served at its path — `HTTP 200 at /content/images/size/w750/2026/10/inflozo-probe-` | yes |
| `/content/images/size/w751/2026/10/inflozo-probe-rendition.png` | CONTROL — w751, a width no theme declares, is redirected to the original — `HTTP 200 at /content/images/2026/10/inflozo-probe-rendition.` | yes |
| `/` | cards.min.css's hash equals the site theme's: every card, as Ghost's own default gives it — `Jw0334E-A8vpuWdm (site theme Jw0334E-A8vpuWdm)` | yes |
| `/tag/craft/page/2/ /author/umang/page/2/` | CONTROL — every page 2 read answers 200 — `HTTP 200, 200` | yes |
| `/tag/craft/` | the tag's page 1, untouched, draws its Synthesis Default's A17 #1 at per-row three — `data-per-row='three'` | yes |
| `/tag/craft/page/2/` | the tag's page 2, designed, draws its own A17 #1 at per-row two — the {{#is "paged"}} split — `data-per-row='two'` | yes |
| `/author/umang/page/2/` | the author's page 2 (no visible feed) carries the noindex meta inside <head> — `present` | yes |
| `/author/umang/` | the author's page 1 carries no noindex meta — `absent` | yes |
| `/tag/craft/page/2/` | the tag's page 2 (a visible feed) carries no noindex meta — `absent` | yes |
| `/author/umang/page/2/` | Ghost's own canonical is the page's own URL, once — so the theme writes none — `['https://ghost6.inflozo.com/author/umang/page/2/']` | yes |
| `/ae389d6f105c3316-missing/` | a missing page answers 404 with Ghost's own error page and none of this theme's screen.css (no error.hbs) — `HTTP 404, error-content in it, screen.css absent` | yes |
| `/` | exactly one <main id="site-main">, the page's section roots inside it and the header's outside — `before ['a1-1'], inside ['a4-13', 'a17-1', 'a22-1'] (expecte` | yes |
| `/page/2/` | exactly one <main id="site-main">, the page's section roots inside it and the header's outside — `before ['a1-1'], inside ['a17-1'] (expected ['a1-1'], ['a17-` | yes |
| `/probe-gated-post/` | exactly one <main id="site-main">, the page's section roots inside it and the header's outside — `before ['a1-1'], inside ['a24-1', 'a22-1'] (expected ['a1-1'` | yes |
| `/on-typography-and-restraint/` | exactly one <main id="site-main">, the page's section roots inside it and the header's outside — `before ['a1-1'], inside ['a24-1', 'a22-1'] (expected ['a1-1'` | yes |
| `/tag/craft/` | exactly one <main id="site-main">, the page's section roots inside it and the header's outside — `before ['a1-1'], inside ['a17-1'] (expected ['a1-1'], ['a17-` | yes |
| `/tag/craft/page/2/` | exactly one <main id="site-main">, the page's section roots inside it and the header's outside — `before ['a1-1'], inside ['a17-1'] (expected ['a1-1'], ['a17-` | yes |
| `/author/umang/` | exactly one <main id="site-main">, the page's section roots inside it and the header's outside — `before ['a1-1'], inside [] (expected ['a1-1'], [])` | yes |
| `/author/umang/page/2/` | exactly one <main id="site-main">, the page's section roots inside it and the header's outside — `before ['a1-1'], inside [] (expected ['a1-1'], [])` | yes |
| `/` | <head> carries the compiled preloads, each as="font" type="font/woff2" crossorigin, each href verbatim the src of one @font-face rule in the page's own <style> — `2 preload(s), 6 src(s): fraunces-roman-latin.woff2, inter-ro` | yes |
| `/` | every font file the theme ships is a face the page names — `6 faced, 6 shipped` | yes |
| `/assets/fonts/ae389d6f105c3316.woff2` | CONTROL — a font the theme does not carry answers 404 — `HTTP 404` | yes |
| `/LICENSE-ae389d6f105c3316.txt` | CONTROL — a licence the theme does not carry answers 404 — `HTTP 404` | yes |
| `/assets/fonts/fraunces-roman-latin.woff2` | a font address answers 200 as font/woff2 with pool.json's sha256 — `HTTP 200, font/woff2, sha256 equal` | yes |
| `/assets/fonts/fraunces-roman-latin-ext.woff2` | a font address answers 200 as font/woff2 with pool.json's sha256 — `HTTP 200, font/woff2, sha256 equal` | yes |
| `/assets/fonts/inter-roman-latin.woff2` | a font address answers 200 as font/woff2 with pool.json's sha256 — `HTTP 200, font/woff2, sha256 equal` | yes |
| `/assets/fonts/inter-roman-latin-ext.woff2` | a font address answers 200 as font/woff2 with pool.json's sha256 — `HTTP 200, font/woff2, sha256 equal` | yes |
| `/assets/fonts/inter-italic-latin.woff2` | a font address answers 200 as font/woff2 with pool.json's sha256 — `HTTP 200, font/woff2, sha256 equal` | yes |
| `/assets/fonts/inter-italic-latin-ext.woff2` | a font address answers 200 as font/woff2 with pool.json's sha256 — `HTTP 200, font/woff2, sha256 equal` | yes |
| `/LICENSE-fraunces.txt` | the family's licence, as compiled — `HTTP 200, 4390 bytes` | yes |
| `/LICENSE-inter.txt` | the family's licence, as compiled — `HTTP 200, 4376 bytes` | yes |
| `/assets/css/screen.css` | the served screen.css equals the compiled one, byte for byte — `HTTP 200, 29687 bytes` | yes |
| `/assets/css/screen.css` | it carries both var(--gh-font-…) forms, the base rule and the hook's rules — `dc5d8b50` | yes |
| `/` | A4 #13's root carries the hook computed here, hookOf(sectionKey('home', …)) — `<section class="a4-13" data-card-side="right" data-show-tag=` | yes |
| `/` | CONTROL — A17 #1's root carries no hook — `<section class="a17-1" data-per-row="three" data-ratio="land` | yes |
| `/` | <head> carries the theme's script tag once, as Ghost renders MAIN_JS_TAG: <script defer src="/assets/js/main.js?v=…"></script> — `1 found ['/assets/js/main.js?v=y0yorz4xLOlBeS6Z']` | yes |
| `/assets/js/main.js` | main.js answers 200 with a JavaScript content type (as served) — `HTTP 200, 'application/javascript; charset=UTF-8'` | yes |
| `/assets/js/main.js` | its body is the compiled main.js, byte for byte — `7309 bytes served, 7309 compiled` | yes |
| `/assets/js/ae389d6f105c3316.js` | CONTROL — a script the theme does not carry answers 404 — `HTTP 404` | yes |
| `every 200 page` | each page read carries the tag once in its head — core loads on every page — `/: 1, /page/2/: 1, /probe-gated-post/: 1, /on-typography-and` | yes |
| `/probe-gated-post/` | CONTROL — the Content API says the gated post is not public — `visibility 'paid'` | yes |
| `/on-typography-and-restraint/` | CONTROL — the Content API says the newest public post is public — `visibility 'public'` | yes |
| `/probe-gated-post/` | exactly one <article>, its class Ghost's post_class computed from the Content API's record, the page's section roots inside it and the header's outside — `class 'post no-image post-access-paid' (expected 'post no-im` | yes |
| `/on-typography-and-restraint/` | exactly one <article>, its class Ghost's post_class computed from the Content API's record, the page's section roots inside it and the header's outside — `class 'post tag-craft tag-field-notes featured' (expected 'p` | yes |
| `/` | <body>'s class carries Ghost's template class (home-template) and never the bare class post — `home-template` | yes |
| `/page/2/` | <body>'s class carries Ghost's template class (paged) and never the bare class post — `paged` | yes |
| `/probe-gated-post/` | <body>'s class carries Ghost's template class (post-template) and never the bare class post — `post-template` | yes |
| `/on-typography-and-restraint/` | <body>'s class carries Ghost's template class (post-template) and never the bare class post — `post-template tag-craft tag-field-notes` | yes |
| `/tag/craft/` | <body>'s class carries Ghost's template class (tag-template tag-craft) and never the bare class post — `tag-template tag-craft` | yes |
| `/tag/craft/page/2/` | <body>'s class carries Ghost's template class (tag-template tag-craft paged) and never the bare class post — `tag-template tag-craft paged` | yes |
| `/author/umang/` | <body>'s class carries Ghost's template class (author-template author-umang) and never the bare class post — `author-template author-umang` | yes |
| `/author/umang/page/2/` | <body>'s class carries Ghost's template class (author-template author-umang paged) and never the bare class post — `author-template author-umang paged` | yes |
| `/` | <head> carries Ghost's generator meta once and Portal's portal.min.js script once — {{ghost_head}}'s — `generator 1, portal.min.js 1` | yes |
| `/page/2/` | <head> carries Ghost's generator meta once and Portal's portal.min.js script once — {{ghost_head}}'s — `generator 1, portal.min.js 1` | yes |
| `/probe-gated-post/` | <head> carries Ghost's generator meta once and Portal's portal.min.js script once — {{ghost_head}}'s — `generator 1, portal.min.js 1` | yes |
| `/on-typography-and-restraint/` | <head> carries Ghost's generator meta once and Portal's portal.min.js script once — {{ghost_head}}'s — `generator 1, portal.min.js 1` | yes |
| `/tag/craft/` | <head> carries Ghost's generator meta once and Portal's portal.min.js script once — {{ghost_head}}'s — `generator 1, portal.min.js 1` | yes |
| `/tag/craft/page/2/` | <head> carries Ghost's generator meta once and Portal's portal.min.js script once — {{ghost_head}}'s — `generator 1, portal.min.js 1` | yes |
| `/author/umang/` | <head> carries Ghost's generator meta once and Portal's portal.min.js script once — {{ghost_head}}'s — `generator 1, portal.min.js 1` | yes |
| `/author/umang/page/2/` | <head> carries Ghost's generator meta once and Portal's portal.min.js script once — {{ghost_head}}'s — `generator 1, portal.min.js 1` | yes |
| `/` | CONTROL — / carries at least one data-portal, so the Portal row reads something — `3 found` | yes |
| `/` | every data-portal on / names a page both majors' Portal opens (PORTAL_PAGE) — `3: signin, signup` | yes |
| `/content/images/size/w750/format/webp/2026/10/inflozo-probe-rendition.png` | the WebP rendition every srcset candidate asks for answers 200 as image/webp at its own path — `HTTP 200 at /content/images/size/w750/format/webp/2026/10/in` | yes |
| `/content/images/size/w751/format/webp/2026/10/inflozo-probe-rendition.png` | CONTROL — size/w751/format/webp/, a width no theme declares, is redirected to the original — `HTTP 200 at /content/images/2026/10/inflozo-probe-rendition.` | yes |
| `/` | A1 #1's More label prints en.json's English — §75's `nav.more`, Ghost's answer for a key no locale file held, turned by Story 7.12 — `'More'` | yes |
| `/` | A4 #13's eyebrow reads exactly the typed words — gscan's four brace-free error words among them, written inert — `'Pageae389d6f105c3316 currency_symbol @site.lang @labs.membe` | yes |

### (b) The paywall mechanism — two hand-written probe themes, signed out

Both carry `partials/content-cta.hbs` with this run's marker and invoke `content-cta` nowhere. `inflozo-probe-paywall` invokes one other partial from `default.hbs`; `inflozo-probe-paywall-control` is the same theme with that line removed.

| Page | Row | Held |
|---|---|---|
| `/probe-gated-post/` | CONTROL — the Content API says the post is not public — `visibility 'paid'` | yes |
| `/probe-gated-post/ (inflozo-probe-paywall)` | CONTROL — the read is this theme's, signed out — `HTTP 200` | yes |
| `/probe-gated-post/ (inflozo-probe-paywall)` | one other partial invoked from default.hbs, no content-cta invocation: the theme's content-cta.hbs renders, Ghost's own does not — `marker rendered, gh-post-upgrade-cta absent` | yes |
| `/probe-gated-post/ (inflozo-probe-paywall-control)` | CONTROL — the read is this theme's, signed out — `HTTP 200` | yes |
| `/probe-gated-post/ (inflozo-probe-paywall-control)` | CONTROL — no partial invoked anywhere: Ghost's own gh-post-upgrade-cta renders, the theme's does not — `gh-post-upgrade-cta rendered, marker absent` | yes |

### (c) Ghost 6's own checker against the gate — three probe uploads, none activated

`inflozo-probe-gate-pilot` is the compiled pilot theme with no scaffold; `inflozo-probe-gate-fatal` adds `custom-probe-fatal.hbs` invoking `{{> "no-such-partial"}}`; `inflozo-probe-gate-cascade` adds `config.custom.probe_setting`, a two-option select whose `visibility` is `"true"`, read once in `default.hbs`. Each row compares T1's answer with `runGscan(files, 6)` and `gscanGate` on the same files. The Ghost 5 half is DW-326's; gscan 4.49.7 judged the same trees locally: `inflozo-probe-gate-pilot` blocked — theme_check_rule GS050-CSS-KGWF, theme_check_rule GS050-CSS-KGWW, page_switch_unused GS110-NO-MISSING-PAGE-BUILDER-USAGE; `inflozo-probe-gate-fatal` blocked — theme_check_rule GS005-TPL-ERR, theme_check_rule GS050-CSS-KGWF, theme_check_rule GS050-CSS-KGWW, page_switch_unused GS110-NO-MISSING-PAGE-BUILDER-USAGE; `inflozo-probe-gate-cascade` blocked — package_check_failed GS010-PJ-PARSE, theme_check_rule GS050-CSS-KGWF, theme_check_rule GS050-CSS-KGWW, page_switch_unused GS110-NO-MISSING-PAGE-BUILDER-USAGE.

| Page | Row | Held |
|---|---|---|
| `inflozo-probe-gate-pilot` | CONTROL — the active theme read back after the probe is the site's own: no probe was activated — `'casper' (before 'casper')` | yes |
| `inflozo-probe-gate-pilot` | T1 answers 200 and installs it: no result is fatal — `HTTP 200, 'inflozo-probe-gate-pilot'` | yes |
| `inflozo-probe-gate-pilot` | the errors on its theme record carry the same codes and fatal flags as runGscan(files, 6)'s — `T1 [('GS050-CSS-KGWF', False), ('GS050-CSS-KGWW', False)] · ` | yes |
| `inflozo-probe-gate-pilot` | its warnings: Ghost empties them in production (validate.js), so [] is that premise; any it returns match the gate's — `T1 [] · gate [('GS110-NO-MISSING-PAGE-BUILDER-USAGE', False)` | yes |
| `inflozo-probe-gate-pilot` | CONTROL — the gate's raw errors carry the two GS050 widths, so the comparison reads something — `[('GS050-CSS-KGWF', False), ('GS050-CSS-KGWW', False)]` | yes |
| `inflozo-probe-gate-fatal` | CONTROL — the active theme read back after the probe is the site's own: no probe was activated — `'casper' (before 'casper')` | yes |
| `inflozo-probe-gate-fatal` | CONTROL — the gate's raw errors carry GS005-TPL-ERR, fatal — `[('GS005-TPL-ERR', True), ('GS050-CSS-KGWF', False), ('GS050` | yes |
| `inflozo-probe-gate-fatal` | T1 answers 422 ThemeValidationError: a fatal result refuses the theme — `HTTP 422, 'ThemeValidationError'` | yes |
| `inflozo-probe-gate-fatal` | its errorDetails.errors carry the gate's codes and fatal flags — GS005-TPL-ERR fatal, with the two GS050s — `T1 [('GS005-TPL-ERR', True), ('GS050-CSS-KGWF', False), ('GS` | yes |
| `inflozo-probe-gate-fatal` | gscanGate's verdict is blocked — `['theme_check_rule GS005-TPL-ERR', 'theme_check_rule GS050-C` | yes |
| `inflozo-probe-gate-fatal` | GET themes/ lists no such theme after the 422 — `3 theme(s) listed` | yes |
| `inflozo-probe-gate-cascade` | CONTROL — the active theme read back after the probe is the site's own: no probe was activated — `'casper' (before 'casper')` | yes |
| `inflozo-probe-gate-cascade` | T1 answers 200 and installs it: no result is fatal — `HTTP 200, 'inflozo-probe-gate-cascade'` | yes |
| `inflozo-probe-gate-cascade` | the errors on its theme record carry the same codes and fatal flags as runGscan(files, 6)'s — `T1 [('GS010-PJ-AUT-EM-REQ', False), ('GS010-PJ-AUT-EM-VAL', ` | yes |
| `inflozo-probe-gate-cascade` | its warnings: Ghost empties them in production (validate.js), so [] is that premise; any it returns match the gate's — `T1 [] · gate [('GS010-PJ-CUST-THEME-SETTINGS-DESCRIPTION-LEN` | yes |
| `inflozo-probe-gate-cascade` | CONTROL — the gate's raw report carries GS010-PJ-PARSE and the cascade — `['GS010-PJ-AUT-EM-REQ', 'GS010-PJ-AUT-EM-VAL', 'GS010-PJ-CUS` | yes |
| `inflozo-probe-gate-cascade` | gscanGate returns one package_check_failed naming probe_setting, and no GS010-PJ-* finding — `Ghost's theme check can't read when theme setting “probe_set` | yes |
| `inflozo-probe-gate-cascade` | CONTROL — the active theme's custom settings read the same before and after — `10 setting(s)` | yes |

### (d) The quality gate against Ghost's own pages — the pilots as T1 renders them

axe-core, the version `QUALITY_RULES` follows, runs `QUALITY_RULES`' own axe ids in jsdom over `/`, `/page/2/`, a post, the busiest tag and the busiest author, as Ghost served them under the compiled theme; each page's heading levels are compared with `readPages`' alternatives for its template, consecutive repeats collapsed (a repeat's body, which the gate reads once, renders once per post).

| Page | Row | Held |
|---|---|---|
| `local` | CONTROL — the gate gave the uploaded tree an empty verdict before anything uploaded — `no finding` | yes |
| `local` | CONTROL — axe-core 4.12.1 runs QUALITY_RULES' own axe ids — `nested-interactive, html-has-lang, meta-viewport, image-alt,` | yes |
| `/` | axe-core reports no violation of QUALITY_RULES' axe ids on Ghost's rendered page (home.hbs), as the gate's empty verdict says — `none` | yes |
| `/` | its heading levels are one of the gate's alternatives for home.hbs (consecutive repeats collapsed) — `h1 h2 h3 h2 · gate ['h1 h2 h3 h2']` | yes |
| `/page/2/` | axe-core reports no violation of QUALITY_RULES' axe ids on Ghost's rendered page (index.hbs), as the gate's empty verdict says — `none` | yes |
| `/page/2/` | its heading levels are one of the gate's alternatives for index.hbs (consecutive repeats collapsed) — `h2 h3 · gate ['h2 h3']` | yes |
| `/probe-gated-post/` | axe-core reports no violation of QUALITY_RULES' axe ids on Ghost's rendered page (post.hbs), as the gate's empty verdict says — `none` | yes |
| `/probe-gated-post/` | its heading levels are one of the gate's alternatives for post.hbs (consecutive repeats collapsed) — `h1 h2 · gate ['h1 h2']` | yes |
| `/tag/craft/` | axe-core reports no violation of QUALITY_RULES' axe ids on Ghost's rendered page (tag.hbs), as the gate's empty verdict says — `none` | yes |
| `/tag/craft/` | its heading levels are one of the gate's alternatives for tag.hbs (consecutive repeats collapsed) — `h2 h3 · gate ['h2 h3']` | yes |
| `/author/umang/` | axe-core reports no violation of QUALITY_RULES' axe ids on Ghost's rendered page (author.hbs), as the gate's empty verdict says — `none` | yes |
| `/author/umang/` | its heading levels are one of the gate's alternatives for author.hbs (consecutive repeats collapsed) — `none · gate ['']` | yes |

### (e) The probe — `inflozo-probe-quality`: the pilots, plus an `<h4>` and an `<a href="#"></a>` after A24 #1's `<h1>` in `post.hbs`

| Page | Row | Held |
|---|---|---|
| `local` | the gate reports exactly heading_skip and name_missing for post.hbs on the probe tree — `warning heading_skip post.hbs,post.hbs; warning name_missing` | yes |
| `inflozo-probe-quality` | CONTROL — the active theme read back after the probe is the site's own — `'casper' (before 'casper')` | yes |
| `/probe-gated-post/` | CONTROL — the read is the probe's own: its planted heading carries this run's nonce — `HTTP 200` | yes |
| `/probe-gated-post/` | axe-core reports exactly heading-order and link-name on Ghost's rendered probe post — `heading-order, link-name` | yes |

### (f) The negative control — Ghost 6.58.0's own Casper and Source, through `tools/quality-gate.mjs`

Paper's pack and an empty library (a theme Inflozo did not compile has none, so the required set is `REQUIRED_TEMPLATES`). Every finding is shown at its line in the theme's own source. Their stylesheets, through the root `stylelint.config.mjs` (FR-G8's floor), warned: casper 5.12.1 (`assets/built/screen.css`) `inflozo/motion-gated` ×2, `inflozo/prefix-pairs` ×1, `max-nesting-depth` ×1, `plugin/use-baseline` ×6, `property-disallowed-list` ×25, `selector-pseudo-element-disallowed-list` ×8; source 1.7.1 (`assets/built/screen.css`) `inflozo/motion-gated` ×2, `inflozo/prefix-pairs` ×2, `plugin/use-baseline` ×1, `property-disallowed-list` ×19, `selector-pseudo-element-disallowed-list` ×5 — recorded, never gated: Ghost's themes are not held to Inflozo's floor.

| Page | Row | Held |
|---|---|---|
| `casper 5.12.1` | CONTROL — gscan 6.4.2 at v6, its own Ghost's checker, passes it 0/0 — `0/0` | yes |
| `casper 5.12.1` | it fails at least one rule of the quality gate — `6 finding(s)` | yes |
| `casper 5.12.1` | error build_leftover (build-leftover) is real: its line in the theme's own source — `partials/icons/loader.hbs: no template invokes it (25 templa` | yes |
| `casper 5.12.1` | error build_leftover (build-leftover) is real: its line in the theme's own source — `partials/icons/rss.hbs: no template invokes it (25 templates` | yes |
| `casper 5.12.1` | error language_missing (html-has-lang) is real: its line in the theme's own source — `error.hbs:16: <html>` | yes |
| `casper 5.12.1` | warning heading_skip (heading-order) is real: its line in the theme's own source — `error.hbs:54: <h3>{{t "Theme errors"}}</h3>` | yes |
| `casper 5.12.1` | warning heading_skip (heading-order) is real: its line in the theme's own source — `post.hbs:50: <h4 class="author-name">{{authors}}</h4>` | yes |
| `casper 5.12.1` | warning name_missing (link-name) is real: its line in the theme's own source — `author.hbs:54: <a class="author-profile-social-link" href="{` | yes |
| `source 1.7.1` | CONTROL — gscan 6.4.2 at v6, its own Ghost's checker, passes it 0/0 — `0/0` | yes |
| `source 1.7.1` | it fails at least one rule of the quality gate — `8 finding(s)` | yes |
| `source 1.7.1` | error build_leftover (build-leftover) is real: its line in the theme's own source — `partials/icons/checkmark.hbs: no template invokes it (42 tem` | yes |
| `source 1.7.1` | error build_leftover (build-leftover) is real: its line in the theme's own source — `partials/icons/fire.hbs: no template invokes it (42 template` | yes |
| `source 1.7.1` | error build_leftover (build-leftover) is real: its line in the theme's own source — `partials/icons/rss.hbs: no template invokes it (42 templates` | yes |
| `source 1.7.1` | error markup_invalid (duplicate-id) is real: its line in the theme's own source — `partials/icons/lock.hbs:1: <svg xmlns="http://www.w3.org/200` | yes |
| `source 1.7.1` | error markup_invalid (one-main) is real: its line in the theme's own source — `partials/components/post-list.hbs:18: <main class="gh-main">` | yes |
| `source 1.7.1` | warning heading_skip (heading-order) is real: its line in the theme's own source — `post.hbs:35: <h4 class="gh-article-author-name">{{authors}}<` | yes |
| `source 1.7.1` | warning name_missing (link-name) is real: its line in the theme's own source — `author.hbs:23: <a class="gh-author-social-link" href="{{soci` | yes |
| `source 1.7.1` | warning name_missing (link-name) is real: its line in the theme's own source — `post.hbs:30: <a href="{{url}}">{{> "icons/avatar"}}</a>` | yes |

### (g) Promoted settings — `inflozo-probe-custom-settings`: the pilots with A4 #13's switch and choice, its Sub, A17 #1's Title, the accent and the controls fixture's picture promoted (Story 7.10)

Four trees compiled under one name, each gated 0/0 on both pinned gscans before anything uploaded: `start` (each setting at the start the canvas holds), `restarted` (A4 #13's Headline size moved to Display on the canvas), `without_sub` (Sub no longer promoted) and `bare` (nothing promoted), deployed in that story's order; each change made through `PUT /ghost/api/admin/custom_theme_settings/`, with the accent `#1A2B3C` and the picture `/content/images/2026/10/inflozo-probe-rendition.png`. The run began and ended by activating `bare`, so the probe's stored user settings were cleared before the theme was deleted (Ghost deletes a theme's files, never its settings); since Story 7.11 every tree also declares the three dark built-ins, which `bare` declares too, so they were put back to their starts instead.

| Page | Row | Held |
|---|---|---|
| `custom_theme_settings` | CONTROL — the probe theme declaring no user setting lists only the three dark built-ins, at their starts, so every value read below is this run's — `{'color_scheme': 'Auto', 'dark_accent_color': '#E0805A', 'da` | yes |
| `/` | CONTROL — / serves this run's promoted theme — `page word found` | yes |
| `custom_theme_settings` | `show_the_button` listed at its start — `type 'boolean', value True, start True` | yes |
| `custom_theme_settings` | `headline_size` listed at its start — `type 'select', value 'Large', start 'Large'` | yes |
| `custom_theme_settings` | `sub` listed at its start — `type 'text', value 'Orbit Weekly is a letter about the small` | yes |
| `custom_theme_settings` | `title` listed at its start — `type 'text', value 'Everything Orbit Weekly published this s` | yes |
| `custom_theme_settings` | `accent_colour` listed at its start — `type 'color', value '#D96C3F', start '#D96C3F'` | yes |
| `custom_theme_settings` | `picture` listed at its start — `type 'image', value None, start None` | yes |
| `custom_theme_settings` | `color_scheme` listed at its start — `type 'select', value 'Auto', start 'Auto'` | yes |
| `custom_theme_settings` | `dark_accent_color` listed at its start — `type 'color', value '#E0805A', start '#E0805A'` | yes |
| `custom_theme_settings` | `dark_logo` listed at its start — `type 'image', value None, start None` | yes |
| `/` | the switch and the choice draw their start — `data-primary-action="on" data-headline-size="large"` | yes |
| `/` | CONTROL — the secondary action, which follows the promoted primary (its disabledBy), is on while the primary is — `data-primary-action="on" data-secondary-action="on"` | yes |
| `/` | the promoted rich text prints its start, its words alone — `Orbit Weekly is a letter about the small web — the sites peo` | yes |
| `/` | the promoted title prints its start — `Everything Orbit Weekly published this spring` | yes |
| `/` | `--setting-accent` is the pack's light accent — `#D96C3F` | yes |
| `/` | a picture setting unset, on a section with no picture of its own: the element is left out — `no <img class="cx__picture">` | yes |
| `/` | Headline size set to Medium in Ghost: the root reads medium — `data-headline-size="medium"` | yes |
| `/` | Sub changed in Ghost: the page prints Ghost's words — `Sub ae389d6f105c3316` | yes |
| `/` | Title changed in Ghost: the page prints Ghost's words — `Title ae389d6f105c3316` | yes |
| `/` | the accent changed in Ghost: `--setting-accent` carries it — `#1A2B3C` | yes |
| `/` | a picture chosen in Ghost: the section shows it — `<img class="cx__picture" alt="Cargo cranes over a harbour at` | yes |
| `/` | the button off hides Headline size in Ghost: its reader draws the start — `data-primary-action="off" data-headline-size="large"` | yes |
| `/` | the primary off in Ghost: the secondary action follows it off, so it never stands alone (a4/13's disabledBy) — `data-primary-action="off" data-secondary-action="off"` | yes |
| `custom_theme_settings` | CONTROL — Ghost still stores Medium, so the start above is the hidden setting's — `Medium` | yes |
| `/` | Sub emptied in Ghost: the line is left out — `absent` | yes |
| `custom_theme_settings` | Sub emptied in Ghost is held empty — `''` | yes |
| `custom_theme_settings` | a redeploy whose canvas starts at Display keeps the stored Medium — `default 'Display', value 'Medium'` | yes |
| `custom_theme_settings` | and every other value Ghost holds stays — the emptied Sub still empty, never its start again — `accent '#1A2B3C', sub None, unchanged ['accent_colour', 'col` | yes |
| `custom_theme_settings` | a deploy without Sub: Ghost no longer lists it — `['accent_colour', 'color_scheme', 'dark_accent_color', 'dark` | yes |
| `custom_theme_settings` | promoted again and deployed: Sub returns at its start, not the value set before — `Orbit Weekly is a letter about the small web — the sites peo` | yes |

### (h) The three dark built-ins — `inflozo-probe-dark-built-ins`: the pilots with no user setting, compiled Light only and then Light + Dark (Story 7.11)

Two trees, each gated 0/0 on both pinned gscans with an empty quality verdict before anything uploaded, their `default.hbs` byte-identical (no special case): Color scheme starts on Light and on Auto. Each change was made through `PUT /ghost/api/admin/custom_theme_settings/` — Auto, Dark, the Dark accent color `#3366FF`, the Dark logo `https://static.ghost.org/v5.0.0/images/publication-cover.jpg` and Light — with the site's logo set to `https://ghost6.inflozo.com/content/images/2026/10/inflozo-probe-rendition.png` for the run through `PUT /ghost/api/admin/settings/` and restored after. Chromium (the repository's Playwright) read `/` as a visitor's browser does on a light and a dark device.

| Page | Row | Held |
|---|---|---|
| `custom_theme_settings` | CONTROL — the probe lists exactly the three built-ins — `['color_scheme', 'dark_accent_color', 'dark_logo']` | yes |
| `custom_theme_settings` | `color_scheme` declared at its Light only start (Ghost's `default`) and put back to it — `type 'select', value 'Light', default 'Light'` | yes |
| `custom_theme_settings` | `dark_accent_color` declared at its Light only start (Ghost's `default`) and put back to it — `type 'color', value '#E0805A', default '#E0805A'` | yes |
| `custom_theme_settings` | `dark_logo` declared at its Light only start (Ghost's `default`) and put back to it — `type 'image', value None, default None` | yes |
| `/` | CONTROL — / serves this run's theme — `page word found` | yes |
| `/` | Color scheme at its Light only start: <body> carries scheme-light — `['scheme-light']` | yes |
| `/` | Color scheme set to Auto in Ghost: no scheme class — `none` | yes |
| `/` | Color scheme set to Dark in Ghost: <body> carries scheme-dark — `['scheme-dark']` | yes |
| `/ (light device)` | CONTROL — Chromium reads this run's theme — `HTTP 200` | yes |
| `/ (light device)` | CONTROL — the media query reports the emulated device — `False` | yes |
| `/ (light device)` | CONTROL — with the stylesheets off `--accent` reads empty, so the values below are the theme's — `''` | yes |
| `/ (light device)` | pinned Dark: the page resolves dark on either device — the dark ground and the dark accent Ghost seeded — `pins ['scheme-dark'], --bg-page #171511, --accent #E0805A` | yes |
| `/ (dark device)` | CONTROL — Chromium reads this run's theme — `HTTP 200` | yes |
| `/ (dark device)` | CONTROL — the media query reports the emulated device — `True` | yes |
| `/ (dark device)` | CONTROL — with the stylesheets off `--accent` reads empty, so the values below are the theme's — `''` | yes |
| `/ (dark device)` | pinned Dark: the page resolves dark on either device — the dark ground and the dark accent Ghost seeded — `pins ['scheme-dark'], --bg-page #171511, --accent #E0805A` | yes |
| `/` | Dark accent color set in Ghost: the head's settings <style> carries it — `present` | yes |
| `/ (light device)` | pinned Dark: `--accent` is the colour set in Ghost — `#3366FF` | yes |
| `/` | Dark logo set, the site has no logo: no picture carries the stamp and the header draws its wordmark — `dark logo in the head, stamp none, wordmark drawn` | yes |
| `/` | the site has a logo: the header's logo picture carries the stamp — `stamped` | yes |
| `/` | Dark logo set in Ghost: the head's settings <style> carries it as a url() — `present` | yes |
| `/ (light device)` | pinned Dark: the logo picture draws the Dark logo, its own `src` still Ghost's logo — `content url("https://static.ghost.org/v5.0.0/images/publicat` | yes |
| `/ (light device)` | pinned Light: the logo picture draws Ghost's logo — `content` is `normal` — `pins ['scheme-light'], content normal, src https://ghost6.in` | yes |
| `/ (dark device)` | pinned Light: the logo picture draws Ghost's logo — `content` is `normal` — `pins ['scheme-light'], content normal, src https://ghost6.in` | yes |
| `custom_theme_settings` | a Light + Dark deploy (start Auto) keeps the stored Light — `default 'Auto', value 'Light'` | yes |
| `custom_theme_settings` | and keeps the Dark accent color and the Dark logo set in Ghost — `'#3366FF', 'https://static.ghost.org/v5.0.0/images/publicati` | yes |
| `/` | so the redeployed site is still pinned Light — `['scheme-light']` | yes |
| `custom_theme_settings` | CONTROL — the probe's built-ins read back at their starts — `{'color_scheme': 'Light', 'dark_accent_color': '#E0805A', 'd` | yes |
| `settings` | CONTROL — the site's logo read back as it was before the run (no logo read as none in either spelling) — `None (before None)` | yes |

### (i) The locale files — `inflozo-probe-locales`: the pilots compiled in German with two overrides, and three probes made from it (Story 7.12)

Two trees compiled under one name, each gated 0/0 on both pinned gscans with an empty quality verdict before anything uploaded: German (`nav.more = "Mehr", post.reading_time = "{minutes} Min. Lesezeit"`; `en.json` and `de.json` with equal key sets) and Russian (Inter's whole faces beside Fraunces' latin pair, §D.b — gated locally only). Three probes were made from the German tree, never compiled: `valid` adds `<p class="probe-post-only">{{t "post.share"}}</p>` to `post.hbs` with "Teilen" in its `de.json`; `broken_default` puts `Mehr {` on `nav.more`, which A1 #1 prints in `default.hbs`'s header on every page; `broken_post` puts `Teilen {` on `post.share`, which only a post prints. The site's Publication Language was set through `PUT /ghost/api/admin/settings/` and put back.

| Page | Row | Held |
|---|---|---|
| `gscan 4.49.7` | gscan passes `broken_default`'s de.json — it parses JSON and reads no ICU, so only Inflozo's judge refuses the value — `0 error(s) / 0 warning(s)` | yes |
| `gscan 6.4.2` | gscan passes `broken_default`'s de.json — it parses JSON and reads no ICU, so only Inflozo's judge refuses the value — `0 error(s) / 0 warning(s)` | yes |
| `gscan 4.49.7` | gscan passes `broken_post`'s de.json — it parses JSON and reads no ICU, so only Inflozo's judge refuses the value — `0 error(s) / 0 warning(s)` | yes |
| `gscan 6.4.2` | gscan passes `broken_post`'s de.json — it parses JSON and reads no ICU, so only Inflozo's judge refuses the value — `0 error(s) / 0 warning(s)` | yes |
| `/` | CONTROL — this run's theme, under locale de (`<html lang>`) — `HTTP 200, lang 'de'` | yes |
| `/ (locale de)` | A1 #1's More label prints de.json's override — `'Mehr'` | yes |
| `/probe-gated-post/ (locale de)` | the post's reading time prints de.json's override — `HTTP 200, 'Min. Lesezeit' found` | yes |
| `/` | CONTROL — this run's theme, under locale fr (`<html lang>`) — `HTTP 200, lang 'fr'` | yes |
| `/ (locale fr)` | with no fr.json, the More label prints en.json's English — the file fallback — `'More'` | yes |
| `/ (valid)` | CONTROL — the valid twin answers 200 with its More label — `HTTP 200, 'Mehr'` | yes |
| `/probe-gated-post/ (valid)` | CONTROL — the valid twin answers 200 on a post with the planted label — `HTTP 200` | yes |
| `/probe-gated-post/ (valid)` | `'{minutes}' Min. Lesezeit` prints its placeholder filled, the apostrophes kept — as 5.4.3 (parser 2.1.3) and the shim print it locally, so 5.4.3 does not quote it — `"'0' Min. Lesezeit"` | yes |
| `/ (broken_default)` | `Mehr {` on a label default.hbs prints on every page: `/` errors — `HTTP 400 — '400 — [default.hbs] Expected "\'", ",", [0-9], o` | yes |
| `/probe-gated-post/ (broken_default)` | and so does a post — `HTTP 400 — '400 — [default.hbs] Expected "\'", ",", [0-9], o` | yes |
| `/probe-gated-post/ (broken_post)` | `Teilen {` on a label only a post prints: the post errors — `HTTP 400 — '400 — [post.hbs] Expected "\'", ",", [0-9], or a` | yes |
| `/ (broken_post)` | while `/`, which does not print it, answers 200 — "every page that shows it" — `HTTP 200` | yes |
| `settings` | CONTROL — the site's locale read back as it was before the run — `'en' (before 'en')` | yes |

### What it means

- **A theme speaks its project's language, under Ghost's own setting.** With the Publication Language `de`, Ghost read `locales/de.json` and printed the overrides; with `fr`, which no file names, it printed `en.json`'s English — a file is read only by its exact name, and `en.json` is the fallback, so every theme ships it. A label Ghost's intl-messageformat 5.4.3 cannot parse errored exactly the pages that print it (the statuses are in the table), and both pinned gscans passed the file that carried it: Inflozo's own judge, `overrideRefusal`, at entry and again at compile, is what keeps such a value off a site (FR-Q8).
- **Every theme carries the three dark built-ins, and each works the moment it is changed in Ghost.** A Light only site with Color scheme at its start was pinned Light; Color scheme set to Auto wrote no class and set to Dark pinned the page dark on a light device and a dark one alike; the Dark accent color reached the head and `--accent` in dark; and the Dark logo replaced Ghost's logo in dark while the picture drew Ghost's own in light — each on the next load, with no redeploy. Deployed again as Light + Dark, the site kept every value Ghost stored, so it stayed pinned Light (Question 2, which Story 7.18's Pre-flight says).
- **A promoted setting reaches Ghost's own Design panel and the page reads it.** Every key Inflozo declared was listed at the start the canvas holds; a switch, a choice, two texts, the accent and a picture each changed in Ghost and the page followed; a choice its condition hides drew its start while Ghost still stored the other value; and a text emptied in Ghost left the page. A redeploy with a new start kept every stored value, and a deploy that left a key out made Ghost forget it — promoted again, it came back at its start (Questions 1 and 2, as ruled).
- **The quality gate reads a theme as Ghost renders it.** On the five pages read, axe-core found nothing the gate's empty verdict did not already say, and every page's heading levels were one of the gate's alternatives for its template. With a heading skip and a nameless link planted, axe-core on Ghost's own page and the gate on the files named exactly those two.
- **Ghost's own themes pass gscan and fail this gate.** Casper and Source score 0/0 on their own Ghost's checker, and each fails at least one quality rule — every finding shown at its line in their source. That is the gap FR-J17 exists for: gscan certifies a Ghost theme, not a good one.
- **A customer's words never trip Ghost's checker, and visitors read them as typed.** The four words gscan counts as errors with no brace at all were typed into A4 #13's eyebrow and `currency_symbol` into every layer name; the templates carried each with one character as its HTML code, the gate found nothing on either checker, and `/` read the eyebrow back exactly as typed.
- **Ghost 6's own checker answers as the gate says.** On the same files, the errors on T1's theme record — or, for the fatal probe, in its 422 `ThemeValidationError` — carried the codes and `fatal` flags `runGscan` gave; a fatal result refused the theme and left nothing installed, while non-fatal errors installed it. T1 returned no warnings, as Ghost empties them in production, so the page switch the gate warns on is never Ghost's to show. The cascade probe reported every `package.json` rule broken on T1, and the gate said it as one sentence naming `probe_setting`.
- **Each post's page sits in Ghost's article.** The gated post, signed out, and the newest public post (`/on-typography-and-restraint/`) each carried one `<article>` around the page's sections, with the header outside, and its class was Ghost's `post_class` exactly as computed from the Content API's record — ending ` post-access-…` on the gated post (`post no-image post-access-paid`) and with nothing after it on the public one. So a site owner's own CSS can style a members-only, featured or tagged post. Nothing in Ghost styles these classes itself.
- **Ghost's helpers sit where Ghost expects them.** Every page's `<body>` carried Ghost's template class and never the bare `post`, and every `<head>` carried Ghost's generator meta and Portal's script once each — `{{ghost_head}}`'s, since the theme writes neither.
- **Every `data-portal` on `/` opens a real Portal page** (3 read, each matching `PORTAL_PAGE`).
- **Pictures are offered as WebP.** The rendition every `srcset` candidate asks for was served at its own path as `image/webp`, while a width no theme declares was redirected to the original; `src` keeps the picture's own format.
- **Labels go through `{{t}}`, and `en.json` answers them.** A1 #1's More label printed the English from the shipped `en.json`, where §75 printed `nav.more`. No visitor sees this yet: nothing deploys before Story 7.18.
- **The theme's script reaches the page as built.** `/`'s head carried `main.js`'s tag once, `defer`, in the form `{{asset}}` resolves to, and its address answered with a JavaScript type and the compiled bytes — so `core` loads on every page without holding it up.
- **The theme carries its own fonts, and Ghost serves them as built.** Each font address in the page's own `<style>` answered `font/woff2` with the bytes `pool.json` records, and each preload `href` was, verbatim, one face's `src` — one `{{asset}}` address, so the preload is the fetch. No visitor's browser asks a font host.
- **The licences travel with the fonts**, served at the root as compiled.
- **`screen.css` is served as compiled**, byte for byte: AD-18's two Ghost font variables (so a font picked in Ghost Admin wins, and GS051 is answered with no scaffold), the canvas's base, and A4 #13's dark rules on the hook its root carries — the key the editor hashes for Home's page 1.
- **Every standard template ships.** An untouched Tag page compiled from its Synthesis Default and rendered its feed; a designed Tag page 2 rendered its own design inside `{{#is "paged"}}` while page 1 kept the default; an Author page whose one feed is hidden rendered its layout alone.
- **FR-H2's guard is Ghost's to read.** The author's page 2 carried `noindex` in its `<head>` and its page 1 did not; the tag's page 2, which has a feed, carried none. Ghost's own canonical on that page 2 is the page's own URL, so a theme canonical "to page 1" would have been a second, contradicting one.
- **`<main id="site-main">` wraps the page alone**, once on every page, with the header outside it — Story 9.1's skip link lands there.
- **A missing `error.hbs` is Ghost's own error page**, served with a 404 and none of the theme's styles (Question 1, until Epic 10 brings an error design).
- **The paywall partial wins whenever a template invokes any partial**, with no explicit `{{> "content-cta"}}`; with no partial invoked, Ghost's own call to action shows. §15b's library rule is corrected (its dated note).
- **Stories 7.1's and 7.2's rows still hold** on the larger tree: user text inert, comments shipped to no visitor, `package.json` read whole, and its `cards.min.css` hash equals the site theme's, whose `card_assets` is `true`.
- **What this does NOT say.** The scaffold is the later stories' (7.13, 10.79), nothing here deployed through Inflozo's own path (Story 7.18), no paywall was compiled (no paywall design exists until Story 10.107), and Ghost 5's half is DW-326's, at Story 15.7 (R-238: T3 retired). No `cards.js` was uploaded: the pilots design no card, so a real Ghost first serves it with Story 7.13's first designed card; that excluding a card drops Ghost's own script is read in source (Story 7.5's Facts 1), not on a page. What `main.js` does in a browser is `core.test.mjs`'s and §42's, not a page read here. Ghost's post labels sit on each post's own page only, never on a card in a list (Story 7.6's Question 1, ruled option 1), so no list was read for them; gscan's deprecation rules are the local gate's, not a page read. Two shapes the compiler writes were not rendered here (Story 7.3's review, 2026-10-08): the compiled `page.hbs` (the stand-in was uploaded; Story 10.79's run renders the compiler's own), and the guard's comma list — the pilots guard `author` alone, so `{{#is "index, tag, author"}}` and the `index` and `tag` contexts rest on `helpers/is.js` (split on `,`, OR) read in source, not on a page read. Story 7.4's dark rule was read as served, never drawn: which mode a visitor sees is the token block's, held in Chromium by the keyboard gate (`mode.spec.mjs`), and the strip's soundness is CI's (`cssFailures`), not a page read.

## 81. `cards.css` on every theme, and a designed callout, toggle and gallery switched off in Ghost's own card bundle — styled by Ghost's own copy in the theme's `cards.css` and run by the theme's own `cards.js`, the toggle opening and the gallery proportioning in a real browser — beside the locale files under Ghost's own Publication Language — `en.json` on every theme and the language's file beside it, read exactly by name with `en.json` the fallback, and a label 5.4.3 cannot parse erroring every page that shows it and no other — beside the three dark built-ins in Ghost's own Design panel — a Light only site starting pinned Light, Color scheme, the Dark accent color and the Dark logo each changed in Ghost and drawn on the next load, and Ghost keeping each stored value across a Light + Dark redeploy — beside promoted settings: every kind at the canvas's start, a change per kind reaching the page, a hidden setting drawing its start, Ghost keeping a value across a new start and forgetting a dropped key — beside the emitted-theme quality gate: axe-core on Ghost's own pages agreeing with `qualityGate`, a planted probe named by both, and Ghost's Casper and Source as its negative control, beside the gscan gate, a customer's words inert to gscan and the pilots compiled with Ghost's article, WebP `srcset`s, `main.js`, Paper's fonts, their licences, a section's dark hook, every standard template and the paywall mechanism, rendered by Ghost, T1 · 2026-10-15

**Command.** `python3 tools/probe/record-theme-assembly.py` — three theme uploads (the compiled pilots, then two hand-written paywall probes), each activated, the previous theme restored and the probe theme deleted in a `finally` that encloses the upload (DW-332), both read back; Story 7.8's quality probe (the pilots plus a planted heading skip and a nameless link), activated, then restored and deleted the same way; Story 7.7's three probe uploads (the compiled pilots unscaffolded, a fatal probe, a cascade probe), none activated, each deleted in a `finally` that encloses its upload and the active theme read back after each; Story 7.10's probe theme (`inflozo-probe-custom-settings`), uploaded and activated for each tree it deploys — the bare theme, `start`, `restarted`, `without_sub`, `start` again and the bare theme to clear it — its own `custom_theme_settings` written through Ghost's API and cleared by activating it with nothing declared, then restored and deleted the same way; Story 7.11's probe theme (`inflozo-probe-dark-built-ins`), uploaded and activated Light only and then Light + Dark, its three built-ins written through Ghost's API and put back to their starts before it was deleted, and the site's logo set to the run's picture for the Dark logo rows, then restored and read back; Story 7.12's probe theme (`inflozo-probe-locales`), uploaded and activated four times (the German pilots, `valid`, `broken_default`, `broken_post`) with the site's Publication Language set to `de`, `fr` and `de` through `PUT /ghost/api/admin/settings/`, then the locale put back and read back and the theme restored and deleted the same way; Story 7.13's probe theme (`inflozo-probe-cards`), uploaded, activated, then restored and deleted the same way, with `inflozo-style-guide-page` read through its preview link and never written; the one `w750` rendition and the one `w750` WebP rendition Ghost saves the first time it is asked for each; no content, no other site setting and no key written. The picture is `/content/images/2026/10/inflozo-probe-rendition.png`. T1 only (R-238); the Ghost 5 half is DW-326's, at Story 15.7. §70 to §80 are Stories 7.1's to 7.12's records; this re-runs their rows beside Story 7.13's. Ghost 6.58.0's npm tarball (`https://registry.npmjs.org/ghost/-/ghost-6.58.0.tgz`) is read, never installed, for Casper and Source.

**Why.** Story 7.3's compiler resolves every standard template through `designate`, `synthesize` and `pageTwoStack`, writes an archive's designed page 2 inside `{{#is "paged"}}`, wraps `{{{body}}}` in `<main id="site-main">`, puts FR-H2's `noindex` guard in `default.hbs`'s head, and leaves out an untouched `error.hbs` the library cannot fill (Question 1, ruled option 1). It writes a designed paywall as `partials/content-cta.hbs` with no explicit `{{> "content-cta"}}`, on the strength of a source reading that corrects §15b. Story 7.4's ships the pairing's pool woff2 files in `assets/fonts/`, preloads the two roman faces and writes their `@font-face` rules in `default.hbs`'s head through one `{{asset}}` address each, puts each family's licence at the root, and writes `screen.css` as the token block — AD-18's two `--gh-font-*` variables, then A4 #13's dark override on its hook — the canvas's base, and each design's sheet stripped to what its placed roots reach. Story 7.5's writes `assets/js/main.js` — `core` and each declared module with a file, `core` alone on the pilots, whose `nav-drawer` and `member-form` have no file yet and ship at rest — behind one `defer` tag in `default.hbs`'s head after the stylesheet, and `README.md`'s Scripts section. Story 7.6's wraps the sections of every template whose matrix row opens `{{#post}}` in `POST_ARTICLE` — `<article class="{{post_class}}{{#unless access}} post-access-{{visibility}}{{/unless}}">` — and asks Ghost for WebP in every `srcset` candidate (`format="webp"`); since Story 7.12 every theme ships `locales/en.json`, so a `{{t}}` label prints its English where §75 printed its key. Story 7.7's gate, `gscanGate` (`@inflozo/theme-compiler/gate`), runs each Ghost major's own pinned gscan over a compiled theme and maps it through one table (AD-24); the runtime's escaper and the boundary comment write gscan's brace-free trigger words inert (AD-36), so the page word carried the four error words after its nonce and the layer word `currency_symbol`. `check-snapshots` holds the tree in CI; this is a real Ghost reading it. Gate — the product's own, `gscanGate` (gscan reads `.js` too, so `main.js` is checked; §74 and §75 said otherwise, and carry a dated correction), with the scaffold (the stand-in `page.hbs`, Story 10.79's, for GS110; since Story 7.13 the compiler writes `cards.css` itself, D12's two widths on tokens): Ghost 5 via gscan 4.49.7 at `v5` — 0 errors / 0 warnings · Ghost 6 via gscan 6.4.2 at `v6` — 0 errors / 0 warnings.

**The tree uploaded** (28 files): `author.hbs`, `default.hbs`, `home.hbs`, `index.hbs`, `post.hbs`, `tag.hbs`, `assets/css/cards.css`, `assets/css/screen.css`, `assets/js/main.js`, `README.md`, `package.json`, 6 font files — `assets/fonts/fraunces-roman-latin-ext.woff2`, `assets/fonts/fraunces-roman-latin.woff2`, `assets/fonts/inter-italic-latin-ext.woff2`, `assets/fonts/inter-italic-latin.woff2`, `assets/fonts/inter-roman-latin-ext.woff2`, `assets/fonts/inter-roman-latin.woff2` — the licences `LICENSE-fraunces.txt`, `LICENSE-inter.txt`, and 7 partials — `partials/post-card.hbs`, `partials/sections/default/header-layer6ffbd5ffc040202c-currency-symbol.hbs`, `partials/sections/home/latest-post-layer6ffbd5ffc040202c-currency-symbol.hbs`, `partials/sections/post/post-header-layer6ffbd5ffc040202c-currency-symbol.hbs`, `partials/sections/shared/newsletter-p-idleakleakpsitetitle-layer6ffbd5ffc040202c-curr.hbs`, `partials/sections/shared/post-grid-layer6ffbd5ffc040202c-currency-symbol.hbs`, `partials/sections/tag/post-grid-layer6ffbd5ffc040202c-currency-symbol.hbs` — compiled; then the scaffold, `page.hbs`. `package.json` was handed `inflozo-probe-theme-assembly` · `1.0.0` · "The five pilots, compiled" and `posts_per_page` 8 (T1 publishes 33 posts; the tag `craft` 9 and the author `umang` 12, each the busiest of its kind).

**The controls, each of which voids the run:** the layer word is in the uploaded templates and the hostile layer name in the uploaded `home.hbs`, so their absence from the pages is the comments' doing; the `noindex` meta is in the uploaded `default.hbs` and no `error.hbs` was uploaded; every page read was this run's theme (`/` by its page word, the others by the same `screen.css` asset hash); every page 2 read answered 200; under the site's own theme (`casper`), its `package` carries no marker and no 750 width, and `w750` was redirected to the original; after activation, `w751` was redirected to the original; a font and a licence the theme does not carry answered 404, so each 200 read was the file's own; A17 #1's root carried no hook, so A4 #13's is the override's doing; `main.js` and its tag were in the uploaded tree, and a script the theme does not carry answered 404, so the 200 read at the tag's address was `main.js`'s own; the uploaded `post.hbs` carried the article and every uploaded `srcset` candidate asked for WebP, no uploaded file wrote a generator meta or named `portal.min.js`, and `locales/en.json` and no other locale file was uploaded; the Content API said the gated post is not public and the other post is; `/` carried at least one `data-portal`; and `size/w751/format/webp/` was redirected to the original. For the paywall: the Content API says the post is not public, each read carried its own theme's marker, and the control theme rendered Ghost's own call to action. Story 7.7's: the uploaded templates carried each typed word's inert form and none raw, and the local gate gave the scaffolded tree an empty verdict on both checkers; for the three probes, the active theme read back after each was the site's own, the gate's raw report carried what each probe plants (the two `GS050`s, `GS005-TPL-ERR` fatal, `GS010-PJ-PARSE` with the cascade), and the active theme's custom settings read the same before and after the cascade probe. Every one held.

### (a) The compiled pilots — T1 `ghost6.inflozo.com` (6.58.0), locale `en`

| Page | Row | Held |
|---|---|---|
| `theme casper` | CONTROL — the site theme's package carries no marker — `keys ['name', 'description', 'demo', 'version', 'engines', '` | yes |
| `theme casper` | CONTROL — the site theme declares no 750 width — `widths [30, 100, 300, 600, 1000, 2000]` | yes |
| `/content/images/size/w750/2026/10/inflozo-probe-rendition.png` | CONTROL — under the site theme, w750 is redirected to the original — `HTTP 200 at /content/images/2026/10/inflozo-probe-rendition.` | yes |
| `/` | CONTROL — under the site theme, ghost_head links cards.min.css — `card_assets True, ?v=Jw0334E-A8vpuWdm` | yes |
| `/` | the page word (in A4 #13's eyebrow on Home) is on the page — `Page6ffbd5ffc040202c` | yes |
| `/` | every placed section's root class, once each, in doc order — `['a1-1', 'a4-13', 'a17-1', 'a22-1'] (expected ['a1-1', 'a4-1` | yes |
| `/` | no `{{` in the HTML — `absent` | yes |
| `/` | no `}}` in the HTML — `absent` | yes |
| `/` | no `{{!--` in the HTML — `absent` | yes |
| `/` | no C0 character in the HTML — `absent` | yes |
| `/` | no layer word in the HTML — `absent` | yes |
| `/` | A22 #1's hostile text as its literal characters — `Write {{title}} or {{#if @member}}yes{{/if}} here` | yes |
| `/` | A22 #1's hostile text as its literal characters — `A path C:\{{x}}, a "quote", an 'apostrophe' and <b>angle bra` | yes |
| `/` | A22 #1's hostile text as its literal characters — `Close it: }} and }}} and {{{ and {{!-- too` | yes |
| `/` | `<html lang>` is the site's locale — `'en' (site 'en')` | yes |
| `/` | CONTROL — this run's theme (screen.css asset hash) — `vT6cbidmLYWUG17S` | yes |
| `/page/2/` | every placed section's root class, once each, in doc order — `['a1-1', 'a17-1'] (expected ['a1-1', 'a17-1'])` | yes |
| `/page/2/` | no `{{` in the HTML — `absent` | yes |
| `/page/2/` | no `}}` in the HTML — `absent` | yes |
| `/page/2/` | no `{{!--` in the HTML — `absent` | yes |
| `/page/2/` | no C0 character in the HTML — `absent` | yes |
| `/page/2/` | no layer word in the HTML — `absent` | yes |
| `/page/2/` | `<html lang>` is the site's locale — `'en' (site 'en')` | yes |
| `/page/2/` | CONTROL — this run's theme (screen.css asset hash) — `vT6cbidmLYWUG17S` | yes |
| `/probe-gated-post/` | every placed section's root class, once each, in doc order — `['a1-1', 'a24-1', 'a22-1'] (expected ['a1-1', 'a24-1', 'a22-` | yes |
| `/probe-gated-post/` | no `{{` in the HTML — `absent` | yes |
| `/probe-gated-post/` | no `}}` in the HTML — `absent` | yes |
| `/probe-gated-post/` | no `{{!--` in the HTML — `absent` | yes |
| `/probe-gated-post/` | no C0 character in the HTML — `absent` | yes |
| `/probe-gated-post/` | no layer word in the HTML — `absent` | yes |
| `/probe-gated-post/` | A22 #1's hostile text as its literal characters — `Write {{title}} or {{#if @member}}yes{{/if}} here` | yes |
| `/probe-gated-post/` | A22 #1's hostile text as its literal characters — `A path C:\{{x}}, a "quote", an 'apostrophe' and <b>angle bra` | yes |
| `/probe-gated-post/` | A22 #1's hostile text as its literal characters — `Close it: }} and }}} and {{{ and {{!-- too` | yes |
| `/probe-gated-post/` | `<html lang>` is the site's locale — `'en' (site 'en')` | yes |
| `/probe-gated-post/` | CONTROL — this run's theme (screen.css asset hash) — `vT6cbidmLYWUG17S` | yes |
| `/on-typography-and-restraint/` | every placed section's root class, once each, in doc order — `['a1-1', 'a24-1', 'a22-1'] (expected ['a1-1', 'a24-1', 'a22-` | yes |
| `/on-typography-and-restraint/` | no `{{` in the HTML — `absent` | yes |
| `/on-typography-and-restraint/` | no `}}` in the HTML — `absent` | yes |
| `/on-typography-and-restraint/` | no `{{!--` in the HTML — `absent` | yes |
| `/on-typography-and-restraint/` | no C0 character in the HTML — `absent` | yes |
| `/on-typography-and-restraint/` | no layer word in the HTML — `absent` | yes |
| `/on-typography-and-restraint/` | `<html lang>` is the site's locale — `'en' (site 'en')` | yes |
| `/on-typography-and-restraint/` | CONTROL — this run's theme (screen.css asset hash) — `vT6cbidmLYWUG17S` | yes |
| `/tag/craft/` | every placed section's root class, once each, in doc order — `['a1-1', 'a17-1'] (expected ['a1-1', 'a17-1'])` | yes |
| `/tag/craft/` | no `{{` in the HTML — `absent` | yes |
| `/tag/craft/` | no `}}` in the HTML — `absent` | yes |
| `/tag/craft/` | no `{{!--` in the HTML — `absent` | yes |
| `/tag/craft/` | no C0 character in the HTML — `absent` | yes |
| `/tag/craft/` | no layer word in the HTML — `absent` | yes |
| `/tag/craft/` | `<html lang>` is the site's locale — `'en' (site 'en')` | yes |
| `/tag/craft/` | CONTROL — this run's theme (screen.css asset hash) — `vT6cbidmLYWUG17S` | yes |
| `/tag/craft/page/2/` | every placed section's root class, once each, in doc order — `['a1-1', 'a17-1'] (expected ['a1-1', 'a17-1'])` | yes |
| `/tag/craft/page/2/` | no `{{` in the HTML — `absent` | yes |
| `/tag/craft/page/2/` | no `}}` in the HTML — `absent` | yes |
| `/tag/craft/page/2/` | no `{{!--` in the HTML — `absent` | yes |
| `/tag/craft/page/2/` | no C0 character in the HTML — `absent` | yes |
| `/tag/craft/page/2/` | no layer word in the HTML — `absent` | yes |
| `/tag/craft/page/2/` | `<html lang>` is the site's locale — `'en' (site 'en')` | yes |
| `/tag/craft/page/2/` | CONTROL — this run's theme (screen.css asset hash) — `vT6cbidmLYWUG17S` | yes |
| `/author/umang/` | every placed section's root class, once each, in doc order — `['a1-1'] (expected ['a1-1'])` | yes |
| `/author/umang/` | no `{{` in the HTML — `absent` | yes |
| `/author/umang/` | no `}}` in the HTML — `absent` | yes |
| `/author/umang/` | no `{{!--` in the HTML — `absent` | yes |
| `/author/umang/` | no C0 character in the HTML — `absent` | yes |
| `/author/umang/` | no layer word in the HTML — `absent` | yes |
| `/author/umang/` | `<html lang>` is the site's locale — `'en' (site 'en')` | yes |
| `/author/umang/` | CONTROL — this run's theme (screen.css asset hash) — `vT6cbidmLYWUG17S` | yes |
| `/author/umang/page/2/` | every placed section's root class, once each, in doc order — `['a1-1'] (expected ['a1-1'])` | yes |
| `/author/umang/page/2/` | no `{{` in the HTML — `absent` | yes |
| `/author/umang/page/2/` | no `}}` in the HTML — `absent` | yes |
| `/author/umang/page/2/` | no `{{!--` in the HTML — `absent` | yes |
| `/author/umang/page/2/` | no C0 character in the HTML — `absent` | yes |
| `/author/umang/page/2/` | no layer word in the HTML — `absent` | yes |
| `/author/umang/page/2/` | `<html lang>` is the site's locale — `'en' (site 'en')` | yes |
| `/author/umang/page/2/` | CONTROL — this run's theme (screen.css asset hash) — `vT6cbidmLYWUG17S` | yes |
| `theme inflozo-probe-theme-assembly` | GET themes/ returns the compiled package.json, marker included — `inflozo=True, keys ['name', 'description', 'version', 'engin` | yes |
| `/` | Home lists exactly posts_per_page A17 #1 cells — `8 cells (posts_per_page 8)` | yes |
| `/page/5/` | the last page answers 200 (33 posts over 8) — `HTTP 200` | yes |
| `/page/6/` | the page past the last answers 404 — `HTTP 404` | yes |
| `/content/images/size/w750/2026/10/inflozo-probe-rendition.png` | w750, a width only this theme declares, is served at its path — `HTTP 200 at /content/images/size/w750/2026/10/inflozo-probe-` | yes |
| `/content/images/size/w751/2026/10/inflozo-probe-rendition.png` | CONTROL — w751, a width no theme declares, is redirected to the original — `HTTP 200 at /content/images/2026/10/inflozo-probe-rendition.` | yes |
| `/` | cards.min.css's hash equals the site theme's: every card, as Ghost's own default gives it — `Jw0334E-A8vpuWdm (site theme Jw0334E-A8vpuWdm)` | yes |
| `/tag/craft/page/2/ /author/umang/page/2/` | CONTROL — every page 2 read answers 200 — `HTTP 200, 200` | yes |
| `/tag/craft/` | the tag's page 1, untouched, draws its Synthesis Default's A17 #1 at per-row three — `data-per-row='three'` | yes |
| `/tag/craft/page/2/` | the tag's page 2, designed, draws its own A17 #1 at per-row two — the {{#is "paged"}} split — `data-per-row='two'` | yes |
| `/author/umang/page/2/` | the author's page 2 (no visible feed) carries the noindex meta inside <head> — `present` | yes |
| `/author/umang/` | the author's page 1 carries no noindex meta — `absent` | yes |
| `/tag/craft/page/2/` | the tag's page 2 (a visible feed) carries no noindex meta — `absent` | yes |
| `/author/umang/page/2/` | Ghost's own canonical is the page's own URL, once — so the theme writes none — `['https://ghost6.inflozo.com/author/umang/page/2/']` | yes |
| `/6ffbd5ffc040202c-missing/` | a missing page answers 404 with Ghost's own error page and none of this theme's screen.css (no error.hbs) — `HTTP 404, error-content in it, screen.css absent` | yes |
| `/` | exactly one <main id="site-main">, the page's section roots inside it and the header's outside — `before ['a1-1'], inside ['a4-13', 'a17-1', 'a22-1'] (expecte` | yes |
| `/page/2/` | exactly one <main id="site-main">, the page's section roots inside it and the header's outside — `before ['a1-1'], inside ['a17-1'] (expected ['a1-1'], ['a17-` | yes |
| `/probe-gated-post/` | exactly one <main id="site-main">, the page's section roots inside it and the header's outside — `before ['a1-1'], inside ['a24-1', 'a22-1'] (expected ['a1-1'` | yes |
| `/on-typography-and-restraint/` | exactly one <main id="site-main">, the page's section roots inside it and the header's outside — `before ['a1-1'], inside ['a24-1', 'a22-1'] (expected ['a1-1'` | yes |
| `/tag/craft/` | exactly one <main id="site-main">, the page's section roots inside it and the header's outside — `before ['a1-1'], inside ['a17-1'] (expected ['a1-1'], ['a17-` | yes |
| `/tag/craft/page/2/` | exactly one <main id="site-main">, the page's section roots inside it and the header's outside — `before ['a1-1'], inside ['a17-1'] (expected ['a1-1'], ['a17-` | yes |
| `/author/umang/` | exactly one <main id="site-main">, the page's section roots inside it and the header's outside — `before ['a1-1'], inside [] (expected ['a1-1'], [])` | yes |
| `/author/umang/page/2/` | exactly one <main id="site-main">, the page's section roots inside it and the header's outside — `before ['a1-1'], inside [] (expected ['a1-1'], [])` | yes |
| `/` | <head> carries the compiled preloads, each as="font" type="font/woff2" crossorigin, each href verbatim the src of one @font-face rule in the page's own <style> — `2 preload(s), 6 src(s): fraunces-roman-latin.woff2, inter-ro` | yes |
| `/` | every font file the theme ships is a face the page names — `6 faced, 6 shipped` | yes |
| `/assets/fonts/6ffbd5ffc040202c.woff2` | CONTROL — a font the theme does not carry answers 404 — `HTTP 404` | yes |
| `/LICENSE-6ffbd5ffc040202c.txt` | CONTROL — a licence the theme does not carry answers 404 — `HTTP 404` | yes |
| `/assets/fonts/fraunces-roman-latin.woff2` | a font address answers 200 as font/woff2 with pool.json's sha256 — `HTTP 200, font/woff2, sha256 equal` | yes |
| `/assets/fonts/fraunces-roman-latin-ext.woff2` | a font address answers 200 as font/woff2 with pool.json's sha256 — `HTTP 200, font/woff2, sha256 equal` | yes |
| `/assets/fonts/inter-roman-latin.woff2` | a font address answers 200 as font/woff2 with pool.json's sha256 — `HTTP 200, font/woff2, sha256 equal` | yes |
| `/assets/fonts/inter-roman-latin-ext.woff2` | a font address answers 200 as font/woff2 with pool.json's sha256 — `HTTP 200, font/woff2, sha256 equal` | yes |
| `/assets/fonts/inter-italic-latin.woff2` | a font address answers 200 as font/woff2 with pool.json's sha256 — `HTTP 200, font/woff2, sha256 equal` | yes |
| `/assets/fonts/inter-italic-latin-ext.woff2` | a font address answers 200 as font/woff2 with pool.json's sha256 — `HTTP 200, font/woff2, sha256 equal` | yes |
| `/LICENSE-fraunces.txt` | the family's licence, as compiled — `HTTP 200, 4390 bytes` | yes |
| `/LICENSE-inter.txt` | the family's licence, as compiled — `HTTP 200, 4376 bytes` | yes |
| `/assets/css/screen.css` | the served screen.css equals the compiled one, byte for byte — `HTTP 200, 29687 bytes` | yes |
| `/assets/css/screen.css` | it carries both var(--gh-font-…) forms, the base rule and the hook's rules — `dc5d8b50` | yes |
| `/` | A4 #13's root carries the hook computed here, hookOf(sectionKey('home', …)) — `<section class="a4-13" data-card-side="right" data-show-tag=` | yes |
| `/` | CONTROL — A17 #1's root carries no hook — `<section class="a17-1" data-per-row="three" data-ratio="land` | yes |
| `/` | <head> carries the theme's script tag once, as Ghost renders MAIN_JS_TAG: <script defer src="/assets/js/main.js?v=…"></script> — `1 found ['/assets/js/main.js?v=y0yorz4xLOlBeS6Z']` | yes |
| `/assets/js/main.js` | main.js answers 200 with a JavaScript content type (as served) — `HTTP 200, 'application/javascript; charset=UTF-8'` | yes |
| `/assets/js/main.js` | its body is the compiled main.js, byte for byte — `7309 bytes served, 7309 compiled` | yes |
| `/assets/js/6ffbd5ffc040202c.js` | CONTROL — a script the theme does not carry answers 404 — `HTTP 404` | yes |
| `every 200 page` | each page read carries the tag once in its head — core loads on every page — `/: 1, /page/2/: 1, /probe-gated-post/: 1, /on-typography-and` | yes |
| `/probe-gated-post/` | CONTROL — the Content API says the gated post is not public — `visibility 'paid'` | yes |
| `/on-typography-and-restraint/` | CONTROL — the Content API says the newest public post is public — `visibility 'public'` | yes |
| `/probe-gated-post/` | exactly one <article>, its class Ghost's post_class computed from the Content API's record, the page's section roots inside it and the header's outside — `class 'post no-image post-access-paid' (expected 'post no-im` | yes |
| `/on-typography-and-restraint/` | exactly one <article>, its class Ghost's post_class computed from the Content API's record, the page's section roots inside it and the header's outside — `class 'post tag-craft tag-field-notes featured' (expected 'p` | yes |
| `/` | <body>'s class carries Ghost's template class (home-template) and never the bare class post — `home-template` | yes |
| `/page/2/` | <body>'s class carries Ghost's template class (paged) and never the bare class post — `paged` | yes |
| `/probe-gated-post/` | <body>'s class carries Ghost's template class (post-template) and never the bare class post — `post-template` | yes |
| `/on-typography-and-restraint/` | <body>'s class carries Ghost's template class (post-template) and never the bare class post — `post-template tag-craft tag-field-notes` | yes |
| `/tag/craft/` | <body>'s class carries Ghost's template class (tag-template tag-craft) and never the bare class post — `tag-template tag-craft` | yes |
| `/tag/craft/page/2/` | <body>'s class carries Ghost's template class (tag-template tag-craft paged) and never the bare class post — `tag-template tag-craft paged` | yes |
| `/author/umang/` | <body>'s class carries Ghost's template class (author-template author-umang) and never the bare class post — `author-template author-umang` | yes |
| `/author/umang/page/2/` | <body>'s class carries Ghost's template class (author-template author-umang paged) and never the bare class post — `author-template author-umang paged` | yes |
| `/` | <head> carries Ghost's generator meta once and Portal's portal.min.js script once — {{ghost_head}}'s — `generator 1, portal.min.js 1` | yes |
| `/page/2/` | <head> carries Ghost's generator meta once and Portal's portal.min.js script once — {{ghost_head}}'s — `generator 1, portal.min.js 1` | yes |
| `/probe-gated-post/` | <head> carries Ghost's generator meta once and Portal's portal.min.js script once — {{ghost_head}}'s — `generator 1, portal.min.js 1` | yes |
| `/on-typography-and-restraint/` | <head> carries Ghost's generator meta once and Portal's portal.min.js script once — {{ghost_head}}'s — `generator 1, portal.min.js 1` | yes |
| `/tag/craft/` | <head> carries Ghost's generator meta once and Portal's portal.min.js script once — {{ghost_head}}'s — `generator 1, portal.min.js 1` | yes |
| `/tag/craft/page/2/` | <head> carries Ghost's generator meta once and Portal's portal.min.js script once — {{ghost_head}}'s — `generator 1, portal.min.js 1` | yes |
| `/author/umang/` | <head> carries Ghost's generator meta once and Portal's portal.min.js script once — {{ghost_head}}'s — `generator 1, portal.min.js 1` | yes |
| `/author/umang/page/2/` | <head> carries Ghost's generator meta once and Portal's portal.min.js script once — {{ghost_head}}'s — `generator 1, portal.min.js 1` | yes |
| `/` | CONTROL — / carries at least one data-portal, so the Portal row reads something — `3 found` | yes |
| `/` | every data-portal on / names a page both majors' Portal opens (PORTAL_PAGE) — `3: signin, signup` | yes |
| `/content/images/size/w750/format/webp/2026/10/inflozo-probe-rendition.png` | the WebP rendition every srcset candidate asks for answers 200 as image/webp at its own path — `HTTP 200 at /content/images/size/w750/format/webp/2026/10/in` | yes |
| `/content/images/size/w751/format/webp/2026/10/inflozo-probe-rendition.png` | CONTROL — size/w751/format/webp/, a width no theme declares, is redirected to the original — `HTTP 200 at /content/images/2026/10/inflozo-probe-rendition.` | yes |
| `/` | A1 #1's More label prints en.json's English — §75's `nav.more`, Ghost's answer for a key no locale file held, turned by Story 7.12 — `'More'` | yes |
| `/` | A4 #13's eyebrow reads exactly the typed words — gscan's four brace-free error words among them, written inert — `'Page6ffbd5ffc040202c currency_symbol @site.lang @labs.membe` | yes |

### (b) The paywall mechanism — two hand-written probe themes, signed out

Both carry `partials/content-cta.hbs` with this run's marker and invoke `content-cta` nowhere. `inflozo-probe-paywall` invokes one other partial from `default.hbs`; `inflozo-probe-paywall-control` is the same theme with that line removed.

| Page | Row | Held |
|---|---|---|
| `/probe-gated-post/` | CONTROL — the Content API says the post is not public — `visibility 'paid'` | yes |
| `/probe-gated-post/ (inflozo-probe-paywall)` | CONTROL — the read is this theme's, signed out — `HTTP 200` | yes |
| `/probe-gated-post/ (inflozo-probe-paywall)` | one other partial invoked from default.hbs, no content-cta invocation: the theme's content-cta.hbs renders, Ghost's own does not — `marker rendered, gh-post-upgrade-cta absent` | yes |
| `/probe-gated-post/ (inflozo-probe-paywall-control)` | CONTROL — the read is this theme's, signed out — `HTTP 200` | yes |
| `/probe-gated-post/ (inflozo-probe-paywall-control)` | CONTROL — no partial invoked anywhere: Ghost's own gh-post-upgrade-cta renders, the theme's does not — `gh-post-upgrade-cta rendered, marker absent` | yes |

### (c) Ghost 6's own checker against the gate — three probe uploads, none activated

`inflozo-probe-gate-pilot` is the compiled pilot theme with no scaffold; `inflozo-probe-gate-fatal` adds `custom-probe-fatal.hbs` invoking `{{> "no-such-partial"}}`; `inflozo-probe-gate-cascade` adds `config.custom.probe_setting`, a two-option select whose `visibility` is `"true"`, read once in `default.hbs`. Each row compares T1's answer with `runGscan(files, 6)` and `gscanGate` on the same files. The Ghost 5 half is DW-326's; gscan 4.49.7 judged the same trees locally: `inflozo-probe-gate-pilot` blocked — theme_check_rule GS050-CSS-KGWF, theme_check_rule GS050-CSS-KGWW, page_switch_unused GS110-NO-MISSING-PAGE-BUILDER-USAGE; `inflozo-probe-gate-fatal` blocked — theme_check_rule GS005-TPL-ERR, theme_check_rule GS050-CSS-KGWF, theme_check_rule GS050-CSS-KGWW, page_switch_unused GS110-NO-MISSING-PAGE-BUILDER-USAGE; `inflozo-probe-gate-cascade` blocked — package_check_failed GS010-PJ-PARSE, theme_check_rule GS050-CSS-KGWF, theme_check_rule GS050-CSS-KGWW, page_switch_unused GS110-NO-MISSING-PAGE-BUILDER-USAGE.

| Page | Row | Held |
|---|---|---|
| `inflozo-probe-gate-pilot` | CONTROL — the active theme read back after the probe is the site's own: no probe was activated — `'casper' (before 'casper')` | yes |
| `inflozo-probe-gate-pilot` | T1 answers 200 and installs it: no result is fatal — `HTTP 200, 'inflozo-probe-gate-pilot'` | yes |
| `inflozo-probe-gate-pilot` | the errors on its theme record carry the same codes and fatal flags as runGscan(files, 6)'s — `T1 [('GS050-CSS-KGWF', False), ('GS050-CSS-KGWW', False)] · ` | yes |
| `inflozo-probe-gate-pilot` | its warnings: Ghost empties them in production (validate.js), so [] is that premise; any it returns match the gate's — `T1 [] · gate [('GS110-NO-MISSING-PAGE-BUILDER-USAGE', False)` | yes |
| `inflozo-probe-gate-pilot` | CONTROL — the gate's raw errors carry the two GS050 widths, so the comparison reads something — `[('GS050-CSS-KGWF', False), ('GS050-CSS-KGWW', False)]` | yes |
| `inflozo-probe-gate-fatal` | CONTROL — the active theme read back after the probe is the site's own: no probe was activated — `'casper' (before 'casper')` | yes |
| `inflozo-probe-gate-fatal` | CONTROL — the gate's raw errors carry GS005-TPL-ERR, fatal — `[('GS005-TPL-ERR', True), ('GS050-CSS-KGWF', False), ('GS050` | yes |
| `inflozo-probe-gate-fatal` | T1 answers 422 ThemeValidationError: a fatal result refuses the theme — `HTTP 422, 'ThemeValidationError'` | yes |
| `inflozo-probe-gate-fatal` | its errorDetails.errors carry the gate's codes and fatal flags — GS005-TPL-ERR fatal, with the two GS050s — `T1 [('GS005-TPL-ERR', True), ('GS050-CSS-KGWF', False), ('GS` | yes |
| `inflozo-probe-gate-fatal` | gscanGate's verdict is blocked — `['theme_check_rule GS005-TPL-ERR', 'theme_check_rule GS050-C` | yes |
| `inflozo-probe-gate-fatal` | GET themes/ lists no such theme after the 422 — `3 theme(s) listed` | yes |
| `inflozo-probe-gate-cascade` | CONTROL — the active theme read back after the probe is the site's own: no probe was activated — `'casper' (before 'casper')` | yes |
| `inflozo-probe-gate-cascade` | T1 answers 200 and installs it: no result is fatal — `HTTP 200, 'inflozo-probe-gate-cascade'` | yes |
| `inflozo-probe-gate-cascade` | the errors on its theme record carry the same codes and fatal flags as runGscan(files, 6)'s — `T1 [('GS010-PJ-AUT-EM-REQ', False), ('GS010-PJ-AUT-EM-VAL', ` | yes |
| `inflozo-probe-gate-cascade` | its warnings: Ghost empties them in production (validate.js), so [] is that premise; any it returns match the gate's — `T1 [] · gate [('GS010-PJ-CUST-THEME-SETTINGS-DESCRIPTION-LEN` | yes |
| `inflozo-probe-gate-cascade` | CONTROL — the gate's raw report carries GS010-PJ-PARSE and the cascade — `['GS010-PJ-AUT-EM-REQ', 'GS010-PJ-AUT-EM-VAL', 'GS010-PJ-CUS` | yes |
| `inflozo-probe-gate-cascade` | gscanGate returns one package_check_failed naming probe_setting, and no GS010-PJ-* finding — `Ghost's theme check can't read when theme setting “probe_set` | yes |
| `inflozo-probe-gate-cascade` | CONTROL — the active theme's custom settings read the same before and after — `10 setting(s)` | yes |

### (d) The quality gate against Ghost's own pages — the pilots as T1 renders them

axe-core, the version `QUALITY_RULES` follows, runs `QUALITY_RULES`' own axe ids in jsdom over `/`, `/page/2/`, a post, the busiest tag and the busiest author, as Ghost served them under the compiled theme; each page's heading levels are compared with `readPages`' alternatives for its template, consecutive repeats collapsed (a repeat's body, which the gate reads once, renders once per post).

| Page | Row | Held |
|---|---|---|
| `local` | CONTROL — the gate gave the uploaded tree an empty verdict before anything uploaded — `no finding` | yes |
| `local` | CONTROL — axe-core 4.12.1 runs QUALITY_RULES' own axe ids — `nested-interactive, html-has-lang, meta-viewport, image-alt,` | yes |
| `/` | axe-core reports no violation of QUALITY_RULES' axe ids on Ghost's rendered page (home.hbs), as the gate's empty verdict says — `none` | yes |
| `/` | its heading levels are one of the gate's alternatives for home.hbs (consecutive repeats collapsed) — `h1 h2 h3 h2 · gate ['h1 h2 h3 h2']` | yes |
| `/page/2/` | axe-core reports no violation of QUALITY_RULES' axe ids on Ghost's rendered page (index.hbs), as the gate's empty verdict says — `none` | yes |
| `/page/2/` | its heading levels are one of the gate's alternatives for index.hbs (consecutive repeats collapsed) — `h2 h3 · gate ['h2 h3']` | yes |
| `/probe-gated-post/` | axe-core reports no violation of QUALITY_RULES' axe ids on Ghost's rendered page (post.hbs), as the gate's empty verdict says — `none` | yes |
| `/probe-gated-post/` | its heading levels are one of the gate's alternatives for post.hbs (consecutive repeats collapsed) — `h1 h2 · gate ['h1 h2']` | yes |
| `/tag/craft/` | axe-core reports no violation of QUALITY_RULES' axe ids on Ghost's rendered page (tag.hbs), as the gate's empty verdict says — `none` | yes |
| `/tag/craft/` | its heading levels are one of the gate's alternatives for tag.hbs (consecutive repeats collapsed) — `h2 h3 · gate ['h2 h3']` | yes |
| `/author/umang/` | axe-core reports no violation of QUALITY_RULES' axe ids on Ghost's rendered page (author.hbs), as the gate's empty verdict says — `none` | yes |
| `/author/umang/` | its heading levels are one of the gate's alternatives for author.hbs (consecutive repeats collapsed) — `none · gate ['']` | yes |

### (e) The probe — `inflozo-probe-quality`: the pilots, plus an `<h4>` and an `<a href="#"></a>` after A24 #1's `<h1>` in `post.hbs`

| Page | Row | Held |
|---|---|---|
| `local` | the gate reports exactly heading_skip and name_missing for post.hbs on the probe tree — `warning heading_skip post.hbs,post.hbs; warning name_missing` | yes |
| `inflozo-probe-quality` | CONTROL — the active theme read back after the probe is the site's own — `'casper' (before 'casper')` | yes |
| `/probe-gated-post/` | CONTROL — the read is the probe's own: its planted heading carries this run's nonce — `HTTP 200` | yes |
| `/probe-gated-post/` | axe-core reports exactly heading-order and link-name on Ghost's rendered probe post — `heading-order, link-name` | yes |

### (f) The negative control — Ghost 6.58.0's own Casper and Source, through `tools/quality-gate.mjs`

Paper's pack and an empty library (a theme Inflozo did not compile has none, so the required set is `REQUIRED_TEMPLATES`). Every finding is shown at its line in the theme's own source. Their stylesheets, through the root `stylelint.config.mjs` (FR-G8's floor), warned: casper 5.12.1 (`assets/built/screen.css`) `inflozo/motion-gated` ×2, `inflozo/prefix-pairs` ×1, `max-nesting-depth` ×1, `plugin/use-baseline` ×6, `property-disallowed-list` ×25, `selector-pseudo-element-disallowed-list` ×8; source 1.7.1 (`assets/built/screen.css`) `inflozo/motion-gated` ×2, `inflozo/prefix-pairs` ×2, `plugin/use-baseline` ×1, `property-disallowed-list` ×19, `selector-pseudo-element-disallowed-list` ×5 — recorded, never gated: Ghost's themes are not held to Inflozo's floor.

| Page | Row | Held |
|---|---|---|
| `casper 5.12.1` | CONTROL — gscan 6.4.2 at v6, its own Ghost's checker, passes it 0/0 — `0/0` | yes |
| `casper 5.12.1` | it fails at least one rule of the quality gate — `6 finding(s)` | yes |
| `casper 5.12.1` | error build_leftover (build-leftover) is real: its line in the theme's own source — `partials/icons/loader.hbs: no template invokes it (25 templa` | yes |
| `casper 5.12.1` | error build_leftover (build-leftover) is real: its line in the theme's own source — `partials/icons/rss.hbs: no template invokes it (25 templates` | yes |
| `casper 5.12.1` | error language_missing (html-has-lang) is real: its line in the theme's own source — `error.hbs:16: <html>` | yes |
| `casper 5.12.1` | warning heading_skip (heading-order) is real: its line in the theme's own source — `error.hbs:54: <h3>{{t "Theme errors"}}</h3>` | yes |
| `casper 5.12.1` | warning heading_skip (heading-order) is real: its line in the theme's own source — `post.hbs:50: <h4 class="author-name">{{authors}}</h4>` | yes |
| `casper 5.12.1` | warning name_missing (link-name) is real: its line in the theme's own source — `author.hbs:54: <a class="author-profile-social-link" href="{` | yes |
| `source 1.7.1` | CONTROL — gscan 6.4.2 at v6, its own Ghost's checker, passes it 0/0 — `0/0` | yes |
| `source 1.7.1` | it fails at least one rule of the quality gate — `8 finding(s)` | yes |
| `source 1.7.1` | error build_leftover (build-leftover) is real: its line in the theme's own source — `partials/icons/checkmark.hbs: no template invokes it (42 tem` | yes |
| `source 1.7.1` | error build_leftover (build-leftover) is real: its line in the theme's own source — `partials/icons/fire.hbs: no template invokes it (42 template` | yes |
| `source 1.7.1` | error build_leftover (build-leftover) is real: its line in the theme's own source — `partials/icons/rss.hbs: no template invokes it (42 templates` | yes |
| `source 1.7.1` | error markup_invalid (duplicate-id) is real: its line in the theme's own source — `partials/icons/lock.hbs:1: <svg xmlns="http://www.w3.org/200` | yes |
| `source 1.7.1` | error markup_invalid (one-main) is real: its line in the theme's own source — `partials/components/post-list.hbs:18: <main class="gh-main">` | yes |
| `source 1.7.1` | warning heading_skip (heading-order) is real: its line in the theme's own source — `post.hbs:35: <h4 class="gh-article-author-name">{{authors}}<` | yes |
| `source 1.7.1` | warning name_missing (link-name) is real: its line in the theme's own source — `author.hbs:23: <a class="gh-author-social-link" href="{{soci` | yes |
| `source 1.7.1` | warning name_missing (link-name) is real: its line in the theme's own source — `post.hbs:30: <a href="{{url}}">{{> "icons/avatar"}}</a>` | yes |

### (g) Promoted settings — `inflozo-probe-custom-settings`: the pilots with A4 #13's switch and choice, its Sub, A17 #1's Title, the accent and the controls fixture's picture promoted (Story 7.10)

Four trees compiled under one name, each gated 0/0 on both pinned gscans before anything uploaded: `start` (each setting at the start the canvas holds), `restarted` (A4 #13's Headline size moved to Display on the canvas), `without_sub` (Sub no longer promoted) and `bare` (nothing promoted), deployed in that story's order; each change made through `PUT /ghost/api/admin/custom_theme_settings/`, with the accent `#1A2B3C` and the picture `/content/images/2026/10/inflozo-probe-rendition.png`. The run began and ended by activating `bare`, so the probe's stored user settings were cleared before the theme was deleted (Ghost deletes a theme's files, never its settings); since Story 7.11 every tree also declares the three dark built-ins, which `bare` declares too, so they were put back to their starts instead.

| Page | Row | Held |
|---|---|---|
| `custom_theme_settings` | CONTROL — the probe theme declaring no user setting lists only the three dark built-ins, at their starts, so every value read below is this run's — `{'color_scheme': 'Auto', 'dark_accent_color': '#E0805A', 'da` | yes |
| `/` | CONTROL — / serves this run's promoted theme — `page word found` | yes |
| `custom_theme_settings` | `show_the_button` listed at its start — `type 'boolean', value True, start True` | yes |
| `custom_theme_settings` | `headline_size` listed at its start — `type 'select', value 'Large', start 'Large'` | yes |
| `custom_theme_settings` | `sub` listed at its start — `type 'text', value 'Orbit Weekly is a letter about the small` | yes |
| `custom_theme_settings` | `title` listed at its start — `type 'text', value 'Everything Orbit Weekly published this s` | yes |
| `custom_theme_settings` | `accent_colour` listed at its start — `type 'color', value '#D96C3F', start '#D96C3F'` | yes |
| `custom_theme_settings` | `picture` listed at its start — `type 'image', value None, start None` | yes |
| `custom_theme_settings` | `color_scheme` listed at its start — `type 'select', value 'Auto', start 'Auto'` | yes |
| `custom_theme_settings` | `dark_accent_color` listed at its start — `type 'color', value '#E0805A', start '#E0805A'` | yes |
| `custom_theme_settings` | `dark_logo` listed at its start — `type 'image', value None, start None` | yes |
| `/` | the switch and the choice draw their start — `data-primary-action="on" data-headline-size="large"` | yes |
| `/` | CONTROL — the secondary action, which follows the promoted primary (its disabledBy), is on while the primary is — `data-primary-action="on" data-secondary-action="on"` | yes |
| `/` | the promoted rich text prints its start, its words alone — `Orbit Weekly is a letter about the small web — the sites peo` | yes |
| `/` | the promoted title prints its start — `Everything Orbit Weekly published this spring` | yes |
| `/` | `--setting-accent` is the pack's light accent — `#D96C3F` | yes |
| `/` | a picture setting unset, on a section with no picture of its own: the element is left out — `no <img class="cx__picture">` | yes |
| `/` | Headline size set to Medium in Ghost: the root reads medium — `data-headline-size="medium"` | yes |
| `/` | Sub changed in Ghost: the page prints Ghost's words — `Sub 6ffbd5ffc040202c` | yes |
| `/` | Title changed in Ghost: the page prints Ghost's words — `Title 6ffbd5ffc040202c` | yes |
| `/` | the accent changed in Ghost: `--setting-accent` carries it — `#1A2B3C` | yes |
| `/` | a picture chosen in Ghost: the section shows it — `<img class="cx__picture" alt="Cargo cranes over a harbour at` | yes |
| `/` | the button off hides Headline size in Ghost: its reader draws the start — `data-primary-action="off" data-headline-size="large"` | yes |
| `/` | the primary off in Ghost: the secondary action follows it off, so it never stands alone (a4/13's disabledBy) — `data-primary-action="off" data-secondary-action="off"` | yes |
| `custom_theme_settings` | CONTROL — Ghost still stores Medium, so the start above is the hidden setting's — `Medium` | yes |
| `/` | Sub emptied in Ghost: the line is left out — `absent` | yes |
| `custom_theme_settings` | Sub emptied in Ghost is held empty — `''` | yes |
| `custom_theme_settings` | a redeploy whose canvas starts at Display keeps the stored Medium — `default 'Display', value 'Medium'` | yes |
| `custom_theme_settings` | and every other value Ghost holds stays — the emptied Sub still empty, never its start again — `accent '#1A2B3C', sub None, unchanged ['accent_colour', 'col` | yes |
| `custom_theme_settings` | a deploy without Sub: Ghost no longer lists it — `['accent_colour', 'color_scheme', 'dark_accent_color', 'dark` | yes |
| `custom_theme_settings` | promoted again and deployed: Sub returns at its start, not the value set before — `Orbit Weekly is a letter about the small web — the sites peo` | yes |

### (h) The three dark built-ins — `inflozo-probe-dark-built-ins`: the pilots with no user setting, compiled Light only and then Light + Dark (Story 7.11)

Two trees, each gated 0/0 on both pinned gscans with an empty quality verdict before anything uploaded, their `default.hbs` byte-identical (no special case): Color scheme starts on Light and on Auto. Each change was made through `PUT /ghost/api/admin/custom_theme_settings/` — Auto, Dark, the Dark accent color `#3366FF`, the Dark logo `https://static.ghost.org/v5.0.0/images/publication-cover.jpg` and Light — with the site's logo set to `https://ghost6.inflozo.com/content/images/2026/10/inflozo-probe-rendition.png` for the run through `PUT /ghost/api/admin/settings/` and restored after. Chromium (the repository's Playwright) read `/` as a visitor's browser does on a light and a dark device.

| Page | Row | Held |
|---|---|---|
| `custom_theme_settings` | CONTROL — the probe lists exactly the three built-ins — `['color_scheme', 'dark_accent_color', 'dark_logo']` | yes |
| `custom_theme_settings` | `color_scheme` declared at its Light only start (Ghost's `default`) and put back to it — `type 'select', value 'Light', default 'Light'` | yes |
| `custom_theme_settings` | `dark_accent_color` declared at its Light only start (Ghost's `default`) and put back to it — `type 'color', value '#E0805A', default '#E0805A'` | yes |
| `custom_theme_settings` | `dark_logo` declared at its Light only start (Ghost's `default`) and put back to it — `type 'image', value None, default None` | yes |
| `/` | CONTROL — / serves this run's theme — `page word found` | yes |
| `/` | Color scheme at its Light only start: <body> carries scheme-light — `['scheme-light']` | yes |
| `/` | Color scheme set to Auto in Ghost: no scheme class — `none` | yes |
| `/` | Color scheme set to Dark in Ghost: <body> carries scheme-dark — `['scheme-dark']` | yes |
| `/ (light device)` | CONTROL — Chromium reads this run's theme — `HTTP 200` | yes |
| `/ (light device)` | CONTROL — the media query reports the emulated device — `False` | yes |
| `/ (light device)` | CONTROL — with the stylesheets off `--accent` reads empty, so the values below are the theme's — `''` | yes |
| `/ (light device)` | pinned Dark: the page resolves dark on either device — the dark ground and the dark accent Ghost seeded — `pins ['scheme-dark'], --bg-page #171511, --accent #E0805A` | yes |
| `/ (dark device)` | CONTROL — Chromium reads this run's theme — `HTTP 200` | yes |
| `/ (dark device)` | CONTROL — the media query reports the emulated device — `True` | yes |
| `/ (dark device)` | CONTROL — with the stylesheets off `--accent` reads empty, so the values below are the theme's — `''` | yes |
| `/ (dark device)` | pinned Dark: the page resolves dark on either device — the dark ground and the dark accent Ghost seeded — `pins ['scheme-dark'], --bg-page #171511, --accent #E0805A` | yes |
| `/` | Dark accent color set in Ghost: the head's settings <style> carries it — `present` | yes |
| `/ (light device)` | pinned Dark: `--accent` is the colour set in Ghost — `#3366FF` | yes |
| `/` | Dark logo set, the site has no logo: no picture carries the stamp and the header draws its wordmark — `dark logo in the head, stamp none, wordmark drawn` | yes |
| `/` | the site has a logo: the header's logo picture carries the stamp — `stamped` | yes |
| `/` | Dark logo set in Ghost: the head's settings <style> carries it as a url() — `present` | yes |
| `/ (light device)` | pinned Dark: the logo picture draws the Dark logo, its own `src` still Ghost's logo — `content url("https://static.ghost.org/v5.0.0/images/publicat` | yes |
| `/ (light device)` | pinned Light: the logo picture draws Ghost's logo — `content` is `normal` — `pins ['scheme-light'], content normal, src https://ghost6.in` | yes |
| `/ (dark device)` | pinned Light: the logo picture draws Ghost's logo — `content` is `normal` — `pins ['scheme-light'], content normal, src https://ghost6.in` | yes |
| `custom_theme_settings` | a Light + Dark deploy (start Auto) keeps the stored Light — `default 'Auto', value 'Light'` | yes |
| `custom_theme_settings` | and keeps the Dark accent color and the Dark logo set in Ghost — `'#3366FF', 'https://static.ghost.org/v5.0.0/images/publicati` | yes |
| `/` | so the redeployed site is still pinned Light — `['scheme-light']` | yes |
| `custom_theme_settings` | CONTROL — the probe's built-ins read back at their starts — `{'color_scheme': 'Light', 'dark_accent_color': '#E0805A', 'd` | yes |
| `settings` | CONTROL — the site's logo read back as it was before the run (no logo read as none in either spelling) — `None (before None)` | yes |

### (i) The locale files — `inflozo-probe-locales`: the pilots compiled in German with two overrides, and three probes made from it (Story 7.12)

Two trees compiled under one name, each gated 0/0 on both pinned gscans with an empty quality verdict before anything uploaded: German (`nav.more = "Mehr", post.reading_time = "{minutes} Min. Lesezeit"`; `en.json` and `de.json` with equal key sets) and Russian (Inter's whole faces beside Fraunces' latin pair, §D.b — gated locally only). Three probes were made from the German tree, never compiled: `valid` adds `<p class="probe-post-only">{{t "post.share"}}</p>` to `post.hbs` with "Teilen" in its `de.json`; `broken_default` puts `Mehr {` on `nav.more`, which A1 #1 prints in `default.hbs`'s header on every page; `broken_post` puts `Teilen {` on `post.share`, which only a post prints. The site's Publication Language was set through `PUT /ghost/api/admin/settings/` and put back.

| Page | Row | Held |
|---|---|---|
| `gscan 4.49.7` | gscan passes `broken_default`'s de.json — it parses JSON and reads no ICU, so only Inflozo's judge refuses the value — `0 error(s) / 0 warning(s)` | yes |
| `gscan 6.4.2` | gscan passes `broken_default`'s de.json — it parses JSON and reads no ICU, so only Inflozo's judge refuses the value — `0 error(s) / 0 warning(s)` | yes |
| `gscan 4.49.7` | gscan passes `broken_post`'s de.json — it parses JSON and reads no ICU, so only Inflozo's judge refuses the value — `0 error(s) / 0 warning(s)` | yes |
| `gscan 6.4.2` | gscan passes `broken_post`'s de.json — it parses JSON and reads no ICU, so only Inflozo's judge refuses the value — `0 error(s) / 0 warning(s)` | yes |
| `/` | CONTROL — this run's theme, under locale de (`<html lang>`) — `HTTP 200, lang 'de'` | yes |
| `/ (locale de)` | A1 #1's More label prints de.json's override — `'Mehr'` | yes |
| `/probe-gated-post/ (locale de)` | the post's reading time prints de.json's override — `HTTP 200, 'Min. Lesezeit' found` | yes |
| `/` | CONTROL — this run's theme, under locale fr (`<html lang>`) — `HTTP 200, lang 'fr'` | yes |
| `/ (locale fr)` | with no fr.json, the More label prints en.json's English — the file fallback — `'More'` | yes |
| `/ (valid)` | CONTROL — the valid twin answers 200 with its More label — `HTTP 200, 'Mehr'` | yes |
| `/probe-gated-post/ (valid)` | CONTROL — the valid twin answers 200 on a post with the planted label — `HTTP 200` | yes |
| `/probe-gated-post/ (valid)` | `'{minutes}' Min. Lesezeit` prints its placeholder filled, the apostrophes kept — as 5.4.3 (parser 2.1.3) and the shim print it locally, so 5.4.3 does not quote it — `"'0' Min. Lesezeit"` | yes |
| `/ (broken_default)` | `Mehr {` on a label default.hbs prints on every page: `/` errors — `HTTP 400 — '400 — [default.hbs] Expected "\'", ",", [0-9], o` | yes |
| `/probe-gated-post/ (broken_default)` | and so does a post — `HTTP 400 — '400 — [default.hbs] Expected "\'", ",", [0-9], o` | yes |
| `/probe-gated-post/ (broken_post)` | `Teilen {` on a label only a post prints: the post errors — `HTTP 400 — '400 — [post.hbs] Expected "\'", ",", [0-9], or a` | yes |
| `/ (broken_post)` | while `/`, which does not print it, answers 200 — "every page that shows it" — `HTTP 200` | yes |
| `settings` | CONTROL — the site's locale read back as it was before the run — `'en' (before 'en')` | yes |

### (j) Designed cards — `inflozo-probe-cards`: the pilots with a designed callout, toggle and gallery (Story 7.13)

One tree, gated 0/0 on both pinned gscans with an empty quality verdict before anything uploaded: `card_assets` `{"exclude": ["callout", "gallery", "toggle"]}`, `cards.css` D12's two widths, then Ghost's own `callout.css` · `gallery.css` · `toggle.css` under one header naming Ghost, then this theme's rules (the record `{"callout": {"emoji": "off"}, "toggle": {"chevron": "left"}, "gallery": {"gutter": "loose"}}`), and `cards.js` Ghost's `gallery.js` · `toggle.js`. Chromium (the repository's Playwright) read `inflozo-style-guide-page` — C.4's article as a Ghost page, a draft, `record-cards.py`'s — through its preview link, which Ghost renders with the active theme's `page.hbs`; then again with every request for the theme's `cards.js` refused.

| Page | Row | Held |
|---|---|---|
| `gscan 4.49.7` | the designed callout, toggle and gallery gate 0/0 — every GS050 rule each restores is answered by its copy in cards.css — `0 error(s) / 0 warning(s)` | yes |
| `gscan 6.4.2` | the designed callout, toggle and gallery gate 0/0 — every GS050 rule each restores is answered by its copy in cards.css — `0 error(s) / 0 warning(s)` | yes |
| `cards.min.css (site theme)` | CONTROL — under the site's own theme, Ghost's bundle carries the callout, the toggle and the gallery — `HTTP 200, 46231 bytes` | yes |
| `cards.min.js (site theme)` | CONTROL — and its script bundle carries the toggle's and the gallery's — `HTTP 200` | yes |
| `/` | CONTROL — this run's theme, by its page word — `HTTP 200` | yes |
| `/` | the head links cards.css before screen.css, both before {{ghost_head}}'s card bundle — `cards.css at 3213, screen.css at 3289, bundle at 7829` | yes |
| `assets/css/cards.css` | served at its {{asset}} address as text/css, byte for byte the compiled cards.css — `HTTP 200, text/css; charset=UTF-8, 5486 bytes` | yes |
| `assets/js/cards.js` | its tag once, defer, and its {{asset}} address answers a JavaScript type with the compiled cards.js — its first real Ghost — `HTTP 200, application/javascript; charset=UTF-8, 1352 bytes` | yes |
| `assets/js/` | CONTROL — a script the theme does not carry answers 404, so the 200 above is cards.js's own — `HTTP 404` | yes |
| `LICENSE-ghost.txt` | Ghost's licence, served at the root as compiled — `HTTP 200` | yes |
| `cards.min.css` | Ghost's own bundle no longer carries the callout, the toggle or the gallery — `HTTP 200, absent: ['callout', 'toggle', 'gallery']` | yes |
| `cards.min.css` | CONTROL — it is still Ghost's bundle: a card not designed (the bookmark) is in it — `43192 bytes, 13 undesigned chunk(s) found` | yes |
| `cards.min.js` | Ghost's own script bundle no longer carries the toggle's or the gallery's — `HTTP 200, 6399 bytes` | yes |
| `cards.min.js` | CONTROL — it is still Ghost's bundle: an undesigned card's script (audio, video) is in it — `audio, video` | yes |
| `inflozo-style-guide-page (preview)` | CONTROL — the preview is this theme's (its cards.css linked) and draws a toggle and a gallery — `HTTP 200, 1 toggle(s), 5 image(s)` | yes |
| `inflozo-style-guide-page (preview)` | the page asked for the theme's cards.js — `/assets/js/cards.js, /public/cards.min.js` | yes |
| `inflozo-style-guide-page (preview)` | the toggle opens: closed as rendered, open with its content shown after a click on its heading — `close -> {'state': 'open', 'height': 22.796875}` | yes |
| `inflozo-style-guide-page (preview)` | the gallery proportions: every image's flex is its own width over its height, as gallery.js sets it — `1.77778 1 0%, 1.45455 1 0%, 1.77778 1 0%, 1.45455 1 0%, 1.77` | yes |
| `inflozo-style-guide-page (preview)` | the callout's emoji is hidden — the designed value's rule in cards.css reached the page — `'none'` | yes |
| `inflozo-style-guide-page (preview)` | the toggle's corner is the pack's `--radius-card`, re-pointed after Ghost's copy (its own 4px), FR-Q7 — `8px (--radius-card 8px)` | yes |
| `inflozo-style-guide-page (preview)` | the gallery's gap is the Loose gutter's — `'2rem'` | yes |
| `inflozo-style-guide-page (preview)` | CONTROL — with the theme's cards.js refused, the toggle stays shut and no image proportions: the rows above are that file's doing — `close -> {'state': 'close', 'height': 0}, flex ['', '', '']` | yes |
| `themes/` | CONTROL — the site's own theme read back as active after the probe was deleted — `'casper' (before 'casper')` | yes |

### What it means

- **A designed card is the theme's, and only it.** Excluding the callout, the toggle and the gallery took them out of the stylesheet and the script bundle Ghost injects, while the cards no one designed stayed in both; the theme's `cards.css` and `cards.js` were served as compiled at their `{{asset}}` addresses, and on a real page the toggle opened, the gallery proportioned and the designed values took effect — the toggle's corner the pack's — from the theme's own files, since refusing `cards.js` alone stopped both. `cards.css` is linked before `screen.css`, both before `{{ghost_head}}`'s bundle, so the theme's own rules come after Ghost's copy and a section's after both (AD-18). Both pinned gscans pass the tree: each rule an excluded card restores is answered by Ghost's own copy, and the names Ghost's CSS lacks by the theme's own lines.
- **A theme speaks its project's language, under Ghost's own setting.** With the Publication Language `de`, Ghost read `locales/de.json` and printed the overrides; with `fr`, which no file names, it printed `en.json`'s English — a file is read only by its exact name, and `en.json` is the fallback, so every theme ships it. A label Ghost's intl-messageformat 5.4.3 cannot parse errored exactly the pages that print it (the statuses are in the table), and both pinned gscans passed the file that carried it: Inflozo's own judge, `overrideRefusal`, at entry and again at compile, is what keeps such a value off a site (FR-Q8).
- **Every theme carries the three dark built-ins, and each works the moment it is changed in Ghost.** A Light only site with Color scheme at its start was pinned Light; Color scheme set to Auto wrote no class and set to Dark pinned the page dark on a light device and a dark one alike; the Dark accent color reached the head and `--accent` in dark; and the Dark logo replaced Ghost's logo in dark while the picture drew Ghost's own in light — each on the next load, with no redeploy. Deployed again as Light + Dark, the site kept every value Ghost stored, so it stayed pinned Light (Question 2, which Story 7.18's Pre-flight says).
- **A promoted setting reaches Ghost's own Design panel and the page reads it.** Every key Inflozo declared was listed at the start the canvas holds; a switch, a choice, two texts, the accent and a picture each changed in Ghost and the page followed; a choice its condition hides drew its start while Ghost still stored the other value; and a text emptied in Ghost left the page. A redeploy with a new start kept every stored value, and a deploy that left a key out made Ghost forget it — promoted again, it came back at its start (Questions 1 and 2, as ruled).
- **The quality gate reads a theme as Ghost renders it.** On the five pages read, axe-core found nothing the gate's empty verdict did not already say, and every page's heading levels were one of the gate's alternatives for its template. With a heading skip and a nameless link planted, axe-core on Ghost's own page and the gate on the files named exactly those two.
- **Ghost's own themes pass gscan and fail this gate.** Casper and Source score 0/0 on their own Ghost's checker, and each fails at least one quality rule — every finding shown at its line in their source. That is the gap FR-J17 exists for: gscan certifies a Ghost theme, not a good one.
- **A customer's words never trip Ghost's checker, and visitors read them as typed.** The four words gscan counts as errors with no brace at all were typed into A4 #13's eyebrow and `currency_symbol` into every layer name; the templates carried each with one character as its HTML code, the gate found nothing on either checker, and `/` read the eyebrow back exactly as typed.
- **Ghost 6's own checker answers as the gate says.** On the same files, the errors on T1's theme record — or, for the fatal probe, in its 422 `ThemeValidationError` — carried the codes and `fatal` flags `runGscan` gave; a fatal result refused the theme and left nothing installed, while non-fatal errors installed it. T1 returned no warnings, as Ghost empties them in production, so the page switch the gate warns on is never Ghost's to show. The cascade probe reported every `package.json` rule broken on T1, and the gate said it as one sentence naming `probe_setting`.
- **Each post's page sits in Ghost's article.** The gated post, signed out, and the newest public post (`/on-typography-and-restraint/`) each carried one `<article>` around the page's sections, with the header outside, and its class was Ghost's `post_class` exactly as computed from the Content API's record — ending ` post-access-…` on the gated post (`post no-image post-access-paid`) and with nothing after it on the public one. So a site owner's own CSS can style a members-only, featured or tagged post. Nothing in Ghost styles these classes itself.
- **Ghost's helpers sit where Ghost expects them.** Every page's `<body>` carried Ghost's template class and never the bare `post`, and every `<head>` carried Ghost's generator meta and Portal's script once each — `{{ghost_head}}`'s, since the theme writes neither.
- **Every `data-portal` on `/` opens a real Portal page** (3 read, each matching `PORTAL_PAGE`).
- **Pictures are offered as WebP.** The rendition every `srcset` candidate asks for was served at its own path as `image/webp`, while a width no theme declares was redirected to the original; `src` keeps the picture's own format.
- **Labels go through `{{t}}`, and `en.json` answers them.** A1 #1's More label printed the English from the shipped `en.json`, where §75 printed `nav.more`. No visitor sees this yet: nothing deploys before Story 7.18.
- **The theme's script reaches the page as built.** `/`'s head carried `main.js`'s tag once, `defer`, in the form `{{asset}}` resolves to, and its address answered with a JavaScript type and the compiled bytes — so `core` loads on every page without holding it up.
- **The theme carries its own fonts, and Ghost serves them as built.** Each font address in the page's own `<style>` answered `font/woff2` with the bytes `pool.json` records, and each preload `href` was, verbatim, one face's `src` — one `{{asset}}` address, so the preload is the fetch. No visitor's browser asks a font host.
- **The licences travel with the fonts**, served at the root as compiled.
- **`screen.css` is served as compiled**, byte for byte: AD-18's two Ghost font variables (so a font picked in Ghost Admin wins, and GS051 is answered with no scaffold), the canvas's base, and A4 #13's dark rules on the hook its root carries — the key the editor hashes for Home's page 1.
- **Every standard template ships.** An untouched Tag page compiled from its Synthesis Default and rendered its feed; a designed Tag page 2 rendered its own design inside `{{#is "paged"}}` while page 1 kept the default; an Author page whose one feed is hidden rendered its layout alone.
- **FR-H2's guard is Ghost's to read.** The author's page 2 carried `noindex` in its `<head>` and its page 1 did not; the tag's page 2, which has a feed, carried none. Ghost's own canonical on that page 2 is the page's own URL, so a theme canonical "to page 1" would have been a second, contradicting one.
- **`<main id="site-main">` wraps the page alone**, once on every page, with the header outside it — Story 9.1's skip link lands there.
- **A missing `error.hbs` is Ghost's own error page**, served with a 404 and none of the theme's styles (Question 1, until Epic 10 brings an error design).
- **The paywall partial wins whenever a template invokes any partial**, with no explicit `{{> "content-cta"}}`; with no partial invoked, Ghost's own call to action shows. §15b's library rule is corrected (its dated note).
- **Stories 7.1's and 7.2's rows still hold** on the larger tree: user text inert, comments shipped to no visitor, `package.json` read whole, and its `cards.min.css` hash equals the site theme's, whose `card_assets` is `true`.
- **What this does NOT say.** The scaffold is Story 10.79's, nothing here deployed through Inflozo's own path (Story 7.18), no paywall was compiled (no paywall design exists until Story 10.107), and Ghost 5's half is DW-326's, at Story 15.7 (R-238: T3 retired) — Ghost 5's prefix glob, which makes `header` drop `header_v2` too, is read in source, and a Ghost 5 site with all four scripted cards designed linking a `cards.min.js` it never wrote is recorded for that pass. The cards were read on a draft page's preview through the stand-in `page.hbs`: no pilot prints a post's body before A25. What `main.js` does in a browser is `core.test.mjs`'s and §42's, not a page read here. Ghost's post labels sit on each post's own page only, never on a card in a list (Story 7.6's Question 1, ruled option 1), so no list was read for them; gscan's deprecation rules are the local gate's, not a page read. Two shapes the compiler writes were not rendered here (Story 7.3's review, 2026-10-08): the compiled `page.hbs` (the stand-in was uploaded; Story 10.79's run renders the compiler's own), and the guard's comma list — the pilots guard `author` alone, so `{{#is "index, tag, author"}}` and the `index` and `tag` contexts rest on `helpers/is.js` (split on `,`, OR) read in source, not on a page read. Story 7.4's dark rule was read as served, never drawn: which mode a visitor sees is the token block's, held in Chromium by the keyboard gate (`mode.spec.mjs`), and the strip's soundness is CI's (`cssFailures`), not a page read.

## 82. The Routes Manager's `routes.yaml` — every file `routesYaml` writes accepted and read back as meant by Ghost 6.58.0's and 5.130.6's own route-settings code, and one emitted file on T1: a tag collection owning its posts two per page, a featured channel's feed, the index-first control and T1's own file restored byte for byte · T1 · 2026-10-16

**Command.** `node tools/probe/record-routes.mjs --t1` — three `POST settings/routes/yaml/` to T1 (the emitted file, the index-first control, and T1's own file restored in a `finally` that encloses both and read back), and nothing else: no post, tag, theme or setting. Ghost itself keeps a dated copy of each file an upload replaces (`routes-YYYY-MM-DD-HH-mm-ss.yaml` in `content/settings`, 6.58.0's `FileStore.js:106-117`), so a run leaves three such backups on T1's disk. *(This sentence added at Story 7.16a's Review, 2026-10-17, read in Ghost 6.58.0's source; the recorder now writes it.)*

**Ghost.** T1 `ghost6.inflozo.com` (`site/` version 6.58), active theme `casper`; the tag `craft` (9 published posts); the template `custom-inflozo-probe.hbs` is in no theme, so the collection and the channel render with Ghost's fallback `index` (F6).

**The controls, each of which voids the run:** `limit: abc` refused by Ghost 6's own parser; a collection with no `permalink:` refused by both majors' own code; under T1's own routing `/` links one of the tag's posts and both segments are free; and the same file with Ghost's default index FIRST (its inverse filter dropped too — the first router whose filter matches owns a post, `lazy-url-service.js:300-303`, so with the inverse in place `/`'s position alone changes nothing) leaves the collection owning none of its posts and puts them back under `/`.

**The file uploaded** (`routesYaml`, never hand-written):

```yaml
collections:
  /inflozo-probe/:
    permalink: /inflozo-probe/{slug}/
    template: custom-inflozo-probe
    filter: "tag:'craft'"
    limit: 2
  /:
    permalink: /{slug}/
    template: index
    filter: "tag:-'craft'"

routes:
  /inflozo-probe-featured/:
    controller: channel
    template: custom-inflozo-probe
    filter: "featured:true"

taxonomies:
  tag: /tag/{slug}/
  author: /author/{slug}/
```

### (a) Ghost's own route-settings code, from the npm tarballs (read only)

| Ghost · file | Row | Got | Held |
|---|---|---|---|
| [6.58.0] tarball | sha512 is the pin and the registry's dist.integrity; its own pins installed | `js-yaml@4.3.0 zod@4.4.3 @tryghost/tpl@2.3.8 @tryghost/errors@3.3.8` | yes |
| [5.130.6] tarball | sha512 is the pin and the registry's dist.integrity; its own pins installed | `js-yaml@4.1.0 lodash@4.17.21 @tryghost/tpl@0.1.35 @tryghost/errors@1.3.8` | yes |
| [6.58.0] one collection | accepted, and read back as meant | `order /tutorials/ / · filters 2 · limits [10] · routes 0` | yes |
| [5.130.6] one collection | accepted, and read back as meant | `order /tutorials/ / · filters 2 · limits [10] · routes 0` | yes |
| [6.58.0] collection order — two All collections | accepted, and read back as meant | `order /craft/ /field-notes/ / · filters 3 · limits [6] · routes 0` | yes |
| [5.130.6] collection order — two All collections | accepted, and read back as meant | `order /craft/ /field-notes/ / · filters 3 · limits [6] · routes 0` | yes |
| [6.58.0] the owner's test — an All collection before a one-condition one | accepted, and read back as meant | `order /craft/ /field-notes/ / · filters 3 · limits [6] · routes 0` | yes |
| [5.130.6] the owner's test — an All collection before a one-condition one | accepted, and read back as meant | `order /craft/ /field-notes/ / · filters 3 · limits [6] · routes 0` | yes |
| [6.58.0] Any of several, multi-value and none-of | accepted, and read back as meant | `order /notes/ /quiet/ / · filters 3 · limits [] · routes 0` | yes |
| [5.130.6] Any of several, multi-value and none-of | accepted, and read back as meant | `order /notes/ /quiet/ / · filters 3 · limits [] · routes 0` | yes |
| [6.58.0] every field, a channel, a static route and taxonomies | accepted, and read back as meant | `order /members-picks/ / · filters 4 · limits [12, 4] · routes 3` | yes |
| [5.130.6] every field, a channel, a static route and taxonomies | accepted, and read back as meant | `order /members-picks/ / · filters 4 · limits [12, 4] · routes 3` | yes |
| [6.58.0] routes only — the index collection carries no filter | accepted, and read back as meant | `order / · filters 0 · limits [] · routes 1` | yes |
| [5.130.6] routes only — the index collection carries no filter | accepted, and read back as meant | `order / · filters 0 · limits [] · routes 1` | yes |
| [6.58.0] a relative channel of every unit and operator | accepted, and read back as meant | `order / · filters 2 · limits [] · routes 2` | yes |
| [5.130.6] a relative channel of every unit and operator | accepted, and read back as meant | `order / · filters 2 · limits [] · routes 2` | yes |
| [6.58.0] CONTROL limit: abc in "one collection" | refused as Ghost's ValidationError naming limit | `ValidationError: The following definition "collections['/tutorials/'].limit" is invalid: limit must be a number or "all" (e.g. limit: 5), but the text "abc" was` | yes |
| [5.130.6] RECORDED limit: abc in "one collection" | what this Ghost does with it (F3: Ghost 5 checks nothing) | `accepted, limit read as "abc"` | yes |
| [6.58.0] CONTROL a collection with no permalink in "one collection" | refused as Ghost's ValidationError naming permalink | `ValidationError: The following definition "collections['/tutorials/']" is invalid: Please define a permalink route, e.g. permalink: /{slug}/.` | yes |
| [5.130.6] CONTROL a collection with no permalink in "one collection" | refused as Ghost's ValidationError naming permalink | `ValidationError: The following definition "/tutorials/" is invalid: Please define a permalink route.` | yes |
| [6.58.0] the T1 file | accepted, and read back as meant | `order /inflozo-probe/ / · filters 3 · limits [2] · routes 1` | yes |
| [6.58.0] the T1 control file (index first, unfiltered) | accepted, and read back as meant | `order / /inflozo-probe/ · filters 2 · limits [2] · routes 1` | yes |
| [5.130.6] the T1 file | accepted, and read back as meant | `order /inflozo-probe/ / · filters 3 · limits [2] · routes 1` | yes |
| [5.130.6] the T1 control file (index first, unfiltered) | accepted, and read back as meant | `order / /inflozo-probe/ · filters 2 · limits [2] · routes 1` | yes |

### (b) T1 `ghost6.inflozo.com` (6.58)

| Step | Row | Got | Held |
|---|---|---|---|
| 1 settings/routes/yaml/ | T1's own routes.yaml read and saved before any write | `130 bytes, sha256 b2d675260a6071be… → /tmp/inflozo-routes-xrKzcM/original-routes.yaml` | yes |
| 1 themes/ | the active theme carries no custom-inflozo-probe.hbs, so the collection and channel render with Ghost's fallback index (F6) | `casper — custom templates: none` | yes |
| 1 / | CONTROL — under T1's own routing, / links at least one of tag craft's posts | `6 of 9` | yes |
| 1 /inflozo-probe/ · /inflozo-probe-featured/rss/ | CONTROL — both segments are free before the upload | `HTTP 404 · HTTP 404` | yes |
| 2 POST settings/routes/yaml/ | the emitted file uploads | `HTTP 200` | yes |
| 3 posts/ (Admin url) | every one of tag craft's published posts lives at /inflozo-probe/<slug>/ | `/inflozo-probe/on-typography-and-restraint/ /inflozo-probe/notes-from-a-slow-rebuild/ /inflozo-probe/against-the-redesign/ …` | yes |
| 3 /inflozo-probe/on-typography-and-restraint/ | the tagged post answers 200 at its new address | `HTTP 200` | yes |
| 3 /inflozo-probe/ | page 1 answers 200 and links exactly 2 of the tag's posts (limit: 2) | `HTTP 200, 2 linked: /inflozo-probe/on-typography-and-restraint/ /inflozo-probe/notes-from-a-slow-rebuild/` | yes |
| 3 /inflozo-probe/page/2/ | page 2 answers 200 and links the next 2, none of page 1's | `HTTP 200, 2 linked: /inflozo-probe/against-the-redesign/ /inflozo-probe/the-paragraph-is-the-unit/` | yes |
| 3 / | / links none of the tag's posts, at either address | `0 linked` | yes |
| 3 /inflozo-probe-featured/rss/ | the featured channel's feed serves RSS | `HTTP 200, application/rss+xml; charset=utf-8, 8 items` | yes |
| 4 POST settings/routes/yaml/ | the index-first control uploads | `HTTP 200` | yes |
| 4 posts/ (Admin url) | CONTROL — with the default index first, every tagged post is back at /<slug>/ | `/on-typography-and-restraint/ /notes-from-a-slow-rebuild/ /against-the-redesign/` | yes |
| 4 /inflozo-probe/ | CONTROL — the collection answers 200 and lists none of its posts | `HTTP 200, 0 linked` | yes |
| 4 / | CONTROL — / links the tag's posts again | `6 linked` | yes |
| 5 settings/routes/yaml/ | T1's own routes.yaml restored and read back byte for byte | `130 bytes, sha256 b2d675260a6071be… (saved b2d675260a6071be…)` | yes |

- **Order decides ownership; the inverse filter decides it too.** With the index last carrying the inverse, the tag's posts live under the collection, two per page, and `/` lists none; with Ghost's default index first, the collection owns nothing. With the inverse in place the index's position is a second guard, not the operative one.
- **`limit:` is the route's own page size**, read by the collection over `posts_per_page`; Ghost 6 refuses a non-number, and Ghost 5's answer is recorded above.
- **What this does NOT say.** Ghost 5 on a server is DW-326's, at Story 15.7 (R-238: T3 retired) — its half here is its own code, read locally. Nothing deployed through Inflozo's own path (Story 7.17 uploads); no theme template was drawn for a route (Story 7.16b); a relative date in a collection was not executed (R-246 keeps rolling dates to channels).

## 83. A Routes Manager template compiled FLAT — no `{{#post}}`, no article — drawing its section at a static route on T1, where the same template in the entry form draws nothing (F1), with T1's own `routes.yaml` put back byte for byte — beside `cards.css` on every theme, and a designed callout, toggle and gallery switched off in Ghost's own card bundle — styled by Ghost's own copy in the theme's `cards.css` and run by the theme's own `cards.js`, the toggle opening and the gallery proportioning in a real browser — beside the locale files under Ghost's own Publication Language — `en.json` on every theme and the language's file beside it, read exactly by name with `en.json` the fallback, and a label 5.4.3 cannot parse erroring every page that shows it and no other — beside the three dark built-ins in Ghost's own Design panel — a Light only site starting pinned Light, Color scheme, the Dark accent color and the Dark logo each changed in Ghost and drawn on the next load, and Ghost keeping each stored value across a Light + Dark redeploy — beside promoted settings: every kind at the canvas's start, a change per kind reaching the page, a hidden setting drawing its start, Ghost keeping a value across a new start and forgetting a dropped key — beside the emitted-theme quality gate: axe-core on Ghost's own pages agreeing with `qualityGate`, a planted probe named by both, and Ghost's Casper and Source as its negative control, beside the gscan gate, a customer's words inert to gscan and the pilots compiled with Ghost's article, WebP `srcset`s, `main.js`, Paper's fonts, their licences, a section's dark hook, every standard template and the paywall mechanism, rendered by Ghost, T1 · 2026-10-17

**Command.** `python3 tools/probe/record-theme-assembly.py` — three theme uploads (the compiled pilots, then two hand-written paywall probes), each activated, the previous theme restored and the probe theme deleted in a `finally` that encloses the upload (DW-332), both read back; Story 7.8's quality probe (the pilots plus a planted heading skip and a nameless link), activated, then restored and deleted the same way; Story 7.7's three probe uploads (the compiled pilots unscaffolded, a fatal probe, a cascade probe), none activated, each deleted in a `finally` that encloses its upload and the active theme read back after each; Story 7.10's probe theme (`inflozo-probe-custom-settings`), uploaded and activated for each tree it deploys — the bare theme, `start`, `restarted`, `without_sub`, `start` again and the bare theme to clear it — its own `custom_theme_settings` written through Ghost's API and cleared by activating it with nothing declared, then restored and deleted the same way; Story 7.11's probe theme (`inflozo-probe-dark-built-ins`), uploaded and activated Light only and then Light + Dark, its three built-ins written through Ghost's API and put back to their starts before it was deleted, and the site's logo set to the run's picture for the Dark logo rows, then restored and read back; Story 7.12's probe theme (`inflozo-probe-locales`), uploaded and activated four times (the German pilots, `valid`, `broken_default`, `broken_post`) with the site's Publication Language set to `de`, `fr` and `de` through `PUT /ghost/api/admin/settings/`, then the locale put back and read back and the theme restored and deleted the same way; Story 7.13's probe theme (`inflozo-probe-cards`), uploaded, activated, then restored and deleted the same way, with `inflozo-style-guide-page` read through its preview link and never written; Story 7.16b's two probe themes (`inflozo-probe-route-template`, then `inflozo-probe-route-entry`), each uploaded and activated, and T1's own `routes.yaml` uploaded with one line added (`/inflozo-probe-template/: custom-probe-template`), then put back and read back byte for byte, and the themes restored and deleted the same way; the one `w750` rendition and the one `w750` WebP rendition Ghost saves the first time it is asked for each; no content, no other site setting and no key written. The picture is `/content/images/2026/10/inflozo-probe-rendition.png`. T1 only (R-238); the Ghost 5 half is DW-326's, at Story 15.7. §70 to §81 are Stories 7.1's to 7.13's records (§82 is Story 7.16a's routes recorder); this re-runs their rows beside Story 7.16b's. Ghost 6.58.0's npm tarball (`https://registry.npmjs.org/ghost/-/ghost-6.58.0.tgz`) is read, never installed, for Casper and Source.

**Why.** Story 7.3's compiler resolves every standard template through `designate`, `synthesize` and `pageTwoStack`, writes an archive's designed page 2 inside `{{#is "paged"}}`, wraps `{{{body}}}` in `<main id="site-main">`, puts FR-H2's `noindex` guard in `default.hbs`'s head, and leaves out an untouched `error.hbs` the library cannot fill (Question 1, ruled option 1). It writes a designed paywall as `partials/content-cta.hbs` with no explicit `{{> "content-cta"}}`, on the strength of a source reading that corrects §15b. Story 7.4's ships the pairing's pool woff2 files in `assets/fonts/`, preloads the two roman faces and writes their `@font-face` rules in `default.hbs`'s head through one `{{asset}}` address each, puts each family's licence at the root, and writes `screen.css` as the token block — AD-18's two `--gh-font-*` variables, then A4 #13's dark override on its hook — the canvas's base, and each design's sheet stripped to what its placed roots reach. Story 7.5's writes `assets/js/main.js` — `core` and each declared module with a file, `core` alone on the pilots, whose `nav-drawer` and `member-form` have no file yet and ship at rest — behind one `defer` tag in `default.hbs`'s head after the stylesheet, and `README.md`'s Scripts section. Story 7.6's wraps the sections of every template whose matrix row opens `{{#post}}` in `POST_ARTICLE` — `<article class="{{post_class}}{{#unless access}} post-access-{{visibility}}{{/unless}}">` — and asks Ghost for WebP in every `srcset` candidate (`format="webp"`); since Story 7.12 every theme ships `locales/en.json`, so a `{{t}}` label prints its English where §75 printed its key. Story 7.7's gate, `gscanGate` (`@inflozo/theme-compiler/gate`), runs each Ghost major's own pinned gscan over a compiled theme and maps it through one table (AD-24); the runtime's escaper and the boundary comment write gscan's brace-free trigger words inert (AD-36), so the page word carried the four error words after its nonce and the layer word `currency_symbol`. `check-snapshots` holds the tree in CI; this is a real Ghost reading it. Gate — the product's own, `gscanGate` (gscan reads `.js` too, so `main.js` is checked; §74 and §75 said otherwise, and carry a dated correction), with the scaffold (the stand-in `page.hbs`, Story 10.79's, for GS110; since Story 7.13 the compiler writes `cards.css` itself, D12's two widths on tokens): Ghost 5 via gscan 4.49.7 at `v5` — 0 errors / 0 warnings · Ghost 6 via gscan 6.4.2 at `v6` — 0 errors / 0 warnings.

**The tree uploaded** (28 files): `author.hbs`, `default.hbs`, `home.hbs`, `index.hbs`, `post.hbs`, `tag.hbs`, `assets/css/cards.css`, `assets/css/screen.css`, `assets/js/main.js`, `README.md`, `package.json`, 6 font files — `assets/fonts/fraunces-roman-latin-ext.woff2`, `assets/fonts/fraunces-roman-latin.woff2`, `assets/fonts/inter-italic-latin-ext.woff2`, `assets/fonts/inter-italic-latin.woff2`, `assets/fonts/inter-roman-latin-ext.woff2`, `assets/fonts/inter-roman-latin.woff2` — the licences `LICENSE-fraunces.txt`, `LICENSE-inter.txt`, and 7 partials — `partials/post-card.hbs`, `partials/sections/default/header-layerfc78712edf37d49c-currency-symbol.hbs`, `partials/sections/home/latest-post-layerfc78712edf37d49c-currency-symbol.hbs`, `partials/sections/post/post-header-layerfc78712edf37d49c-currency-symbol.hbs`, `partials/sections/shared/newsletter-p-idleakleakpsitetitle-layerfc78712edf37d49c-curr.hbs`, `partials/sections/shared/post-grid-layerfc78712edf37d49c-currency-symbol.hbs`, `partials/sections/tag/post-grid-layerfc78712edf37d49c-currency-symbol.hbs` — compiled; then the scaffold, `page.hbs`. `package.json` was handed `inflozo-probe-theme-assembly` · `1.0.0` · "The five pilots, compiled" and `posts_per_page` 8 (T1 publishes 33 posts; the tag `craft` 9 and the author `umang` 12, each the busiest of its kind).

**The controls, each of which voids the run:** the layer word is in the uploaded templates and the hostile layer name in the uploaded `home.hbs`, so their absence from the pages is the comments' doing; the `noindex` meta is in the uploaded `default.hbs` and no `error.hbs` was uploaded; every page read was this run's theme (`/` by its page word, the others by the same `screen.css` asset hash); every page 2 read answered 200; under the site's own theme (`casper`), its `package` carries no marker and no 750 width, and `w750` was redirected to the original; after activation, `w751` was redirected to the original; a font and a licence the theme does not carry answered 404, so each 200 read was the file's own; A17 #1's root carried no hook, so A4 #13's is the override's doing; `main.js` and its tag were in the uploaded tree, and a script the theme does not carry answered 404, so the 200 read at the tag's address was `main.js`'s own; the uploaded `post.hbs` carried the article and every uploaded `srcset` candidate asked for WebP, no uploaded file wrote a generator meta or named `portal.min.js`, and `locales/en.json` and no other locale file was uploaded; the Content API said the gated post is not public and the other post is; `/` carried at least one `data-portal`; and `size/w751/format/webp/` was redirected to the original. For the paywall: the Content API says the post is not public, each read carried its own theme's marker, and the control theme rendered Ghost's own call to action. Story 7.7's: the uploaded templates carried each typed word's inert form and none raw, and the local gate gave the scaffolded tree an empty verdict on both checkers; for the three probes, the active theme read back after each was the site's own, the gate's raw report carried what each probe plants (the two `GS050`s, `GS005-TPL-ERR` fatal, `GS010-PJ-PARSE` with the cascade), and the active theme's custom settings read the same before and after the cascade probe. Every one held.

### (a) The compiled pilots — T1 `ghost6.inflozo.com` (6.58.0), locale `en`

| Page | Row | Held |
|---|---|---|
| `theme casper` | CONTROL — the site theme's package carries no marker — `keys ['name', 'description', 'demo', 'version', 'engines', '` | yes |
| `theme casper` | CONTROL — the site theme declares no 750 width — `widths [30, 100, 300, 600, 1000, 2000]` | yes |
| `/content/images/size/w750/2026/10/inflozo-probe-rendition.png` | CONTROL — under the site theme, w750 is redirected to the original — `HTTP 200 at /content/images/2026/10/inflozo-probe-rendition.` | yes |
| `/` | CONTROL — under the site theme, ghost_head links cards.min.css — `card_assets True, ?v=Jw0334E-A8vpuWdm` | yes |
| `/` | the page word (in A4 #13's eyebrow on Home) is on the page — `Pagefc78712edf37d49c` | yes |
| `/` | every placed section's root class, once each, in doc order — `['a1-1', 'a4-13', 'a17-1', 'a22-1'] (expected ['a1-1', 'a4-1` | yes |
| `/` | no `{{` in the HTML — `absent` | yes |
| `/` | no `}}` in the HTML — `absent` | yes |
| `/` | no `{{!--` in the HTML — `absent` | yes |
| `/` | no C0 character in the HTML — `absent` | yes |
| `/` | no layer word in the HTML — `absent` | yes |
| `/` | A22 #1's hostile text as its literal characters — `Write {{title}} or {{#if @member}}yes{{/if}} here` | yes |
| `/` | A22 #1's hostile text as its literal characters — `A path C:\{{x}}, a "quote", an 'apostrophe' and <b>angle bra` | yes |
| `/` | A22 #1's hostile text as its literal characters — `Close it: }} and }}} and {{{ and {{!-- too` | yes |
| `/` | `<html lang>` is the site's locale — `'en' (site 'en')` | yes |
| `/` | CONTROL — this run's theme (screen.css asset hash) — `vT6cbidmLYWUG17S` | yes |
| `/page/2/` | every placed section's root class, once each, in doc order — `['a1-1', 'a17-1'] (expected ['a1-1', 'a17-1'])` | yes |
| `/page/2/` | no `{{` in the HTML — `absent` | yes |
| `/page/2/` | no `}}` in the HTML — `absent` | yes |
| `/page/2/` | no `{{!--` in the HTML — `absent` | yes |
| `/page/2/` | no C0 character in the HTML — `absent` | yes |
| `/page/2/` | no layer word in the HTML — `absent` | yes |
| `/page/2/` | `<html lang>` is the site's locale — `'en' (site 'en')` | yes |
| `/page/2/` | CONTROL — this run's theme (screen.css asset hash) — `vT6cbidmLYWUG17S` | yes |
| `/probe-gated-post/` | every placed section's root class, once each, in doc order — `['a1-1', 'a24-1', 'a22-1'] (expected ['a1-1', 'a24-1', 'a22-` | yes |
| `/probe-gated-post/` | no `{{` in the HTML — `absent` | yes |
| `/probe-gated-post/` | no `}}` in the HTML — `absent` | yes |
| `/probe-gated-post/` | no `{{!--` in the HTML — `absent` | yes |
| `/probe-gated-post/` | no C0 character in the HTML — `absent` | yes |
| `/probe-gated-post/` | no layer word in the HTML — `absent` | yes |
| `/probe-gated-post/` | A22 #1's hostile text as its literal characters — `Write {{title}} or {{#if @member}}yes{{/if}} here` | yes |
| `/probe-gated-post/` | A22 #1's hostile text as its literal characters — `A path C:\{{x}}, a "quote", an 'apostrophe' and <b>angle bra` | yes |
| `/probe-gated-post/` | A22 #1's hostile text as its literal characters — `Close it: }} and }}} and {{{ and {{!-- too` | yes |
| `/probe-gated-post/` | `<html lang>` is the site's locale — `'en' (site 'en')` | yes |
| `/probe-gated-post/` | CONTROL — this run's theme (screen.css asset hash) — `vT6cbidmLYWUG17S` | yes |
| `/on-typography-and-restraint/` | every placed section's root class, once each, in doc order — `['a1-1', 'a24-1', 'a22-1'] (expected ['a1-1', 'a24-1', 'a22-` | yes |
| `/on-typography-and-restraint/` | no `{{` in the HTML — `absent` | yes |
| `/on-typography-and-restraint/` | no `}}` in the HTML — `absent` | yes |
| `/on-typography-and-restraint/` | no `{{!--` in the HTML — `absent` | yes |
| `/on-typography-and-restraint/` | no C0 character in the HTML — `absent` | yes |
| `/on-typography-and-restraint/` | no layer word in the HTML — `absent` | yes |
| `/on-typography-and-restraint/` | `<html lang>` is the site's locale — `'en' (site 'en')` | yes |
| `/on-typography-and-restraint/` | CONTROL — this run's theme (screen.css asset hash) — `vT6cbidmLYWUG17S` | yes |
| `/tag/craft/` | every placed section's root class, once each, in doc order — `['a1-1', 'a17-1'] (expected ['a1-1', 'a17-1'])` | yes |
| `/tag/craft/` | no `{{` in the HTML — `absent` | yes |
| `/tag/craft/` | no `}}` in the HTML — `absent` | yes |
| `/tag/craft/` | no `{{!--` in the HTML — `absent` | yes |
| `/tag/craft/` | no C0 character in the HTML — `absent` | yes |
| `/tag/craft/` | no layer word in the HTML — `absent` | yes |
| `/tag/craft/` | `<html lang>` is the site's locale — `'en' (site 'en')` | yes |
| `/tag/craft/` | CONTROL — this run's theme (screen.css asset hash) — `vT6cbidmLYWUG17S` | yes |
| `/tag/craft/page/2/` | every placed section's root class, once each, in doc order — `['a1-1', 'a17-1'] (expected ['a1-1', 'a17-1'])` | yes |
| `/tag/craft/page/2/` | no `{{` in the HTML — `absent` | yes |
| `/tag/craft/page/2/` | no `}}` in the HTML — `absent` | yes |
| `/tag/craft/page/2/` | no `{{!--` in the HTML — `absent` | yes |
| `/tag/craft/page/2/` | no C0 character in the HTML — `absent` | yes |
| `/tag/craft/page/2/` | no layer word in the HTML — `absent` | yes |
| `/tag/craft/page/2/` | `<html lang>` is the site's locale — `'en' (site 'en')` | yes |
| `/tag/craft/page/2/` | CONTROL — this run's theme (screen.css asset hash) — `vT6cbidmLYWUG17S` | yes |
| `/author/umang/` | every placed section's root class, once each, in doc order — `['a1-1'] (expected ['a1-1'])` | yes |
| `/author/umang/` | no `{{` in the HTML — `absent` | yes |
| `/author/umang/` | no `}}` in the HTML — `absent` | yes |
| `/author/umang/` | no `{{!--` in the HTML — `absent` | yes |
| `/author/umang/` | no C0 character in the HTML — `absent` | yes |
| `/author/umang/` | no layer word in the HTML — `absent` | yes |
| `/author/umang/` | `<html lang>` is the site's locale — `'en' (site 'en')` | yes |
| `/author/umang/` | CONTROL — this run's theme (screen.css asset hash) — `vT6cbidmLYWUG17S` | yes |
| `/author/umang/page/2/` | every placed section's root class, once each, in doc order — `['a1-1'] (expected ['a1-1'])` | yes |
| `/author/umang/page/2/` | no `{{` in the HTML — `absent` | yes |
| `/author/umang/page/2/` | no `}}` in the HTML — `absent` | yes |
| `/author/umang/page/2/` | no `{{!--` in the HTML — `absent` | yes |
| `/author/umang/page/2/` | no C0 character in the HTML — `absent` | yes |
| `/author/umang/page/2/` | no layer word in the HTML — `absent` | yes |
| `/author/umang/page/2/` | `<html lang>` is the site's locale — `'en' (site 'en')` | yes |
| `/author/umang/page/2/` | CONTROL — this run's theme (screen.css asset hash) — `vT6cbidmLYWUG17S` | yes |
| `theme inflozo-probe-theme-assembly` | GET themes/ returns the compiled package.json, marker included — `inflozo=True, keys ['name', 'description', 'version', 'engin` | yes |
| `/` | Home lists exactly posts_per_page A17 #1 cells — `8 cells (posts_per_page 8)` | yes |
| `/page/5/` | the last page answers 200 (33 posts over 8) — `HTTP 200` | yes |
| `/page/6/` | the page past the last answers 404 — `HTTP 404` | yes |
| `/content/images/size/w750/2026/10/inflozo-probe-rendition.png` | w750, a width only this theme declares, is served at its path — `HTTP 200 at /content/images/size/w750/2026/10/inflozo-probe-` | yes |
| `/content/images/size/w751/2026/10/inflozo-probe-rendition.png` | CONTROL — w751, a width no theme declares, is redirected to the original — `HTTP 200 at /content/images/2026/10/inflozo-probe-rendition.` | yes |
| `/` | cards.min.css's hash equals the site theme's: every card, as Ghost's own default gives it — `Jw0334E-A8vpuWdm (site theme Jw0334E-A8vpuWdm)` | yes |
| `/tag/craft/page/2/ /author/umang/page/2/` | CONTROL — every page 2 read answers 200 — `HTTP 200, 200` | yes |
| `/tag/craft/` | the tag's page 1, untouched, draws its Synthesis Default's A17 #1 at per-row three — `data-per-row='three'` | yes |
| `/tag/craft/page/2/` | the tag's page 2, designed, draws its own A17 #1 at per-row two — the {{#is "paged"}} split — `data-per-row='two'` | yes |
| `/author/umang/page/2/` | the author's page 2 (no visible feed) carries the noindex meta inside <head> — `present` | yes |
| `/author/umang/` | the author's page 1 carries no noindex meta — `absent` | yes |
| `/tag/craft/page/2/` | the tag's page 2 (a visible feed) carries no noindex meta — `absent` | yes |
| `/author/umang/page/2/` | Ghost's own canonical is the page's own URL, once — so the theme writes none — `['https://ghost6.inflozo.com/author/umang/page/2/']` | yes |
| `/fc78712edf37d49c-missing/` | a missing page answers 404 with Ghost's own error page and none of this theme's screen.css (no error.hbs) — `HTTP 404, error-content in it, screen.css absent` | yes |
| `/` | exactly one <main id="site-main">, the page's section roots inside it and the header's outside — `before ['a1-1'], inside ['a4-13', 'a17-1', 'a22-1'] (expecte` | yes |
| `/page/2/` | exactly one <main id="site-main">, the page's section roots inside it and the header's outside — `before ['a1-1'], inside ['a17-1'] (expected ['a1-1'], ['a17-` | yes |
| `/probe-gated-post/` | exactly one <main id="site-main">, the page's section roots inside it and the header's outside — `before ['a1-1'], inside ['a24-1', 'a22-1'] (expected ['a1-1'` | yes |
| `/on-typography-and-restraint/` | exactly one <main id="site-main">, the page's section roots inside it and the header's outside — `before ['a1-1'], inside ['a24-1', 'a22-1'] (expected ['a1-1'` | yes |
| `/tag/craft/` | exactly one <main id="site-main">, the page's section roots inside it and the header's outside — `before ['a1-1'], inside ['a17-1'] (expected ['a1-1'], ['a17-` | yes |
| `/tag/craft/page/2/` | exactly one <main id="site-main">, the page's section roots inside it and the header's outside — `before ['a1-1'], inside ['a17-1'] (expected ['a1-1'], ['a17-` | yes |
| `/author/umang/` | exactly one <main id="site-main">, the page's section roots inside it and the header's outside — `before ['a1-1'], inside [] (expected ['a1-1'], [])` | yes |
| `/author/umang/page/2/` | exactly one <main id="site-main">, the page's section roots inside it and the header's outside — `before ['a1-1'], inside [] (expected ['a1-1'], [])` | yes |
| `/` | <head> carries the compiled preloads, each as="font" type="font/woff2" crossorigin, each href verbatim the src of one @font-face rule in the page's own <style> — `2 preload(s), 6 src(s): fraunces-roman-latin.woff2, inter-ro` | yes |
| `/` | every font file the theme ships is a face the page names — `6 faced, 6 shipped` | yes |
| `/assets/fonts/fc78712edf37d49c.woff2` | CONTROL — a font the theme does not carry answers 404 — `HTTP 404` | yes |
| `/LICENSE-fc78712edf37d49c.txt` | CONTROL — a licence the theme does not carry answers 404 — `HTTP 404` | yes |
| `/assets/fonts/fraunces-roman-latin.woff2` | a font address answers 200 as font/woff2 with pool.json's sha256 — `HTTP 200, font/woff2, sha256 equal` | yes |
| `/assets/fonts/fraunces-roman-latin-ext.woff2` | a font address answers 200 as font/woff2 with pool.json's sha256 — `HTTP 200, font/woff2, sha256 equal` | yes |
| `/assets/fonts/inter-roman-latin.woff2` | a font address answers 200 as font/woff2 with pool.json's sha256 — `HTTP 200, font/woff2, sha256 equal` | yes |
| `/assets/fonts/inter-roman-latin-ext.woff2` | a font address answers 200 as font/woff2 with pool.json's sha256 — `HTTP 200, font/woff2, sha256 equal` | yes |
| `/assets/fonts/inter-italic-latin.woff2` | a font address answers 200 as font/woff2 with pool.json's sha256 — `HTTP 200, font/woff2, sha256 equal` | yes |
| `/assets/fonts/inter-italic-latin-ext.woff2` | a font address answers 200 as font/woff2 with pool.json's sha256 — `HTTP 200, font/woff2, sha256 equal` | yes |
| `/LICENSE-fraunces.txt` | the family's licence, as compiled — `HTTP 200, 4390 bytes` | yes |
| `/LICENSE-inter.txt` | the family's licence, as compiled — `HTTP 200, 4376 bytes` | yes |
| `/assets/css/screen.css` | the served screen.css equals the compiled one, byte for byte — `HTTP 200, 29687 bytes` | yes |
| `/assets/css/screen.css` | it carries both var(--gh-font-…) forms, the base rule and the hook's rules — `dc5d8b50` | yes |
| `/` | A4 #13's root carries the hook computed here, hookOf(sectionKey('home', …)) — `<section class="a4-13" data-card-side="right" data-show-tag=` | yes |
| `/` | CONTROL — A17 #1's root carries no hook — `<section class="a17-1" data-per-row="three" data-ratio="land` | yes |
| `/` | <head> carries the theme's script tag once, as Ghost renders MAIN_JS_TAG: <script defer src="/assets/js/main.js?v=…"></script> — `1 found ['/assets/js/main.js?v=y0yorz4xLOlBeS6Z']` | yes |
| `/assets/js/main.js` | main.js answers 200 with a JavaScript content type (as served) — `HTTP 200, 'application/javascript; charset=UTF-8'` | yes |
| `/assets/js/main.js` | its body is the compiled main.js, byte for byte — `7309 bytes served, 7309 compiled` | yes |
| `/assets/js/fc78712edf37d49c.js` | CONTROL — a script the theme does not carry answers 404 — `HTTP 404` | yes |
| `every 200 page` | each page read carries the tag once in its head — core loads on every page — `/: 1, /page/2/: 1, /probe-gated-post/: 1, /on-typography-and` | yes |
| `/probe-gated-post/` | CONTROL — the Content API says the gated post is not public — `visibility 'paid'` | yes |
| `/on-typography-and-restraint/` | CONTROL — the Content API says the newest public post is public — `visibility 'public'` | yes |
| `/probe-gated-post/` | exactly one <article>, its class Ghost's post_class computed from the Content API's record, the page's section roots inside it and the header's outside — `class 'post no-image post-access-paid' (expected 'post no-im` | yes |
| `/on-typography-and-restraint/` | exactly one <article>, its class Ghost's post_class computed from the Content API's record, the page's section roots inside it and the header's outside — `class 'post tag-craft tag-field-notes featured' (expected 'p` | yes |
| `/` | <body>'s class carries Ghost's template class (home-template) and never the bare class post — `home-template` | yes |
| `/page/2/` | <body>'s class carries Ghost's template class (paged) and never the bare class post — `paged` | yes |
| `/probe-gated-post/` | <body>'s class carries Ghost's template class (post-template) and never the bare class post — `post-template` | yes |
| `/on-typography-and-restraint/` | <body>'s class carries Ghost's template class (post-template) and never the bare class post — `post-template tag-craft tag-field-notes` | yes |
| `/tag/craft/` | <body>'s class carries Ghost's template class (tag-template tag-craft) and never the bare class post — `tag-template tag-craft` | yes |
| `/tag/craft/page/2/` | <body>'s class carries Ghost's template class (tag-template tag-craft paged) and never the bare class post — `tag-template tag-craft paged` | yes |
| `/author/umang/` | <body>'s class carries Ghost's template class (author-template author-umang) and never the bare class post — `author-template author-umang` | yes |
| `/author/umang/page/2/` | <body>'s class carries Ghost's template class (author-template author-umang paged) and never the bare class post — `author-template author-umang paged` | yes |
| `/` | <head> carries Ghost's generator meta once and Portal's portal.min.js script once — {{ghost_head}}'s — `generator 1, portal.min.js 1` | yes |
| `/page/2/` | <head> carries Ghost's generator meta once and Portal's portal.min.js script once — {{ghost_head}}'s — `generator 1, portal.min.js 1` | yes |
| `/probe-gated-post/` | <head> carries Ghost's generator meta once and Portal's portal.min.js script once — {{ghost_head}}'s — `generator 1, portal.min.js 1` | yes |
| `/on-typography-and-restraint/` | <head> carries Ghost's generator meta once and Portal's portal.min.js script once — {{ghost_head}}'s — `generator 1, portal.min.js 1` | yes |
| `/tag/craft/` | <head> carries Ghost's generator meta once and Portal's portal.min.js script once — {{ghost_head}}'s — `generator 1, portal.min.js 1` | yes |
| `/tag/craft/page/2/` | <head> carries Ghost's generator meta once and Portal's portal.min.js script once — {{ghost_head}}'s — `generator 1, portal.min.js 1` | yes |
| `/author/umang/` | <head> carries Ghost's generator meta once and Portal's portal.min.js script once — {{ghost_head}}'s — `generator 1, portal.min.js 1` | yes |
| `/author/umang/page/2/` | <head> carries Ghost's generator meta once and Portal's portal.min.js script once — {{ghost_head}}'s — `generator 1, portal.min.js 1` | yes |
| `/` | CONTROL — / carries at least one data-portal, so the Portal row reads something — `3 found` | yes |
| `/` | every data-portal on / names a page both majors' Portal opens (PORTAL_PAGE) — `3: signin, signup` | yes |
| `/content/images/size/w750/format/webp/2026/10/inflozo-probe-rendition.png` | the WebP rendition every srcset candidate asks for answers 200 as image/webp at its own path — `HTTP 200 at /content/images/size/w750/format/webp/2026/10/in` | yes |
| `/content/images/size/w751/format/webp/2026/10/inflozo-probe-rendition.png` | CONTROL — size/w751/format/webp/, a width no theme declares, is redirected to the original — `HTTP 200 at /content/images/2026/10/inflozo-probe-rendition.` | yes |
| `/` | A1 #1's More label prints en.json's English — §75's `nav.more`, Ghost's answer for a key no locale file held, turned by Story 7.12 — `'More'` | yes |
| `/` | A4 #13's eyebrow reads exactly the typed words — gscan's four brace-free error words among them, written inert — `'Pagefc78712edf37d49c currency_symbol @site.lang @labs.membe` | yes |

### (b) The paywall mechanism — two hand-written probe themes, signed out

Both carry `partials/content-cta.hbs` with this run's marker and invoke `content-cta` nowhere. `inflozo-probe-paywall` invokes one other partial from `default.hbs`; `inflozo-probe-paywall-control` is the same theme with that line removed.

| Page | Row | Held |
|---|---|---|
| `/probe-gated-post/` | CONTROL — the Content API says the post is not public — `visibility 'paid'` | yes |
| `/probe-gated-post/ (inflozo-probe-paywall)` | CONTROL — the read is this theme's, signed out — `HTTP 200` | yes |
| `/probe-gated-post/ (inflozo-probe-paywall)` | one other partial invoked from default.hbs, no content-cta invocation: the theme's content-cta.hbs renders, Ghost's own does not — `marker rendered, gh-post-upgrade-cta absent` | yes |
| `/probe-gated-post/ (inflozo-probe-paywall-control)` | CONTROL — the read is this theme's, signed out — `HTTP 200` | yes |
| `/probe-gated-post/ (inflozo-probe-paywall-control)` | CONTROL — no partial invoked anywhere: Ghost's own gh-post-upgrade-cta renders, the theme's does not — `gh-post-upgrade-cta rendered, marker absent` | yes |

### (c) Ghost 6's own checker against the gate — three probe uploads, none activated

`inflozo-probe-gate-pilot` is the compiled pilot theme with no scaffold; `inflozo-probe-gate-fatal` adds `custom-probe-fatal.hbs` invoking `{{> "no-such-partial"}}`; `inflozo-probe-gate-cascade` adds `config.custom.probe_setting`, a two-option select whose `visibility` is `"true"`, read once in `default.hbs`. Each row compares T1's answer with `runGscan(files, 6)` and `gscanGate` on the same files. The Ghost 5 half is DW-326's; gscan 4.49.7 judged the same trees locally: `inflozo-probe-gate-pilot` blocked — theme_check_rule GS050-CSS-KGWF, theme_check_rule GS050-CSS-KGWW, page_switch_unused GS110-NO-MISSING-PAGE-BUILDER-USAGE; `inflozo-probe-gate-fatal` blocked — theme_check_rule GS005-TPL-ERR, theme_check_rule GS050-CSS-KGWF, theme_check_rule GS050-CSS-KGWW, page_switch_unused GS110-NO-MISSING-PAGE-BUILDER-USAGE; `inflozo-probe-gate-cascade` blocked — package_check_failed GS010-PJ-PARSE, theme_check_rule GS050-CSS-KGWF, theme_check_rule GS050-CSS-KGWW, page_switch_unused GS110-NO-MISSING-PAGE-BUILDER-USAGE.

| Page | Row | Held |
|---|---|---|
| `inflozo-probe-gate-pilot` | CONTROL — the active theme read back after the probe is the site's own: no probe was activated — `'casper' (before 'casper')` | yes |
| `inflozo-probe-gate-pilot` | T1 answers 200 and installs it: no result is fatal — `HTTP 200, 'inflozo-probe-gate-pilot'` | yes |
| `inflozo-probe-gate-pilot` | the errors on its theme record carry the same codes and fatal flags as runGscan(files, 6)'s — `T1 [('GS050-CSS-KGWF', False), ('GS050-CSS-KGWW', False)] · ` | yes |
| `inflozo-probe-gate-pilot` | its warnings: Ghost empties them in production (validate.js), so [] is that premise; any it returns match the gate's — `T1 [] · gate [('GS110-NO-MISSING-PAGE-BUILDER-USAGE', False)` | yes |
| `inflozo-probe-gate-pilot` | CONTROL — the gate's raw errors carry the two GS050 widths, so the comparison reads something — `[('GS050-CSS-KGWF', False), ('GS050-CSS-KGWW', False)]` | yes |
| `inflozo-probe-gate-fatal` | CONTROL — the active theme read back after the probe is the site's own: no probe was activated — `'casper' (before 'casper')` | yes |
| `inflozo-probe-gate-fatal` | CONTROL — the gate's raw errors carry GS005-TPL-ERR, fatal — `[('GS005-TPL-ERR', True), ('GS050-CSS-KGWF', False), ('GS050` | yes |
| `inflozo-probe-gate-fatal` | T1 answers 422 ThemeValidationError: a fatal result refuses the theme — `HTTP 422, 'ThemeValidationError'` | yes |
| `inflozo-probe-gate-fatal` | its errorDetails.errors carry the gate's codes and fatal flags — GS005-TPL-ERR fatal, with the two GS050s — `T1 [('GS005-TPL-ERR', True), ('GS050-CSS-KGWF', False), ('GS` | yes |
| `inflozo-probe-gate-fatal` | gscanGate's verdict is blocked — `['theme_check_rule GS005-TPL-ERR', 'theme_check_rule GS050-C` | yes |
| `inflozo-probe-gate-fatal` | GET themes/ lists no such theme after the 422 — `3 theme(s) listed` | yes |
| `inflozo-probe-gate-cascade` | CONTROL — the active theme read back after the probe is the site's own: no probe was activated — `'casper' (before 'casper')` | yes |
| `inflozo-probe-gate-cascade` | T1 answers 200 and installs it: no result is fatal — `HTTP 200, 'inflozo-probe-gate-cascade'` | yes |
| `inflozo-probe-gate-cascade` | the errors on its theme record carry the same codes and fatal flags as runGscan(files, 6)'s — `T1 [('GS010-PJ-AUT-EM-REQ', False), ('GS010-PJ-AUT-EM-VAL', ` | yes |
| `inflozo-probe-gate-cascade` | its warnings: Ghost empties them in production (validate.js), so [] is that premise; any it returns match the gate's — `T1 [] · gate [('GS010-PJ-CUST-THEME-SETTINGS-DESCRIPTION-LEN` | yes |
| `inflozo-probe-gate-cascade` | CONTROL — the gate's raw report carries GS010-PJ-PARSE and the cascade — `['GS010-PJ-AUT-EM-REQ', 'GS010-PJ-AUT-EM-VAL', 'GS010-PJ-CUS` | yes |
| `inflozo-probe-gate-cascade` | gscanGate returns one package_check_failed naming probe_setting, and no GS010-PJ-* finding — `Ghost's theme check can't read when theme setting “probe_set` | yes |
| `inflozo-probe-gate-cascade` | CONTROL — the active theme's custom settings read the same before and after — `10 setting(s)` | yes |

### (d) The quality gate against Ghost's own pages — the pilots as T1 renders them

axe-core, the version `QUALITY_RULES` follows, runs `QUALITY_RULES`' own axe ids in jsdom over `/`, `/page/2/`, a post, the busiest tag and the busiest author, as Ghost served them under the compiled theme; each page's heading levels are compared with `readPages`' alternatives for its template, consecutive repeats collapsed (a repeat's body, which the gate reads once, renders once per post).

| Page | Row | Held |
|---|---|---|
| `local` | CONTROL — the gate gave the uploaded tree an empty verdict before anything uploaded — `no finding` | yes |
| `local` | CONTROL — axe-core 4.12.1 runs QUALITY_RULES' own axe ids — `nested-interactive, html-has-lang, meta-viewport, image-alt,` | yes |
| `/` | axe-core reports no violation of QUALITY_RULES' axe ids on Ghost's rendered page (home.hbs), as the gate's empty verdict says — `none` | yes |
| `/` | its heading levels are one of the gate's alternatives for home.hbs (consecutive repeats collapsed) — `h1 h2 h3 h2 · gate ['h1 h2 h3 h2']` | yes |
| `/page/2/` | axe-core reports no violation of QUALITY_RULES' axe ids on Ghost's rendered page (index.hbs), as the gate's empty verdict says — `none` | yes |
| `/page/2/` | its heading levels are one of the gate's alternatives for index.hbs (consecutive repeats collapsed) — `h2 h3 · gate ['h2 h3']` | yes |
| `/probe-gated-post/` | axe-core reports no violation of QUALITY_RULES' axe ids on Ghost's rendered page (post.hbs), as the gate's empty verdict says — `none` | yes |
| `/probe-gated-post/` | its heading levels are one of the gate's alternatives for post.hbs (consecutive repeats collapsed) — `h1 h2 · gate ['h1 h2']` | yes |
| `/tag/craft/` | axe-core reports no violation of QUALITY_RULES' axe ids on Ghost's rendered page (tag.hbs), as the gate's empty verdict says — `none` | yes |
| `/tag/craft/` | its heading levels are one of the gate's alternatives for tag.hbs (consecutive repeats collapsed) — `h2 h3 · gate ['h2 h3']` | yes |
| `/author/umang/` | axe-core reports no violation of QUALITY_RULES' axe ids on Ghost's rendered page (author.hbs), as the gate's empty verdict says — `none` | yes |
| `/author/umang/` | its heading levels are one of the gate's alternatives for author.hbs (consecutive repeats collapsed) — `none · gate ['']` | yes |

### (e) The probe — `inflozo-probe-quality`: the pilots, plus an `<h4>` and an `<a href="#"></a>` after A24 #1's `<h1>` in `post.hbs`

| Page | Row | Held |
|---|---|---|
| `local` | the gate reports exactly heading_skip and name_missing for post.hbs on the probe tree — `warning heading_skip post.hbs,post.hbs; warning name_missing` | yes |
| `inflozo-probe-quality` | CONTROL — the active theme read back after the probe is the site's own — `'casper' (before 'casper')` | yes |
| `/probe-gated-post/` | CONTROL — the read is the probe's own: its planted heading carries this run's nonce — `HTTP 200` | yes |
| `/probe-gated-post/` | axe-core reports exactly heading-order and link-name on Ghost's rendered probe post — `heading-order, link-name` | yes |

### (f) The negative control — Ghost 6.58.0's own Casper and Source, through `tools/quality-gate.mjs`

Paper's pack and an empty library (a theme Inflozo did not compile has none, so the required set is `REQUIRED_TEMPLATES`). Every finding is shown at its line in the theme's own source. Their stylesheets, through the root `stylelint.config.mjs` (FR-G8's floor), warned: casper 5.12.1 (`assets/built/screen.css`) `inflozo/motion-gated` ×2, `inflozo/prefix-pairs` ×1, `max-nesting-depth` ×1, `plugin/use-baseline` ×6, `property-disallowed-list` ×25, `selector-pseudo-element-disallowed-list` ×8; source 1.7.1 (`assets/built/screen.css`) `inflozo/motion-gated` ×2, `inflozo/prefix-pairs` ×2, `plugin/use-baseline` ×1, `property-disallowed-list` ×19, `selector-pseudo-element-disallowed-list` ×5 — recorded, never gated: Ghost's themes are not held to Inflozo's floor.

| Page | Row | Held |
|---|---|---|
| `casper 5.12.1` | CONTROL — gscan 6.4.2 at v6, its own Ghost's checker, passes it 0/0 — `0/0` | yes |
| `casper 5.12.1` | it fails at least one rule of the quality gate — `6 finding(s)` | yes |
| `casper 5.12.1` | error build_leftover (build-leftover) is real: its line in the theme's own source — `partials/icons/loader.hbs: no template invokes it (25 templa` | yes |
| `casper 5.12.1` | error build_leftover (build-leftover) is real: its line in the theme's own source — `partials/icons/rss.hbs: no template invokes it (25 templates` | yes |
| `casper 5.12.1` | error language_missing (html-has-lang) is real: its line in the theme's own source — `error.hbs:16: <html>` | yes |
| `casper 5.12.1` | warning heading_skip (heading-order) is real: its line in the theme's own source — `error.hbs:54: <h3>{{t "Theme errors"}}</h3>` | yes |
| `casper 5.12.1` | warning heading_skip (heading-order) is real: its line in the theme's own source — `post.hbs:50: <h4 class="author-name">{{authors}}</h4>` | yes |
| `casper 5.12.1` | warning name_missing (link-name) is real: its line in the theme's own source — `author.hbs:54: <a class="author-profile-social-link" href="{` | yes |
| `source 1.7.1` | CONTROL — gscan 6.4.2 at v6, its own Ghost's checker, passes it 0/0 — `0/0` | yes |
| `source 1.7.1` | it fails at least one rule of the quality gate — `8 finding(s)` | yes |
| `source 1.7.1` | error build_leftover (build-leftover) is real: its line in the theme's own source — `partials/icons/checkmark.hbs: no template invokes it (42 tem` | yes |
| `source 1.7.1` | error build_leftover (build-leftover) is real: its line in the theme's own source — `partials/icons/fire.hbs: no template invokes it (42 template` | yes |
| `source 1.7.1` | error build_leftover (build-leftover) is real: its line in the theme's own source — `partials/icons/rss.hbs: no template invokes it (42 templates` | yes |
| `source 1.7.1` | error markup_invalid (duplicate-id) is real: its line in the theme's own source — `partials/icons/lock.hbs:1: <svg xmlns="http://www.w3.org/200` | yes |
| `source 1.7.1` | error markup_invalid (one-main) is real: its line in the theme's own source — `partials/components/post-list.hbs:18: <main class="gh-main">` | yes |
| `source 1.7.1` | warning heading_skip (heading-order) is real: its line in the theme's own source — `post.hbs:35: <h4 class="gh-article-author-name">{{authors}}<` | yes |
| `source 1.7.1` | warning name_missing (link-name) is real: its line in the theme's own source — `author.hbs:23: <a class="gh-author-social-link" href="{{soci` | yes |
| `source 1.7.1` | warning name_missing (link-name) is real: its line in the theme's own source — `post.hbs:30: <a href="{{url}}">{{> "icons/avatar"}}</a>` | yes |

### (g) Promoted settings — `inflozo-probe-custom-settings`: the pilots with A4 #13's switch and choice, its Sub, A17 #1's Title, the accent and the controls fixture's picture promoted (Story 7.10)

Four trees compiled under one name, each gated 0/0 on both pinned gscans before anything uploaded: `start` (each setting at the start the canvas holds), `restarted` (A4 #13's Headline size moved to Display on the canvas), `without_sub` (Sub no longer promoted) and `bare` (nothing promoted), deployed in that story's order; each change made through `PUT /ghost/api/admin/custom_theme_settings/`, with the accent `#1A2B3C` and the picture `/content/images/2026/10/inflozo-probe-rendition.png`. The run began and ended by activating `bare`, so the probe's stored user settings were cleared before the theme was deleted (Ghost deletes a theme's files, never its settings); since Story 7.11 every tree also declares the three dark built-ins, which `bare` declares too, so they were put back to their starts instead.

| Page | Row | Held |
|---|---|---|
| `custom_theme_settings` | CONTROL — the probe theme declaring no user setting lists only the three dark built-ins, at their starts, so every value read below is this run's — `{'color_scheme': 'Auto', 'dark_accent_color': '#E0805A', 'da` | yes |
| `/` | CONTROL — / serves this run's promoted theme — `page word found` | yes |
| `custom_theme_settings` | `show_the_button` listed at its start — `type 'boolean', value True, start True` | yes |
| `custom_theme_settings` | `headline_size` listed at its start — `type 'select', value 'Large', start 'Large'` | yes |
| `custom_theme_settings` | `sub` listed at its start — `type 'text', value 'Orbit Weekly is a letter about the small` | yes |
| `custom_theme_settings` | `title` listed at its start — `type 'text', value 'Everything Orbit Weekly published this s` | yes |
| `custom_theme_settings` | `accent_colour` listed at its start — `type 'color', value '#D96C3F', start '#D96C3F'` | yes |
| `custom_theme_settings` | `picture` listed at its start — `type 'image', value None, start None` | yes |
| `custom_theme_settings` | `color_scheme` listed at its start — `type 'select', value 'Auto', start 'Auto'` | yes |
| `custom_theme_settings` | `dark_accent_color` listed at its start — `type 'color', value '#E0805A', start '#E0805A'` | yes |
| `custom_theme_settings` | `dark_logo` listed at its start — `type 'image', value None, start None` | yes |
| `/` | the switch and the choice draw their start — `data-primary-action="on" data-headline-size="large"` | yes |
| `/` | CONTROL — the secondary action, which follows the promoted primary (its disabledBy), is on while the primary is — `data-primary-action="on" data-secondary-action="on"` | yes |
| `/` | the promoted rich text prints its start, its words alone — `Orbit Weekly is a letter about the small web — the sites peo` | yes |
| `/` | the promoted title prints its start — `Everything Orbit Weekly published this spring` | yes |
| `/` | `--setting-accent` is the pack's light accent — `#D96C3F` | yes |
| `/` | a picture setting unset, on a section with no picture of its own: the element is left out — `no <img class="cx__picture">` | yes |
| `/` | Headline size set to Medium in Ghost: the root reads medium — `data-headline-size="medium"` | yes |
| `/` | Sub changed in Ghost: the page prints Ghost's words — `Sub fc78712edf37d49c` | yes |
| `/` | Title changed in Ghost: the page prints Ghost's words — `Title fc78712edf37d49c` | yes |
| `/` | the accent changed in Ghost: `--setting-accent` carries it — `#1A2B3C` | yes |
| `/` | a picture chosen in Ghost: the section shows it — `<img class="cx__picture" alt="Cargo cranes over a harbour at` | yes |
| `/` | the button off hides Headline size in Ghost: its reader draws the start — `data-primary-action="off" data-headline-size="large"` | yes |
| `/` | the primary off in Ghost: the secondary action follows it off, so it never stands alone (a4/13's disabledBy) — `data-primary-action="off" data-secondary-action="off"` | yes |
| `custom_theme_settings` | CONTROL — Ghost still stores Medium, so the start above is the hidden setting's — `Medium` | yes |
| `/` | Sub emptied in Ghost: the line is left out — `absent` | yes |
| `custom_theme_settings` | Sub emptied in Ghost is held empty — `''` | yes |
| `custom_theme_settings` | a redeploy whose canvas starts at Display keeps the stored Medium — `default 'Display', value 'Medium'` | yes |
| `custom_theme_settings` | and every other value Ghost holds stays — the emptied Sub still empty, never its start again — `accent '#1A2B3C', sub None, unchanged ['accent_colour', 'col` | yes |
| `custom_theme_settings` | a deploy without Sub: Ghost no longer lists it — `['accent_colour', 'color_scheme', 'dark_accent_color', 'dark` | yes |
| `custom_theme_settings` | promoted again and deployed: Sub returns at its start, not the value set before — `Orbit Weekly is a letter about the small web — the sites peo` | yes |

### (h) The three dark built-ins — `inflozo-probe-dark-built-ins`: the pilots with no user setting, compiled Light only and then Light + Dark (Story 7.11)

Two trees, each gated 0/0 on both pinned gscans with an empty quality verdict before anything uploaded, their `default.hbs` byte-identical (no special case): Color scheme starts on Light and on Auto. Each change was made through `PUT /ghost/api/admin/custom_theme_settings/` — Auto, Dark, the Dark accent color `#3366FF`, the Dark logo `https://static.ghost.org/v5.0.0/images/publication-cover.jpg` and Light — with the site's logo set to `https://ghost6.inflozo.com/content/images/2026/10/inflozo-probe-rendition.png` for the run through `PUT /ghost/api/admin/settings/` and restored after. Chromium (the repository's Playwright) read `/` as a visitor's browser does on a light and a dark device.

| Page | Row | Held |
|---|---|---|
| `custom_theme_settings` | CONTROL — the probe lists exactly the three built-ins — `['color_scheme', 'dark_accent_color', 'dark_logo']` | yes |
| `custom_theme_settings` | `color_scheme` declared at its Light only start (Ghost's `default`) and put back to it — `type 'select', value 'Light', default 'Light'` | yes |
| `custom_theme_settings` | `dark_accent_color` declared at its Light only start (Ghost's `default`) and put back to it — `type 'color', value '#E0805A', default '#E0805A'` | yes |
| `custom_theme_settings` | `dark_logo` declared at its Light only start (Ghost's `default`) and put back to it — `type 'image', value None, default None` | yes |
| `/` | CONTROL — / serves this run's theme — `page word found` | yes |
| `/` | Color scheme at its Light only start: <body> carries scheme-light — `['scheme-light']` | yes |
| `/` | Color scheme set to Auto in Ghost: no scheme class — `none` | yes |
| `/` | Color scheme set to Dark in Ghost: <body> carries scheme-dark — `['scheme-dark']` | yes |
| `/ (light device)` | CONTROL — Chromium reads this run's theme — `HTTP 200` | yes |
| `/ (light device)` | CONTROL — the media query reports the emulated device — `False` | yes |
| `/ (light device)` | CONTROL — with the stylesheets off `--accent` reads empty, so the values below are the theme's — `''` | yes |
| `/ (light device)` | pinned Dark: the page resolves dark on either device — the dark ground and the dark accent Ghost seeded — `pins ['scheme-dark'], --bg-page #171511, --accent #E0805A` | yes |
| `/ (dark device)` | CONTROL — Chromium reads this run's theme — `HTTP 200` | yes |
| `/ (dark device)` | CONTROL — the media query reports the emulated device — `True` | yes |
| `/ (dark device)` | CONTROL — with the stylesheets off `--accent` reads empty, so the values below are the theme's — `''` | yes |
| `/ (dark device)` | pinned Dark: the page resolves dark on either device — the dark ground and the dark accent Ghost seeded — `pins ['scheme-dark'], --bg-page #171511, --accent #E0805A` | yes |
| `/` | Dark accent color set in Ghost: the head's settings <style> carries it — `present` | yes |
| `/ (light device)` | pinned Dark: `--accent` is the colour set in Ghost — `#3366FF` | yes |
| `/` | Dark logo set, the site has no logo: no picture carries the stamp and the header draws its wordmark — `dark logo in the head, stamp none, wordmark drawn` | yes |
| `/` | the site has a logo: the header's logo picture carries the stamp — `stamped` | yes |
| `/` | Dark logo set in Ghost: the head's settings <style> carries it as a url() — `present` | yes |
| `/ (light device)` | pinned Dark: the logo picture draws the Dark logo, its own `src` still Ghost's logo — `content url("https://static.ghost.org/v5.0.0/images/publicat` | yes |
| `/ (light device)` | pinned Light: the logo picture draws Ghost's logo — `content` is `normal` — `pins ['scheme-light'], content normal, src https://ghost6.in` | yes |
| `/ (dark device)` | pinned Light: the logo picture draws Ghost's logo — `content` is `normal` — `pins ['scheme-light'], content normal, src https://ghost6.in` | yes |
| `custom_theme_settings` | a Light + Dark deploy (start Auto) keeps the stored Light — `default 'Auto', value 'Light'` | yes |
| `custom_theme_settings` | and keeps the Dark accent color and the Dark logo set in Ghost — `'#3366FF', 'https://static.ghost.org/v5.0.0/images/publicati` | yes |
| `/` | so the redeployed site is still pinned Light — `['scheme-light']` | yes |
| `custom_theme_settings` | CONTROL — the probe's built-ins read back at their starts — `{'color_scheme': 'Light', 'dark_accent_color': '#E0805A', 'd` | yes |
| `settings` | CONTROL — the site's logo read back as it was before the run (no logo read as none in either spelling) — `None (before None)` | yes |

### (i) The locale files — `inflozo-probe-locales`: the pilots compiled in German with two overrides, and three probes made from it (Story 7.12)

Two trees compiled under one name, each gated 0/0 on both pinned gscans with an empty quality verdict before anything uploaded: German (`nav.more = "Mehr", post.reading_time = "{minutes} Min. Lesezeit"`; `en.json` and `de.json` with equal key sets) and Russian (Inter's whole faces beside Fraunces' latin pair, §D.b — gated locally only). Three probes were made from the German tree, never compiled: `valid` adds `<p class="probe-post-only">{{t "post.share"}}</p>` to `post.hbs` with "Teilen" in its `de.json`; `broken_default` puts `Mehr {` on `nav.more`, which A1 #1 prints in `default.hbs`'s header on every page; `broken_post` puts `Teilen {` on `post.share`, which only a post prints. The site's Publication Language was set through `PUT /ghost/api/admin/settings/` and put back.

| Page | Row | Held |
|---|---|---|
| `gscan 4.49.7` | gscan passes `broken_default`'s de.json — it parses JSON and reads no ICU, so only Inflozo's judge refuses the value — `0 error(s) / 0 warning(s)` | yes |
| `gscan 6.4.2` | gscan passes `broken_default`'s de.json — it parses JSON and reads no ICU, so only Inflozo's judge refuses the value — `0 error(s) / 0 warning(s)` | yes |
| `gscan 4.49.7` | gscan passes `broken_post`'s de.json — it parses JSON and reads no ICU, so only Inflozo's judge refuses the value — `0 error(s) / 0 warning(s)` | yes |
| `gscan 6.4.2` | gscan passes `broken_post`'s de.json — it parses JSON and reads no ICU, so only Inflozo's judge refuses the value — `0 error(s) / 0 warning(s)` | yes |
| `/` | CONTROL — this run's theme, under locale de (`<html lang>`) — `HTTP 200, lang 'de'` | yes |
| `/ (locale de)` | A1 #1's More label prints de.json's override — `'Mehr'` | yes |
| `/probe-gated-post/ (locale de)` | the post's reading time prints de.json's override — `HTTP 200, 'Min. Lesezeit' found` | yes |
| `/` | CONTROL — this run's theme, under locale fr (`<html lang>`) — `HTTP 200, lang 'fr'` | yes |
| `/ (locale fr)` | with no fr.json, the More label prints en.json's English — the file fallback — `'More'` | yes |
| `/ (valid)` | CONTROL — the valid twin answers 200 with its More label — `HTTP 200, 'Mehr'` | yes |
| `/probe-gated-post/ (valid)` | CONTROL — the valid twin answers 200 on a post with the planted label — `HTTP 200` | yes |
| `/probe-gated-post/ (valid)` | `'{minutes}' Min. Lesezeit` prints its placeholder filled, the apostrophes kept — as 5.4.3 (parser 2.1.3) and the shim print it locally, so 5.4.3 does not quote it — `"'0' Min. Lesezeit"` | yes |
| `/ (broken_default)` | `Mehr {` on a label default.hbs prints on every page: `/` errors — `HTTP 400 — '400 — [default.hbs] Expected "\'", ",", [0-9], o` | yes |
| `/probe-gated-post/ (broken_default)` | and so does a post — `HTTP 400 — '400 — [default.hbs] Expected "\'", ",", [0-9], o` | yes |
| `/probe-gated-post/ (broken_post)` | `Teilen {` on a label only a post prints: the post errors — `HTTP 400 — '400 — [post.hbs] Expected "\'", ",", [0-9], or a` | yes |
| `/ (broken_post)` | while `/`, which does not print it, answers 200 — "every page that shows it" — `HTTP 200` | yes |
| `settings` | CONTROL — the site's locale read back as it was before the run — `'en' (before 'en')` | yes |

### (j) Designed cards — `inflozo-probe-cards`: the pilots with a designed callout, toggle and gallery (Story 7.13)

One tree, gated 0/0 on both pinned gscans with an empty quality verdict before anything uploaded: `card_assets` `{"exclude": ["callout", "gallery", "toggle"]}`, `cards.css` D12's two widths, then Ghost's own `callout.css` · `gallery.css` · `toggle.css` under one header naming Ghost, then this theme's rules (the record `{"callout": {"emoji": "off"}, "toggle": {"chevron": "left"}, "gallery": {"gutter": "loose"}}`), and `cards.js` Ghost's `gallery.js` · `toggle.js`. Chromium (the repository's Playwright) read `inflozo-style-guide-page` — C.4's article as a Ghost page, a draft, `record-cards.py`'s — through its preview link, which Ghost renders with the active theme's `page.hbs`; then again with every request for the theme's `cards.js` refused.

| Page | Row | Held |
|---|---|---|
| `gscan 4.49.7` | the designed callout, toggle and gallery gate 0/0 — every GS050 rule each restores is answered by its copy in cards.css — `0 error(s) / 0 warning(s)` | yes |
| `gscan 6.4.2` | the designed callout, toggle and gallery gate 0/0 — every GS050 rule each restores is answered by its copy in cards.css — `0 error(s) / 0 warning(s)` | yes |
| `cards.min.css (site theme)` | CONTROL — under the site's own theme, Ghost's bundle carries the callout, the toggle and the gallery — `HTTP 200, 46231 bytes` | yes |
| `cards.min.js (site theme)` | CONTROL — and its script bundle carries the toggle's and the gallery's — `HTTP 200` | yes |
| `/` | CONTROL — this run's theme, by its page word — `HTTP 200` | yes |
| `/` | the head links cards.css before screen.css, both before {{ghost_head}}'s card bundle — `cards.css at 3213, screen.css at 3289, bundle at 7829` | yes |
| `assets/css/cards.css` | served at its {{asset}} address as text/css, byte for byte the compiled cards.css — `HTTP 200, text/css; charset=UTF-8, 5486 bytes` | yes |
| `assets/js/cards.js` | its tag once, defer, and its {{asset}} address answers a JavaScript type with the compiled cards.js — its first real Ghost — `HTTP 200, application/javascript; charset=UTF-8, 1352 bytes` | yes |
| `assets/js/` | CONTROL — a script the theme does not carry answers 404, so the 200 above is cards.js's own — `HTTP 404` | yes |
| `LICENSE-ghost.txt` | Ghost's licence, served at the root as compiled — `HTTP 200` | yes |
| `cards.min.css` | Ghost's own bundle no longer carries the callout, the toggle or the gallery — `HTTP 200, absent: ['callout', 'toggle', 'gallery']` | yes |
| `cards.min.css` | CONTROL — it is still Ghost's bundle: a card not designed (the bookmark) is in it — `43192 bytes, 13 undesigned chunk(s) found` | yes |
| `cards.min.js` | Ghost's own script bundle no longer carries the toggle's or the gallery's — `HTTP 200, 6399 bytes` | yes |
| `cards.min.js` | CONTROL — it is still Ghost's bundle: an undesigned card's script (audio, video) is in it — `audio, video` | yes |
| `inflozo-style-guide-page (preview)` | CONTROL — the preview is this theme's (its cards.css linked) and draws a toggle and a gallery — `HTTP 200, 1 toggle(s), 5 image(s)` | yes |
| `inflozo-style-guide-page (preview)` | the page asked for the theme's cards.js — `/assets/js/cards.js, /public/cards.min.js` | yes |
| `inflozo-style-guide-page (preview)` | the toggle opens: closed as rendered, open with its content shown after a click on its heading — `close -> {'state': 'open', 'height': 22.796875}` | yes |
| `inflozo-style-guide-page (preview)` | the gallery proportions: every image's flex is its own width over its height, as gallery.js sets it — `1.77778 1 0%, 1.45455 1 0%, 1.77778 1 0%, 1.45455 1 0%, 1.77` | yes |
| `inflozo-style-guide-page (preview)` | the callout's emoji is hidden — the designed value's rule in cards.css reached the page — `'none'` | yes |
| `inflozo-style-guide-page (preview)` | the toggle's corner is the pack's `--radius-card`, re-pointed after Ghost's copy (its own 4px), FR-Q7 — `8px (--radius-card 8px)` | yes |
| `inflozo-style-guide-page (preview)` | the gallery's gap is the Loose gutter's — `'2rem'` | yes |
| `inflozo-style-guide-page (preview)` | CONTROL — with the theme's cards.js refused, the toggle stays shut and no image proportions: the rows above are that file's doing — `close -> {'state': 'close', 'height': 0}, flex ['', '', '']` | yes |
| `themes/` | CONTROL — the site's own theme read back as active after the probe was deleted — `'casper' (before 'casper')` | yes |

### (k) A Routes Manager template at its static route — `inflozo-probe-route-template` and its control `inflozo-probe-route-entry` (Story 7.16b)

The pilots with `custom-probe-template.hbs` designed — A22 #1, its heading this run's ROUTE word — compiled with the route naming it, so the template is the ROUTE form (`matrixKey`'s route row): its sections flat, with no `{{#post}}` and no article. The control is the same tree with that one file hand-wrapped in the ENTRY form a membership page compiles to — `{{#post}}` and `POST_ARTICLE` around the same `{{> "sections/custom-probe-template/route-probe-layerfc78712edf37d49c"}}`. Both gated 0/0 on both pinned gscans before anything uploaded. T1's own `routes.yaml` gained one line, `/inflozo-probe-template/: custom-probe-template`, spelled as `routesYaml` spells it.

| Page | Row | Held |
|---|---|---|
| `/inflozo-probe-template/` | CONTROL — the address is free before the upload (404) — `HTTP 404` | yes |
| `settings/routes/yaml/` | T1's own file with one line added ("/inflozo-probe-template/: custom-probe-template") uploads — `180` | yes |
| `/inflozo-probe-template/` | answers 200 under the route tree — `HTTP 200` | yes |
| `/inflozo-probe-template/` | F1 — the flat template draws A22 #1 with this run's ROUTE word at the route's root — `Routefc78712edf37d49c` | yes |
| `/inflozo-probe-template/` | no `{{` or `}}` reaches the page — `clean` | yes |
| `/inflozo-probe-template/` | CONTROL — the entry-form tree is active and the address still answers 200 with the site header drawn — `HTTP 200` | yes |
| `/inflozo-probe-template/` | CONTROL — in the entry form `{{#post}}` prints NOTHING at the route's root: no A22 #1, no ROUTE word, no article — `none drawn` | yes |
| `settings/routes/yaml/` | T1's own routes.yaml restored and read back byte for byte — `130 bytes` | yes |
| `/inflozo-probe-template/` | after the restore the address is free again (404) — T1 routes as it did — `HTTP 404` | yes |

### What it means

- **A Routes Manager template is the route form, and Ghost draws it there.** A static route with no `data:` hands its template a root with no `post`, so a section inside `{{#post}}` printed nothing at the route's address — the control — while the same section written flat drew at its root. The editor offers such a canvas only what a flat root can show (`@site`, `@config` and a get's rows), and the compiler writes it flat whether or not a route names it, so adding or removing a route later never strands a section (DW-126, F1).
- **A designed card is the theme's, and only it.** Excluding the callout, the toggle and the gallery took them out of the stylesheet and the script bundle Ghost injects, while the cards no one designed stayed in both; the theme's `cards.css` and `cards.js` were served as compiled at their `{{asset}}` addresses, and on a real page the toggle opened, the gallery proportioned and the designed values took effect — the toggle's corner the pack's — from the theme's own files, since refusing `cards.js` alone stopped both. `cards.css` is linked before `screen.css`, both before `{{ghost_head}}`'s bundle, so the theme's own rules come after Ghost's copy and a section's after both (AD-18). Both pinned gscans pass the tree: each rule an excluded card restores is answered by Ghost's own copy, and the names Ghost's CSS lacks by the theme's own lines.
- **A theme speaks its project's language, under Ghost's own setting.** With the Publication Language `de`, Ghost read `locales/de.json` and printed the overrides; with `fr`, which no file names, it printed `en.json`'s English — a file is read only by its exact name, and `en.json` is the fallback, so every theme ships it. A label Ghost's intl-messageformat 5.4.3 cannot parse errored exactly the pages that print it (the statuses are in the table), and both pinned gscans passed the file that carried it: Inflozo's own judge, `overrideRefusal`, at entry and again at compile, is what keeps such a value off a site (FR-Q8).
- **Every theme carries the three dark built-ins, and each works the moment it is changed in Ghost.** A Light only site with Color scheme at its start was pinned Light; Color scheme set to Auto wrote no class and set to Dark pinned the page dark on a light device and a dark one alike; the Dark accent color reached the head and `--accent` in dark; and the Dark logo replaced Ghost's logo in dark while the picture drew Ghost's own in light — each on the next load, with no redeploy. Deployed again as Light + Dark, the site kept every value Ghost stored, so it stayed pinned Light (Question 2, which Story 7.18's Pre-flight says).
- **A promoted setting reaches Ghost's own Design panel and the page reads it.** Every key Inflozo declared was listed at the start the canvas holds; a switch, a choice, two texts, the accent and a picture each changed in Ghost and the page followed; a choice its condition hides drew its start while Ghost still stored the other value; and a text emptied in Ghost left the page. A redeploy with a new start kept every stored value, and a deploy that left a key out made Ghost forget it — promoted again, it came back at its start (Questions 1 and 2, as ruled).
- **The quality gate reads a theme as Ghost renders it.** On the five pages read, axe-core found nothing the gate's empty verdict did not already say, and every page's heading levels were one of the gate's alternatives for its template. With a heading skip and a nameless link planted, axe-core on Ghost's own page and the gate on the files named exactly those two.
- **Ghost's own themes pass gscan and fail this gate.** Casper and Source score 0/0 on their own Ghost's checker, and each fails at least one quality rule — every finding shown at its line in their source. That is the gap FR-J17 exists for: gscan certifies a Ghost theme, not a good one.
- **A customer's words never trip Ghost's checker, and visitors read them as typed.** The four words gscan counts as errors with no brace at all were typed into A4 #13's eyebrow and `currency_symbol` into every layer name; the templates carried each with one character as its HTML code, the gate found nothing on either checker, and `/` read the eyebrow back exactly as typed.
- **Ghost 6's own checker answers as the gate says.** On the same files, the errors on T1's theme record — or, for the fatal probe, in its 422 `ThemeValidationError` — carried the codes and `fatal` flags `runGscan` gave; a fatal result refused the theme and left nothing installed, while non-fatal errors installed it. T1 returned no warnings, as Ghost empties them in production, so the page switch the gate warns on is never Ghost's to show. The cascade probe reported every `package.json` rule broken on T1, and the gate said it as one sentence naming `probe_setting`.
- **Each post's page sits in Ghost's article.** The gated post, signed out, and the newest public post (`/on-typography-and-restraint/`) each carried one `<article>` around the page's sections, with the header outside, and its class was Ghost's `post_class` exactly as computed from the Content API's record — ending ` post-access-…` on the gated post (`post no-image post-access-paid`) and with nothing after it on the public one. So a site owner's own CSS can style a members-only, featured or tagged post. Nothing in Ghost styles these classes itself.
- **Ghost's helpers sit where Ghost expects them.** Every page's `<body>` carried Ghost's template class and never the bare `post`, and every `<head>` carried Ghost's generator meta and Portal's script once each — `{{ghost_head}}`'s, since the theme writes neither.
- **Every `data-portal` on `/` opens a real Portal page** (3 read, each matching `PORTAL_PAGE`).
- **Pictures are offered as WebP.** The rendition every `srcset` candidate asks for was served at its own path as `image/webp`, while a width no theme declares was redirected to the original; `src` keeps the picture's own format.
- **Labels go through `{{t}}`, and `en.json` answers them.** A1 #1's More label printed the English from the shipped `en.json`, where §75 printed `nav.more`. No visitor sees this yet: nothing deploys before Story 7.18.
- **The theme's script reaches the page as built.** `/`'s head carried `main.js`'s tag once, `defer`, in the form `{{asset}}` resolves to, and its address answered with a JavaScript type and the compiled bytes — so `core` loads on every page without holding it up.
- **The theme carries its own fonts, and Ghost serves them as built.** Each font address in the page's own `<style>` answered `font/woff2` with the bytes `pool.json` records, and each preload `href` was, verbatim, one face's `src` — one `{{asset}}` address, so the preload is the fetch. No visitor's browser asks a font host.
- **The licences travel with the fonts**, served at the root as compiled.
- **`screen.css` is served as compiled**, byte for byte: AD-18's two Ghost font variables (so a font picked in Ghost Admin wins, and GS051 is answered with no scaffold), the canvas's base, and A4 #13's dark rules on the hook its root carries — the key the editor hashes for Home's page 1.
- **Every standard template ships.** An untouched Tag page compiled from its Synthesis Default and rendered its feed; a designed Tag page 2 rendered its own design inside `{{#is "paged"}}` while page 1 kept the default; an Author page whose one feed is hidden rendered its layout alone.
- **FR-H2's guard is Ghost's to read.** The author's page 2 carried `noindex` in its `<head>` and its page 1 did not; the tag's page 2, which has a feed, carried none. Ghost's own canonical on that page 2 is the page's own URL, so a theme canonical "to page 1" would have been a second, contradicting one.
- **`<main id="site-main">` wraps the page alone**, once on every page, with the header outside it — Story 9.1's skip link lands there.
- **A missing `error.hbs` is Ghost's own error page**, served with a 404 and none of the theme's styles (Question 1, until Epic 10 brings an error design).
- **The paywall partial wins whenever a template invokes any partial**, with no explicit `{{> "content-cta"}}`; with no partial invoked, Ghost's own call to action shows. §15b's library rule is corrected (its dated note).
- **Stories 7.1's and 7.2's rows still hold** on the larger tree: user text inert, comments shipped to no visitor, `package.json` read whole, and its `cards.min.css` hash equals the site theme's, whose `card_assets` is `true`.
- **What this does NOT say.** The scaffold is Story 10.79's, nothing here deployed through Inflozo's own path (Story 7.18), no paywall was compiled (no paywall design exists until Story 10.107), and Ghost 5's half is DW-326's, at Story 15.7 (R-238: T3 retired) — Ghost 5's prefix glob, which makes `header` drop `header_v2` too, is read in source, and a Ghost 5 site with all four scripted cards designed linking a `cards.min.js` it never wrote is recorded for that pass. The cards were read on a draft page's preview through the stand-in `page.hbs`: no pilot prints a post's body before A25. What `main.js` does in a browser is `core.test.mjs`'s and §42's, not a page read here. Ghost's post labels sit on each post's own page only, never on a card in a list (Story 7.6's Question 1, ruled option 1), so no list was read for them; gscan's deprecation rules are the local gate's, not a page read. Two shapes the compiler writes were not rendered here (Story 7.3's review, 2026-10-08): the compiled `page.hbs` (the stand-in was uploaded; Story 10.79's run renders the compiler's own), and the guard's comma list — the pilots guard `author` alone, so `{{#is "index, tag, author"}}` and the `index` and `tag` contexts rest on `helpers/is.js` (split on `,`, OR) read in source, not on a page read. Story 7.4's dark rule was read as served, never drawn: which mode a visitor sees is the token block's, held in Chromium by the keyboard gate (`mode.spec.mjs`), and the strip's soundness is CI's (`cssFailures`), not a page read.

## 84. A collection's and a channel's templates LISTED on T1 — the collection listing exactly its own `limit:` of the posts it owns and Home none of them, and the `noindex` guard naming a feed-less channel's context beside a tag's in one comma list while the collection's page 2, which has a feed, carries none — with T1's own `routes.yaml` put back byte for byte — beside a Routes Manager template compiled FLAT — no `{{#post}}`, no article — drawing its section at a static route on T1, where the same template in the entry form draws nothing (F1), with T1's own `routes.yaml` put back byte for byte — beside `cards.css` on every theme, and a designed callout, toggle and gallery switched off in Ghost's own card bundle — styled by Ghost's own copy in the theme's `cards.css` and run by the theme's own `cards.js`, the toggle opening and the gallery proportioning in a real browser — beside the locale files under Ghost's own Publication Language — `en.json` on every theme and the language's file beside it, read exactly by name with `en.json` the fallback, and a label 5.4.3 cannot parse erroring every page that shows it and no other — beside the three dark built-ins in Ghost's own Design panel — a Light only site starting pinned Light, Color scheme, the Dark accent color and the Dark logo each changed in Ghost and drawn on the next load, and Ghost keeping each stored value across a Light + Dark redeploy — beside promoted settings: every kind at the canvas's start, a change per kind reaching the page, a hidden setting drawing its start, Ghost keeping a value across a new start and forgetting a dropped key — beside the emitted-theme quality gate: axe-core on Ghost's own pages agreeing with `qualityGate`, a planted probe named by both, and Ghost's Casper and Source as its negative control, beside the gscan gate, a customer's words inert to gscan and the pilots compiled with Ghost's article, WebP `srcset`s, `main.js`, Paper's fonts, their licences, a section's dark hook, every standard template and the paywall mechanism, rendered by Ghost, T1 · 2026-10-18

**Command.** `python3 tools/probe/record-theme-assembly.py` — three theme uploads (the compiled pilots, then two hand-written paywall probes), each activated, the previous theme restored and the probe theme deleted in a `finally` that encloses the upload (DW-332), both read back; Story 7.8's quality probe (the pilots plus a planted heading skip and a nameless link), activated, then restored and deleted the same way; Story 7.7's three probe uploads (the compiled pilots unscaffolded, a fatal probe, a cascade probe), none activated, each deleted in a `finally` that encloses its upload and the active theme read back after each; Story 7.10's probe theme (`inflozo-probe-custom-settings`), uploaded and activated for each tree it deploys — the bare theme, `start`, `restarted`, `without_sub`, `start` again and the bare theme to clear it — its own `custom_theme_settings` written through Ghost's API and cleared by activating it with nothing declared, then restored and deleted the same way; Story 7.11's probe theme (`inflozo-probe-dark-built-ins`), uploaded and activated Light only and then Light + Dark, its three built-ins written through Ghost's API and put back to their starts before it was deleted, and the site's logo set to the run's picture for the Dark logo rows, then restored and read back; Story 7.12's probe theme (`inflozo-probe-locales`), uploaded and activated four times (the German pilots, `valid`, `broken_default`, `broken_post`) with the site's Publication Language set to `de`, `fr` and `de` through `PUT /ghost/api/admin/settings/`, then the locale put back and read back and the theme restored and deleted the same way; Story 7.13's probe theme (`inflozo-probe-cards`), uploaded, activated, then restored and deleted the same way, with `inflozo-style-guide-page` read through its preview link and never written; Story 7.16b's two probe themes (`inflozo-probe-route-template`, then `inflozo-probe-route-entry`), each uploaded and activated, and T1's own `routes.yaml` uploaded with one line added (`/inflozo-probe-template/: custom-probe-template`), then put back and read back byte for byte, and the themes restored and deleted the same way; Story 7.16c's probe theme (`inflozo-probe-list-template`), uploaded and activated, with T1's `routes.yaml` replaced by `routesYaml`'s file for the probe routing, then put back and read back byte for byte, and the theme restored and deleted the same way; the Content API read with the emitted filters and one malformed one (a 400); the one `w750` rendition and the one `w750` WebP rendition Ghost saves the first time it is asked for each; no content, no other site setting and no key written. The picture is `/content/images/2026/10/inflozo-probe-rendition.png`. T1 only (R-238); the Ghost 5 half is DW-326's, at Story 15.7. §70 to §81 are Stories 7.1's to 7.13's records (§82 is Story 7.16a's routes recorder); this re-runs their rows beside Story 7.16b's. Ghost 6.58.0's npm tarball (`https://registry.npmjs.org/ghost/-/ghost-6.58.0.tgz`) is read, never installed, for Casper and Source.

**Why.** Story 7.3's compiler resolves every standard template through `designate`, `synthesize` and `pageTwoStack`, writes an archive's designed page 2 inside `{{#is "paged"}}`, wraps `{{{body}}}` in `<main id="site-main">`, puts FR-H2's `noindex` guard in `default.hbs`'s head, and leaves out an untouched `error.hbs` the library cannot fill (Question 1, ruled option 1). It writes a designed paywall as `partials/content-cta.hbs` with no explicit `{{> "content-cta"}}`, on the strength of a source reading that corrects §15b. Story 7.4's ships the pairing's pool woff2 files in `assets/fonts/`, preloads the two roman faces and writes their `@font-face` rules in `default.hbs`'s head through one `{{asset}}` address each, puts each family's licence at the root, and writes `screen.css` as the token block — AD-18's two `--gh-font-*` variables, then A4 #13's dark override on its hook — the canvas's base, and each design's sheet stripped to what its placed roots reach. Story 7.5's writes `assets/js/main.js` — `core` and each declared module with a file, `core` alone on the pilots, whose `nav-drawer` and `member-form` have no file yet and ship at rest — behind one `defer` tag in `default.hbs`'s head after the stylesheet, and `README.md`'s Scripts section. Story 7.6's wraps the sections of every template whose matrix row opens `{{#post}}` in `POST_ARTICLE` — `<article class="{{post_class}}{{#unless access}} post-access-{{visibility}}{{/unless}}">` — and asks Ghost for WebP in every `srcset` candidate (`format="webp"`); since Story 7.12 every theme ships `locales/en.json`, so a `{{t}}` label prints its English where §75 printed its key. Story 7.7's gate, `gscanGate` (`@inflozo/theme-compiler/gate`), runs each Ghost major's own pinned gscan over a compiled theme and maps it through one table (AD-24); the runtime's escaper and the boundary comment write gscan's brace-free trigger words inert (AD-36), so the page word carried the four error words after its nonce and the layer word `currency_symbol`. `check-snapshots` holds the tree in CI; this is a real Ghost reading it. Gate — the product's own, `gscanGate` (gscan reads `.js` too, so `main.js` is checked; §74 and §75 said otherwise, and carry a dated correction), with the scaffold (the stand-in `page.hbs`, Story 10.79's, for GS110; since Story 7.13 the compiler writes `cards.css` itself, D12's two widths on tokens): Ghost 5 via gscan 4.49.7 at `v5` — 0 errors / 0 warnings · Ghost 6 via gscan 6.4.2 at `v6` — 0 errors / 0 warnings.

**The tree uploaded** (28 files): `author.hbs`, `default.hbs`, `home.hbs`, `index.hbs`, `post.hbs`, `tag.hbs`, `assets/css/cards.css`, `assets/css/screen.css`, `assets/js/main.js`, `README.md`, `package.json`, 6 font files — `assets/fonts/fraunces-roman-latin-ext.woff2`, `assets/fonts/fraunces-roman-latin.woff2`, `assets/fonts/inter-italic-latin-ext.woff2`, `assets/fonts/inter-italic-latin.woff2`, `assets/fonts/inter-roman-latin-ext.woff2`, `assets/fonts/inter-roman-latin.woff2` — the licences `LICENSE-fraunces.txt`, `LICENSE-inter.txt`, and 7 partials — `partials/post-card.hbs`, `partials/sections/default/header-layer90e506bde44493f7-currency-symbol.hbs`, `partials/sections/home/latest-post-layer90e506bde44493f7-currency-symbol.hbs`, `partials/sections/post/post-header-layer90e506bde44493f7-currency-symbol.hbs`, `partials/sections/shared/newsletter-p-idleakleakpsitetitle-layer90e506bde44493f7-curr.hbs`, `partials/sections/shared/post-grid-layer90e506bde44493f7-currency-symbol.hbs`, `partials/sections/tag/post-grid-layer90e506bde44493f7-currency-symbol.hbs` — compiled; then the scaffold, `page.hbs`. `package.json` was handed `inflozo-probe-theme-assembly` · `1.0.0` · "The five pilots, compiled" and `posts_per_page` 8 (T1 publishes 33 posts; the tag `craft` 9 and the author `umang` 12, each the busiest of its kind).

**The controls, each of which voids the run:** the layer word is in the uploaded templates and the hostile layer name in the uploaded `home.hbs`, so their absence from the pages is the comments' doing; the `noindex` meta is in the uploaded `default.hbs` and no `error.hbs` was uploaded; every page read was this run's theme (`/` by its page word, the others by the same `screen.css` asset hash); every page 2 read answered 200; under the site's own theme (`casper`), its `package` carries no marker and no 750 width, and `w750` was redirected to the original; after activation, `w751` was redirected to the original; a font and a licence the theme does not carry answered 404, so each 200 read was the file's own; A17 #1's root carried no hook, so A4 #13's is the override's doing; `main.js` and its tag were in the uploaded tree, and a script the theme does not carry answered 404, so the 200 read at the tag's address was `main.js`'s own; the uploaded `post.hbs` carried the article and every uploaded `srcset` candidate asked for WebP, no uploaded file wrote a generator meta or named `portal.min.js`, and `locales/en.json` and no other locale file was uploaded; the Content API said the gated post is not public and the other post is; `/` carried at least one `data-portal`; and `size/w751/format/webp/` was redirected to the original. For the paywall: the Content API says the post is not public, each read carried its own theme's marker, and the control theme rendered Ghost's own call to action. Story 7.7's: the uploaded templates carried each typed word's inert form and none raw, and the local gate gave the scaffolded tree an empty verdict on both checkers; for the three probes, the active theme read back after each was the site's own, the gate's raw report carried what each probe plants (the two `GS050`s, `GS005-TPL-ERR` fatal, `GS010-PJ-PARSE` with the cascade), and the active theme's custom settings read the same before and after the cascade probe. Every one held.

### (a) The compiled pilots — T1 `ghost6.inflozo.com` (6.58.0), locale `en`

| Page | Row | Held |
|---|---|---|
| `theme casper` | CONTROL — the site theme's package carries no marker — `keys ['name', 'description', 'demo', 'version', 'engines', '` | yes |
| `theme casper` | CONTROL — the site theme declares no 750 width — `widths [30, 100, 300, 600, 1000, 2000]` | yes |
| `/content/images/size/w750/2026/10/inflozo-probe-rendition.png` | CONTROL — under the site theme, w750 is redirected to the original — `HTTP 200 at /content/images/2026/10/inflozo-probe-rendition.` | yes |
| `/` | CONTROL — under the site theme, ghost_head links cards.min.css — `card_assets True, ?v=Jw0334E-A8vpuWdm` | yes |
| `/` | the page word (in A4 #13's eyebrow on Home) is on the page — `Page90e506bde44493f7` | yes |
| `/` | every placed section's root class, once each, in doc order — `['a1-1', 'a4-13', 'a17-1', 'a22-1'] (expected ['a1-1', 'a4-1` | yes |
| `/` | no `{{` in the HTML — `absent` | yes |
| `/` | no `}}` in the HTML — `absent` | yes |
| `/` | no `{{!--` in the HTML — `absent` | yes |
| `/` | no C0 character in the HTML — `absent` | yes |
| `/` | no layer word in the HTML — `absent` | yes |
| `/` | A22 #1's hostile text as its literal characters — `Write {{title}} or {{#if @member}}yes{{/if}} here` | yes |
| `/` | A22 #1's hostile text as its literal characters — `A path C:\{{x}}, a "quote", an 'apostrophe' and <b>angle bra` | yes |
| `/` | A22 #1's hostile text as its literal characters — `Close it: }} and }}} and {{{ and {{!-- too` | yes |
| `/` | `<html lang>` is the site's locale — `'en' (site 'en')` | yes |
| `/` | CONTROL — this run's theme (screen.css asset hash) — `vT6cbidmLYWUG17S` | yes |
| `/page/2/` | every placed section's root class, once each, in doc order — `['a1-1', 'a17-1'] (expected ['a1-1', 'a17-1'])` | yes |
| `/page/2/` | no `{{` in the HTML — `absent` | yes |
| `/page/2/` | no `}}` in the HTML — `absent` | yes |
| `/page/2/` | no `{{!--` in the HTML — `absent` | yes |
| `/page/2/` | no C0 character in the HTML — `absent` | yes |
| `/page/2/` | no layer word in the HTML — `absent` | yes |
| `/page/2/` | `<html lang>` is the site's locale — `'en' (site 'en')` | yes |
| `/page/2/` | CONTROL — this run's theme (screen.css asset hash) — `vT6cbidmLYWUG17S` | yes |
| `/probe-gated-post/` | every placed section's root class, once each, in doc order — `['a1-1', 'a24-1', 'a22-1'] (expected ['a1-1', 'a24-1', 'a22-` | yes |
| `/probe-gated-post/` | no `{{` in the HTML — `absent` | yes |
| `/probe-gated-post/` | no `}}` in the HTML — `absent` | yes |
| `/probe-gated-post/` | no `{{!--` in the HTML — `absent` | yes |
| `/probe-gated-post/` | no C0 character in the HTML — `absent` | yes |
| `/probe-gated-post/` | no layer word in the HTML — `absent` | yes |
| `/probe-gated-post/` | A22 #1's hostile text as its literal characters — `Write {{title}} or {{#if @member}}yes{{/if}} here` | yes |
| `/probe-gated-post/` | A22 #1's hostile text as its literal characters — `A path C:\{{x}}, a "quote", an 'apostrophe' and <b>angle bra` | yes |
| `/probe-gated-post/` | A22 #1's hostile text as its literal characters — `Close it: }} and }}} and {{{ and {{!-- too` | yes |
| `/probe-gated-post/` | `<html lang>` is the site's locale — `'en' (site 'en')` | yes |
| `/probe-gated-post/` | CONTROL — this run's theme (screen.css asset hash) — `vT6cbidmLYWUG17S` | yes |
| `/on-typography-and-restraint/` | every placed section's root class, once each, in doc order — `['a1-1', 'a24-1', 'a22-1'] (expected ['a1-1', 'a24-1', 'a22-` | yes |
| `/on-typography-and-restraint/` | no `{{` in the HTML — `absent` | yes |
| `/on-typography-and-restraint/` | no `}}` in the HTML — `absent` | yes |
| `/on-typography-and-restraint/` | no `{{!--` in the HTML — `absent` | yes |
| `/on-typography-and-restraint/` | no C0 character in the HTML — `absent` | yes |
| `/on-typography-and-restraint/` | no layer word in the HTML — `absent` | yes |
| `/on-typography-and-restraint/` | `<html lang>` is the site's locale — `'en' (site 'en')` | yes |
| `/on-typography-and-restraint/` | CONTROL — this run's theme (screen.css asset hash) — `vT6cbidmLYWUG17S` | yes |
| `/tag/craft/` | every placed section's root class, once each, in doc order — `['a1-1', 'a17-1'] (expected ['a1-1', 'a17-1'])` | yes |
| `/tag/craft/` | no `{{` in the HTML — `absent` | yes |
| `/tag/craft/` | no `}}` in the HTML — `absent` | yes |
| `/tag/craft/` | no `{{!--` in the HTML — `absent` | yes |
| `/tag/craft/` | no C0 character in the HTML — `absent` | yes |
| `/tag/craft/` | no layer word in the HTML — `absent` | yes |
| `/tag/craft/` | `<html lang>` is the site's locale — `'en' (site 'en')` | yes |
| `/tag/craft/` | CONTROL — this run's theme (screen.css asset hash) — `vT6cbidmLYWUG17S` | yes |
| `/tag/craft/page/2/` | every placed section's root class, once each, in doc order — `['a1-1', 'a17-1'] (expected ['a1-1', 'a17-1'])` | yes |
| `/tag/craft/page/2/` | no `{{` in the HTML — `absent` | yes |
| `/tag/craft/page/2/` | no `}}` in the HTML — `absent` | yes |
| `/tag/craft/page/2/` | no `{{!--` in the HTML — `absent` | yes |
| `/tag/craft/page/2/` | no C0 character in the HTML — `absent` | yes |
| `/tag/craft/page/2/` | no layer word in the HTML — `absent` | yes |
| `/tag/craft/page/2/` | `<html lang>` is the site's locale — `'en' (site 'en')` | yes |
| `/tag/craft/page/2/` | CONTROL — this run's theme (screen.css asset hash) — `vT6cbidmLYWUG17S` | yes |
| `/author/umang/` | every placed section's root class, once each, in doc order — `['a1-1'] (expected ['a1-1'])` | yes |
| `/author/umang/` | no `{{` in the HTML — `absent` | yes |
| `/author/umang/` | no `}}` in the HTML — `absent` | yes |
| `/author/umang/` | no `{{!--` in the HTML — `absent` | yes |
| `/author/umang/` | no C0 character in the HTML — `absent` | yes |
| `/author/umang/` | no layer word in the HTML — `absent` | yes |
| `/author/umang/` | `<html lang>` is the site's locale — `'en' (site 'en')` | yes |
| `/author/umang/` | CONTROL — this run's theme (screen.css asset hash) — `vT6cbidmLYWUG17S` | yes |
| `/author/umang/page/2/` | every placed section's root class, once each, in doc order — `['a1-1'] (expected ['a1-1'])` | yes |
| `/author/umang/page/2/` | no `{{` in the HTML — `absent` | yes |
| `/author/umang/page/2/` | no `}}` in the HTML — `absent` | yes |
| `/author/umang/page/2/` | no `{{!--` in the HTML — `absent` | yes |
| `/author/umang/page/2/` | no C0 character in the HTML — `absent` | yes |
| `/author/umang/page/2/` | no layer word in the HTML — `absent` | yes |
| `/author/umang/page/2/` | `<html lang>` is the site's locale — `'en' (site 'en')` | yes |
| `/author/umang/page/2/` | CONTROL — this run's theme (screen.css asset hash) — `vT6cbidmLYWUG17S` | yes |
| `theme inflozo-probe-theme-assembly` | GET themes/ returns the compiled package.json, marker included — `inflozo=True, keys ['name', 'description', 'version', 'engin` | yes |
| `/` | Home lists exactly posts_per_page A17 #1 cells — `8 cells (posts_per_page 8)` | yes |
| `/page/5/` | the last page answers 200 (33 posts over 8) — `HTTP 200` | yes |
| `/page/6/` | the page past the last answers 404 — `HTTP 404` | yes |
| `/content/images/size/w750/2026/10/inflozo-probe-rendition.png` | w750, a width only this theme declares, is served at its path — `HTTP 200 at /content/images/size/w750/2026/10/inflozo-probe-` | yes |
| `/content/images/size/w751/2026/10/inflozo-probe-rendition.png` | CONTROL — w751, a width no theme declares, is redirected to the original — `HTTP 200 at /content/images/2026/10/inflozo-probe-rendition.` | yes |
| `/` | cards.min.css's hash equals the site theme's: every card, as Ghost's own default gives it — `Jw0334E-A8vpuWdm (site theme Jw0334E-A8vpuWdm)` | yes |
| `/tag/craft/page/2/ /author/umang/page/2/` | CONTROL — every page 2 read answers 200 — `HTTP 200, 200` | yes |
| `/tag/craft/` | the tag's page 1, untouched, draws its Synthesis Default's A17 #1 at per-row three — `data-per-row='three'` | yes |
| `/tag/craft/page/2/` | the tag's page 2, designed, draws its own A17 #1 at per-row two — the {{#is "paged"}} split — `data-per-row='two'` | yes |
| `/author/umang/page/2/` | the author's page 2 (no visible feed) carries the noindex meta inside <head> — `present` | yes |
| `/author/umang/` | the author's page 1 carries no noindex meta — `absent` | yes |
| `/tag/craft/page/2/` | the tag's page 2 (a visible feed) carries no noindex meta — `absent` | yes |
| `/author/umang/page/2/` | Ghost's own canonical is the page's own URL, once — so the theme writes none — `['https://ghost6.inflozo.com/author/umang/page/2/']` | yes |
| `/90e506bde44493f7-missing/` | a missing page answers 404 with Ghost's own error page and none of this theme's screen.css (no error.hbs) — `HTTP 404, error-content in it, screen.css absent` | yes |
| `/` | exactly one <main id="site-main">, the page's section roots inside it and the header's outside — `before ['a1-1'], inside ['a4-13', 'a17-1', 'a22-1'] (expecte` | yes |
| `/page/2/` | exactly one <main id="site-main">, the page's section roots inside it and the header's outside — `before ['a1-1'], inside ['a17-1'] (expected ['a1-1'], ['a17-` | yes |
| `/probe-gated-post/` | exactly one <main id="site-main">, the page's section roots inside it and the header's outside — `before ['a1-1'], inside ['a24-1', 'a22-1'] (expected ['a1-1'` | yes |
| `/on-typography-and-restraint/` | exactly one <main id="site-main">, the page's section roots inside it and the header's outside — `before ['a1-1'], inside ['a24-1', 'a22-1'] (expected ['a1-1'` | yes |
| `/tag/craft/` | exactly one <main id="site-main">, the page's section roots inside it and the header's outside — `before ['a1-1'], inside ['a17-1'] (expected ['a1-1'], ['a17-` | yes |
| `/tag/craft/page/2/` | exactly one <main id="site-main">, the page's section roots inside it and the header's outside — `before ['a1-1'], inside ['a17-1'] (expected ['a1-1'], ['a17-` | yes |
| `/author/umang/` | exactly one <main id="site-main">, the page's section roots inside it and the header's outside — `before ['a1-1'], inside [] (expected ['a1-1'], [])` | yes |
| `/author/umang/page/2/` | exactly one <main id="site-main">, the page's section roots inside it and the header's outside — `before ['a1-1'], inside [] (expected ['a1-1'], [])` | yes |
| `/` | <head> carries the compiled preloads, each as="font" type="font/woff2" crossorigin, each href verbatim the src of one @font-face rule in the page's own <style> — `2 preload(s), 6 src(s): fraunces-roman-latin.woff2, inter-ro` | yes |
| `/` | every font file the theme ships is a face the page names — `6 faced, 6 shipped` | yes |
| `/assets/fonts/90e506bde44493f7.woff2` | CONTROL — a font the theme does not carry answers 404 — `HTTP 404` | yes |
| `/LICENSE-90e506bde44493f7.txt` | CONTROL — a licence the theme does not carry answers 404 — `HTTP 404` | yes |
| `/assets/fonts/fraunces-roman-latin.woff2` | a font address answers 200 as font/woff2 with pool.json's sha256 — `HTTP 200, font/woff2, sha256 equal` | yes |
| `/assets/fonts/fraunces-roman-latin-ext.woff2` | a font address answers 200 as font/woff2 with pool.json's sha256 — `HTTP 200, font/woff2, sha256 equal` | yes |
| `/assets/fonts/inter-roman-latin.woff2` | a font address answers 200 as font/woff2 with pool.json's sha256 — `HTTP 200, font/woff2, sha256 equal` | yes |
| `/assets/fonts/inter-roman-latin-ext.woff2` | a font address answers 200 as font/woff2 with pool.json's sha256 — `HTTP 200, font/woff2, sha256 equal` | yes |
| `/assets/fonts/inter-italic-latin.woff2` | a font address answers 200 as font/woff2 with pool.json's sha256 — `HTTP 200, font/woff2, sha256 equal` | yes |
| `/assets/fonts/inter-italic-latin-ext.woff2` | a font address answers 200 as font/woff2 with pool.json's sha256 — `HTTP 200, font/woff2, sha256 equal` | yes |
| `/LICENSE-fraunces.txt` | the family's licence, as compiled — `HTTP 200, 4390 bytes` | yes |
| `/LICENSE-inter.txt` | the family's licence, as compiled — `HTTP 200, 4376 bytes` | yes |
| `/assets/css/screen.css` | the served screen.css equals the compiled one, byte for byte — `HTTP 200, 29687 bytes` | yes |
| `/assets/css/screen.css` | it carries both var(--gh-font-…) forms, the base rule and the hook's rules — `dc5d8b50` | yes |
| `/` | A4 #13's root carries the hook computed here, hookOf(sectionKey('home', …)) — `<section class="a4-13" data-card-side="right" data-show-tag=` | yes |
| `/` | CONTROL — A17 #1's root carries no hook — `<section class="a17-1" data-per-row="three" data-ratio="land` | yes |
| `/` | <head> carries the theme's script tag once, as Ghost renders MAIN_JS_TAG: <script defer src="/assets/js/main.js?v=…"></script> — `1 found ['/assets/js/main.js?v=y0yorz4xLOlBeS6Z']` | yes |
| `/assets/js/main.js` | main.js answers 200 with a JavaScript content type (as served) — `HTTP 200, 'application/javascript; charset=UTF-8'` | yes |
| `/assets/js/main.js` | its body is the compiled main.js, byte for byte — `7309 bytes served, 7309 compiled` | yes |
| `/assets/js/90e506bde44493f7.js` | CONTROL — a script the theme does not carry answers 404 — `HTTP 404` | yes |
| `every 200 page` | each page read carries the tag once in its head — core loads on every page — `/: 1, /page/2/: 1, /probe-gated-post/: 1, /on-typography-and` | yes |
| `/probe-gated-post/` | CONTROL — the Content API says the gated post is not public — `visibility 'paid'` | yes |
| `/on-typography-and-restraint/` | CONTROL — the Content API says the newest public post is public — `visibility 'public'` | yes |
| `/probe-gated-post/` | exactly one <article>, its class Ghost's post_class computed from the Content API's record, the page's section roots inside it and the header's outside — `class 'post no-image post-access-paid' (expected 'post no-im` | yes |
| `/on-typography-and-restraint/` | exactly one <article>, its class Ghost's post_class computed from the Content API's record, the page's section roots inside it and the header's outside — `class 'post tag-craft tag-field-notes featured' (expected 'p` | yes |
| `/` | <body>'s class carries Ghost's template class (home-template) and never the bare class post — `home-template` | yes |
| `/page/2/` | <body>'s class carries Ghost's template class (paged) and never the bare class post — `paged` | yes |
| `/probe-gated-post/` | <body>'s class carries Ghost's template class (post-template) and never the bare class post — `post-template` | yes |
| `/on-typography-and-restraint/` | <body>'s class carries Ghost's template class (post-template) and never the bare class post — `post-template tag-craft tag-field-notes` | yes |
| `/tag/craft/` | <body>'s class carries Ghost's template class (tag-template tag-craft) and never the bare class post — `tag-template tag-craft` | yes |
| `/tag/craft/page/2/` | <body>'s class carries Ghost's template class (tag-template tag-craft paged) and never the bare class post — `tag-template tag-craft paged` | yes |
| `/author/umang/` | <body>'s class carries Ghost's template class (author-template author-umang) and never the bare class post — `author-template author-umang` | yes |
| `/author/umang/page/2/` | <body>'s class carries Ghost's template class (author-template author-umang paged) and never the bare class post — `author-template author-umang paged` | yes |
| `/` | <head> carries Ghost's generator meta once and Portal's portal.min.js script once — {{ghost_head}}'s — `generator 1, portal.min.js 1` | yes |
| `/page/2/` | <head> carries Ghost's generator meta once and Portal's portal.min.js script once — {{ghost_head}}'s — `generator 1, portal.min.js 1` | yes |
| `/probe-gated-post/` | <head> carries Ghost's generator meta once and Portal's portal.min.js script once — {{ghost_head}}'s — `generator 1, portal.min.js 1` | yes |
| `/on-typography-and-restraint/` | <head> carries Ghost's generator meta once and Portal's portal.min.js script once — {{ghost_head}}'s — `generator 1, portal.min.js 1` | yes |
| `/tag/craft/` | <head> carries Ghost's generator meta once and Portal's portal.min.js script once — {{ghost_head}}'s — `generator 1, portal.min.js 1` | yes |
| `/tag/craft/page/2/` | <head> carries Ghost's generator meta once and Portal's portal.min.js script once — {{ghost_head}}'s — `generator 1, portal.min.js 1` | yes |
| `/author/umang/` | <head> carries Ghost's generator meta once and Portal's portal.min.js script once — {{ghost_head}}'s — `generator 1, portal.min.js 1` | yes |
| `/author/umang/page/2/` | <head> carries Ghost's generator meta once and Portal's portal.min.js script once — {{ghost_head}}'s — `generator 1, portal.min.js 1` | yes |
| `/` | CONTROL — / carries at least one data-portal, so the Portal row reads something — `3 found` | yes |
| `/` | every data-portal on / names a page both majors' Portal opens (PORTAL_PAGE) — `3: signin, signup` | yes |
| `/content/images/size/w750/format/webp/2026/10/inflozo-probe-rendition.png` | the WebP rendition every srcset candidate asks for answers 200 as image/webp at its own path — `HTTP 200 at /content/images/size/w750/format/webp/2026/10/in` | yes |
| `/content/images/size/w751/format/webp/2026/10/inflozo-probe-rendition.png` | CONTROL — size/w751/format/webp/, a width no theme declares, is redirected to the original — `HTTP 200 at /content/images/2026/10/inflozo-probe-rendition.` | yes |
| `/` | A1 #1's More label prints en.json's English — §75's `nav.more`, Ghost's answer for a key no locale file held, turned by Story 7.12 — `'More'` | yes |
| `/` | A4 #13's eyebrow reads exactly the typed words — gscan's four brace-free error words among them, written inert — `'Page90e506bde44493f7 currency_symbol @site.lang @labs.membe` | yes |

### (b) The paywall mechanism — two hand-written probe themes, signed out

Both carry `partials/content-cta.hbs` with this run's marker and invoke `content-cta` nowhere. `inflozo-probe-paywall` invokes one other partial from `default.hbs`; `inflozo-probe-paywall-control` is the same theme with that line removed.

| Page | Row | Held |
|---|---|---|
| `/probe-gated-post/` | CONTROL — the Content API says the post is not public — `visibility 'paid'` | yes |
| `/probe-gated-post/ (inflozo-probe-paywall)` | CONTROL — the read is this theme's, signed out — `HTTP 200` | yes |
| `/probe-gated-post/ (inflozo-probe-paywall)` | one other partial invoked from default.hbs, no content-cta invocation: the theme's content-cta.hbs renders, Ghost's own does not — `marker rendered, gh-post-upgrade-cta absent` | yes |
| `/probe-gated-post/ (inflozo-probe-paywall-control)` | CONTROL — the read is this theme's, signed out — `HTTP 200` | yes |
| `/probe-gated-post/ (inflozo-probe-paywall-control)` | CONTROL — no partial invoked anywhere: Ghost's own gh-post-upgrade-cta renders, the theme's does not — `gh-post-upgrade-cta rendered, marker absent` | yes |

### (c) Ghost 6's own checker against the gate — three probe uploads, none activated

`inflozo-probe-gate-pilot` is the compiled pilot theme with no scaffold; `inflozo-probe-gate-fatal` adds `custom-probe-fatal.hbs` invoking `{{> "no-such-partial"}}`; `inflozo-probe-gate-cascade` adds `config.custom.probe_setting`, a two-option select whose `visibility` is `"true"`, read once in `default.hbs`. Each row compares T1's answer with `runGscan(files, 6)` and `gscanGate` on the same files. The Ghost 5 half is DW-326's; gscan 4.49.7 judged the same trees locally: `inflozo-probe-gate-pilot` blocked — theme_check_rule GS050-CSS-KGWF, theme_check_rule GS050-CSS-KGWW, page_switch_unused GS110-NO-MISSING-PAGE-BUILDER-USAGE; `inflozo-probe-gate-fatal` blocked — theme_check_rule GS005-TPL-ERR, theme_check_rule GS050-CSS-KGWF, theme_check_rule GS050-CSS-KGWW, page_switch_unused GS110-NO-MISSING-PAGE-BUILDER-USAGE; `inflozo-probe-gate-cascade` blocked — package_check_failed GS010-PJ-PARSE, theme_check_rule GS050-CSS-KGWF, theme_check_rule GS050-CSS-KGWW, page_switch_unused GS110-NO-MISSING-PAGE-BUILDER-USAGE.

| Page | Row | Held |
|---|---|---|
| `inflozo-probe-gate-pilot` | CONTROL — the active theme read back after the probe is the site's own: no probe was activated — `'casper' (before 'casper')` | yes |
| `inflozo-probe-gate-pilot` | T1 answers 200 and installs it: no result is fatal — `HTTP 200, 'inflozo-probe-gate-pilot'` | yes |
| `inflozo-probe-gate-pilot` | the errors on its theme record carry the same codes and fatal flags as runGscan(files, 6)'s — `T1 [('GS050-CSS-KGWF', False), ('GS050-CSS-KGWW', False)] · ` | yes |
| `inflozo-probe-gate-pilot` | its warnings: Ghost empties them in production (validate.js), so [] is that premise; any it returns match the gate's — `T1 [] · gate [('GS110-NO-MISSING-PAGE-BUILDER-USAGE', False)` | yes |
| `inflozo-probe-gate-pilot` | CONTROL — the gate's raw errors carry the two GS050 widths, so the comparison reads something — `[('GS050-CSS-KGWF', False), ('GS050-CSS-KGWW', False)]` | yes |
| `inflozo-probe-gate-fatal` | CONTROL — the active theme read back after the probe is the site's own: no probe was activated — `'casper' (before 'casper')` | yes |
| `inflozo-probe-gate-fatal` | CONTROL — the gate's raw errors carry GS005-TPL-ERR, fatal — `[('GS005-TPL-ERR', True), ('GS050-CSS-KGWF', False), ('GS050` | yes |
| `inflozo-probe-gate-fatal` | T1 answers 422 ThemeValidationError: a fatal result refuses the theme — `HTTP 422, 'ThemeValidationError'` | yes |
| `inflozo-probe-gate-fatal` | its errorDetails.errors carry the gate's codes and fatal flags — GS005-TPL-ERR fatal, with the two GS050s — `T1 [('GS005-TPL-ERR', True), ('GS050-CSS-KGWF', False), ('GS` | yes |
| `inflozo-probe-gate-fatal` | gscanGate's verdict is blocked — `['theme_check_rule GS005-TPL-ERR', 'theme_check_rule GS050-C` | yes |
| `inflozo-probe-gate-fatal` | GET themes/ lists no such theme after the 422 — `3 theme(s) listed` | yes |
| `inflozo-probe-gate-cascade` | CONTROL — the active theme read back after the probe is the site's own: no probe was activated — `'casper' (before 'casper')` | yes |
| `inflozo-probe-gate-cascade` | T1 answers 200 and installs it: no result is fatal — `HTTP 200, 'inflozo-probe-gate-cascade'` | yes |
| `inflozo-probe-gate-cascade` | the errors on its theme record carry the same codes and fatal flags as runGscan(files, 6)'s — `T1 [('GS010-PJ-AUT-EM-REQ', False), ('GS010-PJ-AUT-EM-VAL', ` | yes |
| `inflozo-probe-gate-cascade` | its warnings: Ghost empties them in production (validate.js), so [] is that premise; any it returns match the gate's — `T1 [] · gate [('GS010-PJ-CUST-THEME-SETTINGS-DESCRIPTION-LEN` | yes |
| `inflozo-probe-gate-cascade` | CONTROL — the gate's raw report carries GS010-PJ-PARSE and the cascade — `['GS010-PJ-AUT-EM-REQ', 'GS010-PJ-AUT-EM-VAL', 'GS010-PJ-CUS` | yes |
| `inflozo-probe-gate-cascade` | gscanGate returns one package_check_failed naming probe_setting, and no GS010-PJ-* finding — `Ghost's theme check can't read when theme setting “probe_set` | yes |
| `inflozo-probe-gate-cascade` | CONTROL — the active theme's custom settings read the same before and after — `10 setting(s)` | yes |

### (d) The quality gate against Ghost's own pages — the pilots as T1 renders them

axe-core, the version `QUALITY_RULES` follows, runs `QUALITY_RULES`' own axe ids in jsdom over `/`, `/page/2/`, a post, the busiest tag and the busiest author, as Ghost served them under the compiled theme; each page's heading levels are compared with `readPages`' alternatives for its template, consecutive repeats collapsed (a repeat's body, which the gate reads once, renders once per post).

| Page | Row | Held |
|---|---|---|
| `local` | CONTROL — the gate gave the uploaded tree an empty verdict before anything uploaded — `no finding` | yes |
| `local` | CONTROL — axe-core 4.12.1 runs QUALITY_RULES' own axe ids — `nested-interactive, html-has-lang, meta-viewport, image-alt,` | yes |
| `/` | axe-core reports no violation of QUALITY_RULES' axe ids on Ghost's rendered page (home.hbs), as the gate's empty verdict says — `none` | yes |
| `/` | its heading levels are one of the gate's alternatives for home.hbs (consecutive repeats collapsed) — `h1 h2 h3 h2 · gate ['h1 h2 h3 h2']` | yes |
| `/page/2/` | axe-core reports no violation of QUALITY_RULES' axe ids on Ghost's rendered page (index.hbs), as the gate's empty verdict says — `none` | yes |
| `/page/2/` | its heading levels are one of the gate's alternatives for index.hbs (consecutive repeats collapsed) — `h2 h3 · gate ['h2 h3']` | yes |
| `/probe-gated-post/` | axe-core reports no violation of QUALITY_RULES' axe ids on Ghost's rendered page (post.hbs), as the gate's empty verdict says — `none` | yes |
| `/probe-gated-post/` | its heading levels are one of the gate's alternatives for post.hbs (consecutive repeats collapsed) — `h1 h2 · gate ['h1 h2']` | yes |
| `/tag/craft/` | axe-core reports no violation of QUALITY_RULES' axe ids on Ghost's rendered page (tag.hbs), as the gate's empty verdict says — `none` | yes |
| `/tag/craft/` | its heading levels are one of the gate's alternatives for tag.hbs (consecutive repeats collapsed) — `h2 h3 · gate ['h2 h3']` | yes |
| `/author/umang/` | axe-core reports no violation of QUALITY_RULES' axe ids on Ghost's rendered page (author.hbs), as the gate's empty verdict says — `none` | yes |
| `/author/umang/` | its heading levels are one of the gate's alternatives for author.hbs (consecutive repeats collapsed) — `none · gate ['']` | yes |

### (e) The probe — `inflozo-probe-quality`: the pilots, plus an `<h4>` and an `<a href="#"></a>` after A24 #1's `<h1>` in `post.hbs`

| Page | Row | Held |
|---|---|---|
| `local` | the gate reports exactly heading_skip and name_missing for post.hbs on the probe tree — `warning heading_skip post.hbs,post.hbs; warning name_missing` | yes |
| `inflozo-probe-quality` | CONTROL — the active theme read back after the probe is the site's own — `'casper' (before 'casper')` | yes |
| `/probe-gated-post/` | CONTROL — the read is the probe's own: its planted heading carries this run's nonce — `HTTP 200` | yes |
| `/probe-gated-post/` | axe-core reports exactly heading-order and link-name on Ghost's rendered probe post — `heading-order, link-name` | yes |

### (f) The negative control — Ghost 6.58.0's own Casper and Source, through `tools/quality-gate.mjs`

Paper's pack and an empty library (a theme Inflozo did not compile has none, so the required set is `REQUIRED_TEMPLATES`). Every finding is shown at its line in the theme's own source. Their stylesheets, through the root `stylelint.config.mjs` (FR-G8's floor), warned: casper 5.12.1 (`assets/built/screen.css`) `inflozo/motion-gated` ×2, `inflozo/prefix-pairs` ×1, `max-nesting-depth` ×1, `plugin/use-baseline` ×6, `property-disallowed-list` ×25, `selector-pseudo-element-disallowed-list` ×8; source 1.7.1 (`assets/built/screen.css`) `inflozo/motion-gated` ×2, `inflozo/prefix-pairs` ×2, `plugin/use-baseline` ×1, `property-disallowed-list` ×19, `selector-pseudo-element-disallowed-list` ×5 — recorded, never gated: Ghost's themes are not held to Inflozo's floor.

| Page | Row | Held |
|---|---|---|
| `casper 5.12.1` | CONTROL — gscan 6.4.2 at v6, its own Ghost's checker, passes it 0/0 — `0/0` | yes |
| `casper 5.12.1` | it fails at least one rule of the quality gate — `6 finding(s)` | yes |
| `casper 5.12.1` | error build_leftover (build-leftover) is real: its line in the theme's own source — `partials/icons/loader.hbs: no template invokes it (25 templa` | yes |
| `casper 5.12.1` | error build_leftover (build-leftover) is real: its line in the theme's own source — `partials/icons/rss.hbs: no template invokes it (25 templates` | yes |
| `casper 5.12.1` | error language_missing (html-has-lang) is real: its line in the theme's own source — `error.hbs:16: <html>` | yes |
| `casper 5.12.1` | warning heading_skip (heading-order) is real: its line in the theme's own source — `error.hbs:54: <h3>{{t "Theme errors"}}</h3>` | yes |
| `casper 5.12.1` | warning heading_skip (heading-order) is real: its line in the theme's own source — `post.hbs:50: <h4 class="author-name">{{authors}}</h4>` | yes |
| `casper 5.12.1` | warning name_missing (link-name) is real: its line in the theme's own source — `author.hbs:54: <a class="author-profile-social-link" href="{` | yes |
| `source 1.7.1` | CONTROL — gscan 6.4.2 at v6, its own Ghost's checker, passes it 0/0 — `0/0` | yes |
| `source 1.7.1` | it fails at least one rule of the quality gate — `8 finding(s)` | yes |
| `source 1.7.1` | error build_leftover (build-leftover) is real: its line in the theme's own source — `partials/icons/checkmark.hbs: no template invokes it (42 tem` | yes |
| `source 1.7.1` | error build_leftover (build-leftover) is real: its line in the theme's own source — `partials/icons/fire.hbs: no template invokes it (42 template` | yes |
| `source 1.7.1` | error build_leftover (build-leftover) is real: its line in the theme's own source — `partials/icons/rss.hbs: no template invokes it (42 templates` | yes |
| `source 1.7.1` | error markup_invalid (duplicate-id) is real: its line in the theme's own source — `partials/icons/lock.hbs:1: <svg xmlns="http://www.w3.org/200` | yes |
| `source 1.7.1` | error markup_invalid (one-main) is real: its line in the theme's own source — `partials/components/post-list.hbs:18: <main class="gh-main">` | yes |
| `source 1.7.1` | warning heading_skip (heading-order) is real: its line in the theme's own source — `post.hbs:35: <h4 class="gh-article-author-name">{{authors}}<` | yes |
| `source 1.7.1` | warning name_missing (link-name) is real: its line in the theme's own source — `author.hbs:23: <a class="gh-author-social-link" href="{{soci` | yes |
| `source 1.7.1` | warning name_missing (link-name) is real: its line in the theme's own source — `post.hbs:30: <a href="{{url}}">{{> "icons/avatar"}}</a>` | yes |

### (g) Promoted settings — `inflozo-probe-custom-settings`: the pilots with A4 #13's switch and choice, its Sub, A17 #1's Title, the accent and the controls fixture's picture promoted (Story 7.10)

Four trees compiled under one name, each gated 0/0 on both pinned gscans before anything uploaded: `start` (each setting at the start the canvas holds), `restarted` (A4 #13's Headline size moved to Display on the canvas), `without_sub` (Sub no longer promoted) and `bare` (nothing promoted), deployed in that story's order; each change made through `PUT /ghost/api/admin/custom_theme_settings/`, with the accent `#1A2B3C` and the picture `/content/images/2026/10/inflozo-probe-rendition.png`. The run began and ended by activating `bare`, so the probe's stored user settings were cleared before the theme was deleted (Ghost deletes a theme's files, never its settings); since Story 7.11 every tree also declares the three dark built-ins, which `bare` declares too, so they were put back to their starts instead.

| Page | Row | Held |
|---|---|---|
| `custom_theme_settings` | CONTROL — the probe theme declaring no user setting lists only the three dark built-ins, at their starts, so every value read below is this run's — `{'color_scheme': 'Auto', 'dark_accent_color': '#E0805A', 'da` | yes |
| `/` | CONTROL — / serves this run's promoted theme — `page word found` | yes |
| `custom_theme_settings` | `show_the_button` listed at its start — `type 'boolean', value True, start True` | yes |
| `custom_theme_settings` | `headline_size` listed at its start — `type 'select', value 'Large', start 'Large'` | yes |
| `custom_theme_settings` | `sub` listed at its start — `type 'text', value 'Orbit Weekly is a letter about the small` | yes |
| `custom_theme_settings` | `title` listed at its start — `type 'text', value 'Everything Orbit Weekly published this s` | yes |
| `custom_theme_settings` | `accent_colour` listed at its start — `type 'color', value '#D96C3F', start '#D96C3F'` | yes |
| `custom_theme_settings` | `picture` listed at its start — `type 'image', value None, start None` | yes |
| `custom_theme_settings` | `color_scheme` listed at its start — `type 'select', value 'Auto', start 'Auto'` | yes |
| `custom_theme_settings` | `dark_accent_color` listed at its start — `type 'color', value '#E0805A', start '#E0805A'` | yes |
| `custom_theme_settings` | `dark_logo` listed at its start — `type 'image', value None, start None` | yes |
| `/` | the switch and the choice draw their start — `data-primary-action="on" data-headline-size="large"` | yes |
| `/` | CONTROL — the secondary action, which follows the promoted primary (its disabledBy), is on while the primary is — `data-primary-action="on" data-secondary-action="on"` | yes |
| `/` | the promoted rich text prints its start, its words alone — `Orbit Weekly is a letter about the small web — the sites peo` | yes |
| `/` | the promoted title prints its start — `Everything Orbit Weekly published this spring` | yes |
| `/` | `--setting-accent` is the pack's light accent — `#D96C3F` | yes |
| `/` | a picture setting unset, on a section with no picture of its own: the element is left out — `no <img class="cx__picture">` | yes |
| `/` | Headline size set to Medium in Ghost: the root reads medium — `data-headline-size="medium"` | yes |
| `/` | Sub changed in Ghost: the page prints Ghost's words — `Sub 90e506bde44493f7` | yes |
| `/` | Title changed in Ghost: the page prints Ghost's words — `Title 90e506bde44493f7` | yes |
| `/` | the accent changed in Ghost: `--setting-accent` carries it — `#1A2B3C` | yes |
| `/` | a picture chosen in Ghost: the section shows it — `<img class="cx__picture" alt="Cargo cranes over a harbour at` | yes |
| `/` | the button off hides Headline size in Ghost: its reader draws the start — `data-primary-action="off" data-headline-size="large"` | yes |
| `/` | the primary off in Ghost: the secondary action follows it off, so it never stands alone (a4/13's disabledBy) — `data-primary-action="off" data-secondary-action="off"` | yes |
| `custom_theme_settings` | CONTROL — Ghost still stores Medium, so the start above is the hidden setting's — `Medium` | yes |
| `/` | Sub emptied in Ghost: the line is left out — `absent` | yes |
| `custom_theme_settings` | Sub emptied in Ghost is held empty — `''` | yes |
| `custom_theme_settings` | a redeploy whose canvas starts at Display keeps the stored Medium — `default 'Display', value 'Medium'` | yes |
| `custom_theme_settings` | and every other value Ghost holds stays — the emptied Sub still empty, never its start again — `accent '#1A2B3C', sub None, unchanged ['accent_colour', 'col` | yes |
| `custom_theme_settings` | a deploy without Sub: Ghost no longer lists it — `['accent_colour', 'color_scheme', 'dark_accent_color', 'dark` | yes |
| `custom_theme_settings` | promoted again and deployed: Sub returns at its start, not the value set before — `Orbit Weekly is a letter about the small web — the sites peo` | yes |

### (h) The three dark built-ins — `inflozo-probe-dark-built-ins`: the pilots with no user setting, compiled Light only and then Light + Dark (Story 7.11)

Two trees, each gated 0/0 on both pinned gscans with an empty quality verdict before anything uploaded, their `default.hbs` byte-identical (no special case): Color scheme starts on Light and on Auto. Each change was made through `PUT /ghost/api/admin/custom_theme_settings/` — Auto, Dark, the Dark accent color `#3366FF`, the Dark logo `https://static.ghost.org/v5.0.0/images/publication-cover.jpg` and Light — with the site's logo set to `https://ghost6.inflozo.com/content/images/2026/10/inflozo-probe-rendition.png` for the run through `PUT /ghost/api/admin/settings/` and restored after. Chromium (the repository's Playwright) read `/` as a visitor's browser does on a light and a dark device.

| Page | Row | Held |
|---|---|---|
| `custom_theme_settings` | CONTROL — the probe lists exactly the three built-ins — `['color_scheme', 'dark_accent_color', 'dark_logo']` | yes |
| `custom_theme_settings` | `color_scheme` declared at its Light only start (Ghost's `default`) and put back to it — `type 'select', value 'Light', default 'Light'` | yes |
| `custom_theme_settings` | `dark_accent_color` declared at its Light only start (Ghost's `default`) and put back to it — `type 'color', value '#E0805A', default '#E0805A'` | yes |
| `custom_theme_settings` | `dark_logo` declared at its Light only start (Ghost's `default`) and put back to it — `type 'image', value None, default None` | yes |
| `/` | CONTROL — / serves this run's theme — `page word found` | yes |
| `/` | Color scheme at its Light only start: <body> carries scheme-light — `['scheme-light']` | yes |
| `/` | Color scheme set to Auto in Ghost: no scheme class — `none` | yes |
| `/` | Color scheme set to Dark in Ghost: <body> carries scheme-dark — `['scheme-dark']` | yes |
| `/ (light device)` | CONTROL — Chromium reads this run's theme — `HTTP 200` | yes |
| `/ (light device)` | CONTROL — the media query reports the emulated device — `False` | yes |
| `/ (light device)` | CONTROL — with the stylesheets off `--accent` reads empty, so the values below are the theme's — `''` | yes |
| `/ (light device)` | pinned Dark: the page resolves dark on either device — the dark ground and the dark accent Ghost seeded — `pins ['scheme-dark'], --bg-page #171511, --accent #E0805A` | yes |
| `/ (dark device)` | CONTROL — Chromium reads this run's theme — `HTTP 200` | yes |
| `/ (dark device)` | CONTROL — the media query reports the emulated device — `True` | yes |
| `/ (dark device)` | CONTROL — with the stylesheets off `--accent` reads empty, so the values below are the theme's — `''` | yes |
| `/ (dark device)` | pinned Dark: the page resolves dark on either device — the dark ground and the dark accent Ghost seeded — `pins ['scheme-dark'], --bg-page #171511, --accent #E0805A` | yes |
| `/` | Dark accent color set in Ghost: the head's settings <style> carries it — `present` | yes |
| `/ (light device)` | pinned Dark: `--accent` is the colour set in Ghost — `#3366FF` | yes |
| `/` | Dark logo set, the site has no logo: no picture carries the stamp and the header draws its wordmark — `dark logo in the head, stamp none, wordmark drawn` | yes |
| `/` | the site has a logo: the header's logo picture carries the stamp — `stamped` | yes |
| `/` | Dark logo set in Ghost: the head's settings <style> carries it as a url() — `present` | yes |
| `/ (light device)` | pinned Dark: the logo picture draws the Dark logo, its own `src` still Ghost's logo — `content url("https://static.ghost.org/v5.0.0/images/publicat` | yes |
| `/ (light device)` | pinned Light: the logo picture draws Ghost's logo — `content` is `normal` — `pins ['scheme-light'], content normal, src https://ghost6.in` | yes |
| `/ (dark device)` | pinned Light: the logo picture draws Ghost's logo — `content` is `normal` — `pins ['scheme-light'], content normal, src https://ghost6.in` | yes |
| `custom_theme_settings` | a Light + Dark deploy (start Auto) keeps the stored Light — `default 'Auto', value 'Light'` | yes |
| `custom_theme_settings` | and keeps the Dark accent color and the Dark logo set in Ghost — `'#3366FF', 'https://static.ghost.org/v5.0.0/images/publicati` | yes |
| `/` | so the redeployed site is still pinned Light — `['scheme-light']` | yes |
| `custom_theme_settings` | CONTROL — the probe's built-ins read back at their starts — `{'color_scheme': 'Light', 'dark_accent_color': '#E0805A', 'd` | yes |
| `settings` | CONTROL — the site's logo read back as it was before the run (no logo read as none in either spelling) — `None (before None)` | yes |

### (i) The locale files — `inflozo-probe-locales`: the pilots compiled in German with two overrides, and three probes made from it (Story 7.12)

Two trees compiled under one name, each gated 0/0 on both pinned gscans with an empty quality verdict before anything uploaded: German (`nav.more = "Mehr", post.reading_time = "{minutes} Min. Lesezeit"`; `en.json` and `de.json` with equal key sets) and Russian (Inter's whole faces beside Fraunces' latin pair, §D.b — gated locally only). Three probes were made from the German tree, never compiled: `valid` adds `<p class="probe-post-only">{{t "post.share"}}</p>` to `post.hbs` with "Teilen" in its `de.json`; `broken_default` puts `Mehr {` on `nav.more`, which A1 #1 prints in `default.hbs`'s header on every page; `broken_post` puts `Teilen {` on `post.share`, which only a post prints. The site's Publication Language was set through `PUT /ghost/api/admin/settings/` and put back.

| Page | Row | Held |
|---|---|---|
| `gscan 4.49.7` | gscan passes `broken_default`'s de.json — it parses JSON and reads no ICU, so only Inflozo's judge refuses the value — `0 error(s) / 0 warning(s)` | yes |
| `gscan 6.4.2` | gscan passes `broken_default`'s de.json — it parses JSON and reads no ICU, so only Inflozo's judge refuses the value — `0 error(s) / 0 warning(s)` | yes |
| `gscan 4.49.7` | gscan passes `broken_post`'s de.json — it parses JSON and reads no ICU, so only Inflozo's judge refuses the value — `0 error(s) / 0 warning(s)` | yes |
| `gscan 6.4.2` | gscan passes `broken_post`'s de.json — it parses JSON and reads no ICU, so only Inflozo's judge refuses the value — `0 error(s) / 0 warning(s)` | yes |
| `/` | CONTROL — this run's theme, under locale de (`<html lang>`) — `HTTP 200, lang 'de'` | yes |
| `/ (locale de)` | A1 #1's More label prints de.json's override — `'Mehr'` | yes |
| `/probe-gated-post/ (locale de)` | the post's reading time prints de.json's override — `HTTP 200, 'Min. Lesezeit' found` | yes |
| `/` | CONTROL — this run's theme, under locale fr (`<html lang>`) — `HTTP 200, lang 'fr'` | yes |
| `/ (locale fr)` | with no fr.json, the More label prints en.json's English — the file fallback — `'More'` | yes |
| `/ (valid)` | CONTROL — the valid twin answers 200 with its More label — `HTTP 200, 'Mehr'` | yes |
| `/probe-gated-post/ (valid)` | CONTROL — the valid twin answers 200 on a post with the planted label — `HTTP 200` | yes |
| `/probe-gated-post/ (valid)` | `'{minutes}' Min. Lesezeit` prints its placeholder filled, the apostrophes kept — as 5.4.3 (parser 2.1.3) and the shim print it locally, so 5.4.3 does not quote it — `"'0' Min. Lesezeit"` | yes |
| `/ (broken_default)` | `Mehr {` on a label default.hbs prints on every page: `/` errors — `HTTP 400 — '400 — [default.hbs] Expected "\'", ",", [0-9], o` | yes |
| `/probe-gated-post/ (broken_default)` | and so does a post — `HTTP 400 — '400 — [default.hbs] Expected "\'", ",", [0-9], o` | yes |
| `/probe-gated-post/ (broken_post)` | `Teilen {` on a label only a post prints: the post errors — `HTTP 400 — '400 — [post.hbs] Expected "\'", ",", [0-9], or a` | yes |
| `/ (broken_post)` | while `/`, which does not print it, answers 200 — "every page that shows it" — `HTTP 200` | yes |
| `settings` | CONTROL — the site's locale read back as it was before the run — `'en' (before 'en')` | yes |

### (j) Designed cards — `inflozo-probe-cards`: the pilots with a designed callout, toggle and gallery (Story 7.13)

One tree, gated 0/0 on both pinned gscans with an empty quality verdict before anything uploaded: `card_assets` `{"exclude": ["callout", "gallery", "toggle"]}`, `cards.css` D12's two widths, then Ghost's own `callout.css` · `gallery.css` · `toggle.css` under one header naming Ghost, then this theme's rules (the record `{"callout": {"emoji": "off"}, "toggle": {"chevron": "left"}, "gallery": {"gutter": "loose"}}`), and `cards.js` Ghost's `gallery.js` · `toggle.js`. Chromium (the repository's Playwright) read `inflozo-style-guide-page` — C.4's article as a Ghost page, a draft, `record-cards.py`'s — through its preview link, which Ghost renders with the active theme's `page.hbs`; then again with every request for the theme's `cards.js` refused.

| Page | Row | Held |
|---|---|---|
| `gscan 4.49.7` | the designed callout, toggle and gallery gate 0/0 — every GS050 rule each restores is answered by its copy in cards.css — `0 error(s) / 0 warning(s)` | yes |
| `gscan 6.4.2` | the designed callout, toggle and gallery gate 0/0 — every GS050 rule each restores is answered by its copy in cards.css — `0 error(s) / 0 warning(s)` | yes |
| `cards.min.css (site theme)` | CONTROL — under the site's own theme, Ghost's bundle carries the callout, the toggle and the gallery — `HTTP 200, 46231 bytes` | yes |
| `cards.min.js (site theme)` | CONTROL — and its script bundle carries the toggle's and the gallery's — `HTTP 200` | yes |
| `/` | CONTROL — this run's theme, by its page word — `HTTP 200` | yes |
| `/` | the head links cards.css before screen.css, both before {{ghost_head}}'s card bundle — `cards.css at 3213, screen.css at 3289, bundle at 7829` | yes |
| `assets/css/cards.css` | served at its {{asset}} address as text/css, byte for byte the compiled cards.css — `HTTP 200, text/css; charset=UTF-8, 5486 bytes` | yes |
| `assets/js/cards.js` | its tag once, defer, and its {{asset}} address answers a JavaScript type with the compiled cards.js — its first real Ghost — `HTTP 200, application/javascript; charset=UTF-8, 1352 bytes` | yes |
| `assets/js/` | CONTROL — a script the theme does not carry answers 404, so the 200 above is cards.js's own — `HTTP 404` | yes |
| `LICENSE-ghost.txt` | Ghost's licence, served at the root as compiled — `HTTP 200` | yes |
| `cards.min.css` | Ghost's own bundle no longer carries the callout, the toggle or the gallery — `HTTP 200, absent: ['callout', 'toggle', 'gallery']` | yes |
| `cards.min.css` | CONTROL — it is still Ghost's bundle: a card not designed (the bookmark) is in it — `43192 bytes, 13 undesigned chunk(s) found` | yes |
| `cards.min.js` | Ghost's own script bundle no longer carries the toggle's or the gallery's — `HTTP 200, 6399 bytes` | yes |
| `cards.min.js` | CONTROL — it is still Ghost's bundle: an undesigned card's script (audio, video) is in it — `audio, video` | yes |
| `inflozo-style-guide-page (preview)` | CONTROL — the preview is this theme's (its cards.css linked) and draws a toggle and a gallery — `HTTP 200, 1 toggle(s), 5 image(s)` | yes |
| `inflozo-style-guide-page (preview)` | the page asked for the theme's cards.js — `/assets/js/cards.js, /public/cards.min.js` | yes |
| `inflozo-style-guide-page (preview)` | the toggle opens: closed as rendered, open with its content shown after a click on its heading — `close -> {'state': 'open', 'height': 22.796875}` | yes |
| `inflozo-style-guide-page (preview)` | the gallery proportions: every image's flex is its own width over its height, as gallery.js sets it — `1.77778 1 0%, 1.45455 1 0%, 1.77778 1 0%, 1.45455 1 0%, 1.77` | yes |
| `inflozo-style-guide-page (preview)` | the callout's emoji is hidden — the designed value's rule in cards.css reached the page — `'none'` | yes |
| `inflozo-style-guide-page (preview)` | the toggle's corner is the pack's `--radius-card`, re-pointed after Ghost's copy (its own 4px), FR-Q7 — `8px (--radius-card 8px)` | yes |
| `inflozo-style-guide-page (preview)` | the gallery's gap is the Loose gutter's — `'2rem'` | yes |
| `inflozo-style-guide-page (preview)` | CONTROL — with the theme's cards.js refused, the toggle stays shut and no image proportions: the rows above are that file's doing — `close -> {'state': 'close', 'height': 0}, flex ['', '', '']` | yes |
| `themes/` | CONTROL — the site's own theme read back as active after the probe was deleted — `'casper' (before 'casper')` | yes |

### (k) A Routes Manager template at its static route — `inflozo-probe-route-template` and its control `inflozo-probe-route-entry` (Story 7.16b)

The pilots with `custom-probe-template.hbs` designed — A22 #1, its heading this run's ROUTE word — compiled with the route naming it, so the template is the ROUTE form (`matrixKey`'s route row): its sections flat, with no `{{#post}}` and no article. The control is the same tree with that one file hand-wrapped in the ENTRY form a membership page compiles to — `{{#post}}` and `POST_ARTICLE` around the same `{{> "sections/custom-probe-template/route-probe-layer90e506bde44493f7"}}`. Both gated 0/0 on both pinned gscans before anything uploaded. T1's own `routes.yaml` gained one line, `/inflozo-probe-template/: custom-probe-template`, spelled as `routesYaml` spells it.

| Page | Row | Held |
|---|---|---|
| `/inflozo-probe-template/` | CONTROL — the address is free before the upload (404) — `HTTP 404` | yes |
| `settings/routes/yaml/` | T1's own file with one line added ("/inflozo-probe-template/: custom-probe-template") uploads — `180` | yes |
| `/inflozo-probe-template/` | answers 200 under the route tree — `HTTP 200` | yes |
| `/inflozo-probe-template/` | F1 — the flat template draws A22 #1 with this run's ROUTE word at the route's root — `Route90e506bde44493f7` | yes |
| `/inflozo-probe-template/` | no `{{` or `}}` reaches the page — `clean` | yes |
| `/inflozo-probe-template/` | CONTROL — the entry-form tree is active and the address still answers 200 with the site header drawn — `HTTP 200` | yes |
| `/inflozo-probe-template/` | CONTROL — in the entry form `{{#post}}` prints NOTHING at the route's root: no A22 #1, no ROUTE word, no article — `none drawn` | yes |
| `settings/routes/yaml/` | T1's own routes.yaml restored and read back byte for byte — `130 bytes` | yes |
| `/inflozo-probe-template/` | after the restore the address is free again (404) — T1 routes as it did — `HTTP 404` | yes |

### (l) A collection's and a channel's templates, listed — `inflozo-probe-list-template` (Story 7.16c)

The pilots with `custom-probe-list.hbs` holding A17 #1 (unflagged — the rule designated it) on the collection `/inflozo-probe-list/` (Primary tag `craft`, which 6 of T1's 33 published posts carry, `limit: 1`), `custom-probe-bare.hbs` holding A22 #1 alone on the channel `/probe-channel/` (`published_at:>now-464d`, `limit: 1`), and `tag.hbs` with its one feed hidden; `lists` was `{"custom-probe-list.hbs": ["inflozo-probe-list"], "custom-probe-bare.hbs": ["probe-channel"]}`, as `listsOf` gives it. Gated 0/0 on both pinned gscans before anything uploaded, its guard `{{#is "tag, author, probe-channel"}}`. The file T1 was given is `routesYaml`'s own:

```yaml
collections:
  /inflozo-probe-list/:
    permalink: /inflozo-probe-list/{slug}/
    template: custom-probe-list
    filter: "primary_tag:'craft'"
    limit: 1
  /:
    permalink: /{slug}/
    template: index
    filter: "primary_tag:-'craft'"

routes:
  /probe-channel/:
    controller: channel
    template: custom-probe-bare
    filter: "published_at:>now-464d"
    limit: 1

taxonomies:
  tag: /tag/{slug}/
  author: /author/{slug}/
```

| Page | Row | Held |
|---|---|---|
| `/inflozo-probe-list/` | CONTROL — the address is free before the upload (404) — `HTTP 404` | yes |
| `/probe-channel/` | CONTROL — the address is free before the upload (404) — `HTTP 404` | yes |
| `content API posts/` | the index filter `primary_tag:-'craft'` lists exactly the 26 posts whose primary tag exists and is not `craft` (SQL), 1 with no primary left out — `26 listed, 0 differ` | yes |
| `content API posts/` | the channel's window (now-464d) lists exactly the posts published since, two or more (its page 2 exists) — `33 of 33` | yes |
| `content API posts/` | CONTROL — a malformed filter (an unclosed quote) answers 400, so a 200 above is the filter read — `HTTP 400` | yes |
| `/` | CONTROL — under T1's own routing Home lists a post whose Primary tag is `craft` — `against-the-redesign, on-typography-and-restraint` | yes |
| `settings/routes/yaml/` | routesYaml's file for the probe routing uploads — `436 bytes` | yes |
| `/inflozo-probe-list/` | F5 — the collection lists exactly its own `limit: 1` — `HTTP 200, 1 card(s)` | yes |
| `/inflozo-probe-list/` | F3/F4 — the one post it lists has `craft` as its Primary tag — `on-typography-and-restraint` | yes |
| `/inflozo-probe-list/` | page 1 carries no noindex — `none` | yes |
| `/inflozo-probe-list/page/2/` | the collection has a page 2, this theme's, with its next post — `HTTP 200` | yes |
| `/inflozo-probe-list/page/2/` | CONTROL — a listed template WITH a feed adds no context to the guard: no noindex on its page 2 — `none` | yes |
| `/` | FR-H3 — Home lists none of the posts the collection owns (its index filter `primary_tag:-'craft'`) — `8 card(s)` | yes |
| `/probe-channel/` | the channel draws its feed-less template, and page 1 carries no noindex — `HTTP 200` | yes |
| `/probe-channel/page/2/` | F1/F2 — the channel's page 2 carries noindex: the comma form `{{#is "tag, author, probe-channel"}}` names its own context — `HTTP 200` | yes |
| `/tag/craft/` | the feed-less Tag page 1 carries no noindex — `HTTP 200` | yes |
| `/tag/craft/page/2/` | the feed-less Tag page 2 carries noindex in the same guard — `HTTP 200` | yes |
| `/ and /inflozo-probe-list/` | DW-364 — the post with no primary tag (`probe-gated-post`, 0 tag(s)) is on none of Home's 4 page(s) nor the collection's 6 — `26 card(s) on Home` | yes |
| `/probe-gated-post/` | DW-364 — its own address still answers, this theme's: the index OWNS it in memory — `HTTP 200` | yes |
| `settings/routes/yaml/` | T1's own routes.yaml restored and read back byte for byte — `130 bytes` | yes |
| `/inflozo-probe-list/` | after the restore the address is free again (404) — T1 routes as it did — `HTTP 404` | yes |
| `/probe-channel/` | after the restore the address is free again (404) — T1 routes as it did — `HTTP 404` | yes |

### What it means

- **A collection's or a channel's template is a list page, and Ghost fills it as the canvas does.** The collection listed exactly its own `limit:` of the posts whose Primary tag it names, Home listed none of them under the index collection's inverse filter, and each had a page 2 that renders the same file. Ghost reads one filter two ways: a page LISTS by SQL, where `primary_tag:-x` means a primary tag that exists and is not x, and a router OWNS by in-memory NQL, where it also holds on a post with none — so a post with no primary tag is on no page at all once a collection filters by Primary tag, though its own address answers (DW-364, the canvas cuts the same way). A feed-less template's page 2 — the channel's — and a feed-less Tag page's carried `noindex` from ONE guard naming both contexts in a comma list, while the collection's, which has a feed, carried none: Ghost names a collection's or channel's page by its path without slashes, and `{{#is}}` reads the list as OR (F1, F2). The Content API answered the emitted index and relative-date filters with the posts they mean, and refused a malformed one.
- **A Routes Manager template is the route form, and Ghost draws it there.** A static route with no `data:` hands its template a root with no `post`, so a section inside `{{#post}}` printed nothing at the route's address — the control — while the same section written flat drew at its root. The editor offers such a canvas only what a flat root can show (`@site`, `@config` and a get's rows), and the compiler writes it flat whether or not a route names it, so adding or removing a route later never strands a section (DW-126, F1).
- **A designed card is the theme's, and only it.** Excluding the callout, the toggle and the gallery took them out of the stylesheet and the script bundle Ghost injects, while the cards no one designed stayed in both; the theme's `cards.css` and `cards.js` were served as compiled at their `{{asset}}` addresses, and on a real page the toggle opened, the gallery proportioned and the designed values took effect — the toggle's corner the pack's — from the theme's own files, since refusing `cards.js` alone stopped both. `cards.css` is linked before `screen.css`, both before `{{ghost_head}}`'s bundle, so the theme's own rules come after Ghost's copy and a section's after both (AD-18). Both pinned gscans pass the tree: each rule an excluded card restores is answered by Ghost's own copy, and the names Ghost's CSS lacks by the theme's own lines.
- **A theme speaks its project's language, under Ghost's own setting.** With the Publication Language `de`, Ghost read `locales/de.json` and printed the overrides; with `fr`, which no file names, it printed `en.json`'s English — a file is read only by its exact name, and `en.json` is the fallback, so every theme ships it. A label Ghost's intl-messageformat 5.4.3 cannot parse errored exactly the pages that print it (the statuses are in the table), and both pinned gscans passed the file that carried it: Inflozo's own judge, `overrideRefusal`, at entry and again at compile, is what keeps such a value off a site (FR-Q8).
- **Every theme carries the three dark built-ins, and each works the moment it is changed in Ghost.** A Light only site with Color scheme at its start was pinned Light; Color scheme set to Auto wrote no class and set to Dark pinned the page dark on a light device and a dark one alike; the Dark accent color reached the head and `--accent` in dark; and the Dark logo replaced Ghost's logo in dark while the picture drew Ghost's own in light — each on the next load, with no redeploy. Deployed again as Light + Dark, the site kept every value Ghost stored, so it stayed pinned Light (Question 2, which Story 7.18's Pre-flight says).
- **A promoted setting reaches Ghost's own Design panel and the page reads it.** Every key Inflozo declared was listed at the start the canvas holds; a switch, a choice, two texts, the accent and a picture each changed in Ghost and the page followed; a choice its condition hides drew its start while Ghost still stored the other value; and a text emptied in Ghost left the page. A redeploy with a new start kept every stored value, and a deploy that left a key out made Ghost forget it — promoted again, it came back at its start (Questions 1 and 2, as ruled).
- **The quality gate reads a theme as Ghost renders it.** On the five pages read, axe-core found nothing the gate's empty verdict did not already say, and every page's heading levels were one of the gate's alternatives for its template. With a heading skip and a nameless link planted, axe-core on Ghost's own page and the gate on the files named exactly those two.
- **Ghost's own themes pass gscan and fail this gate.** Casper and Source score 0/0 on their own Ghost's checker, and each fails at least one quality rule — every finding shown at its line in their source. That is the gap FR-J17 exists for: gscan certifies a Ghost theme, not a good one.
- **A customer's words never trip Ghost's checker, and visitors read them as typed.** The four words gscan counts as errors with no brace at all were typed into A4 #13's eyebrow and `currency_symbol` into every layer name; the templates carried each with one character as its HTML code, the gate found nothing on either checker, and `/` read the eyebrow back exactly as typed.
- **Ghost 6's own checker answers as the gate says.** On the same files, the errors on T1's theme record — or, for the fatal probe, in its 422 `ThemeValidationError` — carried the codes and `fatal` flags `runGscan` gave; a fatal result refused the theme and left nothing installed, while non-fatal errors installed it. T1 returned no warnings, as Ghost empties them in production, so the page switch the gate warns on is never Ghost's to show. The cascade probe reported every `package.json` rule broken on T1, and the gate said it as one sentence naming `probe_setting`.
- **Each post's page sits in Ghost's article.** The gated post, signed out, and the newest public post (`/on-typography-and-restraint/`) each carried one `<article>` around the page's sections, with the header outside, and its class was Ghost's `post_class` exactly as computed from the Content API's record — ending ` post-access-…` on the gated post (`post no-image post-access-paid`) and with nothing after it on the public one. So a site owner's own CSS can style a members-only, featured or tagged post. Nothing in Ghost styles these classes itself.
- **Ghost's helpers sit where Ghost expects them.** Every page's `<body>` carried Ghost's template class and never the bare `post`, and every `<head>` carried Ghost's generator meta and Portal's script once each — `{{ghost_head}}`'s, since the theme writes neither.
- **Every `data-portal` on `/` opens a real Portal page** (3 read, each matching `PORTAL_PAGE`).
- **Pictures are offered as WebP.** The rendition every `srcset` candidate asks for was served at its own path as `image/webp`, while a width no theme declares was redirected to the original; `src` keeps the picture's own format.
- **Labels go through `{{t}}`, and `en.json` answers them.** A1 #1's More label printed the English from the shipped `en.json`, where §75 printed `nav.more`. No visitor sees this yet: nothing deploys before Story 7.18.
- **The theme's script reaches the page as built.** `/`'s head carried `main.js`'s tag once, `defer`, in the form `{{asset}}` resolves to, and its address answered with a JavaScript type and the compiled bytes — so `core` loads on every page without holding it up.
- **The theme carries its own fonts, and Ghost serves them as built.** Each font address in the page's own `<style>` answered `font/woff2` with the bytes `pool.json` records, and each preload `href` was, verbatim, one face's `src` — one `{{asset}}` address, so the preload is the fetch. No visitor's browser asks a font host.
- **The licences travel with the fonts**, served at the root as compiled.
- **`screen.css` is served as compiled**, byte for byte: AD-18's two Ghost font variables (so a font picked in Ghost Admin wins, and GS051 is answered with no scaffold), the canvas's base, and A4 #13's dark rules on the hook its root carries — the key the editor hashes for Home's page 1.
- **Every standard template ships.** An untouched Tag page compiled from its Synthesis Default and rendered its feed; a designed Tag page 2 rendered its own design inside `{{#is "paged"}}` while page 1 kept the default; an Author page whose one feed is hidden rendered its layout alone.
- **FR-H2's guard is Ghost's to read.** The author's page 2 carried `noindex` in its `<head>` and its page 1 did not; the tag's page 2, which has a feed, carried none. Ghost's own canonical on that page 2 is the page's own URL, so a theme canonical "to page 1" would have been a second, contradicting one.
- **`<main id="site-main">` wraps the page alone**, once on every page, with the header outside it — Story 9.1's skip link lands there.
- **A missing `error.hbs` is Ghost's own error page**, served with a 404 and none of the theme's styles (Question 1, until Epic 10 brings an error design).
- **The paywall partial wins whenever a template invokes any partial**, with no explicit `{{> "content-cta"}}`; with no partial invoked, Ghost's own call to action shows. §15b's library rule is corrected (its dated note).
- **Stories 7.1's and 7.2's rows still hold** on the larger tree: user text inert, comments shipped to no visitor, `package.json` read whole, and its `cards.min.css` hash equals the site theme's, whose `card_assets` is `true`.
- **What this does NOT say.** The scaffold is Story 10.79's, nothing here deployed through Inflozo's own path (Story 7.18), no paywall was compiled (no paywall design exists until Story 10.107), and Ghost 5's half is DW-326's, at Story 15.7 (R-238: T3 retired) — Ghost 5's prefix glob, which makes `header` drop `header_v2` too, is read in source, and a Ghost 5 site with all four scripted cards designed linking a `cards.min.js` it never wrote is recorded for that pass. The cards were read on a draft page's preview through the stand-in `page.hbs`: no pilot prints a post's body before A25. What `main.js` does in a browser is `core.test.mjs`'s and §42's, not a page read here. Ghost's post labels sit on each post's own page only, never on a card in a list (Story 7.6's Question 1, ruled option 1), so no list was read for them; gscan's deprecation rules are the local gate's, not a page read. Two shapes the compiler writes were not rendered here (Story 7.3's review, 2026-10-08): the compiled `page.hbs` (the stand-in was uploaded; Story 10.79's run renders the compiler's own), and the `index` context — §84's guard carries `tag`, `author` and a channel's context, rendered on their page 2s, while `index` rests on `helpers/is.js` read in source (Home's page 2 has a feed here). Ghost 5 names a collection's context by the same rule (`CollectionRouter.js`), read in source, not rendered (DW-326). Story 7.4's dark rule was read as served, never drawn: which mode a visitor sees is the token block's, held in Chromium by the keyboard gate (`mode.spec.mjs`), and the strip's soundness is CI's (`cssFailures`), not a page read.

## 85. Inflozo's own routes step on T1 — a probe `routes.yaml` uploaded through the product's `adminRequest` with the staff token, read back byte for byte and live at once; a file Ghost already holds posting nothing; Ghost's default put back over Inflozo's own file; the integration key refused 403 `NoPermissionError` (read `role`) and an unknown staff token 401 (read `revoked`), neither writing; and T1's own file restored byte for byte · T1 · 2026-10-18

**Command.** `node tools/probe/record-routes.mjs --upload` — 3 stored `POST settings/routes/yaml/` to T1 with the staff token (the probe file, Ghost's default, and T1's own file restored in a `finally` that encloses every write and read back) and 2 that Ghost refused and stored nothing for (step 5's controls), and nothing else: no post, tag, theme, member or setting. Ghost 6 keeps a dated copy of the file each stored upload replaces (`routes-YYYY-MM-DD-HH-mm-ss.yaml` in `content/settings`, 6.58.0's `adapters/route-settings/FileStore.js:106-117`, F5), named to the second, so the uploads were spaced two seconds apart and the run leaves 3 such copies on T1's disk.

**Ghost.** T1 `ghost6.inflozo.com` (`site/` version 6.58), active theme `casper`; T1's own `routes.yaml` was F4's file (Ghost's default) before the run; the tag `craft` (9 published posts); the template `custom-inflozo-probe-up.hbs` is in no theme, so the probe collection renders with Ghost's fallback `index`. Every Admin call is `adminRequest`'s (`apps/web/server/ghost-admin/admin-rule.ts`), sent as built; every decision is `routesToOffer`'s or `routesAnswer`'s (`apps/web/lib/routes-upload.ts`); the upload body is `offerRoutes`' (`apps/web/server/routes-upload.ts`).

**The controls, each of which voids the run:** `GHOST_DEFAULT_ROUTES` is both tarballs' `default-routes.yaml` byte for byte with F4's sha; the probe file and Ghost's default read back as meant through Ghost 6.58.0's and 5.130.6's own parsers before any write; `/inflozo-probe-up/` answers 404 before the upload; the probe POSTed again signed with `GHOST6_ADMIN_API_KEY` answers 403 `NoPermissionError` (§39's shape; 6.58.0's `web/api/endpoints/admin/middleware.js:50-94` allows an integration token `settings` for GET only, before the upload is read, `routes.js:90-95`) and signed with a well-formed staff token T1 does not know (random hex) answers 401; and a read-back after both is byte-identical to what the default's upload left — neither wrote.

**The probe file** (`routesYaml`, never hand-written):

```yaml
collections:
  /inflozo-probe-up/:
    permalink: /inflozo-probe-up/{slug}/
    template: custom-inflozo-probe-up
    filter: "tag:'craft'"
  /:
    permalink: /{slug}/
    template: index
    filter: "tag:-'craft'"

routes:

taxonomies:
  tag: /tag/{slug}/
  author: /author/{slug}/
```

### T1 `ghost6.inflozo.com` (6.58) — and the two files through both majors' parsers first (the local half's fixture rows are §82's)

| Step | Row | Got | Held |
|---|---|---|---|
| GHOST_DEFAULT_ROUTES | byte-identical to both tarballs' default-routes.yaml, sha256 F4's | `130 bytes, sha256 b2d675260a6071be…` | yes |
| 1 GET settings/routes/yaml/ | T1's own routes.yaml read with the staff token through adminRequest, saved before any write | `130 bytes, sha256 b2d675260a6071be… → /tmp/inflozo-routes-ln2J4Q/original-routes.yaml` | yes |
| 1 GET settings/routes/yaml/ | RECORDED — is it F4's file? It is put back whatever it holds | `yes: F4's bytes` | yes |
| 1 themes/ | the active theme carries no custom-inflozo-probe-up.hbs, so the probe collection renders with Ghost's fallback index | `casper — custom templates: none` | yes |
| 1 tags/ · posts/ | the busiest public tag with a published post | `craft (9 published)` | yes |
| 1 /inflozo-probe-up/ | CONTROL — the segment is free before any write | `HTTP 404` | yes |
| 2 routesToOffer | the project's file equal to T1's live file: unchanged, and no POST is made | `unchanged, 0 POSTs` | yes |
| [6.58.0] the probe file | accepted, and read back as meant | `order /inflozo-probe-up/ / · filters 2 · limits [] · routes 0` | yes |
| [6.58.0] Ghost's default (GHOST_DEFAULT_ROUTES) | accepted, and read back as meant | `order / · filters 0 · limits [] · routes 0` | yes |
| [5.130.6] the probe file | accepted, and read back as meant | `order /inflozo-probe-up/ / · filters 2 · limits [] · routes 0` | yes |
| [5.130.6] Ghost's default (GHOST_DEFAULT_ROUTES) | accepted, and read back as meant | `order / · filters 0 · limits [] · routes 0` | yes |
| 3 routesToOffer | the probe over T1's own file: offer, the probe's own bytes | `offer` | yes |
| 3 POST settings/routes/yaml/ | the probe uploads with the staff token; routesAnswer reads ok | `HTTP 200 → {"ok":true}` | yes |
| 3 GET settings/routes/yaml/ | read back with the same token: the probe, byte for byte (F2: stored as sent) | `284 bytes, sha256 1ca59f5d3e87c3dd… (probe 1ca59f5d3e87c3dd…)` | yes |
| 3 /inflozo-probe-up/ | the probe collection answers 200 (F2: live at once) | `HTTP 200 after 1 s` | yes |
| 4 routesToOffer | the project at Ghost's default over the file Inflozo offered: offer GHOST_DEFAULT_ROUTES, exactly | `offer` | yes |
| 4 POST settings/routes/yaml/ | Ghost's default uploads with the staff token; routesAnswer reads ok | `HTTP 200 → {"ok":true}` | yes |
| 4 GET settings/routes/yaml/ | read back: F4's bytes | `130 bytes, sha256 b2d675260a6071be…` | yes |
| 4 /inflozo-probe-up/ | the probe address answers 404 again | `HTTP 404 after 0 s` | yes |
| 5 POST settings/routes/yaml/ (GHOST6_ADMIN_API_KEY) | CONTROL — the integration key: 403 NoPermissionError (§39's shape), read as role | `HTTP 403 NoPermissionError → {"fallback":"role"}` | yes |
| 5 POST settings/routes/yaml/ (unknown staff token) | CONTROL — a well-formed staff token T1 does not know: 401, read as revoked | `HTTP 401 UnauthorizedError → {"fallback":"revoked"}` | yes |
| 5 GET settings/routes/yaml/ | CONTROL — neither wrote: the read-back is what step 4 left, byte for byte | `130 bytes, sha256 b2d675260a6071be…` | yes |
| 6 POST + GET settings/routes/yaml/ | T1's own routes.yaml restored with the staff token and read back byte for byte | `HTTP 200; 130 bytes, sha256 b2d675260a6071be… (saved b2d675260a6071be…)` | yes |

- **The routes step holds on a real Ghost.** A file Ghost already holds is not posted (no dated copy, no write); an upload is stored as sent and live at once; Ghost's default goes back over a file Inflozo put there; the two refusals read as B16's `role` and `revoked`.
- **What this does NOT say.** Ghost 5 on a server is DW-326's, at Story 15.7 (R-238: T3 retired) — its half here is its own parser, read locally. The 403 for an Editor's staff token is read in source only (F3); this run's 403 is the integration key's. Story 7.18 proves the theme upload and Ship it's call of `offerRoutes`; this run used the step's pure rule and its request builder, not `offerRoutes` or the chokepoint's `call` (its database, Vault and audit rows), which `routes-upload.test.ts` runs over a fake.

## 86. The deploy's theme upload on T1 — the pilot theme zipped by Inflozo's own writer, uploaded and activated with the ADMIN key through `adminRequest` (DW-51's theme half), two concurrent uploads and a planted fatal theme read by `uploadAnswer`, R-260's index filter listing every post with no primary tag on Ghost's own SQL and on Home, and casper and T1's routes.yaml restored · T1 · 2026-10-18

**Command.** `node --experimental-strip-types tools/probe/record-deploy.mjs --t1` — uploads of `inflozo-probe-deploy.zip` (one, then two at once) and `inflozo-probe-deploy-fatal.zip` (refused), one activation, every one with the Admin key; then, with the staff token, `casper` re-activated and both probe themes deleted in a `finally`, read back; then, with the staff token, the emitted `routes.yaml` and its control uploaded and T1's own file put back in a `finally`, read back byte for byte. No post, tag or other setting written.

**Ghost.** T1 `ghost6.inflozo.com`; the theme active before the run `casper`; the collection's tag `craft`; the posts with no public primary tag `probe-gated-post`.

**The controls, each of which voids the run:** the planted theme is blocked by both pinned gscans locally (`GS005-TPL-ERR`, fatal) and refused by Ghost with a 422; each zip is the same bytes twice; the OLD index filter lists none of the posts the NEW one must list.

| Step | Row | Got | Held |
|---|---|---|---|
| zip · pilot | zipped twice (the second from the files in reverse order): the same bytes (AD-14) | `321354 bytes, sha256 38ac41e2fe6399fc…` | yes |
| zip · planted | zipped twice (the second from the files in reverse order): the same bytes (AD-14) | `321541 bytes, sha256 d5a8119c899ace9a…` | yes |
| gscan 4.49.7 · pilot | the pilot theme scores 0 errors at v5 | `0 errors · 0 warnings` | yes |
| gscan 4.49.7 · planted | the planted theme is BLOCKED at v5, on GS005-TPL-ERR (the control) | `GS005-TPL-ERR, GS120-NO-UNKNOWN-GLOBALS` | yes |
| gscan 6.4.2 · pilot | the pilot theme scores 0 errors at v6 | `0 errors · 0 warnings` | yes |
| gscan 6.4.2 · planted | the planted theme is BLOCKED at v6, on GS005-TPL-ERR (the control) | `GS005-TPL-ERR, GS120-NO-UNKNOWN-GLOBALS` | yes |
| quality gate · pilot | the pilot theme is not blocked | `0 errors · 0 warnings` | yes |
| 1 POST themes/upload/ [admin key] | the pilot theme accepted with the Admin key; the request carried no Content-Type of Inflozo's own | `HTTP 200; themes[0].name inflozo-probe-deploy` | yes |
| 1 POST themes/upload/ — themes[0].active | R-264 (b)'s control: an upload under an inactive name answers active false, read by uploadAnswer as not live | `active false` | yes |
| 1 PUT themes/inflozo-probe-deploy/activate/ [admin key] | activated with the Admin key, read by activateAnswer as live; its body recorded (F3) | `{"status":200,"keys":["themes"],"theme":{"name":"inflozo-probe-deploy","active":true,"errors":0,"warnings":0}}` | yes |
| 1 GET / | the home page is the pilot theme: it carries the run's page word | `HTTP 200` | yes |
| 1 GET themes/ [staff] | the probe is installed and active | `inflozo-probe-deploy (active)` | yes |
| 1b POST themes/upload/ (the active name) — themes[0].active | R-264 (b): an upload under the active theme's name answers active true, read by uploadAnswer as live, with no PUT | `HTTP 200; active true` | yes |
| 1b GET themes/ [staff] | the probe is still the active theme, with no activation sent | `inflozo-probe-deploy` | yes |
| 2 POST themes/upload/ ×2 at once | each answer reads as accepted or as deploy_running (§25f's EEXIST 500) — never Ghost's text | `200→ok · 200→ok` | yes |
| 3 POST themes/upload/ (planted) | Ghost's 422 ThemeValidationError, read as ghost_theme_refused with Ghost's message as detail | `HTTP 422 ThemeValidationError; ghost_theme_refused; detail Theme "inflozo-probe-deploy-fatal" is not compatible or contains errors.` | yes |
| 4 GET content/posts/?filter=<new index filter> | R-260: Home's filter lists every post with no public primary tag (1) | `primary_tag:-'craft',(tags.visibility:-'public'+posts_tags.sort_order:0) → 27 posts` | yes |
| 4 GET content/posts/?filter=<old index filter> | the control: the old filter lists none of them (DW-364) | `primary_tag:-'craft' → 26 posts` | yes |
| 4 the collection's own post | a post whose primary tag is the collection's is listed by neither index filter | `on-typography-and-restraint` | yes |
| 4 GET /probe-gated-post/ | its own address answers (ownership unchanged) | `HTTP 200` | yes |
| 5 PUT themes/casper/activate/ + DELETE + GET themes/ [staff] | casper active again and no probe theme installed, read back | `HTTP 200; active casper; probes none` | yes |
| 6 GET settings/routes/yaml/ [staff] | T1's own routes.yaml read and saved before any write | `130 bytes, sha256 b2d675260a6071be… → /tmp/record-deploy-nVduJg/original-routes.yaml` | yes |
| 6 routesYaml | the emitted file carries R-260's index filter once; the control differs from it in that one line | `filter: "primary_tag:-'craft',(tags.visibility:-'public'+posts_tags.sort_order:0)"` | yes |
| 6 POST settings/routes/yaml/ [staff] | the emitted file uploads | `HTTP 200` | yes |
| 6 GET / … /page/N/ | R-260 ON HOME: every post with no public primary tag is linked from a page of / (/probe-gated-post/) | `1 of 1 linked; 38 paths over Home's pages` | yes |
| 6 POST settings/routes/yaml/ [staff] (control) | the control file (Story 7.16a's index filter) uploads | `HTTP 200` | yes |
| 6 GET / … /page/N/ (control) | the CONTROL: under the old filter no such post is linked from any page of / (DW-364) | `0 of 1 still linked` | yes |
| 6 GET /probe-gated-post/ (control) | its own address still answers — owned, listed nowhere | `HTTP 200` | yes |
| 6 POST + GET settings/routes/yaml/ [staff] | T1's own routes.yaml restored and read back byte for byte | `HTTP 200; 130 bytes, sha256 b2d675260a6071be… (saved b2d675260a6071be…)` | yes |

- **The Admin key uploads and activates a theme** (F4, until now a source reading of `tokenPermissionCheck`), through the product's request builder: a `FormData` body under `file`, the zip named by the theme, no Content-Type of Inflozo's own. The activation answered `{"status":200,"keys":["themes"],"theme":{"name":"inflozo-probe-deploy","active":true,"errors":0,"warnings":0}}`.
- **Two uploads of one name at once** answered 200→ok and 200→ok.
- **An upload under the ACTIVE theme's name goes live at once, and says so** (R-264 b, VERIFY-AT-BUILD 74): `themes[0].active` was true for the re-upload of the live probe, against false for the first upload under an inactive name (the control) — which is why Deploy only is greyed while the project's theme is the live one, and why Ship it reads the answer before any activation.
- **What this does NOT say.** Ghost 5 on a server is DW-326's, at Story 15.7 (R-238). The product's `call()` (its database, Vault and audit rows) and the deploy route are the deployed walk's (step 113); Ghost(Pro)'s plan refusal is read in source only (F7, VERIFY 1–3). R-260 is executed twice: through the Content API's `posts.browse` (Ghost's SQL alone, leg 4) and on Home under the uploaded routing (leg 6), each behind the old filter as its control.

## 87. The edit lock's page id — a closing page's leave matches its own page in either order, executed in Postgres; the lock walk's in-flight close · 2026-10-20

**Why.** DW-307 (Story 7.18c): §65's `leave` matched only the beat a going page had last HEARD, so a beat still in flight
as the page went moved `heartbeat_at` past it, the leave matched nothing, and the other window waited for the row to go
stale (~60 s) — R-228's ceiling; in the reverse order the leave landed and the late beat revived the row. Now every write
that holds the row names its page (`page_id`, the browser's own random id per page load, again on a back-forward restore)
and a leave marks that page gone (`page_left`):

```
beat/acquire(X):  set heartbeat_at = now, page_id = X, page_left = false
                  where holder = S and (page_left = false or page_id <> X)
leave(P):         set heartbeat_at = leaveStamp(now), page_left = true
                  where holder = S and page_id = P and page_left = false and heartbeat_at > leaveStamp(now)
```

**(a) Executed in Postgres** — the RLS gate's 7.18c block (`supabase/tests/rls.sql`, byte-identical to `RLS-TEST.sql`),
the tenant's own session on its own lock (`edit_locks` has no service-role grant), `now() - 50 s` as the leave's stamp
(`STALE_MS - LEAVE_GRACE_MS`), each statement's `row_count` asserted. `bash supabase/tests/run-rls-gate.sh`, exit 0, no
SCHEMA DRIFT (2026-10-20, the Dev phase's run):

    NOTICE:  PASS (7.18c): edit_locks.page_id and page_left are typed, defaulted, commented and granted as DW-307 needs
    NOTICE:  PASS (7.18c): page_left is not settable at INSERT (42501)
    NOTICE:  PASS (7.18c): control — HEAD's heard-beat leave after P's in-flight beat changes 0 rows (DW-307 reproduced)
    NOTICE:  PASS (7.18c): P's beat then P's leave — the leave changes 1 row, backdated with page_left
    NOTICE:  PASS (7.18c): P's leave then P's beat — the beat changes 0 rows and the row stays backdated
    NOTICE:  PASS (7.18c): P's leave then Q's beat — 1 row, page_id Q and page_left false
    NOTICE:  PASS (7.18c): Q's beat then P's leave — the leave changes 0 rows
    NOTICE:  PASS (7.18c): a leave over a row already older than the stamp changes 0 rows
    NOTICE:  PASS (7.18c): neither statement reaches another tenant's lock
    NOTICE:  PASS (7.18c): the other tenant's lock is as its own session wrote it

The control is the third line: §65's heard-beat leave, replayed after P's in-flight beat on the same fixture, changes 0
rows — DW-307 reproduced, so the fixture is real. With the migration withheld (a scratch copy of `supabase/` without
`20261021120000_edit_lock_page.sql`, `INFLOZO_ARCH_DIR` at the prior `SCHEMA.sql`) the gate exits 3 at the block's first
check, 7.18b's block passing first (the Schema phase, 2026-10-20). `lock.test.ts` holds that the route sends exactly these
two statements (read from its source, each filter in place), and `tab-session.test.ts` that the page id is one UUID per
load, a new one after a back-forward restore.

**(b) The lock walk's stop** (`tools/probe/run-verify-lock.cjs`, DW-307, after DW-244's, both sessions put back in the
editor first): the holder's beat reaches the server (`route.fetch()`) and its answer is held, then the page's own `pagehide`
leave is sent and answered and the tab goes; the other session, polling on its own, must hold within the grace and one poll
(`LEAVE_GRACE_MS + HEARTBEAT_MS`). Its control was meant to be the same stop against production BEFORE the Dev push, where the
wait is ~60 s. Three runs against `app.inflozo.com` (deployment `dpl_gaHZftLS3r4r417RpN2f1yB8LuCQ`, the Schema head
`28ce5f6e`, still HEAD's lock code; the owner's in-session go for at most three) produced NO result for it — each void, and
said so:

    run 1  DW-307 control FAIL — {"beatLanded":"unsent", …, "leaveStatus":null}; 18324 ms (the beat never reached the
           server — Playwright journeys were running on the same machine; DW-244 after it failed its own control too)
    run 2  DW-307 control PASS — {"beatLanded":200,"fetchMs":605,"fetchError":null, …,"leaveStatus":200}; 108659 ms, the row
           still the gone tab's — VOID: the stop had been moved after DW-244, whose going tab stays on Projects, so the
           other session was not in the editor to poll (fixed: both sessions are put back in the editor first)
    run 3  died at Hand over ("B gains the lock" FAIL, then a 30 s click timeout on a disabled Layers button) before
           the stop — the walk's early stops, on HEAD's code, also failed in run 2 (the beat's count, the second opener)
           and passed in run 1: flaky beside this story, recorded for the Review

So the bug is shown by (a)'s control alone: §65's heard-beat leave, after the in-flight beat, changes 0 rows in Postgres.
The walk's stop runs at the Review, after the Dev deploy, where it must hold within the grace and one poll.

**What this does NOT say.** PostgREST's spelling of the beat's `or` filter (`page_left.is.false,page_id.neq.<page>`) is
executed only by the walk on the real stack (DW-240 (a) and (b) and the DW-307 stop); the gate runs the SQL it stands for.

**(c) The Review (2026-10-20, the main session, on the owner's in-session go for up to three runs of each walk).**
The Dev's control — the same stop BEFORE the Dev push — could never run once Dev deployed, so the stop now carries its own,
in the same run: the same stop with the leave's page taken out (the route's 400, a leave that can match nothing), where
the other session must NOT hold within the grace and one poll, only once the row has gone stale on its own. Between the
real stop's leave and the tab going, the going page beats once more from the page that left — the REFUSING half of the
`or`, which nothing else reaches. Against `app.inflozo.com` at the Dev head `d8bf78bd` (`dpl_AAPUStVpTGZoVoiDbWT3ETBB8qM8`),
from a detached worktree at that commit, the stop as a `tools/probe-debug/` copy of the patched walk:

    run 1  (the Dev's stop, unpatched) 2 FAIL, 90 PASS — DW-307: 31424 ms, over the bound (25000 + 3000); the walk then
           recorded neither the leave's `won` nor the reader's answers, so the cause is not known. Also "…and B,
           unanswered, reads the ruled sentence with the ROW's count" (an early stop, DW-382)
    run 2  (patched, a wrong control criterion) — the real stop PASS: the leave answered 200 won:true at ageMs 50083, the
           late beat from the page that left left the row at 50767 ms (not revived), the other session held at 14892 ms;
           the control showed the bug (not held at the bound; held at 50412 ms) but its check asked "waited > 55 s" from
           the leave's ANSWER, which in the control arrives ~10 s after the held beat landed — fixed to the row's age at
           the gain. DW-240 (a)'s control not met (the going page's leave never landed, inGap ageMs 9284: DW-382), and
           a HARNESS ERROR at R-214's `goto` after the stop
    run 3  0 FAIL, 95 PASS — control: leave 400 (answered in 10003 ms), not held at the bound, held at 51055 ms with the
           row 60211 ms old (stale on its own); the real stop: beat landed 655 ms before the tab went, leave 200 won:true
           at ageMs 50064 (563 ms), the late beat from the page that left 200 at ageMs 50638 (nothing revived), the other
           session holding at 11158 ms; R-214 and every early stop PASS; no fixture leaked (16 before · 16 after)

So DW-307 is closed on the real stack: a close with its beat in flight frees the lock within the grace and one poll, the
leave matches its own page, and a beat from a page that left changes nothing through PostgREST — each beside a control
that shows the ~60 s the bug cost. What still runs only on production, never in CI, is DW-387's.

**(d) One three-event ordering still misses, and closes by itself** (the Review; `lock/route.ts`' ponytail): P leaves, its
reload Q beats, and only then P's in-flight beat lands — `page_left` is false again, so it matches and names P; Q's leave
before its own next beat then matches nothing (that one close waits ~60 s, R-228's old ceiling), and Q's next beat names Q
again. It needs P's beat to outlast a whole reload. The gate's 7.18c block asserts it as it is, and the self-heal:

    NOTICE:  PASS (7.18c): (2f) P's beat landing after Q's names P again and Q's leave then misses (the known limit); Q's next beat names Q, and its leave matches

with the block's length check (`page_id` refused empty and at 65 characters, 23514) and the other tenant's row now read
`into strict` — with that row deleted first (a scratch copy of both byte-identical files), the gate exits 3 at "another
tenant's lock is gone", where three null subqueries joined by `or` raised nothing.

## 88. Whose Staff Access Token it is, on T1 — `GET users/me/?include=roles` through the product's `adminRequest` and read by its own `addStaffToken`: the staff token's user is the Owner, one flipped digit is a 401, and the integration's Admin API key a 404 `NotFoundError` · T1 · 2026-10-20

**Command.** `node --experimental-strip-types tools/probe/record-staff-token.mjs --t1` — three GETs, nothing written anywhere: `addStaffToken` is handed an io whose fetch sends `adminRequest`'s request to T1 and whose store records that it was asked.

**Ghost.** T1 `ghost6.inflozo.com` (6.x). Ghost 5's half is DW-326's (R-238, Story 15.7).

**The control, which voids the run:** the same token with its last hex digit changed must answer 401 and be refused, so the read can refuse at all.

| Step | Row | Got | Held |
|---|---|---|---|
| adminRequest | the read is a GET of users/me with the roles, no body, at v6.0 | `https://ghost.example/ghost/api/admin/users/me/?include=roles` | yes |
| flipped | the control token is well-formed and differs from the real one in its last digit alone | `89 characters` | yes |
| addStaffToken · owner | read as {"ok":true}, the store asked once | `{"ok":true}` | yes |
| addStaffToken · editor | read as {"ok":false,"code":"token_role","role":"Editor"}, the store asked never | `{"ok":false,"code":"token_role","role":"Editor"}` | yes |
| addStaffToken · unknown | read as {"ok":false,"code":"token_unknown"}, the store asked never | `{"ok":false,"code":"token_unknown"}` | yes |
| addStaffToken · integration | read as {"ok":false,"code":"token_integration"}, the store asked never | `{"ok":false,"code":"token_integration"}` | yes |
| GET users/me/?include=roles [staff] | 200, the token's own user is the Owner or an Administrator, and addStaffToken keeps it | `HTTP 200 · errors[0].type — · role Owner · read kept · stored asked once (recorded, not written)` | yes |
| GET users/me/?include=roles [flipped] (control) | 401 — a token Ghost does not know; token_unknown, nothing kept | `HTTP 401 · errors[0].type UnauthorizedError · role — · read token_unknown · stored nothing` | yes |
| GET users/me/?include=roles [admin] | 404 NotFoundError — an integration's key has no user; token_integration, nothing kept | `HTTP 404 · errors[0].type NotFoundError · role — · read token_integration · stored nothing` | yes |

- **`users/me` with a staff token is the token's own user** (read in source: `api/endpoints/users.js:30`, `serializers/input/users.js:17,25`), roles included (`ALLOWED_INCLUDES`): T1 answered 200 with `Owner`, so Story 7.19's check keeps an Owner's or an Administrator's token and the Safety net can be added on T1.
- **An integration's Admin API key answers 404 `NotFoundError`** — the reading `token_integration` keys on (an Admin key has no `context.user`, so `me` stays literal and `findOne` finds nobody). Read in source until now; executed here.
- **What this does NOT say.** An Editor's token was not executed: T1 has no Editor, so `token_role` rests on both majors' `fixtures.json` and `staff-token.test.ts`. The product's `call()` path (Vault, `credentials_present`, the `admin_read` audit row) is the deployed walk's step 116 (c).

## 89. The live theme's capture on T1 — `GET themes/` and `GET themes/{active}/download/` with the Staff Access Token through the product's `adminRequest`, read by its own `captureSnapshot`: a direct 200 `application/zip` of `casper`, a flipped digit 401, the Admin key 403 on both reads, and `routes.yaml` 200 with it · T1 · 2026-10-26

**Command.** `node --experimental-strip-types tools/probe/record-snapshot.mjs --t1` — GETs only, nothing written anywhere: `captureSnapshot` is handed an io whose `call` sends `adminRequest`'s request to T1 and whose store records what it was asked.

**Ghost.** T1 `ghost6.inflozo.com` (6.x). Ghost 5's half — the Admin key's 501 — is DW-326's (R-238, Story 15.7).

**The control, which voids the run:** the same download with the token's last hex digit changed must answer 401, so the read can refuse at all.

| Step | Row | Got | Held |
|---|---|---|---|
| adminRequest | GET themes/: no body, at v6.0, a redirect answered and never followed | `https://ghost.example/ghost/api/admin/themes/` | yes |
| adminRequest | GET themes/casper/download/: no body, at v6.0, a redirect answered and never followed | `https://ghost.example/ghost/api/admin/themes/casper/download/` | yes |
| budget | the download has its own read budget, longer than an ordinary read | `45000 ms` | yes |
| flipped | the control token is well-formed and differs from the real one in its last digit alone | `89 characters` | yes |
| captureSnapshot · staff · captured | read as the capture reads it | `{"ok":true,"id":"recorded-not-written","theme":"casper","version":"5.9.4","bytes":7}` | yes |
| captureSnapshot · staff · marked | read as the capture reads it | `{"ok":true,"marked":true}` | yes |
| captureSnapshot · admin · 403 | read as the capture reads it | `{"ok":false,"code":"snapshot_needs_token","request":"GET /ghost/api/admin/themes/","status":403}` | yes |
| captureSnapshot · admin · 501 | read as the capture reads it | `{"ok":false,"code":"snapshot_needs_token","request":"GET /ghost/api/admin/themes/","status":501}` | yes |
| captureSnapshot · staff · 401 | read as the capture reads it | `{"ok":false,"code":"snapshot_token_refused","request":"GET /ghost/api/admin/themes/","status":401}` | yes |
| GET themes/ [staff] | 200, the active theme named with its package.json (and the marker read there) | `HTTP 200 · active casper 5.12.1 · package.inflozo false` | yes |
| GET themes/casper/download/ [staff] | a direct 200 application/zip attachment, no redirect, opening with the zip's PK | `HTTP 200 · application/zip · attachment; filename=casper.zip · 291174 bytes · PK · sha256 595f65529f507ecd…` | yes |
| GET themes/casper/download/ [flipped] (control) | 401 — a token Ghost does not know | `HTTP 401 · errors[0].type UnauthorizedError` | yes |
| GET themes/casper/download/ [admin] | 403 — the integration key may not download a theme | `HTTP 403 · errors[0].type NoPermissionError` | yes |
| GET themes/ [admin] | 403 — the one code's Ghost 6 half (snapshot_needs_token) | `HTTP 403 · errors[0].type NoPermissionError` | yes |
| GET settings/routes/yaml/ [admin] | 200 — R-282's premise: routes.yaml reads with the integration key alone (§37 re-run) | `HTTP 200 · application/yaml; charset=utf-8 · 130 bytes` | yes |
| captureSnapshot [staff] | captured: the object before the row (recorded, not written) | `{"ok":true,"id":"recorded-not-written","theme":"casper","version":"5.12.1","bytes":291174} · put 291174 bytes, row casper · byte-identical to the first download: yes` | yes |
| captureSnapshot [admin] | snapshot_needs_token with the 403, nothing written | `{"ok":false,"code":"snapshot_needs_token","request":"GET /ghost/api/admin/themes/","status":403} · nothing` | yes |

- **The download is a direct 200 attachment** (`theme-storage.js` `serve()`, read in source): 291174 bytes of `casper` 5.12.1 opening with `PK`, no redirect — so `fetchWithKey`'s `redirect: 'manual'` never meets one, and `CallResult.bytes` is the zip as-is. VERIFY-AT-BUILD 78 EXECUTED.
- **The marker is read on the list** (`package.inflozo` false): T1's live theme is not Inflozo's, so a first upload would capture it.
- **The Admin key is refused on both reads (403)**: B12b's `GET /ghost/api/admin/themes/ → 403` is T1's own answer, and the one code's Ghost 6 half. `routes.yaml` reads with it alone (R-282).
- **What this does NOT say.** Nothing was stored: the bucket, the row and the signed URL are the deployed walk's step 117. Ghost 5's 501 is unexecuted here (T3 retired).

## 90. The drift check's two manifests on T1 — the pilot theme zipped by Inflozo, uploaded, downloaded with the Staff Access Token and compared by the product's own `compareManifests`: zero differences; a hand edit read back as exactly its three files; a later upload dropping a file Ghost then no longer serves; a flipped digit 401, the Admin key 403, an unknown name 400 (R-288) · T1 · 2026-11-24

**Command.** `node --experimental-strip-types tools/probe/record-drift.mjs --t1` — three uploads of `inflozo-probe-drift.zip` with the Admin key, never activated, each downloaded with the staff token; then, in a `finally`, the probe deleted and `GET themes/` read back. No activation, post, setting or `routes.yaml` written.

**Ghost.** T1 `ghost6.inflozo.com` (6.x). Ghost 5's half is DW-326's (R-238, Story 15.7).

**The control, which voids the run:** the pilot theme's own round trip must compare with zero differences — a drift check that cried drift here would cry it on every deploy.

| Step | Row | Got | Held |
|---|---|---|---|
| zipTheme → unzipTheme | the pilot theme (28 files) read back compares with ZERO differences | `changed [] · added [] · removed []` | yes |
| zipTheme → unzipTheme (control) | one byte more in one file is exactly one changed file | `changed [README.md] · added [] · removed []` | yes |
| archiver-shaped zip | directory entries skipped, data descriptors read, the dot file kept: its files alone, zero differences | `3 files of 5 entries` | yes |
| archiver-shaped zip (control) | the directory entries ARE in the zip — the reader skipped them, not the writer | `partials/, partials/sections/` | yes |
| the hand-edited copy | exactly its three edits: partials/sections/default/header-layer3804b63b.hbs changed, custom-handmade.hbs added, README.md removed | `changed [partials/sections/default/header-layer3804b63b.hbs] · added [custom-handmade.hbs] · removed [README.md]` | yes |
| a CRLF-only copy | every text file's line endings rewritten: clean | `changed [] · added [] · removed []` | yes |
| a CRLF-only copy (control) | a CR before no LF is a change | `changed [README.md] · added [] · removed []` | yes |
| a moved partial | the same bytes under another path: clean (identity is content) | `changed [] · added [] · removed []` | yes |
| a moved partial (control) | moved AND changed is a removal and an addition | `changed [] · added [partials/sections/default/header-layer3804b63b-moved.hbs] · removed [partials/sections/default/header-layer3804b63b.hbs]` | yes |
| flipped | the control token is well-formed and differs in its last digit alone | `89 characters` | yes |
| 1 POST themes/upload/ (the pilot theme) | accepted under inflozo-probe-drift, inactive (Admin key) | `HTTP 200; themes[0] inflozo-probe-drift active false` | yes |
| 1 GET themes/inflozo-probe-drift/download/ [staff] | a 200 zip the product's reader opens | `HTTP 200 · application/zip · 325577 bytes · sha256 db9f03e3d48fb39e… · 40 entries, 12 directories, dot entries []` | yes |
| 1 the pilot's round trip | ZERO differences — the zero false positive control (any file Ghost adds or drops: STOP AND REPORT) | `changed [] · added [] · removed []` | yes |
| 2 POST themes/upload/ (the hand-edited copy) | accepted under inflozo-probe-drift, inactive (Admin key) | `HTTP 200; themes[0] inflozo-probe-drift active false` | yes |
| 2 GET themes/inflozo-probe-drift/download/ [staff] | exactly the three edits: partials/sections/default/header-layer3804b63b.hbs changed, custom-handmade.hbs added, README.md removed | `changed [partials/sections/default/header-layer3804b63b.hbs] · added [custom-handmade.hbs] · removed [README.md]` | yes |
| 3 POST themes/upload/ (without custom-handmade.hbs) | accepted under inflozo-probe-drift, inactive (Admin key) | `HTTP 200; themes[0] inflozo-probe-drift active false` | yes |
| 3 GET themes/inflozo-probe-drift/download/ [staff] | custom-handmade.hbs is gone — the upload replaced every file under the name (step 2's download held it: the control) | `custom-handmade.hbs gone · 27 files` | yes |
| 4 GET themes/inflozo-probe-drift/download/ [flipped] (control) | 401 — a token Ghost does not know (D3b token_refused) | `HTTP 401 · UnauthorizedError` | yes |
| 4 GET themes/inflozo-probe-drift/download/ [admin key] (control) | 403 — the integration key may not download a theme (D3b role) | `HTTP 403 · NoPermissionError` | yes |
| 4 GET themes/inflozo-probe-drift-none-3804b63b/download/ [staff] (control) | 400 BadRequestError — a name T1 does not hold: getZip's "Please select a valid theme." (D3b missing, R-288) | `HTTP 400 · BadRequestError` | yes |
| 5 DELETE themes/{probe}/ + GET themes/ [staff] | casper still the active theme and no probe installed, read back | `active casper; probes none` | yes |

- **Zero false positives on a real Ghost** (FR-J16, VERIFY-AT-BUILD 79 EXECUTED): Ghost re-zips the theme on download (325577 bytes, 12 directory entries, no dot entry), and the content manifests — path → SHA-256, CR-before-LF dropped — still match file for file. The zip's bytes are never compared.
- **Every upload replaces every file under the name, live or not** (`storage.js:95-107`, executed): `custom-handmade.hbs`, in the second upload, was gone after the third — R-287's baseline (the newest upload Ghost accepted) is what the site holds.
- **D3b's three Ghost causes are Ghost's answers**: a flipped token 401, the Admin key 403, an unknown theme 400 — Ghost's `BadRequestError` "Please select a valid theme." (`getZip`, `storage.js:43-50`), never a 404, so the check reads a 400 on this download as `missing` (R-288, owner, 2026-11-24).
- **What this does NOT say.** Nothing went through the product's `call()`, its database, Vault or bucket: walk step 119 is the deploy route end to end. `casper` stayed active throughout.

## 91. Roll back and Re-activate on T1 — two versions of the pilot theme put back under one probe name through the product's `adminRequest` and read by its `uploadAnswer` / `activateAnswer`: an upload under the active name live at once with no PUT, so one click back is a re-upload whose download equals the version's manifest; a fatal theme refused with a 422 that replaced nothing; the activation alone making the held files live again · T1 · 2026-11-25

**Command.** `node --experimental-strip-types tools/probe/record-rollback.mjs --t1` — four uploads of `inflozo-probe-rollback.zip` with the Admin key (v1 inactive; v2 and v1 again over the active probe; the planted fatal theme, refused); `PUT themes/inflozo-probe-rollback/activate/` twice with the Admin key and `PUT themes/casper/activate/` once with the staff token; every download with the staff token; then, in a `finally`, `casper` re-activated, the probe deleted and `GET themes/` read back. The probe was T1's live theme for about a minute. No post, setting or `routes.yaml` written.

**Ghost.** T1 `ghost6.inflozo.com` (6.x); the theme active before the run `casper`. Ghost 5's half is DW-326's (R-238, Story 15.7).

**The controls, each of which voids the run:** v1 and v2 differ in `home.hbs` alone, locally and in step 3's download, so a download that equals v1 is v1's; the first upload, under an inactive name, answers `active` false; the planted theme is blocked by the pinned v6 gscan before Ghost is asked; casper made live before the Re-activate, so the probe was not already active.

| Step | Row | Got | Held |
|---|---|---|---|
| zipTheme → unzipTheme · v1 | v1 (28 files) read back compares with ZERO differences against its own manifest | `changed [] · added [] · removed [] · 321389 bytes, sha256 9dff65dd7e0db204…` | yes |
| zipTheme → unzipTheme · v2 | v2 (28 files) read back compares with ZERO differences against its own manifest | `changed [] · added [] · removed [] · 321389 bytes, sha256 fd93ab3e21998ec4…` | yes |
| v2 against v1 (the control) | the versions differ in home.hbs alone — what the T1 half tells them apart by | `changed [home.hbs] · added [] · removed []` | yes |
| gscan 6.4.2 · v1 | v1 scores 0 errors at v6 — Ghost's checkSafe lets it upload and activate | `0 errors · 0 warnings` | yes |
| gscan 6.4.2 · planted (the control) | the planted fatal theme is BLOCKED at v6 on GS005-TPL-ERR — the checker Ghost's checkSafe runs before it writes | `GS005-TPL-ERR, GS120-NO-UNKNOWN-GLOBALS` | yes |
| 1 POST themes/upload/ (v1) [admin key] | v1 accepted under inflozo-probe-rollback, not active: uploadAnswer reads active false (the control for steps 3 and 4) | `HTTP 200; themes[0] inflozo-probe-rollback active false` | yes |
| 2 PUT themes/inflozo-probe-rollback/activate/ [admin key] | activated, read by activateAnswer as live | `HTTP 200; themes[0] inflozo-probe-rollback active true` | yes |
| 2 GET themes/ [staff] | the probe is the active theme | `active inflozo-probe-rollback` | yes |
| 2 GET themes/inflozo-probe-rollback/download/ [staff] | ZERO differences against v1's manifest | `changed [] · added [] · removed []` | yes |
| 3 POST themes/upload/ (v2, the active name) [admin key] | R-264: an upload under the active name answers active true, read by uploadAnswer as live — no PUT sent | `HTTP 200; themes[0] inflozo-probe-rollback active true` | yes |
| 3 GET themes/inflozo-probe-rollback/download/ [staff] | ZERO differences against v2's manifest, and against v1's exactly home.hbs (the control) | `v2: changed [] · added [] · removed [] · v1: changed [home.hbs] · added [] · removed []` | yes |
| 4 POST themes/upload/ (v1 again, the active name) [admin key] | the Roll back: v1's same zip bytes re-uploaded answer active true — live with no PUT | `HTTP 200; themes[0] inflozo-probe-rollback active true` | yes |
| 4 GET themes/inflozo-probe-rollback/download/ [staff] | ZERO differences against v1's manifest again — one click back is a re-upload (step 3's download was v2's: the control) | `changed [] · added [] · removed []` | yes |
| 5 POST themes/upload/ (planted fatal, the active name) [admin key] | Ghost's 422 ThemeValidationError, its errorDetails carrying GS005-TPL-ERR fatal, read by uploadAnswer as ghost_theme_refused with a non-empty detail | `HTTP 422 ThemeValidationError; ghost_theme_refused; details [GS005-TPL-ERR (fatal), GS120-NO-UNKNOWN-GLOBALS]; detail Theme "inflozo-probe-rollback" is not compatible or contains errors.` | yes |
| 5 GET themes/inflozo-probe-rollback/download/ + GET themes/ [staff] | Ghost replaced nothing: ZERO differences against v1, the probe still active, no other probe theme listed | `changed [] · added [] · removed [] · active inflozo-probe-rollback · probes inflozo-probe-rollback (active)` | yes |
| 6 PUT themes/casper/activate/ [staff] (the control) | casper made live as a customer would in Ghost Admin: the probe is no longer active | `HTTP 200; active casper` | yes |
| 6 PUT themes/inflozo-probe-rollback/activate/ [admin key] | Re-activate: the activation alone, no upload, read by activateAnswer as live | `HTTP 200; themes[0] inflozo-probe-rollback active true` | yes |
| 6 GET themes/ + GET themes/inflozo-probe-rollback/download/ [staff] | the probe active again, and its files still v1's: activation alone makes what Ghost holds live | `active inflozo-probe-rollback · changed [] · added [] · removed []` | yes |
| 7 PUT themes/casper/activate/ + DELETE themes/{probe}/ + GET themes/ [staff] | casper active again and no probe installed, read back | `HTTP 200; active casper; probes none` | yes |

- **One click back is a re-upload** (FR-J9, R-264, VERIFY-AT-BUILD 10's rollback half): v1's stored zip, uploaded again under the active theme's name, answered `active` true with no activation sent, and the download compared with ZERO differences against v1's `content_manifest` — nothing recompiled, the put-back's Roll back as `server/deploy/put-back.ts` sends it.
- **Ghost refuses before it writes** (`storage.js` `setFromZip` — `checkSafe` `:85` precedes the rename `:100`, executed): the fatal theme answered HTTP 422 `ThemeValidationError` with errorDetails [GS005-TPL-ERR (fatal), GS120-NO-UNKNOWN-GLOBALS], read as `ghost_theme_refused` with Ghost's detail "Theme "inflozo-probe-rollback" is not compatible or contains errors."; the probe stayed active and its download stayed v1's. Hence the spec's "Ghost says no, nothing changes": no row changes, and the 422 is said, never retried.
- **Re-activate is the activation alone** (D2d): with `casper` made live in between, `PUT themes/inflozo-probe-rollback/activate/` with no upload answered `HTTP 200; themes[0] inflozo-probe-rollback active true` and the files Ghost held under the name — v1's — went live again.
- **What this does NOT say.** Nothing went through the product's `call()`, its database or its bucket, and no `deploys` row was read or written: walk step 121 is the put-back route end to end. `casper` was active again at the end.

## 92. The per-site advisory lock on Postgres 17 and on the production pooler — a transaction-scoped `pg_advisory_xact_lock` on its own `max: 1` connection: `lock_timeout` bounds the wait with `55P03`, a killed holder frees its key, an idle transaction holds and commits through Supavisor, and the local idle ceiling ends an abandoned holder · production pooler · 2026-11-27

**Why.** Story 7.25's `withSiteLock` (`apps/web/server/site-lock.ts`) rests on four hypotheses (standing rule 1); the spec's Design Notes stop the story if H2 and H3 both fail. **Command.** `node tools/probe/record-site-lock.mjs --pooler` — the app's own driver (postgres.js through `apps/web`), the product's numbers (`LOCK_WAIT_MS` 30000 ms, `STALLED_MS` 330000 ms) and statements, each connection as `lockSql()` opens it (`max: 1`, `prepare: false`, no `idle_timeout`; on the pooler the Supabase root `db.ts` pins). Every key a probe key naming no site; no table read or written. The pooler URL read in-process from tools/probe/.env and never printed.

**Where.** A throwaway `postgres:17` container (Postgres 17.10 (Debian 17.10-1.pgdg13+1); the role's `statement_timeout` 0, `idle_in_transaction_session_timeout` 0), then the production transaction pooler `aws-0-eu-central-1.pooler.supabase.com:6543` (Postgres 17.6; the `postgres` role's `statement_timeout` **2min**, `idle_in_transaction_session_timeout` **0**).

**The controls, each of which voids the run:** another key taken at once while one is held (H1 is the key, not the database); the key taken at once once its holder commits; the child holding its key before it is killed (a 2 s waiter gives up); the idle holder still holding near the end of its idle (H3); a holder with NO idle ceiling still holding after the same idle (H4).

| Where | Row | Expected | Got | Held |
|---|---|---|---|---|
| local | H1 control — another key taken while site:probe-record-site… is held | held at once (< 2 s) | `held true, 1 ms` | yes |
| local | H1 — a second holder of the same key, lock_timeout 30000 ms (LOCK_WAIT_MS) | 55P03 after ~30 s | `held false, code 55P03, 30008 ms` | yes |
| local | H1 control — the key once its holder committed | held at once | `held true, 2 ms` | yes |
| local | H2 control — the child really holds the key (a 2 s waiter) | 55P03 | `held false, code 55P03` | yes |
| local | H2 — the holder SIGKILLed mid-hold (its connection dropped with no goodbye); a waiter with LOCK_WAIT_MS | the key freed, taken within the wait | `held true after 1 ms` | yes |
| local | H3 control — still held after 140 s idle (a 2 s waiter) | 55P03 | `held false, code 55P03` | yes |
| local | H3 — the transaction left idle 150 s with the lock, then COMMIT | commits, no 25P01 notice | `committed yes; notices [none]; role statement_timeout 0, idle_in_transaction_session_timeout 0` | yes |
| local | H4 control — NO idle ceiling set, the holder idle 8 s (a 2 s waiter) | 55P03; the holder commits | `held false, code 55P03; ended no` | yes |
| local | H4 — set_config('idle_in_transaction_session_timeout', '3000ms', true), the holder idle 8 s | the holder ended: its key taken at once, its transaction gone | `held true, 3 ms; ended its COMMIT on a new session (25P01)` | yes |
| pooler | H1 control — another key taken while site:probe-record-site… is held | held at once (< 2 s) | `held true, 286 ms` | yes |
| pooler | H1 — a second holder of the same key, lock_timeout 30000 ms (LOCK_WAIT_MS) | 55P03 after ~30 s | `held false, code 55P03, 30449 ms` | yes |
| pooler | H1 control — the key once its holder committed | held at once | `held true, 288 ms` | yes |
| pooler | H2 control — the child really holds the key (a 2 s waiter) | 55P03 | `held false, code 55P03` | yes |
| pooler | H2 — the holder SIGKILLed mid-hold (its connection dropped with no goodbye); a waiter with LOCK_WAIT_MS | the key freed, taken within the wait | `held true after 302 ms` | yes |
| pooler | H3 control — still held after 140 s idle (a 2 s waiter) | 55P03 | `held false, code 55P03` | yes |
| pooler | H3 — the transaction left idle 150 s with the lock, then COMMIT | commits, no 25P01 notice | `committed yes; notices [none]; role statement_timeout 2min, idle_in_transaction_session_timeout 0` | yes |
| pooler | H4 control — NO idle ceiling set, the holder idle 8 s (a 2 s waiter) | 55P03; the holder commits | `held false, code 55P03; ended no` | yes |
| pooler | H4 — set_config('idle_in_transaction_session_timeout', '3000ms', true), the holder idle 8 s | the holder ended: its key taken at once, its transaction gone | `held true, 291 ms; ended its COMMIT on a new session (25P01)` | yes |

- **H1 holds**: a waiter on a held key gives up with `55P03` after `lock_timeout` — the product's 30 s — and is NOT HELD in `withSiteLock`'s reading; the work never runs.
- **H2 holds**: a holder killed with no goodbye on the wire frees its key (held true after 302 ms) — so a Ship it killed past AD-11's budget does not hold its site past it.
- **H3 holds**: a transaction idle 150 s keeps its lock and commits through Supavisor's transaction mode, with no `25P01` notice — so no `select 1` keep-alive is owed.
- **H4 holds**: `set_config('idle_in_transaction_session_timeout', …, true)` ends a holder idle past it, freeing its key — the belt under H2, set by `withSiteLock` to `STALLED_MS`.
- **What this does NOT say.** No product route ran and no `sites` row keyed a lock here: Ship it, the put-back and the switch under one lock on production and T1 are walk step 125's.

*(Story 7.25's Review, 2026-11-27 — a dated note; the record above is unchanged.)* **H3 does not always hold through the pooler at
290 s, so `withSiteLock` beats.** The table's H3 is 150 s (the AC's); a hold can sit idle ~270 s (a 30 s wait, then the rest of
AD-11's 300). Two runs of `node tools/probe/record-site-lock.mjs --pooler`, each on the owner's in-session go, `H3_IDLE_S` 290, the
container half first (every container row held in both):
- **Run A** (H3 alone, silent, as the table above runs it): `FAIL [pooler] H3 control — still held after 280 s idle (a 2 s waiter)
  — held true, code —` and `FAIL [pooler] H3 — the transaction left idle 290 s with the lock, then COMMIT — committed yes; notices
  [25P01]; role statement_timeout 2min, idle_in_transaction_session_timeout 0`: the key was free at 280 s and the holder's COMMIT
  landed on a new session. On the container the same hold kept it (`held false, code 55P03` at 280 s; committed, no notice). VOID,
  nothing written.
- **Run B** (two holders at once on two keys — one silent, one running `select 1` every `KEEP_ALIVE_MS`, 20000 ms, as
  `withSiteLock` now does): `FAIL [pooler] H3 control — a SILENT transaction left idle 290 s loses its lock on the pooler (why
  the hold beats) — held (waiter 55P03) after 280 s; committed yes; notices [none]` and `PASS
  [pooler] H3k — the same idle with select 1 every 20000 ms: still held (a 2 s waiter), then COMMIT — held (waiter 55P03) after 280
  s; committed yes; notices [none]`. H1, H2 and H4 held again on both halves. VOID as designed then (the silent holder was written as
  a control that must LOSE on the pooler, and it did not), so nothing was written.
- **So:** a silent idle transaction has lost its lock through the pooler once in two runs at 290 s, and kept it once — an
  intermittent loss (the pooler, or the network between this machine and it), never a fixed timeout; the beating one held. The
  Design Notes' remedy is built: `withSiteLock` runs `select 1` every `KEEP_ALIVE_MS` while its work runs. The recorder now asserts
  the silent holder on the container only and records it on the pooler as an observation, so its next `--pooler` run rewrites this
  section with H3k in the table.

## 93. The exported theme's README against Ghost Admin's own words, read in both majors' built admin; the export on T1 and its timings (walk step 126b — owed) · source read · 2026-11-27

**Why.** Story 7.26's README tells whoever opens an exported zip how to install it (DW-346), and its Install steps name Ghost Admin's
own controls — a claim about an external platform, so a hypothesis until read in its source (standing rule 1). The spec's Design
Notes give the words and say they are "checked in 6.58.0's and 5.130.6's admin source at Dev, and corrected to what both carry".

**Command.** `curl -sSL https://registry.npmjs.org/ghost/-/ghost-6.58.0.tgz | tar -xz` and the same for `ghost-5.130.6.tgz` into the
session's scratchpad (read-only; nothing sent to any Ghost), then `grep` over each tarball's `core/built/admin/assets/`.

| Major | File | Read | The README says |
|---|---|---|---|
| 6.58.0 | `admin/assets/settings-KSWWQanQ.js` | a settings card `title:"Theme"`, `navid:"theme"`, described "Browse and install official themes or upload one", whose button is `Change theme` | "In Ghost Admin, open Settings → Theme → Change theme." |
| 6.58.0 | `admin/assets/design-and-theme-modal-DWZguwWX.js` | the change-theme modal's `Upload theme` button (Official themes · Installed tabs); a plan without custom themes gets "Upgrade to enable custom themes" instead; after an upload, "{name} uploaded" and "Do you want to activate it now?" with **Activate theme** | "Choose Upload theme and pick this zip." · "Activate it when Ghost asks, or later from the same list." |
| 5.130.6 | `admin/assets/admin-x-settings/index-BVxh86CD.mjs` | the same card: `title: "Theme"`, `navid: "theme"`, "Browse and install official themes or upload one", its button `label: "Change theme"` | the same |
| 5.130.6 | `admin/assets/admin-x-settings/modals-B5dtfzsB.mjs` | `title: "Upload theme"` (Official themes · Installed tabs), "Upgrade to enable custom themes" on a plan without them, and "Do you want to activate it now?" after an upload | the same |

- **The spec's words hold on both majors as written** — no correction was owed. The Installed tab is "the same list" the third step
  names. Ghost(Pro)'s refusal in Ghost Admin is the same `customThemes` limit (EXPERIENCE.md:771), which is why S8a′ says "not in
  Ghost Admin" either.
- **What this does NOT say.** Nothing was uploaded here. Walk step 126b — the export's own zip POSTed to T1's `themes/upload/` with the
  Admin key (200 `inflozo-{slug}`, never activated, then deleted; a zip with no `package.json` refused 422 as the control — *wrong about Ghost: accepted, 200; the note of 2026-11-29 below*) — and the
  compile's and both gscans' times from that export's `stage_timings` (`compiling.ms`, `checking.ms` — both gscans and the quality gate
  run inside `checking`) are the main session's, on the owner's in-session go, and are appended here as a dated note when walk 126
  runs. The Ghost 5 half of 126b waits for DW-326's pass at Story 15.7 (R-238); the export's own gscan 4.49.7 pass is its local stand-in.

**Walk step 126 on production and T1 · executed · 2026-11-29 (Story 7.26's Review, on the owner's in-session go).** Deployment
`dpl_7qVW9YHDDjbEFsEDuYbzwsTmLrq3`, built from `e43a13a1`; a cut copy of the walk (steps 1–5 and 126) from a worktree at that sha,
keys read in process by name. Run 2: **57 PASS, 0 FAIL**.
- **Ghost 6.58.0 takes the export (126b):** the product's second zip POSTed to T1's `themes/upload/` with the Admin key → **200
  `inflozo-export-test`**, not activated (casper stayed live); `DELETE themes/inflozo-export-test/` → **204**, gone.
- **A zip with `package.json` removed is ACCEPTED (run 1: 200), not refused.** The spec's control was a hypothesis, and Ghost
  disproved it: gscan reports a missing `package.json` as an error, and Ghost's upload refuses only FATAL results (§5473's
  `inflozo-probe-gate-fatal`, and the 2026-08 row "a fatal gscan error (unclosed `{{#foreach}}`) → 422"). Run 1 left that upload on T1
  until its `finally` deleted it. Run 2's control is the same zip with `index.hbs` an unclosed `{{#foreach}}` → **422**, nothing left.
  So: our gate (which blocks on every gscan error) is stricter than Ghost, and a theme Inflozo passes is one Ghost takes.
- **The timings, from production's `deploy_jobs.stage_timings` (pooler read during run 2):** `compiling` 503 ms and 534 ms (the zip
  320,393 and 320,365 bytes); `checking` — gscan 4.49.7, gscan 6.4.2 and the quality gate together — 745 ms and 450 ms; 1 distinct
  warning (`page_switch_unused`, the seeded fixture's known one). Vercel's request rows (the CLI's `request-logs`): an export POST
  answered 202 in 0.8–2.3 s while its function ran on for 1.3–1.8 s hot and 3.4 s prewarmed (the work in `after()`); each poll
  0.5–2.7 s; each signed download 0.7–0.8 s; the 423 in 0.6 s and the 429 in 0.5 s.
- **Vercel's log line for the budget refusal:** `deploy: compile budget reached { user: '<the throwaway account>', minutes: 59 }` on
  `POST /projects/<id>/export` (run 1: `minutes: 58`) — R-295's line, unchanged for the export.
- **The Ghost 5 half** still waits for DW-326's pass at Story 15.7 (R-238); the export's own gscan 4.49.7 pass is its stand-in.

