import type { CompiledTheme, CompileInput, PlacedRecord } from '@inflozo/theme-compiler'
import { ASK_FLAGS, CHANGELOG, libraryVersion, releaseOf, type Changelog } from '@inflozo/library'
import { DEFAULT_LANGUAGE, isRtl } from '@inflozo/library/languages'
import type { Finding, QualityVerdict, Verdict } from '@inflozo/theme-compiler/gate'
import { themeBudget } from '@inflozo/theme-compiler/budget'
import type { RoutesOutcome } from '../../lib/routes-upload.ts'
import {
  ACCOUNT_COMPILES_PER_HOUR, activateAnswer, activationLost, budgetFinding, CANCELLABLE, imageGoneFinding, deployError, DEPLOY_WORDS, editsHash, EXPORT_WORDS, exportPath, HOUR_MS, isMoving, isSnapshotError, overLimit, refusalWords, ROUTES_REASONS, SITE_DEPLOYS_PER_HOUR, snapshotError, thrownCode, uploadAnswer, versionNumber,
  type DeployError, type DeployKind, type DeployStatus, type DeployView, type ExportView, type Locked, type Mode, type PreflightFacts, type RoutesEnding, type SnapshotTiming, type Stage, type Timings,
} from '../../lib/deploy.ts'
import { hostOf } from '../../lib/connect-rule.ts'
import { compareManifests, contentManifest, labelOf, LIVE_COPY_MAX_BYTES, liveCopyPath, liveManifest, type ContentManifest, type DriftCause, type DriftFile, type DriftRecord, type ManifestEntry } from '../../lib/drift.ts'
import { compatOn, pendingEntries, type Baseline } from '../library-updates.ts'
import { bindingOf, checklistFiles, emittedOf } from '../../lib/template-binding.ts'
import { deployFailedEmail, deployNotice, outcomeOf } from '../../lib/deploy-email.ts'
import type { Snapshot, SnapshotAnswer, SnapshotProgress } from '../snapshot.ts'
import type { ProjectRead } from './project-input.ts'
import type { TellIo } from './tell-io.ts'
import { unzipTheme } from './zip.ts'

/**
 * STORY 7.18a — THE DEPLOY'S ONE SHELL (AD-20 with F-075): `start`, `preflight`, `ship`, `activate`, `cancel` and `view`,
 * each over a `DeployIo` handed in — `offerRoutes`' pattern, so this file imports neither the service role nor the
 * chokepoint, and `deploy-run.test.ts` runs every stage, cancel, abandon, stale, retry, binding and routes outcome over a
 * fake. `deploy-io.ts` is the real one. It DECIDES nothing a rule decides: Ghost's answers, the version, the hash, the
 * sentences and the step are `lib/deploy.ts`'s.
 *
 * ONE ROW, TWO INVOCATIONS. Pre-flight moves the `deploy_jobs` row `queued → compiling → checking → awaiting_ship` and stores
 * the artefact on a `deploys` row only when nothing blocks; Ship it resumes THE SAME ROW — re-running `compiling` and
 * `checking` on it only when `inputs_sha256` moved — then `uploading → activating → done`. Every edge writes the stage and
 * `stage_timings`; `cancel_requested` is read between stages; a cancelled or abandoned job leaves no `deploys` row and no
 * object (objects first, AD-29).
 *
 * THE RETRY RULE (AD-20): an infrastructure failure — storage, the database, a thrown chokepoint error that is not Ghost's
 * own answer — is retried once, then the job fails `deploy_infrastructure` (`deploy_lost` once the upload began,
 * Story 7.31). A gate result, a compile refusal and every answer Ghost gives are RESULTS, never retried.
 *
 * STORY 7.25 — THE SITE'S LOCK (AD-19, `server/site-lock.ts` through `io.lock`, keyed on the site's address): Ship it and
 * Re-activate run everything after their first read inside it, so two writers to one Ghost serialize and each decision's read —
 * the link, the free name, the live project — is taken under it (`underLock`). Pre-flight takes none. The two counts are doors
 * the route asks before it hands work on: `siteLimit` at Ship it, `compileBudget` at Run checks.
 *
 * STORY 7.26 — THE EXPORT (FR-J12): `startExport` inserts a job with `site_id` null; `exportTheme` runs it `queued → compiling →
 * checking → done` (or `failed`) on the project as it stands — the same refusals before the compile as Pre-flight, the compile,
 * BOTH pinned gscans (the theme declares Ghost ≥ 5 and an exported zip goes to whichever Ghost the customer picks) and the quality
 * gate — then the zip at the project's one export object (`exportPath`, replaced), the `exports` row and the freeze; `exportView`
 * is its poll. FR-Q2's stamp (`freeze`) is Ship it's too, at the upload Ghost accepts, best effort there. No lock, no Cancel.
 *
 * STORY 7.27a — WHAT EACH DEPLOY SHIPPED (FR-J14): the job and its deploy row carry `kind` (`library_update` when the customer
 * consented to pending library updates at Run checks — the route's 409 asked — else `normal`); the deploy row records the release it
 * was built from (`library_version`, at its insert and again at a stale re-make) and, with the stored artefact, the compiler's
 * record of every section it draws (`variant_manifest`). Ship it's stale re-make — which would recompile against whatever library a
 * new release brought — refuses when a release since the checks' touches the project (`library_update`, nothing uploaded): the
 * customer runs the checks again and the route's 409 shows what changed. The export takes no consent and records no release.
 *
 * STORY 7.27c — FR-C5'S COMPATIBILITY REDEPLOY. Every artefact records a fingerprint of what the customer edits (`edits_sha256`,
 * `editsHash` over `ProjectRead.edits`), written with it at Pre-flight and at a stale re-make and cleared with the rest at the
 * re-make's reset — server-written only (AD-8). A job the route started as `compat_redeploy` (no lock, no consent: `compatOn`
 * held) copies its kind to its deploy row at the insert, as every job does. Every Ship it of it asks `compatOn` again (the Review: not only a stale one), the baseline
 * read `except` its own deploy, after `libraryMoved` (which runs first, for every job): a project changed since the checks, or
 * any other kind now pending, is no longer only the fix — the deploy is failed, nothing is uploaded, `compat_changed`.
 *
 * STORY 7.29 — THE THEME-SIZE BUDGET (FR-J3, R-310), in Pre-flight and the export alike, one judge (`themeBudget`) and one finding
 * (`budgetFinding`, `theme-too-big`) in the quality verdict, so Ship it is greyed by the check rows' own path: the read's guard
 * (`ProjectRead.tooBig`, the pictures' stored bytes, nothing downloaded) blocks before the compile, and the zip a compile made is
 * weighed before anything is stored. Over it, nothing is stored and nothing is uploaded.
 *
 * STORY 8.4 — A PAGE THAT NAMES A DELETED IMAGE (`ProjectRead.missing`, a visible section's image id with no row) blocks the same way and
 * first (`pictureGuard`): Pre-flight, Ship it's stale re-make and the export each fail on `imageGoneFinding` (`image-deleted`) before
 * any picture is downloaded or anything compiles. Inflozo never edits the page; the customer chooses another image or removes it.
 *
 * STORY 7.30 — FR-I6's TEMPLATE CHECKLIST, at the stored artefact (the only moment `read.input.routed` is in hand): the deploy row
 * records every `custom-*.hbs` it ships (`emitted_custom_templates`, with the rest of the artefact's record), and one
 * `template_binding_checklist` row is written for each such file no route names (R-312, `checklistFiles`), carrying the newest tick
 * the user gave that file on the same site (R-313) — best effort, a failed write logged and never the job's (the card is then not
 * drawn). A blocked compile writes neither; a stale re-make replaces both. At the upload Ghost accepts, beside the freeze, the
 * emitted files join `deployed_template_names` (DW-423, FR-I3's "a name this project has deployed can never be reused"), logged and
 * never fatal. `view` hands the Live ending the live deploy's rows (`DeployView.binding`).
 *
 * STORY 7.31 — A DEPLOY THAT ENDED IS TOLD, ONCE (FR-P1's email (5), AD-25): the invocation that ended a Ship it or a Re-activate calls
 * `tell` after the site's lock is left — one `deploy` notification for every outcome, and one email when a Ship it failed and Ghost
 * does not hold the theme. It never changes the deploy and never throws. DW-376: from the moment before `sendUpload` a failure of ours
 * is `deploy_lost` (R-316), never "before anything reached your site", and wherever a site job ends `failed` its deploy's row is
 * settled (`settleDeploy`, inside `fail`). THE STALL RULE is `settleStalled`: the wizard's poll and the nightly `prune-artifacts` both
 * run it, so a deploy whose invocation died with nobody watching is still recorded and told — once, by the compare-and-set's winner.
 *
 * STORY 7.32 — A PARTIAL SUCCESS NEVER SAYS MORE THAN INFLOZO KNOWS (FR-J8). An activation whose answer was lost (`activationLost`)
 * still ends `done` with its deploy `uploaded`, and `stage_timings.activating.lost` says so: the window and the notification then say
 * the theme may already be live (R-320, DW-425). And drift is asserted only against files Inflozo did not write (DW-397): a live theme
 * that differs from the baseline but is exactly a version made for this project × site reads clean since that version (`madeSince`).
 */

export type JobRow = {
  id: string
  project_id: string
  user_id: string
  /** null on Story 7.26's export alone (the schema's "null for FR-J12 export") — every deploy door reads a `SiteJob` */
  site_id: string | null
  /** Story 7.27a — `library_update` on a consented deploy, else `normal` (the column's default) */
  kind?: DeployKind
  stage: Stage
  cancel_requested: boolean
  deploy_id: string | null
  error: DeployError | Finding | null
  stage_timings: Timings
  updated_at: string
}

export type DeployRow = {
  id: string
  version: string
  theme_name: string
  /** Story 7.27a — the job's kind, written at the insert */
  kind?: DeployKind
  status: DeployStatus
  activated: boolean
  artifact_path: string | null
  artifact_bytes: number | null
  gscan: Verdict | null
  quality: QualityVerdict | null
  inputs_sha256: string | null
  activated_at: string | null
  /** Story 7.23a — when Ghost last accepted this version's files (DW-400): written with every upload Ghost takes, by Ship it and by
   *  a Roll back. The list, the prune and the drift baseline order by it */
  accepted_at?: string | null
  /** Story 7.18b — the compile's facts for Pre-flight's warning rows (`preflightFacts`) */
  preflight: PreflightFacts | null
  /** Story 7.21 — FR-J16's content manifest of the stored artefact (`lib/drift.ts`' `contentManifest`); null before it is stored,
   *  and on a deploy made before the story. Written with the artefact, never read back by the poll (`DEPLOY_COLUMNS` leaves it out) */
  content_manifest?: ContentManifest | null
  /** Story 7.27a — the library release this deploy was built from, as text (`LIBRARY_VERSION`): written at the insert and again at a
   *  stale re-make; null on a deploy made before the story, which counts as release 1 (`releaseOf`) */
  library_version?: string | null
  /** Story 7.27a — every section the theme draws (`CompiledTheme.placed`), written with the stored artefact; null before it */
  variant_manifest?: readonly PlacedRecord[] | null
  /** Story 7.27c — `editsHash` over the rows the customer edits, as this artefact compiled them; null before it is stored, and on a
   *  deploy made before the story (null is never equal: `compatOn`) */
  edits_sha256?: string | null
  /** Story 7.30 — every `custom-*.hbs` the stored artefact ships (`emittedOf`), written with it; `{}` before it is stored */
  emitted_custom_templates?: readonly string[]
}

/** A deploy's row: its site always set. `firstRead` hands the deploy doors no other, so an export's row is never shipped */
type SiteJob = JobRow & { site_id: string }

/** The chokepoint's `call()`, as much of it as a deploy uses — handed in (`RoutesCall`'s shape). */
export type DeployCall = (args: {
  siteId: string
  method?: string
  path: string
  body?: unknown
  item?: 'theme_upload' | 'theme_activate'
  route: string
}) => Promise<{ ok: boolean; status: number; body: unknown; text: string }>

/** Story 7.32 — a version Inflozo made, as the drift check compares it with the site */
export type MadeVersion = { version: string; content_manifest: ContentManifest }

