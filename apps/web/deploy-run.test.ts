// Story 7.18a — the deploy's shell (`server/deploy/run.ts`) over a fake io, the spec's I/O matrix row by row: every stage
// edge, cancel, abandon, stale, the retry rule, the binding and the routes step. The real io is `deploy-io.ts`; the
// rule (Ghost's answers, the sentences, the step) is `lib/deploy.ts`'s and has its own test (`deploy.test.ts`).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { CompileRefusal } from '@inflozo/theme-compiler/refusal'
import type { CompiledTheme } from '@inflozo/theme-compiler'
import { THEME_BUDGET } from '@inflozo/theme-compiler/budget'
import { LIBRARY_VERSION, type Changelog } from '@inflozo/library'
import type { Finding, QualityVerdict, Verdict } from '@inflozo/theme-compiler/gate'
import { ACCOUNT_COMPILES_PER_HOUR, budgetFinding, DEPLOY_WORDS, imageGoneFinding, editsHash, endingOf, EXPORT_WORDS, exportPath, SITE_DEPLOYS_PER_HOUR, SNAPSHOT_WORDS, stepOf } from './lib/deploy.ts'
import type { RoutesOutcome } from './lib/routes-upload.ts'
import { putBack, type PutBackIo } from './server/deploy/put-back.ts'
import { actionOf, newestAccepted } from './lib/retention.ts'
import { abandon, activate, cancel, compileBudget, exportTheme, exportView, preflight, preflightFacts, settleStalled, ship, siteLimit, start, startExport, STALLED_MS, uploadOnlyRefused, view, type DeployIo, type DeployRow, type JobRow } from './server/deploy/run.ts'
import type { ProjectRead } from './server/deploy/project-input.ts'
import { DEPLOY_MAIL, deployOutcomeData, type DeployNotice } from './lib/deploy-email.ts'
import type { Snapshot, SnapshotAnswer } from './server/snapshot.ts'
import { zipTheme } from './server/deploy/zip.ts'
import { LIVE_COPY_MAX_BYTES, liveCopyPath, type DriftRecord } from './lib/drift.ts'

const P = '00000000-0000-4000-8000-0000000000aa'
const S = '00000000-0000-4000-8000-0000000000bb'
const U = '00000000-0000-4000-8000-0000000000cc'

const finding = (level: 'error' | 'warning', code = level === 'error' ? 'markup_invalid' : 'contrast_low'): Finding =>
  ({ code, message: `${code} said`, level, fatal: false, refs: ['home.hbs'] })
const verdict = (errors: Finding[] = [], warnings: Finding[] = []): Verdict => ({ major: 6, gscan: '6.4.2', blocked: errors.length > 0, errors, warnings })
const quality = (errors: Finding[] = [], warnings: Finding[] = []): QualityVerdict => ({ blocked: errors.length > 0, errors, warnings })

type Answer = { ok: boolean; status: number; body: unknown; text: string }
const okAnswer = (body: unknown = { themes: [{ name: 'inflozo-notes' }] }): Answer => ({ ok: true, status: 200, body, text: JSON.stringify(body) })
const bad = (status: number, body: unknown = {}, text = JSON.stringify(body)): Answer => ({ ok: false, status, body, text })
const adminError = (code: string) => Object.assign(new Error(code), { name: 'AdminError', code })
/** Story 7.27c — the rows the customer edits, as a read hands them (`ProjectRead.edits`); Story 7.28 — and the credit's decision */
const EDITS = { project: { name: 'Notes', slug: 'notes', dark_enabled: true, posts_per_page: 6, style_pack: { preset: 'paper' }, language: 'en' }, templates: [], settings: [], overrides: [], cards: null, routing: {}, customs: [], credit: true } as ProjectRead['edits']
/** Story 7.27a — the compiler's record, as a project with Three Up on Home compiles: Home and its page 2 (`index.hbs`) */
const PLACED: CompiledTheme['placed'] = [{ sectionId: 'grid0001', designId: 'a17/1', template: 'home.hbs' }, { sectionId: 'grid0001', designId: 'a17/1', template: 'index.hbs' }]

/** One world: the rows, the bucket, Ghost's answers and every call made, in order. */
function world(over: {
  read?: () => ProjectRead | null
  compile?: () => unknown
  gscan?: Verdict
  quality?: QualityVerdict
  upload?: Array<Answer | Error>
  activate?: Array<Answer | Error>
  routes?: Array<RoutesOutcome | Error>
  put?: Array<Error | null>
  bind?: 'ok' | 'taken'
  hash?: string[]
  /** the project Inflozo's record says is live on the site; by default this project once it has an activated deploy */
  liveProject?: string | null
  /** Story 7.18b — the project's link as Ship it reads it NOW; by default the job's own site */
  link?: { now: { id: string; url: string } | null; was: string | null }
  /** Story 7.18b — the compiled files (by default two); Story 7.29: a picture's bytes too */
  files?: Record<string, string | Uint8Array>
  /** Story 7.29 — the compiler's record of the pictures it shipped (by default none) */
  pictures?: CompiledTheme['pictures']
  /** Story 7.20a — whether any project of the user's has a binding for the site; by default YES (not the first upload) */
  siteBound?: boolean
  /** Story 7.20a — the capture's answers in turn (by default a theme captured), and a hook run while it works */
  snapshot?: Array<Snapshot | Error>
  duringSnapshot?: (jobs: Map<string, JobRow>) => void
  /** Story 7.21 — the compile's section record (by default none), and the live theme's answers in turn — each read recorded by
   *  the name it asked — with a hook run while it reads */
  sections?: Record<string, { id: string; layer: string; category: string }>
  live?: Array<SnapshotAnswer | Error>
  duringLive?: (jobs: Map<string, JobRow>) => void
  /** Story 7.22 — the prune's answers in turn (by default it prunes nothing and answers) */
  prune?: Array<Error | null>
  /** Story 7.25 — the site's lock: held in turn per key (a promise chain, each enter and leave an event), never held within the
   *  wait (with a hook run while it "waits"), open (no serializing at all — the control), or not taken (a throw). Settable later */
  lock?: 'held' | 'never' | 'open' | 'throws'
  duringWait?: (jobs: Map<string, JobRow>) => void
  /** Story 7.26 — each gscan's verdict by major (by default `gscan`'s), the stored custom settings the freeze stamps (key and
   *  `frozen_at`), and the freeze's and the exports row's answers in turn (an Error throws) */
  gscanBy?: Partial<Record<5 | 6, Verdict>>
  settings?: { key: string; frozen_at: string | null }[]
  freeze?: Array<Error | null>
  exportsInsert?: Array<Error | null>
  /** Story 7.27a — the compiler's record of every section it draws (by default Three Up on Home and its page 2), and the library's
   *  record (by default none handed in: the bundled one) */
  placed?: CompiledTheme['placed']
  changelog?: Changelog
  /** Story 7.30 — the checklist write's and the deployed names' answers in turn (an Error throws) */
  checklist?: Array<Error | null>
  names?: Array<Error | null>
  /** Story 7.31 — each telling's answer in turn (an Error throws, which `tell-io.ts` never does) */
  notify?: Array<Error | null>
  mail?: Array<Error | null>
  /** Story 7.32 — the read of the versions made, in turn (an Error throws) */
  made?: Array<Error | null>
} = {}) {
  let tick = Date.parse('2026-10-18T10:00:00Z')
  const jobs = new Map<string, JobRow>()
  const deploys = new Map<string, DeployRow & { settings_snapshot?: unknown }>()
  const bucket = new Map<string, Uint8Array>()
  const events: string[] = []
  const calls: { method?: string; path: string; item?: string; body?: unknown }[] = []
  const capability: boolean[] = []
  const bound: string[] = []
  let ids = 0
  const id = () => `00000000-0000-4000-8000-${String(++ids).padStart(12, '0')}`
  const upload = [...(over.upload ?? [okAnswer()])]
  const activations = [...(over.activate ?? [okAnswer()])]
  const routes = [...(over.routes ?? [{ kind: 'uploaded', file: 'routes:\n', sha256: 'x' } as RoutesOutcome])]
  const puts = [...(over.put ?? [])]
  const hashes = [...(over.hash ?? [])]
  const snapshots = [...(over.snapshot ?? [])]
  const captured: string[] = []
  const lives = [...(over.live ?? [])]
  const liveReads: string[] = []
  const prunes = [...(over.prune ?? [])]
  /** Story 7.22 — each put's options by its path (`replace` is the live copy's alone) */
  const putOpts = new Map<string, { replace?: true } | undefined>()
  /** Story 7.25 — the lock's mode, and each key's tail: a holder enters once the one before it left */
  const locking = { mode: over.lock ?? 'held' }
  const chains = new Map<string, Promise<void>>()
  /** Story 7.26 — the custom settings as stored, the `exports` rows, and the site each project read asked for */
  const settings = (over.settings ?? []).map((r) => ({ ...r }))
  const exported: { project_id: string; user_id: string; version: string; artifact_path: string }[] = []
  const freezes = [...(over.freeze ?? [])]
  const exportInserts = [...(over.exportsInsert ?? [])]
  const readSites: (string | null)[] = []
  /** Story 7.30 — each deploy's checklist rows (every deploy here is to S), and `deployed_template_names` */
  const checklists = new Map<string, { filename: string; marked_done_at: string | null }[]>()
  const names = new Set<string>()
  const checklistAnswers = [...(over.checklist ?? [])]
  const nameAnswers = [...(over.names ?? [])]
  /** Story 7.31 — every `deploy` notification and every email, as `tell` hands them over, and what the shell logged */
  const notices: DeployNotice[] = []
  const mails: { to: string; subject: string; html: string; text: string }[] = []
  const notifyAnswers = [...(over.notify ?? [])]
  const mailAnswers = [...(over.mail ?? [])]
  const logged: string[] = []
  /** Story 7.32 — the row each read of the versions made excepted */
  const madeAsked: (string | undefined)[] = []
  const madeAnswers = [...(over.made ?? [])]
  const baseRead = (): ProjectRead & { site: NonNullable<ProjectRead['site']> } => ({
    input: { theme: { name: 'inflozo-notes', version: '1.0.0', description: 'Notes' }, language: 'en' } as ProjectRead['input'],
    reads: { project: 'p' },
    edits: EDITS,
    routing: { config: null, unreadable: false, problems: [] },
    site: { url: 'https://ghost6.inflozo.com', ghost_version: '6.58.0', capability: 'full', site_settings: { brand: 1 } },
    version: { n: 1, prev: null },
    themeName: 'inflozo-notes',
    bound: null,
    projectName: 'Notes',
    rtlAckAt: null,
    names: {},
    preset: 'paper',
    tooBig: null,
    missing: [],
    // Story 7.29 (the Review) — the pictures' download, recorded: a run calls it just before its compile, never otherwise
    loadPictures: async () => void events.push('pictures'),
  })
  const io: DeployIo = {
    read: async ({ siteId }) => {
      readSites.push(siteId)
      return (over.read ?? baseRead)()
    },
    compile: () => {
      events.push('compile')
      if (over.compile) over.compile()
      return { files: { ...(over.files ?? { 'package.json': '{}\n', 'index.hbs': 'x' }) }, css: {} as never, js: { bundled: [], atRest: [] }, custom: { emitted: [], parked: [] }, noindex: [], sections: over.sections ?? {}, placed: over.placed ?? PLACED, pictures: over.pictures ?? {}, iconBytes: 0 }
    },
    gscan: async (_files, major) => {
      events.push(`gscan:${major}`)
      return over.gscanBy?.[major] ?? over.gscan ?? verdict()
    },
    quality: () => over.quality ?? quality(),
    zip: (files) => new TextEncoder().encode(Object.keys(files).join(',')),
    hash: async () => hashes.shift() ?? 'h1',
    jobs: {
      insert: async (row) => {
        const j: JobRow = { id: id(), ...row, stage: 'queued', cancel_requested: false, deploy_id: null, error: null, stage_timings: {}, updated_at: new Date(tick).toISOString() }
        jobs.set(j.id, j)
        return { ...j }
      },
      read: async (jid) => (jobs.has(jid) ? { ...(jobs.get(jid) as JobRow) } : null),
      update: async (jid, _u, patch) => {
        const j = jobs.get(jid) as JobRow
        if (patch.stage !== undefined && patch.stage !== j.stage) events.push(`stage:${patch.stage}`)
        jobs.set(jid, { ...j, ...patch, updated_at: new Date(tick).toISOString() })
      },
      claim: async (jid, _u, from, patch) => {
        const j = jobs.get(jid) as JobRow
        if (j.stage !== from) return false
        if (patch.stage !== undefined && patch.stage !== j.stage) events.push(`stage:${patch.stage}`)
        jobs.set(jid, { ...j, ...patch, updated_at: new Date(tick).toISOString() })
        return true
      },
      // as `deploy-io.ts` reads it: this project × site's checks resting at awaiting_ship, and (Story 7.25, DW-373) still moving
      resting: async ({ projectId, siteId }) => [...jobs.values()].filter((j) => j.project_id === projectId && j.site_id === siteId && ['awaiting_ship', 'queued', 'compiling', 'checking'].includes(j.stage)).map((j) => ({ ...j })),
    },
    deploys: {
      insert: async (row) => {
        const d = { id: id(), version: row.version, theme_name: row.theme_name, kind: row.kind, status: row.status, activated: false, artifact_path: null, artifact_bytes: null, gscan: null, quality: null, inputs_sha256: null, activated_at: null, preflight: null, content_manifest: null, library_version: row.library_version, variant_manifest: null, edits_sha256: null, emitted_custom_templates: [] as readonly string[] }
        deploys.set(d.id, d)
        events.push('deploy:insert')
        return { ...d }
      },
      read: async (did) => (deploys.has(did) ? { ...(deploys.get(did) as DeployRow) } : null),
      update: async (did, _u, patch) => {
        deploys.set(did, { ...(deploys.get(did) as DeployRow), ...patch })
      },
      remove: async (did) => {
        events.push('deploy:remove')
        deploys.delete(did)
      },
      demote: async ({ except }) => {
        for (const [k, d] of deploys) if (k !== except && d.status === 'live') deploys.set(k, { ...d, status: 'uploaded' })
      },
      // R-264 (a), as `deploy-io.ts` reads it: the latest activated deploy that is STILL live (Story 7.23b)
      liveProject: async () => (over.liveProject !== undefined ? over.liveProject : [...deploys.values()].some((d) => d.activated && d.status === 'live') ? P : null),
      previousCustom: async ({ except }) => {
        const live = [...deploys.values()].filter((d) => d.activated && d.id !== except).sort((a, b) => ((a.activated_at ?? '') < (b.activated_at ?? '') ? 1 : -1))[0]
        return live?.preflight?.custom ?? null
      },
      // R-287: the newest upload Ghost accepted, the job's own excepted — by `accepted_at` (Story 7.23a, DW-400; none stands last),
      // then insertion (created) order, as `deploy-io.ts`' query orders
      baseline: async ({ except }) => {
        const accepted = [...deploys.values()].filter((d) => d.id !== except && (d.status === 'uploaded' || d.status === 'live'))
        const row = accepted.map((d, i) => ({ d, i })).sort((a, b) => (b.d.accepted_at ?? '').localeCompare(a.d.accepted_at ?? '') || b.i - a.i)[0]?.d
        return row === undefined ? null : { version: row.version, content_manifest: row.content_manifest ?? null, library_version: row.library_version ?? null, variant_manifest: row.variant_manifest ?? null, edits_sha256: row.edits_sha256 ?? null }
      },
      // Story 7.32, as `deploy-io.ts` reads it: the versions made whose manifest is stored, newest first, never `except`
      made: async ({ except }) => {
        madeAsked.push(except)
        const e = madeAnswers.shift()
        if (e) throw e
        return [...deploys.values()].reverse().flatMap((d) => (d.id !== except && ['failed', 'uploaded', 'live'].includes(d.status) && d.content_manifest ? [{ version: d.version, content_manifest: d.content_manifest }] : []))
      },
      // as `deploy-io.ts` reads it: this project's latest activated deploy other than `except` — only while the latest activated one
      // is still `live` (Story 7.23b's review: a restore demotes it)
      previous: async ({ except }) => {
        const activated = [...deploys.values()].filter((d) => d.activated).sort((a, b) => ((a.activated_at ?? '') < (b.activated_at ?? '') ? 1 : -1))
        if (activated[0]?.status !== 'live') return null
        const live = activated.find((d) => d.id !== except)
        return live === undefined ? null : Number(live.version.split('.')[0])
      },
    },
    artifacts: {
      put: async (path, bytes, opts) => {
        const e = puts.shift()
        if (e) throw e
        events.push(`put:${path}`)
        putOpts.set(path, opts)
        bucket.set(path, bytes)
      },
      get: async (path) => bucket.get(path) as Uint8Array,
      remove: async (path) => {
        events.push('object:remove')
        bucket.delete(path)
      },
    },
    bind: async ({ themeName }) => {
      events.push('bind')
      bound.push(themeName)
      return over.bind ?? 'ok'
    },
    capability: async ({ refused }) => {
      capability.push(refused)
    },
    siteBound: async () => over.siteBound ?? true,
    prune: async ({ projectId, userId }) => {
      // the row's status as the prune would read it, at the moment it runs
      events.push(`prune:${projectId === P && userId === U ? 'ok' : 'wrong'}:${[...deploys.values()].map((d) => d.status).join(',')}`)
      const e = prunes.shift()
      if (e) throw e
      return { cap: 3, pruned: [], failed: 0 }
    },
    snapshot: async ({ progress }) => {
      events.push('snapshot')
      over.duringSnapshot?.(jobs)
      const next = snapshots.shift() ?? ({ ok: true, id: 'snap-1', theme: 'casper', version: '5.9.4', bytes: 2_100_000 } as Snapshot)
      if (next instanceof Error) throw next
      if (next.ok && !('marked' in next)) {
        await progress?.({ theme: next.theme, version: next.version })
        await progress?.({ bytes: next.bytes })
      }
      captured.push(next.ok ? ('marked' in next ? 'marked' : next.theme) : next.code)
      return next
    },
    liveTheme: async ({ name }) => {
      events.push('live')
      liveReads.push(name)
      over.duringLive?.(jobs)
      const next = lives.shift() ?? ({ ok: false, status: 404, body: {}, bytes: new Uint8Array() } as SnapshotAnswer)
      if (next instanceof Error) throw next
      return next
    },
    link: async () => over.link ?? { now: { id: S, url: 'https://ghost6.inflozo.com' }, was: 'https://ghost6.inflozo.com' },
    call: async (args) => {
      calls.push(args)
      events.push(`call:${args.item}`)
      const next = args.item === 'theme_upload' ? upload.shift() : activations.shift()
      if (next instanceof Error) throw next
      return next ?? okAnswer()
    },
    offerRoutes: async () => {
      events.push('routes')
      const next = routes.shift()
      if (next instanceof Error) throw next
      return next as RoutesOutcome
    },
    routesFile: async () => 'routes:\n  /x/: x\n',
    english: (key) => (key === 'nav.more' ? 'More' : undefined),
    lock: async (key, run) => {
      if (locking.mode === 'throws') throw Object.assign(new Error('connect'), { code: 'ECONNREFUSED' })
      if (locking.mode === 'never') {
        events.push(`lock:never:${key}`)
        over.duringWait?.(jobs)
        return { held: false }
      }
      if (locking.mode === 'open') return { held: true, value: await run() }
      const before = chains.get(key) ?? Promise.resolve()
      let release = () => {}
      const mine = new Promise<void>((r) => (release = r))
      chains.set(key, before.then(() => mine))
      await before
      events.push(`lock:enter:${key}`)
      try {
        return { held: true, value: await run() }
      } finally {
        events.push(`lock:leave:${key}`)
        release()
      }
    },
    limits: { site: async () => ({ url: 'https://ghost6.inflozo.com', exempt: false }), accepted: async () => [], started: async () => [] },
    exports: {
      insert: async (row) => {
        const e = exportInserts.shift()
        if (e) throw e
        events.push(`export:${row.version}`)
        exported.push({ ...row })
      },
    },
    // as `deploy-io.ts` writes it: `frozen_at` on the rows still null whose key is among `keys`
    freeze: async ({ keys, at }) => {
      const e = freezes.shift()
      if (e) throw e
      events.push(`freeze:${[...keys].join(',')}`)
      for (const r of settings) if (r.frozen_at === null && keys.includes(r.key)) r.frozen_at = at
    },
    // as `deploy-io.ts` writes them: the newest tick on the site's rows for each file carried, then this deploy's rows replaced
    checklist: async ({ deployId, files }) => {
      const e = checklistAnswers.shift()
      if (e) throw e
      events.push(`checklist:${files.join(',')}`)
      const ticks = new Map<string, string>()
      for (const list of checklists.values()) for (const r of list) if (files.includes(r.filename) && r.marked_done_at !== null && (ticks.get(r.filename) ?? '') < r.marked_done_at) ticks.set(r.filename, r.marked_done_at)
      checklists.set(deployId, files.map((filename) => ({ filename, marked_done_at: ticks.get(filename) ?? null })))
    },
    checklistRows: async ({ deployId }) => (checklists.get(deployId) ?? []).map((r) => ({ ...r })),
    deployedNames: async ({ files }) => {
      const e = nameAnswers.shift()
      if (e) throw e
      events.push(`names:${files.join(',')}`)
      for (const f of files) names.add(f)
    },
    tell: {
      notify: async (row) => {
        events.push('tell:row')
        const e = notifyAnswers.shift()
        if (e) throw e
        notices.push(row)
      },
      mail: async (to, email) => {
        events.push('tell:mail')
        const e = mailAnswers.shift()
        if (e) throw e
        mails.push({ to, ...email })
      },
    },
    now: () => new Date((tick += 1000)),
    log: (message) => void logged.push(message),
    ...(over.changelog === undefined ? {} : { changelog: over.changelog }),
  }
  return { io, jobs, deploys, bucket, events, calls, capability, bound, captured, liveReads, putOpts, baseRead, locking, settings, exported, readSites, checklists, names, notices, mails, logged, madeAsked, advance: (ms: number) => (tick += ms) }
}

const begin = async (w: ReturnType<typeof world>) => {
  const job = await start({ projectId: P, siteId: S, userId: U }, w.io)
  await preflight({ jobId: job.id, userId: U }, w.io)
  return w.jobs.get(job.id) as JobRow
}

test('Pre-flight, clean: queued → compiling → checking → awaiting_ship; the deploy holds both verdicts, the artefact, its size, the hash and the settings snapshot', async () => {
  const w = world({ gscan: verdict([], [finding('warning', 'page_switch_unused')]) })
  const job = await begin(w)
  assert.deepEqual(w.events.filter((e) => e.startsWith('stage:')), ['stage:compiling', 'stage:checking', 'stage:awaiting_ship'])
  assert.equal(job.stage, 'awaiting_ship')
  const d = w.deploys.get(job.deploy_id as string) as DeployRow & { settings_snapshot: unknown }
  assert.equal(d.status, 'checking')
  assert.equal(d.version, '1.0.0')
  assert.equal(d.theme_name, 'inflozo-notes')
  assert.equal(d.inputs_sha256, 'h1')
  assert.deepEqual(d.settings_snapshot, { brand: 1 })
  assert.equal(d.gscan?.warnings.length, 1, 'warnings only: as clean, the warning kept')
  assert.equal(d.artifact_path, `${P}/${d.id}.zip`)
  assert.deepEqual(w.bucket.get(d.artifact_path as string), new TextEncoder().encode('package.json,index.hbs'))
  assert.equal(d.artifact_bytes, w.bucket.get(d.artifact_path as string)?.length)
  assert.equal(job.stage_timings.compiling?.bytes, d.artifact_bytes, 'Theme compiled shows the zip\'s size')
  assert.ok((job.stage_timings.compiling?.ms ?? -1) >= 0 && (job.stage_timings.checking?.ms ?? -1) >= 0)
  assert.equal(stepOf(job.stage, job.stage_timings), 'check')
  assert.equal(w.calls.length, 0, 'Pre-flight never calls Ghost')
})

test('a gate error: the job fails on the first blocking finding; the deploy is failed with BOTH verdicts and no artefact', async () => {
  const blocking = finding('error')
  const w = world({ quality: quality([blocking], [finding('warning')]) })
  const job = await begin(w)
  assert.equal(job.stage, 'failed')
  assert.deepEqual(job.error, blocking)
  const d = w.deploys.get(job.deploy_id as string) as DeployRow
  assert.equal(d.status, 'failed')
  assert.ok(d.gscan !== null && d.quality !== null)
  assert.equal(d.artifact_path, null)
  assert.equal(w.bucket.size, 0, 'nothing stored')
  assert.equal(stepOf(job.stage, job.stage_timings), 'check', 'a blocked Pre-flight sits on Check')
})

test('routing unfit or unreadable, and a Ghost major outside 5–6, block before any compile, with no deploy row', async () => {
  const unfit = world({ read: () => ({ ...unfit.baseRead(), routing: { config: null, unreadable: false, problems: [{ line: 4, at: 'x', message: 'Two routes share /x/.' }] } }) })
  const a = await begin(unfit)
  assert.deepEqual(a.error, { code: 'routes_invalid', message: DEPLOY_WORDS.routesLine(4, 'Two routes share /x/.') })
  const unread = world({ read: () => ({ ...unread.baseRead(), routing: { config: null, unreadable: true, problems: [] } }) })
  assert.equal((await begin(unread)).error?.code, 'routes_unreadable')
  const old = world({ read: () => ({ ...old.baseRead(), site: { ...old.baseRead().site, ghost_version: '4.48.9' } }) })
  const b = await begin(old)
  assert.equal(b.error?.code, 'ghost_version_unsupported')
  assert.equal(b.error?.message, DEPLOY_WORDS.versionUnsupported('ghost6.inflozo.com', '4.48.9'))
  for (const w of [unfit, unread, old]) {
    assert.ok(!w.events.includes('compile') && !w.events.includes('deploy:insert'), 'nothing compiled, no deploy row')
  }
  // the control: 5 and 6 both ship
  const five = world({ read: () => ({ ...five.baseRead(), site: { ...five.baseRead().site, ghost_version: '5.130.6' } }) })
  assert.equal((await begin(five)).stage, 'awaiting_ship')
})

test('a compile refusal: a customer-caused class in its plain words, an unclassified one as our fault with the compile\'s words kept for us — the deploy failed, nothing stored', async () => {
  const theirs = world({ compile: () => { throw new CompileRefusal('cardDesigns', 'card designs: nope') } })
  const a = await begin(theirs)
  assert.equal(a.error?.code, 'compile_refused')
  assert.equal(a.error?.message, DEPLOY_WORDS.cardDesigns)
  assert.equal((theirs.deploys.get(a.deploy_id as string) as DeployRow).status, 'failed')
  const ours = world({ compile: () => { throw new Error('partials/x.hbs: a library defect') } })
  const b = await begin(ours)
  assert.deepEqual(b.error, { code: 'compile_failed', message: DEPLOY_WORDS.ourFault, detail: 'partials/x.hbs: a library defect' })
  assert.equal(ours.bucket.size + theirs.bucket.size, 0)
})

test('an infrastructure failure is retried once (and then succeeds), or fails the job as ours after the second', async () => {
  const once = world({ put: [new Error('storage 503')] })
  assert.equal((await begin(once)).stage, 'awaiting_ship')
  const twice = world({ put: [new Error('storage 503'), new Error('storage 503')] })
  const job = await begin(twice)
  assert.equal(job.stage, 'failed')
  assert.equal(job.error?.code, 'deploy_infrastructure')
  assert.equal(job.error?.message, DEPLOY_WORDS.infrastructure)
  // a gate result is never retried: one gscan run, one quality run
  let runs = 0
  const gated = world({})
  gated.io.gscan = async () => (runs++, verdict([finding('error')]))
  await begin(gated)
  assert.equal(runs, 1)
})

test('Cancel during Checking: the work stops at the next edge, the job is cancelled, and the object then the deploy row are deleted', async () => {
  const w = world({})
  const job = await start({ projectId: P, siteId: S, userId: U }, w.io)
  w.io.gscan = async () => {
    assert.equal(await cancel({ jobId: job.id, userId: U }, w.io), true)
    return verdict()
  }
  await preflight({ jobId: job.id, userId: U }, w.io)
  const after = w.jobs.get(job.id) as JobRow
  assert.equal(after.stage, 'cancelled')
  assert.equal(after.deploy_id, null)
  assert.equal(w.deploys.size, 0, 'no Deploy row')
  assert.equal(w.bucket.size, 0, 'no object')
  assert.equal(stepOf(after.stage), 'destination')
  // a stage past cancelling refuses it
  const done = world({})
  const shipped = await begin(done)
  await ship({ jobId: shipped.id, userId: U, mode: 'activate' }, done.io)
  assert.equal(await cancel({ jobId: shipped.id, userId: U }, done.io), false)
})

