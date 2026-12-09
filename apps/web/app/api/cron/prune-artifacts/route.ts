import { runSweep, type Dead, type Held, type Resting, type Stalled, type SweepDeps, type Unopened } from '@/lib/artifact-sweep'
import { authorized } from '@/lib/cron-auth'
import { hostOf } from '@/lib/connect-rule'
import { ARTIFACT_BUCKET, MOVING } from '@/lib/deploy'
import { supabaseAdmin } from '@/lib/supabase/server'
import { bindingRows } from '@/lib/template-binding'
import { abandon, DEPLOY_COLUMNS, JOB_COLUMNS, settleStalled, STALLED_MS, type AbandonIo, type DeployRow, type JobRow, type SettleIo } from '@/server/deploy/run'
import { tellIo } from '@/server/deploy/tell-io'
import { assetBucket } from '@/server/asset-io'
import { pruneProject } from '@/server/retention'
import { RETENTION_IO } from '@/server/retention-io'

/**
 * FR-J7's ARTIFACT RETENTION, ONCE A DAY — Epic 7, Story 7.22: AD-33's named E7 job (artifact retention), scheduled in
 * `apps/web/vercel.json` at an hour of its own. Its passes are `lib/artifact-sweep.ts`' `runSweep`, pure and executed under
 * `node --test`; this route builds the deps:
 *   0. STORY 7.31 — deploys that died unseen: a site's job still moving past `STALLED_MS` (its tab closed, so no poll ever failed it),
 *      settled by the wizard's own rule (`run.ts`' `settleStalled`: the job `failed`, its deploy with it, the `deploy` notification and
 *      FR-P1's email (5) where one is owed). No new cron: AD-33's set is closed, and pass 2 needs these freed first;
 *   1. DW-380 — checks resting at `awaiting_ship` on a site their project no longer links, abandoned by `run.ts`' `abandon`
 *      (`start()`'s own: the object, the deploy row, the job `cancelled`);
 *   2. DW-374 — dead zips: non-version rows still naming an object, a day old, no job resting on them — pointer first, then object;
 *   3. every project past the fewest any plan keeps, pruned by the one rule (`server/retention.ts`' `pruneProject`) — the retry of
 *      an upload's prune that failed;
 *   4. STORY 7.30 — FR-I6's one nudge: a live deploy whose template checklist nobody opened and nobody finished a day after it went
 *      live, re-read (the site's newest live deploy, its rows, a connected site), claimed on `binding_nudged_at` and then written as
 *      one `deploy` notification (`notifications` is server-written, AD-25);
 *   5. STORY 8.3 (DW-437) — files in the `assets` bucket a day old that no image's `renditions` names (`uncounted_asset_objects`, a
 *      definer only the service role may run), one batch, removed through `server/asset-io.ts`, the bucket's one door.
 * One of AD-29's deletion paths in `deploy-artifacts`, beside `pruneProject`, `run.ts`' `clear()` and its stale re-make (the row's own
 * superseded zip), and FR-A5's account purge (`purge-accounts`, which drains the whole `{projectId}/` prefix of a deleted account).
 *
 * `purge-snapshots/route.ts` IS THE PATTERN and its decisions transfer: `force-dynamic` (a cached cron response is skipped and never
 * logged), the `authorized()` door BEFORE any read with an unset `CRON_SECRET` a 401 too, `no-store` on every answer, `maxDuration`
 * stated, and a 500 whenever anything failed, because Vercel neither retries a cron nor alerts on one (DW-46).
 *
 * THE SERVICE ROLE, and `server-wiring.test.ts` names this file with its reason: the job acts for NOBODY across every account,
 * `deploys` and `deploy_jobs` are select-only to their tenant (AD-8), and the `deploy-artifacts` bucket has no Storage policy at all
 * (AD-29). Every write is scoped by the row's own `user_id`, read in the same pass.
 *
 * NEVER A NAME, A HOST, A THEME OR A KEY IN A LOG LINE — ids, steps and codes.
 */

/** A cached cron response is skipped and never logged (Vercel docs) — a sweep that did not run. */
export const dynamic = 'force-dynamic'

/** The platform's ceiling, stated rather than assumed; `BUDGET_MS` stops taking items under it. */
export const maxDuration = 300

const NO_STORE = { 'Cache-Control': 'no-store' }

/** What the log line is built from. Never a name, never a key. */
function failure(step: string, error: unknown): Error {
  const e = (error ?? {}) as { code?: string; message?: string; status?: number; statusCode?: string }
  return Object.assign(new Error(e.message ?? step), { step, code: e.code ?? e.statusCode ?? e.status })
}