export type DeployIo = {
  /** the project's compile input and every row it read, owned (`compileInputOf`); null when not the caller's. Story 7.26: `siteId`
   *  null is the export's read — no site, deploys, binding or held names; `site` null */
  read: (a: { projectId: string; siteId: string | null; userId: string }) => Promise<ProjectRead | null>
  compile: (input: CompileInput) => CompiledTheme
  gscan: (files: CompiledTheme['files'], major: 5 | 6) => Promise<Verdict>
  quality: (files: CompiledTheme['files'], input: CompileInput) => QualityVerdict
  zip: (files: CompiledTheme['files']) => Uint8Array
  /** `inputsHash(reads, release)` */
  hash: (reads: unknown) => Promise<string>
  jobs: {
    insert: (row: { project_id: string; user_id: string; site_id: string | null; kind?: DeployKind }) => Promise<JobRow>
    read: (id: string, userId: string) => Promise<JobRow | null>
    update: (id: string, userId: string, patch: Partial<JobRow>) => Promise<void>
    /** the same write, only while the row still stands at `from` — true when this call moved it. One Ship it (or one
     *  re-activate) per row: a second press's invocation finds the row already moved and does nothing. */
    claim: (id: string, userId: string, from: Stage, patch: Partial<JobRow>) => Promise<boolean>
    /** this project's jobs to this site resting at `awaiting_ship` — the ones a new Pre-flight abandons — and, since Story 7.25
     *  (DW-373), the ones still at `queued`, `compiling` or `checking`, which it flags as a Cancel does */
    resting: (a: { projectId: string; siteId: string; userId: string }) => Promise<JobRow[]>
  }
  deploys: {
    insert: (row: { project_id: string; user_id: string; site_id: string; version: string; theme_name: string; status: DeployStatus; kind: DeployKind; library_version: string }) => Promise<DeployRow>
    read: (id: string, userId: string) => Promise<DeployRow | null>
    update: (id: string, userId: string, patch: Partial<DeployRow> & { settings_snapshot?: unknown }) => Promise<void>
    remove: (id: string, userId: string) => Promise<void>
    /** every other deploy live on this site is no longer live once this one activates — or, with no `except`, every one: Story
     *  7.23b's Restore original, after which no Inflozo theme is live on the site */
    demote: (a: { siteId: string; userId: string; except?: string }) => Promise<void>
    /** the version the site serves from this project: its last activated deploy's number — while that deploy is still `live`
     *  (Story 7.23b's review: a Restore original demotes it, and the site serves the original then) — or null */
    previous: (a: { projectId: string; siteId: string; userId: string; except?: string }) => Promise<number | null>
    /** R-264 (a): the project whose deploy was activated last on this site and is STILL `live` (Story 7.23b: a restore demotes it),
     *  or null — Inflozo's own record of what is live */
    liveProject: (a: { siteId: string; userId: string }) => Promise<string | null>
    /** Story 7.18b — `config.custom` as this project's latest ACTIVATED deploy to the site shipped it (its `preflight.custom`),
     *  other than `except`; null when there is none or it predates the facts */
    previousCustom: (a: { projectId: string; siteId: string; userId: string; except?: string }) => Promise<Readonly<Record<string, unknown>> | null>
    /** STORY 7.21 — THE DRIFT BASELINE (R-287, Ruled value 1): this project's newest deploy to the site with status `uploaded` or
     *  `live`, by `accepted_at` (Story 7.23a: a Roll back's upload of an OLDER version is the newest accepted), other than `except`
     *  (the job's own) — every upload Ghost accepted is one, because Ghost replaces
     *  every file under a theme's name on each (`storage.js:95-107`). Its version and manifest, or null when there is none. Story
     *  7.27a — and FR-J14's baseline too: its release and its variant manifest; `except` optional (the route reads it before any row) */
    baseline: (a: { projectId: string; siteId: string; userId: string; except?: string }) => Promise<({ version: string; content_manifest: ContentManifest | null } & NonNullable<Baseline>) | null>
    /** STORY 7.32 (DW-397) — THE VERSIONS INFLOZO MADE for this project × site, newest first, other than `except` (the job's own):
     *  `failed` (an upload whose answer was lost keeps its manifest), `uploaded` or `live`, each with the manifest stored with its
     *  artefact. Asked only once a difference from the baseline is found.
     *  ponytail: the newest 20; widen it if a match is ever missed */
    made: (a: { projectId: string; siteId: string; userId: string; except?: string }) => Promise<readonly MadeVersion[]>
  }
  /** Story 7.18b (DW-374) — the project's link as it stands NOW (`projects.linked_site_id` and that site's address, or null when
   *  unlinked), and the job's own site's address — read at Ship it, so a theme only ever goes to the project's current site */
  link: (a: { projectId: string; siteId: string; userId: string }) => Promise<{ now: { id: string; url: string } | null; was: string | null }>
  artifacts: {
    /** STORY 7.22 — an artefact is IMMUTABLE (NFR-4): a put never overwrites an existing key (the store refuses it). `replace` is
     *  the drift check's live copy alone — one fixed key per project × site that each found drift overwrites */
    put: (path: string, bytes: Uint8Array, opts?: { replace?: true }) => Promise<void>
    get: (path: string) => Promise<Uint8Array>
    remove: (path: string) => Promise<void>
  }
  /** STORY 7.22 — the one prune (`server/retention.ts`' `pruneProject`, its real io bound in by `deploy-io.ts`): this project's
   *  stored versions past its plan's cap lose their zip, the rows kept. Called once Ghost accepts an upload, best effort */
  prune: (a: { projectId: string; userId: string }) => Promise<{ pruned: readonly string[]; failed: number }>
  /** claim the frozen name at the first accepted upload (AD-19, VERIFY 30): `ok`, or `taken` on a 23505 whose stored row is
   *  not this name (a concurrent first upload) */
  bind: (a: { projectId: string; siteId: string; userId: string; themeName: string; at: string }) => Promise<'ok' | 'taken'>
  /** FR-C2: the plan refusal marks the site Preview-only (`deploy_error`); an accepted upload clears a `deploy_error` mark */
  capability: (a: { siteId: string; userId: string; refused: boolean }) => Promise<void>
  /** STORY 7.20a — FR-J13's "first upload to a site", per site record (R-278's grain): whether ANY project of the user's has a
   *  binding for the site. `read.bound` is per project × site, so this is a read of its own */
  siteBound: (a: { siteId: string; userId: string }) => Promise<boolean>
  /** STORY 7.20a — the one capture (`server/snapshot.ts`' `captureSnapshot`), its real io bound in by `deploy-io.ts`, so this file
   *  stays off the chokepoint and the service role */
  snapshot: (a: { siteId: string; userId: string; route: string; progress?: (p: SnapshotProgress) => Promise<void> }) => Promise<Snapshot>
  call: DeployCall
  /** STORY 7.21 — the live theme under the bound name, read with the Staff Access Token: `GET themes/{name}/download/` through the
   *  chokepoint (`kind: 'staff'`, `theme_download`'s read budget) — the capture's read (`server/snapshot.ts`' `downloadPath`), not
   *  the capture. It throws the chokepoint's `AdminError` (`credential_missing` where no token is stored) */
  liveTheme: (a: { siteId: string; userId: string; name: string; route: string }) => Promise<SnapshotAnswer>
  /** Story 7.17's step, with the real `ROUTES_IO` bound in */
  offerRoutes: (a: { projectId: string; siteId: string; userId: string; route: string }) => Promise<RoutesOutcome>
  /** `sites.routes_last_offered` — B16's file */
  routesFile: (a: { siteId: string; userId: string }) => Promise<string | null>
  /** the catalog's English for a key — Translations' label, for "The translation of …" */
  english: (key: string) => string | undefined
  /** STORY 7.25 — the site's advisory lock (`server/site-lock.ts`): `run` inside it once held, or `{ held: false }`
   *  when another writer to the same Ghost held it past `LOCK_WAIT_MS` (and `run` never ran) */
  lock: <T>(siteId: string, run: () => Promise<T>) => Promise<Locked<T>>
  /** STORY 7.25 — the two counts' reads, each scoped by `user_id` (the clause that stands in for the RLS the service role bypasses).
   *  ponytail: no index serves either — `deploys (site_id, accepted_at)` and `deploy_jobs (user_id, started_at)` are the upgrade
   *  once a count is measured slow; each reads one account's rows of one hour */
  limits: {
    /** the site record's address and FR-J11's exemption (`sites.deploy_rate_limit_exempt`, server-only), or null when gone */
    site: (a: { siteId: string; userId: string }) => Promise<{ url: string; exempt: boolean } | null>
    /** `deploys.accepted_at` of the record's uploads Ghost accepted since `since` — Ship it's and Roll back's alike; a version's row
     *  carries its LATEST acceptance, so one version put back twice in the hour counts once */
    accepted: (a: { siteId: string; userId: string; since: string }) => Promise<string[]>
    /** `deploy_jobs.started_at` of the account's jobs started since `since`, any site or none — every Pre-flight is a row, none is
     *  deleted while its project stands (a deleted project's jobs go with it: DW-409), and Story 7.26's export rides one */
    started: (a: { userId: string; since: string }) => Promise<string[]>
  }
  /** STORY 7.26 — one row per finished export (FR-J12: project, version, timestamp), `user_id`-scoped */
  exports: {
    insert: (row: { project_id: string; user_id: string; version: string; artifact_path: string }) => Promise<void>
  }
  /** STORY 7.26 — FR-Q2's stamp: `custom_settings.frozen_at = at` on this project's rows whose `key` is among `keys` (the shipped
   *  `config.custom`'s) and whose `frozen_at` is still null — idempotent, and the guard trigger allows null → a time once. Written at
   *  export and at Ship it's accepted upload */
  freeze: (a: { projectId: string; userId: string; keys: readonly string[]; at: string }) => Promise<void>
  /** STORY 7.30 — FR-I6's rows for a deploy whose artefact was just stored: one per `files` entry (R-312's), each carrying the newest
   *  tick the user gave that file on any deploy to `siteId` (Ghost keeps a page's template choice by filename across theme swaps,
   *  R-313), and none left for a file this deploy no longer ships (a stale re-make). `user_id`-scoped */
  checklist: (a: { deployId: string; userId: string; siteId: string; files: readonly string[] }) => Promise<void>
  /** …and a deploy's rows as stored — the wizard's Live ending */
  checklistRows: (a: { deployId: string; userId: string }) => Promise<{ filename: string; marked_done_at: string | null }[]>
  /** STORY 7.30 (DW-423) — each emitted file into `deployed_template_names`, `on conflict do nothing`: written at the upload Ghost
   *  accepts, so 7.16a's naming step (and the database's guard) refuses the name in this project for good */
  deployedNames: (a: { projectId: string; userId: string; files: readonly string[] }) => Promise<void>
  /** STORY 7.31 — how an ended deploy is told (`tell-io.ts`): the `deploy` notification and FR-P1's email (5), each best effort */
  tell: TellIo
  now: () => Date
  log: (message: string, fields: Record<string, string | number | undefined>) => void
  /** STORY 7.27a — the library's record (`packages/library/CHANGELOG.json`), the one bundled with this release unless a test hands in
   *  its own: what every deploy records it was built from, and what Ship it's stale re-make asks */
  changelog?: Changelog
}

/** the release this compile is built from, as `deploys.library_version` stores it */
const releaseNow = (io: Pick<DeployIo, 'changelog'>): string => String(libraryVersion(io.changelog ?? CHANGELOG))

/** THE TWO ROWS AS EVERY READER SELECTS THEM — `deploy-io.ts` and the nightly `prune-artifacts`, whose casts to `JobRow` and
 *  `DeployRow` these make true (Story 7.31's Review). Story 7.27a: each row's `kind` and a deploy's release; `variant_manifest`, like
 *  `content_manifest`, is written with the artefact and never read back by the poll. Story 7.30: the custom templates it ships — the
 *  accepted upload writes them to `deployed_template_names`, the Live ending's checklist offers them in its sketch */
export const JOB_COLUMNS = 'id, project_id, user_id, site_id, kind, stage, cancel_requested, deploy_id, error, stage_timings, updated_at'
export const DEPLOY_COLUMNS = 'id, version, theme_name, kind, status, activated, artifact_path, artifact_bytes, gscan, quality, inputs_sha256, activated_at, accepted_at, preflight, library_version, emitted_custom_templates'

const ROUTE = 'projects/deploy'
/** A moving job not touched for longer than AD-11's 300 s (and a margin) was abandoned by a killed invocation. Story 7.23a's put-back
 *  refuses while a job of the site moved more recently than this (`server/deploy/put-back.ts`). */
export const STALLED_MS = 330_000

class Infra extends Error {}
/** A throw out of the project read that is NOT infrastructure — a stored doc the editor's own door refuses: Inflozo's fault,
 *  said as such (`compile_failed`), never retried. */
class Ours extends Error {
  readonly thrown: unknown
  constructor(thrown: unknown) {
    super('ours')
    this.thrown = thrown
  }
}
/** A throw the shell marks as infrastructure (`project-input.ts`'s `must` sets `infra`): a database answer. */
const isInfra = (e: unknown): boolean => e instanceof Infra || (e as { infra?: unknown } | null)?.infra === true

/** The project read, with AD-20's rule applied to its infrastructure throws only. */
async function readProject(io: DeployIo, at: { projectId: string; siteId: string | null; userId: string }): Promise<ProjectRead | null> {
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      return await io.read(at)
    } catch (e) {
      if (!isInfra(e)) throw new Ours(e)
      io.log('deploy: retrying the project read', { attempt })
    }
  }
  throw new Infra('project read')
}

/** AD-20's rule, once: an infrastructure failure is retried once, then thrown as `Infra`. Story 7.23a's put-back reads its zip
 *  through it too. */
export async function twice<T>(io: Pick<DeployIo, 'log'>, what: string, run: () => Promise<T>): Promise<T> {
  try {
    return await run()
  } catch (first) {
    io.log('deploy: retrying after an infrastructure failure', { what, code: (first as { code?: string } | null)?.code })
    try {
      return await run()
    } catch (again) {
      io.log('deploy: infrastructure failed twice', { what, code: (again as { code?: string } | null)?.code })
      throw new Infra(what)
    }
  }
}

