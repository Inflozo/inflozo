import { FEWEST_KEPT } from './retention.ts'
import { BINDING_WORDS, bindingNudgeData, nudgeDue, NUDGE_AFTER_MS, type BindingNudgeData } from './template-binding.ts'

/**
 * STORY 7.22 — AD-33's ARTIFACT-RETENTION JOB, PURE (FR-J7, AD-29; DW-374, DW-380). The loop the nightly cron
 * (`app/api/cron/prune-artifacts/route.ts`) drives, over deps it builds — no Next import and no Supabase import, so `node --test`
 * reaches every branch (`artifact-sweep.test.ts`). `lib/orphan-rule.ts`' shape.
 *
 * SIX PASSES, IN ORDER, each its own `try` per item — a failure logs ids, a step and a code (never a name, a host or a key),
 * counts, and never stops the rest; the item is due again tomorrow. A pass whose read fails ends that pass red and the next runs.
 *   0. STORY 7.31 — A DEPLOY THAT DIED UNSEEN: a site's job still in a moving stage past `run.ts`' `STALLED_MS`, whose invocation was
 *      killed and whose wizard nobody has open, is settled and told by the wizard's own rule (`settleStalled`, a compare-and-set, so
 *      the poll and this never both tell). FIRST, because pass 2 skips a zip a moving job holds: settled, it is free the same night.
 *   1. DW-380 — a check RESTING at `awaiting_ship` on a site that is not its project's link any more (or none): nothing can ship
 *      it, so it is abandoned as `start()` abandons one — its object, its deploy row, the job `cancelled` (`run.ts`' `abandon`).
 *   2. DW-374 — a DEAD ZIP: a `deploys` row that is no version (not `uploaded`/`live`) still naming an object, older than
 *      `DEAD_AFTER_MS`, with no job resting on it (a refused Ship it, a failed upload): its pointer cleared first, then its object
 *      removed; the row stays (its verdicts are the record of what happened).
 *   3. FR-J7 — every project holding more stored versions than the fewest any plan keeps is pruned by the ONE rule
 *      (`server/retention.ts`' `pruneProject`): this is the retry of a prune that failed after an upload.
 *   4. STORY 7.30 — FR-I6's ONE NUDGE (AD-33's set is closed, so E7's own job carries it): a live deploy whose template checklist
 *      was never drawn in front of the user (`binding_opened_at`) and is still unticked a day after it went live gets ONE `deploy`
 *      notification — a row, never an email (FR-P2), the bell is Story 13.4's. Each candidate is re-read first (still the site's
 *      newest live deploy, its rows, `nudgeDue`), then CLAIMED by a compare-and-set on `binding_nudged_at` BEFORE the insert
 *      (`orphan-rule.ts`' pattern), so two runs never write two. An insert that fails after the claim is logged loudly and never
 *      retried: a missed nudge is better than two.
 *   5. STORY 8.3 (DW-437) — AN UPLOAD ABANDONED PART-WAY: files in the `assets` bucket a day old that no image's `renditions` names
 *      (`uncounted_asset_objects`), removed. LAST, and ONE BATCH a night, logged by its count: nobody can bring these back (AD-29), so
 *      it goes by the names the rows hold and never by a folder — Story 8.5's replace keeps a row and changes its files. A database
 *      restored from a backup makes every newer image uncounted, so the job is stopped before one (`RESTORE-RUNBOOK.md`).
 *      A row cannot come to name one of them meanwhile: the upload's last call refuses files older than `STALE_UPLOAD_MS`, half a day.
 * THE CONTROLS ARE NEVER TOUCHED: a check resting on the project's linked site, the drift check's live copies (`live/`, which no
 * row names) and `site-snapshots` (another bucket). Passes 0–4 touch only objects a `deploys` row names, and pass 5 only `assets`
 * files no row names.
 */

/** THE PATH, WRITTEN ONCE — `vercel.json`'s `crons` entry and this are the same string or the job invokes a 404 once a day for
 *  ever (`purge.test.ts` reads both) */
export const CRON_PATH = '/api/cron/prune-artifacts'

/** No item is started after this; the route exports `maxDuration = 300` (`orphan-rule.ts`' figure, for its reason) */
export const BUDGET_MS = 240_000

/** How many rows one pass reads. ponytail: one batch per pass per night — a backlog past it drains over the nights that follow */
export const BATCH = 200

/** A non-version zip younger than this may still be on its way somewhere (a Pre-flight's own artefact while it checks): a day */
export const DEAD_AFTER_MS = 86_400_000

