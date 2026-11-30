import { after, NextResponse, type NextRequest } from 'next/server'
import { INTENTS, MODES, type DeployIntent, type Mode } from '@/lib/deploy'
import { isUuid } from '@/lib/editor'
import { updatesTitle } from '@/lib/library-updates'
import { currentUser, supabaseServer } from '@/lib/supabase/server'
import { DEPLOY_IO } from '@/server/deploy/deploy-io'
import { editsNow } from '@/server/deploy/project-input'
import { holdsLock } from '@/server/edit-lock'
import { activate, cancel, compileBudget, preflight, ship, siteLimit, start, uploadOnlyRefused, view } from '@/server/deploy/run'
import { pendingFor, presetIdIn } from '@/server/library-updates'

/**
 * STORY 7.18a — THE DEPLOY WIZARD'S ONE DOOR (the lock route's pattern: `force-dynamic`, `currentUser()`, `isUuid`, a
 * plain-text refusal with `Cache-Control: no-store`). POST `{ intent, session, job?, mode?, withoutSnapshot?, overwrite? }` starts a Pre-flight, a Ship it,
 * a re-activate or a Cancel; GET `?job=` is the wizard's poll (`DeployView`).
 *
 * TWO INVOCATIONS ON ONE ROW (AD-20's F-075). Each POST answers AT ONCE with the job id and the work continues in Next's
 * `after()` inside the same invocation — AD-11's 300 s (`maxDuration`) — so no artefact is ever a response body (AD-13) and
 * the wizard reads the row until it ends. A route handler, not a server action, for the flush's reason: a server action's
 * transition holds every other one in the editor while it runs.
 *
 * THE LOCK. Pre-flight, Ship it and re-activate each need this tab's session to hold a FRESH `edit_locks` row (`STALE_MS`),
 * read with the user's own client — `edit_locks` has no service-role grant — and answer 423 otherwise. A session reading
 * along takes the lock over first (D8g), in the editor. AD-19's per-site advisory lock is not this file's: `ship()` and
 * `activate()` take it themselves, inside `after()` (`server/site-lock.ts`, Story 7.25), so the press answers at once and the wait
 * shows as the pressed button's own busy state (R-98).
 *
 * THE TWO LIMITS (Story 7.25), each asked before any work is handed on and answered 429 with AD-24's envelope as JSON — its
 * `message` is the sentence the wizard says in its refusal line: R-295's compile budget at Run checks (`compileBudget`, before
 * `start`), FR-J11's per-site limit at Ship it (`siteLimit`, after the arm's own refusals). A count that cannot be read is a 502 and
 * nothing is handed on. Re-activate and Cancel are never limited: they compile nothing and they are the way back.
 *
 * STORY 7.27a — THE CUSTOMER'S CONSENT, AT RUN CHECKS (FR-J14): while library updates are pending for the linked site
 * (`server/library-updates.ts`' `pendingFor` — drift's baseline, read on the service role scoped by `user_id`), a Pre-flight starts
 * only with `library` naming the current release, which the Updates step's Update and ship sends; otherwise 409 with AD-24's
 * envelope as JSON, `message` the step's title and `detail` the rows, so a wizard that knew nothing (or a stale consent) opens the
 * step on the server's own rows. A pending set that cannot be read is a 502 and nothing starts (fail closed). The job then carries
 * its kind: `library_update` when it started over consented updates, else `normal`.
 *
 * STORY 7.27c — FR-C5'S COMPATIBILITY REDEPLOY: the one exemption from both. Run checks asks `compatOn` (through `pendingFor`: the
 * site connected, a baseline, every pending entry a `compatibility fix`, and the project's fingerprint now — `editsNow`, on the
 * user's own session — equal to the baseline's). When it holds, the job starts with no `library` and no lock, as
 * `compat_redeploy`; a Ship it or a re-activate on a job of that kind needs no lock either. Every other request is judged
 * exactly as before: a session without the lock is read only far enough to learn whether its request is a compatibility
 * redeploy, and is answered 423 otherwise — so the 423 now follows the compat arm. Download theme (`export/route.ts`) is never
 * exempt. Everything else still gates a compatibility redeploy: drift, R-295's budget, FR-J11's limit, both gates.
 *
 * THE WORK IS `server/deploy/run.ts`'s, over `DEPLOY_IO`; this file only judges the request, the lock and the job's stage.
 */