/** A chokepoint call with the same rule: Ghost unreachable and an off-list write are answers (thrown on, never retried);
 *  anything else thrown is infrastructure, retried once. */
export type Called = Awaited<ReturnType<DeployCall>> | { thrown: 'ghost_unreachable' | 'write_not_allowed' | 'deploy_infrastructure' }
export async function callTwice(io: Pick<DeployIo, 'call' | 'log'>, args: Parameters<DeployCall>[0]): Promise<Called> {
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      return await io.call(args)
    } catch (e) {
      const code = thrownCode(e)
      if (code !== 'deploy_infrastructure') return { thrown: code }
      io.log('deploy: the call threw', { item: args.item, code: (e as { code?: string } | null)?.code, attempt })
    }
  }
  return { thrown: 'deploy_infrastructure' }
}

/** STORY 7.23a — THE TWO GHOST WRITES, ONCE: Ship it and the History drawer's put-back (`server/deploy/put-back.ts`) send exactly
 *  these. The upload: the stored zip as `file`, named `{theme_name}.zip` — Ghost names a theme by the zip's filename (VERIFY 30), the
 *  frozen name, and reads it under `file` (`themeZip('file')`, 6.58.0 `web/api/endpoints/admin/routes.js:251`; `single('file')`,
 *  5.130.6 `:202`). Read its answer with `uploadAnswer`. */
export function sendUpload(io: Pick<DeployIo, 'call' | 'log'>, a: { siteId: string; themeName: string; bytes: Uint8Array; route: string }): Promise<Called> {
  const form = new FormData()
  form.append('file', new Blob([a.bytes as BlobPart], { type: 'application/zip' }), `${a.themeName}.zip`)
  return callTwice(io, { siteId: a.siteId, method: 'POST', path: 'themes/upload/', body: form, item: 'theme_upload', route: a.route })
}
/** …and the activation, `PUT themes/{name}/activate/`. Read its answer with `activateAnswer`. */
export const sendActivate = (io: Pick<DeployIo, 'call' | 'log'>, a: { siteId: string; themeName: string; route: string }): Promise<Called> =>
  callTwice(io, { siteId: a.siteId, method: 'PUT', path: `themes/${encodeURIComponent(a.themeName)}/activate/`, item: 'theme_activate', route: a.route })

/** Is this major one a theme ships to — FR-J8's "version mismatch" otherwise. */
const shipsTo = (version: string | null): 5 | 6 | null => {
  const major = Number(/^(\d+)\./.exec(version ?? '')?.[1])
  return major === 5 || major === 6 ? major : null
}

/** STORY 7.31 — how an invocation left its job: ended `failed` or `done`, or null when it did not end it (it moved nothing, or the job
 *  rests at `awaiting_ship` or was cancelled) */
type Ended = 'failed' | 'done' | null

/** The job's edges: `enter(stage)` closes the stage before (its `ms`) and opens this one. */
function clock(io: DeployIo, job: JobRow) {
  const timings: Timings = { ...(job.stage_timings ?? {}) }
  /** every stage's record by its name — `snapshotting`'s carries the capture's fields beside the same `at` and `ms` */
  const edges = timings as Record<string, { at?: string; ms?: number } | undefined>
  let current: Stage = job.stage
  let ended: Ended = null
  const close = () => {
    const open = edges[current]
    if (open?.at !== undefined && open.ms === undefined) edges[current] = { ...open, ms: Math.max(0, io.now().getTime() - Date.parse(open.at)) }
  }
  return {
    timings,
    get stage() {
      return current
    },
    /** STORY 7.31 — where THIS invocation ended the job, or null. `end` sets it before its write, so it alone does not prove the row
     *  moved: `tell` reads the row again */
    get ended() {
      return ended
    },
    async enter(stage: Stage, extra: Partial<JobRow> = {}) {
      close()
      current = stage
      edges[stage] = { at: io.now().toISOString() }
      await twice(io, `stage ${stage}`, () => io.jobs.update(job.id, job.user_id, { stage, stage_timings: { ...timings }, ...extra }))
    },
    /** `enter`, but only off the stage the row was read at: false, and nothing written, when another invocation moved it */
    async claim(stage: Stage, extra: Partial<JobRow> = {}): Promise<boolean> {
      const from = current
      close()
      edges[stage] = { at: io.now().toISOString() }
      const moved = await twice(io, `claim ${stage}`, () => io.jobs.claim(job.id, job.user_id, from, { stage, stage_timings: { ...timings }, ...extra }))
      if (moved) current = stage
      return moved
    },
    /** a stage's own detail — the zip's size on compiling; since Story 7.26 the export's distinct warning codes on checking; since
     *  Story 7.32 a lost switch on activating */
    note(stage: Exclude<Stage, 'snapshotting'>, patch: { bytes?: number; warnings?: number; lost?: true }) {
      const t = timings[stage]
      if (t !== undefined) timings[stage] = { ...t, ...patch }
    },
    /** STORY 7.20a — the capture's record on its stage: the live theme's name, version and size, `marked`, or `skipped` (a stage
     *  never entered, so no `at`) — written with the next edge */
    snapshot(record: SnapshotTiming) {
      timings.snapshotting = record.skipped ? { skipped: true } : { ...(timings.snapshotting ?? {}), ...record }
    },
    /** …and written at once, while the stage runs (B12a's rows): best effort — a failed write is logged, never the job's failure */
    async progress(record: SnapshotTiming) {
      timings.snapshotting = { ...(timings.snapshotting ?? {}), ...record }
      await io.jobs.update(job.id, job.user_id, { stage_timings: { ...timings } }).catch(() => io.log('deploy: the capture\'s progress was not written', { job: job.id }))
    },
    async end(stage: Stage, extra: Partial<JobRow> = {}) {
      close()
      current = stage
      ended = stage === 'failed' || stage === 'done' ? stage : null
      if (stage !== 'failed' && stage !== 'cancelled' && stage !== 'awaiting_ship' && stage !== 'done') edges[stage] = { at: io.now().toISOString() }
      await twice(io, `stage ${stage}`, () => io.jobs.update(job.id, job.user_id, { stage, stage_timings: { ...timings }, ...extra }))
    },
    routes(ending: RoutesEnding) {
      timings.routes = ending
    },
    /** STORY 7.21 — the drift check's record, riding the next edge as the routes step's does; null removes it (a first deploy, a
     *  baseline with no manifest, a stale re-make starting afresh). `reading` is written AT ONCE, best effort, with `checking`'s
     *  duration closed — so the check row shows done beside "Comparing with your live theme…" — and a failed write is logged,
     *  never the job's failure */
    async drift(record: DriftRecord | null) {
      if (record === null) return void delete timings.drift
      timings.drift = record
      if (record.kind !== 'reading') return
      close()
      await io.jobs.update(job.id, job.user_id, { stage_timings: { ...timings } }).catch(() => io.log('deploy: the drift check\'s start was not written', { job: job.id }))
    },
  }
}
type Clock = ReturnType<typeof clock>

/** The one way a job fails: its deploy's row settled, its envelope stored, the stage `failed`. At `uploading` a row that could not be
 *  settled — whatever Ghost answered — leaves the job moving: the stall rule settles it and tells, so it never stays at `checking`
 *  (DW-376). Before that nothing was sent; from `activating` on the row is `uploaded` already. */
async function fail(io: DeployIo, job: JobRow, c: Clock, error: DeployError | Finding): Promise<void> {
  if (!(await settleDeploy(io, job)) && c.stage === 'uploading') return
  await c.end('failed', { error })
}

/** What settling a job needs of the world — the nightly sweep builds no more than this (`app/api/cron/prune-artifacts`) */
export type SettleIo = {
  jobs: Pick<DeployIo['jobs'], 'read' | 'claim'>
  deploys: Pick<DeployIo['deploys'], 'read' | 'update'>
  limits: { site: (a: { siteId: string; userId: string }) => Promise<{ url: string } | null>; accepted: DeployIo['limits']['accepted'] }
  tell: TellIo
  now: DeployIo['now']
  log: DeployIo['log']
}

/** STORY 7.31 (DW-376) — A FAILED JOB'S DEPLOY, SETTLED BY THE STAGE IT REACHED: one still at `compiling` or `checking` is `failed`;
 *  one Ghost holds (`uploaded`, `live`) keeps its status. An upload whose answer was lost is therefore `failed` (Story 7.32's DW-397).
 *  Never throws: a row that cannot be read or written is logged, and answered false. An export's job has no deploy. */
async function settleDeploy(io: Pick<SettleIo, 'deploys' | 'log'>, job: Pick<JobRow, 'id' | 'user_id' | 'deploy_id'>): Promise<boolean> {
  const id = job.deploy_id
  if (id === null) return true
  try {
    await twice(io, 'deploy settle', async () => {
      const deploy = await io.deploys.read(id, job.user_id)
      if (deploy?.status === 'compiling' || deploy?.status === 'checking') await io.deploys.update(id, job.user_id, { status: 'failed' })
    })
    return true
  } catch {
    io.log('deploy: the deploy was not settled', { job: job.id })
    return false
  }
}

/** A job's site as a sentence names it: its host, or '' when its record is gone or cannot be read */
const hostOfJob = async (io: Pick<SettleIo, 'limits' | 'log'>, job: Pick<SiteJob, 'site_id' | 'user_id'>): Promise<string> =>
  hostOf((await twice(io, 'site read', () => io.limits.site({ siteId: job.site_id, userId: job.user_id })).catch(() => null))?.url)

/** STORY 7.31 — TELL THE CUSTOMER HOW A SHIP IT OR A RE-ACTIVATE ENDED, once: called by the invocation that ended the job (`ended`),
 *  after the site's lock is left. The job and its deploy are read again, and only a row that agrees is told: one `deploy`
 *  notification by the deploy's status, and — failed while Ghost does not hold its theme, watched or not — one email. That is a Ship
 *  it's alone: a Re-activate's deploy is `uploaded` or `live` however it ends. The two are independent, and nothing here throws or
 *  changes the deploy.
 *  ponytail: a send lost to a crash after the failure was recorded stays lost (a missed email beats two); a `told_at` column if it
 *  ever matters. */
async function tell(io: SettleIo, job: JobRow, ended: Ended): Promise<void> {
  if (ended === null) return
  try {
    const now = await twice(io, 'tell job', () => io.jobs.read(job.id, job.user_id))
    const { site_id, deploy_id } = now ?? {}
    if (!now || now.stage !== ended || !site_id || !deploy_id) return
    const deploy = await twice(io, 'tell deploy', () => io.deploys.read(deploy_id, now.user_id))
    if (deploy === null) return
    const host = (await hostOfJob(io, { site_id, user_id: now.user_id })) || 'your site'
    const { error } = now
    // a Cancel tells nobody, however the work it stopped then ended (the Review) — unless the theme may be on the site
    if (now.cancel_requested && outcomeOf(deploy.status) === 'failed' && error?.code !== 'deploy_lost') return
    const mail = ended === 'failed' && outcomeOf(deploy.status) === 'failed' && error !== null
    const told = await Promise.allSettled([
      (async () => io.tell.notify(deployNotice({ job: { ...now, site_id }, deploy, host })))(),
      (async () => (mail ? io.tell.mail(now.user_id, deployFailedEmail({ host, error, projectId: now.project_id })) : undefined))(),
    ])
    for (const t of told) if (t.status === 'rejected') io.log('deploy: telling the customer failed', { job: job.id, code: (t.reason as { code?: string } | null)?.code })
  } catch {
    io.log('deploy: the ended deploy could not be read to tell the customer', { job: job.id })
  }
}

/** A moving job no invocation has touched past AD-11's budget: the one running it was killed */
const isStalled = (io: Pick<SettleIo, 'now'>, job: JobRow): boolean => isMoving(job.stage) && io.now().getTime() - Date.parse(job.updated_at) > STALLED_MS

/** R-318 — whether a newer version has reached the job's site since it died: an upload Ghost accepted after the job's last touch, its
 *  own deploy's excepted. A read that fails answers no: the customer is told. */
async function overtaken(io: SettleIo, job: SiteJob): Promise<boolean> {
  try {
    const own = job.deploy_id === null ? null : await io.deploys.read(job.deploy_id, job.user_id)
    return (await io.limits.accepted({ siteId: job.site_id, userId: job.user_id, since: job.updated_at })).some((at) => at !== own?.accepted_at)
  } catch {
    return false
  }
}

/** STORY 7.31 — THE STALL RULE, for the wizard's poll and the nightly `prune-artifacts` alike: a deploy's job a killed invocation left
 *  moving has its deploy settled, is claimed off the stage it was read at to `failed`, and the customer told. True when this call moved
 *  it, so of two callers one does it all and the other nothing. The deploy goes FIRST (the Review): once the job is `failed` nothing
 *  looks at it again, so a row that cannot be settled throws and leaves it moving, for the next poll or night. The sentence is by the
 *  stage: from `uploading` on the theme may be on the site (`deploy_lost`); before it nothing was sent. Run checks (`queued`,
 *  `compiling`, `checking`) tells nobody, and neither does one a newer version has overtaken (R-318).
 *  ponytail: a Ship it killed while re-making a stale theme stands at Run checks' own stages, so it is settled and not told; a stage
 *  timing would tell them apart if it ever matters. */
