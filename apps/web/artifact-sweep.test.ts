// Story 7.22 — AD-33's artifact-retention job (`lib/artifact-sweep.ts`), its passes over fake deps, the spec's sweep rows:
// DW-380's stranded checks, DW-374's dead zips, a project over its cap, and the controls (a check resting on the linked site, the
// drift check's live copies) untouched. The route's door, schedule and queries are read from its source below; the real run is walk
// step 120's (production, on the owner's go).
import { test } from 'node:test'
import { STALE_UPLOAD_MS } from './lib/assets.ts'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { BATCH, BUDGET_MS, CRON_PATH, DEAD_AFTER_MS, overTheLeast, runSweep, type Dead, type Held, type Nudge, type Resting, type Stalled, type SweepDeps, type Unopened, type UnopenedFacts } from './lib/artifact-sweep.ts'
import { FEWEST_KEPT } from './lib/retention.ts'
import { BINDING_WORDS, bindingNudgeData, NUDGE_AFTER_MS } from './lib/template-binding.ts'
import { DEPLOY_COLUMNS, JOB_COLUMNS } from './server/deploy/run.ts'

const ROUTE = 'app/api/cron/prune-artifacts/route.ts'
const quiet = { log: () => {}, error: () => {} }
const job = (id: string, over: Partial<Resting> = {}): Resting => ({ id, userId: 'u', projectId: 'p', siteId: 'a', deployId: `d-${id}`, linkedSiteId: 'a', ...over })

/** Fake deps over every pass; every call recorded in order. */
function deps(over: Partial<{
  resting: Resting[] | Error; dead: Dead[] | Error; held: Held[] | Error; abandonFails: string[]; claimedFirst: string[]; dropFails: string[]; dropped: string[]; prune: Record<string, { pruned: number; failed: number } | Error>
  /** Story 7.30 — pass 4: the candidates, each one's re-read by id, the claims another run took first, and inserts that fail */
  unopened: Unopened[] | Error; facts: Record<string, UnopenedFacts | Error>; lostClaims: string[]; notifyFails: string[]
  /** Story 7.31 — pass 0: the jobs left moving, the ones another hand settled first, and settles that fail */
  stalled: Stalled[] | Error; settledFirst: string[]; settleFails: string[]
  /** Story 8.3 — pass 5: the image files no row names, and a removal that fails */
  uncounted: string[] | Error; clearFails: boolean
}> = {}) {
  const calls: string[] = []
  const nudges: Nudge[] = []
  /** the claim's column, as the compare-and-set reads it: set once, by the first call */
  const claimed = new Set<string>(over.lostClaims ?? [])
  const d: SweepDeps = {
    async stalled(limit) {
      calls.push(`stalled:${limit}`)
      if (over.stalled instanceof Error) throw over.stalled
      return over.stalled ?? []
    },
    async settle(j) {
      calls.push(`settle:${j.id}`)
      if (over.settleFails?.includes(j.id)) throw Object.assign(new Error('x'), { code: '57014' })
      return !over.settledFirst?.includes(j.id)
    },
    async resting(limit) {
      calls.push(`resting:${limit}`)
      if (over.resting instanceof Error) throw over.resting
      return over.resting ?? []
    },
    async abandon(j) {
      calls.push(`abandon:${j.id}`)
      if (over.abandonFails?.includes(j.id)) throw Object.assign(new Error('x'), { code: '57014' })
      return !over.claimedFirst?.includes(j.id)
    },
    async dead(before, limit) {
      calls.push(`dead:${limit}:${before.toISOString()}`)
      if (over.dead instanceof Error) throw over.dead
      return over.dead ?? []
    },
    async drop(row) {
      calls.push(`drop:${row.id}`)
      if (over.dropFails?.includes(row.id)) throw Object.assign(new Error('x'), { code: 'storage_503' })
      return over.dropped === undefined || over.dropped.includes(row.id)
    },
    async held() {
      calls.push('held')
      if (over.held instanceof Error) throw over.held
      return over.held ?? []
    },
    async prune(p) {
      calls.push(`prune:${p.projectId}`)
      const answer = over.prune?.[p.projectId] ?? { pruned: 0, failed: 0 }
      if (answer instanceof Error) throw answer
      return answer
    },
    async unopened(before, limit) {
      calls.push(`unopened:${limit}:${before.toISOString()}`)
      if (over.unopened instanceof Error) throw over.unopened
      return over.unopened ?? []
    },
    async facts(row) {
      calls.push(`facts:${row.id}`)
      const answer = over.facts?.[row.id] ?? null
      if (answer instanceof Error) throw answer
      return answer
    },
    async claim(row) {
      calls.push(`claim:${row.id}`)
      if (claimed.has(row.id)) return false
      claimed.add(row.id)
      return true
    },
    async notify(nudge) {
      calls.push(`notify:${nudge.data.deploy_id}`)
      if (over.notifyFails?.includes(nudge.data.deploy_id)) throw Object.assign(new Error('x'), { code: '57014' })
      nudges.push(nudge)
    },
    async uncounted(before, limit) {
      calls.push(`uncounted:${limit}:${before.toISOString()}`)
      if (over.uncounted instanceof Error) throw over.uncounted
      return over.uncounted ?? []
    },
    async clear(names) {
      calls.push(`clear:${names.join(',')}`)
      if (over.clearFails) throw Object.assign(new Error('x'), { code: 'storage_503' })
      return names.length
    },
  }
  return { d, calls, nudges }
}