/** pass 0's row: a job left moving */
export type Stalled = { id: string; userId: string }
/** pass 1's row: a resting job, and the site its project links now (null for none) */
export type Resting = { id: string; userId: string; projectId: string; siteId: string; deployId: string | null; linkedSiteId: string | null }
/** pass 2's row */
export type Dead = { id: string; userId: string; path: string }
/** pass 3's row: one stored version, by its project */
export type Held = { projectId: string; userId: string }
/** pass 4's row: a live deploy with both stamps null, activated before the cut */
export type Unopened = { id: string; userId: string; siteId: string; projectId: string; activatedAt: string | null; openedAt: string | null; nudgedAt: string | null }
/** pass 4's re-read of one candidate: still the site's newest live deploy, its rows' labels and ticks, and the site's host — null when
 *  the site is gone or disconnected (nothing to nudge about) */
export type UnopenedFacts = { newestLive: boolean; rows: { label: string; done: boolean }[]; host: string } | null
/** the one notification pass 4 writes */
export type Nudge = { user_id: string; kind: 'deploy'; title: string; body: string; link: string; data: BindingNudgeData }

export interface SweepDeps {
  /** STORY 7.31 — site jobs in a moving stage untouched for `STALLED_MS` */
  stalled(limit: number): Promise<Stalled[]>
  /** `run.ts`' `settleStalled` over the row as it stands now; false when another hand settled (or moved) it first */
  settle(job: Stalled): Promise<boolean>
  /** jobs resting at `awaiting_ship` off their project's link (the route pages past the ones on it), with that link as it stands */
  resting(limit: number): Promise<Resting[]>
  /** the job claimed off `awaiting_ship` (only if it is still there), then `run.ts`' `abandon`: the object, the deploy row, the job
   *  `cancelled`; false when a Ship it claimed it first — nothing then is touched */
  abandon(job: Resting): Promise<boolean>
  /** non-version rows naming an object, created before `before`, that no job NOT AT REST names (resting at `awaiting_ship`, or a
   *  Ship it under way, which reads the zip after leaving `awaiting_ship`) */
  dead(before: Date, limit: number): Promise<Dead[]>
  /** the conditional clear (still this object, still no version), then — only when it changed the row — the object's removal;
   *  true when it dropped one */
  drop(row: Dead): Promise<boolean>
  /** one entry per stored version, by project */
  held(): Promise<Held[]>
  /** `pruneProject` over the real io; answers how many of its rows failed, and throws when its plan or versions read did */
  prune(project: Held): Promise<{ pruned: number; failed: number }>
  /** STORY 7.30 — live, activated deploys that shipped a custom template, neither opened nor nudged, activated before `before` */
  unopened(before: Date, limit: number): Promise<Unopened[]>
  /** the candidate re-read: the site's newest live deploy, its checklist rows and the site's host */
  facts(row: Unopened): Promise<UnopenedFacts>
  /** the compare-and-set: `binding_nudged_at = at` where it and `binding_opened_at` are still null; true when this call set it */
  claim(row: Unopened, at: string): Promise<boolean>
  /** the one `notifications` insert */
  notify(nudge: Nudge): Promise<void>
  /** STORY 8.3 — `assets` files made before `before` that no row names, oldest first */
  uncounted(before: Date, limit: number): Promise<string[]>
  /** those files out of the bucket; answers how many Storage removed */
  clear(names: string[]): Promise<number>
}

export type SweepTotals = { settled: number; abandoned: number; dropped: number; pruned: number; nudged: number; cleared: number; failed: number }

/** The projects worth pruning: those holding more stored versions than the fewest any plan keeps — a project at or under that can
 *  hold nothing any rule prunes (every plan keeps at least that many) */
export function overTheLeast(held: readonly Held[]): Held[] {
  const counts = new Map<string, { project: Held; n: number }>()
  for (const h of held) {
    const key = `${h.userId}/${h.projectId}`
    const seen = counts.get(key)
    counts.set(key, { project: seen?.project ?? h, n: (seen?.n ?? 0) + 1 })
  }
  return [...counts.values()].filter((c) => c.n > FEWEST_KEPT).map((c) => c.project)
}

const codeOf = (e: unknown): string | number | undefined => {
  const err = (e ?? {}) as { code?: string | number; status?: number }
  return err.code ?? err.status
}

/** THE LOOP: the six passes in order, under `BUDGET_MS`. Any failure counts, and the route answers 500 for any (DW-46: Vercel
 *  neither retries nor alerts a cron, so the red line is the alarm). */