test('Cancel once the artefact is stored: the object goes before the row (AD-29)', async () => {
  const w = world({})
  const job = await start({ projectId: P, siteId: S, userId: U }, w.io)
  const put = w.io.artifacts.put
  w.io.artifacts.put = async (path, bytes) => {
    await put(path, bytes)
    await cancel({ jobId: job.id, userId: U }, w.io)
  }
  await preflight({ jobId: job.id, userId: U }, w.io)
  assert.equal(w.jobs.get(job.id)?.stage, 'cancelled')
  const removes = w.events.filter((e) => e === 'object:remove' || e === 'deploy:remove')
  assert.deepEqual(removes, ['object:remove', 'deploy:remove'])
})

test('an abandoned check: a newer Pre-flight cancels the one resting at awaiting_ship and deletes its deploy and object', async () => {
  const w = world({})
  const first = await begin(w)
  assert.equal(first.stage, 'awaiting_ship')
  const second = await begin(w)
  assert.equal(w.jobs.get(first.id)?.stage, 'cancelled')
  assert.equal(w.deploys.has(first.deploy_id as string), false)
  assert.equal(second.stage, 'awaiting_ship')
  assert.equal(w.bucket.size, 1, 'only the newer artefact')
})

test('Ship it, fresh: the stored artefact itself is uploaded (same bytes, `file` named by the theme), then activated; the binding is claimed at the first accepted upload; routes offered; Live', async () => {
  const w = world({})
  const job = await begin(w)
  const stored = w.bucket.get((w.deploys.get(job.deploy_id as string) as DeployRow).artifact_path as string) as Uint8Array
  await ship({ jobId: job.id, userId: U, mode: 'activate' }, w.io)
  const done = w.jobs.get(job.id) as JobRow
  assert.equal(done.stage, 'done')
  assert.equal(w.events.filter((e) => e === 'compile').length, 1, 'one compile per deploy: a fresh artefact is not re-made')
  const [up, act] = w.calls
  assert.equal(up?.method, 'POST')
  assert.equal(up?.path, 'themes/upload/')
  assert.equal(up?.item, 'theme_upload')
  const file = (up?.body as FormData).get('file') as File
  assert.equal(file.name, 'inflozo-notes.zip')
  assert.deepEqual(new Uint8Array(await file.arrayBuffer()), stored, 'Ghost receives the artefact Pre-flight checked')
  assert.equal(act?.method, 'PUT')
  assert.equal(act?.path, 'themes/inflozo-notes/activate/')
  assert.equal(act?.item, 'theme_activate')
  const d = w.deploys.get(job.deploy_id as string) as DeployRow
  assert.equal(d.status, 'live')
  assert.equal(d.activated, true)
  assert.ok(d.activated_at !== null)
  assert.deepEqual(w.bound, ['inflozo-notes'])
  assert.deepEqual(done.stage_timings.routes, { kind: 'live' })
  assert.equal(endingOf(done.stage, d, done.stage_timings), 'live')
  assert.deepEqual(w.capability, [false], 'an accepted upload clears a deploy-error mark')
})

test('two presses of Ship it on one row ship once: the invocation that moves it off awaiting_ship uploads, the other does nothing — and a double re-activate activates once', async () => {
  const w = world({})
  const job = await begin(w)
  await Promise.all([ship({ jobId: job.id, userId: U, mode: 'upload' }, w.io), ship({ jobId: job.id, userId: U, mode: 'upload' }, w.io)])
  assert.equal(w.calls.filter((c) => c.item === 'theme_upload').length, 1, 'one upload for one row')
  assert.equal((w.jobs.get(job.id) as JobRow).stage, 'done')
  await Promise.all([activate({ jobId: job.id, userId: U }, w.io), activate({ jobId: job.id, userId: U }, w.io)])
  assert.equal(w.calls.filter((c) => c.item === 'theme_activate').length, 1, 'one activation for one press, however many arrive')
  assert.equal(w.deploys.get(job.deploy_id as string)?.status, 'live')
  // CONTROL: one press after the other still ships the next row — the claim refuses only a row already moved
  const next = await begin(w)
  await ship({ jobId: next.id, userId: U, mode: 'activate' }, w.io)
  assert.equal(w.calls.filter((c) => c.item === 'theme_upload').length, 2)
})

test('Deploy only: uploaded, not activated, no routes offered — D2f; Re-activate then makes it live and offers routes', async () => {
  const w = world({})
  const job = await begin(w)
  await ship({ jobId: job.id, userId: U, mode: 'upload' }, w.io)
  let done = w.jobs.get(job.id) as JobRow
  const d = w.deploys.get(job.deploy_id as string) as DeployRow
  assert.equal(done.stage, 'done')
  assert.equal(d.status, 'uploaded')
  assert.equal(d.activated, false)
  assert.ok(!w.events.includes('routes'))
  assert.equal(endingOf(done.stage, d, done.stage_timings), 'uploadOnly')
  await activate({ jobId: job.id, userId: U }, w.io)
  done = w.jobs.get(job.id) as JobRow
  assert.equal(w.deploys.get(job.deploy_id as string)?.status, 'live')
  assert.ok(w.events.includes('routes'))
  assert.equal(endingOf(done.stage, w.deploys.get(job.deploy_id as string) as DeployRow, done.stage_timings), 'live')
})

test('activation fails (upload 200, activate 422): uploaded, not live, D2e, no routes — nothing is called failed; a binding already held is not claimed again', async () => {
  const w = world({ activate: [bad(422, { errors: [{ type: 'ValidationError', message: 'no such theme' }] })], read: () => ({ ...w.baseRead(), bound: 'inflozo-notes' }) })
  const job = await begin(w)
  await ship({ jobId: job.id, userId: U, mode: 'activate' }, w.io)
  const done = w.jobs.get(job.id) as JobRow
  assert.equal(done.stage, 'done')
  assert.equal(done.error, null)
  assert.equal(w.deploys.get(job.deploy_id as string)?.status, 'uploaded')
  assert.equal(endingOf(done.stage, w.deploys.get(job.deploy_id as string) as DeployRow, done.stage_timings), 'notLive')
  assert.ok(!w.events.includes('routes'))
  assert.deepEqual(w.bound, [])
})

test('Ghost\'s answers to the upload, each its own code and sentence; Ghost\'s text only ever as detail; the plan refusal marks the site Preview-only', async () => {
  const cases: [Answer | Error, string][] = [
    [bad(401, { errors: [{ type: 'UnauthorizedError' }] }), 'ghost_key_refused'],
    [bad(500, { errors: [{ type: 'InternalServerError', message: "EEXIST: file already exists, mkdir '/var/lib/ghost'" }] }), 'deploy_running'],
    [bad(422, { errors: [{ type: 'ThemeValidationError', message: 'Theme is not compatible' }] }), 'ghost_theme_refused'],
    [bad(403, { errors: [{ type: 'HostLimitError', message: 'Upgrade' }] }), 'ghost_plan_refused'],
    [bad(415, { errors: [{ type: 'UnsupportedMediaTypeError', code: 'COMPRESSED_TOO_LARGE' }] }), 'theme_too_large'],
    [bad(503), 'ghost_unavailable'],
    [bad(301), 'ghost_redirected'],
    [adminError('ghost_unreachable'), 'ghost_unreachable'],
    // Story 7.31 — a failure of ours once the upload began is `deploy_lost` (R-316), whatever threw it
    [adminError('write_not_allowed'), 'deploy_lost'],
  ]
  for (const [answer, code] of cases) {
    const w = world({ upload: [answer] })
    const job = await begin(w)
    await ship({ jobId: job.id, userId: U, mode: 'activate' }, w.io)
    const failed = w.jobs.get(job.id) as JobRow
    assert.equal(failed.stage, 'failed', code)
    assert.equal(failed.error?.code, code)
    assert.ok(!JSON.stringify(failed.error?.message ?? '').includes('EEXIST'), `${code}: Ghost's text never in the message`)
    assert.equal(stepOf(failed.stage, failed.stage_timings), 'ship', `${code}: S8d′ on Ship`)
    assert.equal(w.deploys.get(job.deploy_id as string)?.status, 'failed')
    assert.equal(w.calls.length, 1, `${code}: a Ghost answer is never retried`)
    assert.deepEqual(w.capability, code === 'ghost_plan_refused' ? [true] : [], code)
    assert.deepEqual(w.bound, [], `${code}: no binding for a refused upload`)
  }
  const refused = world({ upload: [bad(422, { errors: [{ type: 'ThemeValidationError', message: 'Theme is not compatible' }] })] })
  const j = await begin(refused)
  await ship({ jobId: j.id, userId: U, mode: 'activate' }, refused.io)
  assert.equal(refused.jobs.get(j.id)?.error?.detail, 'Theme is not compatible')
})

test('a thrown chokepoint error that is infrastructure is retried once; the key refused at activation fails with the deploy uploaded', async () => {
  const w = world({ upload: [adminError('credential_store_unavailable'), okAnswer()] })
  const job = await begin(w)
  await ship({ jobId: job.id, userId: U, mode: 'activate' }, w.io)
  assert.equal(w.jobs.get(job.id)?.stage, 'done')
  assert.equal(w.calls.filter((c) => c.item === 'theme_upload').length, 2)
  const k = world({ activate: [bad(401)] })
  const kj = await begin(k)
  await ship({ jobId: kj.id, userId: U, mode: 'activate' }, k.io)
  const failed = k.jobs.get(kj.id) as JobRow
  assert.equal(failed.error?.code, 'ghost_key_refused')
  assert.equal(failed.error?.message, DEPLOY_WORDS.keyRefused)
  assert.equal(k.deploys.get(kj.deploy_id as string)?.status, 'uploaded')
})

test('stale at Ship: the same row re-runs compiling and checking, then uploads — or stops as a gate error when it is now blocked', async () => {
  const w = world({ hash: ['h1', 'h2', 'h2'] })
  const job = await begin(w)
  await ship({ jobId: job.id, userId: U, mode: 'activate' }, w.io)
  assert.equal(w.events.filter((e) => e === 'compile').length, 2)
  assert.equal(w.deploys.size, 1, 'the same deploy row')
  const d = w.deploys.get(job.deploy_id as string) as DeployRow
  assert.equal(d.inputs_sha256, 'h2')
  assert.equal(d.status, 'live')
  assert.equal(w.bucket.size, 1, 'the old object replaced')
  let blocked = false
  const v = world({ hash: ['h1', 'h2', 'h2'] })
  v.io.gscan = async () => (blocked ? verdict([finding('error')]) : verdict())
  const vj = await begin(v)
  blocked = true
  await ship({ jobId: vj.id, userId: U, mode: 'activate' }, v.io)
  assert.equal(v.jobs.get(vj.id)?.stage, 'failed')
  assert.equal(v.calls.length, 0, 'nothing uploaded')
})

test('7.24: a name claimed by another project between Pre-flight and Ship it — Ship it\'s re-read is stale, re-makes the artefact and uploads and binds under the next free name, never stopping', async () => {
  let claimed = false
  const w = world({ siteBound: false, snapshot: [{ ok: true, id: 'snap-1', theme: 'casper', version: '6.0.0', bytes: 1 } as Snapshot] })
  // the read as `compileInputOf` hands it: the name `themeNameFor` picked, in the input and in the reads the hash covers
  w.io.read = async () => {
    const name = claimed ? 'inflozo-notes-2' : 'inflozo-notes'
    const r = w.baseRead()
    return { ...r, themeName: name, reads: { ...r.reads, themeName: name }, input: { ...r.input, theme: { ...r.input.theme, name } } }
  }
  w.io.hash = async (reads) => JSON.stringify(reads)
  const job = await begin(w)
  assert.equal((w.deploys.get(job.deploy_id as string) as DeployRow).theme_name, 'inflozo-notes', 'Pre-flight compiled the free base')
  claimed = true
  await ship({ jobId: job.id, userId: U, mode: 'upload' }, w.io)
  assert.equal(w.events.filter((e) => e === 'compile').length, 2, 're-made')
  const d = w.deploys.get(job.deploy_id as string) as DeployRow
  assert.equal(d.theme_name, 'inflozo-notes-2')
  const uploads = w.calls.filter((c) => c.item === 'theme_upload')
  assert.equal(uploads.length, 1)
  assert.equal(((uploads[0].body as FormData).get('file') as File).name, 'inflozo-notes-2.zip', 'Ghost names the theme by the zip\'s filename (VERIFY 30)')
  assert.deepEqual(w.bound, ['inflozo-notes-2'])
  assert.equal(w.jobs.get(job.id)?.stage, 'done')
  assert.equal(w.jobs.get(job.id)?.error, null)
  // the control: nothing claimed meanwhile, nothing re-made, the base uploads
  const v = world({ siteBound: false, snapshot: [{ ok: true, id: 'snap-1', theme: 'casper', version: '6.0.0', bytes: 1 } as Snapshot] })
  v.io.hash = async (reads) => JSON.stringify(reads)
  const vj = await begin(v)
  await ship({ jobId: vj.id, userId: U, mode: 'upload' }, v.io)
  assert.equal(v.events.filter((e) => e === 'compile').length, 1)
  assert.equal(((v.calls.find((c) => c.item === 'theme_upload')?.body as FormData).get('file') as File).name, 'inflozo-notes.zip')
})

test('a 23505 on the binding that is not this name stops the ship with AD-24\'s running sentence', async () => {
  const w = world({ bind: 'taken' })
  const job = await begin(w)
  await ship({ jobId: job.id, userId: U, mode: 'activate' }, w.io)
  assert.equal(w.jobs.get(job.id)?.error?.code, 'deploy_running')
  assert.equal(w.calls.filter((c) => c.item === 'theme_activate').length, 0)
  // Story 7.31: Ghost took the upload, so the row is settled, and the email never says the site has not changed
  assert.equal(statusOf(w, job), 'failed')
  assert.deepEqual(toldOf(w), FAILED)
  assert.ok(!w.mails[0]!.text.includes(DEPLOY_MAIL.unchanged))
})

test('the routes step\'s outcomes at the ending: fallback, unverified, failed, kept, and a throw retried once then failed — the theme live in every case', async () => {
  const cases: [Array<RoutesOutcome | Error>, unknown][] = [
    [[{ kind: 'fallback', cause: 'no_token', file: 'f' }], { kind: 'fallback', cause: 'no_token' }],
    [[{ kind: 'failed', code: 'routes_unverified' }], { kind: 'unverified' }],
    [[{ kind: 'failed', code: 'ghost_unavailable' }], { kind: 'failed', reason: 'your site is busy or down' }],
    [[{ kind: 'kept' }], { kind: 'none' }],
    [[new Error('store'), { kind: 'unchanged', file: 'f', sha256: 's' }], { kind: 'live' }],
    [[new Error('store'), new Error('store')], { kind: 'failed', reason: 'something went wrong on our side' }],
  ]
  for (const [routes, ending] of cases) {
    const w = world({ routes })
    const job = await begin(w)
    await ship({ jobId: job.id, userId: U, mode: 'activate' }, w.io)
    const done = w.jobs.get(job.id) as JobRow
    assert.equal(done.stage, 'done')
    assert.deepEqual(done.stage_timings.routes, ending)
    assert.equal(w.deploys.get(job.deploy_id as string)?.status, 'live')
  }
  const f = world({ routes: [{ kind: 'fallback', cause: 'revoked', file: 'f' }] })
  const fj = await begin(f)
  await ship({ jobId: fj.id, userId: U, mode: 'activate' }, f.io)
  assert.equal((await view({ jobId: fj.id, userId: U }, f.io))?.routesFile, 'routes:\n  /x/: x\n', 'B16 is handed its file')
})

test('view: the job and its deploy as the wizard reads them; a moving job no invocation has touched past AD-11\'s budget is failed, never polled for ever', async () => {
  const w = world({})
  const job = await begin(w)
  const seen = await view({ jobId: job.id, userId: U }, w.io)
  assert.equal(seen?.job.stage, 'awaiting_ship')
  assert.equal(seen?.deploy?.version, '1.0.0')
  assert.equal(seen?.previous, null)
  const stuck = await start({ projectId: P, siteId: S, userId: U }, w.io)
  w.advance(400_000)
  const gone = await view({ jobId: stuck.id, userId: U }, w.io)
  assert.equal(gone?.job.stage, 'failed')
  assert.equal(gone?.job.error?.code, 'deploy_infrastructure')
  assert.equal(await view({ jobId: '00000000-0000-4000-8000-999999999999', userId: U }, w.io), null)
})

test('R-264 (b): an upload Ghost answers active (it replaced the live theme) is live at once in BOTH modes — no PUT activate, routes offered, the ending Live', async () => {
  for (const mode of ['upload', 'activate'] as const) {
    const w = world({ upload: [okAnswer({ themes: [{ name: 'inflozo-notes', active: true }] })], liveProject: 'someone-else' })
    const job = await begin(w)
    await ship({ jobId: job.id, userId: U, mode }, w.io)
    const done = w.jobs.get(job.id) as JobRow
    const d = w.deploys.get(job.deploy_id as string) as DeployRow
    assert.equal(done.stage, 'done', mode)
    assert.equal(d.status, 'live', mode)
    assert.equal(d.activated, true, mode)
    assert.ok(d.activated_at !== null, mode)
    assert.deepEqual(w.calls.map((c) => c.item), ['theme_upload'], `${mode}: no separate activation`)
    assert.equal(done.stage_timings.activating, undefined, mode)
    assert.ok(w.events.includes('routes'), `${mode}: routes offered`)
    assert.equal(endingOf(done.stage, d, done.stage_timings), 'live', `${mode}: Live, never D2f`)
  }
  // the control: an answer that does not say active (or says false) is not live — Deploy only ends on D2f
  for (const body of [{ themes: [{ name: 'inflozo-notes', active: false }] }, { themes: [{ name: 'inflozo-notes' }] }]) {
    const w = world({ upload: [okAnswer(body)], liveProject: 'someone-else' })
    const job = await begin(w)
    await ship({ jobId: job.id, userId: U, mode: 'upload' }, w.io)
    const done = w.jobs.get(job.id) as JobRow
    assert.equal(endingOf(done.stage, w.deploys.get(job.deploy_id as string) as DeployRow, done.stage_timings), 'uploadOnly')
  }
})

test('7.23b · R-264 (a) reads the record truthfully: after Restore original demotes every live row on the site (a demote with no `except`), this project\'s theme is not "live here" and Deploy only is offered again; the control: before it, refused', async () => {
  const w = world()
  const job = await begin(w)
  await ship({ jobId: job.id, userId: U, mode: 'activate' }, w.io)
  assert.equal(w.deploys.get(w.jobs.get(job.id)?.deploy_id as string)?.status, 'live')
  assert.equal(await uploadOnlyRefused({ projectId: P, siteId: S, userId: U }, w.io), true, 'the control: live here')
  await w.io.deploys.demote({ siteId: S, userId: U })
  const row = w.deploys.get(w.jobs.get(job.id)?.deploy_id as string) as DeployRow
  assert.deepEqual([row.status, row.activated], ['uploaded', true], 'demoted, `activated` kept')
  assert.equal(await uploadOnlyRefused({ projectId: P, siteId: S, userId: U }, w.io), false, 'a demoted row is not live here')
  // the real read holds the same rule: `activated` AND still `live`
  const io = readFileSync('server/deploy/deploy-io.ts', 'utf8')
  assert.match(io, /from\('deploys'\)\.select\('project_id'\)\.eq\('site_id', siteId\)\.eq\('user_id', userId\)\.eq\('activated', true\)\.eq\('status', 'live'\)\.order\('activated_at', \{ ascending: false \}\)\.limit\(1\), 'live project'\)/)  // Story 7.23b's review — and the wizard's "previous" follows: the next job's view no longer says v1 is what the site serves
  // (D2e's "still serving v1", D2f's "v1 is still what readers see", the chip's "v1 → v2"); the control: before the demote, it did
  const next = await begin(w)
  assert.equal((await view({ jobId: next.id, userId: U }, w.io))?.previous, null, 'the original is live: no version of this project is')
  await w.io.deploys.update(w.jobs.get(job.id)?.deploy_id as string, U, { status: 'live' })
  assert.equal((await view({ jobId: next.id, userId: U }, w.io))?.previous, 1, 'the control: v1 live again (Re-activate) is the previous')
  assert.match(io, /async previous\(\{ projectId, siteId, userId, except \}\) \{\n.*\.select\('id, version, status'\)[^\n]*\.eq\('activated', true\)\.order\('activated_at', \{ ascending: false \}\)\.limit\(2\)[^\n]*\n\s*if \(rows\?\.\[0\]\?\.status !== 'live'\) return null/)
})

test('R-264 (a): Deploy only while Inflozo\'s record says this project\'s theme is the live one uploads nothing — the job rests; Deploy & activate, or another project live, goes ahead', async () => {
  const w = world({ liveProject: P })
  const job = await begin(w)
  assert.equal(await uploadOnlyRefused({ projectId: P, siteId: S, userId: U }, w.io), true)
  await ship({ jobId: job.id, userId: U, mode: 'upload' }, w.io)
  assert.equal(w.jobs.get(job.id)?.stage, 'awaiting_ship', 'nothing moved')
  assert.equal(w.calls.length, 0, 'nothing uploaded')
  // Deploy & activate is never blocked
  await ship({ jobId: job.id, userId: U, mode: 'activate' }, w.io)
  assert.equal(w.jobs.get(job.id)?.stage, 'done')
  // the controls: another project's theme live, or none yet — Deploy only is free
  for (const live of ['another-project', null]) {
    const free = world({ liveProject: live })
    const j = await begin(free)
    assert.equal(await uploadOnlyRefused({ projectId: P, siteId: S, userId: U }, free.io), false, String(live))
    await ship({ jobId: j.id, userId: U, mode: 'upload' }, free.io)
    assert.equal(free.calls.length, 1, String(live))
  }
})

test('Re-activate whose PUT fails stays D2e: the deploy stays uploaded, nothing called failed — from D2f too', async () => {
  const w = world({ activate: [bad(422, { errors: [{ type: 'ValidationError', message: 'busy' }] })], liveProject: 'someone-else' })
  const job = await begin(w)
  await ship({ jobId: job.id, userId: U, mode: 'upload' }, w.io)
  assert.equal(endingOf('done', w.deploys.get(job.deploy_id as string) as DeployRow, (w.jobs.get(job.id) as JobRow).stage_timings), 'uploadOnly', 'D2f first')
  await activate({ jobId: job.id, userId: U }, w.io)
  const after = w.jobs.get(job.id) as JobRow
  const d = w.deploys.get(job.deploy_id as string) as DeployRow
  assert.equal(after.stage, 'done')
  assert.equal(after.error, null)
  assert.equal(d.status, 'uploaded')
  assert.equal(d.activated, false)
  assert.equal(endingOf(after.stage, d, after.stage_timings), 'notLive', 'D2e')
  assert.ok(!w.events.includes('routes'), 'no routes offered')
})

/* ── the review (2026-10-19) ─────────────────────────────────────────────────────────────────────────────────────── */

test('a Cancel that lands after the last edge\'s read and before awaiting_ship is written is honoured: the job ends cancelled, nothing left', async () => {
  const w = world({})
  const job = await start({ projectId: P, siteId: S, userId: U }, w.io)
  const update = w.io.jobs.update
  w.io.jobs.update = async (jid, u, patch) => {
    // the press arrives while the row still stands at checking, after compileAndCheck's last look
    if (patch.stage === 'awaiting_ship') assert.equal(await cancel({ jobId: jid, userId: U }, w.io), true)
    await update(jid, u, patch)
  }
  await preflight({ jobId: job.id, userId: U }, w.io)
  assert.equal(w.jobs.get(job.id)?.stage, 'cancelled')
  assert.equal(w.deploys.size, 0, 'no Deploy row')
  assert.equal(w.bucket.size, 0, 'no object')
})

test('Cancel writes its flag only while the row still stands where it was read: a row that moved on to awaiting_ship refuses it', async () => {
  const w = world({})
  const job = await begin(w)
  assert.equal(job.stage, 'awaiting_ship')
  // the control for the conditional: the first read is a stale one, still saying checking
  const read = w.io.jobs.read
  let stale = true
  w.io.jobs.read = async (jid, u) => {
    const row = await read(jid, u)
    if (stale && row !== null) {
      stale = false
      return { ...row, stage: 'checking' }
    }
    return row
  }
  assert.equal(await cancel({ jobId: job.id, userId: U }, w.io), false)
  assert.equal(w.jobs.get(job.id)?.cancel_requested, false, 'nothing written')
})

test('Ship it on a row whose Cancel was set honours the Cancel: nothing uploaded, the job cancelled, its deploy and object gone', async () => {
  const w = world({})
  const job = await begin(w)
  w.jobs.set(job.id, { ...(w.jobs.get(job.id) as JobRow), cancel_requested: true })
  await ship({ jobId: job.id, userId: U, mode: 'activate' }, w.io)
  assert.equal(w.jobs.get(job.id)?.stage, 'cancelled')
  assert.equal(w.calls.length, 0, 'nothing reached Ghost')
  assert.equal(w.deploys.size + w.bucket.size, 0)
})

test('Deploy only\'s re-ask that cannot be read fails the job as ours — it never leaves the wizard waiting on a row that will not move', async () => {
  const w = world({ liveProject: null })
  const job = await begin(w)
  w.io.deploys.liveProject = async () => {
    throw Object.assign(new Error('db'), { infra: true })
  }
  await ship({ jobId: job.id, userId: U, mode: 'upload' }, w.io)
  const after = w.jobs.get(job.id) as JobRow
  assert.equal(after.stage, 'failed')
  assert.equal(after.error?.code, 'deploy_infrastructure')
  assert.equal(w.calls.length, 0, 'nothing uploaded')
})

test('clearing a refused plan\'s mark is bookkeeping: a capability write that fails after Ghost took the theme never fails the ship', async () => {
  const w = world({})
  const job = await begin(w)
  w.io.capability = async () => {
    throw Object.assign(new Error('db'), { infra: true })
  }
  await ship({ jobId: job.id, userId: U, mode: 'activate' }, w.io)
  const after = w.jobs.get(job.id) as JobRow
  assert.equal(after.stage, 'done')
  assert.equal((w.deploys.get(job.deploy_id as string) as DeployRow).status, 'live')
})

/* ── Story 7.18b — the RTL block, the facts, DW-374's link and "since your last deploy" ─────────────────────────────────── */

test('7.18b: an unacknowledged right-to-left language blocks before any compile — no deploy row, the way out to Translations; acknowledged, it checks (the control)', async () => {
  const rtl = world({ read: () => ({ ...rtl.baseRead(), input: { ...rtl.baseRead().input, language: 'ar' } }) })
  const job = await begin(rtl)
  assert.equal(job.stage, 'failed')
  assert.deepEqual(job.error, { code: 'rtl_unacknowledged', message: DEPLOY_WORDS.rtlBlocked, action: DEPLOY_WORDS.openTranslations, href: `/projects/${P}/settings/translations` })
  assert.ok(!rtl.events.includes('compile') && !rtl.events.includes('deploy:insert'), 'nothing compiled, nothing stored')
  const acked = world({ read: () => ({ ...acked.baseRead(), input: { ...acked.baseRead().input, language: 'ar' }, rtlAckAt: '2026-10-19T08:00:00Z' }) })
  assert.equal((await begin(acked)).stage, 'awaiting_ship')  // the Review: it is the DIRECTION that blocks — Hebrew unacknowledged blocks too; German, a left-to-right language with no
  // acknowledgement at all, checks (the control a rule of "anything but English" would fail)
  const he = world({ read: () => ({ ...he.baseRead(), input: { ...he.baseRead().input, language: 'he' } }) })
  assert.equal((await begin(he)).error?.code, 'rtl_unacknowledged')
  const de = world({ read: () => ({ ...de.baseRead(), input: { ...de.baseRead().input, language: 'de' } }) })
  assert.equal((await begin(de)).stage, 'awaiting_ship')
})

test('7.18b: Pre-flight writes the compile\'s facts beside the verdicts — every .hbs, config.custom as emitted, noindex, and the files carrying a free ask', async () => {
  const files = {
    'package.json': JSON.stringify({ name: 'inflozo-notes', config: { posts_per_page: 12, custom: { color_scheme: { type: 'select', default: 'Auto' } } } }),
    'home.hbs': '{{!< default}}{{> "sections/home/news"}}',
    'partials/sections/home/news.hbs': '{{#if @site.allow_self_signup}}<form data-members-form="signup"></form>{{/if}}',
    'assets/css/screen.css': '@site.allow_self_signup',
  }
  const w = world({ files })
  const job = await begin(w)
  const d = w.deploys.get(job.deploy_id as string) as DeployRow
  assert.deepEqual(d.preflight, { templates: ['home.hbs', 'partials/sections/home/news.hbs'], custom: { color_scheme: { type: 'select', default: 'Auto' } }, noindex: [], freeAsks: ['partials/sections/home/news.hbs'] })
  assert.deepEqual(preflightFacts({ files: { 'package.json': '{"config":{}}', 'index.hbs': 'x' }, noindex: ['tag'] }), { templates: ['index.hbs'], custom: null, noindex: ['tag'], freeAsks: [] }, 'no custom, no ask')
})