type RestingRow = { id: string; user_id: string; project_id: string; site_id: string; deploy_id: string | null; projects: { linked_site_id: string | null } | null }

/** One page of a read. The Data API answers at most `max_rows` rows a request — 1000 on production, read at Story 7.22's Review
 *  (2026-11-25) through the Management API's `GET /v1/projects/{ref}/postgrest` — so a read past it is silently cut. */
const PAGE = 1000
type Page<T> = (from: number, to: number) => PromiseLike<{ data: T[] | null; error: unknown }>

/** Pages a read in a stable order until an EMPTY page (never a short one: a lower `max_rows` answers short pages too), keeping what
 *  `keep` keeps, until `limit` are kept. So the rows a pass skips — a check resting on the linked site, a zip a live job holds —
 *  never fill its batch night after night (DW-47's head-of-queue starvation), and a whole read is whole. */
async function collect<T, U>(page: Page<T>, step: string, keep: (rows: T[]) => U[], limit = Number.POSITIVE_INFINITY): Promise<U[]> {
  const out: U[] = []
  for (let from = 0; out.length < limit; from += PAGE) {
    const { data, error } = await page(from, from + PAGE - 1)
    if (error) throw failure(step, error)
    if (!data?.length) break
    out.push(...keep(data))
  }
  return out.slice(0, limit)
}