const dead = (id: string): Stalled => ({ id, userId: 'u' })

test('pass 0 (Story 7.31): every deploy left moving is settled, FIRST — a zip a moving job holds is free for pass 2 the same night; one the wizard\'s poll settled meanwhile is not counted', async () => {
  const { d, calls } = deps({ stalled: [dead('a'), dead('polled'), dead('b')], settledFirst: ['polled'], resting: [job('moved', { linkedSiteId: 'b' })] })
  const t = await runSweep(d, quiet)
  assert.deepEqual(calls.slice(0, 5), [`stalled:${BATCH}`, 'settle:a', 'settle:polled', 'settle:b', `resting:${BATCH}`], 'one batch, before every other pass')
  assert.deepEqual(t, { settled: 2, abandoned: 1, dropped: 0, pruned: 0, nudged: 0, cleared: 0, failed: 0 })
})

test('pass 0: one job\'s failure is counted and the rest go on; a read that fails counts and the next pass runs — the run answers 500 for either', async () => {
  const errors: unknown[] = []
  const { d, calls } = deps({ stalled: [dead('a'), dead('b')], settleFails: ['a'], resting: [job('moved', { linkedSiteId: 'b' })] })
  const t = await runSweep(d, { log: () => {}, error: (...a: unknown[]) => errors.push(a) })
  assert.ok(calls.includes('settle:b'))
  assert.deepEqual(t, { settled: 1, abandoned: 1, dropped: 0, pruned: 0, nudged: 0, cleared: 0, failed: 1 })
  assert.deepEqual(errors, [['prune-artifacts: failed', { step: 'settle', job: 'a', code: '57014' }]], 'ids, a step and a code')
  const unread = deps({ stalled: new Error('db'), resting: [job('moved', { linkedSiteId: 'b' })] })
  const u = await runSweep(unread.d, quiet)
  assert.equal(u.failed, 1)
  assert.equal(u.abandoned, 1)
})

test('pass 0: the budget — no settle is started once BUDGET_MS is spent, and no pass after it', async () => {
  let clock = 0
  const { d, calls } = deps({ stalled: [dead('a'), dead('b')], resting: [job('moved', { linkedSiteId: null })] })
  const settle = d.settle.bind(d)
  d.settle = async (j) => {
    const moved = await settle(j)
    clock += BUDGET_MS
    return moved
  }
  await runSweep(d, quiet, () => clock)
  assert.deepEqual(calls, [`stalled:${BATCH}`, 'settle:a'], 'the rest wait a night')
})