export async function settleStalled(io: SettleIo, job: JobRow): Promise<boolean> {
  if (job.site_id === null || !isStalled(io, job)) return false
  const began = job.stage === 'uploading' || job.stage === 'activating'
  const error = began ? await lost(io, job as SiteJob) : deployError('deploy_infrastructure', { host: '' })
  if (!(await settleDeploy(io, job))) throw new Infra('deploy settle')
  if (!(await io.jobs.claim(job.id, job.user_id, job.stage, { stage: 'failed', error }))) return false
  if ((began || job.stage === 'snapshotting') && !(await overtaken(io, job as SiteJob))) await tell(io, job, 'failed')
  return true
}

/** R-316 — a failure of ours once the upload began: the theme may already be on the site */
const lost = async (io: Pick<SettleIo, 'limits' | 'log'>, job: SiteJob): Promise<DeployError> => deployError('deploy_lost', { host: await hostOfJob(io, job) })

/** What `clear` needs of the world — the nightly sweep builds no more than this (`app/api/cron/prune-artifacts`) */
export type AbandonIo = {
  deploys: Pick<DeployIo['deploys'], 'read' | 'remove'>
  artifacts: Pick<DeployIo['artifacts'], 'remove'>
  jobs: Pick<DeployIo['jobs'], 'update'>
  log: DeployIo['log']
}

/** A cancelled or abandoned job leaves nothing: the object first, then the `deploys` row (AD-29), then the job's stage. */
async function clear(io: AbandonIo, job: JobRow, c: Clock | null): Promise<void> {
  if (job.deploy_id !== null) {
    const deploy = await twice(io, 'deploy read', () => io.deploys.read(job.deploy_id as string, job.user_id))
    if (deploy?.artifact_path) await twice(io, 'artifact remove', () => io.artifacts.remove(deploy.artifact_path as string))
    if (deploy !== null) await twice(io, 'deploy remove', () => io.deploys.remove(deploy.id, job.user_id))
  }
  if (c === null) await twice(io, 'job cancel', () => io.jobs.update(job.id, job.user_id, { stage: 'cancelled', deploy_id: null }))
  else await c.end('cancelled', { deploy_id: null })
}

/** Between stages: a Cancel the customer pressed stops the work here. */
async function cancelled(io: DeployIo, job: JobRow, c: Clock): Promise<boolean> {
  const fresh = await twice(io, 'job read', () => io.jobs.read(job.id, job.user_id))
  if (fresh?.cancel_requested !== true) return false
  await clear(io, { ...job, deploy_id: fresh.deploy_id }, c)
  return true
}

const errorCtx = (read: ProjectRead | null, siteId: string, detail?: string) => ({
  host: read?.site == null ? '' : hostOf(read.site.url),
  ...(read?.site?.ghost_version ? { version: read.site.ghost_version } : {}),
  siteId,
  ...(detail === undefined ? {} : { detail }),
})

/** STORY 7.18b — `deploys.preflight`, from the compiled theme: every `.hbs` file that ships, `config.custom` as the emitted
 *  `package.json` carries it, FR-H2's guarded contexts (`noindex`), and the files that carry a free member ask's flag — the
 *  compile gates every free ask behind it, synthesised ones included (routine call 10). */
export function preflightFacts(theme: Pick<CompiledTheme, 'files' | 'noindex'>): PreflightFacts {
  const text = Object.entries(theme.files).filter((e): e is [string, string] => typeof e[1] === 'string')
  const pkg = theme.files['package.json']
  const custom = typeof pkg === 'string' ? (JSON.parse(pkg) as { config?: { custom?: Record<string, unknown> } }).config?.custom ?? null : null
  return {
    templates: text.map(([f]) => f).filter((f) => f.endsWith('.hbs')),
    custom,
    noindex: [...theme.noindex],
    freeAsks: text.filter(([f, body]) => f.endsWith('.hbs') && body.includes(ASK_FLAGS.free)).map(([f]) => f),
  }
}

/** STORY 7.29 — the quality verdict with the theme-size budget's finding first among its errors when the zip is over it, so a
 *  verdict over budget is blocked and its row is drawn first */
const weighed = (quality: QualityVerdict, over: ReturnType<typeof themeBudget>): QualityVerdict =>
  over === null ? quality : { blocked: true, errors: [budgetFinding(over), ...quality.errors], warnings: quality.warnings }

/** PRE-FLIGHT'S REFUSALS BEFORE ANY COMPILE, shared by Story 7.26's export: a right-to-left language ships only once acknowledged
 *  (FR-Q6 — Translations' Understood writes `rtl_ack_at`), and the routing (S9b's line, R-261's way out). Null: compile. */
function beforeCompile(read: ProjectRead, projectId: string, ctx: { host: string }): DeployError | null {
  if (isRtl(read.input.language ?? DEFAULT_LANGUAGE) && read.rtlAckAt === null) return deployError('rtl_unacknowledged', { ...ctx, projectId })
  if (read.routing.unreadable) return deployError('routes_unreadable', ctx)
  const problem = read.routing.problems[0]
  return problem === undefined ? null : { code: 'routes_invalid', message: DEPLOY_WORDS.routesLine(problem.line, problem.message) }
}

/** STORY 8.4 — what stops a run before any picture is downloaded: a page that names a deleted image, then the pictures over the budget */
const pictureGuard = (read: ProjectRead) =>
  read.missing.length > 0 ? imageGoneFinding(read.missing, read.names) : read.tooBig === null ? null : budgetFinding(read.tooBig)

/**
 * COMPILING AND CHECKING, on the job's row — Pre-flight's whole work, and Ship it's again when the artefact is stale. Ends
 * with the artefact stored on the `deploys` row and the answer `clean`, or the job failed or cancelled.
 */
async function compileAndCheck(io: DeployIo, job: SiteJob, c: Clock, existing: DeployRow | null): Promise<{ kind: 'clean'; deploy: DeployRow; read: ProjectRead } | { kind: 'stopped' }> {
  const at = { projectId: job.project_id, siteId: job.site_id, userId: job.user_id }
  // Story 7.21 — a re-made artefact starts with no drift verdict: the last check's record leaves with this first edge, so a
  // re-make that stops before the drift step never shows the old one beside its own findings (Story 7.21's Review)
  await c.drift(null)
  await c.enter('compiling')
  const read = await readProject(io, at)
  if (read === null || read.site === null) {
    await fail(io, job, c, { code: 'site_not_found', message: DEPLOY_WORDS.noSite })
    return { kind: 'stopped' }
  }
  const major = shipsTo(read.site.ghost_version)
  if (major === null) {
    await fail(io, job, c, deployError('ghost_version_unsupported', errorCtx(read, job.site_id)))
    return { kind: 'stopped' }
  }
  // Story 7.18b (FR-Q6) and the routing — server verdicts before any compile, so nothing is stored (`beforeCompile`, Story 7.26's
  // one helper, which the export asks too)
  const refused = beforeCompile(read, job.project_id, errorCtx(read, job.site_id))
  if (refused !== null) {
    await fail(io, job, c, refused)
    return { kind: 'stopped' }
  }

  const version = read.input.theme.version
  let deploy = existing
  if (deploy === null) {
    // Story 7.27a — the job's kind and the release this compile is built from (FR-J14: "advanced beyond" is a fact)
    const made = await twice(io, 'deploy insert', () => io.deploys.insert({
      project_id: job.project_id, user_id: job.user_id, site_id: job.site_id, version, theme_name: read.themeName, status: 'compiling',
      kind: job.kind ?? 'normal', library_version: releaseNow(io),
    }))
    deploy = made
    job.deploy_id = made.id
    await twice(io, 'job deploy', () => io.jobs.update(job.id, job.user_id, { deploy_id: made.id }))
  } else {
    // a stale artefact is re-made on the same row: the old object goes first
    if (deploy.artifact_path) await twice(io, 'artifact remove', () => io.artifacts.remove(deploy!.artifact_path as string))
    // Story 7.27a — re-made against the library as it stands now: its release, and no manifest until the new artefact is stored
    // Story 7.27c — and no fingerprint until then either
    // Story 7.30 — and no emitted templates until then (its checklist rows are replaced once it is stored)
    const reset = { status: 'compiling' as const, version, theme_name: read.themeName, artifact_path: null, artifact_bytes: null, gscan: null, quality: null, inputs_sha256: null, preflight: null, content_manifest: null, library_version: releaseNow(io), variant_manifest: null, edits_sha256: null, emitted_custom_templates: [] as string[] }
    await twice(io, 'deploy reset', () => io.deploys.update(deploy!.id, job.user_id, reset))
    deploy = { ...deploy, ...reset }
  }
  // Story 7.29 — the guard: the pictures alone are over the theme-size budget, so nothing was downloaded and nothing compiles — the
  // blocked verdict stored on the row, the check rows' path (`budgetFinding`). Story 8.4 — and a page that names a deleted image, the
  // same way and first (`imageGoneFinding`): Pre-flight and Ship it's re-make both come through here
  const finding = pictureGuard(read)
  if (finding !== null) {
    await twice(io, 'deploy blocked', () => io.deploys.update(deploy!.id, job.user_id, { status: 'failed', quality: { blocked: true, errors: [finding], warnings: [] } }))
    await fail(io, job, c, finding)
    return { kind: 'stopped' }
  }
  const hash = await io.hash(read.reads)
  // Story 7.27c — FR-C5's fingerprint of what the customer edits, over the very rows this compile reads
  const edits = await editsHash(read.edits)
  // Story 7.29 (the Review) — the pictures' objects, downloaded now that a compile follows and never by a read that compiles nothing
  await twice(io, 'pictures read', () => read.loadPictures())

  let theme: CompiledTheme
  try {
    theme = io.compile(read.input)
  } catch (e) {
    const error = refusalWords(e, { projectId: job.project_id, names: read.names, english: io.english })
    if (error.code === 'compile_failed') io.log('deploy: the compile threw', { project: job.project_id })
    await fail(io, job, c, error)
    return { kind: 'stopped' }
  }
  const zip = io.zip(theme.files)
  c.note('compiling', { bytes: zip.length })
  // Story 7.29 — the zip this would store, weighed (R-310)
  const over = themeBudget(theme.files, zip.length, theme)
  if (await cancelled(io, job, c)) return { kind: 'stopped' }

  await c.enter('checking')
  await twice(io, 'deploy checking', () => io.deploys.update(deploy!.id, job.user_id, { status: 'checking' }))
  const gscan = await io.gscan(theme.files, major)
  const quality = weighed(io.quality(theme.files, read.input), over)
  // Story 7.18b — the facts only the compile knows, kept beside the two verdicts (Pre-flight's warning rows read them)
  const preflight = preflightFacts(theme)
  if (await cancelled(io, job, c)) return { kind: 'stopped' }
  if (gscan.blocked || quality.blocked) {
    await twice(io, 'deploy blocked', () => io.deploys.update(deploy!.id, job.user_id, { status: 'failed', gscan, quality, preflight }))
    const first = gscan.errors[0] ?? quality.errors[0] ?? { code: 'theme_check_failed', message: DEPLOY_WORDS.fixErrors(1), level: 'error', fatal: false, refs: [] }
    await fail(io, job, c, first as Finding)
    return { kind: 'stopped' }
  }

  // nothing blocks: the artefact is stored, and only now (routine call 6) — with its content manifest (Story 7.21, FR-J16): every
  // file of the zip, hashed, each section partial fingerprinted by its layer's id from the compiler's record beside the files
  const path = `${job.project_id}/${deploy.id}.zip`
  await twice(io, 'artifact put', () => io.artifacts.put(path, zip))
  const content_manifest = await contentManifest(theme.files, theme.sections)
  // Story 7.27a — and FR-J14's variant manifest: every section the theme draws, from the compiler's own record
  // Story 7.27c — and the fingerprint of what the customer edits, the record a compatibility redeploy is judged against
  // Story 7.30 — and every custom template it ships (FR-I6's checklist reads it; the sketch lists every one)
  const patch = { gscan, quality, preflight, artifact_path: path, artifact_bytes: zip.length, inputs_sha256: hash, settings_snapshot: read.site?.site_settings ?? null, content_manifest, variant_manifest: theme.placed, edits_sha256: edits, emitted_custom_templates: emittedOf(preflight.templates) }
  await twice(io, 'deploy stored', () => io.deploys.update(deploy!.id, job.user_id, patch))
  deploy = { ...deploy, ...patch }
  // Story 7.30 — the checklist's rows, beside the patch: the files no route names (R-312). Bookkeeping — a failed write is logged and
  // the deploy goes on with no card
  const files = checklistFiles(preflight.templates, read.input.routed ?? [])
  await twice(io, 'checklist', () => io.checklist({ deployId: deploy!.id, userId: job.user_id, siteId: job.site_id, files }))
    .catch(() => io.log('deploy: the template checklist was not written', { job: job.id }))
  // Story 7.21 — the drift check, still inside `checking`; a Cancel pressed while it read is honoured after it, as today
  await driftStep(io, job, c, read, deploy.id)
  if (await cancelled(io, job, c)) return { kind: 'stopped' }
  return { kind: 'clean', deploy, read }
}