test('7.18b (DW-374, R-269): Ship it re-reads the project\'s link — unlinked or moved to another site, nothing is uploaded and both sites are named; an unchanged link ships (the control)', async () => {
  const unlinked = world({ link: { now: null, was: 'https://ghost6.inflozo.com' } })
  const a = await begin(unlinked)
  await ship({ jobId: a.id, userId: U, mode: 'activate' }, unlinked.io)
  const ua = unlinked.jobs.get(a.id) as JobRow
  assert.equal(ua.stage, 'failed')
  assert.deepEqual(ua.error, { code: 'site_unlinked', message: DEPLOY_WORDS.siteUnlinked('ghost6.inflozo.com') })
  assert.equal(unlinked.calls.length, 0, 'nothing uploaded')
  assert.equal(ua.stage_timings.uploading, undefined, 'never entered uploading')
  assert.equal((unlinked.deploys.get(a.deploy_id as string) as DeployRow).status, 'failed')
  const moved = world({ link: { now: { id: '00000000-0000-4000-8000-0000000000dd', url: 'https://blog.example.com' }, was: 'https://ghost6.inflozo.com' } })
  const b = await begin(moved)
  await ship({ jobId: b.id, userId: U, mode: 'activate' }, moved.io)
  assert.deepEqual((moved.jobs.get(b.id) as JobRow).error, { code: 'site_changed', message: DEPLOY_WORDS.siteChanged('blog.example.com', 'ghost6.inflozo.com') })
  assert.equal(moved.calls.length, 0)
  assert.equal(DEPLOY_WORDS.siteChanged('blog.example.com', 'ghost6.inflozo.com'), 'This project now ships to blog.example.com, not ghost6.inflozo.com, so nothing was sent. Go back and run the checks again.')
  const same = world({})
  const c = await begin(same)
  await ship({ jobId: c.id, userId: U, mode: 'activate' }, same.io)
  assert.equal((same.jobs.get(c.id) as JobRow).stage, 'done')
  assert.equal(same.calls.filter((x) => x.item === 'theme_upload').length, 1)
})

test('7.18b (DW-374, the Review): Re-activate re-reads the project\'s link too — unlinked or moved, nothing is activated and the theme stays uploaded; the link unchanged, it activates (the control)', async () => {
  for (const link of [{ now: null, was: 'https://ghost6.inflozo.com' }, { now: { id: '00000000-0000-4000-8000-0000000000dd', url: 'https://blog.example.com' }, was: 'https://ghost6.inflozo.com' }]) {
    const over: Parameters<typeof world>[0] = { liveProject: 'someone-else' }
    const w = world(over)
    const job = await begin(w)
    await ship({ jobId: job.id, userId: U, mode: 'upload' }, w.io)
    const sent = w.calls.length
    // another tab switches the project, or moves its site to another project, while this one rests on D2f
    over.link = link
    await activate({ jobId: job.id, userId: U }, w.io)
    const after = w.jobs.get(job.id) as JobRow
    assert.equal(after.stage, 'failed')
    assert.deepEqual(after.error, link.now === null
      ? { code: 'site_unlinked', message: DEPLOY_WORDS.siteUnlinked('ghost6.inflozo.com') }
      : { code: 'site_changed', message: DEPLOY_WORDS.siteChanged('blog.example.com', 'ghost6.inflozo.com') })
    assert.equal(w.calls.length, sent, 'no activation sent')
    assert.equal((w.deploys.get(job.deploy_id as string) as DeployRow).status, 'uploaded', 'the theme stays uploaded where it is')
    assert.equal(after.stage_timings.activating, undefined, 'never entered activating')
  }
  const same = world({ liveProject: 'someone-else' })
  const job = await begin(same)
  await ship({ jobId: job.id, userId: U, mode: 'upload' }, same.io)
  await activate({ jobId: job.id, userId: U }, same.io)
  assert.equal(same.calls.filter((x) => x.item === 'theme_activate').length, 1)
})

test('7.18b: the view carries the facts and "since your last deploy" — the latest ACTIVATED deploy\'s config.custom, never an uploaded one\'s', async () => {
  const w = world({ files: { 'package.json': JSON.stringify({ config: { custom: { dark_accent_color: { type: 'color', default: '#000001' } } } }), 'home.hbs': 'x' } })
  const first = await begin(w)
  await ship({ jobId: first.id, userId: U, mode: 'activate' }, w.io)
  const second = await begin(w)
  // an uploaded, never-activated deploy between them: it is not "the last deploy" Ghost synced
  const third = await begin(w)
  ;(w.deploys.get(third.deploy_id as string) as DeployRow).preflight = { templates: [], custom: { other: {} }, noindex: [], freeAsks: [] }
  w.deploys.set(third.deploy_id as string, { ...(w.deploys.get(third.deploy_id as string) as DeployRow), status: 'uploaded', activated: false })
  const v = await view({ jobId: third.id, userId: U }, w.io)
  assert.deepEqual(v?.previousCustom, { dark_accent_color: { type: 'color', default: '#000001' } })
  assert.deepEqual(v?.deploy?.preflight?.custom, { other: {} })
  // the control: before any activation there is no "last deploy"
  const fresh = world({})
  const j = await begin(fresh)
  assert.equal((await view({ jobId: j.id, userId: U }, fresh.io))?.previousCustom, null)
  void second
})


/* ── STORY 7.20a — the capture at a site's first upload (FR-J13; B12a, B12b) ── */

test('7.20a: a site\'s FIRST upload archives the live theme before anything is uploaded — snapshotting before uploading, its record on the stage; a site any project has uploaded to does not (the control)', async () => {
  const w = world({ siteBound: false })
  const job = await begin(w)
  await ship({ jobId: job.id, userId: U, mode: 'activate' }, w.io)
  const done = w.jobs.get(job.id) as JobRow
  assert.equal(done.stage, 'done')
  assert.deepEqual(w.events.filter((e) => e.startsWith('stage:') || e === 'snapshot').slice(3), ['stage:snapshotting', 'snapshot', 'stage:uploading', 'stage:activating', 'stage:done'])
  const record = done.stage_timings.snapshotting
  assert.equal(record?.theme, 'casper')
  assert.equal(record?.version, '5.9.4')
  assert.equal(record?.bytes, 2_100_000)
  assert.ok(record?.at !== undefined && (record.ms ?? -1) >= 0, 'a stage of its own, timed')
  assert.equal(w.calls[0]?.item, 'theme_upload', 'the upload comes after the capture')
  assert.equal(stepOf('snapshotting'), 'ship')

  const bound = world({ siteBound: true })
  const again = await begin(bound)
  await ship({ jobId: again.id, userId: U, mode: 'activate' }, bound.io)
  assert.ok(!bound.events.includes('snapshot') && !bound.events.includes('stage:snapshotting'), 'not the first upload: no capture')
  assert.equal((bound.jobs.get(again.id) as JobRow).stage_timings.snapshotting, undefined)
})

test('7.20a: a capture that does not finish UPLOADS NOTHING — the job rests at awaiting_ship with the capture\'s answer (code, request, status), nothing bound, the deploy still checked', async () => {
  for (const failure of [
    { ok: false, code: 'snapshot_needs_token', request: 'GET /ghost/api/admin/themes/', status: 403 },
    { ok: false, code: 'snapshot_needs_token', request: 'GET /ghost/api/admin/themes/', status: 501 },
    { ok: false, code: 'snapshot_token_refused', request: 'GET /ghost/api/admin/themes/', status: 401 },
    { ok: false, code: 'snapshot_failed', request: 'Storage' },
  ] as Snapshot[]) {
    const w = world({ siteBound: false, snapshot: [failure] })
    const job = await begin(w)
    await ship({ jobId: job.id, userId: U, mode: 'activate' }, w.io)
    const rested = w.jobs.get(job.id) as JobRow
    assert.equal(rested.stage, 'awaiting_ship', JSON.stringify(failure))
    assert.equal(w.calls.length, 0, 'nothing reached Ghost\'s write path')
    assert.deepEqual(w.bound, [], 'nothing bound')
    const f = failure as { code: string; request: string; status?: number }
    // B12b's body by cause — and a refusal of OUR store is ours, never "Ghost didn't hand over"
    const message = f.request === 'Storage' ? DEPLOY_WORDS.infrastructure : f.code === 'snapshot_needs_token' ? SNAPSHOT_WORDS.noToken : SNAPSHOT_WORDS.tokenRefused
    assert.deepEqual(rested.error, { code: f.code, message, request: f.request, ...(f.status === undefined ? {} : { status: f.status }) })
    assert.equal((w.deploys.get(job.deploy_id as string) as DeployRow).status, 'checking', 'the artefact stays shippable')
  }
})

test('7.20a: after B12b — Deploy without a snapshot skips the capture ({ skipped: true }) and uploads; a re-ship after Add token captures again, the earlier answer cleared', async () => {
  const w = world({ siteBound: false, snapshot: [{ ok: false, code: 'snapshot_needs_token', request: 'GET /ghost/api/admin/themes/', status: 403 }] })
  const job = await begin(w)
  await ship({ jobId: job.id, userId: U, mode: 'activate' }, w.io)
  assert.equal((w.jobs.get(job.id) as JobRow).stage, 'awaiting_ship')
  await ship({ jobId: job.id, userId: U, mode: 'activate', withoutSnapshot: true }, w.io)
  const done = w.jobs.get(job.id) as JobRow
  assert.equal(done.stage, 'done')
  assert.deepEqual(done.stage_timings.snapshotting, { skipped: true })
  assert.equal(done.error, null)
  assert.equal(w.captured.length, 1, 'the second press made no capture')

  const r = world({ siteBound: false, snapshot: [{ ok: false, code: 'snapshot_needs_token', request: 'GET /ghost/api/admin/themes/', status: 403 }] })
  const j = await begin(r)
  await ship({ jobId: j.id, userId: U, mode: 'activate' }, r.io)
  await ship({ jobId: j.id, userId: U, mode: 'activate' }, r.io)
  const shipped = r.jobs.get(j.id) as JobRow
  assert.equal(shipped.stage, 'done')
  assert.deepEqual(r.captured, ['snapshot_needs_token', 'casper'], 'captured on the second press, now with the token')
  assert.equal(shipped.error, null)
})

test('7.20a: a theme carrying the marker is never captured — the stage records `marked` and the upload goes on', async () => {
  const w = world({ siteBound: false, snapshot: [{ ok: true, marked: true }] })
  const job = await begin(w)
  // B12a's row 2 says so only if `marked` is on the row WHILE the stage runs — never first written with the upload's edge
  const update = w.io.jobs.update
  let markedWhile: string | null = null
  w.io.jobs.update = async (jid, u, patch) => {
    const row = w.jobs.get(jid) as JobRow
    if (markedWhile === null && patch.stage_timings?.snapshotting?.marked === true) markedWhile = patch.stage ?? row.stage
    return update(jid, u, patch)
  }
  await ship({ jobId: job.id, userId: U, mode: 'activate' }, w.io)
  const done = w.jobs.get(job.id) as JobRow
  assert.equal(done.stage, 'done')
  assert.equal(done.stage_timings.snapshotting?.marked, true)
  assert.equal(done.stage_timings.snapshotting?.theme, undefined)
  assert.equal(markedWhile, 'snapshotting', '`marked` first reached the row with the upload\'s edge')
})

test('7.20a: B12a\'s Cancel — pressed while the capture runs, read after it and before the upload: nothing uploaded, the job cancelled; at uploading it is refused (the control)', async () => {
  let jobId = ''
  const w = world({ siteBound: false, duringSnapshot: () => void cancel({ jobId, userId: U }, w.io) })
  const job = await begin(w)
  jobId = job.id
  await ship({ jobId: job.id, userId: U, mode: 'activate' }, w.io)
  const after = w.jobs.get(job.id) as JobRow
  assert.equal(after.stage, 'cancelled')
  assert.equal(w.calls.length, 0, 'nothing uploaded')
  assert.deepEqual(w.captured, ['casper'], 'the capture\'s own row stays — it is the live theme')
  const live = world({ siteBound: false })
  const shipping = await begin(live)
  await ship({ jobId: shipping.id, userId: U, mode: 'activate' }, live.io)
  live.jobs.set(shipping.id, { ...(live.jobs.get(shipping.id) as JobRow), stage: 'uploading' })
  assert.equal(await cancel({ jobId: shipping.id, userId: U }, live.io), false)
})

test('7.20a: B12b\'s Cancel cancels a job RESTING at awaiting_ship — its object, then its deploy row, gone', async () => {
  const w = world({ siteBound: false, snapshot: [{ ok: false, code: 'snapshot_failed', request: 'GET /ghost/api/admin/themes/', status: 503 }] })
  const job = await begin(w)
  await ship({ jobId: job.id, userId: U, mode: 'activate' }, w.io)
  assert.equal(await cancel({ jobId: job.id, userId: U }, w.io), true)
  assert.equal((w.jobs.get(job.id) as JobRow).stage, 'cancelled')
  assert.equal(w.deploys.size, 0)
  assert.equal(w.bucket.size, 0)
  const events = w.events.slice(w.events.indexOf('stage:awaiting_ship', w.events.indexOf('snapshot')))
  assert.ok(events.indexOf('object:remove') < events.indexOf('deploy:remove'), 'the object before the row (AD-29)')
})

test('7.20a: B12a\'s Cancel pressed while a capture that then FAILS runs is honoured — the job cancelled, not resting on B12b with the flag left for its next press', async () => {
  let jobId = ''
  const w = world({ siteBound: false, snapshot: [{ ok: false, code: 'snapshot_failed', request: 'GET /ghost/api/admin/themes/', status: 503 }], duringSnapshot: () => void cancel({ jobId, userId: U }, w.io) })
  const job = await begin(w)
  jobId = job.id
  await ship({ jobId: job.id, userId: U, mode: 'activate' }, w.io)
  const after = w.jobs.get(job.id) as JobRow
  assert.equal(after.stage, 'cancelled', 'cancelled where the Cancel was pressed — was: awaiting_ship with cancel_requested still set')
  assert.equal(w.calls.length, 0, 'nothing uploaded')
  // THE CONTROL: the same failure with no Cancel rests on B12b
  const rests = world({ siteBound: false, snapshot: [{ ok: false, code: 'snapshot_failed', request: 'GET /ghost/api/admin/themes/', status: 503 }] })
  const j = await begin(rests)
  await ship({ jobId: j.id, userId: U, mode: 'activate' }, rests.io)
  assert.equal((rests.jobs.get(j.id) as JobRow).stage, 'awaiting_ship')
})

test('7.20a: a STALE artefact at a first upload recompiles, then archives, then uploads — and a re-ship after B12b starts the archive\'s record afresh, so a check that fails then is never "Archiving … failed"', async () => {
  const w = world({ siteBound: false, hash: ['h1', 'h2'] })
  const job = await begin(w)
  await ship({ jobId: job.id, userId: U, mode: 'activate' }, w.io)
  const done = w.jobs.get(job.id) as JobRow
  assert.equal(done.stage, 'done')
  const stages = w.events.filter((e) => e.startsWith('stage:') || e === 'snapshot')
  assert.deepEqual(stages.slice(stages.lastIndexOf('stage:awaiting_ship') + 1), ['stage:compiling', 'stage:checking', 'stage:snapshotting', 'snapshot', 'stage:uploading', 'stage:activating', 'stage:done'])

  // B12b, then the project edited (stale), then a re-ship whose check fails: the failure is the check's, at Check
  const r = world({ siteBound: false, hash: ['h1', 'h1', 'h2'], snapshot: [{ ok: false, code: 'snapshot_failed', request: 'GET /ghost/api/admin/themes/', status: 503 }] })
  const j = await begin(r)
  await ship({ jobId: j.id, userId: U, mode: 'activate' }, r.io)
  assert.ok((r.jobs.get(j.id) as JobRow).stage_timings.snapshotting?.at !== undefined, 'the failed capture left its record')
  r.io.gscan = async () => verdict([finding('error')])
  await ship({ jobId: j.id, userId: U, mode: 'activate' }, r.io)
  const failed = r.jobs.get(j.id) as JobRow
  assert.notEqual(failed.stage, 'done')
  assert.equal(failed.stage_timings.snapshotting, undefined, 'the old capture\'s record is gone — was: its `at` named the failure "Archiving … failed"')
  assert.notEqual(stepOf(failed.stage, failed.stage_timings), 'ship')
})

test('7.20a: a capture that THROWS (no answer from us) is an infrastructure failure at Ship — nothing uploaded, the stage named as archiving', async () => {
  const w = world({ siteBound: false, snapshot: [new Error('the store did not answer'), new Error('again')] })
  const job = await begin(w)
  await ship({ jobId: job.id, userId: U, mode: 'activate' }, w.io)
  const after = w.jobs.get(job.id) as JobRow
  assert.equal(w.calls.length, 0, 'nothing uploaded')
  assert.deepEqual(w.bound, [])
  assert.notEqual(after.stage, 'done')
  assert.ok(after.stage_timings.snapshotting?.at !== undefined && after.stage_timings.uploading === undefined, 'it failed in the archive, before any upload')
})

test('7.20a: Deploy only at a first upload captures exactly as Ship it does; Re-activate never captures', async () => {
  const w = world({ siteBound: false })
  const job = await begin(w)
  await ship({ jobId: job.id, userId: U, mode: 'upload' }, w.io)
  assert.deepEqual(w.captured, ['casper'])
  assert.equal((w.jobs.get(job.id) as JobRow).stage, 'done')
  await activate({ jobId: job.id, userId: U }, w.io)
  assert.deepEqual(w.captured, ['casper'], 're-activate made no capture')
})

// ── Story 7.21 — pre-deploy drift detection (FR-J16, R-287; D3a/D3b/D3c) ────────────────────────────────────────────────

const HERO = 'partials/sections/home/hero.hbs'
/** the theme a project ships: a section partial (fingerprinted), a template, the settings and the read me */
const SHIPPED = { 'package.json': '{}\n', 'index.hbs': '{{!< default}}\n', [HERO]: '<section class="a4-13">Hero</section>\n', 'README.md': '# Notes\n' }
const SECTIONS = { [HERO]: { id: 'inst-hero', layer: 'Hero', category: 'a4' } }
const liveOf = (files: Record<string, string>): SnapshotAnswer => ({ ok: true, status: 200, body: null, bytes: zipTheme(files) })
const ghostSays = (status: number): SnapshotAnswer => ({ ok: false, status, body: {}, bytes: new Uint8Array() })
const driftOf = (job: JobRow): DriftRecord | undefined => job.stage_timings.drift

/** A project the tests ship once (Deploy & activate, v1, no binding yet), so each later Pre-flight — once `state.bound` holds the
 *  frozen name — is a deploy after the first. `state` moves the files, the version, the layer's name and the bound name */
function project(over: Parameters<typeof world>[0] = {}) {
  const state = { files: { ...SHIPPED } as Record<string, string>, n: 1, bound: null as string | null, layer: 'Hero' }
  const w = world({
    sections: SECTIONS,
    ...over,
    read: () => ({
      ...w.baseRead(),
      bound: state.bound,
      input: {
        theme: { name: 'inflozo-notes', version: `${state.n}.0.0`, description: 'Notes' }, language: 'en',
        templates: { 'home.hbs': { schemaVersion: 1, instances: [{ instanceId: 'inst-hero', layerName: state.layer }] } },
      } as unknown as ProjectRead['input'],
    }),
  })
  // the files are read at each compile, so a test moves them between deploys
  const compile = w.io.compile
  w.io.compile = (input) => ({ ...compile(input), files: { ...state.files } })
  return { w, state }
}
async function shipOnce(w: ReturnType<typeof world>, mode: 'activate' | 'upload' = 'activate', extra: { overwrite?: boolean } = {}) {
  const job = await begin(w)
  await ship({ jobId: job.id, userId: U, mode, ...extra }, w.io)
  return w.jobs.get(job.id) as JobRow
}

test('7.21: the manifest is written WITH the artefact — every file of the zip, hashed, a section partial fingerprinted by its layer\'s id with its name and category, every other file by its path — and no drift record on a FIRST deploy (no binding: no read)', async () => {
  const { w } = project()
  const job = await begin(w)
  const d = w.deploys.get(job.deploy_id as string) as DeployRow
  assert.deepEqual(Object.keys(d.content_manifest ?? {}), Object.keys(SHIPPED).sort())
  assert.deepEqual({ ...d.content_manifest?.[HERO], sha256: undefined }, { sha256: undefined, fingerprint: 'inst-hero', layer: 'Hero', category: 'a4' })
  assert.equal(d.content_manifest?.['index.hbs']?.fingerprint, 'index.hbs')
  assert.match(d.content_manifest?.['index.hbs']?.sha256 ?? '', /^[0-9a-f]{64}$/)
  assert.match(d.content_manifest?.['package.json']?.settings ?? '', /^[0-9a-f]{64}$/, 'Story 7.35: package.json without its version, which the Changed line reads')
  assert.equal(w.liveReads.length, 0, 'a first deploy reads nothing')
  assert.equal(driftOf(job), undefined, 'and draws no drift row')
})

test('7.21: a baseline whose manifest is null (a deploy made before this story) is no baseline — no read, no row, as a first deploy', async () => {
  const { w, state } = project()
  await shipOnce(w)
  for (const [k, d] of w.deploys) w.deploys.set(k, { ...d, content_manifest: null })
  state.bound = 'inflozo-notes'
  const job = await begin(w)
  assert.equal(job.stage, 'awaiting_ship')
  assert.equal(w.liveReads.length, 0)
  assert.equal(driftOf(job), undefined)
})

test('7.21: clean — the live theme matches the newest accepted upload: D3c "since v{n}" rides awaiting_ship, checking\'s duration closed; a CRLF-only difference is clean (the control: one changed byte is found)', async () => {
  const { w, state } = project({ live: [liveOf({ ...SHIPPED, 'README.md': '# Notes\r\n' }), liveOf({ ...SHIPPED, 'README.md': '# Notez\n' })] })
  await shipOnce(w)
  state.bound = 'inflozo-notes'
  state.n = 2
  const job = await begin(w)
  assert.deepEqual(driftOf(job), { kind: 'clean', since: 1 })
  assert.ok((job.stage_timings.checking?.ms ?? -1) >= 0)
  assert.equal(job.stage, 'awaiting_ship')
  const control = await begin(w)
  assert.equal(driftOf(control)?.kind, 'found', 'the control: one changed byte is drift')
})

test('7.21: found — Changed by the layer\'s CURRENT name with its category, Added as "didn\'t write", Removed by its kind word; the live zip kept at {projectId}/live/{siteId}.zip BEFORE the record lands', async () => {
  const edited = { ...SHIPPED, [HERO]: '<section class="a4-13">Hand edited</section>\n', 'custom-handmade.hbs': '{{!< default}}\n' } as Record<string, string>
  delete edited['README.md']
  const live = liveOf(edited)
  const { w, state } = project({ live: [live] })
  await shipOnce(w)
  state.bound = 'inflozo-notes'
  state.layer = 'Front page story'
  state.n = 2
  const job = await begin(w)
  assert.deepEqual(driftOf(job), {
    kind: 'found', since: 1, theme: 'inflozo-notes',
    changed: [{ path: HERO, label: 'Front page story', category: 'a4' }],
    added: [{ path: 'custom-handmade.hbs', label: "A template Inflozo didn't write" }],
    removed: [{ path: 'README.md', label: 'Read me' }],
  })
  assert.equal(job.stage, 'awaiting_ship', 'a found drift stops nothing at Pre-flight: the job rests, D3a draws it')
  const copy = liveCopyPath(P, S)
  assert.deepEqual(w.bucket.get(copy), live.bytes, 'the zip this check read, as it came')
  const second = w.events.lastIndexOf('live')
  assert.ok(w.events.indexOf(`put:${copy}`, second) > second && w.events.indexOf(`put:${copy}`, second) < w.events.indexOf('stage:awaiting_ship', second), 'the live copy is put before the record rides the edge')
})

test('7.21: a moved file (removed and added with one hash) is no drift, and a layer renamed in Inflozo with the site untouched is clean — nothing on the site changed (D3\'s "What drift is not")', async () => {
  const moved = { ...SHIPPED } as Record<string, string>
  moved['partials/sections/home/front-page-story.hbs'] = moved[HERO] as string
  delete moved[HERO]
  const { w, state } = project({ live: [liveOf(moved), liveOf(SHIPPED)] })
  await shipOnce(w)
  state.bound = 'inflozo-notes'
  assert.equal(driftOf(await begin(w))?.kind, 'clean', 'a move is identity by content')
  state.layer = 'Renamed since'
  state.files = { ...SHIPPED, 'partials/sections/home/renamed-since.hbs': SHIPPED[HERO] as string }
  delete state.files[HERO]
  assert.equal(driftOf(await begin(w))?.kind, 'clean', 'the rename moves what Inflozo uploads NEXT, never what is on the site')
})

test('7.21: every cause maps, and the deploy proceeds (D3b): no token, a refused token, a role that cannot read themes, the theme gone (Ghost\'s 400, R-288), Ghost unreachable or answering 5xx, a zip that is not one — Ship it then uploads', async () => {
  const thrown = (code: string) => Object.assign(new Error(code), { name: 'AdminError', code })
  const cases: [SnapshotAnswer | Error, DriftRecord][] = [
    [thrown('credential_missing'), { kind: 'unverified', cause: 'no_token', theme: 'inflozo-notes' }],
    [ghostSays(401), { kind: 'unverified', cause: 'token_refused', theme: 'inflozo-notes' }],
    [ghostSays(403), { kind: 'unverified', cause: 'role', theme: 'inflozo-notes' }],
    // R-288: Ghost's own answer for a theme it no longer holds is 400 (`getZip`, both majors; T1, §90)
    [ghostSays(400), { kind: 'unverified', cause: 'missing', theme: 'inflozo-notes' }],
    [ghostSays(404), { kind: 'unverified', cause: 'missing', theme: 'inflozo-notes' }],
    [thrown('ghost_unreachable'), { kind: 'unverified', cause: 'unreachable', theme: 'inflozo-notes' }],
    [new Error('a timeout'), { kind: 'unverified', cause: 'unreachable', theme: 'inflozo-notes' }],
    [ghostSays(502), { kind: 'unverified', cause: 'unreachable', theme: 'inflozo-notes', status: 502 }],
    [ghostSays(418), { kind: 'unverified', cause: 'unreachable', theme: 'inflozo-notes', status: 418 }],
    [{ ok: true, status: 200, body: null, bytes: new TextEncoder().encode('<html>not a zip</html>') }, { kind: 'unverified', cause: 'unreadable', theme: 'inflozo-notes' }],
  ]
  for (const [answer, want] of cases) {
    const { w, state } = project({ live: [answer] })
    await shipOnce(w)
    state.bound = 'inflozo-notes'
    const job = await begin(w)
    assert.deepEqual(driftOf(job), want, JSON.stringify(want))
    assert.equal(job.stage, 'awaiting_ship')
    await ship({ jobId: job.id, userId: U, mode: 'activate' }, w.io)
    assert.equal((w.jobs.get(job.id) as JobRow).stage, 'done', `${want.kind}: drift is never asserted, the deploy goes on`)
    assert.ok(![...w.bucket.keys()].includes(liveCopyPath(P, S)), 'no live copy without a found drift')
  }
})

test('7.21 (R-287): the baseline is the NEWEST upload Ghost accepted — a newer Deploy only upload wins over an older live one, so its files read clean (the control: an older live baseline would read them as drift)', async () => {
  // another project's theme is live on the site, so Deploy only is free (R-264 (a))
  const { w, state } = project({ liveProject: 'someone-else' })
  await shipOnce(w)
  state.bound = 'inflozo-notes'
  state.n = 2
  state.files = { ...SHIPPED, 'index.hbs': '{{!< default}}\n<p>v2</p>\n' }
  const v2 = await shipOnce(w, 'upload')
  assert.equal(w.deploys.get(v2.deploy_id as string)?.status, 'uploaded', 'v2 is on the site and not live')
  // the site now holds v2's files under the name (storage.js:95-107): the next check reads them
  state.n = 3
  const live = { ...state.files }
  w.io.liveTheme = async ({ name }) => (w.liveReads.push(name), liveOf(live))
  const job = await begin(w)
  assert.deepEqual(driftOf(job), { kind: 'clean', since: 2 }, 'compared with v2, the newest accepted upload')
  // the control: had the baseline been v1 (the newest LIVE deploy), v2's own change reads as drift. RE-EXPECTED by Story 7.32: a `failed`
  // v2 the site holds exactly is Inflozo's own files (DW-397), so its manifest goes too
  const v1 = [...w.deploys.values()].find((d) => d.version === '1.0.0') as DeployRow
  for (const [k, d] of w.deploys) if (d.version !== '1.0.0') w.deploys.set(k, { ...d, status: 'failed', content_manifest: null })
  const control = await begin(w)
  assert.equal(driftOf(control)?.kind, 'found')
  assert.equal((driftOf(control) as { since: number }).since, Number(v1.version.split('.')[0]))
})