export async function runSweep(
  deps: SweepDeps,
  log: Pick<Console, 'log' | 'error'> = console,
  now: () => number = Date.now,
): Promise<SweepTotals> {
  const started = now()
  const spent = () => now() - started >= BUDGET_MS
  const t: SweepTotals = { settled: 0, abandoned: 0, dropped: 0, pruned: 0, nudged: 0, cleared: 0, failed: 0 }
  const failed = (step: string, ids: Record<string, string | null>, e: unknown) => {
    t.failed += 1
    log.error('prune-artifacts: failed', { step, ...ids, code: codeOf(e) })
  }

  // 0 · Story 7.31 — the deploys that died with nobody watching
  try {
    for (const job of await deps.stalled(BATCH)) {
      if (spent()) break
      try {
        if (!(await deps.settle(job))) continue
        t.settled += 1
        log.log('prune-artifacts: a stalled deploy settled', { job: job.id })
      } catch (e) {
        failed('settle', { job: job.id }, e)
      }
    }
  } catch (e) {
    failed('stalled', {}, e)
  }

  // 1 · DW-380 — the checks nothing can ship any more
  if (!spent()) {
    try {
      for (const job of await deps.resting(BATCH)) {
        if (spent()) break
        // the control: a check resting on the project's linked site is the customer's next Ship it
        if (job.linkedSiteId === job.siteId) continue
        try {
          if (!(await deps.abandon(job))) continue
          t.abandoned += 1
          log.log('prune-artifacts: a stranded check abandoned', { job: job.id, project: job.projectId })
        } catch (e) {
          failed('abandon', { job: job.id, project: job.projectId }, e)
        }
      }
    } catch (e) {
      failed('resting', {}, e)
    }
  }

  // 2 · DW-374 — the zips no version names
  if (!spent()) {
    try {
      for (const row of await deps.dead(new Date(now() - DEAD_AFTER_MS), BATCH)) {
        if (spent()) break
        try {
          if (!(await deps.drop(row))) continue
          t.dropped += 1
          // an irreversible delete leaves its line: ids only
          log.log('prune-artifacts: a dead zip dropped', { deploy: row.id })
        } catch (e) {
          failed('drop', { deploy: row.id }, e)
        }
      }
    } catch (e) {
      failed('dead', {}, e)
    }
  }

  // 3 · FR-J7 — every project past the fewest kept, pruned by the one rule
  if (!spent()) {
    try {
      for (const project of overTheLeast(await deps.held())) {
        if (spent()) break
        try {
          const done = await deps.prune(project)
          t.pruned += done.pruned
          if (done.pruned > 0) log.log('prune-artifacts: versions pruned', { project: project.projectId, pruned: done.pruned })
          // each row's own failure is `pruneProject`'s log line; here it counts, so the run answers red
          t.failed += done.failed
        } catch (e) {
          failed('prune', { project: project.projectId }, e)
        }
      }
    } catch (e) {
      failed('held', {}, e)
    }
  }

  // 4 · FR-I6 — the one nudge for a checklist nobody opened, a day after it went live
  if (!spent()) {
    try {
      for (const row of await deps.unopened(new Date(now() - NUDGE_AFTER_MS), BATCH)) {
        if (spent()) break
        const ids = { deploy: row.id, site: row.siteId }
        let claimed = false
        try {
          const facts = await deps.facts(row)
          if (facts === null || !nudgeDue({ ...row, newestLive: facts.newestLive, rows: facts.rows }, now())) continue
          // built and parsed BEFORE the claim (the review, 2026-12-01): a payload that fails AD-25's check spends no claim
          const nudge: Nudge = {
            user_id: row.userId,
            kind: 'deploy',
            title: BINDING_WORDS.nudgeTitle(facts.host),
            body: BINDING_WORDS.nudgeBody(facts.rows.filter((r) => !r.done).map((r) => r.label)),
            link: '/sites',
            data: bindingNudgeData.parse({ event: 'template_binding', deploy_id: row.id, site_id: row.siteId, project_id: row.projectId }),
          }
          // CLAIMED BEFORE THE INSERT: a run that lost the claim to a parallel one writes nothing
          if (!(await deps.claim(row, new Date(now()).toISOString()))) continue
          claimed = true
          await deps.notify(nudge)
          t.nudged += 1
          log.log('prune-artifacts: a checklist nudged', ids)
        } catch (e) {
          // after the claim the nudge is spent: logged, never retried (a missed nudge is better than two)
          if (claimed) log.error('prune-artifacts: the nudge was claimed and not written — it will not be retried', { ...ids, code: codeOf(e) })
          failed(claimed ? 'notify' : 'nudge', ids, e)
        }
      }
    } catch (e) {
      failed('unopened', {}, e)
    }
  }

  // 5 · Story 8.3 (DW-437) — image files no row names, a day old: one batch, by name, and the batch logged
  if (!spent()) {
    let names: string[] = []
    try {
      names = await deps.uncounted(new Date(now() - DEAD_AFTER_MS), BATCH)
    } catch (e) {
      failed('uncounted', {}, e)
    }
    if (names.length > 0) {
      try {
        const cleared = await deps.clear(names)
        t.cleared += cleared
        // what was asked too, and whether the batch was full, so a backlog the one batch a night cannot keep up with shows in the log
        // (Story 8.3's Review). ponytail: one batch; loop while budget remains if `more` keeps reading true
        log.log('prune-artifacts: uncounted image files removed', { files: cleared, asked: names.length, more: names.length === BATCH })
      } catch (e) {
        failed('clear', {}, e)
      }
    }
  }
  return t
}