/**
 * STORY 7.21 — THE DRIFT CHECK (FR-J16, D3), inside `checking`, once nothing blocked and the artefact is stored. Its record rides
 * the next edge (`stage_timings.drift`); it never fails the job — every Ghost answer and every unzip failure is a cause and the
 * deploy goes on (D3b). Only our own store and database follow AD-20's retry rule (`twice`).
 *   - NO BINDING (`read.bound`, this project × site): a first deploy — no read and no record. No baseline, or one whose manifest
 *     is null (a deploy made before this story): the same, as a first deploy.
 *   - THE BASELINE is R-287's: the newest upload Ghost accepted from this project to this site (`deploys.baseline`).
 *   - THE LIVE SIDE is the theme under the BOUND name, active or not — the active theme is never read.
 *   - FOUND: the live zip is kept at `{projectId}/live/{siteId}.zip` (overwriting) BEFORE the record, so D3a's Download always has
 *     the zip this check read — unless it is past `LIVE_COPY_MAX_BYTES` (Story 7.22, DW-396): then nothing is put, the record says
 *     `kept: false`, and D3a draws no Download.
 *   - THE READ AND THE COMPARISON are `compareLive`, below — one function since Story 7.23a, shared with the check before a Roll
 *     back (R-291); this step keeps the baseline, the layers' current names, the live copy's key and the record's edges.
 */
async function driftStep(io: DeployIo, job: SiteJob, c: Clock, read: ProjectRead, own: string): Promise<void> {
  // no record yet: `compileAndCheck` cleared the last check's at its first edge
  if (read.bound === null) return
  const baseline = await twice(io, 'drift baseline', () => io.deploys.baseline({ projectId: job.project_id, siteId: job.site_id, userId: job.user_id, except: own }))
  if (baseline === null || baseline.content_manifest === null || typeof baseline.content_manifest !== 'object') return
  await c.drift({ kind: 'reading' })
  // each partial by its layer's CURRENT name: the instance its fingerprint names, in the docs this check compiled
  const layers: Record<string, string> = {}
  for (const doc of [...Object.values(read.input.templates), ...Object.values(read.input.pageTwo ?? {})]) {
    for (const i of doc.instances) if (i.layerName.trim() !== '') layers[i.instanceId] = i.layerName
  }
  const answer = await compareLive(io, {
    siteId: job.site_id, userId: job.user_id, theme: read.bound, route: ROUTE, since: versionNumber(baseline.version), manifest: baseline.content_manifest,
    names: { layers, canvases: read.names }, at: { job: job.id },
    made: () => io.deploys.made({ projectId: job.project_id, siteId: job.site_id, userId: job.user_id, except: own }),
  })
  if ('bytes' in answer) await twice(io, 'live copy', () => io.artifacts.put(liveCopyPath(job.project_id, job.site_id), answer.bytes, { replace: true }))
  await c.drift(answer.record)
}

/**
 * STORY 7.23a (R-291) — THE ONE COMPARISON both drift checks run: Ship it's (`driftStep`, inside `checking`) and the History
 * drawer's before a Roll back (`server/deploy/put-back.ts`' `checkBeforePutBack`). It reads the theme under the frozen name with
 * the Staff Access Token (`io.liveTheme`) and compares it with the baseline's manifest; it never throws — every Ghost answer and
 * every unzip failure is a cause (D3b), and the deploy or the Roll back goes on:
 *   - a throw: the chokepoint's `credential_missing` is `no_token`, anything else `unreachable`;
 *   - Ghost's 401 `token_refused`, 403 `role`, 400 or 404 `missing` (R-288), anything else `unreachable` with its status;
 *   - a zip that will not unzip: `unreadable`;
 *   - nothing different: D3c's `clean` since the baseline's version — and, Story 7.32, different from it but exactly a version Inflozo
 *     made (`made`, asked only then): `clean` since that one (`madeSince`);
 *   - else D3a's `found`, each file labelled by `labelOf` — a partial by its layer's CURRENT name where `names` holds it (Ship it
 *     compiled the docs), else by the name the manifest kept (the History check reads no working document).
 * A FOUND drift within `LIVE_COPY_MAX_BYTES` hands back the bytes it read, for the caller to keep under ITS key before it records,
 * so D3a's Download always serves the zip this read; past the size it hands back none and the record says `kept: false` (DW-396).
 * `at` names the caller's row in the logs.
 */
export async function compareLive(
  io: Pick<DeployIo, 'liveTheme' | 'log'>,
  a: {
    siteId: string; userId: string; theme: string; route: string; since: number; manifest: ContentManifest
    names?: Parameters<typeof labelOf>[2]; at: Record<string, string>
    made: () => Promise<readonly MadeVersion[]>
  },
): Promise<{ record: Exclude<DriftRecord, { kind: 'reading' }> } | { record: Extract<DriftRecord, { kind: 'found' }>; bytes: Uint8Array }> {
  const { theme, since, manifest } = a
  const unverified = (cause: DriftCause, status?: number) => ({ record: { kind: 'unverified' as const, cause, theme, ...(status === undefined ? {} : { status }) } })
  let answer: SnapshotAnswer
  try {
    answer = await io.liveTheme({ siteId: a.siteId, userId: a.userId, name: theme, route: a.route })
  } catch (e) {
    const code = (e as { name?: string; code?: string } | null)?.name === 'AdminError' ? (e as { code?: string }).code : undefined
    // a throw that is not the chokepoint's keeps its name and the head of its message, as the unzip's does (Story 7.21's Review)
    const why = code === undefined ? { name: String((e as Error | null)?.name ?? typeof e), why: String((e as Error | null)?.message ?? e).slice(0, 120) } : {}
    io.log('deploy: the live theme was not read', { ...a.at, code, ...why })
    return unverified(code === 'credential_missing' ? 'no_token' : 'unreachable')
  }
  if (!answer.ok) {
    io.log('deploy: Ghost did not hand over the live theme', { ...a.at, status: answer.status })
    // R-288: a theme the site no longer holds is Ghost's 400 "Please select a valid theme." — `getZip`'s one refusal (storage.js:43-50
    // in 6.58.0, :35-42 in 5.130.6; executed on T1, MEASUREMENTS §90); a 404 from anything in front of Ghost is read the same
    const gone = answer.status === 400 || answer.status === 404
    return answer.status === 401 ? unverified('token_refused') : answer.status === 403 ? unverified('role') : gone ? unverified('missing') : unverified('unreachable', answer.status)
  }
  let live: Record<string, { sha256: string }>
  try {
    live = await liveManifest(unzipTheme(answer.bytes))
  } catch (e) {
    io.log('deploy: the live theme could not be read', { ...a.at, why: String((e as Error | null)?.message ?? e).slice(0, 120) })
    return unverified('unreadable')
  }
  const diff = compareManifests(manifest, live)
  if (sameFiles(diff)) return { record: { kind: 'clean', since } }
  const ours = await madeSince(io, a, live)
  if (ours !== null) return { record: { kind: 'clean', since: ours } }
  const names = a.names ?? {}
  const kept = (path: string, kind: 'changed' | 'removed'): DriftFile => {
    const entry = manifest[path] as ManifestEntry | undefined
    return { path, label: labelOf({ path, ...(entry === undefined ? {} : { entry }) }, kind, names), ...(entry?.category === undefined ? {} : { category: entry.category }) }
  }
  const record: Extract<DriftRecord, { kind: 'found' }> = {
    kind: 'found', since, theme,
    changed: diff.changed.map((p) => kept(p, 'changed')),
    added: diff.added.map((path) => ({ path, label: labelOf({ path }, 'added', names) })),
    removed: diff.removed.map((p) => kept(p, 'removed')),
  }
  // Story 7.22 (DW-396): a live zip past the store's own size is not kept — a put the store refuses would refuse again on the retry
  // and fail the Pre-flight that found the drift. The record says so, D3a draws no Download, and the Pre-flight goes on
  if (answer.bytes.length > LIVE_COPY_MAX_BYTES) {
    io.log('deploy: the live theme is past the live copy\'s size, not kept', { ...a.at, bytes: answer.bytes.length })
    return { record: { ...record, kept: false } }
  }
  return { record, bytes: answer.bytes }
}

const sameFiles = (d: ReturnType<typeof compareManifests>): boolean => d.changed.length + d.added.length + d.removed.length === 0

/** STORY 7.32 (DW-397) — DRIFT IS ASSERTED ONLY AGAINST FILES INFLOZO DID NOT WRITE: the newest version made for the site that the live
 *  files match exactly, or null. An upload Ghost kept and Inflozo recorded `failed`, or a Roll back History could not record, leaves the
 *  site holding a version that is not the baseline; an exact match is the proof whatever its row says, and such a site holds no edit of
 *  the customer's. Versions that cannot be read are no match: the drift is reported, and it is logged. */
async function madeSince(io: Pick<DeployIo, 'log'>, a: Pick<Parameters<typeof compareLive>[1], 'made' | 'at'>, live: Parameters<typeof compareManifests>[1]): Promise<number | null> {
  try {
    const match = (await twice(io, 'versions made', a.made)).find((v) => sameFiles(compareManifests(v.content_manifest, live)))
    return match === undefined ? null : versionNumber(match.version)
  } catch {
    io.log('deploy: the versions made for the site were not read', a.at)
    return null
  }
}

// ── the doors ───────────────────────────────────────────────────────────────────────────────────────────────────────

/** STORY 7.22 (DW-380) — `start()`'s abandon, for the nightly sweep: a check resting at `awaiting_ship` that nothing can ship any
 *  more (its project now links another site, or none) is cancelled and leaves nothing — its object, then its deploy row, then the
 *  job `cancelled`, exactly as a new Pre-flight abandons a resting check on the same site */
export const abandon = (io: AbandonIo, job: JobRow): Promise<void> => clear(io, job, null)

/** A NEW PRE-FLIGHT'S ROW, before any work (AD-20: the row exists from `queued`). Any older check of this project to this
 *  site resting at `awaiting_ship` is ABANDONED first — cancelled, its deploy and object deleted. STORY 7.25 (DW-373): one still
 *  moving through Pre-flight is FLAGGED through `cancel()`, so it stops at its next edge and leaves nothing, exactly as after a
 *  Cancel — never handed back, since its results would be for inputs the customer has just changed. One that reached
 *  `awaiting_ship` between the read and the flag is abandoned as a resting one. A flagged job still counts in the budget, as every
 *  Pre-flight's row does, whether or not it got as far as compiling (the Review, 2026-11-27: one flagged at `queued` never does);
 *  Ship it's stale re-make compiles on its own row again and is not counted twice — the site's limit bounds it. */
export async function start(a: { projectId: string; siteId: string; userId: string; kind?: DeployKind }, io: DeployIo): Promise<JobRow> {
  for (const old of await twice(io, 'resting read', () => io.jobs.resting(a))) {
    if (old.stage === 'awaiting_ship') await clear(io, old, null)
    // AD-20: the flag's reads are retried once, as every other read here (the Review, 2026-11-27)
    else if (!(await twice(io, 'flag moving', () => cancel({ jobId: old.id, userId: old.user_id }, io)))) {
      const now = await twice(io, 'job read', () => io.jobs.read(old.id, old.user_id))
      if (now?.stage === 'awaiting_ship') await clear(io, now, null)
    }
  }
  // Story 7.27a — the job carries its kind: `library_update` when the route's consent check let it start over pending updates
  return twice(io, 'job insert', () => io.jobs.insert({ project_id: a.projectId, user_id: a.userId, site_id: a.siteId, kind: a.kind ?? 'normal' }))
}

/** PRE-FLIGHT (Run checks): `queued → compiling → checking → awaiting_ship`, the artefact stored only when nothing blocks. */
export async function preflight(a: { jobId: string; userId: string }, io: DeployIo): Promise<void> {
  const job = await firstRead(io, a)
  if (job === null || job.stage !== 'queued') return
  const c = clock(io, job)
  try {
    if (job.cancel_requested) return void (await clear(io, job, c))
    const done = await compileAndCheck(io, job, c, null)
    if (done.kind !== 'clean') return
    await c.end('awaiting_ship')
    // a Cancel that landed after the last edge's read and before this write (the review, 2026-10-19): `cancel` only sets the
    // flag while the row still stands in a cancellable stage, so asked once more here, nothing it set is ever lost
    await cancelled(io, job, c)
  } catch (e) {
    await failInfra(io, job, c, e)
  }
}

/** A door's first read, under AD-20's rule; null when the row is not there or cannot be read twice (a stalled row is
 *  `view`'s to fail, since nothing can be written to a row that cannot be read) — and, since Story 7.26, null for an export's row,
 *  which has no site and is never a deploy door's */