test('pass 1 (DW-380): a check resting on a site its project no longer links — or on none — is abandoned; one resting on the linked site is the control, untouched', async () => {
  const { d, calls } = deps({ resting: [job('moved', { linkedSiteId: 'b' }), job('unlinked', { linkedSiteId: null }), job('here')] })
  const t = await runSweep(d, quiet)
  assert.deepEqual(calls.filter((c) => c.startsWith('abandon:')), ['abandon:moved', 'abandon:unlinked'])
  assert.equal(t.abandoned, 2)
  assert.equal(t.failed, 0)
})

test('pass 1: a stranded check a Ship it claimed since the read is left alone and not counted (the claim-first abandon, the review)', async () => {
  const { d } = deps({ resting: [job('shipped', { linkedSiteId: 'b' }), job('moved', { linkedSiteId: 'b' })], claimedFirst: ['shipped'] })
  const t = await runSweep(d, quiet)
  assert.deepEqual(t, { settled: 0, abandoned: 1, dropped: 0, pruned: 0, nudged: 0, cleared: 0, failed: 0 })
})

test('pass 2 (DW-374): the dead zips older than a day are dropped (the pointer-first `drop`); one another hand changed first is not counted', async () => {
  const now = Date.parse('2026-11-25T04:50:00Z')
  const { d, calls } = deps({ dead: [{ id: 'f1', userId: 'u', path: 'p/f1.zip' }, { id: 'f2', userId: 'u', path: 'p/f2.zip' }], dropped: ['f1'] })
  const t = await runSweep(d, quiet, () => now)
  assert.ok(calls.includes(`dead:${BATCH}:${new Date(now - DEAD_AFTER_MS).toISOString()}`), 'asked for rows a whole day old, one batch')
  assert.deepEqual(calls.filter((c) => c.startsWith('drop:')), ['drop:f1', 'drop:f2'])
  assert.equal(t.dropped, 1)
})

test('pass 3 (FR-J7): only projects holding more versions than the fewest any plan keeps are pruned — by the one rule — and their pruned rows are counted', async () => {
  const many = (projectId: string, n: number): Held[] => Array.from({ length: n }, () => ({ projectId, userId: 'u' }))
  const { d, calls } = deps({ held: [...many('over', FEWEST_KEPT + 1), ...many('at', FEWEST_KEPT)], prune: { over: { pruned: 1, failed: 0 } } })
  const t = await runSweep(d, quiet)
  assert.deepEqual(calls.filter((c) => c.startsWith('prune:')), ['prune:over'], 'a project at the fewest kept has nothing any plan prunes')
  assert.equal(t.pruned, 1)
  assert.deepEqual(overTheLeast([{ projectId: 'x', userId: 'u1' }, { projectId: 'x', userId: 'u2' }]), [], 'counted per owner and project')
})

test('the passes run in order — stranded checks first, so a zip they freed is no dead zip to drop twice — and each item\'s failure counts and never stops the rest', async () => {
  const { d, calls } = deps({
    resting: [job('a', { linkedSiteId: 'b' }), job('b', { linkedSiteId: 'b' })],
    abandonFails: ['a'],
    dead: [{ id: 'f1', userId: 'u', path: 'p/f1.zip' }, { id: 'f2', userId: 'u', path: 'p/f2.zip' }],
    dropFails: ['f1'],
    held: Array.from({ length: FEWEST_KEPT + 1 }, () => ({ projectId: 'p', userId: 'u' })),
    prune: { p: { pruned: 1, failed: 2 } },
  })
  const t = await runSweep(d, quiet)
  const order = calls.map((c) => c.split(':')[0])
  assert.ok(order.lastIndexOf('abandon') < order.indexOf('dead') && order.lastIndexOf('drop') < order.indexOf('held'), calls.join(' '))
  assert.deepEqual(t, { settled: 0, abandoned: 1, dropped: 1, pruned: 1, nudged: 0, cleared: 0, failed: 1 + 1 + 2 }, 'one abandon, one drop and two of the prune\'s rows failed')
})