export async function GET(request: Request) {
  // BEFORE ANY READ. An unset CRON_SECRET is a 401 too (`lib/cron-auth.ts`).
  if (!authorized(request.headers.get('authorization'), process.env.CRON_SECRET)) {
    return new Response('Unauthorized', { status: 401, headers: NO_STORE })
  }
  const admin = supabaseAdmin()

  // `abandon`'s world and `settleStalled`'s, and no more: the deploy row read, settled and removed, its object removed, the job
  // read, claimed and cancelled — each scoped by the row's own user (`run.ts`' `clear`, which `start()` runs for a new Pre-flight).
  // Never `DEPLOY_IO`: that is the compiler, both checkers and jsdom, and a nightly job compiles nothing
  const io: AbandonIo & SettleIo = {
    deploys: {
      async read(id, userId) {
        const { data, error } = await admin.from('deploys').select(DEPLOY_COLUMNS).eq('id', id).eq('user_id', userId).maybeSingle()
        if (error) throw failure('deploy read', error)
        return data as DeployRow | null
      },
      async update(id, userId, patch) {
        const { error } = await admin.from('deploys').update(patch).eq('id', id).eq('user_id', userId)
        if (error) throw failure('deploy update', error)
      },
      async remove(id, userId) {
        const { error } = await admin.from('deploys').delete().eq('id', id).eq('user_id', userId)
        if (error) throw failure('deploy remove', error)
      },
    },
    artifacts: {
      async remove(path) {
        const { error } = await admin.storage.from(ARTIFACT_BUCKET).remove([path])
        if (error) throw failure('object remove', error)
      },
    },
    jobs: {
      async read(id, userId) {
        const { data, error } = await admin.from('deploy_jobs').select(JOB_COLUMNS).eq('id', id).eq('user_id', userId).maybeSingle()
        if (error) throw failure('job read', error)
        return data as JobRow | null
      },
      async claim(id, userId, from, patch) {
        const { data, error } = await admin.from('deploy_jobs').update({ ...patch, updated_at: new Date().toISOString() }).eq('id', id).eq('user_id', userId).eq('stage', from).select('id')
        if (error) throw failure('stall claim', error)
        return (data ?? []).length === 1
      },
      async update(id, userId, patch) {
        const { error } = await admin.from('deploy_jobs').update({ ...patch, updated_at: new Date().toISOString() }).eq('id', id).eq('user_id', userId)
        if (error) throw failure('job update', error)
      },
    },
    limits: {
      async site({ siteId, userId }) {
        const { data, error } = await admin.from('sites').select('url').eq('id', siteId).eq('user_id', userId).maybeSingle()
        if (error) throw failure('site', error)
        return data as { url: string } | null
      },
      // R-318: a dead deploy a newer version overtook says nothing
      async accepted({ siteId, userId, since }) {
        const { data, error } = await admin.from('deploys').select('accepted_at').eq('site_id', siteId).eq('user_id', userId).gte('accepted_at', since)
        if (error) throw failure('accepted uploads', error)
        return (data as { accepted_at: string }[]).map((r) => r.accepted_at)
      },
    },
    tell: tellIo(() => admin),
    now: () => new Date(),
    log: (message, fields) => console.error(message, fields),
  }

  const deps: SweepDeps = {
    async stalled(limit) {
      // a site's job only: an export's (`site_id` null) has its own rule (`exportView`) and nobody to tell
      return collect(
        (from, to) => admin
          .from('deploy_jobs')
          .select('id, user_id')
          .in('stage', [...MOVING])
          .not('site_id', 'is', null)
          .lt('updated_at', new Date(Date.now() - STALLED_MS).toISOString())
          .order('updated_at')
          .order('id')
          .range(from, to),
        'stalled',
        (rows) => (rows as { id: string; user_id: string }[]).map((r): Stalled => ({ id: r.id, userId: r.user_id })),
        limit,
      )
    },
    async settle(job) {
      // read again: a batch takes minutes, and the wizard's poll (or a Re-activate after it) may have moved this one meanwhile
      const row = await io.jobs.read(job.id, job.userId)
      return row !== null && settleStalled(io, row)
    },
    async resting(limit) {
      // only the stranded ones are kept, so checks resting on their linked site — the customer's next Ship it — never fill the batch
      return collect(
        (from, to) => admin
          .from('deploy_jobs')
          .select('id, user_id, project_id, site_id, deploy_id, projects(linked_site_id)')
          .eq('stage', 'awaiting_ship')
          .order('updated_at')
          .order('id')
          .range(from, to),
        'resting',
        (rows) => (rows as unknown as RestingRow[])
          .map((r): Resting => ({
            id: r.id, userId: r.user_id, projectId: r.project_id, siteId: r.site_id, deployId: r.deploy_id,
            linkedSiteId: r.projects?.linked_site_id ?? null,
          }))
          .filter((r) => r.linkedSiteId !== r.siteId),
        limit,
      )
    },
    async abandon(job) {
      // CLAIM FIRST (the review, 2026-11-25): the job leaves `awaiting_ship` only if it is still there — a Ship it that claimed it
      // since the read (`ship()`'s own claim is conditional the same way) keeps its row and its zip, and this one is skipped
      const { data, error } = await admin
        .from('deploy_jobs')
        .update({ stage: 'cancelled', updated_at: new Date().toISOString() })
        .eq('id', job.id)
        .eq('user_id', job.userId)
        .eq('stage', 'awaiting_ship')
        .select('id')
      if (error) throw failure('job claim', error)
      if ((data ?? []).length !== 1) return false
      // the job as `clear` reads it: its id, its owner and the deploy it names
      await abandon(io, { id: job.id, user_id: job.userId, project_id: job.projectId, site_id: job.siteId, deploy_id: job.deployId } as JobRow)
      return true
    },
    async dead(before, limit) {
      // EVERY JOB NOT AT REST HOLDS ITS ZIP (the review, 2026-11-25): a check resting at `awaiting_ship` is the next Ship it, and a
      // Ship it under way (`snapshotting`, `uploading`, a stale re-make) reads its zip AFTER leaving `awaiting_ship`, while its row
      // stays a non-version until Ghost accepts it — so a day-old check shipped at this hour would lose its zip mid-ship
      const held = new Set(await collect(
        (from, to) => admin.from('deploy_jobs').select('id, deploy_id').in('stage', [...MOVING, 'awaiting_ship']).order('id').range(from, to),
        'dead held',
        (jobs) => (jobs as { deploy_id: string | null }[]).map((j) => j.deploy_id),
      ))
      return collect(
        (from, to) => admin
          .from('deploys')
          .select('id, user_id, artifact_path')
          .not('status', 'in', '(uploaded,live)')
          .not('artifact_path', 'is', null)
          .lt('created_at', before.toISOString())
          .order('created_at')
          .order('id')
          .range(from, to),
        'dead',
        (rows) => (rows as { id: string; user_id: string; artifact_path: string }[])
          .filter((r) => !held.has(r.id))
          .map((r): Dead => ({ id: r.id, userId: r.user_id, path: r.artifact_path })),
        limit,
      )
    },
    async drop(row) {
      // the pointer first, and only while the row still names this object and is still no version — a row that became one, or
      // that another hand cleared, keeps whatever it holds now
      const { data, error } = await admin
        .from('deploys')
        .update({ artifact_path: null, artifact_bytes: null })
        .eq('id', row.id)
        .eq('user_id', row.userId)
        .eq('artifact_path', row.path)
        .not('status', 'in', '(uploaded,live)')
        .select('id')
      if (error) throw failure('clear', error)
      if ((data ?? []).length !== 1) return false
      const removed = await admin.storage.from(ARTIFACT_BUCKET).remove([row.path])
      if (removed.error) throw failure('object remove', removed.error)
      return true
    },
    async held() {
      // one row per stored version across every account, read whole, a page at a time (`max_rows` would cut one read silently)
      return collect(
        (from, to) => admin.from('deploys').select('id, project_id, user_id').in('status', ['uploaded', 'live']).not('artifact_path', 'is', null).order('id').range(from, to),
        'held',
        (rows) => (rows as { project_id: string; user_id: string }[]).map((r): Held => ({ projectId: r.project_id, userId: r.user_id })),
      )
    },
    async prune(project) {
      const done = await pruneProject(project, RETENTION_IO)
      return { pruned: done.pruned.length, failed: done.failed }
    },
    async unopened(before, limit) {
      // ONLY A DEPLOY WITH AN UNTICKED ROW (the review, 2026-12-01): the `!inner` embed drops every deploy whose rows are all ticked
      // (R-313's re-ships, which draw no card and so are never stamped opened) or that has none (routed-only), so neither ever
      // fills a page. NEWEST FIRST: what is left and never due — superseded on its site, or its site disconnected — keeps both
      // stamps null for ever, so an oldest-first page would fill with those once more than BATCH pile up; newest first, the
      // deploys that went live in the last day or two lead every night.
      // ponytail: the superseded/disconnected tail is still read each night up to BATCH; a stamp on them (a Schema push) is the upgrade
      return collect(
        (from, to) => admin
          .from('deploys')
          .select('id, user_id, site_id, project_id, activated_at, binding_opened_at, binding_nudged_at, template_binding_checklist!inner(filename)')
          .eq('status', 'live')
          .eq('activated', true)
          .neq('emitted_custom_templates', '{}')
          .is('binding_opened_at', null)
          .is('binding_nudged_at', null)
          .is('template_binding_checklist.marked_done_at', null)
          .lt('activated_at', before.toISOString())
          .order('activated_at', { ascending: false })
          .order('id', { ascending: false })
          .range(from, to),
        'unopened',
        (rows) => (rows as { id: string; user_id: string; site_id: string; project_id: string; activated_at: string | null; binding_opened_at: string | null; binding_nudged_at: string | null }[])
          .map((r): Unopened => ({ id: r.id, userId: r.user_id, siteId: r.site_id, projectId: r.project_id, activatedAt: r.activated_at, openedAt: r.binding_opened_at, nudgedAt: r.binding_nudged_at })),
        limit,
      )
    },
    async facts(row) {
      const [newest, rows, site] = await Promise.all([
        admin.from('deploys').select('id').eq('site_id', row.siteId).eq('user_id', row.userId).eq('activated', true).eq('status', 'live').order('activated_at', { ascending: false }).limit(1),
        // the rows in the compile's order, as the card lists them (`bindingRows`), so the nudge names them in the same order
        admin.from('deploys').select('emitted_custom_templates, template_binding_checklist(filename, marked_done_at)').eq('id', row.id).eq('user_id', row.userId).eq('template_binding_checklist.user_id', row.userId).maybeSingle(),
        admin.from('sites').select('url').eq('id', row.siteId).eq('user_id', row.userId).is('disconnected_at', null).maybeSingle(),
      ])
      for (const [step, answer] of [['newest live', newest], ['checklist', rows], ['site', site]] as const) if (answer.error) throw failure(step, answer.error)
      if (site.data === null) return null
      const held = rows.data as { emitted_custom_templates: string[] | null; template_binding_checklist: { filename: string; marked_done_at: string | null }[] | null } | null
      return {
        newestLive: (newest.data as { id: string }[] | null)?.[0]?.id === row.id,
        rows: bindingRows(held?.template_binding_checklist ?? [], held?.emitted_custom_templates ?? []).map(({ label, done }) => ({ label, done })),
        host: hostOf((site.data as { url: string }).url),
      }
    },
    async claim(row, at) {
      // the compare-and-set BEFORE the insert, and never over an opened checklist: a run that lost it to another writes nothing
      const { data, error } = await admin
        .from('deploys')
        .update({ binding_nudged_at: at })
        .eq('id', row.id)
        .eq('user_id', row.userId)
        .is('binding_nudged_at', null)
        .is('binding_opened_at', null)
        .select('id')
      if (error) throw failure('nudge claim', error)
      return (data ?? []).length === 1
    },
    async notify(nudge) {
      const { error } = await admin.from('notifications').insert(nudge)
      if (error) throw failure('notify', error)
    },
    async uncounted(before, limit) {
      const { data, error } = await admin.rpc('uncounted_asset_objects', { p_before: before.toISOString(), p_limit: limit })
      if (error) throw failure('uncounted', error)
      return data as string[]
    },
    async clear(names) {
      const { data, error } = await assetBucket().remove(names)
      if (error) throw failure('uncounted remove', error)
      return (data ?? []).length
    },
  }

  const totals = await runSweep(deps)
  return Response.json(totals, { status: totals.failed ? 500 : 200, headers: NO_STORE })
}