const firstRead = (io: DeployIo, a: { jobId: string; userId: string }): Promise<SiteJob | null> =>
  twice(io, 'job read', () => io.jobs.read(a.jobId, a.userId)).then((j) => (j === null || j.site_id === null ? null : (j as SiteJob))).catch(() => null)

/** The last word on a throw no stage answered: infrastructure, said as ours — Story 7.26's export hands its own sentence
 *  (`EXPORT_WORDS.infrastructure`), and Story 7.31 `lost`'s once an upload began. Never throws itself. */
async function failInfra(io: DeployIo, job: JobRow, c: Clock, e: unknown, infra: DeployError = deployError('deploy_infrastructure', { host: '' })): Promise<void> {
  io.log('deploy: the job failed', { job: job.id, stage: c.stage, infra: isInfra(e) ? 1 : 0 })
  // Story 7.32: ours inside an activation leaves its outcome unknown (R-320)
  if (c.stage === 'activating') c.note('activating', { lost: true })
  // a stored doc the editor's door refuses is our fault in the compile's words; anything else is infrastructure — and so is that one
  // once the theme may be on the site (Re-activate's read), because the compile's words say nothing reached it
  const error = e instanceof Ours && infra.code !== 'deploy_lost' ? refusalWords(e.thrown, { projectId: job.project_id }) : infra
  try {
    await fail(io, job, c, error)
  } catch {
    io.log('deploy: the failure could not be written', { job: job.id })
  }
}

/** SHIP IT: the same row, from `awaiting_ship` — re-made first only when stale — then, at the site's FIRST upload, `snapshotting`
 *  (Story 7.20a, FR-J13: the live theme archived before anything replaces it), then `uploading`, `activating` when Deploy &
 *  activate was chosen, the routes step, and `done`.
 *
 *  STORY 7.20a — THE CAPTURE'S RULE. It runs while no project of the user's has a binding for the job's site (`siteBound`), in
 *  either mode, and re-captures — replacing the site's earlier row — until that first binding exists; after it, no deploy
 *  captures (a disconnect and reconnect keeps both). A capture that does not finish UPLOADS NOTHING: the job rests back at
 *  `awaiting_ship` with the capture's answer in `error` (B12b). `withoutSnapshot` is B12b's Deploy without a snapshot: no
 *  capture, `stage_timings.snapshotting = { skipped: true }`. A Cancel pressed during the capture (B12a's, `CANCELLABLE`) is read
 *  after it and before the upload. Re-activate never captures. */
/*  STORY 7.21 — OVERWRITE ONLY ON THE CUSTOMER'S WORD. A Pre-flight that found drift (`stage_timings.drift`, D3a) ships only with
 *  `overwrite` — the route answers 409 without it, and this asks again: unmoved, it does nothing; after a stale re-make, whose
 *  check runs again, a found drift without it rests the job at `awaiting_ship` with no error (D3a, from the new record). A
 *  hand edit made between Run checks and Ship it is missed when nothing is stale (the spec's ponytail: a second download on every
 *  ship to close a minutes-wide window). */
/*  STORY 7.25 — UNDER THE SITE'S LOCK (`underLock`): the row read for the key, then everything — the row read again, the cancel
 *  check, R-264 (a), the deploy read, DW-374's link re-read, the project read with 7.24's held names, the stale re-make, the
 *  capture, the upload, the bind, the activation and the routes step — unchanged and in order inside it. So a second ship to the
 *  same Ghost (a second project, a second account) reads the first one's binding and re-makes under the next free name, a switch
 *  that came first is seen by the link re-read, and a Roll back waits. */
export async function ship(a: { jobId: string; userId: string; mode: Mode; withoutSnapshot?: boolean; overwrite?: boolean }, io: DeployIo): Promise<void> {
  const job = await firstRead(io, a)
  if (job === null || job.stage !== 'awaiting_ship' || job.deploy_id === null) return
  await tell(io, job, await underLock(io, job, () => shipHeld(a, io), false))
}

/** Ship it's work, inside the lock: the row read again (a double press's first invocation may have moved it while this one waited).
 *  Answers how this invocation ended the job (Story 7.31) */
async function shipHeld(a: Parameters<typeof ship>[0], io: DeployIo): Promise<Ended> {
  const job = await firstRead(io, a)
  if (job === null || job.stage !== 'awaiting_ship' || job.deploy_id === null) return null
  const c = clock(io, job)
  await shipSteps(a, io, job, c)
  return c.ended
}

async function shipSteps(a: Parameters<typeof ship>[0], io: DeployIo, job: SiteJob, c: Clock): Promise<void> {
  const at = { projectId: job.project_id, siteId: job.site_id, userId: job.user_id }
  let read: ProjectRead | null = null
  // Story 7.31 (DW-376): whether the upload began. The stage does not say it — `uploading` is claimed before the zip is read back
  let began = false
  try {
    // a Cancel that reached the row on its way to awaiting_ship is honoured, never shipped over
    if (job.cancel_requested) return void (await clear(io, job, c))
    // R-264 (a), asked again on this invocation: a Deploy only that would go live at once is never uploaded — the job rests
    if (a.mode === 'upload' && (await twice(io, 'live project', () => uploadOnlyRefused(at, io)))) return
    let deploy = await twice(io, 'deploy read', () => io.deploys.read(job.deploy_id as string, job.user_id))
    if (deploy === null || deploy.artifact_path === null) return void (await fail(io, job, c, deployError('deploy_infrastructure', { host: '' })))
    // DW-374 (R-269): the project's link, read NOW — a project switched or moved away since its Pre-flight sends nothing, and
    // says which sites. Before the claim, so a refused Ship it leaves no stage it never entered
    const moved = await linkRefusal(io, job)
    if (moved !== null) return void (await fail(io, job, c, moved))
    read = await readProject(io, at)
    if (read === null) return void (await fail(io, job, c, { code: 'site_not_found', message: DEPLOY_WORDS.noSite }))
    const stale = (await io.hash(read.reads)) !== deploy.inputs_sha256
    // Story 7.27a — a stale re-make compiles against the library as it stands NOW. A release since the one the checks were built
    // from (and the customer consented to) that touches what the site carries is never shipped unasked: nothing is uploaded, and
    // the checks run again, where the route's 409 lists what changed. Before the claim, as DW-374's refusal, so no stage is entered
    if (stale && (await libraryMoved(io, job, deploy, read))) return void (await fail(io, job, c, deployError('library_update', { host: '' })))
    // Story 7.27c — a compatibility redeploy is asked again at EVERY Ship it (the review: not only a stale one — an edit synced
    // between the route's verdict and Pre-flight's read is in the artefact while its hash is unmoved, and a Roll back since moves
    // the baseline): nothing edited since the baseline and nothing but the fix pending — the stored artefact's own fingerprint, or
    // a stale one's rows as they stand — else it is no longer only the fix, and nothing is uploaded (the checks again are the
    // ordinary deploy, which asks). An app release alone leaves it the fix, and it ships as `compat_redeploy`
    if (job.kind === 'compat_redeploy' && !(await stillCompat(io, job, deploy, read.preset, stale ? await editsHash(read.edits) : deploy.edits_sha256 ?? null))) {
      return void (await fail(io, job, c, deployError('compat_changed', { host: '' })))
    }
    // Story 7.21 — the server is the control: a found drift is never shipped over without the customer's word
    if (!stale && job.stage_timings?.drift?.kind === 'found' && a.overwrite !== true) return
    // Story 7.20a — the site's first upload, per site record: archive the live theme first, unless B12b's Deploy without a
    // snapshot said not to
    const first = !(await twice(io, 'site bound', () => io.siteBound({ siteId: job.site_id, userId: job.user_id })))
    const capture = first && a.withoutSnapshot !== true
    if (first && !capture) c.snapshot({ skipped: true })
    // a re-ship after B12b starts the archive's record afresh: a stale artefact recompiles first, and the failed capture's `at`
    // left standing would name a compile or check failure "Archiving … failed" (the review, 2026-10-26)
    if (capture) delete c.timings.snapshotting
    // one Ship it per row: the invocation that moves it off `awaiting_ship` ships; a second press's finds it moved. A capture's
    // earlier answer (B12b) is cleared by the same write
    if (!(await c.claim(stale ? 'compiling' : capture ? 'snapshotting' : 'uploading', { error: null }))) return
    if (stale) {
      const again = await compileAndCheck(io, job, c, deploy)
      if (again.kind !== 'clean') return
      deploy = again.deploy
      read = again.read
      // Story 7.27c (the review) — the re-made artefact judged by its own fingerprint: an edit synced after the re-ask above and
      // before the re-make's read is in it, and is never shipped as the fix
      if (job.kind === 'compat_redeploy' && !(await stillCompat(io, job, deploy, read.preset, deploy.edits_sha256 ?? null))) {
        return void (await fail(io, job, c, deployError('compat_changed', { host: '' })))
      }
      // Story 7.21 — re-made and re-read: a drift found now, without the customer's word, rests on D3a and ships nothing
      if (c.timings.drift?.kind === 'found' && a.overwrite !== true) return void (await c.end('awaiting_ship', { error: null }))
      await c.enter(capture ? 'snapshotting' : 'uploading')
    }
    if (capture) {
      const got = await io.snapshot({ siteId: job.site_id, userId: job.user_id, route: ROUTE, progress: (p) => c.progress(p) })
      if (!got.ok) {
        // B12a's Cancel, pressed while a capture that then failed was running, is honoured here — left on the row, B12b's next
        // press would find it and clear a Ship it the customer asked for (the review, 2026-10-26)
        if (await cancelled(io, job, c)) return
        // nothing uploaded, nothing bound: the job rests where Ship it found it, with the capture's answer for B12b
        io.log('deploy: the capture did not finish', { job: job.id, code: got.code, status: got.status })
        return void (await c.end('awaiting_ship', { error: snapshotError(got.code, got.request, got.status) }))
      }
      // a marked theme is written at once, as the capture's own progress is — with the next edge alone, B12a's row 2 could
      // never say "No snapshot needed" before S8c took over
      if ('marked' in got) await c.progress({ marked: true })
      else c.snapshot({ theme: got.theme, version: got.version, bytes: got.bytes })
      // B12a's Cancel, read after the capture and before the upload — the row the capture wrote stays (it IS the live theme)
      if (await cancelled(io, job, c)) return
      await c.enter('uploading')
    }
    const bytes = await twice(io, 'artifact get', () => io.artifacts.get(deploy!.artifact_path as string))
    began = true
    const posted = await sendUpload(io, { siteId: job.site_id, themeName: deploy.theme_name, bytes, route: ROUTE })
    const ctx = errorCtx(read, job.site_id)
    // ours is `deploy_lost` from here on: the chokepoint's own audit write can throw after Ghost took the theme
    if ('thrown' in posted) return void (await fail(io, job, c, deployError(posted.thrown === 'ghost_unreachable' ? posted.thrown : 'deploy_lost', ctx)))
    const upload = uploadAnswer(posted)
    if ('failed' in upload) {
      if (upload.failed === 'ghost_plan_refused') await twice(io, 'capability', () => io.capability({ siteId: job.site_id, userId: job.user_id, refused: true }))
      return void (await fail(io, job, c, deployError(upload.failed, { ...ctx, ...(upload.detail === undefined ? {} : { detail: upload.detail }) })))
    }
    // accepted: the name is claimed at the first upload Ghost accepts (deploy-only included), then the deploy is `uploaded`
    if (read.bound === null) {
      const bound = await twice(io, 'bind', () => io.bind({ projectId: job.project_id, siteId: job.site_id, userId: job.user_id, themeName: deploy!.theme_name, at: io.now().toISOString() }))
      if (bound === 'taken') return void (await fail(io, job, c, deployError('deploy_running', ctx)))
    }
    // Story 7.26 (FR-Q2): the shipped setting keys freeze at the upload Ghost accepts, before either ending. Ghost already holds the
    // theme, so this is bookkeeping: a stamp that fails twice is logged, never the job's failure
    const shipped = Object.keys(deploy.preflight?.custom ?? {})
    await twice(io, 'freeze', () => io.freeze({ projectId: job.project_id, userId: job.user_id, keys: shipped, at: io.now().toISOString() }))
      .catch(() => io.log('deploy: the setting keys were not frozen', { job: job.id }))
    // Story 7.30 (DW-423): the custom templates Ghost now holds are names this project has deployed — never reusable (FR-I3). The same
    // bookkeeping: logged, never the job's failure
    await twice(io, 'template names', () => io.deployedNames({ projectId: job.project_id, userId: job.user_id, files: deploy!.emitted_custom_templates ?? [] }))
      .catch(() => io.log('deploy: the deployed template names were not written', { job: job.id }))
    // clearing a refused plan's mark is bookkeeping: Ghost has the theme, so a failed write is logged, never the job's failure
    await twice(io, 'capability', () => io.capability({ siteId: job.site_id, userId: job.user_id, refused: false })).catch(() => io.log('deploy: the capability mark was not cleared', { job: job.id }))
    // R-264 (b): Ghost's answer says the upload is ALREADY live — it replaced the active theme's files under the frozen name
    // and made them live (`storage.js`' `activateFromAPIOverride`) — so the deploy is live, no activation is sent, routes are
    // offered and the ending is Live, whichever mode was chosen
    if (upload.active) return void (await goLive(io, job, c, deploy, true))
    // Story 7.23a (DW-400): Ghost took these files now — the version's place in the list, the prune and the drift baseline
    await twice(io, 'deploy uploaded', () => io.deploys.update(deploy!.id, job.user_id, { status: 'uploaded', activated: false, accepted_at: io.now().toISOString() }))
    await pruneAfter(io, job)
    if (a.mode === 'upload') return void (await c.end('done', { error: null }))
    await activateStep(io, job, c, deploy, read)
  } catch (e) {
    await failInfra(io, job, c, e, began ? await lost(io, job) : undefined)
  }
}