test('7.21: the live side is the theme under the BOUND name — the name asked is `read.bound`, never the active theme\'s or the project\'s slug', async () => {
  const { w, state } = project({ live: [liveOf(SHIPPED)] })
  await shipOnce(w)
  state.bound = 'inflozo-notes-2'
  const job = await begin(w)
  assert.deepEqual(w.liveReads, ['inflozo-notes-2'])
  assert.equal((driftOf(job) as { kind: string }).kind, 'clean')
})

test('7.21: the server is the control — a Ship it over a found drift without `overwrite` uploads nothing and the job rests; with it, it ships', async () => {
  const edited = { ...SHIPPED, 'README.md': '# Edited in Ghost\n' }
  const { w, state } = project({ live: [liveOf(edited)] })
  await shipOnce(w)
  state.bound = 'inflozo-notes'
  const job = await begin(w)
  assert.equal(driftOf(job)?.kind, 'found')
  const uploads = () => w.calls.filter((c) => c.item === 'theme_upload').length
  const before = uploads()
  await ship({ jobId: job.id, userId: U, mode: 'activate' }, w.io)
  assert.equal((w.jobs.get(job.id) as JobRow).stage, 'awaiting_ship')
  assert.equal(uploads(), before, 'nothing uploaded without the customer\'s word')
  await ship({ jobId: job.id, userId: U, mode: 'activate', overwrite: true }, w.io)
  assert.equal((w.jobs.get(job.id) as JobRow).stage, 'done')
  assert.equal(uploads(), before + 1, 'Overwrite ships')
})

test('7.21 (Review): "reading" is ON THE ROW while the live theme is read — stage checking, its duration closed, the record { reading } — so the wizard draws "Comparing with your live theme…" through the download (the control: the record that lands after is the verdict)', async () => {
  const seen: { stage: string; drift: unknown; ms: number | undefined }[] = []
  const { w, state } = project({
    live: [liveOf(SHIPPED)],
    duringLive: (jobs) => {
      for (const j of jobs.values()) if (j.stage === 'checking') seen.push({ stage: j.stage, drift: j.stage_timings.drift, ms: j.stage_timings.checking?.ms })
    },
  })
  await shipOnce(w)
  state.bound = 'inflozo-notes'
  const job = await begin(w)
  assert.equal(seen.length, 1, 'one job checking while the read ran')
  assert.deepEqual(seen[0]?.drift, { kind: 'reading' })
  assert.ok((seen[0]?.ms ?? -1) >= 0, "checking's duration closed before the read")
  assert.deepEqual(driftOf(job), { kind: 'clean', since: 1 }, 'the control: the verdict replaces it at the next edge')
})

test('7.21 (Review): a stale re-make the compile refuses leaves NO drift verdict behind — the last check\'s D3c never sits beside the new findings (the control: the job held one before the re-make)', async () => {
  let refuse = false
  const { w, state } = project({ live: [liveOf(SHIPPED)], hash: ['h1', 'h1', 'h1', 'h2', 'h2'], compile: () => { if (refuse) throw new CompileRefusal('cardDesigns', 'card designs: nope') } })
  await shipOnce(w)
  state.bound = 'inflozo-notes'
  const job = await begin(w)
  assert.equal(driftOf(job)?.kind, 'clean', 'the control: the Pre-flight left a verdict')
  refuse = true
  await ship({ jobId: job.id, userId: U, mode: 'activate' }, w.io)
  const after = w.jobs.get(job.id) as JobRow
  assert.equal(after.stage, 'failed')
  assert.equal(driftOf(after), undefined, 'the old verdict left with the re-make\'s first edge')
})

test('7.21: stale at Ship it — re-made and re-read; a drift found now without `overwrite` rests at awaiting_ship on D3a with no error and nothing uploaded; with `overwrite` the re-made artefact ships', async () => {
  const edited = { ...SHIPPED, 'README.md': '# Edited in Ghost\n' }
  for (const overwrite of [false, true]) {
    // the first deploy's two hashes, the clean Pre-flight's, then Ship it's stale read and the re-make's
    const { w, state } = project({ live: [liveOf(SHIPPED), liveOf(edited)], hash: ['h1', 'h1', 'h1', 'h2', 'h2'] })
    await shipOnce(w)
    state.bound = 'inflozo-notes'
    const job = await begin(w)
    assert.equal(driftOf(job)?.kind, 'clean')
    const uploads = w.calls.filter((c) => c.item === 'theme_upload').length
    await ship({ jobId: job.id, userId: U, mode: 'activate', ...(overwrite ? { overwrite } : {}) }, w.io)
    const after = w.jobs.get(job.id) as JobRow
    assert.equal(w.liveReads.length, 2, 're-read at the re-make')
    if (overwrite) {
      assert.equal(after.stage, 'done')
      assert.equal(w.calls.filter((c) => c.item === 'theme_upload').length, uploads + 1)
    } else {
      assert.equal(after.stage, 'awaiting_ship')
      assert.equal(after.error, null)
      assert.equal(driftOf(after)?.kind, 'found', 'D3a, from the new record')
      assert.equal(w.calls.filter((c) => c.item === 'theme_upload').length, uploads, 'nothing uploaded')
    }
  }
})

test('7.21: Cancel pressed while the live theme is read is honoured AFTER the read — the job cancelled, its object then its deploy row gone', async () => {
  const { w, state } = project({ live: [liveOf(SHIPPED)] })
  await shipOnce(w)
  state.bound = 'inflozo-notes'
  w.io.liveTheme = async ({ name }) => {
    w.liveReads.push(name)
    for (const [k, j] of w.jobs) if (j.stage === 'checking') w.jobs.set(k, { ...j, cancel_requested: true })
    return liveOf(SHIPPED)
  }
  const job = await begin(w)
  assert.equal(w.liveReads.length, 1, 'the read ran')
  assert.equal(job.stage, 'cancelled')
  assert.equal(w.deploys.has(String(job.deploy_id)), false)
})

test('7.21: a stale re-make nulls the old manifest with the old artefact — a re-make the compile then refuses leaves no manifest behind (the control: a clean re-make writes one)', async () => {
  let refuse = false
  const { w, state } = project({ hash: ['h1', 'h2'], compile: () => { if (refuse) throw new CompileRefusal('cardDesigns', 'card designs: nope') } })
  const job = await begin(w)
  const id = job.deploy_id as string
  assert.ok(w.deploys.get(id)?.content_manifest !== null, 'written with the artefact')
  refuse = true
  await ship({ jobId: job.id, userId: U, mode: 'activate' }, w.io)
  assert.equal(w.deploys.get(id)?.content_manifest, null, 'nulled with the artefact on the reset')
  void state
})

// ── Story 7.22 — artifacts, retention and pinning (FR-J7, AD-29; DW-380, DW-396) ──────────────────────────────────────────

test('7.22: the prune follows Ghost\'s acceptance — right after the row is written `uploaded` (Deploy only) or `live` (the upload\'s own answer), for this project and user; never at Pre-flight, never on a refused upload, never at a Re-activate', async () => {
  const prunes = (w: ReturnType<typeof world>) => w.events.filter((e) => e.startsWith('prune:'))
  const up = world({})
  const job = await begin(up)
  assert.deepEqual(prunes(up), [], 'a Pre-flight that never ships evicts nothing')
  await ship({ jobId: job.id, userId: U, mode: 'upload' }, up.io)
  assert.deepEqual(prunes(up), ['prune:ok:uploaded'], 'once, after the row is uploaded — so the new version is counted')
  await activate({ jobId: job.id, userId: U }, up.io)
  assert.deepEqual(prunes(up), ['prune:ok:uploaded'], 'an activation adds no version')
  // R-264 (b): the upload's own answer makes it live — the prune follows the `live` write
  const active = world({ upload: [okAnswer({ themes: [{ name: 'inflozo-notes', active: true }] })] })
  const live = await begin(active)
  await ship({ jobId: live.id, userId: U, mode: 'activate' }, active.io)
  assert.deepEqual(prunes(active), ['prune:ok:live'])
  // Deploy & activate: the upload is written `uploaded` first, and the prune follows that write
  const both = world({})
  await ship({ jobId: (await begin(both)).id, userId: U, mode: 'activate' }, both.io)
  assert.deepEqual(prunes(both), ['prune:ok:uploaded'])
  // the control: Ghost refused the upload — no version arrived, nothing is pruned
  const refused = world({ upload: [bad(422, { errors: [{ type: 'ValidationError', message: 'nope' }] })] })
  await ship({ jobId: (await begin(refused)).id, userId: U, mode: 'activate' }, refused.io)
  assert.equal((refused.jobs.values().next().value as JobRow).stage, 'failed')
  assert.deepEqual(prunes(refused), [])
})

test('7.22: a prune that fails is logged and never the job\'s — the ship still ends `done` and Live; the sweep retries it', async () => {
  const logged: string[] = []
  const w = world({ prune: [new Error('storage 503')] })
  w.io.log = (message) => void logged.push(message)
  const job = await begin(w)
  await ship({ jobId: job.id, userId: U, mode: 'activate' }, w.io)
  const done = w.jobs.get(job.id) as JobRow
  assert.equal(done.stage, 'done')
  assert.equal(w.deploys.get(job.deploy_id as string)?.status, 'live')
  assert.equal(done.error, null)
  assert.ok(logged.includes('deploy: the prune failed'))
})

test('7.22: artefacts are immutable (NFR-4) — the stored zip is put WITHOUT `replace`; the drift check\'s live copy is the one put that overwrites', async () => {
  const edited = { ...SHIPPED, 'README.md': '# Hand edited\n' }
  const { w, state } = project({ live: [liveOf(edited)] })
  await shipOnce(w)
  state.bound = 'inflozo-notes'
  state.n = 2
  const job = await begin(w)
  const d = w.deploys.get(job.deploy_id as string) as DeployRow
  assert.equal(w.putOpts.get(d.artifact_path as string), undefined, 'the artefact\'s put asks no overwrite')
  assert.deepEqual(w.putOpts.get(liveCopyPath(P, S)), { replace: true }, 'the live copy, one fixed key, overwrites')
})

test('7.22 (DW-396): a found drift whose live zip is past LIVE_COPY_MAX_BYTES is not kept — no live copy put, the record `kept: false`, the Pre-flight resting on D3a, never failed; the control: a live zip within it is kept, with no `kept` field', async () => {
  // a hand-added file of random bytes, which no deflate shrinks, takes the zip past the store's limit
  const huge = liveOf({ ...SHIPPED, 'README.md': '# Hand edited\n', 'assets/huge.bin': '' })
  const bytes = zipTheme({ ...SHIPPED, 'README.md': '# Hand edited\n', 'assets/huge.bin': randomBytes(LIVE_COPY_MAX_BYTES) })
  assert.ok(bytes.length > LIVE_COPY_MAX_BYTES, 'the planted zip is past the limit')
  const { w, state } = project({ live: [{ ...huge, bytes }, liveOf({ ...SHIPPED, 'README.md': '# Hand edited\n' })] })
  await shipOnce(w)
  state.bound = 'inflozo-notes'
  state.n = 2
  const job = await begin(w)
  const record = driftOf(job)
  assert.equal(record?.kind, 'found')
  assert.equal(record?.kind === 'found' ? record.kept : undefined, false, 'the record says the copy was not kept')
  assert.equal(job.stage, 'awaiting_ship', 'the Pre-flight goes on, resting on D3a')
  assert.equal(job.error, null, 'never failed as ours')
  assert.equal(w.bucket.has(liveCopyPath(P, S)), false, 'no live copy put')
  const control = await begin(w)
  const kept = driftOf(control)
  assert.equal(kept?.kind, 'found')
  assert.equal(kept !== undefined && 'kept' in kept, false, 'a live zip within the limit is kept, and its record carries no `kept`')
  assert.equal(w.bucket.has(liveCopyPath(P, S)), true)
})

test('7.22 (DW-380): `abandon` is start()\'s — a resting check\'s object goes, then its deploy row, then the job is cancelled; the other resting check is untouched (the control)', async () => {
  const w = world({})
  const stranded = await begin(w)
  const d = w.deploys.get(stranded.deploy_id as string) as DeployRow
  // a second check resting beside it, the sweep's control — inserted, not `start`ed, which would abandon the first itself
  const other = await w.io.jobs.insert({ project_id: P, user_id: U, site_id: S })
  await preflight({ jobId: other.id, userId: U }, w.io)
  assert.equal(w.jobs.get(stranded.id)?.stage, 'awaiting_ship')
  w.events.length = 0
  await abandon(w.io, w.jobs.get(stranded.id) as JobRow)
  assert.deepEqual(w.events.filter((e) => e === 'object:remove' || e === 'deploy:remove' || e.startsWith('stage:')), ['object:remove', 'deploy:remove', 'stage:cancelled'], 'the object first, then the row (AD-29), then the job')
  assert.equal(w.bucket.has(d.artifact_path as string), false)
  assert.equal(w.deploys.has(d.id), false)
  assert.equal(w.jobs.get(stranded.id)?.stage, 'cancelled')
  assert.equal(w.jobs.get(other.id)?.stage, 'awaiting_ship', 'the control: the other check rests as it was')
})

test('7.22: the baseline survives its prune — the newest accepted upload\'s zip pruned (pointer null, row and manifest kept), the next Pre-flight on an untouched site is D3c "since v1"; the control: a prune that took the manifest too leaves no baseline at all', async () => {
  const { w, state } = project({ live: [liveOf(SHIPPED)] })
  const v1 = await shipOnce(w)
  const id = v1.deploy_id as string
  // what `pruneProject`'s conditional clear writes (`retention-io.ts`): the pointer and its bytes, nothing else
  const row = w.deploys.get(id) as DeployRow
  w.bucket.delete(row.artifact_path as string)
  w.deploys.set(id, { ...row, artifact_path: null, artifact_bytes: null })
  state.bound = 'inflozo-notes'
  state.n = 2
  const job = await begin(w)
  assert.deepEqual(driftOf(job), { kind: 'clean', since: 1 }, 'compared with the pruned v1\'s manifest')
  assert.equal(w.liveReads.length, 1)
  // the control: had the prune nulled the manifest, the check would have nothing to compare with (no read, no row)
  w.deploys.set(id, { ...(w.deploys.get(id) as DeployRow), content_manifest: null })
  const control = await begin(w)
  assert.equal(driftOf(control), undefined, 'the control: no manifest, no baseline')
  assert.equal(w.liveReads.length, 1, 'and no second read')
})

// ── Story 7.23a — `accepted_at` (DW-400): every upload Ghost accepts stamps it; the drift baseline follows it ────────────────

test('7.23a (DW-400): Ship it stamps `accepted_at` whenever Ghost accepts an upload — written `uploaded` (Deploy only) and live by the upload\'s own answer (R-264) — and an activation of an uploaded row keeps the time its upload was accepted', async () => {
  const { w, state } = project({ liveProject: 'someone-else', upload: [okAnswer({ themes: [{ name: 'inflozo-notes', active: true }] }), okAnswer()] })
  const v1 = await shipOnce(w)
  const d1 = w.deploys.get(v1.deploy_id as string) as DeployRow
  assert.equal(d1.status, 'live', 'live by the upload\'s own answer')
  assert.match(d1.accepted_at ?? '', /^2026-/, 'accepted when Ghost took it')
  assert.equal(d1.accepted_at, d1.activated_at)
  state.bound = 'inflozo-notes'
  state.n = 2
  const v2 = await shipOnce(w, 'upload')
  const d2 = w.deploys.get(v2.deploy_id as string) as DeployRow
  assert.equal(d2.status, 'uploaded')
  assert.ok((d2.accepted_at ?? '') > (d1.accepted_at ?? ''), 'a Deploy only upload is accepted too, later')
  const accepted = d2.accepted_at
  // Re-activate (the wizard's D2f button): the activation alone — the upload's time stands
  await activate({ jobId: v2.id, userId: U }, w.io)
  const live = w.deploys.get(v2.deploy_id as string) as DeployRow
  assert.equal(live.status, 'live')
  assert.equal(live.accepted_at, accepted, 'an activation accepts no files')
  // the control: a refused upload stamps nothing
  const refused = project({ upload: [bad(422, { errors: [{ type: 'ThemeValidationError', message: 'no' }] })] })
  const failed = await shipOnce(refused.w)
  assert.equal((refused.w.deploys.get(failed.deploy_id as string) as DeployRow).accepted_at ?? null, null)
})

test('7.23a: the baseline follows a Roll back — v2 put back (its own row, `accepted_at` now, as `put-back.ts` writes it), the next Pre-flight on an untouched site is D3c "since v2"; the control: by check time it would be v3, and v2\'s files would read as drift', async () => {
  const { w, state } = project()
  await shipOnce(w)
  state.bound = 'inflozo-notes'
  const files = (n: number) => ({ ...SHIPPED, 'index.hbs': `{{!< default}}\n<p>v${n}</p>\n` })
  state.n = 2
  state.files = files(2)
  const v2 = await shipOnce(w)
  state.n = 3
  state.files = files(3)
  await shipOnce(w)
  // the Roll back to v2: Ghost now serves v2's files, and v2's row is the newest accepted (no row copied)
  const id = v2.deploy_id as string
  w.deploys.set(id, { ...(w.deploys.get(id) as DeployRow), status: 'live', accepted_at: new Date(Date.parse('2027-01-01T00:00:00Z')).toISOString() })
  const live = files(2)
  w.io.liveTheme = async ({ name }) => (w.liveReads.push(name), liveOf(live))
  state.n = 4
  const job = await begin(w)
  assert.deepEqual(driftOf(job), { kind: 'clean', since: 2 }, 'compared with v2, the newest accepted')
  assert.equal((job.deploy_id === null ? null : w.deploys.get(job.deploy_id))?.version, '4.0.0', 'the number goes on: v4 (`nextVersion`)')
  // the control: v2 accepted before v3, as it was before the Roll back — the check compares with v3, and v2's files differ. RE-EXPECTED
  // by Story 7.32: a Roll back History never recorded reads clean all the same (DW-397), so the versions made are set aside here
  w.io.deploys.made = async () => []
  w.deploys.set(id, { ...(w.deploys.get(id) as DeployRow), accepted_at: '2026-01-01T00:00:00.000Z' })
  const control = await begin(w)
  assert.equal(driftOf(control)?.kind, 'found')
  assert.equal((driftOf(control) as { since: number }).since, 3)
})