export const dynamic = 'force-dynamic'
/** AD-11: the deploy function's budget — Pre-flight's compile and both gates, or Ship it's upload, in one invocation. */
export const maxDuration = 300

const no = (status: number, body: string) => new NextResponse(body, { status, headers: { 'Cache-Control': 'no-store' } })
const json = (status: number, body: unknown) => NextResponse.json(body, { status, headers: { 'Cache-Control': 'no-store' } })

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await currentUser()
  if (!user) return no(401, 'Not signed in')
  const projectId = (await params).id
  if (!isUuid(projectId)) return no(404, 'Not found')

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return no(400, 'Not JSON')
  }
  if (typeof body !== 'object' || body === null) return no(400, 'Not an object')
  const { intent, session, job, mode, withoutSnapshot, overwrite, library } = body as Record<string, unknown>
  if (typeof intent !== 'string' || !(INTENTS as readonly string[]).includes(intent)) return no(400, 'Not an intent')
  if (typeof session !== 'string' || session.length === 0 || session.length > 64) return no(400, 'Bad session')
  if (intent !== 'preflight' && (typeof job !== 'string' || !isUuid(job))) return no(400, 'Bad job')
  if (intent === 'ship' && (typeof mode !== 'string' || !(MODES as readonly string[]).includes(mode))) return no(400, 'Bad mode')
  // Story 7.20a — B12b's Deploy without a snapshot: a boolean, or absent
  if (withoutSnapshot !== undefined && typeof withoutSnapshot !== 'boolean') return no(400, 'Bad withoutSnapshot')
  // Story 7.21 — D3a's Overwrite and ship anyway: a boolean, or absent
  if (overwrite !== undefined && typeof overwrite !== 'boolean') return no(400, 'Bad overwrite')
  // Story 7.27a — the release the customer consented to on the Updates step: a string, or absent
  if (library !== undefined && typeof library !== 'string') return no(400, 'Bad library')

  const act = intent as DeployIntent
  // Story 7.27c — the lock is asked once; a session without it goes on only as far as its compatibility redeploy is judged (below)
  const held = act === 'cancel' || (await holdsLock(projectId, session))
  const locked = () => no(423, 'This session does not hold the edit lock')

  if (act === 'preflight') {
    // the project's linked site, through the user's own session: RLS decides that the project is theirs at all
    // …and its Style Pack, which FR-J14's touch rule asks (Story 7.27a), and (Story 7.27c) whether the site is connected
    const sb = await supabaseServer()
    const [{ data, error }, connectedSites] = await Promise.all([
      sb.from('projects').select('linked_site_id, style_pack').eq('id', projectId).maybeSingle(),
      sb.from('sites').select('id').is('disconnected_at', null),
    ])
    if (error) return held ? no(502, 'The project could not be read') : locked()
    if (!data) return held ? no(404, 'Not found') : locked()
    if (typeof data.linked_site_id !== 'string') return held ? no(409, 'No site to ship to') : locked()
    const siteId = data.linked_site_id
    // Story 7.27a — what is pending for the site; Story 7.27c — and whether it is a compatibility redeploy (`compatOn`): a sites read
    // that failed counts as not connected — never compat, and its pending rows still ask (the review: `compatOn` keeps them)
    const connected = (connectedSites.data ?? []).some((site) => site.id === siteId)
    if (connectedSites.error) console.error('projects/deploy: the connected sites could not be read, so this is no compatibility redeploy', { code: connectedSites.error.code })
    const pending = await pendingFor({ projectId, siteId, userId: user.id, preset: presetIdIn(data.style_pack), connected, edits: () => editsNow(sb, { projectId, userId: user.id }) }, DEPLOY_IO).catch((e: unknown) => {
      console.error('projects/deploy: the library updates could not be read', { code: (e as { code?: string } | null)?.code })
      return undefined
    })
    if (pending === undefined) return held ? no(502, 'The library updates could not be read') : locked()
    const compat = pending?.compat === true
    // Story 7.27c — a session reading along starts only a compatibility redeploy
    if (!held && !compat) return locked()
    const budget = await compileBudget({ userId: user.id }, DEPLOY_IO).catch((e: unknown) => {
      console.error('projects/deploy: the compile budget could not be read', { code: (e as { code?: string } | null)?.code })
      return undefined
    })
    if (budget === undefined) return no(502, 'The compile budget could not be read')
    if (budget !== null) return json(429, budget)
    // Story 7.27a — pending library updates start nothing without the customer's word for this release; Story 7.27c — but the
    // compatibility fix alone asks for none (FR-C5)
    if (!compat && pending !== null && library !== pending.version) return json(409, { code: 'library_update', message: updatesTitle(pending.rows), detail: pending })
    let made
    try {
      made = await start({ projectId, siteId, userId: user.id, kind: compat ? 'compat_redeploy' : pending === null ? 'normal' : 'library_update' }, DEPLOY_IO)
    } catch {
      return no(502, 'The deploy could not be started')
    }
    after(() => preflight({ jobId: made.id, userId: user.id }, DEPLOY_IO))
    return json(202, { job: made.id })
  }

  const row = await DEPLOY_IO.jobs.read(job as string, user.id).catch(() => null)
  // Story 7.26: an export's row (`site_id` null) is `projects/[id]/export`'s, never a deploy's
  if (row === null || row.project_id !== projectId || row.site_id === null) return held ? no(404, 'Not found') : locked()
  // Story 7.27c — Ship it and re-activate of a compatibility redeploy need no lock (its Run checks was judged by `compatOn`, and
  // every Ship it judges it again over what would ship — `run.ts`' `stillCompat`); every other job's, as before
  if (!held && row.kind !== 'compat_redeploy') return locked()

  if (act === 'cancel') return (await cancel({ jobId: row.id, userId: user.id }, DEPLOY_IO)) ? json(200, { job: row.id }) : no(409, 'Past cancelling')
  if (act === 'ship') {
    if (row.stage !== 'awaiting_ship') return no(409, 'Not ready to ship')
    // R-264 (a): Deploy only while this project's theme is the live one would go live the moment it uploads — refused,
    // nothing uploaded (the ▾ row and S8a's card are greyed for the same reason, `uploadOnlyBlock`)
    if (mode === 'upload' && (await uploadOnlyRefused({ projectId, siteId: row.site_id, userId: user.id }, DEPLOY_IO).catch(() => true))) {
      return no(422, 'Deploy only is blocked')
    }
    // Story 7.21 — THE SERVER IS THE CONTROL: a Pre-flight that found drift (D3a) ships only on the customer's word, Overwrite and
    // ship anyway — nothing is uploaded otherwise. `ship()` asks again after a stale re-make
    if (row.stage_timings?.drift?.kind === 'found' && overwrite !== true) return no(409, 'Drift found')
    // Story 7.25 — FR-J11: the site record's accepted uploads in the hour, unless exempt; the job keeps resting with its artefact
    const limited = await siteLimit({ siteId: row.site_id, userId: user.id }, DEPLOY_IO).catch((e: unknown) => {
      console.error('projects/deploy: the deploy limit could not be read', { code: (e as { code?: string } | null)?.code })
      return undefined
    })
    if (limited === undefined) return no(502, 'The deploy limit could not be read')
    if (limited !== null) return json(429, limited)
    after(() => ship({ jobId: row.id, userId: user.id, mode: mode as Mode, withoutSnapshot: withoutSnapshot === true, overwrite: overwrite === true }, DEPLOY_IO))
    return json(202, { job: row.id })
  }
  // re-activate: D2e's and D2f's button, on a job that uploaded and is not live
  if (row.stage !== 'done' && row.stage !== 'failed') return no(409, 'Nothing to activate')
  after(() => activate({ jobId: row.id, userId: user.id }, DEPLOY_IO))
  return json(202, { job: row.id })
}

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await currentUser()
  if (!user) return no(401, 'Not signed in')
  const projectId = (await params).id
  const jobId = request.nextUrl.searchParams.get('job') ?? ''
  if (!isUuid(projectId) || !isUuid(jobId)) return no(404, 'Not found')
  // a read that FAILED is not a job that is gone: 404 sends the wizard back to Destination, mid-upload (the review, 2026-10-19)
  const row = await DEPLOY_IO.jobs.read(jobId, user.id).catch(() => undefined)
  if (row === undefined) return no(502, 'The deploy could not be read')
  if (row === null || row.project_id !== projectId) return no(404, 'Not found')
  const answer = await view({ jobId, userId: user.id }, DEPLOY_IO).catch((e: unknown) => {
    console.error('projects/deploy: the job could not be read', { code: (e as { code?: string } | null)?.code })
    return undefined
  })
  if (answer === undefined) return no(502, 'The deploy could not be read')
  return answer === null ? no(404, 'Not found') : json(200, answer)
}