/** STORY 7.27a — Ship it's stale re-make asks it: has a release landed since the one this deploy was built from that touches what
 *  the site carries (its baseline's manifest, the project's preset, a part every theme carries)? No baseline — a first deploy to
 *  the site — has nothing live to change */
async function libraryMoved(io: DeployIo, job: SiteJob, deploy: DeployRow, read: ProjectRead): Promise<boolean> {
  const log = io.changelog ?? CHANGELOG
  const since = releaseOf(deploy.library_version)
  if (since >= libraryVersion(log)) return false
  const base = await twice(io, 'library baseline', () => io.deploys.baseline({ projectId: job.project_id, siteId: job.site_id, userId: job.user_id, except: deploy.id }))
  return base !== null && pendingEntries({ since, manifest: base.variant_manifest, preset: read.preset }, log).length > 0
}

/** STORY 7.27c — Ship it of a `compat_redeploy` job asks FR-C5's rule again (`compatOn`), over its baseline (the newest accepted
 *  upload but its own deploy) and `edits`, the fingerprint of what would ship: the stored artefact's, or a stale re-make's rows */
async function stillCompat(io: DeployIo, job: SiteJob, deploy: DeployRow, preset: string | null, edits: string | null): Promise<boolean> {
  const baseline = await twice(io, 'compat baseline', () => io.deploys.baseline({ projectId: job.project_id, siteId: job.site_id, userId: job.user_id, except: deploy.id }))
  // connected: Ship it's read found the site (`compileInputOf` reads no disconnected one, and answers null)
  return (await compatOn({ connected: true, baseline, preset, edits: async () => edits }, io.changelog ?? CHANGELOG))?.compat === true
}

/** STORY 7.25 — A DOOR'S WORK UNDER ITS SITE'S LOCK (`io.lock`, keyed on the job's site). Not held within `LOCK_WAIT_MS` — or the
 *  lock not taken at all (no connection: ours) — the row is CLAIMED off the stage it was read at to `failed`, and only when this call
 *  moved it is anything more written: its deploy settled (Ship it's `failed`; Re-activate's stays `uploaded`). A row another
 *  invocation moved meanwhile (a double press) is left alone. Nothing is sent to Ghost, and the wait is never retried. The work
 *  never throws (each door's own `failInfra` answers), so a throw here is the lock's own. STORY 7.31: it answers how this invocation
 *  ended the job, and `uploaded` says the theme reached Ghost before this door (Re-activate), so a failure of ours is `deploy_lost`. */
async function underLock(io: DeployIo, job: SiteJob, work: () => Promise<Ended>, uploaded: boolean): Promise<Ended> {
  let error: DeployError
  try {
    const got = await io.lock(job.site_id, work)
    if (got.held) return got.value
    io.log('deploy: the site\'s lock was not held in time', { job: job.id })
    error = deployError('deploy_running', { host: '' })
  } catch (e) {
    io.log('deploy: the site\'s lock could not be taken', { job: job.id, code: (e as { code?: string } | null)?.code })
    error = uploaded ? await lost(io, job) : deployError('deploy_infrastructure', { host: '' })
  }
  try {
    if (!(await twice(io, 'lock refusal', () => io.jobs.claim(job.id, job.user_id, job.stage, { stage: 'failed', error })))) return null
  } catch {
    io.log('deploy: the lock\'s refusal could not be written', { job: job.id })
    return null
  }
  await settleDeploy(io, job)
  return 'failed'
}

/** the hour both counts read, as `since` */
const hourBefore = (now: Date): string => new Date(now.getTime() - HOUR_MS).toISOString()

/** STORY 7.25 — FR-J11 AT SHIP IT: the site record's uploads Ghost accepted in the last hour (`deploys.accepted_at` — Roll backs
 *  included), at `SITE_DEPLOYS_PER_HOUR` refused with the minutes until the next; an exempt record (`deploy_rate_limit_exempt`,
 *  §4's targets) never. Null: Ship it may go. Refused at the route, before any work, so the job keeps resting at `awaiting_ship`
 *  with its checked artefact and Ship it works again once the minutes pass. Per site RECORD, never per address: the exemption and
 *  every scope are per record, and a per-address count would let one account spend another's limit. A read that fails throws
 *  (the route's 502). Re-activate, History's put-back, Restore original and Cancel never ask: they compile nothing, and they are
 *  the way back. */
export async function siteLimit(a: { siteId: string; userId: string }, io: Pick<DeployIo, 'limits' | 'now'>): Promise<DeployError | null> {
  const site = await io.limits.site(a)
  if (site?.exempt === true) return null
  const now = io.now()
  const minutes = overLimit(await io.limits.accepted({ ...a, since: hourBefore(now) }), SITE_DEPLOYS_PER_HOUR, now)
  return minutes === null ? null : deployError('deploy_rate_limited', { host: hostOf(site?.url ?? ''), minutes })
}

/** STORY 7.25 — R-295'S COMPILE BUDGET AT RUN CHECKS: the account's jobs started in the last hour (`deploy_jobs.started_at`, any site
 *  or none), at `ACCOUNT_COMPILES_PER_HOUR` refused with the minutes until the next — and a log line naming the account, so a runaway
 *  is visible. Null: the Pre-flight may start. Billing hygiene, never capacity, and one budget on every plan. A read that fails
 *  throws (the route's 502). Story 7.26's export asks it first, on its own job row. */
export async function compileBudget(a: { userId: string; for?: 'export' }, io: Pick<DeployIo, 'limits' | 'now' | 'log'>): Promise<DeployError | null> {
  const now = io.now()
  const minutes = overLimit(await io.limits.started({ userId: a.userId, since: hourBefore(now) }), ACCOUNT_COMPILES_PER_HOUR, now)
  if (minutes === null) return null
  io.log('deploy: compile budget reached', { user: a.userId, minutes })
  // Story 7.26: the same code and count, said in the export's words when the export asks (the log line unchanged)
  return deployError('compile_budget', { host: '', minutes, ...(a.for === 'export' ? { for: 'export' as const } : {}) })
}

/** DW-374 (R-269) — THE PROJECT'S LINK, READ NOW: null while it is still the job's site, else the refusal naming the site the
 *  project now ships to and the one it left (or the one alone, when it is linked to none). Ship it and Re-activate both ask it,
 *  so a theme only ever goes to — or goes live on — the project's current site. */
async function linkRefusal(io: DeployIo, job: SiteJob): Promise<DeployError | null> {
  const link = await twice(io, 'link', () => io.link({ projectId: job.project_id, siteId: job.site_id, userId: job.user_id }))
  if (link.now !== null && link.now.id === job.site_id) return null
  const was = hostOf(link.was ?? '')
  return link.now === null ? deployError('site_unlinked', { host: was }) : deployError('site_changed', { host: was, to: hostOf(link.now.url) })
}

/** RE-ACTIVATE (D2e's and D2f's button): the uploaded deploy of a job that ended `done` (or failed at activating), activated.
 *  STORY 7.25: everything after its first read under the site's lock, as Ship it's; not held, the job is `failed` with
 *  `deploy_running` and the deploy stays `uploaded` (D2e's Re-activate still offered). */
export async function activate(a: { jobId: string; userId: string }, io: DeployIo): Promise<void> {
  const job = await firstRead(io, a)
  if (job === null || job.deploy_id === null || (job.stage !== 'done' && job.stage !== 'failed')) return
  // only an UPLOADED deploy is Re-activate's, as `activateHeld` asks again inside: a stray press on a live one, or on a check that
  // failed its gate, is never failed `deploy_running` by a wait it should not have had (the Review, 2026-11-27). A read that fails
  // twice leaves it to the work, which answers it as before
  const deploy = await twice(io, 'deploy read', () => io.deploys.read(job.deploy_id as string, job.user_id)).catch(() => undefined)
  if (deploy !== undefined && deploy?.status !== 'uploaded') return
  await tell(io, job, await underLock(io, job, () => activateHeld(a, io), true))
}

async function activateHeld(a: { jobId: string; userId: string }, io: DeployIo): Promise<Ended> {
  const job = await firstRead(io, a)
  if (job === null || job.deploy_id === null || (job.stage !== 'done' && job.stage !== 'failed')) return null
  const c = clock(io, job)
  await activateSteps(io, job, c)
  return c.ended
}

async function activateSteps(io: DeployIo, job: SiteJob, c: Clock): Promise<void> {
  try {
    const deploy = await twice(io, 'deploy read', () => io.deploys.read(job.deploy_id as string, job.user_id))
    if (deploy === null || deploy.status !== 'uploaded') return
    // DW-374 at Re-activate too (the Review, 2026-10-19): a theme goes live only on the project's CURRENT site — never on one
    // another project took since the upload. The theme stays uploaded where it is; nothing is sent
    const moved = await linkRefusal(io, job)
    if (moved !== null) return void (await fail(io, job, c, moved))
    const read = await readProject(io, { projectId: job.project_id, siteId: job.site_id, userId: job.user_id })
    if (read === null) return void (await fail(io, job, c, { code: 'site_not_found', message: DEPLOY_WORDS.noSite }))
    // one re-activate per row, as one Ship it (above): a double press's second invocation finds it `activating`
    if (!(await c.claim('activating', { error: null }))) return
    await activateStep(io, job, c, deploy, read)
  } catch (e) {
    // Story 7.31: Re-activate's theme is on the site already, so ours is never "before anything reached your site"
    await failInfra(io, job, c, e, await lost(io, job))
  }
}

/** `activating`: `PUT themes/{name}/activate/`, then — only once it is live — the routes step (R-254). A refusal that is not
 *  the key's or the plan's leaves the theme uploaded and not live (D2e), and nothing is called failed. Story 7.32: an answer that was
 *  lost ends the same way, noted on the stage, because Ghost may have switched (R-320).
 *  ponytail: the deploy's row holds no "maybe", so History still reads "Uploaded, not live" until a Re-activate or the next ship; a
 *  stored one needs a migration. */
async function activateStep(io: DeployIo, job: SiteJob, c: Clock, deploy: DeployRow, read: ProjectRead): Promise<void> {
  await c.enter('activating', { error: null })
  const ctx = errorCtx(read, job.site_id)
  const answer = await sendActivate(io, { siteId: job.site_id, themeName: deploy.theme_name, route: ROUTE })
  // the theme is on the site whatever happened here — D2e, never "nothing reached your site"
  if ('thrown' in answer && answer.thrown === 'write_not_allowed') return void (await fail(io, job, c, deployError('deploy_lost', ctx)))
  const activated = 'thrown' in answer ? { notLive: true } : activateAnswer(answer)
  // R-320: a lost answer is noted on the stage, and one lost BEFORE this stays so until Ghost takes the theme or refuses it — a 422 comes
  // before any switch, but a busy or moved site, or a refused key, says nothing of the switch already sent (the Review)
  const settled = 'ok' in activated || (!('thrown' in answer) && answer.status === 422)
  if (activationLost(answer) || (!settled && job.stage_timings?.activating?.lost === true)) c.note('activating', { lost: true })
  if ('failed' in activated) {
    if (activated.failed === 'ghost_plan_refused') await twice(io, 'capability', () => io.capability({ siteId: job.site_id, userId: job.user_id, refused: true }))
    return void (await fail(io, job, c, deployError(activated.failed, ctx)))
  }
  if ('notLive' in activated) return void (await c.end('done'))
  await goLive(io, job, c, deploy)
}

/** THE DEPLOY IS LIVE — by its activation, or by Ghost's own answer to the upload (R-264 b): live, activated, stamped; every
 *  other deploy live on the site demoted; then the routes step (R-254) and `done`. `first` is the upload's own answer — the row's
 *  first write as a version, so the prune follows it (Story 7.22); an activation of an `uploaded` row was pruned for at its upload */
async function goLive(io: DeployIo, job: SiteJob, c: Clock, deploy: DeployRow, first = false): Promise<void> {
  const now = io.now().toISOString()
  // Story 7.23a (DW-400): live by the upload's own answer is an upload Ghost accepted now; an activation of an `uploaded` row keeps
  // the time its upload was accepted
  await twice(io, 'deploy live', () => io.deploys.update(deploy.id, job.user_id, { status: 'live', activated: true, activated_at: now, ...(first ? { accepted_at: now } : {}) }))
  if (first) await pruneAfter(io, job)
  await twice(io, 'demote', () => io.deploys.demote({ siteId: job.site_id, userId: job.user_id, except: deploy.id }))
  c.routes(await routesStep(io, job))
  await c.end('done', { error: null })
}