test('R-291 (Story 7.23a): ONE comparison — Ship it\'s drift check (`driftStep`) and the check before a Roll back (`put-back.ts`\' `checkBeforePutBack`) both call `run.ts`\' `compareLive`, the one place the live theme is read, unzipped and compared; neither reads or compares on its own (the behaviour of both is this file\'s 7.21 rows and `put-back.test.ts`\' R-291 rows)', () => {
  const flat = (f: string) => readFileSync(f, 'utf8').replace(/\/\*[^]*?\*\/|\/\/[^\n]*/g, ' ').replace(/\s+/g, ' ')
  const run = flat('server/deploy/run.ts')
  const step = run.slice(run.indexOf('async function driftStep('), run.indexOf('export async function compareLive('))
  const shared = run.slice(run.indexOf('export async function compareLive('), run.indexOf('export const abandon'))
  const check = flat('server/deploy/put-back.ts')
  assert.match(step, /await compareLive\(io, \{/, 'Ship it\'s check calls it')
  assert.match(check, /await compareLive\(io, \{/, 'the Roll back\'s check calls it')
  for (const [name, text] of [['driftStep', step], ['checkBeforePutBack', check]] as const) {
    assert.doesNotMatch(text, /io\.liveTheme|liveManifest|compareManifests|unzipTheme/, `${name} reads or compares on its own`)
  }
  for (const piece of ['io.liveTheme(', 'liveManifest(unzipTheme(', 'compareManifests(', 'LIVE_COPY_MAX_BYTES']) assert.ok(shared.includes(piece), `compareLive holds ${piece}`)
  assert.equal((run.match(/io\.liveTheme\(/g) ?? []).length, 1, 'one live read in the shell')
})

// ── Story 7.25 — the site's lock over Ship it and Re-activate, DW-373, and the two counts ─────────────────────────────────

const P2 = '00000000-0000-4000-8000-0000000000a2'
/** two projects of one Ghost, as `compileInputOf` reads each: the name `themeNameFor` picks over the OTHER project's binding (7.24's
 *  held names), carried in the input and in the reads the hash covers, and each project's own binding */
function twoProjects(w: ReturnType<typeof world>) {
  const bindings = new Map<string, string>()
  w.io.bind = async ({ projectId, themeName }) => {
    w.bound.push(themeName)
    bindings.set(projectId, themeName)
    return 'ok'
  }
  w.io.read = async ({ projectId }) => {
    const own = bindings.get(projectId) ?? null
    const held = [...bindings].filter(([p]) => p !== projectId).map(([, n]) => n)
    const name = own ?? (held.includes('inflozo-notes') ? 'inflozo-notes-2' : 'inflozo-notes')
    const r = w.baseRead()
    return { ...r, themeName: name, bound: own, reads: { ...r.reads, projectId, themeName: name }, input: { ...r.input, theme: { ...r.input.theme, name } } }
  }
  w.io.hash = async (reads) => JSON.stringify(reads)
  return bindings
}
const checked = async (w: ReturnType<typeof world>, projectId: string) => {
  const job = await start({ projectId, siteId: S, userId: U }, w.io)
  await preflight({ jobId: job.id, userId: U }, w.io)
  return w.jobs.get(job.id) as JobRow
}
const uploadedNames = (w: ReturnType<typeof world>) => w.calls.filter((c) => c.item === 'theme_upload').map((c) => ((c.body as FormData).get('file') as File).name)

test('7.25: two projects ship to one Ghost at once — they SERIALIZE under the site\'s lock: the second\'s first Ghost call comes after the first\'s routes step, its held read inside sees the first\'s binding, it is re-made under -2 and shipped; no `taken`, nothing overwritten. The control: with no lock they interleave and both upload under one name', async () => {
  const route = { kind: 'uploaded', file: 'routes:\n', sha256: 'x' } as RoutesOutcome
  const w = world({ routes: [route, route] })
  twoProjects(w)
  const one = await checked(w, P)
  const two = await checked(w, P2)
  assert.deepEqual([w.deploys.get(one.deploy_id as string)?.theme_name, w.deploys.get(two.deploy_id as string)?.theme_name], ['inflozo-notes', 'inflozo-notes'], 'both checked the free name: nothing was bound yet')
  await Promise.all([ship({ jobId: one.id, userId: U, mode: 'activate' }, w.io), ship({ jobId: two.id, userId: U, mode: 'activate' }, w.io)])
  assert.deepEqual(w.events.filter((e) => e.startsWith('lock:')), [`lock:enter:${S}`, `lock:leave:${S}`, `lock:enter:${S}`, `lock:leave:${S}`])
  const uploads = w.events.flatMap((e, i) => (e === 'call:theme_upload' ? [i] : []))
  assert.equal(uploads.length, 2)
  assert.ok((uploads[1] as number) > w.events.indexOf('routes'), 'the second upload after the first ship\'s routes step')
  assert.ok((uploads[1] as number) > w.events.indexOf(`lock:leave:${S}`), '…and after it left the lock')
  assert.deepEqual(uploadedNames(w), ['inflozo-notes.zip', 'inflozo-notes-2.zip'])
  assert.equal(w.events.filter((e) => e === 'compile').length, 3, 'two Pre-flights and the second ship\'s re-make')
  assert.equal(w.deploys.get(two.deploy_id as string)?.theme_name, 'inflozo-notes-2')
  assert.deepEqual(w.bound, ['inflozo-notes', 'inflozo-notes-2'])
  for (const j of [one, two]) {
    assert.equal(w.jobs.get(j.id)?.stage, 'done')
    assert.equal(w.jobs.get(j.id)?.error, null, 'no deploy_running, no taken')
  }
  // the control: no lock — both read before either bound, so both upload under the base, the second over the first
  const v = world({ routes: [route, route], lock: 'open' })
  twoProjects(v)
  const a = await checked(v, P)
  const b = await checked(v, P2)
  await Promise.all([ship({ jobId: a.id, userId: U, mode: 'activate' }, v.io), ship({ jobId: b.id, userId: U, mode: 'activate' }, v.io)])
  assert.deepEqual(uploadedNames(v), ['inflozo-notes.zip', 'inflozo-notes.zip'], 'unserialized, one theme overwrites the other')
  assert.ok(v.events.indexOf('call:theme_upload', v.events.indexOf('call:theme_upload') + 1) < v.events.indexOf('routes'), 'and they interleave')
})

test('7.25: the lock NOT HELD within its wait — Ship it sends nothing to Ghost: the job is claimed off awaiting_ship to `failed` with `deploy_running`, the deploy `failed`; a row another invocation moved meanwhile (a double press) is left alone', async () => {
  const w = world({ lock: 'never' })
  const job = await begin(w)
  await ship({ jobId: job.id, userId: U, mode: 'activate' }, w.io)
  assert.equal(w.calls.length, 0, 'nothing sent to Ghost')
  const failed = w.jobs.get(job.id) as JobRow
  assert.equal(failed.stage, 'failed')
  assert.deepEqual(failed.error, { code: 'deploy_running', message: DEPLOY_WORDS.running })
  assert.equal(w.deploys.get(job.deploy_id as string)?.status, 'failed')
  assert.ok(w.events.includes(`lock:never:${S}`), 'keyed on the job\'s site')
  // a double press: the first invocation moved the row while this one waited — its claim finds it moved, and writes nothing
  const v = world({ lock: 'never', duringWait: (jobs) => {
    for (const [id, j] of jobs) if (j.stage === 'awaiting_ship') jobs.set(id, { ...j, stage: 'uploading' })
  } })
  const vj = await begin(v)
  await ship({ jobId: vj.id, userId: U, mode: 'activate' }, v.io)
  assert.equal(v.jobs.get(vj.id)?.stage, 'uploading', 'the first invocation\'s ship untouched')
  assert.equal(v.jobs.get(vj.id)?.error, null)
  assert.equal(v.deploys.get(vj.deploy_id as string)?.status, 'checking', 'its deploy untouched')
  // the lock not taken at all (no connection): ours, by the same claim, nothing sent
  const x = world({ lock: 'throws' })
  const xj = await begin(x)
  await ship({ jobId: xj.id, userId: U, mode: 'activate' }, x.io)
  assert.equal(x.calls.length, 0)
  assert.equal((x.jobs.get(xj.id)?.error as { code?: string } | null)?.code, 'deploy_infrastructure')
})

test('7.25: Re-activate runs under the site\'s lock — the activation inside it; not held, the job is `failed` with `deploy_running` and the deploy stays `uploaded` (D2e\'s Re-activate still offered), nothing sent', async () => {
  const w = world({ activate: [okAnswer()] })
  const job = await begin(w)
  await ship({ jobId: job.id, userId: U, mode: 'upload' }, w.io)
  assert.equal(w.deploys.get(job.deploy_id as string)?.status, 'uploaded')
  w.events.length = 0
  await activate({ jobId: job.id, userId: U }, w.io)
  assert.deepEqual(w.events.filter((e) => e.startsWith('lock:') || e.startsWith('call:')), [`lock:enter:${S}`, 'call:theme_activate', `lock:leave:${S}`])
  assert.equal(w.deploys.get(job.deploy_id as string)?.status, 'live')
  // not held
  const v = world({})
  const vj = await begin(v)
  await ship({ jobId: vj.id, userId: U, mode: 'upload' }, v.io)
  v.locking.mode = 'never'
  const sent = v.calls.length
  await activate({ jobId: vj.id, userId: U }, v.io)
  assert.equal(v.calls.length, sent, 'no activation sent')
  assert.equal(v.jobs.get(vj.id)?.stage, 'failed')
  assert.equal((v.jobs.get(vj.id)?.error as { code?: string } | null)?.code, 'deploy_running')
  assert.equal(v.deploys.get(vj.deploy_id as string)?.status, 'uploaded', 'the theme stays uploaded')
})

test('7.25 (the Review): a Re-activate press on a job whose deploy is NOT uploaded — live already, or a check that failed its gate — is never failed by a wait it should not have had: nothing claimed, nothing sent, under a lock never held; the control: an uploaded one is', async () => {
  const w = world({})
  const job = await begin(w)
  await ship({ jobId: job.id, userId: U, mode: 'activate' }, w.io)
  assert.equal(w.jobs.get(job.id)?.stage, 'done')
  assert.equal(w.deploys.get(job.deploy_id as string)?.status, 'live')
  w.locking.mode = 'never'
  const sent = w.calls.length
  await activate({ jobId: job.id, userId: U }, w.io)
  assert.equal(w.jobs.get(job.id)?.stage, 'done', 'a live job stays done')
  assert.equal(w.jobs.get(job.id)?.error ?? null, null, 'no deploy_running written over it')
  assert.equal(w.calls.length, sent, 'nothing sent')
  // the control: the same press on an UPLOADED deploy is failed `deploy_running` by the wait (the test above)
  const c = world({})
  const cj = await begin(c)
  await ship({ jobId: cj.id, userId: U, mode: 'upload' }, c.io)
  c.locking.mode = 'never'
  await activate({ jobId: cj.id, userId: U }, c.io)
  assert.equal((c.jobs.get(cj.id)?.error as { code?: string } | null)?.code, 'deploy_running')
})

test('7.25: a failure inside the lock leaves it — the job failed as ours, the lock left, and the next holder of the site enters', async () => {
  const w = world({})
  const job = await begin(w)
  w.io.artifacts.get = async () => {
    throw Object.assign(new Error('storage'), { infra: true })
  }
  await ship({ jobId: job.id, userId: U, mode: 'activate' }, w.io)
  assert.equal(w.jobs.get(job.id)?.stage, 'failed')
  assert.equal((w.jobs.get(job.id)?.error as { code?: string } | null)?.code, 'deploy_infrastructure')
  assert.deepEqual(w.events.filter((e) => e.startsWith('lock:')), [`lock:enter:${S}`, `lock:leave:${S}`])
  assert.deepEqual(await w.io.lock(S, async () => 'next'), { held: true, value: 'next' }, 'released')
})

test('7.25 (DW-373): a new Pre-flight FLAGS one of the same project × site still moving — it clears itself at its next edge (no deploys row, no object) — and abandons one resting at awaiting_ship, then inserts its own row', async () => {
  let release = () => {}
  const gate = new Promise<void>((r) => (release = r))
  const w = world({})
  let holdNext = true
  w.io.gscan = async () => {
    if (holdNext) {
      holdNext = false
      await gate
    }
    return verdict()
  }
  const first = await start({ projectId: P, siteId: S, userId: U }, w.io)
  const running = preflight({ jobId: first.id, userId: U }, w.io)
  while (w.jobs.get(first.id)?.stage !== 'checking') await new Promise((r) => setImmediate(r))
  const firstDeploy = w.jobs.get(first.id)?.deploy_id as string
  const second = await start({ projectId: P, siteId: S, userId: U }, w.io)
  assert.equal(w.jobs.get(first.id)?.cancel_requested, true, 'flagged, as a Cancel flags it')
  assert.equal(w.jobs.get(first.id)?.stage, 'checking', 'not handed back, not cleared under its feet')
  release()
  await running
  assert.equal(w.jobs.get(first.id)?.stage, 'cancelled', 'it cleared itself at its next edge')
  assert.equal(w.deploys.has(firstDeploy), false, 'no deploys row')
  assert.equal(w.bucket.size, 0, 'no object')
  await preflight({ jobId: second.id, userId: U }, w.io)
  assert.equal(w.jobs.get(second.id)?.stage, 'awaiting_ship', 'the second runs')
  // a check resting at awaiting_ship is abandoned as before; the new row comes after it
  const third = await start({ projectId: P, siteId: S, userId: U }, w.io)
  assert.equal(w.jobs.get(second.id)?.stage, 'cancelled')
  assert.equal(w.bucket.size, 0, 'its object gone')
  assert.equal(w.jobs.get(third.id)?.stage, 'queued')
  // the Review (2026-11-27): one that reached awaiting_ship between the read and the flag — `cancel()` refuses a clean resting
  // check — is read again and abandoned as a resting one: cancelled, its deploy row and object gone, before the new row
  const raced = await start({ projectId: P, siteId: S, userId: U }, w.io)
  await preflight({ jobId: raced.id, userId: U }, w.io)
  assert.equal(w.jobs.get(raced.id)?.stage, 'awaiting_ship')
  const racedDeploy = w.jobs.get(raced.id)?.deploy_id as string
  const resting = w.io.jobs.resting
  w.io.jobs.resting = async (a) => (await resting(a)).map((j) => (j.id === raced.id ? { ...j, stage: 'checking' as const } : j))
  const after = await start({ projectId: P, siteId: S, userId: U }, w.io)
  w.io.jobs.resting = resting
  assert.equal(w.jobs.get(raced.id)?.stage, 'cancelled', 'abandoned as a resting one')
  assert.equal(w.deploys.has(racedDeploy), false, 'its deploys row gone')
  assert.equal(w.bucket.size, 0, 'its object gone')
  assert.equal(w.jobs.get(after.id)?.stage, 'queued')
  // …and the flag's reads are retried once (AD-20): one failed read does not fail Run checks
  const flaky = await start({ projectId: P, siteId: S, userId: U }, w.io)
  await w.io.jobs.update(flaky.id, U, { stage: 'checking' })
  const read = w.io.jobs.read
  let failOnce = true
  w.io.jobs.read = async (jid, u) => {
    if (jid === flaky.id && failOnce) {
      failOnce = false
      throw Object.assign(new Error('database'), { infra: true, code: 'PGRST000' })
    }
    return read(jid, u)
  }
  await start({ projectId: P, siteId: S, userId: U }, w.io)
  w.io.jobs.read = read
  assert.equal(w.jobs.get(flaky.id)?.cancel_requested, true, 'flagged on the second try')
  // the control: another project's check is never touched
  const other = await w.io.jobs.insert({ project_id: P2, user_id: U, site_id: S })
  await w.io.jobs.update(other.id, U, { stage: 'checking' })
  await start({ projectId: P, siteId: S, userId: U }, w.io)
  assert.equal(w.jobs.get(other.id)?.cancel_requested, false)
})

// the counts, over the reads alone — `now` fixed
const NOW = new Date('2026-11-27T12:00:00.000Z')
const ago = (min: number) => new Date(NOW.getTime() - min * 60_000).toISOString()
function counts(a: { accepted?: string[]; started?: string[]; exempt?: boolean; url?: string } = {}) {
  const asked: string[] = []
  const logs: [string, unknown][] = []
  const io = {
    now: () => NOW,
    log: (message: string, fields: unknown) => void logs.push([message, fields]),
    limits: {
      site: async () => ({ url: a.url ?? 'https://ghost6.inflozo.com', exempt: a.exempt ?? false }),
      accepted: async ({ since, userId, siteId }: { since: string; userId: string; siteId: string }) => (asked.push(`accepted:${siteId}:${userId}:${since}`), (a.accepted ?? []).filter((t) => t >= since)),
      started: async ({ since, userId }: { since: string; userId: string }) => (asked.push(`started:${userId}:${since}`), (a.started ?? []).filter((t) => t >= since)),
    },
  }
  return { io, asked, logs }
}
const times = (n: number, oldest: number) => Array.from({ length: n }, (_, i) => ago(oldest - i))

test('7.25 — FR-J11 at Ship it (`siteLimit`): 9 accepted uploads in the hour ship; the 10th refuses with the minutes until the oldest leaves (48 min ago → 12 minutes) in the site\'s host; one outside the hour is not counted; an exempt record never refuses', async () => {
  assert.equal(SITE_DEPLOYS_PER_HOUR, 10)
  const nine = counts({ accepted: [...times(9, 48), ago(61)] })
  assert.equal(await siteLimit({ siteId: S, userId: U }, nine.io), null)
  assert.deepEqual(nine.asked, [`accepted:${S}:${U}:${ago(60)}`], 'the record\'s own uploads, the user\'s own, over the last hour')
  const ten = counts({ accepted: times(10, 48) })
  assert.deepEqual(await siteLimit({ siteId: S, userId: U }, ten.io), { code: 'deploy_rate_limited', message: DEPLOY_WORDS.siteLimit('ghost6.inflozo.com', 12) })
  assert.match(DEPLOY_WORDS.siteLimit('ghost6.inflozo.com', 12), /You can ship to ghost6\.inflozo\.com again in 12 minutes\.$/)
  const exempt = counts({ accepted: times(14, 30), exempt: true })
  assert.equal(await siteLimit({ siteId: S, userId: U }, exempt.io), null)
  assert.deepEqual(exempt.asked, [], 'an exempt record is not even counted')
})

test('7.25 — R-295\'s compile budget at Run checks (`compileBudget`): 59 jobs in the hour start; the 60th refuses with its minutes and a log line naming the account; the control logs nothing', async () => {
  assert.equal(ACCOUNT_COMPILES_PER_HOUR, 60)
  const under = counts({ started: times(59, 50) })
  assert.equal(await compileBudget({ userId: U }, under.io), null)
  assert.deepEqual(under.logs, [])
  assert.deepEqual(under.asked, [`started:${U}:${ago(60)}`])
  const over = counts({ started: times(60, 50) })
  assert.deepEqual(await compileBudget({ userId: U }, over.io), { code: 'compile_budget', message: DEPLOY_WORDS.budget(10) })
  assert.deepEqual(over.logs, [['deploy: compile budget reached', { user: U, minutes: 10 }]])
})

test('7.25: the way back is never counted — Re-activate, Cancel and the put-back ask no limit; the route asks `siteLimit` at Ship it and `compileBudget` at Run checks alone', () => {
  const run = readFileSync('server/deploy/run.ts', 'utf8')
  // the Review (2026-11-27): Re-activate's work is `activateHeld`, under the lock — its wrapper alone would test nothing
  for (const door of ['export async function activate(', 'async function activateHeld(', 'export async function cancel(']) {
    const body = run.slice(run.indexOf(door), run.indexOf('\n}\n', run.indexOf(door)))
    assert.doesNotMatch(body, /siteLimit|compileBudget|limits\./, door)
  }
  assert.doesNotMatch(readFileSync('server/deploy/put-back.ts', 'utf8'), /siteLimit|compileBudget|limits\./)
})

// ── Story 7.26: the export (FR-J12) and FR-Q2's stamp ─────────────────────────────────────────────────────────────────

/** A compiled theme whose `package.json` declares `show_button` (a live promoted setting) and the built-in `color_scheme` */
const EMITTED = { 'package.json': JSON.stringify({ name: 'inflozo-notes', version: '1.0.0', config: { custom: { show_button: { type: 'boolean', default: true }, color_scheme: { type: 'select', default: 'Auto' } } } }), 'index.hbs': 'x' }
/** the project's stored settings: one shipped, one parked (not in `config.custom`), and one frozen before */
const STORED = () => [{ key: 'show_button', frozen_at: null }, { key: 'parked_one', frozen_at: null }, { key: 'old_one', frozen_at: '2026-01-01T00:00:00.000Z' }]

const exporting = async (w: ReturnType<typeof world>) => {
  const job = await startExport({ projectId: P, userId: U }, w.io)
  await exportTheme({ jobId: job.id, userId: U }, w.io)
  return w.jobs.get(job.id) as JobRow
}

test('7.26 the export, clean: a job with no site, queued → compiling → checking → done; both pinned gscans asked (5, then 6) and the quality gate; the zip put at the project\'s one export object with replace; an exports row at the read\'s version; the freeze over the emitted keys only', async () => {
  const w = world({ files: EMITTED, settings: STORED(), gscanBy: { 5: verdict([], [finding('warning', 'page_switch_unused')]), 6: verdict([], [finding('warning', 'page_switch_unused')]) }, quality: quality([], [finding('warning', 'contrast_low')]) })
  const job = await exporting(w)
  assert.equal(job.site_id, null, 'the schema\'s "null for FR-J12 export"')
  assert.equal(job.stage, 'done')
  assert.equal(job.error, null)
  assert.deepEqual(w.readSites, [null], 'the project read with no site')
  assert.deepEqual(w.events.filter((e) => e.startsWith('stage:')), ['stage:compiling', 'stage:checking', 'stage:done'])
  assert.deepEqual(w.events.filter((e) => e.startsWith('gscan:')), ['gscan:5', 'gscan:6'], 'both majors, whichever Ghost the zip goes to')
  // stored, then recorded, then frozen — and no deploy row, no Ghost call, no lock
  const order = w.events.filter((e) => /^(put|export|freeze):/.test(e))
  assert.deepEqual(order, [`put:${exportPath(P)}`, 'export:1.0.0', 'freeze:show_button,color_scheme'])
  assert.deepEqual(w.putOpts.get(exportPath(P)), { replace: true })
  assert.equal(exportPath(P), `${P}/export.zip`)
  assert.deepEqual(w.exported, [{ project_id: P, user_id: U, version: '1.0.0', artifact_path: `${P}/export.zip` }])
  assert.ok(!w.events.includes('deploy:insert') && w.calls.length === 0 && !w.events.some((e) => e.startsWith('lock:')))
  // the parked row and one frozen earlier are untouched; the shipped one is stamped
  assert.equal(typeof w.settings.find((r) => r.key === 'show_button')?.frozen_at, 'string')
  assert.equal(w.settings.find((r) => r.key === 'parked_one')?.frozen_at, null)
  assert.equal(w.settings.find((r) => r.key === 'old_one')?.frozen_at, '2026-01-01T00:00:00.000Z')
  // the window's rows: the zip's size, and the distinct warning codes (gscan 5's and 6's page switch once, the contrast once)
  assert.equal(job.stage_timings.compiling?.bytes, w.bucket.get(exportPath(P))?.length)
  assert.equal(job.stage_timings.checking?.warnings, 2)
  assert.ok((job.stage_timings.compiling?.ms ?? -1) >= 0 && (job.stage_timings.checking?.ms ?? -1) >= 0)
})

test('7.26 the version is the read\'s: a second export\'s read says 2.0.0, and its row and the replaced object follow', async () => {
  const w = world({ files: EMITTED, read: () => ({ ...w.baseRead(), input: { ...w.baseRead().input, theme: { name: 'inflozo-notes', version: '2.0.0', description: 'Notes' } } }) })
  await exporting(w)
  assert.deepEqual(w.exported.map((r) => r.version), ['2.0.0'])
})

test('7.26 a gate blocks: gscan 5, gscan 6 or the quality gate — the export fails on the first error (gscan 6\'s before 5\'s, then quality\'s), and nothing is stored, recorded or frozen', async () => {
  const five = finding('error', 'five_error')
  const six = finding('error', 'six_error')
  const q = finding('error', 'quality_error')
  const cases: [Parameters<typeof world>[0], Finding][] = [
    [{ gscanBy: { 5: verdict([five]) } }, five],
    [{ gscanBy: { 6: verdict([six]) } }, six],
    [{ quality: quality([q]) }, q],
    [{ gscanBy: { 5: verdict([five]), 6: verdict([six]) }, quality: quality([q]) }, six],
    [{ gscanBy: { 5: verdict([five]) }, quality: quality([q]) }, five],
  ]
  for (const [over, first] of cases) {
    const w = world({ files: EMITTED, settings: STORED(), ...over })
    const job = await exporting(w)
    assert.equal(job.stage, 'failed', first.code)
    assert.deepEqual(job.error, first, first.code)
    assert.equal(w.bucket.size, 0, `${first.code}: nothing stored`)
    assert.deepEqual(w.exported, [], `${first.code}: nothing recorded`)
    assert.ok(!w.events.some((e) => e.startsWith('freeze:')), `${first.code}: nothing frozen`)
    assert.equal(w.settings.find((r) => r.key === 'show_button')?.frozen_at, null)
  }
})

test('7.26 refused before or at the compile: a refusal in its plain words, an unacknowledged RTL language and an unfit routing as Pre-flight says them — nothing compiled past the refusal, nothing stored', async () => {
  const theirs = world({ compile: () => { throw new CompileRefusal('cardDesigns', 'card designs: nope') } })
  const refused = await exporting(theirs)
  assert.equal(refused.stage, 'failed')
  assert.equal(refused.error?.code, 'compile_refused')
  assert.equal(refused.error?.message, DEPLOY_WORDS.cardDesigns)
  assert.equal(theirs.bucket.size, 0)
  const ours = world({ compile: () => { throw new Error('a bug') } })
  assert.equal((await exporting(ours)).error?.code, 'compile_failed')
  const rtl = world({ read: () => ({ ...rtl.baseRead(), input: { ...rtl.baseRead().input, language: 'ar' }, rtlAckAt: null }) })
  const r = await exporting(rtl)
  assert.equal(r.error?.code, 'rtl_unacknowledged')
  assert.equal(r.error?.message, DEPLOY_WORDS.rtlBlocked)
  const unfit = world({ read: () => ({ ...unfit.baseRead(), routing: { config: null, unreadable: false, problems: [{ line: 4, at: 'x', message: 'Two routes share /x/.' }] } }) })
  assert.deepEqual((await exporting(unfit)).error, { code: 'routes_invalid', message: DEPLOY_WORDS.routesLine(4, 'Two routes share /x/.') })
  const unread = world({ read: () => ({ ...unread.baseRead(), routing: { config: null, unreadable: true, problems: [] } }) })
  assert.equal((await exporting(unread)).error?.code, 'routes_unreadable')
  for (const w of [rtl, unfit, unread]) assert.ok(!w.events.includes('compile'), 'nothing compiled')
  // the control: acknowledged, it exports
  const acked = world({ read: () => ({ ...acked.baseRead(), input: { ...acked.baseRead().input, language: 'ar' }, rtlAckAt: '2026-11-01T00:00:00Z' }) })
  assert.equal((await exporting(acked)).stage, 'done')
})

test('7.26 infrastructure: storage failing twice fails the export in its own words — retried once first; a killed invocation\'s job is failed by the poll past STALLED_MS', async () => {
  const w = world({ put: [new Error('storage'), new Error('storage')] })
  const job = await exporting(w)
  assert.equal(job.stage, 'failed')
  assert.deepEqual(job.error, { code: 'deploy_infrastructure', message: EXPORT_WORDS.infrastructure })
  assert.deepEqual(w.exported, [])
  const once = world({ put: [new Error('storage')] })
  assert.equal((await exporting(once)).stage, 'done', 'the control: one failure is retried')
  // the poll: this user's export, as the window reads it; a deploy's row is not an export's
  const s = world({})
  const stuck = await startExport({ projectId: P, userId: U }, s.io)
  assert.equal((await exportView({ jobId: stuck.id, userId: U }, s.io))?.job.stage, 'queued')
  s.advance(STALLED_MS + 1000)
  const gone = await exportView({ jobId: stuck.id, userId: U }, s.io)
  assert.equal(gone?.job.stage, 'failed')
  assert.deepEqual(gone?.job.error, { code: 'deploy_infrastructure', message: EXPORT_WORDS.infrastructure })
  const deploy = await start({ projectId: P, siteId: S, userId: U }, s.io)
  assert.equal(await exportView({ jobId: deploy.id, userId: U }, s.io), null, 'a deploy\'s row is no export')
  assert.equal(await view({ jobId: stuck.id, userId: U }, s.io), null, 'an export\'s row is no deploy')
  // and no deploy door moves an export's row
  await preflight({ jobId: stuck.id, userId: U }, s.io)
  assert.equal(s.jobs.get(stuck.id)?.stage, 'failed')
})

test('7.26 (review) the freeze failing twice fails the export in its own words — FR-Q2 never lets a zip go out unfrozen; retried once first', async () => {
  const w = world({ files: EMITTED, settings: STORED(), freeze: [new Error('db'), new Error('db')] })
  const job = await exporting(w)
  assert.equal(job.stage, 'failed')
  assert.deepEqual(job.error, { code: 'deploy_infrastructure', message: EXPORT_WORDS.infrastructure })
  assert.equal(w.settings.find((r) => r.key === 'show_button')?.frozen_at, null)
  const once = world({ files: EMITTED, settings: STORED(), freeze: [new Error('db')] })
  assert.equal((await exporting(once)).stage, 'done', 'the control: one failure is retried')
  assert.equal(typeof once.settings.find((r) => r.key === 'show_button')?.frozen_at, 'string')
})

test('7.26 (review) no Cancel moves an export\'s row: the deploy door\'s `cancel` answers false and writes nothing, at every stage it could cancel; a deploy\'s row at the same stage is still cancelled (the control)', async () => {
  const w = world({})
  const exp = await startExport({ projectId: P, userId: U }, w.io)
  for (const stage of ['queued', 'compiling', 'checking'] as const) {
    w.jobs.set(exp.id, { ...(w.jobs.get(exp.id) as JobRow), stage, cancel_requested: false })
    assert.equal(await cancel({ jobId: exp.id, userId: U }, w.io), false, stage)
    assert.equal(w.jobs.get(exp.id)?.cancel_requested, false, `${stage}: nothing written`)
  }
  const dep = await start({ projectId: P, siteId: S, userId: U }, w.io)
  w.jobs.set(dep.id, { ...(w.jobs.get(dep.id) as JobRow), stage: 'checking', cancel_requested: false })
  assert.equal(await cancel({ jobId: dep.id, userId: U }, w.io), true)
  assert.equal(w.jobs.get(dep.id)?.cancel_requested, true)
})

test('7.26 Ship it stamps FR-Q2\'s freeze at the upload Ghost accepts — after the bind, before the ending, over the shipped keys; a stamp that fails twice is logged and the ending is untouched', async () => {
  const w = world({ files: EMITTED, settings: STORED(), siteBound: false, snapshot: [{ ok: true, id: 's', theme: 'casper', version: '5', bytes: 1 } as Snapshot] })
  const job = await begin(w)
  assert.ok(!w.events.some((e) => e.startsWith('freeze:')), 'Pre-flight never freezes')
  await ship({ jobId: job.id, userId: U, mode: 'activate' }, w.io)
  const at = (e: string) => w.events.indexOf(e)
  assert.ok(at('call:theme_upload') < at('bind') && at('bind') < at('freeze:show_button,color_scheme') && at('freeze:show_button,color_scheme') < at('call:theme_activate'), w.events.join(' '))
  assert.deepEqual(w.bound, ['inflozo-notes'], 'the bind first')
  assert.equal(typeof w.settings.find((r) => r.key === 'show_button')?.frozen_at, 'string')
  assert.equal(w.settings.find((r) => r.key === 'parked_one')?.frozen_at, null)
  assert.equal(w.jobs.get(job.id)?.stage, 'done')
  // refused uploads freeze nothing
  const refused = world({ files: EMITTED, settings: STORED(), upload: [bad(422, { errors: [{ type: 'ThemeValidationError' }] })] })
  const r = await begin(refused)
  await ship({ jobId: r.id, userId: U, mode: 'activate' }, refused.io)
  assert.ok(!refused.events.some((e) => e.startsWith('freeze:')))
  // a stamp that fails twice: the theme is live all the same
  const broken = world({ files: EMITTED, settings: STORED(), freeze: [new Error('db'), new Error('db')] })
  const b = await begin(broken)
  await ship({ jobId: b.id, userId: U, mode: 'activate' }, broken.io)
  const done = broken.jobs.get(b.id) as JobRow
  assert.equal(done.stage, 'done')
  assert.equal(done.error, null)
  assert.equal(endingOf(done.stage, broken.deploys.get(b.deploy_id as string) as DeployRow, done.stage_timings), 'live')
  assert.equal(broken.settings.find((r) => r.key === 'show_button')?.frozen_at, null)
})

// ── Story 7.27a — what each deploy shipped, and Ship it's stale re-make (FR-J14) ─────────────────────────────────────────────

/** a synthetic record: release 2 improves Three Up; release 3 adds a design elsewhere (which touches no project) */
const LOG: Changelog = {
  releases: [
    { version: 1, date: '2026-11-30', entries: [], digests: {} },
    { version: 2, date: '2026-12-01', entries: [{ kind: 'design update', ids: ['a17/1'], prose: 'Photos wait.' }], digests: {} },
    { version: 3, date: '2026-12-02', entries: [{ kind: 'new design', ids: ['a17/2'], prose: 'A new grid.' }], digests: {} },
  ],
}
/** a deploy Ghost already took from this project — the drift baseline — built from `release` with `manifest` on it */
const accepted = (w: ReturnType<typeof world>, release: string | null, manifest: unknown) => {
  w.deploys.set('00000000-0000-4000-8000-00000000b0b0', {
    id: '00000000-0000-4000-8000-00000000b0b0', version: '1.0.0', theme_name: 'inflozo-notes', kind: 'normal', status: 'live', activated: true, artifact_path: null, artifact_bytes: null,
    gscan: null, quality: null, inputs_sha256: null, activated_at: '2026-11-01T00:00:00Z', accepted_at: '2026-11-01T00:00:00Z', preflight: null, library_version: release, variant_manifest: manifest as never,
  })
}

test('7.27a: every deploy records what it shipped — the insert writes the job\'s kind and the release it is built from, the stored artefact writes the compiler\'s manifest; `start` carries the kind to the job row (a normal one by default)', async () => {
  const w = world()
  const job = await begin(w)
  const d = w.deploys.get(job.deploy_id as string) as DeployRow
  assert.equal(w.jobs.get(job.id)?.kind, 'normal')
  assert.equal(d.kind, 'normal')
  assert.equal(d.library_version, String(LIBRARY_VERSION), 'the bundled release, as text')
  assert.deepEqual(d.variant_manifest, PLACED, 'the compiler\'s record, written with the artefact')
  // a consented one: the route hands the kind to `start`
  const c = world()
  const consented = await start({ projectId: P, siteId: S, userId: U, kind: 'library_update' }, c.io)
  assert.equal(consented.kind, 'library_update')
  await preflight({ jobId: consented.id, userId: U }, c.io)
  const cd = c.deploys.get(c.jobs.get(consented.id)?.deploy_id as string) as DeployRow
  assert.equal(cd.kind, 'library_update', 'the deploy row matches its job')
  // the release comes from the record handed in, never from a literal
  const own = world({ changelog: LOG })
  const oj = await begin(own)
  assert.equal(own.deploys.get(oj.deploy_id as string)?.library_version, '3')
})

test('7.27a: a stale re-make resets the release to the one it is re-made against and the manifest to none, then stores the new manifest with the new artefact; a blocked re-make leaves no manifest behind', async () => {
  const w = world({ hash: ['h1', 'h2'], changelog: LOG })
  const job = await begin(w)
  const id = job.deploy_id as string
  w.deploys.set(id, { ...(w.deploys.get(id) as DeployRow), library_version: '3' })
  const updates: Partial<DeployRow>[] = []
  const was = w.io.deploys.update
  w.io.deploys.update = async (did, u, patch) => {
    updates.push(patch)
    return was(did, u, patch)
  }
  await ship({ jobId: job.id, userId: U, mode: 'activate' }, w.io)
  const reset = updates.find((p) => p.status === 'compiling')
  assert.equal(reset?.library_version, '3')
  assert.equal(reset?.variant_manifest, null, 'the old manifest leaves with the old artefact')
  assert.deepEqual(w.deploys.get(id)?.variant_manifest, PLACED)
  assert.equal(w.deploys.get(id)?.status, 'live')
  // blocked on the re-make: nothing stored, so no manifest
  let blocked = false
  const v = world({ hash: ['h1', 'h2'], changelog: LOG })
  v.io.gscan = async () => (blocked ? verdict([finding('error')]) : verdict())
  const vj = await begin(v)
  blocked = true
  await ship({ jobId: vj.id, userId: U, mode: 'activate' }, v.io)
  assert.equal(v.deploys.get(vj.deploy_id as string)?.variant_manifest, null)
})

test('7.27a: a release landed since the checks that touches the site — Ship it\'s stale re-make sends nothing, the job fails `library_update` with its sentence and the deploy fails; the control: a release touching nothing on the site, an artefact built from the current release, and a first deploy to the site each ship as before', async () => {
  // the checks were built from release 1; Three Up is on the live site; release 2 improved it
  const touching = world({ hash: ['h1', 'h2'], changelog: LOG })
  const job = await begin(touching)
  const id = job.deploy_id as string
  touching.deploys.set(id, { ...(touching.deploys.get(id) as DeployRow), library_version: '1' })
  accepted(touching, '1', [{ sectionId: 'grid0001', designId: 'a17/1', template: 'index.hbs' }])
  const before = touching.events.length
  await ship({ jobId: job.id, userId: U, mode: 'activate' }, touching.io)
  const j = touching.jobs.get(job.id) as JobRow
  assert.equal(j.stage, 'failed')
  assert.deepEqual(j.error, { code: 'library_update', message: DEPLOY_WORDS.libraryMoved })
  assert.equal(touching.deploys.get(id)?.status, 'failed')
  assert.equal(touching.calls.length, 0, 'nothing uploaded')
  assert.deepEqual(touching.events.slice(before).filter((e) => e.startsWith('stage:') || e === 'compile'), ['stage:failed'], 'nothing re-made, no stage entered at Ship it')
  assert.equal(stepOf(j.stage, j.stage_timings), 'check', 'the checks run again from Pre-flight')
  // a null manifest (a pre-7.27a baseline) counts as every design, and a null release as release 1
  const unknown = world({ hash: ['h1', 'h2'], changelog: LOG })
  const uj = await begin(unknown)
  unknown.deploys.set(uj.deploy_id as string, { ...(unknown.deploys.get(uj.deploy_id as string) as DeployRow), library_version: null })
  accepted(unknown, null, null)
  await ship({ jobId: uj.id, userId: U, mode: 'activate' }, unknown.io)
  assert.equal(unknown.jobs.get(uj.id)?.error?.code, 'library_update')
  // the Style Pack (the review): a release since the checks naming the project's preset (the read's `preset`, Paper) touches it,
  // whatever designs the site carries; the control, one naming another preset, ships
  const packLog = (preset: string): Changelog => ({ releases: [LOG.releases[0]!, { version: 2, date: '2026-12-01', entries: [{ kind: 'Style Pack', ids: [preset], prose: 'A preset fixed.' }], digests: {} }] })
  for (const [preset, want] of [['paper', 'failed'], ['ink', 'done']] as const) {
    const pw = world({ hash: ['h1', 'h2'], changelog: packLog(preset) })
    const pj = await begin(pw)
    pw.deploys.set(pj.deploy_id as string, { ...(pw.deploys.get(pj.deploy_id as string) as DeployRow), library_version: '1' })
    accepted(pw, '1', [{ sectionId: 'news0001', designId: 'a22/1', template: 'index.hbs' }])
    await ship({ jobId: pj.id, userId: U, mode: 'activate' }, pw.io)
    assert.equal(pw.jobs.get(pj.id)?.stage, want, `a Style Pack entry on ${preset}, the project's preset being paper`)
    if (want === 'failed') assert.equal(pw.jobs.get(pj.id)?.error?.code, 'library_update')
  }
  // the controls — each ships
  const elsewhere = world({ hash: ['h1', 'h2'], changelog: LOG })
  const ej = await begin(elsewhere)
  elsewhere.deploys.set(ej.deploy_id as string, { ...(elsewhere.deploys.get(ej.deploy_id as string) as DeployRow), library_version: '2' })
  accepted(elsewhere, '2', [{ sectionId: 'grid0001', designId: 'a17/1', template: 'index.hbs' }])
  await ship({ jobId: ej.id, userId: U, mode: 'activate' }, elsewhere.io)
  assert.equal(elsewhere.jobs.get(ej.id)?.stage, 'done', 'release 3 is a new design elsewhere: nothing to consent to')
  assert.equal(elsewhere.deploys.get(ej.deploy_id as string)?.library_version, '3', 're-made against release 3, and recorded')
  const current = world({ hash: ['h1', 'h2'], changelog: LOG })
  const cj = await begin(current)
  accepted(current, '1', null)
  await ship({ jobId: cj.id, userId: U, mode: 'activate' }, current.io)
  assert.equal(current.jobs.get(cj.id)?.stage, 'done', 'built from the current release: the customer consented to all of it')
  const first = world({ hash: ['h1', 'h2'], changelog: LOG })
  const fj = await begin(first)
  first.deploys.set(fj.deploy_id as string, { ...(first.deploys.get(fj.deploy_id as string) as DeployRow), library_version: '1' })
  await ship({ jobId: fj.id, userId: U, mode: 'activate' }, first.io)
  assert.equal(first.jobs.get(fj.id)?.stage, 'done', 'no baseline: nothing live to change')
  // and not stale: never asked, whatever the release
  const fresh = world({ hash: ['h1', 'h1'], changelog: LOG })
  const nj = await begin(fresh)
  fresh.deploys.set(nj.deploy_id as string, { ...(fresh.deploys.get(nj.deploy_id as string) as DeployRow), library_version: '1' })
  accepted(fresh, '1', null)
  await ship({ jobId: nj.id, userId: U, mode: 'activate' }, fresh.io)
  assert.equal(fresh.jobs.get(nj.id)?.stage, 'done', 'the same artefact the customer checked ships')
})

// ── Story 7.27c — the fingerprint every artefact records, and a compatibility redeploy's job and re-make (FR-C5) ─────────────────

/** a synthetic record: release 2 is one compatibility fix on Three Up, release 3 (in `MOVED_LOG`) a design update on it */
const FIX_LOG: Changelog = { releases: [LOG.releases[0]!, { version: 2, date: '2026-12-01', entries: [{ kind: 'compatibility fix', ids: ['a17/1'], prose: 'Photos line up again.' }], digests: {} }] }
const MOVED_LOG: Changelog = { releases: [...FIX_LOG.releases, { version: 3, date: '2026-12-02', entries: [{ kind: 'design update', ids: ['a17/1'], prose: 'Cards even.' }], digests: {} }] }
/** the drift baseline: a deploy Ghost took at release 1 carrying Three Up, its fingerprint `edits` */
const shippedAt1 = (w: ReturnType<typeof world>, edits: string | null) => {
  accepted(w, '1', [{ sectionId: 'grid0001', designId: 'a17/1', template: 'index.hbs' }])
  const b = '00000000-0000-4000-8000-00000000b0b0'
  w.deploys.set(b, { ...(w.deploys.get(b) as DeployRow), edits_sha256: edits })
}
/** a compatibility redeploy's checks: the job started as `compat_redeploy` (the route's `compatOn` held) and checked */
const beginCompat = async (w: ReturnType<typeof world>) => {
  const job = await start({ projectId: P, siteId: S, userId: U, kind: 'compat_redeploy' }, w.io)
  await preflight({ jobId: job.id, userId: U }, w.io)
  return w.jobs.get(job.id) as JobRow
}

test('7.27c: every artefact records the fingerprint of what the customer edits — `editsHash` over the read\'s `edits`, written with the artefact; a stale re-make clears it at its reset and writes the new one with the new artefact', async () => {
  const w = world({ hash: ['h1', 'h2'] })
  const job = await begin(w)
  const id = job.deploy_id as string
  assert.equal(w.deploys.get(id)?.edits_sha256, await editsHash(EDITS))
  // the re-make reads an edited project: its reset clears the fingerprint, and the stored artefact carries the new one
  const edited = { ...EDITS, project: { ...EDITS.project, name: 'Notes, edited' } }
  const read = w.baseRead
  w.io.read = async () => ({ ...read(), edits: edited })
  const updates: Partial<DeployRow>[] = []
  const was = w.io.deploys.update
  w.io.deploys.update = async (did, u, patch) => {
    updates.push(patch)
    return was(did, u, patch)
  }
  await ship({ jobId: job.id, userId: U, mode: 'activate' }, w.io)
  assert.equal(updates.find((p) => p.status === 'compiling')?.edits_sha256, null, 'cleared with the rest at the reset')
  assert.equal(w.deploys.get(id)?.edits_sha256, await editsHash(edited))
  assert.notEqual(await editsHash(edited), await editsHash(EDITS), 'the control: an edit moves it')
  // a blocked Pre-flight stores no artefact, so no fingerprint
  const blocked = world({ gscan: verdict([finding('error')]) })
  const bj = await begin(blocked)
  assert.equal(blocked.deploys.get(bj.deploy_id as string)?.edits_sha256, null)
})

test('7.27c: a compatibility redeploy\'s job and its deploy row are `compat_redeploy` — the row copies the job\'s kind at its insert — and an unchanged artefact ships as one, its own fingerprint still the baseline\'s', async () => {
  const w = world({ changelog: FIX_LOG })
  shippedAt1(w, await editsHash(EDITS))
  const job = await beginCompat(w)
  assert.equal(job.kind, 'compat_redeploy')
  assert.equal(w.deploys.get(job.deploy_id as string)?.kind, 'compat_redeploy')
  await ship({ jobId: job.id, userId: U, mode: 'activate' }, w.io)
  assert.equal(w.jobs.get(job.id)?.stage, 'done')
  assert.equal(w.deploys.get(job.deploy_id as string)?.kind, 'compat_redeploy', 'recorded, so it cannot be conflated with a library update after the fact')
  assert.equal(w.calls.filter((c) => c.item === 'theme_upload').length, 1)
})

test('7.27c: Ship it\'s stale re-make of a compatibility redeploy asks `compatOn` again — the project edited since the checks is no longer only the fix: the deploy fails `compat_changed` with its sentence and nothing is uploaded', async () => {
  const w = world({ hash: ['h1', 'h2'], changelog: FIX_LOG })
  shippedAt1(w, await editsHash(EDITS))
  const job = await beginCompat(w)
  const read = w.baseRead
  w.io.read = async () => ({ ...read(), edits: { ...EDITS, templates: [{ template_key: 'home', doc: { edited: true } }] } })
  const before = w.events.length
  await ship({ jobId: job.id, userId: U, mode: 'activate' }, w.io)
  const j = w.jobs.get(job.id) as JobRow
  assert.equal(j.stage, 'failed')
  assert.deepEqual(j.error, { code: 'compat_changed', message: DEPLOY_WORDS.compatChanged })
  assert.equal(w.deploys.get(job.deploy_id as string)?.status, 'failed')
  assert.equal(w.calls.length, 0, 'nothing uploaded')
  assert.deepEqual(w.events.slice(before).filter((e) => e.startsWith('stage:') || e === 'compile'), ['stage:failed'], 'nothing re-made, no stage entered at Ship it')
  assert.equal(stepOf(j.stage, j.stage_timings), 'check', 'the checks run again, where it is the ordinary deploy')
  // the control: the same re-make of an ordinary job ships — the re-ask is the compatibility redeploy's alone
  const o = world({ hash: ['h1', 'h2'], changelog: FIX_LOG })
  shippedAt1(o, await editsHash(EDITS))
  const oj = await begin(o)
  o.io.read = async () => ({ ...o.baseRead(), edits: { ...EDITS, templates: [{ template_key: 'home', doc: { edited: true } }] } })
  await ship({ jobId: oj.id, userId: U, mode: 'activate' }, o.io)
  assert.equal(o.jobs.get(oj.id)?.stage, 'done')
})

test('7.27c (the review): EVERY Ship it of a compatibility redeploy is asked again, not only a stale one — an edit synced between the route\'s verdict and Pre-flight\'s read is in the artefact while its hash is unmoved, and a Roll back since moves the baseline: each fails `compat_changed`, nothing uploaded', async () => {
  const edited = { ...EDITS, templates: [{ template_key: 'home', doc: { edited: true } }] }
  // the edit lands before Pre-flight reads: the artefact carries it, and Ship it finds nothing stale
  const w = world({ changelog: FIX_LOG })
  shippedAt1(w, await editsHash(EDITS))
  const read = w.baseRead
  w.io.read = async () => ({ ...read(), edits: edited })
  const job = await beginCompat(w)
  assert.equal(w.deploys.get(job.deploy_id as string)?.edits_sha256, await editsHash(edited), 'the artefact carries the edit')
  await ship({ jobId: job.id, userId: U, mode: 'activate' }, w.io)
  assert.deepEqual(w.jobs.get(job.id)?.error, { code: 'compat_changed', message: DEPLOY_WORDS.compatChanged })
  assert.equal(w.deploys.get(job.deploy_id as string)?.status, 'failed')
  assert.equal(w.calls.length, 0, 'nothing uploaded')
  // a Roll back since the checks: the baseline is now an upload with another fingerprint
  const r = world({ changelog: FIX_LOG })
  shippedAt1(r, await editsHash(EDITS))
  const rj = await beginCompat(r)
  const b = '00000000-0000-4000-8000-00000000b0b0'
  r.deploys.set(b, { ...(r.deploys.get(b) as DeployRow), edits_sha256: 'an-older-fingerprint' })
  await ship({ jobId: rj.id, userId: U, mode: 'activate' }, r.io)
  assert.equal(r.jobs.get(rj.id)?.error?.code, 'compat_changed')
  assert.equal(r.calls.length, 0)
})

test('7.27c (the review): a stale re-make of a compatibility redeploy is judged again by the re-made artefact\'s own fingerprint — an edit synced after Ship it\'s re-ask and before the re-make\'s read fails `compat_changed`, nothing uploaded', async () => {
  const w = world({ hash: ['h1', 'h2'], changelog: FIX_LOG })
  shippedAt1(w, await editsHash(EDITS))
  const job = await beginCompat(w)
  const read = w.baseRead
  let reads = 0
  // Ship it's own read sees the project unedited (the re-ask holds); the re-make's read, a moment later, sees the edit
  w.io.read = async () => (reads++ === 0 ? read() : { ...read(), edits: { ...EDITS, templates: [{ template_key: 'home', doc: { edited: true } }] } })
  await ship({ jobId: job.id, userId: U, mode: 'activate' }, w.io)
  assert.ok(reads >= 2, 're-made')
  assert.deepEqual(w.jobs.get(job.id)?.error, { code: 'compat_changed', message: DEPLOY_WORDS.compatChanged })
  assert.equal(w.deploys.get(job.deploy_id as string)?.status, 'failed')
  assert.equal(w.calls.length, 0, 'nothing uploaded')
})

test('7.27c: an app release alone between the checks and Ship it (stale, the rows equal, still only the fix) re-makes and ships as `compat_redeploy`; a release that is no fix landing first is 7.27a\'s `library_update`, asked before the compat re-ask', async () => {
  const w = world({ hash: ['h1', 'h2'], changelog: FIX_LOG })
  shippedAt1(w, await editsHash(EDITS))
  const job = await beginCompat(w)
  await ship({ jobId: job.id, userId: U, mode: 'activate' }, w.io)
  assert.equal(w.jobs.get(job.id)?.stage, 'done')
  assert.equal(w.deploys.get(job.deploy_id as string)?.kind, 'compat_redeploy')
  assert.ok(w.events.filter((e) => e === 'compile').length === 2, 're-made')
  // a design update since the checks: `libraryMoved` runs first, for every job
  const m = world({ hash: ['h1', 'h2'], changelog: FIX_LOG })
  shippedAt1(m, await editsHash(EDITS))
  const mj = await beginCompat(m)
  m.io.changelog = MOVED_LOG
  await ship({ jobId: mj.id, userId: U, mode: 'activate' }, m.io)
  assert.equal(m.jobs.get(mj.id)?.error?.code, 'library_update')
  assert.equal(m.calls.length, 0)
  // a baseline from before 7.27c (no fingerprint) is never equal: a stale compat re-make is refused, the safe side
  const old = world({ hash: ['h1', 'h2'], changelog: FIX_LOG })
  shippedAt1(old, null)
  const oj = await beginCompat(old)
  await ship({ jobId: oj.id, userId: U, mode: 'activate' }, old.io)
  assert.equal(old.jobs.get(oj.id)?.error?.code, 'compat_changed')
})

test('7.27c (the matrix\'s "Holder\'s job resting elsewhere"): a compatibility redeploy\'s Run checks from a tab without the lock ABANDONS the holder\'s check resting at awaiting_ship for the same project × site, as any new Run checks does — its deploy row and object gone, its job cancelled — and the new job is `compat_redeploy`', async () => {
  const w = world()
  const resting = await begin(w)
  const restingDeploy = resting.deploy_id as string
  const restingObject = w.deploys.get(restingDeploy)?.artifact_path as string
  assert.equal(resting.stage, 'awaiting_ship')
  assert.equal(resting.kind, 'normal')
  assert.ok(w.bucket.has(restingObject), 'the control: the holder\'s checked artefact is stored')
  const compat = await start({ projectId: P, siteId: S, userId: U, kind: 'compat_redeploy' }, w.io)
  assert.equal(w.jobs.get(resting.id)?.stage, 'cancelled', 'the holder\'s resting check is ended — its wizard reads it ended')
  assert.equal(w.deploys.has(restingDeploy), false, 'its deploy row gone')
  assert.equal(w.bucket.has(restingObject), false, 'its object gone')
  assert.equal(compat.kind, 'compat_redeploy')
  assert.equal(w.jobs.get(compat.id)?.kind, 'compat_redeploy')
  await preflight({ jobId: compat.id, userId: U }, w.io)
  assert.equal(w.deploys.get(w.jobs.get(compat.id)?.deploy_id as string)?.kind, 'compat_redeploy', 'and its own deploy row copies the kind')
})

test('7.27c (the matrix\'s "Drift / budget / limit"): a `compat_redeploy` job is gated as any other — a found drift (D3a) rests it at awaiting_ship with nothing uploaded unless `overwrite`, and FR-J11\'s per-site limit refuses its Ship it with the same envelope as a normal job\'s', async () => {
  // D3a: shipped once (the baseline), then the live theme hand-edited in Ghost; the compatibility redeploy's checks find it
  const edited = { ...SHIPPED, 'README.md': '# Edited in Ghost\n' }
  const { w, state } = project({ live: [liveOf(edited)] })
  await shipOnce(w)
  state.bound = 'inflozo-notes'
  // the review: every compat Ship it is asked again, so the rule must hold here — the baseline recorded at release 1 carrying Three
  // Up, its fingerprint as shipped, and release 2 one compatibility fix on it
  w.io.changelog = FIX_LOG
  for (const [id, d] of w.deploys) if (d.status === 'live') w.deploys.set(id, { ...d, library_version: '1', variant_manifest: [{ sectionId: 'grid0001', designId: 'a17/1', template: 'index.hbs' }] })
  const job = await start({ projectId: P, siteId: S, userId: U, kind: 'compat_redeploy' }, w.io)
  await preflight({ jobId: job.id, userId: U }, w.io)
  assert.equal(driftOf(w.jobs.get(job.id) as JobRow)?.kind, 'found')
  const uploads = () => w.calls.filter((c) => c.item === 'theme_upload').length
  const before = uploads()
  await ship({ jobId: job.id, userId: U, mode: 'activate' }, w.io)
  assert.equal(w.jobs.get(job.id)?.stage, 'awaiting_ship', 'rests on D3a: the exemption skips no drift check')
  assert.equal(uploads(), before, 'nothing uploaded without the customer\'s word')
  await ship({ jobId: job.id, userId: U, mode: 'activate', overwrite: true }, w.io)
  assert.equal(w.jobs.get(job.id)?.stage, 'done', 'Overwrite and ship anyway ships it')
  assert.equal(uploads(), before + 1)
  assert.equal(w.deploys.get(w.jobs.get(job.id)?.deploy_id as string)?.kind, 'compat_redeploy')
  // FR-J11: the route asks `siteLimit` of the job's site before it hands Ship it on, whatever the job's kind — the same refusal
  const route = readFileSync('app/(app)/app/(authed)/projects/[id]/deploy/route.ts', 'utf8')
  const shipArm = route.slice(route.indexOf("if (act === 'ship') {"), route.indexOf('after(() => ship(', route.indexOf("if (act === 'ship') {")))
  assert.match(shipArm, /await siteLimit\(\{ siteId: row\.site_id, userId: user\.id \}, DEPLOY_IO\)/)
  assert.doesNotMatch(shipArm, /compat|row\.kind/, 'no kind is exempt from the limit')
  const resting = await start({ projectId: P, siteId: S, userId: U, kind: 'compat_redeploy' }, w.io)
  const full = counts({ accepted: times(10, 48) })
  const compatRefused = await siteLimit({ siteId: resting.site_id as string, userId: resting.user_id }, full.io)
  const normal = await start({ projectId: P, siteId: S, userId: U }, w.io)
  assert.deepEqual(compatRefused, { code: 'deploy_rate_limited', message: DEPLOY_WORDS.siteLimit('ghost6.inflozo.com', 12) })
  assert.deepEqual(compatRefused, await siteLimit({ siteId: normal.site_id as string, userId: normal.user_id }, full.io), 'exactly as a normal job\'s')
  // R-295's compile budget at Run checks is held by the route's own order (`deploy.test.ts`, 7.27c's route test): the compat arm's
  // verdict comes BEFORE `compileBudget`, which then refuses a compatibility redeploy's Run checks as any other — no kind skips it
})

// ── Story 7.29 — the theme-size budget in Pre-flight and the export: the guard before any download, and the zip weighed ──────

/** the guard's verdict, as `readPictures` hands it: the pictures' stored bytes over the zip's budget */
const OVER = { over: 'zip', size: 46 * 1024 * 1024, limit: THEME_BUDGET.zip, top: [{ kind: 'image', bytes: 46 * 1024 * 1024, name: 'Huge logo', file: 'home.hbs' }] } as const
/** a compiled theme with one picture past the one-file budget — its size read off `length`, never allocated */
const HUGE = { 'package.json': '{}\n', 'index.hbs': 'x', 'assets/images/0123456789abcdef.webp': { length: THEME_BUDGET.entry + 1 } as unknown as Uint8Array }
const HUGE_RECORD: CompiledTheme['pictures'] = { pic: { name: 'Huge logo', files: ['assets/images/0123456789abcdef.webp'], bytes: THEME_BUDGET.entry + 1, templates: ['home.hbs'] } }

test('7.29 the guard: pictures whose stored bytes are over the budget block Pre-flight before any compile — the deploy row failed with the quality verdict alone, the job failed on the same finding, nothing stored', async () => {
  const w = world({ read: () => ({ ...w.baseRead(), tooBig: OVER }) })
  const job = await begin(w)
  assert.equal(job.stage, 'failed')
  assert.deepEqual(job.error, budgetFinding(OVER))
  assert.equal(job.error?.code, 'theme-too-big')
  assert.ok(!w.events.includes('compile'), 'nothing compiled')
  const d = w.deploys.get(job.deploy_id as string) as DeployRow
  assert.equal(d.status, 'failed')
  assert.deepEqual(d.quality, { blocked: true, errors: [budgetFinding(OVER)], warnings: [] })
  assert.equal(d.gscan, null, 'no checker ran')
  assert.equal(w.bucket.size, 0, 'nothing stored')
  assert.equal(w.calls.length, 0, 'nothing sent')
  // the control: the same project under the budget compiles and rests at awaiting_ship
  assert.equal((await begin(world({}))).stage, 'awaiting_ship')
})

test('7.29 the zip weighed: a compiled theme over the budget joins its finding to the quality verdict\'s errors, so the existing blocked branch fails it — both verdicts kept, nothing stored, nothing uploaded', async () => {
  const w = world({ files: HUGE, pictures: HUGE_RECORD, quality: quality([], [finding('warning')]) })
  const job = await begin(w)
  assert.equal(job.stage, 'failed')
  assert.equal(job.error?.code, 'theme-too-big')
  assert.equal(job.error?.message, DEPLOY_WORDS.overEntry('Huge logo', '230.0 MB', '230.0 MB'))
  const d = w.deploys.get(job.deploy_id as string) as DeployRow
  assert.equal(d.quality?.blocked, true)
  assert.equal(d.quality?.errors[0]?.code, 'theme-too-big')
  assert.equal(d.quality?.warnings.length, 1, 'the warnings kept')
  assert.ok(d.gscan !== null, 'gscan ran and is kept')
  assert.equal(d.artifact_path, null)
  assert.equal(w.bucket.size, 0, 'nothing stored')
  assert.equal(w.calls.length, 0, 'nothing uploaded')
})

test('7.29 the export: the guard and the zip weighed each fail the export on the same finding — no export.zip stored, no row, nothing frozen', async () => {
  const guarded = world({ files: EMITTED, settings: STORED(), read: () => ({ ...guarded.baseRead(), tooBig: OVER }) })
  const a = await exporting(guarded)
  assert.equal(a.stage, 'failed')
  assert.deepEqual(a.error, budgetFinding(OVER))
  assert.ok(!guarded.events.includes('compile'))
  // (the Review) beside a gscan error the export still says the budget's finding — it is weighed before the checkers run
  const weighed = world({ files: HUGE, pictures: HUGE_RECORD, settings: STORED(), gscanBy: { 5: verdict([finding('error', 'GS005-TPL-ERR')], []), 6: verdict([finding('error', 'GS005-TPL-ERR')], []) } })
  const b = await exporting(weighed)
  assert.equal(b.stage, 'failed')
  assert.equal(b.error?.code, 'theme-too-big')
  assert.ok(!weighed.events.some((e) => e.startsWith('gscan:')), 'no checker ran on a theme over the budget')
  for (const w of [guarded, weighed]) {
    assert.equal(w.bucket.size, 0, 'no export.zip')
    assert.deepEqual(w.exported, [], 'no exports row')
    assert.ok(!w.events.some((e) => e.startsWith('freeze:')), 'nothing frozen')
  }
})

test('7.29 (the Review) the pictures are downloaded only when a compile follows: once, just before Pre-flight\'s compile; never by a non-stale Ship it, by Re-activate or by the guard; once before the export\'s compile', async () => {
  const w = world({})
  const job = await begin(w)
  assert.deepEqual(w.events.filter((e) => e === 'pictures' || e === 'compile'), ['pictures', 'compile'], 'downloaded, then compiled')
  const before = w.events.length
  await ship({ jobId: job.id, userId: U, mode: 'upload' }, w.io)
  assert.equal(w.deploys.get(job.deploy_id as string)?.status, 'uploaded')
  await activate({ jobId: job.id, userId: U }, w.io)
  assert.equal(w.deploys.get(job.deploy_id as string)?.status, 'live')
  assert.ok(w.events.slice(before).includes('compile') === false && !w.events.slice(before).includes('pictures'), 'a non-stale Ship it and Re-activate read the project and download nothing')
  // the guard: over the budget, nothing is downloaded and nothing compiles
  const guarded = world({ read: () => ({ ...guarded.baseRead(), tooBig: OVER }) })
  await begin(guarded)
  assert.ok(!guarded.events.includes('pictures') && !guarded.events.includes('compile'))
  // the export: downloaded once, before its compile
  const exported = world({ files: EMITTED, settings: STORED() })
  assert.equal((await exporting(exported)).stage, 'done')
  assert.deepEqual(exported.events.filter((e) => e === 'pictures' || e === 'compile'), ['pictures', 'compile'])
})

test('7.29 (the Review) a picture that cannot be downloaded fails the run as infrastructure after one retry, before any compile — nothing stored', async () => {
  let tries = 0
  const w = world({ read: () => ({ ...w.baseRead(), loadPictures: async () => { tries++; throw Object.assign(new Error('deploy: picture p could not be read'), { infra: true }) } }) })
  const job = await begin(w)
  assert.equal(job.stage, 'failed')
  assert.equal(tries, 2, 'retried once (AD-20)')
  assert.ok(!w.events.includes('compile'), 'nothing compiled')
  assert.equal(w.bucket.size, 0, 'nothing stored')
  // the control: the same project whose pictures download compiles
  assert.equal((await begin(world({}))).stage, 'awaiting_ship')
})

// ── Story 8.4 — a page that names an image deleted from the library ────────────────────────────────────────────────────

const GONE = [{ id: '6f1c2b0a-0000-4000-8000-00000000d001', file: 'home.hbs' }]

test('8.4 a page that names a deleted image blocks Pre-flight before any download or compile — the deploy row failed with the quality verdict alone, the job on `image-deleted`, nothing stored or sent; it is said before the budget', async () => {
  const w = world({ read: () => ({ ...w.baseRead(), missing: GONE }) })
  const job = await begin(w)
  assert.equal(job.stage, 'failed')
  assert.deepEqual(job.error, imageGoneFinding(GONE))
  assert.equal(job.error?.code, 'image-deleted')
  assert.ok(!w.events.includes('pictures') && !w.events.includes('compile'), 'nothing downloaded, nothing compiled')
  const d = w.deploys.get(job.deploy_id as string) as DeployRow
  assert.equal(d.status, 'failed')
  assert.deepEqual(d.quality, { blocked: true, errors: [imageGoneFinding(GONE)], warnings: [] })
  assert.equal(w.bucket.size, 0, 'nothing stored')
  assert.equal(w.calls.length, 0, 'nothing sent')
  const both = world({ read: () => ({ ...both.baseRead(), missing: GONE, tooBig: OVER }) })
  assert.equal((await begin(both)).error?.code, 'image-deleted', 'the deleted image first: it is the one to fix')
  // the control: an image that still exists (nothing missing) compiles and rests at awaiting_ship
  assert.equal((await begin(world({}))).stage, 'awaiting_ship')
})

test('8.4 deleted after a clean Pre-flight: Ship it\'s stale re-make blocks on it before any download — nothing uploaded; and the export does the same', async () => {
  let gone = false
  const w = world({ hash: ['h1', 'h2', 'h2'], read: () => ({ ...w.baseRead(), missing: gone ? GONE : [] }) })
  const job = await begin(w)
  assert.equal(job.stage, 'awaiting_ship', 'the control: clean before the delete')
  gone = true
  const before = w.events.length
  await ship({ jobId: job.id, userId: U, mode: 'activate' }, w.io)
  const after = w.jobs.get(job.id)
  assert.equal(after?.stage, 'failed')
  assert.equal(after?.error?.code, 'image-deleted')
  assert.ok(!w.events.slice(before).includes('pictures') && !w.events.slice(before).includes('compile'), 'the re-make downloads and compiles nothing')
  assert.equal(w.calls.length, 0, 'nothing uploaded')
  const e = world({ files: EMITTED, settings: STORED(), read: () => ({ ...e.baseRead(), missing: GONE }) })
  const exported = await exporting(e)
  assert.equal(exported.stage, 'failed')
  assert.deepEqual(exported.error, imageGoneFinding(GONE))
  assert.ok(!e.events.includes('pictures') && !e.events.includes('compile'))
  assert.equal(e.bucket.size, 0, 'no export.zip')
  assert.deepEqual(e.exported, [], 'no exports row')
})

// ── Story 7.30 — FR-I6's template checklist at the stored artefact, and DW-423's names at the upload Ghost accepts ──

/** a theme with three custom templates: two no route names, one the routing shows at an address */
const CUSTOM = { 'package.json': '{}\n', 'index.hbs': 'x', 'custom-long-read.hbs': 'x', 'custom-landing.hbs': 'x', 'custom-archive.hbs': 'x' }
const routedWorld = (over: Parameters<typeof world>[0] = {}) => {
  const w: ReturnType<typeof world> = world({ files: CUSTOM, read: () => ({ ...w.baseRead(), input: { ...w.baseRead().input, routed: ['custom-archive.hbs'] } }), ...over })
  return w
}
const rowsOf = (w: ReturnType<typeof world>, deployId: string | null) => (w.checklists.get(deployId as string) ?? []).map((r) => `${r.filename}:${r.marked_done_at === null ? 'open' : 'ticked'}`)

test('7.30 Pre-flight records every custom template the theme ships and writes one unticked row for each no route names (R-312); the routed one has none; no deployed name before Ghost accepts', async () => {
  const w = routedWorld()
  const job = await begin(w)
  assert.equal(job.stage, 'awaiting_ship')
  assert.deepEqual(w.deploys.get(job.deploy_id as string)?.emitted_custom_templates, ['custom-long-read.hbs', 'custom-landing.hbs', 'custom-archive.hbs'], 'in the compile\'s order, the routed one included')
  assert.deepEqual(rowsOf(w, job.deploy_id), ['custom-long-read.hbs:open', 'custom-landing.hbs:open'])
  assert.equal(w.names.size, 0, 'Pre-flight writes no deployed name')
  // the controls: a theme with no custom template, and one whose only custom file is routed, write no row and record what they ship
  const none = world({})
  const bare = await begin(none)
  assert.deepEqual(none.deploys.get(bare.deploy_id as string)?.emitted_custom_templates, [])
  assert.deepEqual(rowsOf(none, bare.deploy_id), [])
  const only: ReturnType<typeof world> = world({ files: { 'index.hbs': 'x', 'custom-archive.hbs': 'x' }, read: () => ({ ...only.baseRead(), input: { ...only.baseRead().input, routed: ['custom-archive.hbs'] } }) })
  const routed = await begin(only)
  assert.deepEqual(only.deploys.get(routed.deploy_id as string)?.emitted_custom_templates, ['custom-archive.hbs'])
  assert.deepEqual(rowsOf(only, routed.deploy_id), [])
})

test('7.30 a gate-blocked Pre-flight writes neither the emitted list nor a row; the export writes no checklist (no site)', async () => {
  const blocked = routedWorld({ gscan: verdict([finding('error')]) })
  const job = await begin(blocked)
  assert.equal(job.stage, 'failed')
  assert.deepEqual(blocked.deploys.get(job.deploy_id as string)?.emitted_custom_templates, [])
  assert.ok(!blocked.events.some((e) => e.startsWith('checklist:')))
  const exported = routedWorld()
  assert.equal((await exporting(exported)).stage, 'done')
  assert.ok(!exported.events.some((e) => e.startsWith('checklist:') || e.startsWith('names:')), 'an export writes no row and no name')
})

test('7.30 Ship it: the emitted files join deployed_template_names at the upload Ghost accepts — after the freeze, before the activation (DW-423); the Live ending\'s view carries the checklist', async () => {
  const w = routedWorld()
  const job = await begin(w)
  await ship({ jobId: job.id, userId: U, mode: 'activate' }, w.io)
  assert.equal(w.jobs.get(job.id)?.stage, 'done')
  const at = (e: string) => w.events.indexOf(e)
  const named = 'names:custom-long-read.hbs,custom-landing.hbs,custom-archive.hbs'
  assert.ok(at('call:theme_upload') < at('freeze:') && at('freeze:') < at(named) && at(named) < at('call:theme_activate'), w.events.join(' '))
  assert.deepEqual([...w.names], ['custom-long-read.hbs', 'custom-landing.hbs', 'custom-archive.hbs'])
  const seen = await view({ jobId: job.id, userId: U }, w.io)
  assert.deepEqual(seen?.binding, {
    deployId: job.deploy_id,
    rows: [{ file: 'custom-long-read.hbs', label: 'Long Read', done: false }, { file: 'custom-landing.hbs', label: 'Landing', done: false }],
    offered: ['Default', 'Archive', 'Landing', 'Long Read'],
  })
  // a refused upload names nothing
  const refused = routedWorld({ upload: [bad(422, { errors: [{ message: 'nope' }] })] })
  const r = await begin(refused)
  await ship({ jobId: r.id, userId: U, mode: 'activate' }, refused.io)
  assert.equal(refused.names.size, 0)
})

test('7.30 Deploy only: the names are written (Ghost accepted the files) but the view draws no checklist until Re-activate makes it live — D2f offers no card', async () => {
  const w = routedWorld()
  const job = await begin(w)
  await ship({ jobId: job.id, userId: U, mode: 'upload' }, w.io)
  assert.equal(w.deploys.get(job.deploy_id as string)?.status, 'uploaded')
  assert.equal(w.names.size, 3)
  assert.deepEqual(rowsOf(w, job.deploy_id), ['custom-long-read.hbs:open', 'custom-landing.hbs:open'], 'the rows wait')
  assert.equal((await view({ jobId: job.id, userId: U }, w.io))?.binding, null)
  await activate({ jobId: job.id, userId: U }, w.io)
  assert.equal((await view({ jobId: job.id, userId: U }, w.io))?.binding?.rows.length, 2)
  // the control: a live deploy with no row hands the Live ending nothing
  const none = world({})
  const j = await begin(none)
  await ship({ jobId: j.id, userId: U, mode: 'activate' }, none.io)
  assert.equal((await view({ jobId: j.id, userId: U }, none.io))?.binding, null)
})

test('7.30 a tick carries to the next deploy of the same file (R-313), a new template arrives unticked beside it, and a stale re-make replaces the rows with what it now ships', async () => {
  const files: Record<string, string> = { ...CUSTOM }
  const w = routedWorld({ files, hash: ['h1', 'h1', 'h2', 'h3', 'h3'] })
  const v1 = await begin(w)
  await ship({ jobId: v1.id, userId: U, mode: 'activate' }, w.io)
  // the user ticks Long Read on v1 (markBinding's write)
  w.checklists.set(v1.deploy_id as string, (w.checklists.get(v1.deploy_id as string) ?? []).map((r) => (r.filename === 'custom-long-read.hbs' ? { ...r, marked_done_at: '2026-12-01T10:00:00.000Z' } : r)))
  files['custom-gallery.hbs'] = 'x'
  const v2 = await begin(w)
  assert.deepEqual(rowsOf(w, v2.deploy_id), ['custom-long-read.hbs:ticked', 'custom-landing.hbs:open', 'custom-gallery.hbs:open'])
  // stale at Ship it: Landing is no longer shipped, so the re-make leaves no row for it, and the carried tick stays
  delete files['custom-landing.hbs']
  await ship({ jobId: v2.id, userId: U, mode: 'activate' }, w.io)
  assert.equal(w.jobs.get(v2.id)?.stage, 'done')
  assert.deepEqual(rowsOf(w, v2.deploy_id), ['custom-long-read.hbs:ticked', 'custom-gallery.hbs:open'])
  assert.deepEqual(w.deploys.get(v2.deploy_id as string)?.emitted_custom_templates, ['custom-long-read.hbs', 'custom-archive.hbs', 'custom-gallery.hbs'])
})

test('7.30 a checklist write that fails twice is logged and the deploy goes on — stored, shipped, live — with no card; once, it is retried', async () => {
  const w = routedWorld({ checklist: [new Error('db'), new Error('db')] })
  const job = await begin(w)
  assert.equal(job.stage, 'awaiting_ship')
  await ship({ jobId: job.id, userId: U, mode: 'activate' }, w.io)
  assert.equal(w.deploys.get(job.deploy_id as string)?.status, 'live')
  assert.equal((await view({ jobId: job.id, userId: U }, w.io))?.binding, null)
  const once = routedWorld({ checklist: [new Error('db')] })
  const j = await begin(once)
  assert.deepEqual(rowsOf(once, j.deploy_id), ['custom-long-read.hbs:open', 'custom-landing.hbs:open'])
  // the names failing twice: logged, the ship ends live all the same
  const names = routedWorld({ names: [new Error('db'), new Error('db')] })
  const n = await begin(names)
  await ship({ jobId: n.id, userId: U, mode: 'activate' }, names.io)
  assert.equal(names.jobs.get(n.id)?.stage, 'done')
  assert.equal(names.deploys.get(n.deploy_id as string)?.status, 'live')
})

// ── Story 7.31 — an ended deploy is told once, and a failure after the upload began is never "before anything reached your site" ──

const HOST = 'ghost6.inflozo.com'
const LOST = `We lost track of this deploy part-way, so your new theme may already be on ${HOST}. Check your site, and ship again if it isn't there.`
const dbDown = () => Object.assign(new Error('db'), { infra: true })
/** what was told: each notification's outcome, and each email's subject */
const toldOf = (w: ReturnType<typeof world>) => ({ rows: w.notices.map((n) => n.data.outcome), mails: w.mails.map((m) => m.subject) })
const NOTHING = { rows: [], mails: [] }
const FAILED = { rows: ['failed'], mails: [`Deploy failed on ${HOST}`] }
const PARTIAL = { rows: ['uploaded'], mails: [] }
const codeOf = (w: ReturnType<typeof world>, id: string) => (w.jobs.get(id)?.error as { code?: string } | null)?.code
const statusOf = (w: ReturnType<typeof world>, job: JobRow) => w.deploys.get(job.deploy_id as string)?.status
/** Pre-flight and one Ship it press */
async function shipped(w: ReturnType<typeof world>, mode: 'activate' | 'upload' = 'activate') {
  const job = await begin(w)
  await ship({ jobId: job.id, userId: U, mode }, w.io)
  return w.jobs.get(job.id) as JobRow
}
/** the job as a killed invocation leaves it: moving at `stage`, its deploy at `status`, and nobody touching it for `ms` */
async function killed(w: ReturnType<typeof world>, stage: JobRow['stage'], status: DeployRow['status'] = 'checking', ms = STALLED_MS + 60_000) {
  const job = await begin(w)
  w.jobs.set(job.id, { ...job, stage })
  const id = job.deploy_id as string
  w.deploys.set(id, { ...(w.deploys.get(id) as DeployRow), status })
  w.advance(ms)
  return w.jobs.get(job.id) as JobRow
}

test('7.31 key refused: ONE email in the window\'s own words — the site, the sentence, its fix, "hasn\'t changed" and the button to the site\'s keys — and one `failed` row linking there; both after the site\'s lock is left', async () => {
  const w = world({ upload: [bad(401, { errors: [{ type: 'UnauthorizedError' }] })] })
  const job = await shipped(w)
  assert.equal(codeOf(w, job.id), 'ghost_key_refused')
  assert.equal(statusOf(w, job), 'failed')
  assert.deepEqual(toldOf(w), FAILED)
  const mail = w.mails[0]!
  assert.equal(mail.to, U, 'the job\'s own user')
  for (const said of [DEPLOY_WORDS.keyRefused, DEPLOY_WORDS.keyRefusedBody, DEPLOY_MAIL.unchanged, `${DEPLOY_WORDS.reconnect}: https://app.inflozo.com/sites/keys?site=${S}`, DEPLOY_MAIL.only]) assert.ok(mail.text.includes(said), said)
  const row = w.notices[0]!
  assert.deepEqual({ ...row, data: undefined }, { user_id: U, kind: 'deploy', title: `Deploy failed on ${HOST}`, body: DEPLOY_WORDS.keyRefused, link: `/sites/keys?site=${S}`, data: undefined })
  assert.deepEqual(deployOutcomeData.parse(row.data), { event: 'deploy_outcome', outcome: 'failed', deploy_id: job.deploy_id, site_id: S, project_id: P, code: 'ghost_key_refused' })
  const left = w.events.indexOf(`lock:leave:${S}`)
  assert.ok(left >= 0 && left < w.events.indexOf('tell:row') && left < w.events.indexOf('tell:mail'), w.events.join(' '))
})

test('7.31 refused before the upload — the link moved, a library release, a compatibility redeploy that is no longer only the fix: each emails its own sentence with Open your project, the deploy failed', async () => {
  const link = world({ link: { now: null, was: `https://${HOST}` } })
  const moved = await shipped(link)
  assert.equal(codeOf(link, moved.id), 'site_unlinked')
  const library = world({ hash: ['h1', 'h2'], changelog: LOG })
  const l = await begin(library)
  library.deploys.set(l.deploy_id as string, { ...(library.deploys.get(l.deploy_id as string) as DeployRow), library_version: '1' })
  accepted(library, '1', [{ sectionId: 'grid0001', designId: 'a17/1', template: 'index.hbs' }])
  await ship({ jobId: l.id, userId: U, mode: 'activate' }, library.io)
  assert.equal(codeOf(library, l.id), 'library_update')
  const compat = world({ hash: ['h1', 'h2'], changelog: FIX_LOG })
  shippedAt1(compat, await editsHash(EDITS))
  const c = await beginCompat(compat)
  compat.io.read = async () => ({ ...compat.baseRead(), edits: { ...EDITS, templates: [{ template_key: 'home', doc: { edited: true } }] } })
  await ship({ jobId: c.id, userId: U, mode: 'activate' }, compat.io)
  assert.equal(codeOf(compat, c.id), 'compat_changed')
  for (const [w, job] of [[link, moved], [library, l], [compat, c]] as const) {
    const said = w.jobs.get(job.id)?.error?.message as string
    assert.equal(w.calls.length, 0, 'nothing uploaded')
    assert.equal(statusOf(w, job), 'failed', said)
    assert.deepEqual(toldOf(w), FAILED, said)
    assert.ok(w.mails[0]!.text.includes(said) && w.mails[0]!.text.includes(DEPLOY_MAIL.unchanged) && w.mails[0]!.text.includes(`${DEPLOY_MAIL.open}: https://app.inflozo.com/projects/${P}`), w.mails[0]!.text)
    assert.equal(w.notices[0]!.link, `/projects/${P}`)
  }
})

test('7.31 re-made and blocked at Ship it: the email carries the finding\'s message alone, the deploy failed, one row', async () => {
  let blocked = false
  const w = world({ hash: ['h1', 'h2', 'h2'] })
  w.io.gscan = async () => (blocked ? verdict([finding('error')]) : verdict())
  const job = await begin(w)
  blocked = true
  await ship({ jobId: job.id, userId: U, mode: 'activate' }, w.io)
  assert.equal(w.jobs.get(job.id)?.stage, 'failed')
  assert.equal(statusOf(w, job), 'failed')
  assert.deepEqual(toldOf(w), FAILED)
  assert.ok(w.mails[0]!.text.includes('markup_invalid said') && !w.mails[0]!.text.includes('home.hbs'), 'the message, never its files')
  assert.equal(w.notices[0]!.body, 'markup_invalid said')
})

test('7.31 the lock: not got, one email without "hasn\'t changed" (another deploy was running) — a press whose row another invocation moved meanwhile tells NOTHING; not taken at all, ours and nothing sent, so it says the site has not changed', async () => {
  const w = world({ lock: 'never' })
  const job = await shipped(w)
  assert.equal(codeOf(w, job.id), 'deploy_running')
  assert.equal(statusOf(w, job), 'failed')
  assert.deepEqual(toldOf(w), FAILED)
  assert.ok(w.mails[0]!.text.includes(DEPLOY_WORDS.running) && !w.mails[0]!.text.includes(DEPLOY_MAIL.unchanged))
  const v = world({ lock: 'never', duringWait: (jobs) => {
    for (const [id, j] of jobs) if (j.stage === 'awaiting_ship') jobs.set(id, { ...j, stage: 'uploading' })
  } })
  await shipped(v)
  assert.deepEqual(toldOf(v), NOTHING)
  // …nor one that other invocation already FAILED, and told of: the row agrees, but this press did not end it
  const f = world({ lock: 'never', duringWait: (jobs) => {
    for (const [id, j] of jobs) if (j.stage === 'awaiting_ship') jobs.set(id, { ...j, stage: 'failed', error: { code: 'ghost_key_refused', message: 'm' } })
  } })
  await shipped(f)
  assert.deepEqual(toldOf(f), NOTHING)
  const x = world({ lock: 'throws' })
  const xj = await shipped(x)
  assert.equal(codeOf(x, xj.id), 'deploy_infrastructure')
  assert.equal(statusOf(x, xj), 'failed')
  assert.deepEqual(toldOf(x), FAILED)
  assert.ok(x.mails[0]!.text.includes(DEPLOY_WORDS.infrastructure) && x.mails[0]!.text.includes(DEPLOY_MAIL.unchanged))
})

test('7.31 ours, BEFORE the upload began (the stored zip fails twice, the job already at `uploading`): the existing sentence, true here — the deploy failed, one email saying the site has not changed, one row', async () => {
  const w = world({})
  w.io.artifacts.get = async () => {
    throw dbDown()
  }
  const job = await shipped(w)
  assert.ok(w.jobs.get(job.id)?.stage_timings.uploading?.at !== undefined, 'the stage alone does not say the upload began')
  assert.deepEqual(w.jobs.get(job.id)?.error, { code: 'deploy_infrastructure', message: DEPLOY_WORDS.infrastructure })
  assert.equal(w.calls.length, 0)
  assert.equal(statusOf(w, job), 'failed', 'DW-376: never left at `checking`')
  assert.deepEqual(toldOf(w), FAILED)
  assert.ok(w.mails[0]!.text.includes(DEPLOY_MAIL.unchanged))
})

test('7.31 (DW-376, R-316) ours, AFTER the upload began — the call threw infrastructure twice, an off-list write, the binding or the row\'s write failing twice after Ghost took it: `deploy_lost` in its own sentence, the deploy failed and never at `checking`, one email that never says the site has not changed', async () => {
  const cases: [string, () => ReturnType<typeof world>][] = [
    ['the chokepoint threw twice', () => world({ upload: [adminError('credential_store_unavailable'), adminError('credential_store_unavailable')] })],
    ['the off-list write', () => world({ upload: [adminError('write_not_allowed')] })],
    ['the binding\'s write', () => {
      const w = world({})
      w.io.bind = async () => {
        throw dbDown()
      }
      return w
    }],
    ['the deploy\'s row', () => {
      const w = world({})
      const update = w.io.deploys.update
      w.io.deploys.update = async (id, u, patch) => {
        if (patch.status === 'uploaded') throw dbDown()
        await update(id, u, patch)
      }
      return w
    }],
    ['the plan mark after a refusal (routine call 5)', () => {
      const w = world({ upload: [bad(403, { errors: [{ type: 'HostLimitError', message: 'Upgrade' }] })] })
      w.io.capability = async () => {
        throw dbDown()
      }
      return w
    }],
  ]
  for (const [name, make] of cases) {
    const w = make()
    const job = await shipped(w)
    assert.deepEqual(w.jobs.get(job.id)?.error, { code: 'deploy_lost', message: LOST }, name)
    assert.equal(stepOf(w.jobs.get(job.id)!.stage, w.jobs.get(job.id)!.stage_timings), 'ship', `${name}: S8d′ on Ship`)
    assert.equal(statusOf(w, job), 'failed', name)
    assert.deepEqual(toldOf(w), FAILED, name)
    const { html, text } = w.mails[0]!
    assert.ok(text.includes(LOST), name)
    for (const untrue of [DEPLOY_MAIL.unchanged, 'before anything reached your site']) assert.ok(!text.includes(untrue) && !html.includes(untrue), `${name}: ${untrue}`)
  }
  // the control: the same throw one attempt only is retried and ships, nothing lost
  const once = world({ upload: [adminError('credential_store_unavailable'), okAnswer()] })
  const ok = await shipped(once)
  assert.equal(ok.stage, 'done')
  assert.deepEqual(toldOf(once), { rows: ['live'], mails: [] })
})

test('7.31 ours after Ghost HOLDS the theme: the job is `deploy_lost`, its deploy keeps `uploaded` or `live`, one row by that status and NO email', async () => {
  const up = world({})
  const jobs = up.io.jobs.claim
  up.io.jobs.claim = async (...a) => {
    if (a[3].stage === 'activating') throw dbDown()
    return jobs(...a)
  }
  const update = up.io.jobs.update
  up.io.jobs.update = async (id, u, patch) => {
    if (patch.stage === 'activating') throw dbDown()
    await update(id, u, patch)
  }
  const uj = await shipped(up)
  assert.equal(codeOf(up, uj.id), 'deploy_lost')
  assert.equal(statusOf(up, uj), 'uploaded')
  assert.deepEqual(toldOf(up), PARTIAL)
  assert.equal(up.notices[0]!.body, LOST)
  // live already (R-264 (b): the upload's own answer), the job's last write failing
  const live = world({ upload: [okAnswer({ themes: [{ name: 'inflozo-notes', active: true }] })] })
  const write = live.io.jobs.update
  live.io.jobs.update = async (id, u, patch) => {
    if (patch.stage === 'done') throw dbDown()
    await write(id, u, patch)
  }
  const lj = await shipped(live)
  assert.equal(statusOf(live, lj), 'live')
  assert.deepEqual(toldOf(live), { rows: ['live'], mails: [] })
})

test('7.31 the deploy\'s row that cannot be settled — ours, or Ghost\'s refusal our write of it lost (routine call 5): logged, the job left moving and nothing told yet — the stall rule settles both and tells once', async () => {
  for (const upload of [[adminError('credential_store_unavailable'), adminError('credential_store_unavailable')], [bad(401)]]) {
    const w = world({ upload })
    const job = await begin(w)
    const read = w.io.deploys.read
    const before = w.calls.length
    w.io.deploys.read = async (id, u) => {
      if (w.calls.length >= before + upload.length) throw dbDown()
      return read(id, u)
    }
    await ship({ jobId: job.id, userId: U, mode: 'activate' }, w.io)
    assert.ok(w.logged.includes('deploy: the deploy was not settled'))
    assert.equal(w.jobs.get(job.id)?.stage, 'uploading')
    assert.deepEqual(toldOf(w), NOTHING)
    w.io.deploys.read = read
    w.advance(STALLED_MS + 60_000)
    assert.equal((await view({ jobId: job.id, userId: U }, w.io))?.job.error?.message, LOST)
    assert.equal(statusOf(w, job), 'failed')
    assert.deepEqual(toldOf(w), FAILED)
  }
})

test('7.31 told only what the row says: the failure that could not be written tells nothing — the stall rule does, later', async () => {
  const w = world({ upload: [bad(401)] })
  const job = await begin(w)
  const update = w.io.jobs.update
  w.io.jobs.update = async (id, u, patch) => {
    if (patch.stage === 'failed') throw dbDown()
    await update(id, u, patch)
  }
  await ship({ jobId: job.id, userId: U, mode: 'activate' }, w.io)
  assert.equal(w.jobs.get(job.id)?.stage, 'uploading')
  assert.deepEqual(toldOf(w), NOTHING)
})

test('7.31 killed mid-ship, WATCHED: the poll that wins the claim writes `deploy_lost`, settles the deploy and tells once — two polls at once, and every poll after, read it; slow but alive is the control, untouched', async () => {
  const w = world({})
  const job = await killed(w, 'uploading')
  const [a, b] = await Promise.all([view({ jobId: job.id, userId: U }, w.io), view({ jobId: job.id, userId: U }, w.io)])
  for (const seen of [a, b, await view({ jobId: job.id, userId: U }, w.io)]) {
    assert.equal(seen?.job.stage, 'failed')
    assert.deepEqual(seen?.job.error, { code: 'deploy_lost', message: LOST })
    assert.equal(seen?.deploy?.status, 'failed')
  }
  assert.deepEqual(toldOf(w), FAILED)
  const alive = world({})
  const aj = await killed(alive, 'uploading', 'checking', STALLED_MS - 60_000)
  assert.equal((await view({ jobId: aj.id, userId: U }, alive.io))?.job.stage, 'uploading')
  assert.equal(await settleStalled(alive.io, aj), false)
  assert.equal(statusOf(alive, aj), 'checking')
  assert.deepEqual(toldOf(alive), NOTHING)
})

test('7.31 killed mid-ship, the TAB CLOSED: the night\'s `settleStalled` does the same, once — a second run, and a run racing it on the same read, find nothing', async () => {
  const w = world({})
  const job = await killed(w, 'uploading')
  assert.deepEqual(await Promise.all([settleStalled(w.io, job), settleStalled(w.io, job)]), [true, false], 'one compare-and-set wins')
  assert.equal(await settleStalled(w.io, w.jobs.get(job.id) as JobRow), false, 'the next night')
  assert.deepEqual(w.jobs.get(job.id)?.error, { code: 'deploy_lost', message: LOST })
  assert.equal(statusOf(w, job), 'failed')
  assert.deepEqual(toldOf(w), FAILED)
  // an export has no site and no deploy: never this rule's, however long it stood
  const e = world({})
  const x = await startExport({ projectId: P, userId: U }, e.io)
  e.jobs.set(x.id, { ...(e.jobs.get(x.id) as JobRow), stage: 'compiling' })
  e.advance(STALLED_MS + 60_000)
  assert.equal(await settleStalled(e.io, e.jobs.get(x.id) as JobRow), false)
  assert.equal(e.jobs.get(x.id)?.stage, 'compiling')
})

test('7.31 killed, by the stage: archiving sent nothing (infrastructure, one email saying so); activating had uploaded (lost, a row, NO email, the deploy stays `uploaded`); Run checks\' three stages are settled and tell nobody', async () => {
  const archive = world({})
  const a = await killed(archive, 'snapshotting')
  assert.equal(await settleStalled(archive.io, a), true)
  assert.equal(codeOf(archive, a.id), 'deploy_infrastructure')
  assert.equal(statusOf(archive, a), 'failed')
  assert.deepEqual(toldOf(archive), FAILED)
  assert.ok(archive.mails[0]!.text.includes(DEPLOY_MAIL.unchanged))
  const activating = world({})
  const b = await killed(activating, 'activating', 'uploaded')
  assert.equal(await settleStalled(activating.io, b), true)
  assert.equal(codeOf(activating, b.id), 'deploy_lost')
  assert.equal(statusOf(activating, b), 'uploaded')
  assert.deepEqual(toldOf(activating), PARTIAL)
  for (const stage of ['queued', 'compiling', 'checking'] as const) {
    const w = world({})
    const job = stage === 'queued' ? await start({ projectId: P, siteId: S, userId: U }, w.io) : await killed(w, stage, stage)
    w.advance(STALLED_MS + 60_000)
    assert.equal(await settleStalled(w.io, w.jobs.get(job.id) as JobRow), true, stage)
    assert.equal(w.jobs.get(job.id)?.stage, 'failed', stage)
    assert.equal(codeOf(w, job.id), 'deploy_infrastructure', stage)
    if (stage !== 'queued') assert.equal(statusOf(w, job), 'failed', stage)
    assert.deepEqual(toldOf(w), NOTHING, stage)
  }
})

test('7.31 (the Review) the stall rule settles the DEPLOY first: a row that cannot be settled throws and leaves the job moving, so the next poll or night settles both and tells once — it never stays at `checking` under a job nothing looks at again', async () => {
  const w = world({})
  const job = await killed(w, 'uploading')
  const read = w.io.deploys.read
  w.io.deploys.read = async () => {
    throw dbDown()
  }
  await assert.rejects(settleStalled(w.io, job))
  assert.equal(w.jobs.get(job.id)?.stage, 'uploading')
  assert.deepEqual(toldOf(w), NOTHING)
  w.io.deploys.read = read
  assert.equal(await settleStalled(w.io, job), true)
  assert.equal(statusOf(w, job), 'failed')
  assert.deepEqual(toldOf(w), FAILED)
})

test('7.31 (the Review) a deploy row that cannot be settled BEFORE the upload never holds the job: Run checks and a refused Ship it still end failed, and the lock\'s refusal is still told', async () => {
  // Run checks: the compile refused, the row unreadable while it is settled
  const checks = world({ compile: () => {
    throw new Error('compile')
  } })
  checks.io.deploys.read = async () => {
    throw dbDown()
  }
  assert.equal((await begin(checks)).stage, 'failed')
  // …and Ship it's refusal and the lock's, the row unwritable: the job ends, and the customer is told
  for (const over of [{ link: { now: null, was: `https://${HOST}` } }, { lock: 'never' as const }]) {
    const w = world(over)
    const job = await begin(w)
    w.io.deploys.update = async () => {
      throw dbDown()
    }
    await ship({ jobId: job.id, userId: U, mode: 'activate' }, w.io)
    assert.equal(w.jobs.get(job.id)?.stage, 'failed')
    assert.deepEqual(toldOf(w), FAILED)
  }
})

test('7.31 (the Review) the site\'s record unreadable while the database fails: the lost deploy is still recorded and told, naming "your site"', async () => {
  const w = world({})
  w.io.bind = async () => {
    throw dbDown()
  }
  w.io.limits.site = async () => {
    throw dbDown()
  }
  const job = await shipped(w)
  assert.equal(w.jobs.get(job.id)?.error?.message, DEPLOY_WORDS.lost('your site'))
  assert.equal(statusOf(w, job), 'failed')
  assert.deepEqual(toldOf(w), { rows: ['failed'], mails: ['Deploy failed on your site'] })
})

test('7.31 (R-318) a dead deploy a newer version has overtaken says NOTHING — settled, and neither an email nor a row; the controls: an upload accepted before it died, its own acceptance, and a read that fails are each told', async () => {
  const at = (w: ReturnType<typeof world>, job: JobRow, ms: number) => {
    const when = new Date(Date.parse(job.updated_at) + ms).toISOString()
    w.io.limits.accepted = async ({ siteId, userId, since }) => (siteId === S && userId === U && when >= since ? [when] : [])
    return when
  }
  for (const stage of ['uploading', 'snapshotting'] as const) {
    const w = world({})
    const job = await killed(w, stage)
    at(w, job, 60_000)
    assert.equal(await settleStalled(w.io, job), true)
    assert.equal(w.jobs.get(job.id)?.stage, 'failed', stage)
    assert.equal(statusOf(w, job), 'failed', stage)
    assert.deepEqual(toldOf(w), NOTHING, stage)
  }
  const before = world({})
  const b = await killed(before, 'uploading')
  at(before, b, -60_000)
  assert.equal(await settleStalled(before.io, b), true)
  assert.deepEqual(toldOf(before), FAILED, 'the version it was replacing')
  // killed between its own acceptance and the next edge: the acceptance is later than the job's last touch, and its own
  const own = world({})
  const o = await killed(own, 'uploading', 'uploaded')
  const id = o.deploy_id as string
  own.deploys.set(id, { ...(own.deploys.get(id) as DeployRow), accepted_at: at(own, o, 5000) })
  assert.equal(await settleStalled(own.io, o), true)
  assert.deepEqual(toldOf(own), PARTIAL)
  const unread = world({})
  const u = await killed(unread, 'uploading')
  unread.io.limits.accepted = async () => {
    throw dbDown()
  }
  assert.equal(await settleStalled(unread.io, u), true)
  assert.deepEqual(toldOf(unread), FAILED)
})

test('7.31 (the Review) a Cancel tells nobody, however the work it stopped then ended: killed while archiving, and a re-make that fails after it — but a theme that may be on the site is still told', async () => {
  const archive = world({})
  const a = await killed(archive, 'snapshotting')
  archive.jobs.set(a.id, { ...a, cancel_requested: true })
  assert.equal(await settleStalled(archive.io, archive.jobs.get(a.id) as JobRow), true)
  assert.deepEqual(toldOf(archive), NOTHING)
  let refuse = false
  const remade = world({ hash: ['h1', 'h2'], compile: () => {
    if (!refuse) return
    for (const [id, j] of remade.jobs) remade.jobs.set(id, { ...j, cancel_requested: true })
    throw new Error('compile')
  } })
  const r = await begin(remade)
  refuse = true
  await ship({ jobId: r.id, userId: U, mode: 'activate' }, remade.io)
  assert.equal(remade.jobs.get(r.id)?.stage, 'failed')
  assert.deepEqual(toldOf(remade), NOTHING)
  const sent = world({})
  const s = await killed(sent, 'uploading')
  sent.jobs.set(s.id, { ...s, cancel_requested: true })
  assert.equal(await settleStalled(sent.io, sent.jobs.get(s.id) as JobRow), true)
  assert.deepEqual(toldOf(sent), FAILED)
})

test('7.31 not live yet — Deploy only (D2f), an activation Ghost did not take (D2e), one it refused: NO email, one row `uploaded` with the refusal\'s sentence or "not live"', async () => {
  // RE-EXPECTED by Story 7.32 (R-320): an activation that threw is one whose answer was lost — but an off-list write was never sent
  const NOT_YET = `v1 is on ${HOST} but isn't live yet`
  const MAYBE = `v1 is on ${HOST} and may already be live`
  const cases: [string, ReturnType<typeof world>, 'upload' | 'activate', string, string][] = [
    ['D2f', world({}), 'upload', NOT_YET, DEPLOY_WORDS.notLiveTitle],
    ['D2e', world({ activate: [bad(422, { errors: [{ type: 'ValidationError', message: 'no such theme' }] })] }), 'activate', NOT_YET, DEPLOY_WORDS.notLiveTitle],
    ['D2e, the call threw', world({ activate: [adminError('ghost_unreachable')] }), 'activate', MAYBE, DEPLOY_WORDS.maybeLiveTitle],
    ['refused', world({ activate: [bad(401)] }), 'activate', NOT_YET, DEPLOY_WORDS.keyRefused],
    ['ours', world({ activate: [adminError('write_not_allowed')] }), 'activate', NOT_YET, LOST],
  ]
  for (const [name, w, mode, title, body] of cases) {
    const job = await shipped(w, mode)
    assert.equal(statusOf(w, job), 'uploaded', name)
    assert.deepEqual(toldOf(w), PARTIAL, name)
    assert.equal(w.notices[0]!.title, title, name)
    assert.equal(w.notices[0]!.body, body, name)
  }
})

test('7.31 live: NO email, one row `live` with the warnings of both checkers', async () => {
  const w = world({ gscan: verdict([], [finding('warning', 'page_switch_unused')]), quality: quality([], [finding('warning')]) })
  const job = await shipped(w)
  assert.equal(statusOf(w, job), 'live')
  assert.deepEqual(toldOf(w), { rows: ['live'], mails: [] })
  assert.equal(w.notices[0]!.title, `${HOST} is live`)
  assert.equal(w.notices[0]!.body, 'Deploy v1 finished — 0 errors, 2 warnings.')
  assert.equal(w.notices[0]!.link, `/projects/${P}`)
})

test('7.31 Re-activate never emails, however it ends — live, not live, refused, another deploy running, ours: one row by the deploy\'s status', async () => {
  const run = async (act: Array<Answer | Error>, before: (w: ReturnType<typeof world>) => void = () => {}) => {
    const w = world({ activate: act })
    const job = await shipped(w, 'upload')
    w.notices.length = 0
    before(w)
    await activate({ jobId: job.id, userId: U }, w.io)
    return { w, code: codeOf(w, job.id), told: toldOf(w) }
  }
  assert.deepEqual((await run([okAnswer()])).told, { rows: ['live'], mails: [] })
  assert.deepEqual((await run([bad(422)])).told, PARTIAL)
  const refused = await run([bad(401)])
  assert.equal(refused.code, 'ghost_key_refused')
  assert.deepEqual(refused.told, PARTIAL)
  const held = await run([], (w) => (w.locking.mode = 'never'))
  assert.equal(held.code, 'deploy_running')
  assert.deepEqual(held.told, PARTIAL)
  // ours: the theme is on the site already, so never "before anything reached your site"
  const lock = await run([], (w) => (w.locking.mode = 'throws'))
  assert.equal(lock.code, 'deploy_lost')
  assert.deepEqual(lock.told, PARTIAL)
  const read = await run([], (w) => {
    w.io.link = async () => {
      throw dbDown()
    }
  })
  assert.equal(read.code, 'deploy_lost')
  assert.deepEqual(read.told, PARTIAL)
  // a stored doc the editor's door refuses, read again here: the compile's own words say nothing reached the site
  const doc = await run([], (w) => {
    w.io.read = async () => {
      throw new Error('a doc the door refuses')
    }
  })
  assert.equal(doc.code, 'deploy_lost')
  assert.deepEqual(doc.told, PARTIAL)
})

test('7.31 a double press tells once — two Ship it on one row, shipped or refused, and two Re-activates', async () => {
  const twicePress = async (w: ReturnType<typeof world>) => {
    const job = await begin(w)
    const press = () => ship({ jobId: job.id, userId: U, mode: 'upload' }, w.io)
    await Promise.all([press(), press()])
    return job
  }
  const ok = world({})
  const job = await twicePress(ok)
  assert.deepEqual(toldOf(ok), PARTIAL)
  ok.notices.length = 0
  await Promise.all([activate({ jobId: job.id, userId: U }, ok.io), activate({ jobId: job.id, userId: U }, ok.io)])
  assert.deepEqual(toldOf(ok), { rows: ['live'], mails: [] })
  const refused = world({ upload: [bad(401), bad(401)] })
  await twicePress(refused)
  assert.deepEqual(toldOf(refused), FAILED)
  // refused before the claim (its `end` is unconditional): the lock serialises them and the second reads the row again
  const link = world({ link: { now: null, was: `https://${HOST}` } })
  await twicePress(link)
  assert.deepEqual(toldOf(link), FAILED)
})

test('7.31 no deploy happened, so nobody is told: Run checks that fail, find errors or are cancelled; a job resting on B12b, on D3a or on a refused Deploy only; a Cancel over Ship it; Download theme', async () => {
  const silent = async (name: string, w: ReturnType<typeof world>, run: () => Promise<unknown>, stage: string) => {
    const job = (await run()) as JobRow
    assert.equal(w.jobs.get(job.id)?.stage, stage, name)
    assert.deepEqual(toldOf(w), NOTHING, name)
  }
  const ours = world({ put: [dbDown(), dbDown()] })
  await silent('Run checks, ours', ours, () => begin(ours), 'failed')
  const errors = world({ gscan: verdict([finding('error')]) })
  await silent('Run checks, errors', errors, () => begin(errors), 'failed')
  const stopped = world({})
  await silent('Run checks, cancelled', stopped, async () => {
    const job = await start({ projectId: P, siteId: S, userId: U }, stopped.io)
    await cancel({ jobId: job.id, userId: U }, stopped.io)
    await preflight({ jobId: job.id, userId: U }, stopped.io)
    return job
  }, 'cancelled')
  const b12b = world({ siteBound: false, snapshot: [{ ok: false, code: 'snapshot_needs_token', request: 'GET /ghost/api/admin/themes/', status: 403 }] })
  await silent('B12b', b12b, () => shipped(b12b), 'awaiting_ship')
  const { w: d3a, state } = project({ live: [liveOf({ ...SHIPPED, 'README.md': '# Edited in Ghost\n' })] })
  await shipOnce(d3a)
  state.bound = 'inflozo-notes'
  d3a.notices.length = 0
  await silent('D3a', d3a, () => shipped(d3a), 'awaiting_ship')
  const only = world({ liveProject: P })
  await silent('R-264 (a)', only, () => shipped(only, 'upload'), 'awaiting_ship')
  const flagged = world({})
  await silent('Cancel over Ship it', flagged, async () => {
    const job = await begin(flagged)
    flagged.jobs.set(job.id, { ...job, cancel_requested: true })
    await ship({ jobId: job.id, userId: U, mode: 'activate' }, flagged.io)
    return job
  }, 'cancelled')
  const download = world({ gscan: verdict([finding('error')]) })
  await silent('Download theme', download, async () => {
    const job = await startExport({ projectId: P, userId: U }, download.io)
    await exportTheme({ jobId: job.id, userId: U }, download.io)
    return job
  }, 'failed')
})

test('7.31 telling never changes the deploy: the row or the email failing does not stop the other, and neither — nor a read of ours — throws or touches how it ended', async () => {
  const end = async (over: Parameters<typeof world>[0], before: (w: ReturnType<typeof world>) => void = () => {}) => {
    const w = world({ upload: [bad(401)], ...over })
    const job = await begin(w)
    before(w)
    await ship({ jobId: job.id, userId: U, mode: 'activate' }, w.io)
    assert.equal(codeOf(w, job.id), 'ghost_key_refused')
    assert.equal(statusOf(w, job), 'failed')
    return w
  }
  assert.deepEqual(toldOf(await end({ notify: [new Error('db')] })), { rows: [], mails: FAILED.mails }, 'the email goes without the row')
  assert.deepEqual(toldOf(await end({ mail: [new Error('resend')] })), { rows: ['failed'], mails: [] }, 'the row stands without the email')
  const both = await end({ notify: [new Error('db')], mail: [new Error('resend')] })
  assert.deepEqual(toldOf(both), NOTHING)
  assert.equal(both.logged.filter((m) => m === 'deploy: telling the customer failed').length, 2)
  // our own read of the ended row: logged, nothing thrown
  const unread = await end({}, (w) => {
    const read = w.io.jobs.read
    w.io.jobs.read = async (id, u) => {
      if (w.jobs.get(id)?.stage === 'failed') throw dbDown()
      return read(id, u)
    }
  })
  assert.deepEqual(toldOf(unread), NOTHING)
  // the site's record gone: "your site", and the customer is told all the same
  const gone = await end({}, (w) => (w.io.limits.site = async () => null))
  assert.deepEqual(toldOf(gone), { rows: ['failed'], mails: ['Deploy failed on your site'] })
})

// ── Story 7.32 — the partial success, whole; the switch whose answer was lost; drift never blamed on Inflozo's own files ──

/** History's own io over the same world: the rows and Ghost the deploy just wrote to (`put-back.ts`) */
const historyOf = (w: ReturnType<typeof world>): PutBackIo => ({
  ...w.io,
  row: async ({ deployId }) => {
    const d = w.deploys.get(deployId)
    return d === undefined ? null : { id: d.id, project_id: P, site_id: S, version: d.version, theme_name: d.theme_name, status: d.status, artifact_path: d.artifact_path }
  },
  newest: async () => newestOf(w),
  baseline: (a) => w.io.deploys.baseline(a),
  linked: async () => ({ siteId: S, url: `https://${HOST}`, disconnected: false, declined: false }),
  moving: async () => false,
  original: async () => null,
  snapshots: { get: async () => null },
})
const newestOf = (w: ReturnType<typeof world>) => newestAccepted([...w.deploys.values()].map((d) => ({ ...d, created_at: d.accepted_at ?? '1970-01-01T00:00:00Z' })))
const activations = (w: ReturnType<typeof world>) => w.calls.filter((c) => c.item === 'theme_activate').length
const uploads = (w: ReturnType<typeof world>) => w.calls.filter((c) => c.item === 'theme_upload').length
const NOT_YET = `v1 is on ${HOST} but isn't live yet`
const MAYBE = `v1 is on ${HOST} and may already be live`

test('7.32 partial success, whole (FR-J8): the upload taken and the activation refused — `uploaded`, not activated, its zip kept, its name frozen, the drift baseline, no email, one "isn\'t live yet" row; History\'s Re-activate is one `PUT`, with no upload, no compile and no job; the control: an upload refused has none of it', async () => {
  const { w, state } = project({ activate: [bad(422, { errors: [{ type: 'ValidationError', message: 'no such theme' }] })], live: [liveOf(SHIPPED)] })
  const job = await shipOnce(w)
  assert.equal(job.stage, 'done', 'nothing is called failed')
  assert.equal(job.error, null)
  const id = job.deploy_id as string
  const d = () => w.deploys.get(id) as DeployRow
  assert.deepEqual([d().status, d().activated], ['uploaded', false])
  assert.equal(endingOf(job.stage, d(), job.stage_timings), 'notLive', 'D2e, as before')
  // (2) the name is frozen, (6) nobody is emailed
  assert.deepEqual(w.bound, ['inflozo-notes'])
  assert.deepEqual(toldOf(w), PARTIAL)
  assert.deepEqual([w.notices[0]!.title, w.notices[0]!.body], [NOT_YET, DEPLOY_WORDS.notLiveTitle])
  // (1) its zip is kept, and it is D2d's row: no Live badge, Re-activate
  assert.ok(w.bucket.has(d().artifact_path as string))
  assert.equal(actionOf({ id, status: d().status, artifact_path: d().artifact_path, site_id: S }, { linkedSiteId: S, newest: newestOf(w) }), 'reactivate')
  // (3) the drift baseline
  state.bound = 'inflozo-notes'
  state.n = 2
  const next = await begin(w)
  assert.deepEqual(driftOf(next), { kind: 'clean', since: 1 })
  assert.deepEqual(w.madeAsked, [], 'matched the baseline itself')
  // History's Re-activate: one request to Ghost
  const was = { jobs: w.jobs.size, compiles: w.events.filter((e) => e === 'compile').length, calls: w.calls.length }
  assert.equal(await putBack(historyOf(w), { userId: U, projectId: P, deployId: id, now: new Date() }), 'live')
  assert.deepEqual(w.calls.slice(was.calls).map((c) => `${c.method} ${c.path}`), ['PUT themes/inflozo-notes/activate/'])
  assert.deepEqual([w.jobs.size, w.events.filter((e) => e === 'compile').length], [was.jobs, was.compiles])
  assert.deepEqual([d().status, d().activated], ['live', true])
  // the control
  const refused = world({ upload: [bad(401)] })
  const rj = await shipped(refused)
  assert.equal(statusOf(refused, rj), 'failed')
  assert.deepEqual(refused.bound, [])
  assert.equal(await refused.io.deploys.baseline({ projectId: P, siteId: S, userId: U }), null)
  assert.deepEqual(toldOf(refused), FAILED)
})

test('7.32 (DW-425, R-320) the switch\'s answer lost — no answer, ours twice, or Ghost\'s 5xx; from Ship it and from Re-activate: `done`, `uploaded`, the fourth ending, and a row that says it may already be live; no email. The controls: an answer Ghost gave (422, 404, 429, a redirect) keeps D2e\'s words', async () => {
  const roads: [string, Array<Answer | Error>, boolean][] = [
    ['no answer', [adminError('ghost_unreachable')], true],
    ['ours, twice', [adminError('credential_store_unavailable'), adminError('credential_store_unavailable')], true],
    ['500', [bad(500, {}, 'Internal Server Error')], true],
    ['503', [bad(503)], true],
    ['504, no JSON', [bad(504, null, '<html>')], true],
    ['422', [bad(422, { errors: [{ type: 'ThemeValidationError' }] })], false],
    ['404', [bad(404)], false],
    ['429', [bad(429)], false],
    ['302', [bad(302)], false],
  ]
  for (const [name, answers, lost] of roads) {
    for (const from of ['Ship it', 'Re-activate'] as const) {
      const w = world({ activate: answers })
      const started = await shipped(w, from === 'Ship it' ? 'activate' : 'upload')
      if (from === 'Re-activate') {
        w.notices.length = 0
        await activate({ jobId: started.id, userId: U }, w.io)
      }
      const what = `${name}, ${from}`
      const seen = await view({ jobId: started.id, userId: U }, w.io)
      assert.equal(seen?.job.stage, 'done', what)
      assert.deepEqual([seen?.deploy?.status, seen?.deploy?.activated], ['uploaded', false], what)
      assert.equal(endingOf('done', seen!.deploy, seen!.job.timings), lost ? 'maybeLive' : 'notLive', what)
      assert.equal(seen?.job.timings.activating?.lost, lost ? true : undefined, what)
      assert.ok((seen?.job.timings.activating?.ms ?? -1) >= 0, `${what}: the stage is closed`)
      assert.deepEqual(toldOf(w), PARTIAL, what)
      assert.deepEqual([w.notices[0]!.title, w.notices[0]!.body], lost ? [MAYBE, DEPLOY_WORDS.maybeLiveTitle] : [NOT_YET, DEPLOY_WORDS.notLiveTitle], what)
      // Re-activate stays one press, and nothing was sent twice on its own (a retry is `callTwice`'s)
      assert.equal(activations(w), answers.length, what)
    }
  }
})

test('7.32 the switch lost, then Re-activate: 200 is live; 422 is D2e\'s ordinary words; lost again says it again; and an answer that says nothing of the switch already sent (429, a redirect, a refused key — S8d′) leaves it a maybe', async () => {
  const run = async (...second: Array<Answer | Error>) => {
    const w = world({ activate: [bad(503), ...second] })
    const job = await shipped(w)
    assert.equal(endingOf(job.stage, w.deploys.get(job.deploy_id as string)!, job.stage_timings), 'maybeLive')
    w.notices.length = 0
    await activate({ jobId: job.id, userId: U }, w.io)
    const after = w.jobs.get(job.id) as JobRow
    return { ending: endingOf(after.stage, w.deploys.get(job.deploy_id as string)!, after.stage_timings), code: codeOf(w, job.id), told: [w.notices[0]!.title, w.notices[0]!.body], mails: w.mails.length }
  }
  assert.deepEqual(await run(okAnswer()), { ending: 'live', code: undefined, told: [`${HOST} is live`, 'Deploy v1 finished clean — 0 errors, 0 warnings.'], mails: 0 })
  assert.deepEqual(await run(bad(422)), { ending: 'notLive', code: undefined, told: [NOT_YET, DEPLOY_WORDS.notLiveTitle], mails: 0 })
  assert.deepEqual(await run(adminError('ghost_unreachable')), { ending: 'maybeLive', code: undefined, told: [MAYBE, DEPLOY_WORDS.maybeLiveTitle], mails: 0 })
  for (const status of [429, 302]) assert.deepEqual(await run(bad(status)), { ending: 'maybeLive', code: undefined, told: [MAYBE, DEPLOY_WORDS.maybeLiveTitle], mails: 0 }, String(status))
  assert.deepEqual(await run(bad(401)), { ending: null, code: 'ghost_key_refused', told: [MAYBE, DEPLOY_WORDS.keyRefused], mails: 0 })
})

test('7.32 (the Review) Re-activate failing as ours BEFORE it sent anything says what the switch before it left: "isn\'t live yet" where Ghost refused that one, "may already be live" where its answer was lost; the control: ours after its own switch was made', async () => {
  const run = async (first: Answer, fail: (w: ReturnType<typeof world>) => void, ...second: Answer[]) => {
    const w = world({ activate: [first, ...second] })
    const job = await shipped(w)
    w.notices.length = 0
    fail(w)
    await activate({ jobId: job.id, userId: U }, w.io)
    assert.equal(codeOf(w, job.id), 'deploy_lost')
    return { title: w.notices[0]!.title, sent: activations(w) }
  }
  const lock = (w: ReturnType<typeof world>) => {
    w.locking.mode = 'throws'
  }
  const link = (w: ReturnType<typeof world>) => {
    w.io.link = async () => {
      throw dbDown()
    }
  }
  for (const fail of [lock, link]) {
    assert.deepEqual(await run(bad(422), fail), { title: NOT_YET, sent: 1 })
    assert.deepEqual(await run(bad(503), fail), { title: MAYBE, sent: 1 })
  }
  const unwritten = (w: ReturnType<typeof world>) => {
    w.io.deploys.update = async () => {
      throw dbDown()
    }
  }
  assert.deepEqual(await run(bad(422), unwritten, okAnswer()), { title: MAYBE, sent: 2 })
})

test('7.32 killed while activating: S8d′\'s `deploy_lost` as before, and the row says it may already be live over R-316\'s sentence, no email; the control: ours after the upload, before any switch (Deploy only), is still "isn\'t live yet"', async () => {
  const w = world({})
  const job = await killed(w, 'activating', 'uploaded')
  // the stage and its timing are one write (`clock`'s `enter`)
  w.jobs.set(job.id, { ...job, stage_timings: { ...job.stage_timings, uploading: { at: job.updated_at, ms: 1 }, activating: { at: job.updated_at } } })
  assert.equal(await settleStalled(w.io, w.jobs.get(job.id) as JobRow), true)
  assert.deepEqual(w.jobs.get(job.id)?.error, { code: 'deploy_lost', message: LOST })
  assert.equal(statusOf(w, job), 'uploaded')
  assert.deepEqual(toldOf(w), PARTIAL)
  assert.deepEqual([w.notices[0]!.title, w.notices[0]!.body], [MAYBE, LOST])
  const only = world({})
  const write = only.io.jobs.update
  only.io.jobs.update = async (id, u, patch) => {
    if (patch.stage === 'done') throw dbDown()
    await write(id, u, patch)
  }
  const oj = await shipped(only, 'upload')
  assert.equal(codeOf(only, oj.id), 'deploy_lost')
  assert.equal(statusOf(only, oj), 'uploaded')
  assert.deepEqual([only.notices[0]!.title, only.notices[0]!.body], [NOT_YET, LOST])
})

test('7.32 (DW-397) drift, our own lost upload: Ghost kept v2 and Inflozo recorded it `failed` — the next check, v2\'s number again, reads D3c since v2: no live copy, Ship it not stopped, and the row is never rewritten. The control: one byte off every version is D3a since the baseline', async () => {
  const V2 = { ...SHIPPED, 'index.hbs': '{{!< default}}\n<p>v2</p>\n' }
  const lostUpload = async (live: Record<string, string>) => {
    const { w, state } = project({ upload: [okAnswer(), adminError('ghost_unreachable')], live: [liveOf(SHIPPED), liveOf(live)] })
    await shipOnce(w)
    state.bound = 'inflozo-notes'
    state.n = 2
    state.files = { ...V2 }
    const lost = await shipOnce(w)
    assert.equal(lost.stage, 'failed')
    assert.equal(statusOf(w, lost), 'failed')
    // the customer goes on editing: what they ship next is neither
    state.files = { ...SHIPPED, 'index.hbs': '{{!< default}}\n<p>v2, edited</p>\n' }
    return { w, lost, job: await begin(w) }
  }
  const { w, lost, job } = await lostUpload(V2)
  assert.deepEqual(driftOf(job), { kind: 'clean', since: 2 })
  assert.deepEqual(w.madeAsked, [job.deploy_id], 'asked once, the job\'s own excepted')
  assert.ok(!w.bucket.has(liveCopyPath(P, S)), 'no live copy kept')
  const before = uploads(w)
  await ship({ jobId: job.id, userId: U, mode: 'activate' }, w.io)
  assert.equal((w.jobs.get(job.id) as JobRow).stage, 'done', 'Ship it is not stopped')
  assert.equal(uploads(w), before + 1)
  assert.equal(statusOf(w, lost), 'failed', 'never rewritten, however exact the match')
  const edited = await lostUpload({ ...V2, 'README.md': '# Notez\n' })
  const found = driftOf(edited.job)
  assert.equal(found?.kind, 'found')
  assert.equal((found as { since: number }).since, 1, 'since the baseline, as before')
  assert.ok(edited.w.bucket.has(liveCopyPath(P, S)))
})

test('7.32 (DW-397) drift, an unrecorded Roll back: the site holds an OLDER accepted version exactly — D3c since that version. Asked only once a difference is found, and never the job\'s own files', async () => {
  const { w, state } = project({ live: [liveOf(SHIPPED), liveOf(SHIPPED)] })
  await shipOnce(w)
  state.bound = 'inflozo-notes'
  state.n = 2
  state.files = { ...SHIPPED, 'index.hbs': '{{!< default}}\n<p>v2</p>\n' }
  await shipOnce(w)
  assert.deepEqual(w.madeAsked, [], 'the first check matched its baseline: nothing more is asked')
  state.n = 3
  assert.deepEqual(driftOf(await begin(w)), { kind: 'clean', since: 1 }, 'the baseline is v2; the site holds v1')
  assert.equal(w.madeAsked.length, 1)
  // the job's own deploy — the very files a hand edit on the site happens to equal — is never what proves them Inflozo's
  const own = { ...SHIPPED, 'index.hbs': '{{!< default}}\n<p>v3</p>\n' }
  state.files = own
  w.io.liveTheme = async () => liveOf(own)
  const job = await begin(w)
  assert.equal(driftOf(job)?.kind, 'found')
  assert.equal(w.madeAsked.at(-1), job.deploy_id)
})

test('7.32 (DW-397) the versions made cannot be read: never a failed check — the drift is reported as before and logged; once is retried', async () => {
  const run = async (made: Array<Error | null>) => {
    const V2 = { ...SHIPPED, 'index.hbs': '{{!< default}}\n<p>v2</p>\n' }
    const { w, state } = project({ upload: [okAnswer(), adminError('ghost_unreachable')], live: [liveOf(SHIPPED), liveOf(V2)], made })
    await shipOnce(w)
    state.bound = 'inflozo-notes'
    state.n = 2
    state.files = { ...V2 }
    await shipOnce(w)
    const job = await begin(w)
    return { w, job }
  }
  const { w, job } = await run([dbDown(), dbDown()])
  assert.equal(job.stage, 'awaiting_ship')
  assert.equal(driftOf(job)?.kind, 'found')
  assert.equal((driftOf(job) as { since: number }).since, 1)
  assert.ok(w.logged.includes('deploy: the versions made for the site were not read'))
  const once = await run([dbDown()])
  assert.deepEqual(driftOf(once.job), { kind: 'clean', since: 2 })
  assert.ok(!once.w.logged.includes('deploy: the versions made for the site were not read'))
})