test('a pass whose read fails counts and the next pass still runs; a prune whose plan read failed counts (nothing pruned there)', async () => {
  const { d, calls } = deps({
    resting: new Error('db'),
    dead: new Error('db'),
    held: Array.from({ length: FEWEST_KEPT + 1 }, () => ({ projectId: 'p', userId: 'u' })),
    prune: { p: Object.assign(new Error('plan'), { code: 'plan_unread' }) },
  })
  const t = await runSweep(d, quiet)
  assert.ok(calls.includes('held') && calls.includes('prune:p'))
  assert.equal(t.failed, 3)
})

test('the budget: no item is started once BUDGET_MS is spent — the rest wait a night', async () => {
  let clock = 0
  const { d, calls } = deps({ resting: [job('a', { linkedSiteId: null }), job('b', { linkedSiteId: null })] })
  const abandon = d.abandon.bind(d)
  d.abandon = async (j) => {
    const claimed = await abandon(j)
    clock += BUDGET_MS
    return claimed
  }
  await runSweep(d, quiet, () => clock)
  assert.deepEqual(calls.filter((c) => c.startsWith('abandon:')), ['abandon:a'])
  assert.ok(!calls.includes('held'), 'no pass starts past the budget')
})

test('the route: the door before any read, `force-dynamic`, the ceiling stated past the budget, `runSweep` run, a 500 when anything failed — and the queries keep the controls', () => {
  const flat = readFileSync(ROUTE, 'utf8').replace(/\/\*[^]*?\*\/|\/\/[^\n]*/g, ' ').replace(/\s+/g, ' ')
  assert.ok(flat.indexOf('authorized(request.headers.get') < flat.indexOf('supabaseAdmin()'), 'the CRON_SECRET door comes before any read')
  assert.match(flat, /export const dynamic = 'force-dynamic'/)
  const ceiling = /export const maxDuration = (\d+)/.exec(flat)
  assert.ok(ceiling && BUDGET_MS < Number(ceiling[1]) * 1000)
  assert.match(flat, /runSweep\(deps\)/)
  assert.match(flat, /status: totals\.failed \? 500 : 200/)
  assert.match(flat, /'Cache-Control': 'no-store'/)
  assert.match(flat, /await abandon\(io, /, 'pass 1 is run.ts\'s own abandon')
  assert.match(flat, /pruneProject\(project, RETENTION_IO\)/, 'pass 3 is the one prune')
  // the dead zips: never a version, never one a resting check names, and the clear re-checks both before the object goes
  assert.match(flat, /\.not\('status', 'in', '\(uploaded,live\)'\) \.not\('artifact_path', 'is', null\) \.lt\('created_at', before\.toISOString\(\)\)/)
  // …every job NOT AT REST holds its zip — a Ship it under way reads it after leaving awaiting_ship (the review, 2026-11-25)
  assert.match(flat, /from\('deploy_jobs'\)\.select\('id, deploy_id'\)\.in\('stage', \[\.\.\.MOVING, 'awaiting_ship'\]\)/)
  // pass 1 claims the job off awaiting_ship before `abandon` touches its row or its object
  assert.match(flat, /update\(\{ stage: 'cancelled', [^}]*\}\) \.eq\('id', job\.id\) \.eq\('user_id', job\.userId\) \.eq\('stage', 'awaiting_ship'\)/)
  assert.ok(flat.indexOf(".eq('stage', 'awaiting_ship') .select('id')") < flat.indexOf('await abandon(io, '), 'the claim comes first')
  // every cross-account read pages past the Data API's max_rows until an empty page: none is one bare read
  for (const step of ['stalled', 'resting', 'dead held', 'dead', 'held']) assert.match(flat, new RegExp(`\\.range\\(from, to\\)[^;]*'${step}'`), `${step} pages`)
  assert.match(flat, /if \(!data\?\.length\) break/, 'a page stops only when EMPTY')
  assert.match(flat, /\.eq\('artifact_path', row\.path\) \.not\('status', 'in', '\(uploaded,live\)'\) \.select\('id'\)/)
  // nothing here lists a prefix: an object no row names (the live copies under `live/`) is never touched
  assert.doesNotMatch(flat, /listV2|drainPrefix|\/live\//)
  assert.equal(CRON_PATH, '/api/cron/prune-artifacts')
  // Story 7.30 — pass 4's candidates: live, activated, a custom template shipped, neither stamp set, activated before the cut, paged
  assert.match(flat, /\.eq\('status', 'live'\) \.eq\('activated', true\) \.neq\('emitted_custom_templates', '\{\}'\) \.is\('binding_opened_at', null\) \.is\('binding_nudged_at', null\) \.is\('template_binding_checklist\.marked_done_at', null\) \.lt\('activated_at', before\.toISOString\(\)\)/)
  // …and only a deploy holding an UNTICKED row (the review, 2026-12-01): the embed is `!inner`, so all-ticked and routed-only drop out
  assert.match(flat, /binding_nudged_at, template_binding_checklist!inner\(filename\)'\)/)
  assert.match(flat, /\.range\(from, to\)[^;]*'unopened'/, 'unopened pages')
  // …newest activation first, so the never-due candidates (all ticked, routed-only, superseded, disconnected) never fill the batch
  assert.match(flat, /\.lt\('activated_at', before\.toISOString\(\)\) \.order\('activated_at', \{ ascending: false \}\) \.order\('id', \{ ascending: false \}\) \.range\(from, to\)/)
  // …re-read on the candidate's own user: the site's newest live deploy, its rows, a CONNECTED site
  assert.match(flat, /from\('sites'\)\.select\('url'\)\.eq\('id', row\.siteId\)\.eq\('user_id', row\.userId\)\.is\('disconnected_at', null\)/)
  // …the newest live deploy ON THAT SITE compared with the candidate itself, and its rows read on its own user in the card's order,
  // a null stamp read as unticked (the review: a flipped mapping would nudge the finished and spare the unfinished)
  assert.match(flat, /from\('deploys'\)\.select\('id'\)\.eq\('site_id', row\.siteId\)\.eq\('user_id', row\.userId\)\.eq\('activated', true\)\.eq\('status', 'live'\)\.order\('activated_at', \{ ascending: false \}\)\.limit\(1\)/)
  assert.match(flat, /newestLive: \(newest\.data as \{ id: string \}\[\] \| null\)\?\.\[0\]\?\.id === row\.id/)
  assert.match(flat, /\.eq\('id', row\.id\)\.eq\('user_id', row\.userId\)\.eq\('template_binding_checklist\.user_id', row\.userId\)\.maybeSingle\(\)/)
  assert.match(flat, /rows: bindingRows\(held\?\.template_binding_checklist \?\? \[\], held\?\.emitted_custom_templates \?\? \[\]\)/)
  // the claim: a compare-and-set from null, never over an opened checklist, before the insert
  assert.match(flat, /\.update\(\{ binding_nudged_at: at \}\) \.eq\('id', row\.id\) \.eq\('user_id', row\.userId\) \.is\('binding_nudged_at', null\) \.is\('binding_opened_at', null\) \.select\('id'\)/)
  assert.match(flat, /from\('notifications'\)\.insert\(nudge\)/)
  // Story 7.31 — pass 0's candidates: a SITE's job (never an export's), still moving, untouched for the stall rule's own time
  assert.match(flat, /from\('deploy_jobs'\) \.select\('id, user_id'\) \.in\('stage', \[\.\.\.MOVING\]\) \.not\('site_id', 'is', null\) \.lt\('updated_at', new Date\(Date\.now\(\) - STALLED_MS\)\.toISOString\(\)\)/)
  // …the row read again, and settled by the wizard's own rule: its claim a compare-and-set on the stage that read found
  assert.match(flat, /const row = await io\.jobs\.read\(job\.id, job\.userId\) return row !== null && settleStalled\(io, row\)/)
  assert.match(flat, /async claim\(id, userId, from, patch\) \{ const \{ data, error \} = await admin\.from\('deploy_jobs'\)\.update\(\{[^}]*\}\)\.eq\('id', id\)\.eq\('user_id', userId\)\.eq\('stage', from\)\.select\('id'\)/)
  // …over the whole rows `deploy-io.ts` reads, never a list of its own that a cast hides (the Review: a missing `error` told nobody, a
  // missing `status` emailed about a theme Ghost holds)
  assert.match(flat, /from\('deploys'\)\.select\(DEPLOY_COLUMNS\)/)
  assert.match(flat, /from\('deploy_jobs'\)\.select\(JOB_COLUMNS\)/)
  for (const column of ['id', 'project_id', 'user_id', 'site_id', 'stage', 'cancel_requested', 'deploy_id', 'error', 'updated_at']) assert.ok(JOB_COLUMNS.split(', ').includes(column), column)
  for (const column of ['id', 'version', 'status', 'gscan', 'quality', 'artifact_path', 'accepted_at']) assert.ok(DEPLOY_COLUMNS.split(', ').includes(column), column)
  // …R-318's question on the job's own site and user, since its last touch
  assert.match(flat, /from\('deploys'\)\.select\('accepted_at'\)\.eq\('site_id', siteId\)\.eq\('user_id', userId\)\.gte\('accepted_at', since\)/)
  // …and told through the one telling
  assert.match(flat, /tell: tellIo\(\(\) => admin\)/)
  // Story 8.3 — pass 5: the definer's own answer, a day old and one batch, out of the bucket through its one door, and nothing listed
  assert.match(flat, /admin\.rpc\('uncounted_asset_objects', \{ p_before: before\.toISOString\(\), p_limit: limit \}\)/)
  assert.match(flat, /await assetBucket\(\)\.remove\(names\)/)
})

// ── Story 7.30 — pass 4, FR-I6's one nudge ──

const NOW = Date.parse('2026-12-03T04:50:00Z')
const D1 = '00000000-0000-4000-8000-000000000001'
const S1 = '00000000-0000-4000-8000-000000000002'
const P1 = '00000000-0000-4000-8000-000000000003'
const candidate = (id = D1, over: Partial<Unopened> = {}): Unopened => ({ id, userId: 'u', siteId: S1, projectId: P1, activatedAt: new Date(NOW - NUDGE_AFTER_MS - 3_600_000).toISOString(), openedAt: null, nudgedAt: null, ...over })
const due = (over: Partial<NonNullable<UnopenedFacts>> = {}): UnopenedFacts => ({ newestLive: true, rows: [{ label: 'Long Read', done: true }, { label: 'Landing', done: false }], host: 'ghost6.inflozo.com', ...over })

test('pass 4 (FR-I6): a live deploy unopened and unticked a day after it went live gets exactly one deploy notification — its title, body, link and AD-25 payload — claimed before the insert', async () => {
  const { d, calls, nudges } = deps({ unopened: [candidate()], facts: { [D1]: due() } })
  const t = await runSweep(d, quiet, () => NOW)
  assert.ok(calls.includes(`unopened:${BATCH}:${new Date(NOW - NUDGE_AFTER_MS).toISOString()}`), 'asked for deploys live a whole day, one batch')
  assert.ok(calls.indexOf(`claim:${D1}`) < calls.indexOf(`notify:${D1}`), 'the claim comes first')
  assert.equal(t.nudged, 1)
  assert.equal(t.failed, 0)
  assert.deepEqual(nudges, [{
    user_id: 'u', kind: 'deploy', title: BINDING_WORDS.nudgeTitle('ghost6.inflozo.com'), body: BINDING_WORDS.nudgeBody(['Landing']), link: '/sites',
    data: { event: 'template_binding', deploy_id: D1, site_id: S1, project_id: P1 },
  }])
  assert.ok(bindingNudgeData.safeParse(nudges[0]?.data).success)
  // the claim stands: a second run over the same world writes nothing more
  const again = await runSweep(d, quiet, () => NOW)
  assert.equal(again.nudged, 0)
  assert.equal(nudges.length, 1)
})

test('pass 4: not due — every row ticked, no longer the site\'s newest live deploy, live under a day, opened or nudged meanwhile, or the site gone — writes nothing and claims nothing', async () => {
  const fresh = candidate('00000000-0000-4000-8000-0000000000f1', { activatedAt: new Date(NOW - NUDGE_AFTER_MS + 60_000).toISOString() })
  const opened = candidate('00000000-0000-4000-8000-0000000000f2', { openedAt: '2026-12-02T10:00:00Z' })
  const { d, calls, nudges } = deps({
    unopened: [candidate('00000000-0000-4000-8000-0000000000a1'), candidate('00000000-0000-4000-8000-0000000000a2'), candidate('00000000-0000-4000-8000-0000000000a3'), fresh, opened],
    facts: {
      '00000000-0000-4000-8000-0000000000a1': due({ rows: [{ label: 'Long Read', done: true }] }),
      '00000000-0000-4000-8000-0000000000a2': due({ newestLive: false }),
      '00000000-0000-4000-8000-0000000000a3': null,
      [fresh.id]: due(),
      [opened.id]: due(),
    },
  })
  const t = await runSweep(d, quiet, () => NOW)
  assert.equal(nudges.length, 0)
  assert.ok(!calls.some((c) => c.startsWith('claim:')), calls.join(' '))
  assert.deepEqual(t, { settled: 0, abandoned: 0, dropped: 0, pruned: 0, nudged: 0, cleared: 0, failed: 0 })
})

test('pass 4: a claim lost to a parallel run means no insert; an insert that fails after the claim is logged, counted and never retried — the next run writes nothing', async () => {
  const lost = deps({ unopened: [candidate()], facts: { [D1]: due() }, lostClaims: [D1] })
  const l = await runSweep(lost.d, quiet, () => NOW)
  assert.ok(lost.calls.includes(`claim:${D1}`) && !lost.calls.includes(`notify:${D1}`))
  assert.deepEqual(l, { settled: 0, abandoned: 0, dropped: 0, pruned: 0, nudged: 0, cleared: 0, failed: 0 })
  const errors: unknown[] = []
  const broken = deps({ unopened: [candidate()], facts: { [D1]: due() }, notifyFails: [D1] })
  const b = await runSweep(broken.d, { log: () => {}, error: (...a: unknown[]) => errors.push(a) }, () => NOW)
  assert.equal(b.nudged, 0)
  assert.equal(b.failed, 1, 'the run answers red')
  assert.ok(JSON.stringify(errors).includes('will not be retried'))
  const next = await runSweep(broken.d, quiet, () => NOW)
  assert.equal(broken.calls.filter((c) => c === `notify:${D1}`).length, 1, 'the claim stands: never a second insert')
  assert.equal(next.failed, 0)
})

test('pass 4: a payload AD-25 refuses is refused BEFORE the claim — counted red, nothing claimed, so a fixed run can still nudge it (the review, 2026-12-01)', async () => {
  const bad = deps({ unopened: [candidate(D1, { projectId: 'not-a-uuid' })], facts: { [D1]: due() } })
  const t = await runSweep(bad.d, quiet, () => NOW)
  assert.equal(t.failed, 1)
  assert.equal(t.nudged, 0)
  assert.ok(!bad.calls.includes(`claim:${D1}`), 'no claim spent')
  // the control: the same candidate with its real project id is claimed and nudged
  const good = deps({ unopened: [candidate()], facts: { [D1]: due() } })
  assert.equal((await runSweep(good.d, quiet, () => NOW)).nudged, 1)
  assert.ok(good.calls.includes(`claim:${D1}`))
})

test('pass 4 runs after pass 3, and a read that fails counts without stopping the others; a re-read that throws counts and claims nothing', async () => {
  const { d, calls } = deps({ held: new Error('db'), unopened: [candidate()], facts: { [D1]: new Error('db') } })
  const t = await runSweep(d, quiet, () => NOW)
  assert.ok(calls.indexOf('held') < calls.findIndex((c) => c.startsWith('unopened:')))
  assert.ok(!calls.includes(`claim:${D1}`))
  assert.equal(t.failed, 2)
  const gone = deps({ unopened: new Error('db') })
  assert.equal((await runSweep(gone.d, quiet, () => NOW)).failed, 1)
})

// ── Story 8.3 — pass 5, the image files no row names (DW-437) ──

test('pass 5 (DW-437): the image files no row names, a whole day old, one batch — removed by those names alone, LAST, and the batch logged by its count', async () => {
  const lines: unknown[] = []
  const names = ['u/a/original.webp', 'u/a/400.webp']
  const { d, calls } = deps({ uncounted: names, unopened: [candidate()], facts: { [D1]: due() } })
  const t = await runSweep(d, { log: (...a: unknown[]) => lines.push(a), error: () => {} }, () => NOW)
  assert.ok(calls.includes(`uncounted:${BATCH}:${new Date(NOW - DEAD_AFTER_MS).toISOString()}`), 'a day old, one batch')
  assert.deepEqual(calls.slice(-2), [`uncounted:${BATCH}:${new Date(NOW - DEAD_AFTER_MS).toISOString()}`, `clear:${names.join(',')}`], 'after every other pass, and exactly the names it was told')
  assert.equal(t.cleared, 2)
  assert.deepEqual(lines.at(-1), ['prune-artifacts: uncounted image files removed', { files: 2, asked: 2, more: false }], 'counts, and never a name: names carry a user id')
  // a full batch says so: more may be waiting than one batch a night clears (Story 8.3's Review)
  const lots = Array.from({ length: BATCH }, (_, i) => `u/a${i}/original.webp`)
  const full: unknown[] = []
  await runSweep(deps({ uncounted: lots }).d, { log: (...a: unknown[]) => full.push(a), error: () => {} }, () => NOW)
  assert.deepEqual(full.at(-1), ['prune-artifacts: uncounted image files removed', { files: BATCH, asked: BATCH, more: true }])
  // and no upload's last call can make a row of a file this old (`asset-upload.ts`), so the pass never takes a counted one
  assert.ok(STALE_UPLOAD_MS < DEAD_AFTER_MS, 'the upload refuses files well before the pass takes them')
  // none: nothing removed, nothing said
  const none = deps()
  assert.equal((await runSweep(none.d, quiet, () => NOW)).cleared, 0)
  assert.ok(!none.calls.some((c) => c.startsWith('clear:')))
})

test('pass 5: a read that fails removes nothing; a removal that fails counts — and either answers 500', async () => {
  const unread = deps({ uncounted: new Error('db') })
  const u = await runSweep(unread.d, quiet, () => NOW)
  assert.deepEqual([u.cleared, u.failed], [0, 1])
  assert.ok(!unread.calls.some((c) => c.startsWith('clear:')))
  const errors: unknown[] = []
  const refused = deps({ uncounted: ['u/a/original.webp'], clearFails: true })
  const r = await runSweep(refused.d, { log: () => {}, error: (...a: unknown[]) => errors.push(a) }, () => NOW)
  assert.deepEqual([r.cleared, r.failed], [0, 1])
  assert.deepEqual(errors, [['prune-artifacts: failed', { step: 'clear', code: 'storage_503' }]])
  // and a spent budget starts no pass 5
  let clock = NOW
  const late = deps({ uncounted: ['u/a/original.webp'] })
  const unopened = late.d.unopened.bind(late.d)
  late.d.unopened = async (before, limit) => {
    clock += BUDGET_MS
    return unopened(before, limit)
  }
  await runSweep(late.d, quiet, () => clock)
  assert.ok(late.calls.some((c) => c.startsWith('unopened:')), 'the control: pass 4 ran')
  assert.ok(!late.calls.some((c) => c.startsWith('uncounted:')))
})