/** STORY 7.22 — PRUNE WHEN A VERSION ARRIVES (FR-J7), right after Ghost's acceptance is written (`uploaded`, or `live` by the
 *  upload's own answer): the project's stored versions past its plan's cap lose their zip. Never when a zip is merely stored — a
 *  Pre-flight that never ships must not evict a real version. BEST EFFORT: a failure is logged by code and never the job's; the
 *  nightly sweep (`api/cron/prune-artifacts`) runs the same prune again. */
async function pruneAfter(io: DeployIo, job: JobRow): Promise<void> {
  try {
    const done = await io.prune({ projectId: job.project_id, userId: job.user_id })
    // an irreversible delete leaves its line: ids only (the review, 2026-11-25)
    if (done.pruned.length > 0) io.log('deploy: versions pruned', { job: job.id, deploys: done.pruned.join(',') })
  } catch (e) {
    io.log('deploy: the prune failed', { job: job.id, code: (e as { code?: string } | null)?.code })
  }
}

/** R-264 (a) — DEPLOY ONLY'S GUARD, as the server asks it: Inflozo's own record says this project's theme is the one live on
 *  the site (the site's latest activated deploy that is still `live`, whichever project made it, is this project's — Story
 *  7.23b's Restore original demotes it), so an upload under the frozen
 *  name would go live at once. The route refuses `ship` in mode `upload` while this holds (422), and `ship` re-asks it. */
export async function uploadOnlyRefused(a: { projectId: string; siteId: string; userId: string }, io: DeployIo): Promise<boolean> {
  return (await io.deploys.liveProject({ siteId: a.siteId, userId: a.userId })) === a.projectId
}

/** Story 7.17's step after activation (R-254): its outcome as the ending says it. A chokepoint error that escapes
 *  `offerRoutes` is retried once, then "failed"; the theme stays live either way. */
async function routesStep(io: DeployIo, job: SiteJob): Promise<RoutesEnding> {
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      return endingOfRoutes(await io.offerRoutes({ projectId: job.project_id, siteId: job.site_id, userId: job.user_id, route: ROUTE }))
    } catch (e) {
      io.log('deploy: the routes step threw', { code: (e as { code?: string } | null)?.code, attempt })
    }
  }
  return { kind: 'failed', reason: ROUTES_REASONS.thrown as string }
}

/** `offerRoutes`' outcome → the ending (no file: B16 reads `routes_last_offered`). */
export function endingOfRoutes(outcome: RoutesOutcome): RoutesEnding {
  switch (outcome.kind) {
    case 'uploaded':
    case 'unchanged':
      return { kind: 'live' }
    case 'fallback':
      return { kind: 'fallback', cause: outcome.cause }
    case 'kept':
      return { kind: 'none' }
    case 'failed':
      return outcome.code === 'routes_unverified' ? { kind: 'unverified' } : { kind: 'failed', reason: ROUTES_REASONS[outcome.code] ?? (ROUTES_REASONS.thrown as string) }
  }
}

/** CANCEL: set on a job still in `queued`, `compiling`, `checking` or `snapshotting` (the policy's four); the work stops at its next edge
 *  (`preflight` asks once more after writing `awaiting_ship`). The flag is written only while the row still stands where it
 *  was read — the service role bypasses the policy's own stage test — and a row that moved on is read again, once. False
 *  when the job is past them. */
export async function cancel(a: { jobId: string; userId: string }, io: DeployIo): Promise<boolean> {
  for (let attempt = 0; attempt < 2; attempt++) {
    const job = await io.jobs.read(a.jobId, a.userId)
    // STORY 7.20a — B12b's Cancel: a job RESTING at `awaiting_ship` with a capture's answer has no work left to stop at an edge,
    // so it is cancelled here — moved off `awaiting_ship` first, so a Ship it racing it finds it gone, then cleared (the object,
    // then the deploy row: AD-29), as a new Pre-flight abandons a resting check. A clean resting check still refuses a Cancel
    // (7.18a: a press that found Checking finished reads the row again, Ship it ready)
    if (job !== null && job.stage === 'awaiting_ship' && isSnapshotError(job.error)) {
      if (await twice(io, 'cancel resting', () => io.jobs.claim(job.id, job.user_id, 'awaiting_ship', { stage: 'cancelled' }))) {
        await clear(io, job, null)
        return true
      }
      continue
    }
    // Story 7.26: an export's row (no site) has no Cancel (the spec's Never) — and is never a deploy door's, as `firstRead` says
    if (job === null || job.site_id === null || !CANCELLABLE.includes(job.stage)) return false
    if (await twice(io, 'cancel', () => io.jobs.claim(job.id, job.user_id, job.stage, { cancel_requested: true }))) return true
  }
  return false
}

/** THE WIZARD'S READ: the job, its deploy, the version the site serves from this project, B16's file and — Story 7.30 — once the job
 *  is done with its deploy live, that deploy's template checklist (null when it has none, or its rows cannot be read). A moving job
 *  untouched past AD-11's budget belonged to a killed invocation and is failed here (`settleStalled`), so no wizard polls for ever. */
export async function view(a: { jobId: string; userId: string }, io: DeployIo): Promise<DeployView | null> {
  const read = await io.jobs.read(a.jobId, a.userId)
  // Story 7.26: an export's row is `exportView`'s, never a deploy's
  if (read === null || read.site_id === null) return null
  let job = read as SiteJob
  // Story 7.31: settled (and told) by whichever poll or nightly run wins it; every other reads the row it left
  if (isStalled(io, job)) {
    await settleStalled(io, job)
    const settled = await io.jobs.read(a.jobId, a.userId)
    if (settled === null) return null
    job = settled as SiteJob
  }
  const deploy = job.deploy_id === null ? null : await io.deploys.read(job.deploy_id, job.user_id)
  const routes = job.stage_timings?.routes
  return {
    job: { id: job.id, stage: job.stage, error: job.error, timings: job.stage_timings ?? {}, cancelRequested: job.cancel_requested },
    deploy: deploy === null ? null : {
      version: deploy.version, themeName: deploy.theme_name, status: deploy.status, activated: deploy.activated,
      bytes: deploy.artifact_bytes, gscan: deploy.gscan, quality: deploy.quality, preflight: deploy.preflight ?? null,
    },
    previous: await io.deploys.previous({ projectId: job.project_id, siteId: job.site_id, userId: job.user_id, ...(deploy === null ? {} : { except: deploy.id }) }),
    // Story 7.18b — "since your last deploy": the latest ACTIVATED deploy to this site, never an uploaded one (Ghost syncs at
    // activation, F2), and never this one
    previousCustom: await io.deploys.previousCustom({ projectId: job.project_id, siteId: job.site_id, userId: job.user_id, ...(deploy === null ? {} : { except: deploy.id }) }),
    routesFile: routes?.kind === 'fallback' ? await io.routesFile({ siteId: job.site_id, userId: job.user_id }) : null,
    // Story 7.30 — read only for the Live ending: D2e/D2f's theme is not active, and Ghost offers only the active theme's templates
    binding: job.stage === 'done' && deploy?.status === 'live'
      ? bindingOf(deploy.id, deploy.emitted_custom_templates, await io.checklistRows({ deployId: deploy.id, userId: job.user_id }).catch(() => {
        io.log('deploy: the template checklist was not read', { job: job.id })
        return []
      }))
      : null,
  }
}

// ── STORY 7.26: the export ──────────────────────────────────────────────────────────────────────────────────────────

/** The export's infrastructure sentence, as AD-24's envelope */
const exportInfra = (): DeployError => ({ code: 'deploy_infrastructure', message: EXPORT_WORDS.infrastructure })

/** AN EXPORT'S ROW, before any work (AD-20: the row exists from `queued`): `site_id` null — the schema's "null for FR-J12 export" —
 *  so R-295's budget, which counts every row by `user_id`, counts it (the route asks `compileBudget` first). Nothing is abandoned
 *  or flagged: an export rests nowhere, and two at once both run (the later zip replaces the earlier). */
export function startExport(a: { projectId: string; userId: string }, io: DeployIo): Promise<JobRow> {
  return twice(io, 'job insert', () => io.jobs.insert({ project_id: a.projectId, user_id: a.userId, site_id: null }))
}

/** THE EXPORT (FR-J12): `queued → compiling → checking → done`, or `failed`, every edge through `clock`.
 *   1. the project read with no site (`inflozo-{slug}`, 1 + the highest export's version);
 *   2. Pre-flight's refusals before any compile (`beforeCompile`: RTL, the routing), with its sentences and actions;
 *   3. the compile — a refusal said by `refusalWords` — then the zip, its size noted;
 *   4. `checking`: gscan 4.49.7 (Ghost 5) and 6.4.2 (Ghost 6) and the quality gate. Anything blocked fails the job with the first
 *      error finding, gscan 6's before 5's, then the quality gate's (Pre-flight's rule) — and nothing is stored, recorded or
 *      frozen. The distinct warning codes are noted on `checking` (the window's "0 errors · N warnings");
 *   5. the zip put at the project's one export object (`replace`), the `exports` row, the freeze over the shipped `config.custom`
 *      keys, then `done`.
 *  A throw no step answers fails it with the export's own sentence (`failInfra`). No lock: nothing is sent to any Ghost. */
export async function exportTheme(a: { jobId: string; userId: string }, io: DeployIo): Promise<void> {
  const job = await twice(io, 'job read', () => io.jobs.read(a.jobId, a.userId)).catch(() => null)
  if (job === null || job.site_id !== null || job.stage !== 'queued') return
  const c = clock(io, job)
  try {
    await c.enter('compiling')
    const read = await readProject(io, { projectId: job.project_id, siteId: null, userId: job.user_id })
    // the project is no longer the caller's (deleted meanwhile): nothing to build, said as ours
    if (read === null) return void (await fail(io, job, c, exportInfra()))
    const refused = beforeCompile(read, job.project_id, { host: '' })
    if (refused !== null) return void (await fail(io, job, c, refused))
    // Story 7.29 — the guard, as Pre-flight's: over the budget before any picture is downloaded, nothing compiles or is stored. Story
    // 8.4 — and a deleted image a page names
    const guarded = pictureGuard(read)
    if (guarded !== null) return void (await fail(io, job, c, guarded))
    await twice(io, 'pictures read', () => read.loadPictures())
    let theme: CompiledTheme
    try {
      theme = io.compile(read.input)
    } catch (e) {
      const error = refusalWords(e, { projectId: job.project_id, names: read.names, english: io.english })
      if (error.code === 'compile_failed') io.log('export: the compile threw', { project: job.project_id })
      return void (await fail(io, job, c, error))
    }
    const zip = io.zip(theme.files)
    c.note('compiling', { bytes: zip.length })
    // Story 7.29 — the zip it would store, weighed: over the budget, the export fails on the same finding and nothing is stored —
    // before the checkers, so a checker's error beside it never takes its place (the Review: the export says one finding)
    const over = themeBudget(theme.files, zip.length, theme)
    if (over !== null) return void (await fail(io, job, c, budgetFinding(over)))

    await c.enter('checking')
    const five = await io.gscan(theme.files, 5)
    const six = await io.gscan(theme.files, 6)
    const quality = io.quality(theme.files, read.input)
    c.note('checking', { warnings: new Set([...six.warnings, ...five.warnings, ...quality.warnings].map((f) => f.code)).size })
    if (five.blocked || six.blocked || quality.blocked) {
      const first = six.errors[0] ?? five.errors[0] ?? quality.errors[0] ?? { code: 'theme_check_failed', message: DEPLOY_WORDS.fixErrors(1), level: 'error', fatal: false, refs: [] }
      return void (await fail(io, job, c, first as Finding))
    }

    const path = exportPath(job.project_id)
    await twice(io, 'export put', () => io.artifacts.put(path, zip, { replace: true }))
    await twice(io, 'export row', () => io.exports.insert({ project_id: job.project_id, user_id: job.user_id, version: read.input.theme.version, artifact_path: path }))
    const keys = Object.keys(preflightFacts(theme).custom ?? {})
    await twice(io, 'freeze', () => io.freeze({ projectId: job.project_id, userId: job.user_id, keys, at: io.now().toISOString() }))
    await c.end('done', { error: null })
  } catch (e) {
    await failInfra(io, job, c, e, exportInfra())
  }
}

/** THE EXPORT WINDOW'S READ: the job, when it is this user's export (`site_id` null), else null. A moving job untouched past
 *  `STALLED_MS` belonged to a killed invocation and is failed here, as `view()` fails one, in the export's own words. */
export async function exportView(a: { jobId: string; userId: string }, io: DeployIo): Promise<ExportView | null> {
  let job = await io.jobs.read(a.jobId, a.userId)
  if (job === null || job.site_id !== null) return null
  if (isMoving(job.stage) && io.now().getTime() - Date.parse(job.updated_at) > STALLED_MS) {
    const error = exportInfra()
    await io.jobs.update(job.id, job.user_id, { stage: 'failed', error })
    job = { ...job, stage: 'failed', error }
  }
  return { job: { id: job.id, stage: job.stage, error: job.error, timings: job.stage_timings ?? {} } }
}
